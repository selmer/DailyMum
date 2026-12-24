#include <Arduino.h>
#include <Preferences.h>
#include <SPI.h>
#include <WiFi.h>
#include <atomic>
#include <esp_crt_bundle.h>
#include <esp_sntp.h>
#include <esp_system.h>
#include <esp_timer.h>
#include <sys/time.h>
#include <time.h>
#include "epd7in5b_V2.h"
#include "bundle-http.h"
#include "boot_frame.h"
#include "runtime-startup.h"
#include "runtime-bluetooth.h"
#include "runtime-pairing-frame.h"

// Arduino's prebuilt ESP-IDF normally saves task stacks to the coredump partition.
// The runtime build wraps that writer, leaving panic reporting and partitions intact.
extern "C" void __wrap_esp_core_dump_to_flash(void *) {}

namespace {
using namespace dailymum;
constexpr uint64_t refreshBudget = 60000;
constexpr uint64_t minimumSpacing = 180000;
constexpr uint64_t admission = 2 * refreshBudget + minimumSpacing;
constexpr int safe = 2;
constexpr int pairing = 3;
constexpr int bootButtonPin = 0;
SemaphoreHandle_t sharedLock = nullptr;
struct Clock { uint64_t epoch; uint64_t uptime; } networkClock{};
struct CandidateAgenda { Header header; Clock clock; uint32_t generation; } candidateAgenda{};
Clock displayedPreviewClock{};
RuntimeProfile config{};
RuntimeBluetooth bluetooth;
bool provisioned = false;
bool usableStorage = false;
bool setupRequested = false;
bool setupFrameShown = false;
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

#if defined(DAILYMUM_RUNTIME_USB_PROVISION) || defined(DAILYMUM_RUNTIME_BENCH) || defined(DAILYMUM_RUNTIME_FAST_POLL)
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

bool readProfile(RuntimeProfile &profile) {
  return readLine(profile.primary.ssid, sizeof(profile.primary.ssid)) &&
      readLine(profile.primary.password, sizeof(profile.primary.password)) &&
      readLine(profile.fileId, sizeof(profile.fileId)) && validProfile(profile);
}
#endif

bool loadProfile(RuntimeProfile &profile) {
  Preferences store;
  return store.begin(profileNamespace, true) && loadRuntimeProfile(store, profile);
}

bool saveProfile(const RuntimeProfile &profile) {
  Preferences store;
  return store.begin(profileNamespace) && store.putBytes(profileKey, &profile, sizeof(profile)) == sizeof(profile);
}

#if defined(DAILYMUM_RUNTIME_USB_PROVISION) || defined(DAILYMUM_RUNTIME_BENCH) || defined(DAILYMUM_RUNTIME_FAST_POLL)
bool clearProfile() {
  Preferences store;
  return store.begin(profileNamespace) &&
      (!store.isKey(legacyProfileKey) || store.remove(legacyProfileKey)) &&
      (!store.isKey(profileKey) || store.remove(profileKey));
}
#endif

Clock synchronize() {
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
  if (seconds < 1735689600 || seconds >= 4102444800) return {};
  return {seconds * 1000, mono()};
}

esp_err_t responseHeader(esp_http_client_event_t *event) {
  if (event->event_id == HTTP_EVENT_ON_HEADER && strcasecmp(event->header_key, "Content-Type") == 0) {
    *static_cast<bool *>(event->user_data) = strcasecmp(event->header_value, "application/octet-stream") == 0;
  }
  return ESP_OK;
}

bool pollDrive(const char *fileId, const Clock &clock, uint32_t generation = 0) {
  constexpr char endpoint[] = "https://drive.usercontent.google.com/download?export=download&id=";
  const String url = String(endpoint) + fileId;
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
    const auto result = bundleHttp::receiveBody(client, started, now(clock) / 1000, [&](const Header &candidate, bool changed) {
      Lock lock;
      if (generation) {
        if (!LittleFS.rename(receiver::stagePath, receiver::candidatePath)) return false;
        candidateAgenda = {candidate, clock, generation};
        return true;
      }
      return receiver::activate(candidate, changed);
    }, generation != 0);
    Serial.println(bundleHttp::description(result));
    completed = result == receiver::Result::activated || result == receiver::Result::unchanged ||
        result == receiver::Result::verified;
  } else {
    Serial.println("RETRY: Drive transport incomplete or rejected");
  }
  esp_http_client_cleanup(client);
  return completed;
}

void discardCandidate(uint32_t generation = 0) {
  Lock lock;
  if (!candidateAgenda.generation || (generation && candidateAgenda.generation != generation)) return;
  candidateAgenda = {};
  if (!LittleFS.remove(receiver::candidatePath)) Serial.println("WARN: candidate agenda cleanup deferred");
}

bool testAgenda(const Clock &trustedClock, uint32_t generation) {
  if (trustedClock.epoch) return pollDrive(config.fileId, trustedClock, generation);
  // TLS needs wall time. While the worker owns the radio, give it temporary time
  // without publishing that clock to the running display or subsequent polls.
  struct timeval previous{};
  if (gettimeofday(&previous, nullptr) != 0) return false;
  const int64_t started = esp_timer_get_time();
  const Clock testClock = synchronize();
  const bool verified = testClock.epoch && pollDrive(config.fileId, testClock, generation);
  const int64_t elapsed = esp_timer_get_time() - started + previous.tv_usec;
  previous.tv_sec += elapsed / 1000000;
  previous.tv_usec = elapsed % 1000000;
  if (settimeofday(&previous, nullptr) != 0) return false;
  return verified;
}

bool joinWifi(const WifiCredentials &network) {
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  WiFi.begin(network.ssid, network.password);
  const auto joining = mono();
  while (mono() - joining < 20000) {
    if (WiFi.status() == WL_CONNECTED && WiFi.SSID() == network.ssid) return true;
    delay(100);
  }
  return false;
}

void networkTask(void *) {
  Clock pollingClock{};
  uint64_t nextPoll = 0;
  uint32_t backoff = 15000;
#ifdef DAILYMUM_RUNTIME_BENCH
  bool held = false;
#endif
  WiFi.persistent(false);
  while (!stopNetwork.load()) {
    if (bluetooth.save(config, saveProfile)) {
      Serial.println("PASS: confirmed Wi-Fi profile saved");
      pollingClock = {};
      nextPoll = 0;
    }
    WifiCandidate candidate{};
    uint32_t generation = 0;
    if (bluetooth.beginTest(candidate, generation)) {
      const bool joined = joinWifi(candidate.primary);
      const bool verified = joined && bluetooth.joined(generation) && testAgenda(pollingClock, generation);
      WiFi.mode(WIFI_OFF);
      if (!bluetooth.result(generation, joined, verified) || !verified) discardCandidate(generation);
    }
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
    const bool completed = pollConfiguredNetworks(config, [&](const WifiCredentials &network) {
      if (stopNetwork.load()) return false;
      Serial.println(&network == &config.primary ? "TRY: primary Wi-Fi" : "TRY: fallback Wi-Fi");
      bool received = false;
      if (joinWifi(network)) {
        if (!pollingClock.epoch) {
          pollingClock = synchronize();
          if (pollingClock.epoch) {
            Lock lock;
            networkClock = pollingClock;
            Serial.println("PASS: network clock synchronized");
          }
        }
        received = pollingClock.epoch && pollDrive(config.fileId, pollingClock);
      } else {
        Serial.println("RETRY: Wi-Fi unavailable");
      }
      WiFi.mode(WIFI_OFF);
      return received;
    });
    firstAttemptFinished.store(true);
    nextPoll = mono() + (completed ? pollPeriod : backoff);
    backoff = completed ? 15000 : min(backoff * 2, static_cast<uint32_t>(300000));
  }
  WiFi.mode(WIFI_OFF);
  config = {};
  networkStopped.store(true);
  vTaskDelete(nullptr);
}

bool sendStored(Epd &panel, const Header &expected, int index, bool preview) {
  Lock lock(pdMS_TO_TICKS(100));
  if (!lock.held) return false;
  const Header &available = preview ? candidateAgenda.header : receiver::active;
  if ((preview ? !candidateAgenda.generation : !receiver::hasActive) ||
      memcmp(available.frames[index], expected.frames[index], 32) != 0) return false;
  File file = LittleFS.open(preview ? receiver::candidatePath : receiver::activePath, FILE_READ);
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

bool refresh(int index, const Header &header, uint32_t passkey = 0, bool preview = false) {
  const auto started = mono();
  Epd panel;
  if (panel.Init() != 0) return false;
  if (index == safe || index == pairing) {
    size_t run = 0;
    uint8_t count = 0;
    uint8_t byte = 0;
    for (size_t plane = 0; plane < 2; ++plane) {
      panel.SendCommand(plane ? 0x13 : 0x10);
      for (size_t i = 0; i < planeBytes; ++i) {
        if (index == pairing) panel.SendData(plane ? 0 : pairingFrameByte(i, passkey));
        else {
          if (!count) {
            count = bootFrameRuns[run++];
            byte = bootFrameRuns[run++];
          }
          --count;
          panel.SendData(plane ? byte : ~byte);
        }
      }
    }
  } else if (!sendStored(panel, header, index, preview)) {
    panel.Sleep();
    SPI.endTransaction();
    return false;
  }
  const char *name = preview ? "setup-preview" :
      index == pairing ? "pairing" : index == safe ? "safe" : index == 0 ? "normal" : "programme";
  Serial.printf("START runtime %s uptime_ms=%llu\n", name, static_cast<unsigned long long>(started));
  if (index != safe && index != pairing) {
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

int eligibleFrame(const Header &edition, uint64_t timestamp) {
  if (!timestamp || edition.issued > timestamp / 1000) return safe;
  if (edition.normal * 1000 >= timestamp + admission) return 0;
  return edition.programme * 1000 >= timestamp + admission ? 1 : safe;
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
  int next = available ? eligibleFrame(candidate, timestamp) : safe;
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

void previewCandidate(uint32_t generation) {
  CandidateAgenda preview{};
  {
    Lock lock;
    preview = candidateAgenda;
  }
  const int frame = eligibleFrame(preview.header, now(preview.clock));
  const bool displayed = preview.generation == generation && frame != safe &&
      refresh(frame, preview.header, 0, true);
  if (displayed) {
    displayedPreviewClock = preview.clock;
    shownEnd = (frame == 0 ? preview.header.normal : preview.header.programme) * 1000;
  }
  discardCandidate(generation);
  bluetooth.previewResult(generation, displayed);
}

bool tickWifiSetup() {
  static uint64_t pressedAt = 0;
  static bool held = false;
  const uint64_t uptime = mono();
  if (digitalRead(bootButtonPin) == HIGH) {
    pressedAt = 0;
    held = false;
  } else if (!pressedAt) {
    pressedAt = uptime;
  } else if (!held && uptime - pressedAt >= 1500) {
    held = true;
    if (!setupFrameShown && provisioned) setupRequested = true;
  }

  if (setupFrameShown) {
    if (displayedPreviewClock.epoch && now(displayedPreviewClock) + refreshBudget >= shownEnd) bluetooth.close();
    if (bluetooth.maintain()) {
      uint32_t generation;
      if (uptime >= nextRefresh && bluetooth.takePreview(generation)) previewCandidate(generation);
      return true;
    }
    setupFrameShown = false;
    displayedPreviewClock = {};
    discardCandidate();
    shown = safe;
    startupDeadline = uptime;
  }
  if (setupRequested && provisioned && uptime >= nextRefresh && !startupDeadline) {
    setupRequested = false;
    bluetooth.initialize();
    const uint32_t passkey = 100000 + (esp_random() % 900000);
    if (!refresh(pairing, {}, passkey)) return false;
    if (bluetooth.open(passkey)) {
      setupFrameShown = true;
      return true;
    }
    shown = safe;
    startupDeadline = mono();
  }
  return false;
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

#if defined(DAILYMUM_RUNTIME_USB_PROVISION) || defined(DAILYMUM_RUNTIME_BENCH) || defined(DAILYMUM_RUNTIME_FAST_POLL)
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
  RuntimeProfile pending{};
  if (!readProfile(pending) || (save && !saveProfile(pending))) return false;
  config = pending;
  if (save) Serial.println("PASS: Wi-Fi profile saved");
  return startNetwork();
}
#endif
} // namespace

void setup() {
  Serial.begin(115200);
  pinMode(bootButtonPin, INPUT_PULLUP);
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
  else Serial.println("READY: no saved agenda destination");
}

void loop() {
  if (provisioned && networkStopped.load()) provisioned = false;
#if defined(DAILYMUM_RUNTIME_USB_PROVISION) || defined(DAILYMUM_RUNTIME_BENCH) || defined(DAILYMUM_RUNTIME_FAST_POLL)
  if (usableStorage && Serial.available() && !handleSerial()) {
    while (Serial.read() >= 0) {}
    Serial.println("REJECT: runtime provisioning failed");
  }
#endif
#ifdef DAILYMUM_RUNTIME_FAST_POLL
  // Keep the normal refresh spacing even when the bench requests a restart.
  if (restartRequested && mono() >= nextRefresh) ESP.restart();
#endif
  if (usableStorage && !tickWifiSetup()) tick();
  delay(50);
}
