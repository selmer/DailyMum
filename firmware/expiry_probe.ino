#include <Arduino.h>
#include <SPI.h>
#include <esp_wifi.h>
#include <mbedtls/sha256.h>
#include "DailyMumBundle.h"
#include "epd7in5b_V2.h"
#include "expiry_fixture.h"

namespace {
using namespace dailymum;
constexpr uint32_t refreshBudget = 60000;
constexpr uint32_t minSpacing = 180000;
uint8_t panelPlane[planeBytes];
uint8_t validationChunk[chunkBytes];

bool validate(const uint8_t *header, const uint8_t *body, size_t length, uint64_t now, Header &deadlines) {
  return parseHeader(header, length, now, deadlines) && verifyFrames(deadlines, panelPlane, validationChunk, [&](uint8_t *out, size_t count) {
    memcpy(out, body, count);
    body += count;
    return true;
  });
}

bool wifiOff() {
  wifi_mode_t mode = WIFI_MODE_NULL;
  const esp_err_t status = esp_wifi_get_mode(&mode);
  return status == ESP_ERR_WIFI_NOT_INIT || (status == ESP_OK && mode == WIFI_MODE_NULL);
}

bool refresh(size_t index, const char *label, uint32_t clockStart, uint32_t deadline) {
  const uint32_t began = millis() - clockStart;
  if (!wifiOff()) {
    Serial.println("FAIL: radio enabled during offline bench run");
    return false;
  }
  Serial.printf("START %s elapsed_ms=%lu\n", label, static_cast<unsigned long>(began));
  Epd panel;
  if (panel.Init() != 0) {
    Serial.println("FAIL: panel initialization");
    return false;
  }
  const uint8_t *frame = fixture + headerBytes + index * frameBytes;
  for (size_t plane = 0; plane < 2; ++plane) {
    for (size_t i = 0; i < planeBytes; ++i) panelPlane[i] = ~frame[plane * planeBytes + i];
    panel.Displaypart(panelPlane, 0, 0, 800, 480, plane);
  }
  panel.Sleep();
  // The upstream one-shot Init opens a transaction. Release it before the
  // next reinitialization, otherwise Arduino-ESP32 blocks on its SPI lock.
  SPI.endTransaction();
  const uint32_t finished = millis() - clockStart;
  Serial.printf("SLEEP %s elapsed_ms=%lu duration_ms=%lu deadline_ms=%lu\n", label,
                static_cast<unsigned long>(finished), static_cast<unsigned long>(finished - began),
                static_cast<unsigned long>(deadline));
  return wifiOff() && finished - began <= refreshBudget && (deadline == 0 || finished <= deadline);
}

void waitUntil(uint32_t clockStart, uint32_t target) {
  while (millis() - clockStart < target) delay(50);
}

void runProbe() {
  const auto *body = fixture + headerBytes;
  Header deadlines{};
  uint8_t corrupt[headerBytes];
  memcpy(corrupt, fixture, headerBytes);
  corrupt[64] ^= 1;
  // Keep the header checksum valid so the mutated frame digest must be rejected.
  if (mbedtls_sha256_ret(corrupt, 224, corrupt + 224, 0) != 0 ||
      validate(corrupt, body, sizeof(fixture), fixtureEpoch, deadlines) ||
      validate(fixture, body, sizeof(fixture) - 1, fixtureEpoch, deadlines) ||
      !validate(fixture, body, sizeof(fixture), fixtureEpoch, deadlines)) {
    Serial.println("FAIL: bundle validation probe");
    return;
  }
  Serial.println("PASS: valid bundle accepted; truncated bundle and bad frame digest rejected");
  if (!wifiOff()) {
    Serial.println("FAIL: Wi-Fi is active");
    return;
  }
  Serial.println("PASS: Wi-Fi radio off; synthetic epoch anchored to real elapsed milliseconds");
  const uint32_t clockStart = millis();
  const uint32_t normalEnd = deadlines.normal > fixtureEpoch ? (deadlines.normal - fixtureEpoch) * 1000 : 0;
  const uint32_t programmeEnd = deadlines.programme > fixtureEpoch ? (deadlines.programme - fixtureEpoch) * 1000 : 0;
  if (normalEnd < minSpacing + 2 * refreshBudget || programmeEnd - normalEnd < minSpacing + refreshBudget) {
    const bool safe = refresh(2, "safe", clockStart, 0);
    Serial.println(safe ? "DONE: personal frames skipped because the transitions cannot fit" : "FAIL: safe refresh");
    return;
  }

  bool onTime = refresh(0, "normal", clockStart, 0);
  const uint32_t normalFinished = millis() - clockStart;
  waitUntil(clockStart, max(normalEnd - refreshBudget, normalFinished + minSpacing));
  onTime = refresh(1, "programme", clockStart, normalEnd) && onTime;
  const uint32_t programmeFinished = millis() - clockStart;
  waitUntil(clockStart, max(programmeEnd - refreshBudget, programmeFinished + minSpacing));
  onTime = refresh(2, "safe", clockStart, programmeEnd) && onTime;
  Serial.println(onTime ? "DONE: both offline transitions completed before deadlines" : "FAIL: refresh budget or deadline missed");
}
} // namespace

void setup() {
  Serial.begin(115200);
  Serial.println("READY: send R once to begin offline expiry probe");
}

void loop() {
  static bool ran = false;
  if (!ran && Serial.read() == 'R') {
    ran = true;
    runProbe();
  }
  delay(50);
}
