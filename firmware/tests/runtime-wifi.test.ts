import { expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("the production Wi-Fi profile and setup state handle migration, fallback and confirmation", () => {
  const directory = mkdtempSync(join(tmpdir(), "dailymum-wifi-test-"));
  const executable = join(directory, "wifi-test");
  try {
    const compile = Bun.spawnSync([
      "g++", "-std=c++11", "-Wall", "-Wextra", "-Werror", "-I", join(import.meta.dir, ".."),
      "-x", "c++", "-", "-o", executable,
    ], { stdin: Buffer.from(`
      #include "runtime-wifi.h"
      #include "runtime-pairing-frame.h"
      #include <cassert>
      #include <string>
      #include <vector>
      using namespace dailymum;

      struct Fixtures {
        RuntimeProfile current{};
        RuntimeProfileV1 old{"legacy", "simulated-legacy", "original_Drive-ID"};
        bool hasCurrent = false;
        size_t getBytesLength(const char *key) {
          if (!strcmp(key, profileKey)) return hasCurrent ? sizeof(current) : 0;
          assert(!strcmp(key, legacyProfileKey));
          return sizeof(old);
        }
        size_t getBytes(const char *key, void *target, size_t count) {
          assert(count == getBytesLength(key));
          memcpy(target, !strcmp(key, profileKey) ? static_cast<void *>(&current) : &old, count);
          return count;
        }
      };

      int main() {
        Fixtures store;
        RuntimeProfile profile{};
        assert(loadRuntimeProfile(store, profile));
        assert(!strcmp(profile.primary.ssid, "legacy"));
        assert(!profile.fallback.ssid[0]);
        assert(!strcmp(profile.fileId, "original_Drive-ID"));
        const auto initial = profile;
        auto neverSave = [](const RuntimeProfile &) -> bool { assert(false); return false; };

        WifiSetupSession setup;
        uint64_t now = 100;
        auto command = [&](const char *bytes) { setup.command(reinterpret_cast<const uint8_t *>(bytes), strlen(bytes), ++now); };
        auto check = [&](WifiSetupStatus status) { assert(setup.status() == status); };
        WifiCandidate candidate{};
        uint32_t candidateGeneration = 0;

        command("TEST");
        check(WifiSetupStatus::closed);
        setup.open(now);
        command("SAVE");
        assert(!setup.save(profile, now, neverSave));
        command("s=destination");
        command("p=short");
        command("TEST");
        check(WifiSetupStatus::invalid);
        command("p=synthetic-");
        command("p+password");
        command("h=012345678901234567");
        command("h+012345678901234567");
        command("k=synthetic-hotspot");
        command("TEST");
        check(WifiSetupStatus::invalid);
        command("h=phone");
        command("k=synthetic-hotspot");
        command("TEST");
        assert(setup.beginTest(candidate, candidateGeneration));
        assert(!strcmp(candidate.primary.password, "synthetic-password"));
        setup.result(candidateGeneration, false, false, ++now);
        check(WifiSetupStatus::wifiFailed);
        command("SAVE");
        assert(!setup.save(profile, now, neverSave));
        assert(!memcmp(&profile, &initial, sizeof(profile)));

        command("TEST");
        assert(setup.beginTest(candidate, candidateGeneration));
        assert(setup.joined(candidateGeneration));
        check(WifiSetupStatus::checkingAgenda);
        setup.result(candidateGeneration, true, false, ++now);
        check(WifiSetupStatus::agendaFailed);
        assert(!setup.save(profile, now, neverSave));

        command("TEST");
        assert(setup.beginTest(candidate, candidateGeneration));
        command("CANCEL");
        setup.open(++now);
        setup.result(candidateGeneration, true, true, ++now);
        check(WifiSetupStatus::ready);
        assert(!setup.save(profile, now, neverSave));

        command("s=destination");
        command("p=synthetic-password");
        command("h=phone");
        command("k=synthetic-hotspot");
        auto verifyCandidate = [&] {
          command("TEST");
          assert(setup.beginTest(candidate, candidateGeneration));
          assert(setup.joined(candidateGeneration));
          setup.result(candidateGeneration, true, true, ++now);
          check(WifiSetupStatus::previewPending);
          command("SAVE");
          assert(!setup.save(profile, now, neverSave));
          uint32_t previewGeneration;
          assert(setup.takePreview(previewGeneration));
          assert(previewGeneration == candidateGeneration);
          setup.previewResult(previewGeneration, true, ++now);
          check(WifiSetupStatus::confirmation);
          assert(!setup.save(profile, now, neverSave));
          command("SAVE");
        };
        verifyCandidate();
        assert(!setup.save(profile, now, [](const RuntimeProfile &) { return false; }));
        check(WifiSetupStatus::saveFailed);
        assert(!memcmp(&profile, &initial, sizeof(profile)));

        verifyCandidate();
        assert(setup.save(profile, now, [&](const RuntimeProfile &write) {
          store.current = write;
          store.hasCurrent = true;
          return true;
        }));
        check(WifiSetupStatus::saved);
        setup.expire(now + 15000);
        check(WifiSetupStatus::closed);

        RuntimeProfile rebooted{};
        assert(loadRuntimeProfile(store, rebooted));
        assert(!strcmp(rebooted.fileId, initial.fileId));
        assert(!strcmp(rebooted.primary.ssid, "destination"));
        assert(!strcmp(rebooted.fallback.ssid, "phone"));
        std::vector<std::string> attempts;
        assert(pollConfiguredNetworks(rebooted, [&](const WifiCredentials &network) {
          attempts.emplace_back(network.ssid);
          return true;
        }));
        assert(attempts == std::vector<std::string>{"destination"});
        attempts.clear();
        assert(pollConfiguredNetworks(rebooted, [&](const WifiCredentials &network) {
          attempts.emplace_back(network.ssid);
          return attempts.size() == 2;
        }));
        assert((attempts == std::vector<std::string>{"destination", "phone"}));
        assert(!pollConfiguredNetworks(rebooted, [](const WifiCredentials &) { return false; }));

        setup.open(++now);
        command("s=replacement");
        command("p=synthetic-password");
        verifyCandidate();
        assert(setup.save(rebooted, now, [](const RuntimeProfile &) { return true; }));
        assert(!strcmp(rebooted.fallback.ssid, "phone"));
        assert(!strcmp(rebooted.fileId, initial.fileId));

        setup.open(++now);
        command("s=replacement");
        command("p=synthetic-password");
        command("h=");
        verifyCandidate();
        assert(setup.save(rebooted, now, [](const RuntimeProfile &) { return true; }));
        assert(!rebooted.fallback.ssid[0]);
        assert(!rebooted.fallback.password[0]);

        setup.open(++now);
        command("s=destination");
        command("p=synthetic-password");
        verifyCandidate();
        setup.close();
        assert(!setup.save(profile, now, neverSave));
        setup.open(++now);
        setup.expire(now + 240000);
        check(WifiSetupStatus::closed);

        // Check blank margin, label, and glyphs at both ends of a six-digit PIN.
        assert(pairingFrameByte(0, 123450) == 0xff);
        assert(pairingFrameByte(136 * 100 + 32, 123450) == 0x00);
        assert(pairingFrameByte(218 * 100 + 27, 123450) == 0xff);
        assert(pairingFrameByte(218 * 100 + 29, 123450) == 0x00);
        assert(pairingFrameByte(218 * 100 + 67, 123450) == 0x00);
        assert(pairingFrameByte(234 * 100 + 69, 123450) == 0xff);
      }
    `), stderr: "pipe" });
    expect(compile.stderr.toString()).toBe("");
    expect(compile.exitCode).toBe(0);
    const result = Bun.spawnSync([executable], { stderr: "pipe", cwd: directory });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
