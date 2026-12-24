#pragma once

#include <DailyMumBundle.h>
#include <LittleFS.h>
#include <esp_partition.h>

namespace receiver {
using namespace dailymum;
constexpr char activePath[] = "/bench-active.v1";
constexpr char stagePath[] = "/bench-stage.v1";
constexpr char candidatePath[] = "/wifi-candidate.v1";
uint8_t black[planeBytes];
uint8_t red[chunkBytes];
Header active{};
bool hasActive = false;
bool mounted = false;

bool loadFile(const char *path, Header &header, uint64_t now = UINT64_MAX) {
  File file = LittleFS.open(path, FILE_READ);
  uint8_t bytes[headerBytes];
  if (!file || file.size() != bundleBytes || file.read(bytes, sizeof(bytes)) != sizeof(bytes) ||
      !parseHeader(bytes, bundleBytes, now, header)) return false;
  return verifyFrames(header, black, red, [&](uint8_t *out, size_t count) { return file.read(out, count) == count; });
}

bool erasedPartition() {
  const auto *partition = esp_partition_find_first(ESP_PARTITION_TYPE_DATA, ESP_PARTITION_SUBTYPE_DATA_SPIFFS, "spiffs");
  if (!partition || partition->size < 2 * bundleBytes) return false;
  uint8_t block[256];
  for (size_t offset = 0; offset < partition->size; offset += sizeof(block)) {
    const size_t count = min(sizeof(block), static_cast<size_t>(partition->size) - offset);
    if (esp_partition_read(partition, offset, block, count) != ESP_OK) return false;
    for (size_t i = 0; i < count; ++i) if (block[i] != 0xff) return false;
  }
  return true;
}

bool begin() {
  if (mounted) return true;
  if (!LittleFS.begin() && (!erasedPartition() || !LittleFS.begin(true))) return false;
  if (LittleFS.totalBytes() < 2 * bundleBytes) return false;
  if (LittleFS.exists(stagePath) && !LittleFS.remove(stagePath)) return false;
  if (LittleFS.exists(candidatePath) && !LittleFS.remove(candidatePath)) return false;
  hasActive = loadFile(activePath, active);
  if (LittleFS.exists(activePath) && !hasActive) return false;
  mounted = true;
  return true;
}

enum class Result { activated, unchanged, verified, rejectedHeader, rejectedOrder, rejectedBody, storageError };

template <typename Reader, typename Publish>
Result receive(uint64_t now, Reader read, Publish publish, bool setupCandidate = false) {
  uint8_t raw[headerBytes];
  Header candidate{};
  if (!read(raw, sizeof(raw)) || !parseHeader(raw, bundleBytes, now, candidate) || candidate.programme <= now) return Result::rejectedHeader;
  if (hasActive && (candidate.sequence < active.sequence ||
      (candidate.sequence == active.sequence && memcmp(candidate.digest, active.digest, 32) != 0))) return Result::rejectedOrder;
  const bool sameFrames = hasActive && memcmp(candidate.frames, active.frames, sizeof(active.frames)) == 0;
  if (sameFrames && !setupCandidate) {
    if (!verifyFrames(candidate, black, red, read)) return Result::rejectedBody;
    return publish(candidate, false) ? Result::unchanged : Result::storageError;
  }

  File stage = LittleFS.open(stagePath, FILE_WRITE);
  if (!stage) return Result::storageError;
  bool storageOkay = stage.write(raw, sizeof(raw)) == sizeof(raw);
  const bool verified = storageOkay && verifyFrames(candidate, black, red, [&](uint8_t *out, size_t count) {
    if (!read(out, count)) return false;
    storageOkay = stage.write(out, count) == count;
    return storageOkay;
  });
  stage.close();
  if (!verified) {
    LittleFS.remove(stagePath);
    return storageOkay ? Result::rejectedBody : Result::storageError;
  }
  Header stored{};
  if (!loadFile(stagePath, stored) || memcmp(stored.digest, candidate.digest, 32) != 0 || !publish(stored, true)) {
    LittleFS.remove(stagePath);
    return Result::storageError;
  }
  return setupCandidate ? Result::verified : Result::activated;
}

bool activate(const Header &header, bool changed) {
  if (changed && !LittleFS.rename(stagePath, activePath)) return false;
  active = header;
  hasActive = true;
  return true;
}

template <typename Reader>
Result receive(uint64_t now, Reader read) {
  return receive(now, read, activate);
}

void printActive() {
  Header disk{};
  if (loadFile(activePath, disk)) {
    Serial.printf("ACTIVE sequence=%llu normal_sha256=", static_cast<unsigned long long>(disk.sequence));
    for (auto byte : disk.frames[0]) Serial.printf("%02x", byte);
    Serial.println();
  } else {
    Serial.println("ACTIVE none");
  }
}
} // namespace receiver
