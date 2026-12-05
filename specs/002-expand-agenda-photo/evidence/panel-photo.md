# Panel Photo Trial

## 2026-12-04 preflight

- The host detected one serial-connected ESP32. No serial command was sent and no firmware or saved device profile was changed.
- The prepared display bundle was current and 288,256 bytes. A local probe validated the header and all three frame hashes, deadline bounds, and disjoint black/red planes. This is format evidence only.
- The current Kermit publisher was running and reported three verified publications in the preceding 16 minutes.
- The checked-in runtime only accepts RAM-only `RUN` while unprovisioned. The saved live profile starts polling on boot. Its `CLEAR` command deletes the saved Wi-Fi and Drive profile, so it is unsuitable as a reversible switch without a separate recovery path.

The test bundle and live publication route remain separate. The remaining receiver,
panel refresh, and physical readability probes are open. A reversible firmware test
would first establish how to restore the current firmware while preserving its saved
profile, then use an isolated synthetic route.

## Temporary firmware acceptance criteria

- Confirm the board's boot application slot and save that slot alone before a write. Probe: parsed ESP32 partition table, selected slot, and verified backup bytes. Leave the bootloader, partition table, saved Wi-Fi and Drive profile, and filesystem out of all flash writes.
- Display the exact synthetic test raster. Probe: the ESP32 validates the embedded v1 bundle and reports the matching frame digest and completed panel sleep. Report direct pixel observation separately if a camera can see the panel.
- Restore the original app after the panel's minimum recovery spacing. Probe: verified original flash bytes and a serial trace of the saved profile and normal agenda rendering after boot.

## 2026-12-04 device trial

- The ESP32 partition table and OTA selection identified app0 at `0x10000`. Espressif's flash verifier checked the original 1,310,720-byte app0 backup before the temporary write. Both writes target that app slot only.
- Espressif confirmed the temporary app write. A byte comparison found the full 288,256-byte synthetic bundle embedded in the binary. The normal frame SHA-256 was `041b7db89643199334f4833553d324e2db7423df7a3d160fe17d421df5720798`.
- The ESP32 reported `TRIAL PASS: v1 header and all three hashes` and `SLEEP runtime normal uptime_ms=220229`. The serial capture missed the per-refresh `FRAME` line. The header and all three frame hashes were verified on-device and the normal refresh reached sleep. The strict per-refresh identity probe was incomplete.
- The decoded local preview shows three appointments, a family message and the grayscale photo. There was no optical observation of the physical pixels or readability from the usual seat. Photo replacement, clearing, expiry, midnight and stale fallback were outside this firmware trial.

## Restoration

- After 180 seconds of panel rest, Espressif wrote the original 1,310,720 bytes back to app0 and reported `Hash of data verified`.
- The original firmware reported `PASS: loaded saved Wi-Fi profile`, followed by `FRAME sequence=1796401865` and `SLEEP runtime normal uptime_ms=255947`. The normal frame digest differed from the temporary fixture's digest. The panel returned to a normal agenda refresh over the original configuration.
- Kermit reported three verified publications in the preceding 16 minutes after restoration. The NAS suite passed 12 tests, including the loopback OAuth callback tests.

## Readability acceptance

On 2026-12-04 the project owner explicitly approved closing T017 based on confidence in the readability. The physical observation at the usual viewing distance was unavailable. SC-001 and ISC-27 remain unverified.

## Live photo trial criteria

- Read only the designated Google Calendar test item and designated private photo intake. Probe approval and selected source bytes before publishing each synthetic edition.
- Cycle through added, replacement and photo-free test editions on the isolated Drive output. Probe each uploaded bundle by full checksum readback, then compare its frame digest with the ESP32's network activation and refresh trace.
- Probe expiry, unchanged-pixel polling and safe fallback through the runtime trace. Keep observed panel behavior distinct from physical pixel observation, and preserve the saved profile and ordinary output route.

### Isolated route and first refresh

The existing read-only grants verified the exact synthetic Calendar attachment and both private Drive image hashes against the repository fixtures. The existing scoped writer published to a separate owner-only synthetic Drive output. A temporary authenticated local relay served only the byte-verified readback. The bench firmware retained the saved Wi-Fi profile and used separate staging files in LittleFS. The ordinary publisher was outside this route.

The ESP32 synchronized its clock, activated the new bundle, and completed the normal refresh at 17:51:59 CET. Its frame sequence was `1796402999` and its SHA-256 matched the published day-photo frame. The ESP32 reported subsequent unchanged rasters without flash writes. This is device and raster evidence. A camera did not observe the ink on the panel.

The same edition completed the programme-only refresh at 17:57:37 CET, about 22 seconds before the message deadline. The device digest matched the Drive readback. The normal and programme-only frames differ in 2,074 plane bytes, all within the message region. The photo and appointments remained pixel-for-pixel identical.

### Replacement and clearing

| Case | Source and publisher evidence | ESP32 evidence |
|---|---|---|
| Standard photo | Moving the exact test occurrence outside today left one eligible default image. The complete Drive readback matched the generated edition, and its photo-region pixels differ from the day photo. | The ESP32 rejected one incomplete or invalid-body transfer. Its normal retry activated the same verified edition. Sequence `1796403339` reached sleep with the expected frame hash at 18:01:14 CET. |
| No photo | Moving the same test occurrence and temporarily emptying the default intake folder left no eligible photo with the same approvals. Drive matched the generated photo-free edition byte for byte. | Sequence `1796403701` reached sleep with the expected photo-free frame hash at 18:04:51 CET. |

The test event and default image were returned to their original date and folder. The exact Calendar projection again selected the day attachment, and the scoped reader again retrieved both approved fixture hashes.

### Deadline and safe fallback

The publisher built a fixture close to Amsterdam midnight and encoded the real local midnight in both the programme limit and the day boundary. On the ESP32, the photo-free edition carried a shortened fixture day ending at 18:10:42 CET. The device completed the safe refresh at 18:10:20, with `EXPIRY margin_ms=22845`. On the next poll after the cutoff, it rejected the expired edition. The clock did not pass through actual local midnight during the panel trial.

Two device fetches rejected an incomplete or invalid body and recovered automatically on their following attempts. The separate Kermit publisher continued to report three verified publications in 16 minutes. All 12 NAS tests passed.

### Test display left in place

The refreshed day-photo demo completed on the ESP32 at 18:13:57 CET. Its sequence `1796404273` and frame SHA-256 `b81eb2b0f2b5795c3dd4ba2472072ca798b17ff77a52aafe3e49fd6296906431` matched the verified Drive edition. I left the new layout on the test device. The relay is temporary, and the final demonstration edition expires at 20:11 CET. The final health check found four verified publications in the preceding 16 minutes from the separate Kermit service.

## 2026-12-05 ordinary route rollout

The verified original app was written back to app0. The ESP32 loaded its saved Wi-Fi profile and completed a normal refresh at 09:05:12 CET. Its sequence `1796457706` and normal raster hash matched the ordinary Drive output on independent readback.

The Kermit baseline was three verified publications in 16 minutes and zero failed cycles. The candidate image passed an offline synthetic smoke test on Kermit. The NAS suite passed 12 tests. The rollout changed the existing publisher configuration only by setting `layout` to `agenda-photo`. The same Drive output, publisher state directory and display profile remained in use. The previous image, source and configuration were retained for rollback.

The new layout completed a normal panel refresh at 09:08:49 CET. Sequence `1796457930` and SHA-256 `1741703b4fc4de409d01c4d2e5bb727e5517c328642bf1a5ce706e28750fa26e` matched the ordinary Drive output. A probe of those exact bytes verified the layout's red vertical divider and empty photo position.

Kermit verified sequences `1796457930` and `1796458233` 303 seconds apart with no failed publication between them, and independent Drive reads verified both. The device rejected an incomplete or invalid transfer after the second publication and verified the unchanged raster on its automatic retry at 09:11:16 CET.
