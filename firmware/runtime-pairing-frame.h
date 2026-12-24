#pragma once

#include <stddef.h>
#include <stdint.h>

namespace dailymum {
// Three pixels per row, stored top to bottom. A pixel occupies one display byte.
constexpr uint16_t pinDigits[] = {
  075557, 026227, 071747, 071717, 055711, 074717, 074757, 071111, 075757, 075717
};
constexpr uint16_t bluetoothLabel[] = {065656, 044447, 055557, 074747, 072222, 075557, 075557, 072222, 055755};

inline uint8_t pairingFrameByte(size_t position, uint32_t passkey) {
  constexpr size_t rowBytes = 100;
  const size_t x = position % rowBytes;
  const size_t y = position / rowBytes;
  if (y >= 136 && y < 176 && x >= 32 && x < 68 && (x - 32) % 4 < 3) {
    const uint16_t glyph = bluetoothLabel[(x - 32) / 4];
    const size_t bit = 14 - 3 * ((y - 136) / 8) - (x - 32) % 4;
    return glyph & (1u << bit) ? 0x00 : 0xff;
  }
  if (y < 218 || y >= 298 || x < 27 || x >= 73) return 0xff;
  const size_t column = (x - 27) % 8;
  if (column >= 6) return 0xff;
  constexpr uint32_t places[] = {100000, 10000, 1000, 100, 10, 1};
  const auto digit = (passkey / places[(x - 27) / 8]) % 10;
  const size_t bit = 14 - 3 * ((y - 218) / 16) - column / 2;
  return pinDigits[digit] & (1u << bit) ? 0x00 : 0xff;
}
} // namespace dailymum
