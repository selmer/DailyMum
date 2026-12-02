#include <Arduino.h>
#include <SPI.h>
#include <esp_wifi.h>
#include <mbedtls/sha256.h>
#include "epd7in5b_V2.h"
#include "expiry_fixture.h"

namespace {
constexpr size_t headerBytes = 256;
constexpr size_t planeBytes = 48000;
constexpr size_t frameBytes = 2 * planeBytes;
constexpr size_t bundleBytes = headerBytes + 3 * frameBytes;
constexpr uint32_t refreshBudget = 60000;
constexpr uint32_t minSpacing = 180000;
uint8_t panelPlane[planeBytes];

struct Deadlines {
  uint64_t normal;
  uint64_t programme;
};

uint64_t little(const uint8_t *bytes, size_t count) {
  uint64_t value = 0;
  for (size_t i = 0; i < count; ++i) value |= uint64_t(bytes[i]) << (8 * i);
  return value;
}

bool matchesHash(const uint8_t *bytes, size_t size, const uint8_t *expected) {
  uint8_t digest[32];
  return mbedtls_sha256_ret(bytes, size, digest, 0) == 0 && memcmp(digest, expected, 32) == 0;
}

bool validate(const uint8_t *header, const uint8_t *body, size_t length, uint64_t now, Deadlines &deadlines) {
  if (length != bundleBytes || memcmp(header, "DMUMEP01", 8) != 0 ||
      little(header + 8, 2) != 1 || little(header + 10, 2) != headerBytes ||
      little(header + 12, 2) != 800 || little(header + 14, 2) != 480 ||
      header[16] != 3 || header[17] != 2 || little(header + 18, 2) != 0 ||
      little(header + 20, 4) != 3 * frameBytes || little(header + 24, 8) == 0) return false;
  for (size_t i = 176; i < 224; ++i) if (header[i] != 0) return false;
  if (!matchesHash(header, 224, header + 224)) return false;

  const auto source = little(header + 32, 8);
  const auto issued = little(header + 40, 8);
  const auto normal = little(header + 48, 8);
  const auto programme = little(header + 56, 8);
  const auto dayStart = little(header + 160, 8);
  const auto dayEnd = little(header + 168, 8);
  if (dayEnd <= dayStart || source > issued || issued > now || normal > programme ||
      programme < source || programme - source > 7200 || programme > dayEnd) return false;
  for (size_t i = 0; i < 3; ++i) {
    const uint8_t *frame = body + i * frameBytes;
    if (!matchesHash(frame, frameBytes, header + 64 + i * 32)) return false;
    for (size_t j = 0; j < planeBytes; ++j) if (frame[j] & frame[j + planeBytes]) return false;
  }
  deadlines = {normal, programme};
  return true;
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
  Deadlines deadlines{};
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
