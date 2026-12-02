#include <Arduino.h>
#include <SPI.h>
#include <esp_timer.h>
#include <memory>
#include <new>
#include "epd7in5b_V2.h"
#include "receiver.h"
#include "boot_frame.h"
#if __has_include("panel-network-clock.h")
#include "panel-network-clock.h"
#endif

namespace {
using namespace dailymum;
constexpr uint64_t budgetMs = 60000;
constexpr uint64_t spacingMs = 180000;
constexpr uint64_t admitMs = 2 * budgetMs + spacingMs;
constexpr int safeFrame = 2;
Header stored{};
uint64_t clockEpochMs = 0;
uint64_t clockStartMs = 0;
uint64_t nextAllowedMs = 0;
int shown = safeFrame;
bool ready = false;
bool admitted = false;
bool clockSupplied = false;

uint64_t uptime() { return esp_timer_get_time() / 1000; }
uint64_t utc() { return clockEpochMs + uptime() - clockStartMs; }

void printHash(const uint8_t *digest) {
  for (size_t i = 0; i < 32; ++i) Serial.printf("%02x", digest[i]);
  Serial.println();
}

bool readFrame(int index, uint8_t *panelRed) {
  if (index == safeFrame) {
    memcpy(receiver::black, bootFrame, planeBytes);
    memcpy(panelRed, bootFrame + planeBytes, planeBytes);
    return true;
  }
  File file = LittleFS.open(receiver::activePath, FILE_READ);
  if (!file || !file.seek(headerBytes + index * frameBytes) ||
      file.read(receiver::black, planeBytes) != planeBytes || file.read(panelRed, planeBytes) != planeBytes) return false;
  uint8_t digest[32];
  mbedtls_sha256_context sha;
  mbedtls_sha256_init(&sha);
  const bool valid = mbedtls_sha256_starts_ret(&sha, 0) == 0 &&
      mbedtls_sha256_update_ret(&sha, receiver::black, planeBytes) == 0 &&
      mbedtls_sha256_update_ret(&sha, panelRed, planeBytes) == 0 &&
      mbedtls_sha256_finish_ret(&sha, digest) == 0 && memcmp(digest, stored.frames[index], 32) == 0;
  mbedtls_sha256_free(&sha);
  return valid;
}

bool refresh(int index) {
  // The radio is stopped for panel updates. Only reserve the second full
  // plane during a refresh, so it does not occupy internal RAM while joining.
  auto panelRed = std::unique_ptr<uint8_t[]>(new (std::nothrow) uint8_t[planeBytes]);
  if (!panelRed || !readFrame(index, panelRed.get())) return false;
  const auto started = uptime();
  const char *name = index == safeFrame ? "safe" : index == 0 ? "normal" : "programme";
  Serial.printf("START panel %s uptime_ms=%llu\n", name, static_cast<unsigned long long>(started));
  if (index != safeFrame) {
    Serial.printf("FRAME sequence=%llu sha256=", static_cast<unsigned long long>(stored.sequence));
    printHash(stored.frames[index]);
  }
  Epd panel;
  if (panel.Init() != 0) return false;
  for (size_t i = 0; i < planeBytes; ++i) {
    receiver::black[i] = ~receiver::black[i];
    panelRed[i] = ~panelRed[i];
  }
  panel.Displaypart(receiver::black, 0, 0, 800, 480, 0);
  panel.Displaypart(panelRed.get(), 0, 0, 800, 480, 1);
  panel.Sleep();
  SPI.endTransaction();
  const auto finished = uptime();
  Serial.printf("SLEEP panel %s uptime_ms=%llu duration_ms=%llu\n", name,
                static_cast<unsigned long long>(finished), static_cast<unsigned long long>(finished - started));
  if (finished - started > budgetMs) Serial.println("WARN: panel exceeded refresh budget");
  nextAllowedMs = finished + spacingMs;
  shown = index;
  return true;
}

void admitFromClock(uint64_t seconds, const char *source) {
  if (seconds < 1735689600 || seconds >= 4102444800) {
    Serial.println("REJECT: clock outside bench range");
    return;
  }
  clockSupplied = true;
  clockEpochMs = seconds * 1000;
  clockStartMs = uptime();
  if (!LittleFS.begin() || !receiver::loadFile(receiver::activePath, stored, seconds)) {
    Serial.println("DONE: safe retained; active bundle could not be validated");
    return;
  }
  if (stored.programme <= seconds || stored.programme >= 4102444800) {
    Serial.println("DONE: safe retained; stored programme expired");
    return;
  }
  Serial.printf("PASS: active flash bundle sequence=%llu validated using %s\n",
                static_cast<unsigned long long>(stored.sequence), source);
  ready = true;
}

void takeClock() {
#if __has_include("panel-network-clock.h")
  const uint64_t time = panelClock::syncFromUsbProvisioning();
  if (time) admitFromClock(time, "SNTP network time");
#else
  char line[20] = {};
  const size_t size = Serial.readBytesUntil('\n', line, sizeof(line) - 1);
  if (size != 10 || strspn(line, "0123456789") != size) {
    Serial.println("REJECT: expected UTC Unix seconds over USB");
    return;
  }
  admitFromClock(strtoull(line, nullptr, 10), "USB bench time");
#endif
}

void advance() {
  if (!ready || uptime() < nextAllowedMs) return;
  const uint64_t now = utc();
  const uint64_t normal = stored.normal * 1000;
  const uint64_t programme = stored.programme * 1000;
  if (!admitted) {
    const int first = normal >= now + admitMs ? 0 : programme >= now + admitMs ? 1 : safeFrame;
    if (first == safeFrame || !refresh(first)) {
      ready = false;
      Serial.println("DONE: safe retained; no stored frame could be admitted");
      return;
    }
    admitted = true;
    Serial.println("PASS: stored frame reached panel sleep; expiry monitoring remains active");
    return;
  }
  const uint64_t expires = shown == 0 ? normal : programme;
  if (now + budgetMs < expires) return;
  const int next = shown == 0 && programme >= now + admitMs ? 1 : safeFrame;
  if (!refresh(next) && !refresh(safeFrame)) {
    Serial.println("FAIL: could not refresh the safe frame");
    ready = false;
    return;
  }
  if (utc() > expires) Serial.println("FAIL: panel completed after deadline");
  if (shown == safeFrame) {
    Serial.println("DONE: stored content replaced with generic-safe frame");
    ready = false;
  }
}
} // namespace

void setup() {
  Serial.begin(115200);
  Serial.setTimeout(500);
  delay(1500);
  Serial.println("BOOT: no trusted time; drawing built-in safe frame");
  if (!refresh(safeFrame)) {
    Serial.println("FAIL: generic-safe boot refresh");
    clockSupplied = true;
    return;
  }
#if __has_include("panel-network-clock.h")
  Serial.println("READY: provision network over USB; awaiting SNTP");
#else
  Serial.println("READY: send UTC Unix seconds over USB to validate stored bundle");
#endif
}

void loop() {
  if (!clockSupplied && Serial.available()) takeClock();
  advance();
  delay(50);
}
