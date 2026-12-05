# Implementation Plan: Wider Agenda Column

**Feature** | `005-widen-agenda-column`  
**Git branch** | `master`  
**Date** | 2026-12-05  
**Input** | [Feature specification](spec.md)

## Summary

Use the [proposed 800 × 480 reference](reference.png) for the layout. Kermit's actual font measurements set the title budget at 342 px and the divider at x=478. Titles match the 32 px programme heading. Time labels remain bold in their current column and use 32 px for times and 20 px for all-day labels. The message body starts at x=499 with 268 px of fitting width. Keep the existing wrapping, extra-line allocation and overflow behavior.

## Technical Context

| Area | Design context |
|---|---|
| Language and dependencies | Existing TypeScript/Bun renderer, measured DejaVu Sans text and current SVG-to-raster pipeline. |
| Storage | Use the current agenda snapshot and renderer inputs. No new state is needed. |
| Testing | Pinned synthetic agenda fixtures, captured SVG text and decoded 800 × 480 rasters and v1 frames. |
| Platform | Existing NAS publisher and 800 × 480 three-color e-paper display. |
| Performance | Same item, line and render limits as the current edition. Preserve the existing publication cadence. |
| Scope | Lower agenda and message composition in the agenda-photo renderer. Use the existing data and wire contracts. |

## Constitution Check

**Before research**: Pass. The feature widens an existing reading area and keeps the existing NAS and display architecture.

**After design**:

| Principle | Design and acceptance evidence |
|---|---|
| I. Calm, accessible orientation | Keep the weekday dominant, keep the same bold time position and verify title and message legibility at the usual seat. Mark physical readability as unverified until the panel probe. |
| II. Architecture and privacy | Use synthetic fixtures for local validation. The layout receives the same approved content via the existing publisher. |
| III. Central intelligence | Compose all variants on the NAS. Verify dimensions, supported colors and binary compatibility at the bundle boundary. |
| IV. Autonomous freshness | Verify normal, programme-only and safe frames and their existing deadlines with the new divider. |
| V. Evidence-led simplicity | Reuse the text fitter and rendering tests. Validate the reference and edge cases before any authorized installed-panel comparison. |

No constitution exception is required.

## Project Structure

### Documentation

```text
specs/005-widen-agenda-column/
├── spec.md
├── reference.png
├── plan.md
├── research.md
├── data-model.md
├── contracts/agenda-layout.md
└── quickstart.md
```

### Source Code

| Path | Planned work |
|---|---|
| `nas/agenda-layout.ts` | Apply the [layout contract](contracts/agenda-layout.md) to the current renderer. Share the heading and title size so measurement and SVG output use the same value. |
| `nas/tests/agenda-photo.test.ts` | Update the prior layout-coordinate assertions. Add title and message fixtures, full-row and overflow checks, all-day label clearance, and upper-area parity with and without a photo. |
| `nas/tests/display-bundle.test.ts` | Reuse the current v1 and deadline acceptance suite. |
| `ISA.md` | Link measured renderer evidence under ISC-35–37 and physical readability evidence under ISC-38 when available. |

**Structure Decision**: The intended change is a renderer adjustment. Calendar projection, photo selection, publication, the legacy preview and device firmware continue through their existing paths.

## Implementation and Acceptance

1. Apply the lower-column geometry and run the [quickstart](quickstart.md) probes against the normal agenda-photo entry point. Capture the reference-size result with the deployment font.
2. Verify the limited effect using upper-area pixel comparisons, decoded content variants and the existing NAS regressions. Confirm longer text still uses word wrapping and the current neutral fallback.
3. Keep the installed-panel readability probe separate until there is an authorized trial. Close the design phase here.
