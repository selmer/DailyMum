---
description: "Implementation and acceptance tasks for the DailyMum hour label"
---

# Tasks: Show the Current Hour

**Input**. [Spec](spec.md), [plan](plan.md), [research](research.md), [data model](data-model.md), [contract](contracts/date-line.md) and [validation guide](quickstart.md).

**Format**. `[P]` marks work that can proceed alongside another task after shared prerequisites. Story labels refer to the scenarios in the spec.

## Phase 1: Setup

- [X] T001 Confirm the renderer dependencies and exact regular DejaVu Sans font from `nas/Dockerfile`, and verify the fixture command in `specs/006-show-current-hour/quickstart.md` runs from the repository root.

## Phase 2: Foundation

- [X] T002 Capture a pre-change reference in a temporary directory with `nas/display-bundle.ts`. Hold the instant, calendar inputs and photo bytes constant across baseline and candidate comparisons. Include both photo states and a valid family message so the two regular frames can be checked separately.

## Phase 3: User Story 1 — Read the hour at a glance (P1, MVP)

**Independent test**. Render the date and hour across photo and message states, including the widest date line. Verify the complete line is readable on the installed panel at the usual seat.

- [X] T003 [P] [US1] Add a renderer regression in `nas/tests/agenda-photo.test.ts` for the shared full date and hour, using the exact benchmark font. Measure all 24 hour labels against the Dutch date strings of a representative year. Rasterize the widest case with and without a photo and compare pixels outside the date row to the matching baseline from T002. Cover FR-001, FR-002 and SC-001.

- [X] T004 [US1] Update `nas/agenda-layout.ts` to append the Amsterdam hour using the existing render instant and the fixed date-line geometry in `specs/006-show-current-hour/contracts/date-line.md`. Compose the label once in the shared base used by both regular frames. Follow [data-model.md](data-model.md) for `Edition snapshot.Existing instant`, `Edition snapshot.Amsterdam display day`, `Date-line text.Full Dutch date` and `Date-line text.local two-digit hour with uur`. Run the regression from T003.

- [X] T005 [US1] Generate the native 800 × 480 short- and long-date captures using `nas/display-bundle.ts`, and verify the full long date and hour from the usual seat during an authorized panel trial. Record raster fit separately from physical readability in `ISA.md` under ISC-42 and leave unavailable physical evidence open.

## Phase 4: User Story 2 — See the new hour without extra flicker (P2)

**Independent test**. Hold visible agenda content stable and observe two ordinary hour boundaries, including a late poll. Separately verify a mid-hour message change and stale-data recovery.

- [X] T006 [P] [US2] Add time-controlled regressions in `nas/tests/display-bundle.test.ts` for unchanged same-hour regular-frame digests, changed date-row pixels at the next hour, midnight, the skipped and repeated local hours, and message expiry. Compare paired editions at the same instant to verify the existing envelope, deadline fields and safe-frame pixels. Follow [data-model.md](data-model.md) for `Edition frame.normal, programme-only and safe frames`, `Edition frame.digests` and `Edition frame.deadlines`. Cover FR-003, FR-005, SC-003 and the bundle portion of SC-004.

- [X] T007 [US2] Verify the candidate edition through the existing route using `nas/publisher.ts` and `firmware/runtime_probe.ino` as observation points. Check the existing selected-kind and digest deduplication, newer sequence handling, displayed deadline and rest interval against [data-model.md](data-model.md) fields `Display selection.selected frame kind`, `Display selection.digest`, `Display selection.sequence`, `Display selection.deadline` and `Display selection.refresh timing`. Use the fixture and route checks in `specs/006-show-current-hour/quickstart.md`.

- [ ] T008 [US2] For FR-004, SC-002 and SC-004, record two ordinary hour changes on the authorized route, including the late-poll case, plus a mid-hour message update and expiry/recovery. Match publish and Drive readback timestamps to the selected frame digest and completed refresh from `firmware/runtime_probe.ino`. Record the 12-minute target, 180-second rest and time-only redraw count in `ISA.md` under ISC-43. If the measured loop phase misses the target, use the contingency in `specs/006-show-current-hour/research.md` before rerunning acceptance. Leave unavailable device evidence open.

## Phase 5: Polish and Cross-Cutting Checks

- [X] T009 Run the automated validation in `specs/006-show-current-hour/quickstart.md` and the existing NAS regressions in `nas/tests/`. Review the diff against the contract for scope and compatibility. Record the evidence and any deferred physical checks next to ISC-42 and ISC-43 in `ISA.md`.

## Dependencies and Execution Order

| Work | Depends on |
|---|---|
| Baseline | T001 → T002 |
| Local date-line regression and code | T002 → T003 → T004 |
| Bundle regression | T002 → T006 for authoring; T004 and T006 for a passing run |
| Integrated evidence | T004 and T006 → T007 |
| Physical evidence | T004 → T005; T007 → T008. Coordinate the shared panel for both tasks. |
| Closeout | Run T009 once local changes and tests are ready, then record the physical outcomes when measured. |

## Parallel Work

After T002, T003 and T006 can be written in parallel in different test files. The date-line implementation follows the US1 regression. Both suites can then run against the same candidate before the shared-panel trials.

## Implementation Strategy

Deliver the date-line renderer as the MVP and verify US1 independently. Then prove US2 on the same renderer through the existing publication and device cycle. The local MVP establishes formatting and raster fit. Physical readability, timing and refresh behavior are measured acceptance for the full feature.

## Implementation Evidence

The tested source and the isolated Kermit candidate use the same date-line change. The 22-test NAS regression suite and four candidate checks passed. The native short and long raster captures are available locally under `output/dailymum-006-short.png` and `output/dailymum-006-long.png`.

T005 has native long-label raster evidence and the principal's confirmation of physical visibility during ordinary use. No special long-label edition was displayed on the installed panel. T007 has a synthetic publisher round trip, ordinary Drive readbacks, digest-matched refreshes with increasing sequences, and an observed rest interval. The isolated host trial additionally verified deadline adoption with unchanged pixels, rejection of an old sequence and frame selection through expiry.

T008 has two natural hour changes on the installed ESP32, completed 228 and 313 seconds after the boundaries, with 11 unchanged polls between them. In the isolated host trial the late poll updated in 663.233 modeled seconds. The mid-hour message change, programme-only transition, expired-data warning and recovery to the current hour also passed there. The late-poll, message and expiry recovery observations on the ESP32 remain open. See [the recorded trial](../../ISA.md#hour-on-the-date-line-criteria).
