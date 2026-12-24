#pragma once

#include <NimBLEDevice.h>
#include <esp_timer.h>
#include <mutex>
#include "runtime-wifi.h"

#if MYNEWT_VAL(BLE_SM_LEGACY) || !MYNEWT_VAL(BLE_SM_SC) || MYNEWT_VAL(BLE_STORE_CONFIG_PERSIST) || MYNEWT_VAL(BLE_SM_SC_DEBUG_KEYS)
#error "The DailyMum runtime requires non-bonded BLE Secure Connections without debug keys"
#endif

namespace dailymum {
class RuntimeBluetooth : private NimBLEServerCallbacks, private NimBLECharacteristicCallbacks {
 public:
  void initialize() {
    if (server_) return;
    NimBLEDevice::init("DailyMum");
    NimBLEDevice::setSecurityAuth(false, true, true);
    NimBLEDevice::setSecurityIOCap(BLE_HS_IO_DISPLAY_ONLY);
    NimBLEDevice::setSecurityInitKey(0);
    NimBLEDevice::setSecurityRespKey(0);

    server_ = NimBLEDevice::createServer();
    server_->setCallbacks(this, false);
    server_->advertiseOnDisconnect(false);
    auto *service = server_->createService("d15c0001-9edd-4dc1-9b3b-c0ea93f8f886");
    auto *status = service->createCharacteristic("d15c0002-9edd-4dc1-9b3b-c0ea93f8f886",
        NIMBLE_PROPERTY::READ | NIMBLE_PROPERTY::READ_ENC | NIMBLE_PROPERTY::READ_AUTHEN, 20);
    auto *command = service->createCharacteristic("d15c0003-9edd-4dc1-9b3b-c0ea93f8f886",
        NIMBLE_PROPERTY::WRITE | NIMBLE_PROPERTY::WRITE_ENC | NIMBLE_PROPERTY::WRITE_AUTHEN, 20);
    status->setCallbacks(this);
    command->setCallbacks(this);
    service->start();
    auto *advertising = NimBLEDevice::getAdvertising();
    advertising->addServiceUUID(service->getUUID());
    advertising->setScanResponse(true);
  }

  bool open(uint32_t passkey) {
    NimBLEDevice::setSecurityPasskey(passkey);
    {
      std::lock_guard<std::mutex> lock(mutex_);
      session_.open(timeMs());
    }
    if (NimBLEDevice::getAdvertising()->start()) return true;
    std::lock_guard<std::mutex> lock(mutex_);
    session_.close();
    return false;
  }

  bool maintain() {
    uint16_t disconnect;
    {
      std::lock_guard<std::mutex> lock(mutex_);
      session_.expire(timeMs());
      if (session_.active()) return true;
      disconnect = peer_;
      peer_ = noPeer;
    }
    NimBLEDevice::getAdvertising()->stop();
    if (disconnect != noPeer) server_->disconnect(disconnect);
    return false;
  }

  void close() {
    std::lock_guard<std::mutex> lock(mutex_);
    session_.close();
  }

  bool beginTest(WifiCandidate &candidate, uint32_t &generation) {
    std::lock_guard<std::mutex> lock(mutex_);
    session_.expire(timeMs());
    return session_.beginTest(candidate, generation);
  }

  bool joined(uint32_t generation) {
    std::lock_guard<std::mutex> lock(mutex_);
    session_.expire(timeMs());
    return session_.joined(generation);
  }

  bool result(uint32_t generation, bool joinedWifi, bool verified) {
    std::lock_guard<std::mutex> lock(mutex_);
    return session_.result(generation, joinedWifi, verified, timeMs());
  }

  bool takePreview(uint32_t &generation) {
    std::lock_guard<std::mutex> lock(mutex_);
    session_.expire(timeMs());
    return session_.takePreview(generation);
  }

  void previewResult(uint32_t generation, bool displayed) {
    std::lock_guard<std::mutex> lock(mutex_);
    session_.previewResult(generation, displayed, timeMs());
  }

  template <typename Save>
  bool save(RuntimeProfile &profile, Save persist) {
    std::lock_guard<std::mutex> lock(mutex_);
    return session_.save(profile, timeMs(), persist);
  }

 private:
  static constexpr uint16_t noPeer = UINT16_MAX;
  NimBLEServer *server_ = nullptr;
  uint16_t peer_ = noPeer;
  bool authenticated_ = false;
  std::mutex mutex_;
  WifiSetupSession session_;

  static uint64_t timeMs() { return esp_timer_get_time() / 1000; }

  static bool protectedLink(const ble_gap_conn_desc &connection) {
    return connection.sec_state.encrypted && connection.sec_state.authenticated && !connection.sec_state.bonded &&
        connection.sec_state.key_size == 16;
  }

  void onConnect(NimBLEServer *server, ble_gap_conn_desc *connection) override {
    {
      std::lock_guard<std::mutex> lock(mutex_);
      session_.expire(timeMs());
      if (session_.active() && peer_ == noPeer) {
        peer_ = connection->conn_handle;
        authenticated_ = false;
        return;
      }
    }
    server->disconnect(connection->conn_handle);
  }

  void onAuthenticationComplete(ble_gap_conn_desc *connection) override {
    std::lock_guard<std::mutex> lock(mutex_);
    if (connection->conn_handle != peer_) return;
    authenticated_ = protectedLink(*connection);
    if (!authenticated_) session_.close();
  }

  void onDisconnect(NimBLEServer *, ble_gap_conn_desc *connection) override {
    std::lock_guard<std::mutex> lock(mutex_);
    if (connection->conn_handle != peer_) return;
    session_.close();
    peer_ = noPeer;
    authenticated_ = false;
  }

  bool authorized(const ble_gap_conn_desc &connection) const {
    return connection.conn_handle == peer_ && authenticated_ && protectedLink(connection);
  }

  void onRead(NimBLECharacteristic *characteristic, ble_gap_conn_desc *connection) override {
    std::lock_guard<std::mutex> lock(mutex_);
    session_.expire(timeMs());
    characteristic->setValue(authorized(*connection) ? statusText(session_.status()) : "closed");
  }

  void onWrite(NimBLECharacteristic *characteristic, ble_gap_conn_desc *connection) override {
    std::lock_guard<std::mutex> lock(mutex_);
    auto value = characteristic->getValue();
    if (authorized(*connection)) session_.command(value.data(), value.size(), timeMs());
    const uint8_t zeros[20]{};
    characteristic->setValue(zeros, sizeof(zeros));
  }

  static const char *statusText(WifiSetupStatus status) {
    switch (status) {
      case WifiSetupStatus::closed: return "closed";
      case WifiSetupStatus::ready: return "ready";
      case WifiSetupStatus::invalid: return "invalid";
      case WifiSetupStatus::queued: return "queued";
      case WifiSetupStatus::joining: return "joining";
      case WifiSetupStatus::checkingAgenda: return "checking";
      case WifiSetupStatus::previewPending:
      case WifiSetupStatus::previewing: return "preview";
      case WifiSetupStatus::confirmation: return "confirm";
      case WifiSetupStatus::wifiFailed: return "wifi-failed";
      case WifiSetupStatus::agendaFailed: return "agenda-failed";
      case WifiSetupStatus::saving: return "saving";
      case WifiSetupStatus::saveFailed: return "save-failed";
      case WifiSetupStatus::saved: return "saved";
    }
    return "closed";
  }
};
} // namespace dailymum
