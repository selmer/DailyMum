---
description: "Implementation tasks for the three-appointment and optional-photo display"
---

# Tasks: Three Appointments and an Optional Photo

**Input**: [Specification](spec.md), [plan](plan.md), [research](research.md), [data model](data-model.md), [photo and display contract](contracts/photo-display.md), and [validation quickstart](quickstart.md).

**Tests**: The specification requires independent story tests, actual panel acceptance, and the privacy and timing checks listed below. Use synthetic data for all examples and test publication.

## Format and Paths

`[ID] [P?] [Story?] Description`. Paths are relative to the repository root. `[P]` identifies work with independent files and all shared prerequisites complete. A named evidence path is a planned deliverable.

## Phase 1: Setup

**Purpose**: Establish the baseline against which the new layout and photo handling are measured.

- [ ] T001 Run the existing suites in `nas/tests/` and record results, existing output behavior and available panel access in `specs/002-expand-agenda-photo/evidence/baseline.md`, using `specs/002-expand-agenda-photo/quickstart.md`.

## Phase 2: Foundational

**Purpose**: Supply local fixtures and verify the current wire contract. The private Google probe is specific to US2.

- [ ] T002 [P] Add pinned-date synthetic inputs under `tests/fixtures/agenda-photo/` for 0/2/3/4 appointments, a wrapped ordinary title, an ordinary message, portrait and landscape images, and invalid photo bytes. Derive visual expectations from `specs/002-expand-agenda-photo/spec.md#visual-reference` (after T001).

- [ ] T003 [P] Record the existing producer and receiver contract using a synthetic bundle and the receiver checks in `firmware/drive_probe/receiver_selftest.h`. Capture the v1 length, frame digests, palette polarity and deadline ordering in `specs/002-expand-agenda-photo/evidence/wire-baseline.md` (after T001).

## Phase 3: User Story 1 - Read Three Appointments at a Glance (P1, MVP)

**Goal**: A calm, readable four-region layout with three ordinary appointments and room for a family message.

**Independent test**: Render the 0/2/3/4 appointment fixtures with no Google account access. Check three appointments on the installed panel at the usual viewing distance, plus four-appointment priority and overflow and the actual reference comparison (SC-001, SC-004, SC-005).

- [ ] T004 [P] [US1] Add pre-change layout and render checks in `nas/tests/test_preview.py` for the supplied four-region reference, three ordinary rows, a wrapped row, four-item priority/overflow, stable regions and the approved palette (after T002 and T003).

- [ ] T005 [P] [US1] Add pre-change variant and compatibility checks in `nas/tests/display-bundle.test.ts` for explicit programme-only composition, pixel equality outside the message region, generic-safe contents, deadlines and v1 packing. Replace assertions of legacy divider coordinates with assertions about output regions (after T002 and T003).

- [ ] T006 [US1] Implement the four-region layout, common drawing layer and explicit normal/programme-only outputs in `nas/src/dailymum/preview.py` and `nas/src/dailymum/__main__.py`. Preserve the existing normal CLI entry point and reuse the canonical date, appointment and message rules for `Display day.Local date`, `Display day.timezone`, `Programme snapshot.day`, `Programme snapshot.appointments` and `Programme snapshot.optional message` in [data-model.md](data-model.md) (after T004 and T005).

- [ ] T007 [US1] Wire both renderer outputs into `nas/display-bundle.ts` in place of fixed divider detection. Reuse the existing encoder and validation limits for `Display day.start and exclusive end`, `Programme snapshot.Source validation time`, `Display edition.Existing sequence`, `Display edition.validation/issue times`, `Display edition.day bounds and two deadlines` and `Display edition.three frame digests` in [data-model.md](data-model.md) (after T006).

- [ ] T008 [US1] Compare the local 800 × 480 variant with the reference, run the US1 regression checks, and decode the fixture with the existing receiver in `firmware/drive_probe/receiver_selftest.h`. Record the result in `specs/002-expand-agenda-photo/evidence/layout.md`, with the physical readability portion under T017 (after T007).

## Phase 4: User Story 2 - Show or Remove a Family Photo (P2)

**Goal**: A valid Google Agenda day photo takes priority. Removing it restores the eligible Drive default. If both choices are unavailable, the agenda appears without a photo.

**Independent test**: Use synthetic day/default inputs to exercise add, replace and both clear paths. On the existing panel, observe the selected photo and the fallback state after each successful cycle (SC-002 and SC-003).

- [ ] T009 [P] [US2] Add pre-change Calendar projection checks in `nas/tests/calendar-publication.test.ts` for day boundaries, duplicates, ordinary event attachments, cancelled and private occurrences, DST and suppression of the `Foto:` control item from the programme (after T002 and T003).

- [ ] T010 [P] [US2] Add pre-change publisher checks in `nas/tests/publisher.test.ts` for precedence, clearing, ambiguous and unreadable assets, incorrect approval hash or destination, and Calendar failure. Check zero unauthorized uploads and zero source metadata in the resulting bundle or logs (after T002 and T003).

- [ ] T011 [P] [US2] With separate authorization, probe the real Google contract with synthetic inputs and record outcomes in `specs/002-expand-agenda-photo/evidence/photo-intake.md`. Verify the attachment ID, inherited and bounded reader access, denied writes, and anonymous denial for the originals. If unavailable, keep live source wiring gated and continue with local layout and synthetic work (after T002 and T003).

- [ ] T012 [US2] Implement the narrow attachment projection in `nas/calendar-publication.ts` and keep control items out of appointments regardless of attachment validity, following `Display day.Local date`, `Display day.start and exclusive end`, `Programme snapshot.appointments`, `Photo candidate.Kind`, and `Photo candidate.Drive file ID` in [data-model.md](data-model.md) (after T009).

- [ ] T013 [US2] Implement candidate selection and approval checks in `nas/photo-intake.ts` against fixture-backed source inputs. Follow `Photo candidate.Kind`, `Photo candidate.intake membership`, `Photo candidate.content identity`, `Photo approval.File ID`, `Photo approval.SHA-256 of source bytes`, `Photo approval.approved display destination` and `Selected photo.Source kind` in [data-model.md](data-model.md) (after T010).

- [ ] T014 [US2] Integrate the authenticated, bounded Drive source reader in `nas/photo-intake.ts` and the existing publication cycle in `nas/publisher.ts`. Keep the output grant dedicated to publication, let a failed photo read fall through, and preserve the existing no-renewal behavior after a Calendar failure. Follow `Programme snapshot.Source validation time`, `Selected photo.validated asset` and `Selected photo.effective edition day` in [data-model.md](data-model.md) (after T011 passes, T012 and T013).

- [ ] T015 [US2] Render the selected photo in both personal-content variants in `nas/src/dailymum/preview.py`, plumbing the optional local asset through `nas/src/dailymum/__main__.py` and `nas/display-bundle.ts`. Check orientation, aspect ratio, bounded decode and photo-region-only dithering using `nas/tests/test_preview.py` and `nas/tests/display-bundle.test.ts`. Follow `Selected photo.validated asset`, `Selected photo.effective edition day` and `Display edition.three frame digests` in [data-model.md](data-model.md) (after T008 and T013, independent of T014 with a synthetic asset).

- [ ] T016 [US2] Run both NAS suites and the synthetic publisher journey in `nas/tests/publisher.test.ts` against the assembled pipeline. Record day/default/none transitions, scoped source and destination behavior, and remaining live evidence in `specs/002-expand-agenda-photo/evidence/photo-workflow.md` (after T014 and T015).

## Phase 5: Polish and Cross-Cutting Acceptance

- [ ] T017 Verify the US1 layout on the installed ESP32 at its normal viewing distance using only synthetic agenda fixtures, and record actual reference comparison, orientation results and independent reader observations in `specs/002-expand-agenda-photo/evidence/panel-layout.md`. Mark unavailable observations as unverified. This can close independently of Google photo intake (after T008).

- [ ] T018 Verify approved synthetic photo addition, replacement and clearing on the installed runtime, plus message expiry with photo retained, midnight and stale fallback, and unchanged-raster fetches. Keep publisher, device and observer evidence separate in `specs/002-expand-agenda-photo/evidence/panel-photo.md`. Use a separately authorized test route before any live publication (after T016 and T017).

- [ ] T019 Update `nas/README.md` and `specs/002-expand-agenda-photo/quickstart.md` with the verified operator workflow and evidence links. Include the separate publication approval and photo removal behavior (after T017 and T018).

## Dependencies and Execution Order

| Work | Prerequisite | What can proceed independently |
|---|---|---|
| Setup and foundation | T001 → T002/T003 | Fixtures and v1 baseline evidence can run in parallel. |
| US1 | T002/T003 → T004/T005 → T006 → T007 → T008 → T017 | Renderer tests and bundle tests can be prepared in parallel. The layout and its panel acceptance need no new Google authorization. |
| US2 source and selection | T002/T003 → T009/T010/T011, then T009 → T012 and T010 → T013 | Calendar rules, publication fixtures and the authorized service probe are independent. If the probe is unavailable, fixture-backed tasks can still proceed. |
| US2 integration | T011/T012/T013 → T014 and T008/T013 → T015, then T014/T015 → T016 | T014 and T015 touch separate production paths. Use a fixture on T015 while access is pending. |
| Final acceptance | T016/T017 → T018 → T019 | T017 is the standalone MVP panel evidence. |

## Implementation Strategy

1. Deliver the US1 MVP as a locally rendered, three-appointment layout, add the current receiver check, and validate on the installed panel when accessible.
2. Verify US2 first with synthetic sources. Add authenticated photo intake after the authorized contract probe. Exercise the exact day-photo → default → photo-free sequence from the agreed specification.
3. Keep release and production publication separately authorized. Record every unavailable service or physical check as unverified.
