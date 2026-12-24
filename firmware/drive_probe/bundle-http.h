#pragma once

#include <esp_http_client.h>
#include "receiver.h"

namespace bundleHttp {
inline bool validResponse(esp_http_client_handle_t client, bool binary) {
  return esp_http_client_get_status_code(client) == 200 && binary;
}

template <typename Publish>
receiver::Result receiveBody(esp_http_client_handle_t client, uint32_t started, uint64_t now, Publish publish,
                             bool setupCandidate = false) {
  size_t remaining = dailymum::bundleBytes;
  return receiver::receive(now, [&](uint8_t *out, size_t count) {
    if (count > remaining) return false;
    size_t read = 0;
    while (read < count && millis() - started < 45000) {
      const int got = esp_http_client_read(client, reinterpret_cast<char *>(out + read), count - read);
      if (got <= 0) return false;
      read += got;
    }
    if (read != count || millis() - started >= 45000) return false;
    remaining -= read;
    return remaining || esp_http_client_is_complete_data_received(client);
  }, publish, setupCandidate);
}

inline const char *description(receiver::Result result) {
  switch (result) {
    case receiver::Result::activated: return "PASS: staged Drive bundle activated";
    case receiver::Result::unchanged: return "PASS: verified unchanged Drive rasters without flash writes";
    case receiver::Result::verified: return "PASS: candidate agenda verified";
    case receiver::Result::rejectedHeader: return "REJECT: invalid or expired v1 header";
    case receiver::Result::rejectedOrder: return "REJECT: stale or reused bundle sequence";
    case receiver::Result::rejectedBody: return "REJECT: incomplete or invalid frame bytes";
    case receiver::Result::storageError: return "FAIL: bundle staging storage error";
  }
  return "FAIL: unknown bundle result";
}
} // namespace bundleHttp
