# Tasks: Daily Default Photos

## Phase 1: Setup

- [X] T001 Confirm feature prerequisites, completed requirements checklist and existing ignore rules in `.specify/` and `.gitignore`.

## Phase 2: Foundation

- [X] T002 Record executable photo selection probes and the live folder evidence boundary in `ISA.md`.

## Phase 3: User Story 1 - Enjoy One Default Photo for the Day (P1)

**Independent test**: Draw from three approved defaults, keep the same image through repeated editions and restart, then allow a new draw at local midnight.

- [X] T003 Cover controlled selection, exact private approval, midnight, restart and retries in `nas/tests/agenda-photo.test.ts`.

- [X] T004 Implement approved unique candidate selection in `nas/photo-intake.ts`, preserving [Photo approval.id, Photo approval.hash and Photo approval.destination](data-model.md).

- [X] T005 Persist [Daily default.date, Daily default.fileId and Daily default.sha256](data-model.md) under the existing lock before publication in `nas/publisher.ts`.

## Phase 4: User Story 2 - Choose Today's Photo Explicitly (P2)

**Independent test**: Add an eligible day photo to a date with a pinned default, then clear the day photo and compare the fallback region.

- [X] T006 Verify and preserve [Day photo attachment ID and its existing eligibility limits](data-model.md) and restoration of the same day's default in `nas/photo-intake.ts` and `nas/tests/agenda-photo.test.ts`.

## Phase 5: User Story 3 - Maintain the Default Photo Collection (P3)

**Independent test**: In a synthetic rename, keep the same folder ID and show that the original approved photo and a newly approved addition can both be selected.

- [X] T007 Verify unchanged [Default collection.PhotoConfig.defaultFolder](data-model.md), old and new eligible images, invalidation and recovery in `nas/tests/agenda-photo.test.ts`.

- [X] T008 Update the family workflow and authorized in-place rename procedure in `README.md` and `nas/README.md`.

## Phase 6: Validation

- [X] T009 Run the quickstart probes and regression suite and record the implemented acceptance evidence in `ISA.md`.

## Dependencies and Execution Order

Setup and foundation precede the P1 publisher work. P2 and P3 share P1's candidate validation and persistence. Their fixture cases are independently verifiable. The documentation portion of P3 can run alongside the test updates because it uses separate files. The MVP is the P1 publication cycle. Run all three stories before marking T009 complete. The [production cutover](quickstart.md#authorized-rollout-evidence) is a separate authorized operation.

## Phase 7: Convergence

- [X] T010 Bound the time spent on photo intake in a publication cycle in `nas/photo-intake.ts` and `nas/publisher.ts` so accumulated source timeouts cannot consume the publication interval or prevent a fresh photo-free agenda. Prove the bound with a controlled slow-source worker fixture in `nas/tests/agenda-photo.test.ts` and show that a date with no reservation can retry the draw on a later cycle, per FR-004 and the plan's performance and freshness constraints (partial)

- [X] T011 Exercise a real process restart against the same private state directory after the first default and after an ambiguous upload. In `nas/tests/agenda-photo.test.ts` or `nas/tests/publisher.test.ts`, verify the restarted worker sends the same photo with a higher sequence while other approved candidates are available, per SC-001, US1/AC2 and T003 (partial)

- [X] T012 Add a worker fixture in `nas/tests/agenda-photo.test.ts` that starts with no eligible defaults and no day photo, proves the first publication contains a fresh photo-free agenda without a selection, and then proves the next successful update selects a newly approved default that same date. Assert the complete photo region and the retained agenda, per SC-004, the empty-collection edge case and T009 (partial)
