# Implementation Plan: Daily Default Photos

**Feature** | `004-daily-default-photos`  
**Git branch** | `master`  
**Date** | 2026-12-05  
**Input** | [Feature specification](spec.md)

## Summary

Use the existing private Drive folder under the name `DailyMum Standaardfoto's`. The NAS publisher evaluates the day photo first. When a fallback is needed, it randomly orders the distinct default candidates from the existing destination-specific approvals and selects the first candidate that passes the existing source and rendering checks. Save the selected ID and exact digest for the display date in the existing private publisher state before sending an edition that contains the photo.

## Technical Context

| Area | Design context |
|---|---|
| Language and dependencies | TypeScript on Bun 1.3.10, existing Drive and Calendar adapters, existing ImageMagick renderer, Node-compatible crypto and filesystem APIs. |
| Storage | Optional daily selection in the existing `publisher.json` in the private NAS state bind mount. Existing configuration and approval records remain readable. |
| Testing | Bun tests with synthetic photos, mocked Calendar and Drive, controlled clock and RNG, and decoded display editions. |
| Platform | Existing NAS Docker publisher and read-only photo reader. Existing ESP32 display client consumes the current v1 bundle. |
| Performance | Preserve the configured publication cadence. Candidate discovery runs only when a default has yet to be picked for the current date. Reuse fetch limits and stop at the first valid candidate. Subsequent fallback cycles recheck at most the chosen ID. |
| Constraints and scope | One display destination, one default folder, one selected revision per date. Use the same cycle timestamp and timezone as agenda selection and expiry. Keep photo failures from blocking a fresh agenda when publisher state and agenda data are sound. |

## Constitution Check

**Before research**: Pass. The feature extends the agreed family photo workflow on the NAS. The existing display layout, privacy boundary, freshness policy and delivery path apply.

**After design**:

| Principle | Design and acceptance evidence |
|---|---|
| I. Calm, Accessible Orientation | One photo slot. Compare decoded photo and agenda regions through overrides and removals. Software checks establish raster behaviour. Chair-side readability remains the existing physical acceptance item. |
| II. Architecture and Privacy | Verify read-only source requests, explicit destination and exact-byte approval, and same-ID folder rename with unchanged access. Keep source metadata and identifiers out of display output and logs. |
| III. Central Intelligence | Keep selection and state on the NAS. Run bundle dimension, format, hash and fallback regression checks. |
| IV. Autonomous Operation | Verify same-date refresh and restart, retry after ambiguous publication, local midnight and unchanged expiry. A later authorized rollout verifies readback and device refresh independently. |
| V. Evidence-Led Simplicity | Reuse the existing approval list, private state, lock and deployment path. Verify all five success criteria with the probes below. |

## Project Structure

### Documentation

```text
specs/004-daily-default-photos/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/photo-selection.md
└── quickstart.md
```

### Implementation touchpoints

| Path | Planned work |
|---|---|
| `nas/photo-intake.ts` | Reuse the source validator for both routes. Evaluate the day photo, the pinned default or a randomly ordered set of deduplicated approvals. |
| `nas/publisher.ts` | Derive the date from the existing display-day calculation and persist the pin in the locked publication cycle. |
| `nas/drive-publisher.ts` | Run the durable reservation after destination verification and before the remote upload. |
| `nas/display-bundle.ts`, `nas/calendar-publication.ts` | Share one display date formatter between fallback selection, agenda bounds and day-photo matching. |
| `nas/tests/agenda-photo.test.ts`, `nas/tests/publisher.test.ts` | Extend synthetic intake and actual worker-path coverage, including persistent state, retry and rendered identity. |
| `README.md`, `nas/README.md` | Describe the plural folder, fallback selection, approvals, clearing and the authorized rename procedure. |
| `ISA.md` | Record implementation evidence under ISC-31 through ISC-34 when the probes pass. |

## Implementation and Acceptance

1. Implement the [selection and publication contract](contracts/photo-selection.md) on the normal Calendar publish path. Existing deployment state without a pin is valid. Preview and initialization preserve any stored pin.

2. Verify each requirement with [the validation guide](quickstart.md). Run existing agenda, Calendar, publisher and bundle tests. Add focused worker fixtures for multiple candidates, local midnight, restarts, invalidation and an ambiguous upload.

3. Prepare the README changes and the authorized cutover. Check the original folder by ID, access and existing approval before and after the metadata-only rename. Use a display-day boundary for the first new fallback if the legacy publisher has already shown a fallback that day. Verify the normal production path separately from synthetic evidence when deployment is authorized.

The design uses the existing runtime, deployment profile, v1 bundle and firmware. No constitution exceptions are required. The planning phase ends with these design artifacts.
