#include <WiFi.h>
#include <esp_crt_bundle.h>
#include <esp_http_client.h>
#include <mbedtls/sha256.h>
#include <time.h>

namespace {
constexpr int fixtureSize = 288256;
constexpr uint32_t pollIntervalMs = 60000;
constexpr char digestA[] = "8e2774a9ae240366511db640166fcb68b3df943dded14dfc583cbb34797d2e87";
constexpr char digestB[] = "fefca02c958d7e9a2d833d11335feba20bc6f82a2b1e5a9ac1efce90d57de4f0";
constexpr char endpoint[] = "https://drive.usercontent.google.com/download?export=download&id=";

struct Network {
  char ssid[33];
  char password[65];
};
Network primaryNetwork{};
Network backupNetwork{};
char fileId[80] = {};

bool readLine(char *out, size_t size) {
  size_t used = 0;
  bool overflow = false;
  const uint32_t start = millis();
  while (millis() - start < 30000) {
    const int value = Serial.read();
    if (value < 0) {
      delay(5);
      continue;
    }
    if (value == '\n') {
      if (used && out[used - 1] == '\r') --used;
      out[used] = '\0';
      return !overflow;
    }
    if (value == 0 || used + 1 >= size) overflow = true;
    else out[used++] = static_cast<char>(value);
  }
  return false;
}

bool readConfiguration() {
  char line[82] = {};
  if (!readLine(line, sizeof(line)) || strcmp(line, "PROBE") != 0) return false;
  for (Network *network : {&primaryNetwork, &backupNetwork}) {
    if (!readLine(line, sizeof(line)) || strlen(line) >= sizeof(network->ssid)) return false;
    strcpy(network->ssid, line);
    if (!readLine(line, sizeof(line))) return false;
    const size_t length = strlen(line);
    const bool valid = length == 0 || (network->ssid[0] && length >= 8 && length < sizeof(network->password));
    if (valid) strcpy(network->password, line);
    memset(line, 0, sizeof(line));
    if (!valid) return false;
  }
  if (!primaryNetwork.ssid[0]) return false;
  if (!readLine(line, sizeof(line)) || strlen(line) >= sizeof(fileId)) return false;
  if (strspn(line, "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-") != strlen(line)) return false;
  strcpy(fileId, line);
  return true;
}

esp_err_t onHeader(esp_http_client_event_t *event) {
  if (event->event_id == HTTP_EVENT_ON_HEADER &&
      strcasecmp(event->header_key, "Content-Type") == 0) {
    *static_cast<bool *>(event->user_data) = strcasecmp(event->header_value, "application/octet-stream") == 0;
  }
  return ESP_OK;
}

char download(esp_http_client_handle_t client, bool &binaryResponse) {
  binaryResponse = false;
  const unsigned long started = millis();
  if (esp_http_client_open(client, 0) != ESP_OK) {
    Serial.println("FAIL: HTTPS connection");
    return 0;
  }
  const int length = esp_http_client_fetch_headers(client);
  const int status = esp_http_client_get_status_code(client);
  if (status != 200 || length != fixtureSize || !binaryResponse) {
    Serial.printf("FAIL: HTTP=%d bytes=%d binary=%d\n", status, length, binaryResponse);
    esp_http_client_close(client);
    return 0;
  }

  mbedtls_sha256_context sha;
  mbedtls_sha256_init(&sha);
  bool valid = mbedtls_sha256_starts_ret(&sha, 0) == 0;
  uint8_t bytes[2048];
  int total = 0;
  while (valid && total < fixtureSize && millis() - started < 45000) {
    const int remaining = fixtureSize - total;
    const int count = esp_http_client_read(client, reinterpret_cast<char *>(bytes), min(remaining, static_cast<int>(sizeof(bytes))));
    if (count <= 0) break;
    total += count;
    valid = mbedtls_sha256_update_ret(&sha, bytes, count) == 0;
  }
  valid = valid && total == fixtureSize && millis() - started < 45000 && esp_http_client_is_complete_data_received(client);
  uint8_t digest[32];
  valid = valid && mbedtls_sha256_finish_ret(&sha, digest) == 0;
  mbedtls_sha256_free(&sha);
  esp_http_client_close(client);
  if (!valid) {
    Serial.printf("FAIL: incomplete or late body (%d bytes)\n", total);
    return 0;
  }

  char hex[65];
  for (size_t i = 0; i < sizeof(digest); ++i) snprintf(hex + i * 2, 3, "%02x", digest[i]);
  const char fixture = strcmp(hex, digestA) == 0 ? 'A' : strcmp(hex, digestB) == 0 ? 'B' : 0;
  Serial.printf("%s: bytes=%d sha256=%s elapsed_ms=%lu heap=%u\n",
                fixture ? "PASS" : "FAIL unknown fixture", total, hex, millis() - started, ESP.getFreeHeap());
  if (fixture) Serial.printf("Fixture %c\n", fixture);
  return fixture;
}

bool connectNetwork(const Network &network) {
  if (!network.ssid[0]) return false;
  WiFi.begin(network.ssid, network.password);
  const uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) delay(100);
  return WiFi.status() == WL_CONNECTED;
}

void runProbe() {
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  if (connectNetwork(primaryNetwork)) {
    Serial.println("PASS: primary Wi-Fi connected");
  } else {
    Serial.println("Primary Wi-Fi unavailable; trying backup if configured");
    WiFi.disconnect();
    if (!connectNetwork(backupNetwork)) {
      Serial.println("FAIL: Wi-Fi connection timed out");
      return;
    }
    Serial.println("PASS: backup Wi-Fi connected");
  }

  if (!fileId[0]) {
    Serial.println("DONE: Wi-Fi-only probe");
    return;
  }

  configTime(0, 0, "time.google.com", "pool.ntp.org");
  const uint32_t clockStart = millis();
  while (time(nullptr) < 1735689600 && millis() - clockStart < 15000) delay(100);
  if (time(nullptr) < 1735689600) {
    Serial.println("FAIL: TLS clock unavailable");
    return;
  }

  const String url = String(endpoint) + fileId;
  bool binaryResponse = false;
  esp_http_client_config_t config{};
  config.url = url.c_str();
  config.crt_bundle_attach = esp_crt_bundle_attach;
  config.disable_auto_redirect = true;
  config.timeout_ms = 4000;
  config.event_handler = onHeader;
  config.user_data = &binaryResponse;
  const auto client = esp_http_client_init(&config);
  if (!client) {
    Serial.println("FAIL: HTTPS initialization");
    return;
  }
  esp_http_client_set_header(client, "Accept-Encoding", "identity");
  esp_http_client_set_header(client, "Cache-Control", "no-cache");
  bool sawA = false;
  bool sawB = false;
  for (int attempt = 0; attempt < 5; ++attempt) {
    const char fixture = download(client, binaryResponse);
    sawA |= fixture == 'A';
    sawB |= fixture == 'B';
    if (sawA && sawB) break;
    if (attempt < 4) delay(pollIntervalMs);
  }
  Serial.println(sawA && sawB ? "DONE: both fixtures fetched at the same URL" : "FAIL: both fixtures were not observed");
  esp_http_client_cleanup(client);
}
} // namespace

void setup() {
  Serial.begin(115200);
  delay(1500);
  Serial.println("READY: DailyMum Drive probe over USB");
}

void loop() {
  if (!Serial.available()) {
    delay(25);
    return;
  }
  if (readConfiguration()) {
    runProbe();
    WiFi.disconnect(true);
  } else {
    Serial.println("FAIL: invalid probe configuration");
    while (Serial.available()) Serial.read();
  }
  primaryNetwork = {};
  backupNetwork = {};
  memset(fileId, 0, sizeof(fileId));
  Serial.println("READY: DailyMum Drive probe over USB");
}
