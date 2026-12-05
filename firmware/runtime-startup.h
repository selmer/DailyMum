#pragma once

#include <stdint.h>

namespace dailymum {
constexpr uint64_t startupWindowMs = 45000;

constexpr bool startupMayRefresh(uint64_t uptime, uint64_t deadline, bool eligibleAgenda, bool firstAttemptFinished) {
  return uptime >= deadline || (eligibleAgenda && firstAttemptFinished);
}
}
