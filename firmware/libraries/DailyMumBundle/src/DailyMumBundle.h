#pragma once

#include <mbedtls/sha256.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

namespace dailymum {
constexpr size_t headerBytes = 256;
constexpr size_t planeBytes = 48000;
constexpr size_t frameBytes = 2 * planeBytes;
constexpr size_t bundleBytes = headerBytes + 3 * frameBytes;
constexpr size_t chunkBytes = 2048;

struct Header {
  uint64_t sequence;
  uint64_t issued;
  uint64_t normal;
  uint64_t programme;
  uint8_t frames[3][32];
  uint8_t digest[32];
};

inline uint64_t little(const uint8_t *bytes, size_t count) {
  uint64_t value = 0;
  for (size_t i = 0; i < count; ++i) value |= uint64_t(bytes[i]) << (8 * i);
  return value;
}

inline bool matchesHash(const uint8_t *bytes, size_t size, const uint8_t *expected) {
  uint8_t digest[32];
  return mbedtls_sha256_ret(bytes, size, digest, 0) == 0 && memcmp(digest, expected, 32) == 0;
}

inline bool parseHeader(const uint8_t *bytes, size_t length, uint64_t now, Header &header) {
  if (length != bundleBytes || memcmp(bytes, "DMUMEP01", 8) != 0 ||
      little(bytes + 8, 2) != 1 || little(bytes + 10, 2) != headerBytes ||
      little(bytes + 12, 2) != 800 || little(bytes + 14, 2) != 480 ||
      bytes[16] != 3 || bytes[17] != 2 || little(bytes + 18, 2) != 0 ||
      little(bytes + 20, 4) != 3 * frameBytes || little(bytes + 24, 8) == 0) return false;
  for (size_t i = 176; i < 224; ++i) if (bytes[i] != 0) return false;
  if (!matchesHash(bytes, 224, bytes + 224)) return false;

  const auto source = little(bytes + 32, 8);
  const auto issued = little(bytes + 40, 8);
  const auto normal = little(bytes + 48, 8);
  const auto programme = little(bytes + 56, 8);
  const auto dayStart = little(bytes + 160, 8);
  const auto dayEnd = little(bytes + 168, 8);
  if (dayEnd <= dayStart || source > issued || issued > now || normal > programme ||
      programme < source || programme - source > 7200 || programme > dayEnd) return false;
  header.sequence = little(bytes + 24, 8);
  header.issued = issued;
  header.normal = normal;
  header.programme = programme;
  memcpy(header.frames, bytes + 64, sizeof(header.frames));
  memcpy(header.digest, bytes + 224, sizeof(header.digest));
  return true;
}

// Read exactly the requested bytes or fail. Scratch holds one black plane so
// each red chunk can be rejected immediately if any pixel has both bits set.
template <typename Reader>
bool verifyFrames(const Header &header, uint8_t (&black)[planeBytes], uint8_t (&red)[chunkBytes], Reader read) {
  uint8_t digest[32];
  mbedtls_sha256_context sha;
  mbedtls_sha256_init(&sha);
  bool valid = true;
  for (size_t frame = 0; frame < 3 && valid; ++frame) {
    valid = mbedtls_sha256_starts_ret(&sha, 0) == 0;
    for (size_t pos = 0; pos < planeBytes && valid; pos += sizeof(red)) {
      const size_t size = planeBytes - pos < sizeof(red) ? planeBytes - pos : sizeof(red);
      valid = read(black + pos, size) && mbedtls_sha256_update_ret(&sha, black + pos, size) == 0;
    }
    for (size_t pos = 0; pos < planeBytes && valid; pos += sizeof(red)) {
      const size_t size = planeBytes - pos < sizeof(red) ? planeBytes - pos : sizeof(red);
      valid = read(red, size) && mbedtls_sha256_update_ret(&sha, red, size) == 0;
      for (size_t i = 0; i < size && valid; ++i) valid = (black[pos + i] & red[i]) == 0;
    }
    valid = valid && mbedtls_sha256_finish_ret(&sha, digest) == 0 && memcmp(digest, header.frames[frame], 32) == 0;
  }
  mbedtls_sha256_free(&sha);
  return valid;
}
} // namespace dailymum
