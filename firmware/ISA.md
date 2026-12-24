---
phase: climbing
progress: 33/44
principal_stated_goal: "Okay, waveshare scherm en ESP32 zijn geland. Eerst 'ns kijken of we die iets kunnen laten zien?"
---
# DailyMum hardware bring-up

## Ideal State

### L3
The delivered screen shows a clear first test image, making DailyMum tangible.

### L2
One local USB flash produces a black/white/red test image on the purchased panel.

- The supplied V3 panel uses its compatible B V2 driver.
- The physical ESP32 is identified before flashing.
- The demo refreshes once and puts the panel to sleep.
- Serial evidence and physical image acceptance remain distinct.

### L1
The connected Waveshare ESP32 board runs the matching official 7.5-inch B V2
demonstration for the delivered V3 panel. Its fixed SPI pin mapping is verified
against the board documentation. A single upload produces the official black/red
sample, finishes its BUSY cycle and puts the panel to sleep. USB identification,
compilation and serial execution are recorded independently from the physical
appearance, which cannot be inferred from software traces.

## Vision

A simple visible greeting confirms that the actual hardware can become the daily agenda.

## Criteria

- [x] HW-1: The connected chip is identified without overwriting flash. Probe: esptool chip-id.
- [x] HW-2: The pinned test firmware compiles for the documented ESP32 board configuration. Probe: Arduino CLI compile.
- [x] HW-3: A one-shot refresh reaches panel sleep within bounded execution. Probe: serial trace.
- [x] HW-4: Actual panel pixels show the expected black/white/red image. Probe: direct physical observation or capture.
- [x] HW-5: The synthetic USB frame preserves every pixel of the accepted 800 × 480 preview. Probe: decoded-plane equality against the source raster.
- [x] HW-6: The uploaded preview reaches panel sleep after one full refresh. Probe: serial completion trace from the uploaded sketch.
- [x] HW-7: The agenda is visible on the physical panel. Probe: direct observation or capture.
- [x] HW-8: The isolated Drive probe builds for the connected ESP32. Probe: Arduino CLI compile.
- [x] HW-9: The attached board rejects malformed probe configuration. Probe: USB serial negative input.
- [x] HW-10: The real ESP32 observes both known fixture hashes through the same anonymous HTTPS URL. Probe: timed same-ID A/B device run.
- [x] HW-11: The real ESP32 connects to the authorized primary Wi-Fi network. Probe: USB trace in Wi-Fi-only mode.
- [x] HW-12: The real ESP32 automatically connects to the configured backup when the primary is unreachable. Probe: USB trace with an unavailable primary.
- [x] HW-13: The ESP32 downloads the current synthetic fixture anonymously over HTTPS. Probe: attached board reports the expected SHA-256 digest.
- [x] HW-14: The ESP32 validates a real synthetic v1 bundle before refresh. Probe: USB trace of the three-case validation run.
- [x] HW-15: Both offline fallback refreshes complete before their encoded deadlines. Probe: elapsed panel sleep trace.
- [x] HW-16: The physical display shows the expected final safe frame. Probe: direct observation or capture.
- [x] HW-17: The ESP32 preserves its active v1 bundle under rejected replacements. Probe: USB staging readback trace.
- [x] HW-18: The ESP32 rejects the existing non-bundle test file at its Drive HTTPS endpoint. Probe: serial evidence with unchanged active sequence.
- [x] HW-19: The ESP32 activates a valid synthetic v1 bundle received from the approved Drive file. Probe: active digest readback from the serial trace.
- [x] HW-20: The booted ESP32 sends only the generic-safe frame before time is supplied. Probe: panel refresh trace before USB clock input.
- [x] HW-21: The panel driver refreshes the frame read from the persisted Drive bundle after a restart. Probe: matched frame digest in the sleep trace.
- [ ] HW-22: The stored bundle is visible on the real screen. Probe: direct observation or capture.
- [x] HW-23: The screen stays on the boot fallback while network time is unavailable. Probe: negative Wi-Fi trace before any stored frame.
- [x] HW-24: An ESP32 receipt of SNTP time enables the stored agenda without a USB timestamp. Probe: network-sync trace followed by the expected physical driver refresh.
- [x] HW-25: One provisioning message drives repeated Drive polls from disconnected Wi-Fi. Probe: timestamped two-cycle serial trace.
- [x] HW-26: Repeated polls of an invalid Drive response preserve the active flash bundle. Probe: repeated active digest readback.
- [x] HW-27: The combined firmware reaches panel sleep using the persisted Drive frame. Probe: integrated runtime trace with a matching raster digest.
- [x] HW-28: A held network task cannot delay the panel's scheduled expiry fallback. Probe: measured hardware refresh before the shortened synthetic deadline during the hold.
- [x] HW-29: A changed valid Drive payload refreshes the panel automatically. Probe: same-file positive update in the combined runtime.
- [x] HW-30: The combined runtime refreshes with a synthetic frame published by Kermit. Probe: match the NAS edition sequence and raster digest to the frame that reached panel sleep.
- [x] HW-31: The runtime resumes polling after reset with an explicitly saved profile. Probe: USB trace of a restart without transmitting provisioning input.
- [ ] HW-32: The ESP32 rejoins its configured access point after three isolated AP outages. Probe: Wi-Fi unavailable in the USB trace during each outage, then station association after each restore.
- [x] HW-33: The ESP32 resumes the display cycle after genuine power removal. Probe: verified power-on resets with automatic recovery and matching raster readback across three trials.
- [x] HW-34: The installed ESP32 recovers the approved live Calendar display from its saved configuration. Probe: after a restart, the verified live raster reaches panel sleep without USB provisioning.
- [x] HW-35: With a saved profile, the combined firmware attempts Wi-Fi before its first display refresh and uses an eligible verified agenda as its first frame when the initial network attempt yields usable data in the startup window. Probe: a boot trace shows Wi-Fi and clock synchronization before the first normal or programme refresh, with no preceding safe refresh.
- [ ] HW-36: Without an eligible agenda, the combined firmware schedules the safe frame at the end of one bounded startup window. Probe: a cold boot with Wi-Fi unavailable starts the safe refresh after 45 seconds, then enforces the existing minimum spacing from completed sleep.
- [ ] HW-37: The previously saved single-network profile loads after the upgrade, and confirming a new profile preserves its Drive file ID. Probe: legacy and versioned profile fixtures through the production profile code.
- [ ] HW-38: A polling cycle tries the saved primary first and uses the optional hotspot if the primary cannot retrieve a valid agenda. Probe: ordered network-attempt fixtures and two controlled device boots.
- [ ] HW-39: Only an authenticated, encrypted Bluetooth connection opened by pressing BOOT while the board is running can submit a candidate. Probe: real phone pairing with wrong and correct on-panel codes, plus attempts outside setup.
- [ ] HW-40: A candidate reaches confirmation only after its primary path retrieves and verifies the current agenda independently of fallback and cache, and that edition refreshes the panel. Probe: candidate tests with wrong Wi-Fi, unusable Drive and a valid current bundle plus a matching panel trace.
- [ ] HW-41: Cancellation, disconnection before confirmation and failed verification preserve the prior saved profile. A confirmed save is one complete NVS write. Probe: state-transition tests and interrupted save/reboot on-device.
- [ ] HW-42: The paired phone can distinguish Wi-Fi join, agenda verification, confirmation and save outcomes without exposing passwords. Probe: device client walkthrough and a scan of captured diagnostics for synthetic passwords.
- [ ] HW-43: After confirmed installation, a cold boot at the destination retrieves the live agenda over the parents' access point with the hotspot off. Probe: correlated association, Drive verification and agenda refresh on the installed ESP32.
- [ ] HW-44: The Bluetooth runtime fits the existing ESP32 app partition and its compressed safe frame decodes byte-for-byte to the original raster. Probe: stock partition build and generated frame round trip.

## Anti-criteria

- The USB image run uses no Wi-Fi credentials. The Drive probe accepts runtime Wi-Fi credentials in RAM only. No calendar data, publication or production deployment.
- No flash before connection/mode suitability is established.
- No serial-success claim presented as proof of visible panel pixels.
- No site or hotspot credentials in source, build inputs, serial output, display frames or diagnostics. The pairing passkey is shown only on the physical panel during setup.

## Test Strategy

| isc | type | check | threshold | tool | anchors_to |
|-----|------|-------|-----------|------|------------|
| HW-1 | bash | Real chip responds | ESP32 identity | esptool chip-id | literal |
| HW-2 | bash | Demo compiles | exit 0 | arduino-cli compile | literal |
| HW-3 | bash | One refresh reaches sleep, no busy hang | serial trace | serial monitor | literal |
| HW-4 | manual | Visible image matches test | principal's physical acceptance | direct observation or capture | literal |
| HW-5 | bash | Decoded planes match source raster | zero mismatches | synthetic frame raster comparison | literal |
| HW-6 | bash | Preview refresh reaches sleep | serial completion | USB upload and serial monitor | literal |
| HW-7 | manual | Agenda appears on panel | visible agenda | direct observation or capture | literal |
| HW-8 | bash | Compile isolated Drive probe | exit 0 | Arduino CLI compile | literal |
| HW-9 | bash | Reject malformed runtime configuration over USB | explicit rejection | USB serial probe | literal |
| HW-10 | bash | ESP32 reads both known hashes at the same URL | A and B observed | timed USB serial trace | literal |
| HW-11 | bash | ESP32 joins the primary Wi-Fi | primary reported | USB serial trace | literal |
| HW-12 | bash | ESP32 joins the backup after primary failure | backup reported | USB serial trace | literal |
| HW-13 | bash | ESP32 reads the current fixture | expected byte count and hash | timed USB serial trace | literal |
| HW-14 | bash | Validator accepts the fixture only | reject truncated and corrupt inputs | USB trace | literal |
| HW-15 | bash | Panel finishes both fallback transitions offline | completion before deadlines with 180 s minimum spacing | USB trace | literal |
| HW-16 | manual | Generic-safe frame appears on the actual display | visible unavailable message | direct observation or capture | literal |
| HW-17 | bash | Stage valid fixture then reject corruption | active hash retained | serial readback | literal |
| HW-18 | bash | Read existing Drive fixture | rejected with active file preserved | serial trace | literal |
| HW-19 | bash | Activate actual v1 payload from Drive | exact active frame digests | serial trace | literal |
| HW-20 | bash | Cold-start panel path is generic-safe | safe trace before test clock | serial trace | literal |
| HW-21 | bash | Driver refreshes stored frame after boot | expected sequence and frame digest followed by sleep | serial trace | literal |
| HW-22 | manual | Observe the stored synthetic image | expected pixels on panel | direct observation or capture | literal |
| HW-23 | bash | Failed Wi-Fi keeps boot fallback | no stored frame before time | USB trace | literal |
| HW-24 | bash | Network time enables the active bundle | expected raster reaches sleep | USB trace | literal |
| HW-25 | bash | Two automatic polls follow one provisioning | Wi-Fi reconnect per cycle | USB trace | literal |
| HW-26 | bash | Repeated invalid responses leave the active file intact | identical stored sequence and digest | USB trace | literal |
| HW-27 | bash | Poll and display within one build | matching persisted raster and completed refresh | USB trace | literal |
| HW-28 | bash | Held network worker overlaps deadline | safe refresh finishes within deadline | USB trace | literal |
| HW-29 | bash | Activate changed Drive payload through same URL | matching new raster reaches sleep | USB trace | literal |
| HW-30 | bash | Display the NAS-published edition | matching sequence and digest reach sleep | authenticated source readback and USB trace | literal |
| HW-31 | bash | Resume polling with stored configuration | automatic network recovery after reset | USB trace | literal |
| HW-32 | bash | Rejoin a real restarted access point | three automatic associations | temporary AP station list and USB trace | literal |
| HW-33 | manual | Recover after cold power restoration | three automatic display cycles | physical or instrumented power cut and USB trace | literal |
| HW-34 | bash | Recover the installed live display after restart | expected live raster reaches panel sleep | live Drive readback and USB trace | literal |
| HW-35 | manual | Cold boot with saved Wi-Fi and an eligible agenda | agenda selected for the first refresh | ESP32 USB trace | literal |
| HW-36 | manual | Cold boot with saved Wi-Fi and no usable network or cached agenda | safe refresh starts at the 45-second bound; subsequent spacing remains 180 seconds | ESP32 USB trace | literal |
| HW-37 | bash | Legacy and updated profile preserve the Drive destination | host fixtures pass | `bun test firmware/tests/runtime-wifi.test.ts` (from repo root) | literal |
| HW-38 | manual | Primary and hotspot both usable, then primary unusable | primary first, hotspot retrieves agenda on primary failure | host fixtures and two real device boots | literal |
| HW-39 | manual | Local activation and authenticated BLE access | unauthenticated and out-of-session writes rejected | phone and ESP32 GATT evidence | literal |
| HW-40 | manual | Candidate primary alone retrieves and previews the current agenda | failed paths cannot reach confirmation; successful preview matches the edition | host fixtures and device tests with synthetic Drive bundle | literal |
| HW-41 | manual | Transaction and restart behavior | previous or complete confirmed new profile survives | host fixtures, BLE disconnect and device power-interruption traces | literal |
| HW-42 | manual | Installer-visible statuses and synthetic password privacy | failure stage visible with zero passwords in traces | phone client and redacted device traces | literal |
| HW-43 | manual | Parents' Wi-Fi cold boot, hotspot off | fresh agenda after real power cycle | installed device and destination network | literal |
| HW-44 | bash | Compile for unchanged partition and round-trip safe raster | app at most 1,310,720 bytes; zero decoded byte differences | Arduino CLI with default partition and generated fixture check | literal |

## Decisions

- 2026-12-02: You identified a Waveshare 7.5-inch HAT (B), black/white/red, V3, and Universal e-Paper ESP32 Driver Board connected to this computer.
- Waveshare's panel manual states V3 uses the B V2 demo. Reference: https://www.waveshare.com/wiki/7.5inch_e-Paper_HAT_%28B%29_Manual
- Existing NAS preview work remains separate and unchanged.
- The device is hidden inside the execution sandbox, but accessible using approved host execution.
- The first compile exposed an AVR-only pgmspace header in the upstream demo. The preparation script substitutes the ESP32 equivalent without changing image bytes.
- Physical image observation remains unverified when no capture is available.
- 2026-12-02: You confirmed the mode switch is A and the ribbon runs through the e-paper adapter. Waveshare supports a passive adapter/FFC extension in this connection. The requested USB test can proceed.
- 2026-12-05: The combined runtime now owns the saved-profile boot behavior. It holds the existing e-ink pixels during a 45-second startup window while it seeks network time and an eligible edition. HW-20 and HW-23 describe the standalone panel probes.
- 2026-12-06: The approved [Wi-Fi setup flow](../specs/003-configure-display-wifi/spec.md) makes the parents' access point the installation's primary and the phone hotspot its optional reserve. The installer enrolls both on the specific device. Lane: inline.

## Status

2026-12-05, HW-35/HW-36: the normal ESP32 build compiled with Arduino ESP32 core
2.0.17. The startup decision probe passed for a valid first result, a pending
network attempt, an unavailable agenda and the offline deadline. The prior
runtime trace measured 180,014 ms between the safe frame going to sleep and the
agenda refresh starting. The new firmware has been built locally. The first
refresh and offline deadline still need device traces with this build.

2026-12-05, deployment: independent OpenAI review passed on the three
startup firmware source files. The attached board's partition table and boot
selection matched the known app0 configuration. A fresh readback of that slot
matched the previously verified original image byte for byte. The release
targeted only app0 after the existing 180-second panel rest interval. Espressif
verified all 1,108,864 application bytes. On the first reboot, the saved profile
loaded, the clock synchronized and the Drive bundle activated before the first
refresh. The normal agenda started at 14,183 ms and the driver reached sleep
at 51,418 ms. Its sequence and frame digest matched the current anonymous
Drive readback. The trace contained no safe refresh. Physical pixels and the
offline startup fallback remain unobserved on this build.

2026-12-03: The principal waived further Wi-Fi-only recovery and timed offline
message expiry tests for iteration 1. The waiver closes these checks for that
iteration. HW-32 retains the recorded partial result for formal acceptance.
See the [iteration closeout](../specs/001-daily-agenda-display/tasks.md#first-iteration-closeout).

2026-12-03: The principal directly observed an image on the installed panel
after a restart. This confirms visible output after restart. HW-22 tracks
the exact stored synthetic frame from the earlier storage-to-panel run and
remains open. The later observation does not identify that frame.

HW-34: With explicit approval, the live Wi-Fi profile and display file ID
were saved in the installed ESP32's unencrypted NVS. On a controlled restart
the board loaded that profile, synchronized the clock and accepted the live
Drive bundle without provisioning input. Kermit sequence 1796250309 matched
the expected raster and reached panel sleep at uptime 244416 ms.

HW-32: Two of three physical access-point shutdown trials reassociated in
16.2 s and 31.3 s. The third timed out after 320 s with no station seen.
The isolated AP established Wi-Fi association, but the separate SNTP
preflight timed out. This is partial link-layer evidence, not a pass.
HW-33: All three physical USB power cuts recovered without USB provisioning.
The verified live rasters reached panel sleep at uptimes 244427, 244421 and
271879 ms. The third trial rejected the expired edition across midnight and
displayed the first fresh edition for the new day. See `evidence/combined-runtime.md`.

HW-31: A controlled ESP32 restart was followed by safe-frame sleep, loading
the saved profile, SNTP synchronization and an accepted Drive poll without any
new USB provisioning. The test removed the NVS entry afterward. Physical power
cycling and access-point interruption still require separate evidence.

HW-30: The standard runtime fetched Kermit's synthetic Drive edition 1796240576
anonymously. The frame digest matched the authenticated reference readback, and
the panel driver reported sleep at uptime 255930 ms. The original Drive
permissions were verified after revocation. See `evidence/combined-runtime.md`.

HW-27: Integrated firmware polled the anonymous Drive URL while the panel
updated. It rejected the raw fixture and reached normal panel sleep using the
stored sequence 1796236804 with the matching raster hash. The same receiver
and selector ran on separate ESP32 tasks. Evidence: `evidence/combined-runtime.md`.
HW-28: Safe panel sleep completed 22845 ms before the effective synthetic expiry,
while the separate network task was still in its injected 90000 ms hold. All
measured refresh gaps exceeded 180000 ms. The panel was not directly observed.
HW-29: Kermit published synthetic A then B to the same Drive ID. The running
ESP32 displayed both expected raster digests, with the respective sleep
completions at uptime 255921 and 473206 ms. B needed no new provisioning.

Storage-to-panel bench scope: this independent sketch boots with the built-in
safe frame. It opens the already populated LittleFS partition without formatting
and validates the active file after a one-time UTC timestamp over USB. The
stored Drive fixture is synthetic. Production clock trust, connection scheduling
and warm-reset refresh spacing are still separate from this bench run.
HW-20: A safe refresh reached sleep in 31385 ms before the sketch requested a
clock. An invalid USB timestamp was rejected.
HW-21: The persisted sequence 1796236804 matched the original Drive raster digest.
The normal refresh completed in 31390 ms after 180096 ms of panel sleep spacing.
HW-22: Direct observation of this particular frame was unavailable in the run.
Evidence: `evidence/storage-to-panel.md`.
HW-23: Network-clock sketch completed its generic-safe boot refresh. The deliberately
unreachable Wi-Fi profile timed out after 20 seconds without any intervening stored
frame refresh. It reported `safe frame retained`. Evidence: `evidence/network-clock.md`.
HW-24: The network clock agreed with the host's serial capture at second resolution.
The ESP32 switched Wi-Fi off, validated the persisted Drive sequence, matched the
normal frame digest, and reached panel sleep in 31391 ms after 180094 ms spacing.
No USB timestamp was transmitted and this run did not poll Drive.
HW-25: `WATCH_TEST` connected through the backup twice from one USB provision,
with a measured 15-second off interval. A separate unreachable-only `WATCH` test
showed the second attempt was automatic and retry wait increased from 15 to 30 seconds.
HW-26: Both HTTPS polls rejected the raw fixture and confirmed the expected
active flash sequence and digest. Drive was read only. The receiver-only sketch
does not run panel expiry or refresh. Evidence: `evidence/automatic-polling.md`.

HW-17: The ESP32 atomically installed a second fixture and verified it from
LittleFS. Corrupt, interrupted, older and expired inputs left stored sequence 2
unchanged. A heartbeat advanced only the RAM sequence. The first run exposed a
loop-task stack overflow, resolved by sharing static validation buffers.
HW-18: The real ESP32 joined Wi-Fi, polled the prior synthetic Drive fixture,
rejected its invalid v1 header, and confirmed the same active sequence and digest.
HW-19: The ESP32 activated sequence 1796236804 after fetching the approved
synthetic v1 payload via Drive HTTPS. The active flash readback's normal-frame
digest matched the candidate. The original Drive bytes were restored and read
back byte-for-byte through the same anonymous link. Evidence: `evidence/bundle-staging.md`.

Offline expiry bench scope: a synthetic near-midnight fixture is compiled into the
ESP32 image. A simulated starting time uses the real elapsed ESP32 clock thereafter.
No live Calendar, Drive, production clock, or network behaviour is assumed by this probe.
The upstream driver opens an SPI transaction inside each initialization. The first
dry run finished the normal frame. Source inspection showed that reinitialization
would reacquire the existing Arduino SPI lock, so the bench path ends each
transaction after panel sleep. The measured restart observes panel spacing.
HW-14: The corrected ESP32 run accepted the real v1 fixture, rejected the truncated
input, and rejected the wrong frame digest despite a valid header digest. Evidence:
`evidence/offline-expiry.md`.
HW-15: USB telemetry from the real panel completed programme without the message
at +271438 ms and safe at +511432 ms, respectively 28562 ms and 28568 ms before
the encoded deadlines. Every refresh completed within 31394 ms. The two gaps
after panel sleep were 208650 ms and 208600 ms. Wi-Fi remained off.
HW-16: You confirmed seeing all three frames on the physical panel, including
the final safe frame. Evidence: `evidence/offline-expiry.md`.
acceptance: pass 2026-12-02 principal's direct observation of all three offline fixture frames; timing evidence in evidence/offline-expiry.md.

The synthetic USB preview is a bench test using the accepted local fixture. It does not complete the integrated transport and bundle tasks. The principal confirmed CHK021 and authorized proceeding; reviewer checklist markers are left unchanged by the implement workflow.

HW-1: esptool 5.7.0 identified ESP32-D0WD-V3 revision 3.1 at /dev/ttyACM0 on 2026-12-02. No flash write performed.
HW-2: Arduino CLI 1.6.0 with ESP32 core 2.0.17 compiled successfully: 272609 bytes program (20%), 21480 bytes globals (6%). `IsaCheck.ts bar` returned clean.
HW-3: USB upload completed with all four flash data hashes verified. Serial output reported `Refresh BUSY completed in 35840 ms` followed by `DONE: panel sleep command completed; no further refreshes`. Evidence: `evidence/first-flash.md`.
HW-4: You confirmed physical test success with "We have liftoff" after the demo ran, 2026-12-02. This is principal-reported physical acceptance, not an assistant-viewed capture or a detailed color/readability evaluation.
HW-5: The two decoded 48,000-byte planes matched all 384,000 pixels of the accepted preview. The ESP32 build used 365517 bytes of program space and 21480 bytes of global memory. All 16 NAS tests passed.
HW-6: USB upload verified all four flash hashes. The synthetic agenda sketch reported a 35845 ms refresh followed by the completed panel sleep command. See `evidence/usb-agenda.md`.
HW-7: You confirmed the physical agenda was visible on 2026-12-02. The acceptance line below applies to the earlier Waveshare sample.
HW-8: Arduino CLI 1.6.0 with ESP32 core 2.0.17 built the bench probe at 950993 bytes of program space (72%).
HW-9: USB flash verified each of the four image hashes. A bounded serial test wrote `BAD` and received `FAIL: invalid probe configuration` from the attached board.
HW-10: With explicit authorization, the same running ESP32 probe observed A at 18:43:02 CET and B at 18:44:06 CET. Drive acknowledged the replacement at 18:43:06 CET with the original ID. B matched the recorded SHA-256 and took 4603 ms to download. A was then restored and independently read back byte-for-byte through the same anonymous link. Evidence: ../specs/001-daily-agenda-display/evidence/drive.md. Redirect handling and bundle validation are outside this bench probe.
HW-11: The 2026-12-02 USB run received `PASS: primary Wi-Fi connected`. The authorized active NetworkManager profile was passed to the ESP32 without printing credentials.
HW-12: A second USB run supplied a deliberately unavailable primary and the authorized network as backup. It returned `PASS: backup Wi-Fi connected`. The actual phone hotspot has not been provisioned or exercised.
HW-13: The real ESP32 fetched all 288256 bytes of A in 5528 ms with the expected SHA-256. Evidence: ../specs/001-daily-agenda-display/evidence/drive.md.
acceptance: pass 2026-12-02 principal's direct observation, "We have liftoff"; serial evidence in evidence/first-flash.md.
