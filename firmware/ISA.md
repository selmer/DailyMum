---
phase: complete
progress: 16/16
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

## Anti-criteria

- The USB image run uses no Wi-Fi credentials. The Drive probe accepts runtime Wi-Fi credentials in RAM only. No calendar data, publication or production deployment.
- No flash before connection/mode suitability is established.
- No serial-success claim presented as proof of visible panel pixels.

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

## Decisions

- 2026-12-02: You identified a Waveshare 7.5-inch HAT (B), black/white/red, V3, and Universal e-Paper ESP32 Driver Board connected to this computer.
- Waveshare's panel manual states V3 uses the B V2 demo. Reference: https://www.waveshare.com/wiki/7.5inch_e-Paper_HAT_%28B%29_Manual
- Existing NAS preview work remains separate and unchanged.
- The device is hidden inside the execution sandbox, but accessible using approved host execution.
- The first compile exposed an AVR-only pgmspace header in the upstream demo. The preparation script substitutes the ESP32 equivalent without changing image bytes.
- Physical image observation remains unverified when no capture is available.
- 2026-12-02: You confirmed the mode switch is A and the ribbon runs through the e-paper adapter. Waveshare supports a passive adapter/FFC extension in this connection. The requested USB test can proceed.

## Status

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
