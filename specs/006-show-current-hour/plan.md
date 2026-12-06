# Implementation Plan: Show the Current Hour

**Branch**: `006-show-current-hour` (Spec Kit feature context) | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-show-current-hour/spec.md`.

## Summary

Append the Amsterdam hour as `HH uur` to the shared date line of the live NAS agenda-photo renderer. Use the edition's existing captured instant for both values. Keep the date line at its existing anchor and start with a fixed 34 px size, subject to the raster and installed-panel checks. Existing publication, retrieval, frame comparison and expiry behavior deliver the new label.

## Technical Context

| Area | Plan |
|---|---|
| Language and renderer | TypeScript on Bun 1.3.10, existing ImageMagick and librsvg pipeline, installed DejaVu Sans. |
| Target | Kermit Docker publisher, existing Drive file and ESP32 with the 800 × 480 black/red/white panel. |
| Data | Derive the date and hour from the edition's existing local snapshot. No new state or wire fields. |
| Tests | Extend the existing render and bundle tests. Validate delivery and physical acceptance separately over the ordinary route. |
| Timing | Keep the 300-second normal publish and poll settings and the 180-second panel rest. The 12-minute healthy-route target requires measured evidence. |
| Scope | The live agenda-photo date line and its tests. The legacy offline preview is a reference. |

## Constitution Check

| Principle | Before research | After design |
|---|---|---|
| I. Calm, accessible orientation | Fits the requested hour-only display and weekday hierarchy. | Contract confines visual changes to the existing date row. Physical reading remains an acceptance check. |
| II. Architecture and privacy | Uses the existing link-approved output; the hour derives from the edition clock. | No new integrations, permissions, source data, or display destination. |
| III. Central intelligence | The NAS can render the new text in both existing frames. | Existing v1 frame layout and consumer suffice. Firmware is an observation target. |
| IV. Autonomous operation and freshness | Ordinary fetch, validation and expiry stay in scope for regression checks. | Tests distinguish same-hour hashes, real content changes, and expiration or recovery. |
| V. Evidence-led simplicity | Reuse the normal cycle and current renderer. | Planning measurements ground the typography choice. Native render, route and installed-panel tests govern acceptance. |

No constitution exceptions were identified.

## Project Structure

### Documentation

```text
specs/006-show-current-hour/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── date-line.md
```

### Source Code

```text
nas/
├── agenda-layout.ts
├── display-bundle.ts
├── publisher.ts
└── tests/
    ├── agenda-photo.test.ts
    └── display-bundle.test.ts
firmware/
└── runtime_probe.ino
```

**Structure decision**. Change the shared base composition in `nas/agenda-layout.ts` and extend the render and bundle tests. The bundle builder, publisher and firmware are compatibility and observation points.

## Implementation and Acceptance

1. Format the local date and hour from the captured render instant. Use a single shared label for both regular frames, at the same anchor and size with or without a photo.
2. Exercise formatting, date-line coverage, changed-pixel boundaries and frame equality for the cases in the [validation guide](quickstart.md). Pair bundle fixtures at the same instant to guard existing headers, safe pixels and expiry semantics.
3. On an authorized installed-panel trial, verify the long date at normal reading distance. Capture two ordinary hour transitions and match their readable editions to Drive readback, ESP32 frame selection and completed refresh. Record any unavailable physical observations as unverified.
