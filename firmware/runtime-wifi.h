#pragma once

#include <stddef.h>
#include <stdint.h>
#include <string.h>

namespace dailymum {
struct WifiCredentials {
  char ssid[33];
  char password[65];
};

struct RuntimeProfileV1 {
  char ssid[33];
  char password[65];
  char fileId[80];
};

struct RuntimeProfile {
  WifiCredentials primary;
  WifiCredentials fallback;
  char fileId[80];
};

constexpr char profileNamespace[] = "dailymum";
constexpr char legacyProfileKey[] = "runtime-v1";
constexpr char profileKey[] = "runtime-v2";

inline bool validNetwork(const WifiCredentials &network) {
  return network.ssid[0] && memchr(network.ssid, 0, sizeof(network.ssid)) &&
      memchr(network.password, 0, sizeof(network.password));
}

inline bool validSetupNetwork(const WifiCredentials &network) {
  if (!validNetwork(network)) return false;
  const size_t length = strlen(network.password);
  return length == 0 || (length >= 8 && length <= 63) ||
      (length == 64 && strspn(network.password, "0123456789abcdefABCDEF") == length);
}

inline bool validProfile(const RuntimeProfile &profile) {
  return validNetwork(profile.primary) &&
      (profile.fallback.ssid[0] ? validNetwork(profile.fallback) : !profile.fallback.password[0]) &&
      profile.fileId[0] && memchr(profile.fileId, 0, sizeof(profile.fileId)) &&
      strspn(profile.fileId, "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-") == strlen(profile.fileId);
}

template <typename Store>
bool loadRuntimeProfile(Store &store, RuntimeProfile &profile) {
  RuntimeProfile next{};
  if (store.getBytesLength(profileKey) == sizeof(next) &&
      store.getBytes(profileKey, &next, sizeof(next)) == sizeof(next) && validProfile(next)) {
    profile = next;
    return true;
  }
  RuntimeProfileV1 legacy{};
  if (store.getBytesLength(legacyProfileKey) != sizeof(legacy) ||
      store.getBytes(legacyProfileKey, &legacy, sizeof(legacy)) != sizeof(legacy)) return false;
  memcpy(next.primary.ssid, legacy.ssid, sizeof(legacy.ssid));
  memcpy(next.primary.password, legacy.password, sizeof(legacy.password));
  memcpy(next.fileId, legacy.fileId, sizeof(legacy.fileId));
  next.fallback = {};
  if (!validProfile(next)) return false;
  profile = next;
  return true;
}

template <typename Attempt>
bool pollConfiguredNetworks(const RuntimeProfile &profile, Attempt attempt) {
  return attempt(profile.primary) || (profile.fallback.ssid[0] && attempt(profile.fallback));
}

struct WifiCandidate {
  WifiCredentials primary;
  WifiCredentials fallback;
  bool replaceFallback;

  RuntimeProfile applyTo(const RuntimeProfile &current) const {
    RuntimeProfile next = current;
    next.primary = primary;
    if (replaceFallback) next.fallback = fallback;
    return next;
  }
};

enum class WifiSetupStatus {
  closed, ready, invalid, queued, joining, checkingAgenda, previewPending, previewing, confirmation,
  wifiFailed, agendaFailed, saving, saveFailed, saved
};

// All calls against a given session are serialized by its caller.
class WifiSetupSession {
 public:
  void open(uint64_t now) {
    close();
    status_ = WifiSetupStatus::ready;
    deadline_ = now + sessionMs;
  }

  void close() {
    ++generation_;
    status_ = WifiSetupStatus::closed;
    candidate_ = {};
    invalidFields_ = 0;
  }

  void expire(uint64_t now) {
    if (active() && now >= deadline_) close();
  }

  bool active() const { return status_ != WifiSetupStatus::closed; }
  WifiSetupStatus status() const { return status_; }

  void command(const uint8_t *input, size_t length, uint64_t now) {
    expire(now);
    if (!active() || status_ == WifiSetupStatus::saved || !length || length > 20) return;
    if (length == 6 && memcmp(input, "CANCEL", 6) == 0) {
      close();
    } else if (status_ == WifiSetupStatus::confirmation && length == 4 && memcmp(input, "SAVE", 4) == 0) {
      status_ = WifiSetupStatus::saving;
    } else if (editable()) {
      if (length == 4 && memcmp(input, "TEST", 4) == 0) {
        status_ = !invalidFields_ && validSetupNetwork(candidate_.primary) &&
            (!candidate_.replaceFallback || !candidate_.fallback.ssid[0] || validSetupNetwork(candidate_.fallback))
            ? WifiSetupStatus::queued : WifiSetupStatus::invalid;
      } else if (length == 4 && memcmp(input, "KEEP", 4) == 0) {
        candidate_.fallback = {};
        candidate_.replaceFallback = false;
        invalidFields_ &= ~(fallbackName | fallbackPassword);
        status_ = WifiSetupStatus::ready;
      } else {
        status_ = field(input, length) ? WifiSetupStatus::ready : WifiSetupStatus::invalid;
      }
    } else {
      return;
    }
    if (active()) deadline_ = now + sessionMs;
  }

  bool beginTest(WifiCandidate &candidate, uint32_t &generation) {
    if (status_ != WifiSetupStatus::queued) return false;
    candidate = candidate_;
    generation = generation_;
    status_ = WifiSetupStatus::joining;
    return true;
  }

  bool joined(uint32_t generation) {
    if (generation != generation_ || status_ != WifiSetupStatus::joining) return false;
    status_ = WifiSetupStatus::checkingAgenda;
    return true;
  }

  bool result(uint32_t generation, bool joinedWifi, bool verified, uint64_t now) {
    expire(now);
    if (generation != generation_ || status_ != (joinedWifi ? WifiSetupStatus::checkingAgenda : WifiSetupStatus::joining)) return false;
    if (!joinedWifi) status_ = WifiSetupStatus::wifiFailed;
    else status_ = verified ? WifiSetupStatus::previewPending : WifiSetupStatus::agendaFailed;
    deadline_ = now + sessionMs;
    return true;
  }

  bool takePreview(uint32_t &generation) {
    if (status_ != WifiSetupStatus::previewPending) return false;
    generation = generation_;
    status_ = WifiSetupStatus::previewing;
    return true;
  }

  void previewResult(uint32_t generation, bool displayed, uint64_t now) {
    expire(now);
    if (generation != generation_ || status_ != WifiSetupStatus::previewing) return;
    status_ = displayed ? WifiSetupStatus::confirmation : WifiSetupStatus::agendaFailed;
    deadline_ = now + sessionMs;
  }

  template <typename Save>
  bool save(RuntimeProfile &profile, uint64_t now, Save persist) {
    expire(now);
    if (status_ != WifiSetupStatus::saving) return false;
    const RuntimeProfile next = candidate_.applyTo(profile);
    if (!validProfile(next) || !persist(next)) {
      status_ = WifiSetupStatus::saveFailed;
      return false;
    }
    profile = next;
    candidate_ = {};
    status_ = WifiSetupStatus::saved;
    deadline_ = now + 15000;
    return true;
  }

 private:
  static constexpr uint64_t sessionMs = 240000;
  enum Field : uint8_t { primaryName = 1, primaryPassword = 2, fallbackName = 4, fallbackPassword = 8 };
  WifiSetupStatus status_ = WifiSetupStatus::closed;
  uint32_t generation_ = 0;
  uint64_t deadline_ = 0;
  WifiCandidate candidate_{};
  uint8_t invalidFields_ = 0;

  bool editable() const {
    switch (status_) {
      case WifiSetupStatus::ready:
      case WifiSetupStatus::invalid:
      case WifiSetupStatus::confirmation:
      case WifiSetupStatus::wifiFailed:
      case WifiSetupStatus::agendaFailed:
      case WifiSetupStatus::saveFailed: return true;
      default: return false;
    }
  }

  bool field(const uint8_t *input, size_t length) {
    if (length < 2 || (input[1] != '=' && input[1] != '+')) return false;
    const bool append = input[1] == '+';
    const auto *data = input + 2;
    const auto count = length - 2;
    switch (input[0]) {
      case 's':
        if (!writeField(primaryName, candidate_.primary.ssid, append, data, count)) return false;
        memset(candidate_.primary.password, 0, sizeof(candidate_.primary.password));
        invalidFields_ &= ~primaryPassword;
        return true;
      case 'p':
        return candidate_.primary.ssid[0] && writeField(primaryPassword, candidate_.primary.password, append, data, count);
      case 'h':
        if (!writeField(fallbackName, candidate_.fallback.ssid, append, data, count)) return false;
        candidate_.replaceFallback = true;
        memset(candidate_.fallback.password, 0, sizeof(candidate_.fallback.password));
        invalidFields_ &= ~fallbackPassword;
        return true;
      case 'k':
        return candidate_.fallback.ssid[0] && writeField(fallbackPassword, candidate_.fallback.password, append, data, count);
      default:
        return false;
    }
  }

  template <size_t Size>
  bool writeField(Field field, char (&out)[Size], bool append, const uint8_t *data, size_t count) {
    const size_t used = append ? strlen(out) : 0;
    if (append && (invalidFields_ & field)) return false;
    invalidFields_ |= field;
    if (used + count >= Size) return false;
    for (size_t i = 0; i < count; ++i) if (data[i] < 32 || data[i] == 127) return false;
    memcpy(out + used, data, count);
    memset(out + used + count, 0, Size - used - count);
    invalidFields_ &= ~field;
    return true;
  }
};
} // namespace dailymum
