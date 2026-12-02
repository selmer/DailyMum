#pragma once

#include <WiFi.h>
#include <esp_sntp.h>
#include <esp_wifi.h>
#include <time.h>

namespace panelClock {
bool readLine(char *out, size_t capacity) {
  size_t used = 0;
  bool overflow = false;
  const uint32_t started = millis();
  while (millis() - started < 3000) {
    const int value = Serial.read();
    if (value < 0) {
      delay(5);
    } else if (value == '\n') {
      out[used] = '\0';
      return !overflow;
    } else if (value == 0 || value == '\r' || used + 1 >= capacity) {
      overflow = true;
    } else {
      out[used++] = static_cast<char>(value);
    }
  }
  return false;
}

uint64_t syncFromUsbProvisioning() {
  char command[16]{};
  char ssid[33]{};
  char password[65]{};
  if (!readLine(command, sizeof(command)) || strcmp(command, "NET") != 0 ||
      !readLine(ssid, sizeof(ssid)) || !ssid[0] || !readLine(password, sizeof(password))) {
    memset(password, 0, sizeof(password));
    while (Serial.read() >= 0) {}
    Serial.println("REJECT: invalid network provisioning; safe frame retained");
    return 0;
  }
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  WiFi.begin(ssid, password);
  memset(password, 0, sizeof(password));
  const uint32_t joining = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - joining < 20000) delay(100);
  if (WiFi.status() != WL_CONNECTED) {
    WiFi.mode(WIFI_OFF);
    Serial.println("RETRY: Wi-Fi unavailable; safe frame retained");
    return 0;
  }

  configTime(0, 0, "time.google.com", "pool.ntp.org");
  const uint32_t started = millis();
  bool synchronized = false;
  while (millis() - started < 15000) {
    if (sntp_get_sync_status() == SNTP_SYNC_STATUS_COMPLETED) {
      synchronized = true;
      break;
    }
    delay(100);
  }
  const auto seconds = time(nullptr);
  if (sntp_enabled()) sntp_stop();
  WiFi.mode(WIFI_OFF);
  if (!synchronized || seconds < 1735689600 || static_cast<uint64_t>(seconds) >= 4102444800) {
    Serial.println("RETRY: SNTP did not synchronize; safe frame retained");
    return 0;
  }
  wifi_mode_t mode;
  const esp_err_t modeStatus = esp_wifi_get_mode(&mode);
  if (modeStatus != ESP_ERR_WIFI_NOT_INIT && (modeStatus != ESP_OK || mode != WIFI_MODE_NULL)) {
    Serial.println("RETRY: radio did not stop; safe frame retained");
    return 0;
  }
  Serial.printf("PASS: SNTP synchronized epoch=%llu; Wi-Fi off\n", static_cast<unsigned long long>(seconds));
  return seconds;
}
} // namespace panelClock
