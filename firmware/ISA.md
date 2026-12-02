---
phase: climbing
progress: 6/7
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
- [ ] HW-7: The agenda is visible on the physical panel. Probe: direct observation or capture.

## Anti-criteria

- No Wi-Fi credentials, calendar data, network publication or production deployment.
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

## Decisions

- 2026-12-02: You identified a Waveshare 7.5-inch HAT (B), black/white/red, V3, and Universal e-Paper ESP32 Driver Board connected to this computer.
- Waveshare's panel manual states V3 uses the B V2 demo. Reference: https://www.waveshare.com/wiki/7.5inch_e-Paper_HAT_%28B%29_Manual
- Existing NAS preview work remains separate and unchanged.
- The device is hidden inside the execution sandbox, but accessible using approved host execution.
- The first compile exposed an AVR-only pgmspace header in the upstream demo. The preparation script substitutes the ESP32 equivalent without changing image bytes.
- Physical image observation remains unverified when no capture is available.
- 2026-12-02: You confirmed the mode switch is A and the ribbon runs through the e-paper adapter. Waveshare supports a passive adapter/FFC extension in this connection. The requested USB test can proceed.

## Status

The synthetic USB preview is a bench test using the accepted local fixture. It does not complete the integrated transport and bundle tasks. The principal confirmed CHK021 and authorized proceeding; reviewer checklist markers are left unchanged by the implement workflow.

HW-1: esptool 5.7.0 identified ESP32-D0WD-V3 revision 3.1 at /dev/ttyACM0 on 2026-12-02. No flash write performed.
HW-2: Arduino CLI 1.6.0 with ESP32 core 2.0.17 compiled successfully: 272609 bytes program (20%), 21480 bytes globals (6%). `IsaCheck.ts bar` returned clean.
HW-3: USB upload completed with all four flash data hashes verified. Serial output reported `Refresh BUSY completed in 35840 ms` followed by `DONE: panel sleep command completed; no further refreshes`. Evidence: `evidence/first-flash.md`.
HW-4: You confirmed physical test success with "We have liftoff" after the demo ran, 2026-12-02. This is principal-reported physical acceptance, not an assistant-viewed capture or a detailed color/readability evaluation.
HW-5: The two decoded 48,000-byte planes matched all 384,000 pixels of the accepted preview. The ESP32 build used 365517 bytes of program space and 21480 bytes of global memory. All 16 NAS tests passed.
HW-6: USB upload verified all four flash hashes. The synthetic agenda sketch reported a 35845 ms refresh followed by the completed panel sleep command. See `evidence/usb-agenda.md`.
HW-7: Physical appearance of the agenda awaits a direct observation. The acceptance line below applies to the earlier Waveshare sample.
acceptance: pass 2026-12-02 principal's direct observation, "We have liftoff"; serial evidence in evidence/first-flash.md.
