#include <Arduino.h>
#include <Preferences.h>
#include <SPI.h>
#include <WiFi.h>
#include <atomic>
#include <esp_crt_bundle.h>
#include <esp_sntp.h>
#include <esp_timer.h>
#include <time.h>
#include "epd7in5b_V2.h"
#include "bundle-http.h"
#include "boot_frame.h"
#include "runtime-startup.h"

namespace {
using namespace dailymum;
constexpr uint64_t refreshBudget = 60000;
constexpr uint64_t minimumSpacing = 180000;
constexpr uint64_t admission = 2 * refreshBudget + minimumSpacing;
constexpr int safe = 2;
SemaphoreHandle_t sharedLock = nullptr;
struct Clock { uint64_t epoch; uint64_t uptime; } networkClock{};
struct Config { char ssid[33]; char password[65]; char fileId[80]; } config{};
constexpr char profileNamespace[] = "dailymum";
constexpr char profileKey[] = "runtime-v1";
bool provisioned = false;
bool usableStorage = false;
std::atomic<bool> stopNetwork{false};
std::atomic<bool> networkStopped{true};
std::atomic<bool> firstAttemptFinished{false};
uint64_t startupDeadline = 0;
uint64_t nextRefresh = 0;
uint64_t shownEnd = 0;
uint64_t shownSequence = 0;
int shown = safe;
uint8_t shownDigest[32];
#ifdef DAILYMUM_RUNTIME_BENCH
constexpr uint32_t pollPeriod = 30000;
uint64_t benchEnd = 0;
uint64_t holdAt = 0;
#elif defined(DAILYMUM_RUNTIME_FAST_POLL)
constexpr uint32_t pollPeriod = 30000;
std::atomic<uint32_t> pauseNetworkUntil{0};
bool restartRequested = false;
#else
constexpr uint32_t pollPeriod = 300000;
#endif

uint64_t mono() { return esp_timer_get_time() / 1000; }
uint64_t now(const Clock &clock) { return clock.epoch ? clock.epoch + mono() - clock.uptime : 0; }

struct Lock {
  bool held;
  explicit Lock(TickType_t wait = portMAX_DELAY) : held(xSemaphoreTake(sharedLock, wait) == pdTRUE) {}
  ~Lock() { if (held) xSemaphoreGive(sharedLock); }
};

bool readLine(char *out, size_t capacity) {
  size_t used = 0;
  const auto started = mono();
  while (mono() - started < 3000) {
    const int value = Serial.read();
    if (value < 0) { delay(5); continue; }
    if (value == '\n') { out[used] = 0; return true; }
    if (value < 32 || used + 1 >= capacity) return false;
    out[used++] = value;
  }
  return false;
}

bool validProfile(const Config &profile) {
  if (!memchr(profile.ssid, 0, sizeof(profile.ssid)) || !profile.ssid[0] ||
      !memchr(profile.password, 0, sizeof(profile.password)) ||
      !memchr(profile.fileId, 0, sizeof(profile.fileId)) || !profile.fileId[0]) return false;
  return strspn(profile.fileId, "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-") == strlen(profile.fileId);
}

bool readProfile(Config &profile) {
  return readLine(profile.ssid, sizeof(profile.ssid)) &&
      readLine(profile.password, sizeof(profile.password)) &&
      readLine(profile.fileId, sizeof(profile.fileId)) && validProfile(profile);
}

bool loadProfile(Config &profile) {
  Preferences store;
  if (!store.begin(profileNamespace, true)) return false;
  return store.getBytesLength(profileKey) == sizeof(profile) &&
      store.getBytes(profileKey, &profile, sizeof(profile)) == sizeof(profile) && validProfile(profile);
}

bool saveProfile(const Config &profile) {
  Preferences store;
  return store.begin(profileNamespace) && store.putBytes(profileKey, &profile, sizeof(profile)) == sizeof(profile);
}

bool clearProfile() {
  Preferences store;
  return store.begin(profileNamespace) && (!store.isKey(profileKey) || store.remove(profileKey)) && !store.isKey(profileKey);
}

bool synchronize() {
  configTime(0, 0, "time.google.com", "pool.ntp.org");
  const auto started = mono();
  uint64_t seconds = 0;
  while (mono() - started < 15000) {
    if (sntp_get_sync_status() == SNTP_SYNC_STATUS_COMPLETED) {
      seconds = time(nullptr);
      break;
    }
    delay(100);
  }
  if (sntp_enabled()) sntp_stop();
  if (seconds < 1735689600 || seconds >= 4102444800) return false;
  Lock lock;
  networkClock = {seconds * 1000, mono()};
  Serial.println("PASS: network clock synchronized");
  return true;
}

esp_err_t responseHeader(esp_http_client_event_t *event) {
  if (event->event_id == HTTP_EVENT_ON_HEADER && strcasecmp(event->header_key, "Content-Type") == 0) {
    *static_cast<bool *>(event->user_data) = strcasecmp(event->header_value, "application/octet-stream") == 0;
  }
  return ESP_OK;
}

bool pollDrive() {
  constexpr char endpoint[] = "https://drive.usercontent.google.com/download?export=download&id=";
  const String url = String(endpoint) + config.fileId;
  bool binary = false;
  esp_http_client_config_t options{};
  options.url = url.c_str();
  options.crt_bundle_attach = esp_crt_bundle_attach;
  options.disable_auto_redirect = true;
  options.timeout_ms = 4000;
  options.event_handler = responseHeader;
  options.user_data = &binary;
  const auto client = esp_http_client_init(&options);
  if (!client) return false;
  esp_http_client_set_header(client, "Accept-Encoding", "identity");
  esp_http_client_set_header(client, "Cache-Control", "no-cache");
  const uint32_t started = millis();
  bool completed = false;
  if (esp_http_client_open(client, 0) == ESP_OK &&
      esp_http_client_fetch_headers(client) == bundleBytes && bundleHttp::validResponse(client, binary)) {
    const auto result = bundleHttp::receiveBody(client, started, time(nullptr), [](const Header &candidate, bool changed) {
      Lock lock;
      return receiver::activate(candidate, changed);
    });
    Serial.println(bundleHttp::description(result));
    completed = result != receiver::Result::storageError && result != receiver::Result::rejectedBody;
  } else {
    Serial.println("RETRY: Drive transport incomplete or rejected");
  }
  esp_http_client_cleanup(client);
  return completed;
}

void networkTask(void *) {
  bool synced = false;
  uint64_t nextPoll = 0;
  uint32_t backoff = 15000;
#ifdef DAILYMUM_RUNTIME_BENCH
  bool held = false;
#endif
  WiFi.persistent(false);
  while (!stopNetwork.load()) {
#ifdef DAILYMUM_RUNTIME_BENCH
    uint64_t hold;
    { Lock lock; hold = holdAt; }
    if (hold && !held && mono() >= hold) {
      held = true;
      Serial.printf("BENCH network hold start uptime_ms=%llu\n", static_cast<unsigned long long>(mono()));
      delay(90000);
      Serial.printf("BENCH network hold end uptime_ms=%llu\n", static_cast<unsigned long long>(mono()));
    }
    if (hold && !held && mono() + 90000 >= hold) { delay(100); continue; }
#endif
    if (mono() < nextPoll) { delay(100); continue; }
#ifdef DAILYMUM_RUNTIME_FAST_POLL
    const uint32_t paused = pauseNetworkUntil.load();
    if (paused && static_cast<int32_t>(paused - millis()) > 0) { delay(100); continue; }
    if (paused && pauseNetworkUntil.exchange(0) == paused) Serial.println("BENCH network restored");
#endif
    WiFi.mode(WIFI_STA);
    WiFi.setAutoReconnect(false);
    WiFi.begin(config.ssid, config.password);
    const auto joining = mono();
    while (WiFi.status() != WL_CONNECTED && mono() - joining < 20000) delay(100);
    bool completed = false;
    if (WiFi.status() == WL_CONNECTED) {
      if (!synced) synced = synchronize();
      completed = synced && pollDrive();
    } else {
      Serial.println("RETRY: Wi-Fi unavailable");
    }
    WiFi.mode(WIFI_OFF);
    firstAttemptFinished.store(true);
    nextPoll = mono() + (completed ? pollPeriod : backoff);
    backoff = completed ? 15000 : min(backoff * 2, static_cast<uint32_t>(300000));
  }
  WiFi.mode(WIFI_OFF);
  config = {};
  networkStopped.store(true);
  vTaskDelete(nullptr);
}

bool sendStored(Epd &panel, const Header &expected, int index) {
  Lock lock(pdMS_TO_TICKS(100));
  if (!lock.held || !receiver::hasActive || memcmp(receiver::active.frames[index], expected.frames[index], 32) != 0) return false;
  File file = LittleFS.open(receiver::activePath, FILE_READ);
  const size_t start = headerBytes + index * frameBytes;
  if (!file || !file.seek(start)) return false;
  uint8_t bytes[1024], digest[32];
  mbedtls_sha256_context sha;
  mbedtls_sha256_init(&sha);
  bool valid = mbedtls_sha256_starts_ret(&sha, 0) == 0;
  for (size_t pos = 0; valid && pos < frameBytes; pos += sizeof(bytes)) {
    const size_t count = min(sizeof(bytes), frameBytes - pos);
    valid = file.read(bytes, count) == count && mbedtls_sha256_update_ret(&sha, bytes, count) == 0;
  }
  valid = valid && mbedtls_sha256_finish_ret(&sha, digest) == 0 && memcmp(digest, expected.frames[index], 32) == 0;
  mbedtls_sha256_free(&sha);
  if (!valid || !file.seek(start)) return false;
  for (size_t plane = 0; plane < 2; ++plane) {
    panel.SendCommand(plane ? 0x13 : 0x10);
    for (size_t pos = 0; pos < planeBytes; pos += sizeof(bytes)) {
      const size_t count = min(sizeof(bytes), planeBytes - pos);
      if (file.read(bytes, count) != count) return false;
      for (size_t i = 0; i < count; ++i) panel.SendData(plane ? bytes[i] : ~bytes[i]);
    }
  }
  return true;
}

bool refresh(int index, const Header &header) {
  const auto started = mono();
  Epd panel;
  if (panel.Init() != 0) return false;
  if (index == safe) {
    for (size_t plane = 0; plane < 2; ++plane) {
      panel.SendCommand(plane ? 0x13 : 0x10);
      for (size_t i = 0; i < planeBytes; ++i) {
        const uint8_t byte = bootFrame[plane * planeBytes + i];
        panel.SendData(plane ? byte : ~byte);
      }
    }
  } else if (!sendStored(panel, header, index)) {
    panel.Sleep();
    SPI.endTransaction();
    return false;
  }
  const char *name = index == safe ? "safe" : index == 0 ? "normal" : "programme";
  Serial.printf("START runtime %s uptime_ms=%llu\n", name, static_cast<unsigned long long>(started));
  if (index != safe) {
    Serial.printf("FRAME sequence=%llu sha256=", static_cast<unsigned long long>(header.sequence));
    for (auto byte : header.frames[index]) Serial.printf("%02x", byte);
    Serial.println();
  }
  panel.SendCommand(0x12);
  delay(100);
  panel.WaitUntilIdle();
  panel.Sleep();
  SPI.endTransaction();
  const auto finished = mono();
  nextRefresh = finished + minimumSpacing;
  shown = index;
  Serial.printf("SLEEP runtime %s uptime_ms=%llu\n", name, static_cast<unsigned long long>(finished));
  return true;
}

void tick() {
  const auto uptime = mono();
  if (uptime < nextRefresh) return;
  const bool starting = startupDeadline != 0;
  Clock clock{};
  Header candidate{};
  bool available;
  {
    Lock lock(pdMS_TO_TICKS(100));
    if (!lock.held) return;
    clock = networkClock;
    available = receiver::hasActive;
    if (available) candidate = receiver::active;
  }
  const auto timestamp = now(clock);
  if (!timestamp && !starting) return;
#ifdef DAILYMUM_RUNTIME_BENCH
  if (!benchEnd && shown == safe && available && candidate.issued <= timestamp / 1000 &&
      candidate.normal * 1000 >= timestamp + admission + 1000) {
    benchEnd = timestamp + admission + 1000;
    Lock lock;
    holdAt = mono() + admission + 1000 - refreshBudget - 15000;
    Serial.printf("BENCH synthetic deadline uptime_ms=%llu\n", static_cast<unsigned long long>(holdAt + refreshBudget + 15000));
  }
  if (benchEnd) {
    candidate.normal = min(candidate.normal, benchEnd / 1000);
    candidate.programme = min(candidate.programme, benchEnd / 1000);
  }
#endif
  const bool due = shown != safe && timestamp + refreshBudget >= shownEnd;
  if (!due && shown != safe && (!available || candidate.sequence <= shownSequence)) return;
  int next = safe;
  if (timestamp && available && candidate.issued <= timestamp / 1000) {
    if (candidate.normal * 1000 >= timestamp + admission) next = 0;
    else if (candidate.programme * 1000 >= timestamp + admission) next = 1;
  }
  if (starting) {
    if (!startupMayRefresh(uptime, startupDeadline, next != safe, firstAttemptFinished.load())) return;
  } else if (next == safe && (shown == safe || !due)) return;
  if (next != safe && shown == next && memcmp(shownDigest, candidate.frames[next], 32) == 0) {
    shownSequence = candidate.sequence;
    shownEnd = (next == 0 ? candidate.normal : candidate.programme) * 1000;
    return;
  }
  const auto priorDeadline = shownEnd;
  if (!refresh(next, candidate)) {
    if (next == safe || (!due && !starting) || !refresh(safe, {})) return;
    next = safe;
  }
  startupDeadline = 0;
  if (next == safe) {
    if (due) Serial.printf("EXPIRY margin_ms=%lld\n", static_cast<long long>(priorDeadline) - static_cast<long long>(now(clock)));
  } else {
    shownSequence = candidate.sequence;
    shownEnd = (next == 0 ? candidate.normal : candidate.programme) * 1000;
    memcpy(shownDigest, candidate.frames[next], 32);
  }
}

bool startNetwork() {
  stopNetwork.store(false);
  networkStopped.store(false);
  firstAttemptFinished.store(false);
  provisioned = xTaskCreatePinnedToCore(networkTask, "drive", 12288, nullptr, 1, nullptr, 0) == pdPASS;
  if (!provisioned) {
    config = {};
    networkStopped.store(true);
  }
  return provisioned;
}

bool handleSerial() {
  char command[12]{};
  if (!readLine(command, sizeof(command))) return false;
#ifdef DAILYMUM_RUNTIME_FAST_POLL
  if (strcmp(command, "REBOOT") == 0) {
    restartRequested = true;
    Serial.println("BENCH restart requested");
    return true;
  }
  if (strcmp(command, "NETPAUSE") == 0 && provisioned) {
    uint32_t idle = 0;
    if (pauseNetworkUntil.compare_exchange_strong(idle, millis() + 45000)) {
      Serial.println("BENCH network paused");
      return true;
    }
    return false;
  }
#endif
  if (strcmp(command, "CLEAR") == 0) {
    if (!clearProfile()) return false;
    stopNetwork.store(true);
    Serial.println("PASS: saved Wi-Fi profile removed");
    return true;
  }
  const bool save = strcmp(command, "SAVE") == 0;
  if (provisioned || (!save && strcmp(command, "RUN") != 0)) return false;
  Config pending{};
  if (!readProfile(pending) || (save && !saveProfile(pending))) return false;
  config = pending;
  if (save) Serial.println("PASS: Wi-Fi profile saved");
  return startNetwork();
}
} // namespace

void setup() {
  Serial.begin(115200);
  delay(1500);
  sharedLock = xSemaphoreCreateMutex();
  if (!sharedLock) { Serial.println("FAIL: could not initialize runtime"); return; }
  usableStorage = receiver::begin();
  if (usableStorage && loadProfile(config)) {
    if (startNetwork()) {
      startupDeadline = mono() + startupWindowMs;
      Serial.println("PASS: loaded saved Wi-Fi profile");
      return;
    }
    Serial.println("FAIL: could not start saved Wi-Fi profile");
  }
  config = {};
  if (!refresh(safe, {})) Serial.println("FAIL: could not initialize safe display");
  if (!usableStorage) Serial.println("FAIL: could not mount runtime storage");
  else Serial.println("READY: provision runtime after safe boot");
}

void loop() {
  if (provisioned && networkStopped.load()) provisioned = false;
  if (usableStorage && Serial.available() && !handleSerial()) {
    while (Serial.read() >= 0) {}
    Serial.println("REJECT: runtime provisioning failed");
  }
#ifdef DAILYMUM_RUNTIME_FAST_POLL
  // Keep the normal refresh spacing even when the bench requests a restart.
  if (restartRequested && mono() >= nextRefresh) ESP.restart();
#endif
  if (usableStorage) tick();
  delay(50);
}
