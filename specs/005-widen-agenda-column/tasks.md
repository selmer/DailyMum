# Tasks: Wider Agenda Column

**Input**: [Specification](spec.md), [plan](plan.md), [research](research.md), [data model](data-model.md), [layout contract](contracts/agenda-layout.md), [reference](reference.png) and [validation guide](quickstart.md).

## Format: `[ID] [P?] [Story] Description`

`[P]` identifies work that can proceed alongside another task without editing the same files or depending on the other task's result.

## Path Conventions

Paths are relative to the repository root. Keep the synthetic inputs in the existing agenda-photo fixture directory and the changes in the TypeScript agenda-photo renderer.

## Phase 1: Setup

- [X] T001 Confirm the active 005 feature, checklist and renderer dependencies. With the fonts specified by `nas/Dockerfile`, run the existing suite from `specs/005-widen-agenda-column/quickstart.md` before editing the renderer.

## Phase 2: Foundation

- [X] T002 Capture the matching pre-change upper-region pixels in both photo states from `nas/agenda-layout.ts` with the reference date and synthetic photo. Keep the baseline outside committed sources for the SC-004 comparison and check ISC-35–38 in `ISA.md` before modifying code.

## Phase 3: User Story 1 - Read More of Each Appointment (P1, MVP)

**Independent test**: Render the reference agenda and compare full title lines, original text, fallback and time alignment in the production font. Cover SC-001 through SC-003.

- [X] T003 [US1] Add pinned synthetic title cases in `tests/fixtures/agenda-photo/wider-agenda.json`: the reference titles, the 40-character title, competing long titles, an overwide word, timed and all-day labels and a wrapped row with four eligible appointments.

- [X] T004 [US1] Add tests in `nas/tests/agenda-photo.test.ts` for the expected 1/2/1 line counts, the separate two-line fixture, correct fallback, priority, overflow notice, shared-line allocation and the actual time/title gutter. Replace the old fixed-strip check with the visible label clearance check from SC-001.

- [X] T005 [US1] Implement the fixed agenda geometry in `nas/agenda-layout.ts`, using the heading size for title measurement and SVG output. Apply [Appointment row.Selected occurrence, Appointment row.time or all-day label, Appointment row.original title, Appointment row.fitted display lines, Title line allowance.One default line per selected occurrence, Title line allowance.one shared additional line, and Title line allowance.existing Dutch fallback](data-model.md#data-model-wider-agenda-column). Keep the bold label and established row and overflow baselines.

## Phase 4: User Story 2 - Keep the Whole Screen Familiar (P2)

**Independent test**: Render the reference message with and without a photo and compare upper placement, lower layout and content variants. The panel observation is the separate physical check in SC-005.

- [X] T006 [US2] Add or update checks in `nas/tests/agenda-photo.test.ts` for the new message coordinates, complete example message in at most three lines, unchanged upper area for the same photo state, and photo-state changes confined to the existing slot. Verify message-only frame differences begin below the header and right of the new divider.

- [X] T007 [US2] Update the lower divider, message box, heading, icon and text fit in `nas/agenda-layout.ts` per the [layout contract](contracts/agenda-layout.md). Implement [Agenda-photo layout.Weekday/date/photo, Agenda-photo layout.fixed agenda and message groups, Agenda-photo layout.optional message, and Agenda-photo layout.overflow notice](data-model.md#data-model-wider-agenda-column). Retain [Display edition.normal, programme-only and safe frames, Display edition.three frame hashes, and Display edition.deadlines](data-model.md#data-model-wider-agenda-column) through the existing bundle builder.

## Phase 5: Polish and Acceptance

- [X] T008 [P] Run the existing v1, palette and freshness regressions in `nas/tests/display-bundle.test.ts`, `nas/tests/calendar-publication.test.ts` and `nas/tests/publisher.test.ts` with the revised renderer and reference fixtures. Compare the safe frame and expiry field values for identical inputs.

- [X] T009 [P] Capture and inspect the revised 800 × 480 renderer output alongside `specs/005-widen-agenda-column/reference.png`. Record the renderer verification and capture location under ISC-35–37 in `ISA.md`.

- [ ] T010 Record the SC-005 reading result under ISC-38 in `ISA.md` after a separately authorized installed-panel trial. The local implementation can be handed off with this result explicitly unverified while the trial is unavailable.

## Dependencies & Execution Order

| Work | Prerequisite | Independence |
|---|---|---|
| Setup and baseline | T001 → T002 | Capture before any renderer edit. |
| US1 | T002 → T003 → T004 → T005 | The three title rows can be assessed with the message and photo absent. |
| US2 | T005 → T006 → T007 | The rendered message and photo can be tested after the shared geometry is settled. |
| Local acceptance | T007 → T008 and T009 | Run suite verification and visual comparison in parallel once the renderer is stable. |
| Physical acceptance | T008 and T009 → T010 | The installed-panel observation requires its own authorized trial. |

## Parallel Examples

US1 and US2 edit the same renderer and test file, so keep those changes sequential. After T007, one local check can run the bundle and publisher suites while another compares the native-size reference render with the captured baseline.

## Implementation Strategy

Deliver the three readable title rows and shared wrapping first. Then fit and validate the message panel and keep the upper area stable. Local completion is measured by SC-001–004. Keep SC-005 open until the physical trial has evidence.

## Phase 6: Convergence

- [X] T011 Add a width-boundary regression in `nas/tests/agenda-photo.test.ts` with the NAS DejaVu Sans font. Assert the exact 330 px fit boundary, and render a pinned one-line title measured near that boundary, such as the 328 px fixture `Samen koffie drinken!!!`, to show that a regression to 320 px would be caught. Verify the title fits on one line and leaves the shared extra line available for the next appointment, per FR-001, SC-001 and T004 (partial)
