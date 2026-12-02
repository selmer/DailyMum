#pragma once

void receiverSelfTest() {
  using namespace receiver;
  const auto fail = [] { Serial.println("FAIL: staging self-test"); };
  if (!begin() || (hasActive && active.sequence > UINT64_MAX - 5)) return fail();
  const uint64_t startingSequence = hasActive ? active.sequence + 1 : 1;
  const uint64_t now = little(receiverFixture + 40, 8);
  const auto feed = [&](uint64_t sequence, bool programmeAsNormal, bool invalidHash, bool interrupt, bool stale = false) {
    uint8_t header[headerBytes];
    memcpy(header, receiverFixture, sizeof(header));
    for (size_t i = 0; i < 8; ++i) header[24 + i] = sequence >> (8 * i);
    if (programmeAsNormal) memcpy(header + 64, header + 96, 32);
    if (invalidHash) header[64] ^= 1;
    if (mbedtls_sha256_ret(header, 224, header + 224, 0) != 0) return Result::storageError;
    size_t offset = 0;
    return receive(stale ? now + 86400 : now, [&](uint8_t *out, size_t count) {
      if (interrupt && offset >= 32768) return false;
      const bool substitute = programmeAsNormal && offset >= headerBytes && offset < headerBytes + frameBytes;
      memcpy(out, offset == 0 ? header : receiverFixture + offset + (substitute ? frameBytes : 0), count);
      offset += count;
      return true;
    });
  };
  const bool firstAlternate = hasActive && memcmp(active.frames[0], receiverFixture + 64, 32) == 0;
  if (feed(startingSequence, firstAlternate, false, false) != Result::activated ||
      feed(startingSequence + 1, !firstAlternate, false, false) != Result::activated) return fail();
  Serial.println("PASS: valid staged replacement activated on the real device");
  printActive();
  const Header before = active;
  if (feed(startingSequence + 2, firstAlternate, true, false) != Result::rejectedBody ||
      feed(startingSequence + 2, firstAlternate, false, true) != Result::rejectedBody ||
      feed(startingSequence, firstAlternate, false, false) != Result::rejectedOrder ||
      feed(startingSequence + 2, firstAlternate, false, false, true) != Result::rejectedHeader ||
      feed(startingSequence + 2, !firstAlternate, false, false) != Result::unchanged ||
      active.sequence != startingSequence + 2) return fail();
  Header after{};
  if (LittleFS.exists(stagePath) || !loadFile(activePath, after) || memcmp(after.digest, before.digest, 32) != 0) return fail();
  Serial.println("PASS: corrupt, interrupted, older and expired candidates rejected; heartbeat stayed in RAM");
  printActive();
  Serial.println("DONE: staged flash readback verified");
}
