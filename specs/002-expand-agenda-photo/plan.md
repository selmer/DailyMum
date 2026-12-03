# Implementation Plan: Three Appointments and an Optional Photo

**Feature**: `002-expand-agenda-photo` | **Working branch**: `master` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

## Summary

Render the supplied four-area design on the NAS so three appointments, a family message and an optional photo can share the 800 × 480 display. An all-day `Foto:` attachment overrides the default from a private Drive folder. Clearing the day photo restores the eligible default. Preserve the existing ESP32 firmware, three-frame v1 bundle and dedicated link-readable Drive output.

## Technical Context

| Area | Plan |
|---|---|
| Producer | Extend the existing Bun/TypeScript publisher and Python 3.12+ Pillow renderer. Keep the existing ImageMagick encoding path and deployed Compose cadence. |
| Sources | One existing secondary Google Calendar, existing private Drive source inputs and a separately scoped NAS photo reader. Keep source photo reads separate from the current `drive.file` output grant. |
| Output | The existing fixed 288,256-byte bundle. The renderer draws each edition variant explicitly and the existing encoder writes its planes and hashes. |
| Testing | Bun fixtures for selection, grants, expiry and bundle bytes. Existing NAS renderer tests and visual fixtures for the four regions. Synthetic Google contract probe and installed panel acceptance follow. |
| Bounds | One eligible image per edition, three ordinary appointments, 800 × 480 black/white/red pixels. Source read and render must fit the current worker cadence and existing freshness budget. |

## Constitution Check

| Principle | Design and required evidence |
|---|---|
| I. Calm orientation | Use stable regions, large Dutch hierarchy and strong contrast. Compare the approved reference with the actual 800 × 480 render and validate readability at the usual seat. Red weekday and section rules provide orientation. Ordinary messages remain high-contrast and calm. |
| II. Architecture and privacy | Keep the current NAS → Drive → ESP32 output. Source files remain private. Any new private reader/access grant requires separate authorization. Prove the source cannot be read anonymously and that only approved rendered pixels reach the existing output. |
| III. NAS rendering | Compose explicit normal, programme-only and safe frames on the NAS. Verify byte compatibility and acceptance with the existing receiver. |
| IV. Freshness | Preserve source validation, message and day deadlines, safe refresh and unchanged-raster behavior. Probe midnight, message expiry, reboot and lost photo reads. |
| V. Incremental delivery | Validate the calendar layout with synthetic fixtures first, then test private photo access with a synthetic image. Existing Calendar and Drive provide the family workflow. |

The design passes the planning gate against all five principles. The Google access probe, publication authorization and physical visual acceptance remain evidence gates for their respective implementation or release work.

## Project Structure

| Existing surface | Planned change |
|---|---|
| `nas/src/dailymum/preview.py` and renderer CLI | Four-region layout, stable agenda rows, bounded photo rendering and explicit variants. |
| `nas/calendar-publication.ts` and `nas/publisher.ts` | Project the attachment identity narrowly, select the photo, verify approval and provide the renderer a bounded local image. Keep the Calendar and output authorization checks. |
| `nas/display-bundle.ts` | Encode the explicitly rendered programme-only frame. Preserve the v1 envelope, deadlines and generic-safe frame. |
| `nas/tests/` and `tests/fixtures/` | Exercise both layouts, fallback order, disclosure, day boundaries and bit-for-bit wire compatibility. Use synthetic photos. |
| `firmware/` | Validate the new bundles with the existing receiver and the current installed runtime. |

## Delivery Sequence

1. **Layout preview.** Prove the supplied composition with three ordinary appointments, a message and a synthetic photo. Keep layout validation independent of Google access.
2. **Photo acquisition.** Probe access with an authorized synthetic fixture before wiring the source adapter. Prove day-photo precedence, default fallback and clear behavior with mocked sources and a pinned revision approval.
3. **Bundle and live acceptance.** Confirm current firmware consumes the same-format bundle. Validate message expiry and midnight fallback with real refresh timing, then compare the four-region layout and readability on the installed panel. A deployment needs separately authorized scope.

## Design Artifacts

- [Research and decisions](research.md)
- [Data model](data-model.md)
- [Photo and display contract](contracts/photo-display.md)
- [Validation quickstart](quickstart.md)
