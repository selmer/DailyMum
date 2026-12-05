# Tasks: Daily Agenda Display

**Input**: Design documents in `specs/001-daily-agenda-display/`.
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md).
**Status**: The first live prototype is in use with the approved calendar, the
scheduled Kermit publisher and the installed ESP32. See [first iteration closeout](#first-iteration-closeout).

**Local slice update, 2026-12-01**: The principal explicitly approved example-agenda-to-PNG
without hardware and despite open review items. T001 and the separately recorded local
tasks T044–T046 may advance without G0/G1/G2. This does not pass, remove or bypass those
hardware/live transport gates for integrated implementation; the other tasks stay pending.

**Tests**: Include the contract, functional and physical verification explicitly required
by the specification and constitution. A host test never passes a physical criterion.
**Organization**: Setup, foundation, US1 (P1), US4 (P1), US2 (P2), US3 (P2), final integration.

## First iteration closeout

Closed on 2026-12-03 as the working Amsterdam prototype. The scheduled publisher
and three cold-power recoveries are recorded under [ISC-22](../../ISA.md#status)
and [HW-33/34](../../firmware/ISA.md#status). The principal observed an image on
the installed panel after a restart. The 16 Python and 7 Bun regression tests
passed on code at `0661909`. Existing task checkboxes retain their original scope.

2026-12-03, observations on the installed display: the principal reported that
the live appointment and message test worked, that the screen retrieved the
appointments after being plugged in, and that it showed today's messages without
yesterday's. These observations confirm normal operation and startup with current
content. They do not measure reconnection after an isolated access-point outage
or the physical removal time for expired content while the screen is offline.

2026-12-03, iteration closure decision: the principal said, “Wat mij betreft
kunnen die uitvaltests ook gesloten.” The Wi-Fi-only recovery and timed offline
message expiry checks are closed for iteration 1 by explicit acceptance waiver.
The recorded measurements stand. The waiver resolves the iteration blocker and
leaves the broader formal acceptance criteria and their evidence status intact.

The principal confirmed iteration 1 is complete. Wi-Fi setup for the display
is assigned to a separate specification that the principal will create for a
future iteration.

| Work outside the iteration 1 closeout | Evidence or scope |
|---|---|
| Formal content acceptance | The principal confirmed the ordinary live path. The broader scenario records under T033 and T039 remain incomplete. The exact stored synthetic frame observation under HW-22 is separate from the observed restart image. |
| Remaining specification work | The live route uses Europe/Amsterdam. Configurable timezone and maintenance evidence remain under FR-003 and FR-016. |
| Placement | Formal acceptance, readability in situ and the power and stand checks remain under T042–T043. |

## Format: `[ID] [P?] [Story] Description`

Every task has a checkbox, unique sequential ID and repository-relative output path.
`[P]` indicates distinct files that may run together after the stated prerequisites.
It does not authorize agent dispatch. Story labels retain the numbering in the spec.
Implement fields according to the cited canonical data-model section; dotted citations
use the exact entity heading and field wording, including compound prose field labels.

## Path Conventions

NAS code lives in `nas/`, firmware in `firmware/`, deployment drafts in `deploy/`, and
shared synthetic fixtures in `tests/fixtures/`. Evidence lives under this feature's
`evidence/` directory and excludes credentials, private text, IDs and download links.
Paths below are proposed deliverables, not existing working commands or implementation.

## Phase 1: Setup

**Purpose**: Establish a small reproducible workspace and identify the physical hardware.
No account provisioning, permission change, deployment or purchase is implied by a task.

- [X] T001 Create the NAS package and dependency configuration in `nas/pyproject.toml` and `nas/src/dailymum/__init__.py`, using the project-approved Python/Pillow baseline and no application server.

- [ ] T002 [P] Create the firmware build skeleton in `firmware/platformio.ini` and `firmware/src/main.cpp`, with no embedded credentials and a synthetic-only initial mode.

- [ ] T003 Record G0 identification, safe wiring/mode, official color demo, measured refresh/BUSY and sleep results in `specs/001-daily-agenda-display/evidence/hardware.md`; physical access is required and absent hardware evidence remains unverified (depends on T002).

- [ ] T004 Pin tested panel/SDK/tool dependencies in `firmware/platformio.ini` and NAS dependencies in `nas/pyproject.toml`, and record their exact identities and G0 outcome in `specs/001-daily-agenda-display/evidence/toolchain.md` (depends on T001–T003).

**Checkpoint G0**: A successful physical demo establishes panel compatibility and measured
timing only. It does not prove anonymous download or reader suitability.

## Phase 2: Foundational — Transport and Shared Contract

Bench preview follow-up (2026-12-02), independent of Drive and the integrated bundle:

- [X] T049 Transfer the accepted synthetic NAS preview through USB using `firmware/prepare.ts` and verify the full raster and serial refresh/sleep. Physical appearance is tracked separately in `firmware/ISA.md` (HW-7). See `firmware/evidence/usb-agenda.md`.

- [X] T050 Build and verify a local synthetic v1 producer in `nas/display-bundle.ts` with the normal, programme-only and generic-safe frames. This covers the fixture-encoding portion of T007/T008. The inspector, managed sequence, and firmware cases remain open.

- [X] T051 Run an offline USB bench probe with a synthetic v1 bundle and real ESP32 elapsed time. Record validator rejection cases, refresh spacing and expiry margins in `firmware/evidence/offline-expiry.md`. Physical observation, network file staging and production clock behavior remain separate.

- [X] T052 Exercise v1 staging and active-state preservation on the ESP32 with fixture and existing Drive response probes. See `firmware/evidence/bundle-staging.md`.

- [X] T053 Verify anonymous same-link Drive activation of a valid synthetic v1 bundle on the real ESP32 and restore the original Drive fixture. Resource-key, redirect and display-loop integration remain open under T010–T013.

- [X] T054 Connect the persisted Drive bundle to the panel driver in a standalone bench sketch. Verify safe boot, invalid clock rejection, stored frame integrity, and panel sleep telemetry. See `firmware/evidence/storage-to-panel.md`. Production orchestration and direct visual observation remain separate.

- [X] T055 Verify SNTP-based time acquisition for the stored-bundle panel probe, including fallback on unavailable Wi-Fi and the expected stored frame reaching panel sleep after successful time sync. See `firmware/evidence/network-clock.md`. Automatic polling and persistent provisioning remain open.

- [X] T056 Verify autonomous repeat polling within one powered, RAM-provisioned ESP32 session, including Wi-Fi fallback, retry backoff and unchanged active flash after invalid responses. See `firmware/evidence/automatic-polling.md`. Unified panel expiry and persistent provisioning remain open under T023–T027.

- [X] T057 Run the network poller and panel together in one ESP32 bench image. Confirm the valid stored raster reaches panel sleep and that a deliberately held network task cannot delay a shortened synthetic expiry. See `firmware/evidence/combined-runtime.md`. A positive replacement, direct visual observation and reboot provisioning remain open.

- [X] T058 Build the NAS synthetic publisher and verify the container renders offline, the Drive transport updates one dedicated file with byte-exact readback, and real calendar publication is rejected. See `ISA.md` ISC-14–16 and `nas/README.md`.

- [X] T059 After app-file Drive consent, run the synthetic publisher on the NAS. Two editions were read back under the same Drive ID with increasing sequences. See `ISA.md` live Kermit probe. Synthetic link access and physical ESP32 retrieval are separate.

- [X] T060 Verify anonymous ESP32 retrieval of the Kermit test edition and match its raster to panel-driver sleep. Restore the original Drive permissions. See `firmware/evidence/combined-runtime.md`. Full G1 propagation and physical appearance remain separate.

- [X] T061 Verify that a different synthetic raster published to the same Drive ID reaches the display without new provisioning. Observe consecutive publications from one temporary Kermit watcher. See `firmware/evidence/combined-runtime.md`.

- [X] T062 Verify autonomous polling after a simulated device network pause and a controlled ESP32 restart using a temporary saved profile. Verify cleanup of the profile, token and share. Cold power and access-point recovery trials remain under T027.

- [X] T063 Publish one approved calendar edition to its dedicated Drive output and verify anonymous byte-exact download under unlisted reader permission. See `ISA.md`. Permanent Kermit scheduling and ESP32 binding remain separate.

- [X] T064 Run Kermit's approved calendar worker on the five-minute cadence. Verify same-link downloads of two scheduled editions against the authenticated Drive bytes and match the first edition to panel-driver sleep. See `ISA.md` ISC-22. Persistent ESP32 provisioning for the live link remains separate.

- [X] T065 With explicit consent, persist the installed ESP32's live Wi-Fi profile and approved display link. After controlled restart, verify the expected live raster reaches panel sleep without USB provisioning. See `firmware/ISA.md` HW-34. Genuine power-loss verification remains under T027.

- [X] T066 Verify three physical power-restoration trials using the installed live profile, including the first valid day edition across midnight. See `firmware/ISA.md` HW-33. The Wi-Fi-restoration portion of T027 remains open.

**Purpose**: Prove the chosen path before implementing the complete source/render pipeline.
All story implementation depends on this phase, including G0/G1/G2 evidence.

- [ ] T005 Implement validated private configuration in `nas/src/dailymum/config.py` and a secret-free example in `deploy/config.example.toml`; cite [data-model.md §Configuration](data-model.md#configuration): `Configuration.timezone`, `Configuration.approved calendar ID`, `Configuration.app-owned Drive output ID`, `Configuration.disclosure-approved fields`, `Configuration.layout version`, `Configuration.capacity limits`, `Configuration.poll intervals`, `Configuration.measured panel timing budget` and `Configuration.redirect-host allowlist` (depends on T004).

- [ ] T006 Implement NAS-only Desktop OAuth and scoped API client creation in `nas/src/dailymum/google_auth.py` with the consent/refresh lifecycle in `nas/README.md`; use research R5 and mounted private credentials, and perform real authorization only when separately authorized (depends on T005).

- [ ] T007 [P] Define synthetic valid/invalid bundle fixtures in `tests/fixtures/bundles/` and executable producer/consumer contract expectations in `nas/tests/test_bundle_contract.py` and `firmware/test/test_bundle_contract.cpp`, including size, polarity, digest, timestamp and unsupported-version cases (depends on T004; establish failing expectations before T008/T010).

- [ ] T008 Implement the producer bundle encoder and inspector in `nas/src/dailymum/bundle.py`; cite [data-model.md §Display Edition](data-model.md#display-edition): `Display Edition.sequence`, `Display Edition.issued_at`, `Display Edition.source_validated_at`, `Display Edition.display-day start/end`, `Display Edition.normal_not_after`, `Display Edition.programme_not_after`, `Display Edition.three frame SHA-256 digests` and `Display Edition.layout version privately`; enforce `contracts/display-bundle.md` and an atomic monotonic sequence (depends on T005, T007).

- [ ] T009 Implement a synthetic-only same-ID publisher/probe in `nas/src/dailymum/drive.py` and `nas/src/dailymum/cli.py`; create/change link permissions only with explicit authorization and record no-cookie A/B retrieval evidence in `specs/001-daily-agenda-display/evidence/drive.md` (depends on T006, T008; full G1 also needs T010).

- [ ] T010 Implement bounded HTTPS retrieval and bundle validation in `firmware/src/download.cpp` and `firmware/src/bundle.cpp`, including every redirect's trust check, stale/HTML rejection and deadline-safe timeouts; complete the actual-device part of G1 in `specs/001-daily-agenda-display/evidence/drive.md` (depends on T007, T009).

- [ ] T011 Record G1's same-ID propagation, cache/resource-key/redirect outcomes and explicit pass/failure in `specs/001-daily-agenda-display/evidence/drive.md`; reject a route requiring device login, cookies or disabled TLS, and stop dependent work on failure (depends on T009–T010).

- [ ] T012 Implement validated inactive/active staging and identical-raster streaming in `firmware/src/storage.cpp`, preserving the last valid set during interruption and avoiding heartbeat-only flash writes per `contracts/display-bundle.md` (depends on T010–T011).

- [ ] T013 Complete the G2 resource/transition feasibility spike and record flash partition, minimum heap with TLS, interrupted activation and timed fallback results in `specs/001-daily-agenda-display/evidence/resources.md`; use synthetic NAS-generated frames and measured panel timing, stopping integration if it cannot meet the contract (depends on T003, T008, T012).

**Checkpoint G1/G2**: Correct current bytes arrive anonymously on the actual device and
can be staged/selected within measured resources. No fixed delivery-time SLA is imposed.
Source rendering and real family content wait until these feasibility gates pass.

## Phase 3: User Story 1 — Understand Today at a Glance (P1, Bench MVP)

**Goal**: A real day/date display with the supplied reference's hierarchy and no reader input.
**Independent acceptance**: Known dates and local midnight agree with the physical panel;
calendar/message adapters can be replaced by synthetic empty inputs. Record physical
distance/lighting; actual reader suitability remains part of final placement acceptance.

- [ ] T014 [US1] Define date/DST/day-boundary and candidate-layout fit expectations in `nas/tests/test_day_layout.py`, referencing SC-001 and `contracts/screen-layout.md` before implementing T015–T017.

- [ ] T015 [P] [US1] Implement local day construction in `nas/src/dailymum/day.py`; cite [data-model.md §Display Day](data-model.md#display-day): `Display Day.local_date`, `Display Day.timezone`, `Display Day.start_utc`, `Display Day.end_utc` (depends on T014).

- [ ] T016 [P] [US1] Implement a NAS-owned layout profile in `nas/src/dailymum/layout.py` and licensed fonts in `nas/assets/fonts/`; cite [data-model.md §Layout Profile](data-model.md#layout-profile): `Layout Profile.layout_version`, `Layout Profile.reference_asset`, `Layout Profile.canvas_width/height`, `Layout Profile.appointment_capacity`, `Layout Profile.font identities/sizes`, `Layout Profile.text-region bounds`, `Layout Profile.glyph support` and `Layout Profile.overflow-indicator allocation` (depends on T014).

- [ ] T017 [US1] Implement day/date and generic-safe Pillow rendering in `nas/src/dailymum/render.py` with the version 2 reference, empty reserved regions, internal deadlines and shared bundle output; generate the cold-boot safe asset in `nas/assets/boot-safe.bin` (depends on T008, T015–T016).

- [ ] T018 [US1] Integrate the identified panel adapter in `firmware/src/panel.cpp` with bounded plane streaming, logical-to-controller polarity, sleep and measured BUSY failure handling; display a synthetic date bundle without calendar/message sources (depends on T013, T017).

- [ ] T019 [US1] Record independent bench date/layout acceptance and unverified reader observations in `specs/001-daily-agenda-display/evidence/us1.md`, covering SC-001's applicable physical conditions and FR-001–003 without claiming final suitability (depends on T018).

**Checkpoint**: A useful date-orientation bench demonstration exists. It is not yet a
placement-ready unattended appliance; US4 supplies complete reliability behavior.

## Phase 4: User Story 4 — Trustworthy Through Interruptions (P1)

**Goal**: Autonomous recovery, honest expiry and evidence that distinguishes publication
from retrieval/display. This priority precedes adding the P2 content adapters.
**Independent acceptance**: Synthetic programme/message frames exercise corruption,
offline expiry, midnight, clock errors and recovery without real Google source calendars.

- [ ] T020 [US4] Define synthetic-clock and failure tests in `firmware/test/test_deadlines.cpp` and `nas/tests/test_freshness.py`, including short message lifetimes, two-hour age, midnight, clock jumps and unchanged pixel hashes (depends on T019; before T021–T024).

- [ ] T021 [P] [US4] Implement source-validation snapshots and conservative combined-source age in `nas/src/dailymum/freshness.py`; cite [data-model.md §Source Snapshot](data-model.md#source-snapshot): `Source Snapshot.source ID privately`, `Source Snapshot.last_successful_validation_at`, `Source Snapshot.input_revision`, `Source Snapshot.read_status`; failed reads/uploads/downloads cannot fabricate validation (depends on T020).

- [ ] T022 [P] [US4] Implement the deadline/transition scheduler in `firmware/src/scheduler.cpp` according to [data-model.md §Device State](data-model.md#device-state) and the existing `Display Edition.normal_not_after` / `Display Edition.programme_not_after` definitions in [data-model.md](data-model.md#display-edition), including early completion and safe admission of close transitions (depends on T020).

- [ ] T023 [US4] Implement trusted-time bootstrap, offline-safe boot, independent polling/backoff and clock-error handling in `firmware/src/runtime.cpp`, integrating `scheduler.cpp` without blocking expiry on network work (depends on T022).

- [ ] T024 [US4] Implement the single-publisher periodic worker and atomic state in `nas/src/dailymum/worker.py`, reusing pixels and renewing internal deadlines after successful revalidation, renewing before validity ends, and attempting initial reads automatically without an edit-delivery guarantee (depends on T017, T021).

- [ ] T025 [US4] Implement bounded redacted diagnostics in `nas/src/dailymum/evidence.py` and `firmware/src/evidence.cpp`; cite [data-model.md §Maintenance Evidence](data-model.md#maintenance-evidence): `Maintenance Evidence.timestamp`, `Maintenance Evidence.component`, `Maintenance Evidence.operation`, `Maintenance Evidence.edition sequence`, `Maintenance Evidence.result`, `Maintenance Evidence.reason code`, `Maintenance Evidence.pixel digest prefix`, `Maintenance Evidence.duration`, `Maintenance Evidence.optional observed refresh completion`; preserve unknown retrieval/display status (depends on T023–T024).

- [ ] T026 [US4] Integrate the continuously powered autonomous date display in `firmware/src/main.cpp` and `nas/src/dailymum/cli.py`, making the full runtime executable for recovery trials without deploying to the installation (depends on T025).

- [ ] T027 [US4] Run the synthetic outage/expiry/cache/clock cases and three power plus three Wi-Fi restoration trials on the integrated runtime, recording physical completion, recovery cycles, SC-003/004/007 evidence and the bench-release boundary in `specs/001-daily-agenda-display/evidence/us4.md` (depends on T026; actual board required).

## Phase 5: User Story 2 — Today's Programme (P2)

**Goal**: Today's private-calendar appointments appear through ordinary periodic updates.
**Independent acceptance**: Synthetic or separately authorized display-safe calendar data
covers recurrence, cancellations, empty/error states, finished retention and two-row overflow;
the message source stays disabled. Use SC-002/005, not a latency threshold.

- [ ] T028 [US2] Define occurrence/empty/error/overflow expectations in `nas/tests/test_calendar_selection.py`, including pagination, local-day overlap and final chronological order, before T029–T032 (depends on Phase 2).

- [ ] T029 [P] [US2] Implement appointment normalization in `nas/src/dailymum/appointments.py`; cite [data-model.md §Display Appointment](data-model.md#display-appointment): `Display Appointment.configured calendar ID + occurrence event ID`, `Display Appointment.originalStartTime`, `Display Appointment.short_title`, `Display Appointment.start/end instants or local all-day dates`, `Display Appointment.all_day`, `Display Appointment.cancelled`, `Display Appointment.source_updated` and its derived ordering states (depends on T028, T015).

- [ ] T030 [P] [US2] Implement configured-calendar queries and source-field allowlisting in `nas/src/dailymum/calendar.py`, expanding/paginating occurrences and preserving read failure versus a valid empty result; never fall back to the primary calendar (depends on T028, T006, T021).

- [ ] T031 [US2] Implement retention/selection and deterministic overflow in `nas/src/dailymum/selection.py`, following `Display Appointment` in [data-model.md](data-model.md#display-appointment) and FR-005/006 without shrinking the established typography (depends on T029–T030).

- [ ] T032 [US2] Add programme-only and normal agenda composition to `nas/src/dailymum/render.py` and integrate the calendar adapter in `nas/src/dailymum/worker.py`, reserving the readable overflow indication and automatically fitting long titles without changing essential meaning (depends on T027, T031).

- [ ] T033 [US2] Record calendar-only physical acceptance, empty/error distinction and synthetic private-field exclusion in `specs/001-daily-agenda-display/evidence/us2.md`, including the configured update cycle and G3 calendar outcomes (depends on T032).

## Phase 6: User Story 3 — Simple Family Messages (P2)

**Goal**: A saved calendar message appears with automatic time/text handling, without a separate family workflow.
**Independent acceptance**: With an empty programme, message replacement/removal, invalid
time/text, automatic normalization and expiry without a separate status view are measurable independently of calendar edits.
No extra UI, provider or delivery-time guarantee is introduced.

- [ ] T034 [US3] Define message validation and lifecycle expectations in `nas/tests/test_messages.py`, covering empty text, automatic missing-end repair, DST fallback, long text with names/times/negations, honest fallback and independent expiry before T035–T038 (depends on Phase 2).

- [ ] T035 [P] [US3] Implement the message model/validation in `nas/src/dailymum/messages.py`; cite [data-model.md §Family Message](data-model.md#family-message): `Family Message.source_event_id`, `Family Message.text`, `Family Message.effective_at`, `Family Message.expires_at`, `Family Message.input_revision`, `Family Message.status` and the documented lifecycle and automatic normalization policy (depends on T034, T015–T016).

- [ ] T036 [P] [US3] Implement message classification from the shared calendar snapshot in `nas/src/dailymum/calendar_messages.py` per `contracts/family-input.md`, using one saved occurrence revision for title/times and no separate input or status surface (depends on T034, T030, T021).

- [ ] T037 [US3] Add message-region composition and paired normal/programme-only validity to `nas/src/dailymum/render.py`, keeping fixed positions, automatic faithful text fit and neutral fallback and no expiry appointment row (depends on T035–T036, T032).

- [ ] T038 [US3] Integrate the message adapter and invalid/empty/source-failure semantics in `nas/src/dailymum/worker.py`, ensuring the existing firmware can select the pre-rendered no-message frame offline (depends on T037, T027).

- [ ] T039 [US3] Record message-only and combined acceptance, automatic end-time repair and faithful long-text handling without family intervention and physical removal before expiry during outage in `specs/001-daily-agenda-display/evidence/us3.md`; add the G3 decision after all content scenarios pass (depends on T033, T038).

## Phase 7: Polish and Cross-Cutting Placement Readiness

**Purpose**: Deliver a reproducible installation candidate, never an unauthorized deploy.

- [ ] T040 [P] Prepare a non-root outbound-only Docker image/Compose draft in `nas/Dockerfile` and `deploy/compose.yaml`, with bounded logs, private credential/state mounts and no published ports; include the existing Kermit logging policy as a deployment prerequisite rather than inventing a local replacement (depends on T039).

- [ ] T041 [P] Finalize operator instructions and implemented CLI commands in `nas/README.md` and `specs/001-daily-agenda-display/quickstart.md`, retaining the public-content approval boundary, personal OAuth lifecycle and unknown-device-status limitations (depends on T039).

- [ ] T042 Execute the complete implemented quickstart regression and layout/source-change-without-firmware acceptance, and consolidate SC-001–007 results in `specs/001-daily-agenda-display/evidence/acceptance.md`; capture missing physical/reader observations as unverified, never delegated acceptance claims (depends on T040–T041).

- [ ] T043 Record G4's placement decision, stable power/stand/enclosure evidence and remaining authorization prerequisites in `specs/001-daily-agenda-display/evidence/placement.md`; do not purchase, expose accounts, deploy or place the device on the strength of this task list alone (depends on T042).

## Dependencies and Execution Order

```text
Setup / G0 -> Foundation / G1,G2 -> US1 (bench MVP) -> US4 (autonomy)
                                                     |
                                      +--------------+-------------+
                                      |                            |
                                 US2 agenda                  US3 message logic
                                      +--------------+-------------+
                                                     |
                                          integration / G3 -> G4
```

US2 normalization/query and US3 validation/adapter tasks can be developed with fixtures
after the foundation and required shared models exist. Physical content acceptance uses
the US1/US4 path; final US3 composition waits for US2's shared renderer integration.
Thus independent tests do not imply independence from all shared code. Do not edit the
same renderer/worker concurrently. Priority order is US1, US4, US2, US3.

| Parallel example | Prerequisites | Tasks / separate files |
|------------------|---------------|------------------------|
| US1 | T014 | T015 day model and T016 layout profile |
| US4 | T020 | T021 source snapshots and T022 device scheduler |
| US2 | T028 plus shared dependencies | T029 normalization and T030 query adapter |
| US3 | T034 plus shared dependencies | T035 normalization and T036 calendar-message classification |
| Final | T039 | T040 packaging and T041 operator documentation |

Setup T001/T002 are separate codebases; T007 fixtures can progress after the toolchain
is identified. Gate failures block dependent work, not unrelated documentation.
No task automatically bypasses unavailable hardware, missing account access or approvals.

## Implementation Strategy

The first useful slice is G0/G1: correct panel demo and synthetic same-ID anonymous download.
The smallest user-facing bench MVP then adds US1 only. It is explicitly not a placed,
unattended product. Add US4 before routine unattended bench use, then calendar and message
content. Record evidence at each boundary, without a new speed target or extra infrastructure.

This command creates tasks only. Implementation must observe the reviewer-owned checklist
gate; unresolved or malformed review markers are not evidence of approval and must not be
silently checked or repaired as a substitute for review. Actual reader/physical validation
needs its real modality; absence is a remaining prerequisite, not a pass.

## Traceability Summary

| Requirement group | Implementing tasks | Outcome evidence |
|-------------------|--------------------|------------------|
| FR-001–003 | T015–T018 | T019, T042 / SC-001 |
| FR-004–007 | T029–T032 | T033 / SC-002,005 |
| FR-008 | T035–T038, T022 | T039 / SC-002,003 |
| FR-009,011 | T023–T024, T032, T038 | T026, T033, T039 / SC-002,004 |
| FR-010,013 | T008, T021–T024 | T026 / SC-003,004 |
| FR-012 | T008, T010–T013 | T011, T013, T026 / SC-003 |
| FR-014–015 | T005–T006, T030, T036, T040 | T033, T039, T042 / SC-005,006 |
| FR-016–017 | T025, T042–T043 | T026, T042–T043 / SC-001,007 |

Every constrained entity/field group is cited by its implementing task: Configuration T005;
Layout Profile T016; Display Day T015; Display Appointment T029; Family Message T035;
Source Snapshot T021; Display Edition T008/T022; Device State T022/T023;
Maintenance Evidence T025. The canonical rules remain in data-model.md and contracts.

## Notes

## Approved Hardware-Independent Local Slice

These are narrow fixture-based tasks, not completion of the full live-source or device stories.
They are deliberately independent of the unavailable board, OAuth and anonymous Drive probes.

- [X] T044 [US1] Implement the fixture-to-PNG CLI in `nas/src/dailymum/__main__.py` and `nas/src/dailymum/preview.py`, using the existing reference layout and local normalization without accounts or device access (depends on T001).

- [X] T045 [US1] Cover local-day selection, cancellation, finished retention, missing-end repair, full-word wrapping/neutral fallback and real CLI image output in `nas/tests/test_preview.py`, with synthetic inputs in `tests/fixtures/example-calendar.json` and `tests/fixtures/long-calendar.json` (depends on T044).

- [X] T046 [US1] Record actual CLI captures and independent local image acceptance in `specs/001-daily-agenda-display/evidence/local-preview.md`, keeping live Google/hardware/reader evidence explicitly unverified (depends on T045).

## Original Task Generation Totals

- [X] T048 [US1] Add restrained red accents and exact three-color preview output in `nas/src/dailymum/preview.py`, cover palette and allowed red regions in `nas/tests/test_preview.py`, regenerate both PNGs and record independent acceptance in `specs/001-daily-agenda-display/evidence/local-preview.md` (depends on T047; principal-requested color accents).

- [X] T047 [US1] Put the introductory phrase and weekday on one centered baseline in `nas/src/dailymum/preview.py`, cover every weekday in `nas/tests/test_preview.py`, and record independent PNG acceptance in `specs/001-daily-agenda-display/evidence/local-preview.md` (depends on T046; principal-requested layout correction).

All 43 tasks are initially unchecked. Story task counts: US1 6, US4 8, US2 6, US3 6;
setup 4, foundation 9, final 4. No source files, accounts or services were created by generation.
The task paths and CLI commands become real only during separately requested implementation.

## Phase 8: Convergence

- [ ] T067 Align the legacy Python renderer in `nas/src/dailymum/preview.py` with the corrected TypeScript renderer. The TypeScript bundle test already verifies that a synthetic Amsterdam `02:30` in the missing hour resolves to `03:00`, that the next edition omits the expired message, that explicit offsets keep their meaning, and that an offsetless repeated autumn time resolves to its earlier occurrence. Apply and verify the same policy for the Python renderer, per the family input contract and FR-008/SC-002 (contradicts)

- [ ] T068 Make the display timezone configurable in the current private NAS publisher configuration, with Europe/Amsterdam as the default. Carry the chosen IANA timezone through the Calendar query, normalization, rendering and v1 deadlines in `nas/publisher.ts`, `nas/calendar-publication.ts`, `nas/display-bundle.ts` and the supported render paths. Test a second timezone with a host timezone that differs, local midnight and DST, while keeping existing configurations and the firmware bundle format usable, per FR-003, T005 and T015 (missing)

- [ ] T069 Record private, redacted maintenance evidence from the current publisher for the last successful source validation, last verified publication and corresponding versions. Distinguish source, publication and readback failures, preserve the last successful markers through failure, and report unobserved retrieval and display as unknown. Exercise a ten-attempt mixed-outcome fixture in `nas/tests/publisher.test.ts`; keep tokens, personal text and source identifiers out of diagnostics, per FR-014, FR-016, SC-007 and T025 (partial)

- [ ] T070 Complete the missing formal content acceptance cases using synthetic inputs on the configured source-to-display path. Cover appointment add/edit/cancel, message replacement/removal, empty-day versus failed read, missing ends, faithful text and separate publication/observed-refresh evidence. Consolidate the matrix in the US2/US3 or consolidated acceptance evidence and carry forward the adopted three-row layout, per SC-002, SC-005 and T033/T039/T042 (partial)

- [ ] T071 Reconcile the G0–G4 evidence using the current firmware build and recorded device trials. Record exact panel/board identification, measured BUSY/sleep, firmware and flash identity, minimum free heap during staged TLS reception where measured, rejected updates and deadline evidence. Keep unmeasured reconnect, chair-side, continuous-power and stand/enclosure acceptance explicitly open, preserving the iteration-1 waiver. Any missing live measurement requires a separately authorized trial, per FR-011, FR-012, FR-017, SC-001/003/004, G0/G2/G4 and T003/T011/T013/T019/T027/T043 (partial)

- [ ] T072 Expose and document a bounded configurable production device poll cadence in the existing ESP32 profile/runtime, retaining the current default for older profiles and preserving independent expiry scheduling and automatic retry. Verify both the NAS interval and changed device cadence on synthetic fixtures before any separately authorized device trial, per FR-009, the plan's update cadence and T005/T023 (partial)

- [ ] T073 Record and pin the tested production NAS image inputs and actual Arduino-ESP32 toolchain, board selection and libraries used by the current sketch build. Verify the supported Docker and Arduino build paths reproduce a compatible NAS/firmware pair, per the plan's technical context and T004 (partial)

- [ ] T074 Replace the hypothetical Docker subcommands and obsolete two-row guidance in `specs/001-daily-agenda-display/quickstart.md` with runnable steps for the current publisher, renderer and safe bundle inspection. Cross-check `nas/README.md` and clarify the family FAQ's **Privé** setting against the tested rule that private occurrences stay off the display, per FR-004, FR-009, FR-014 and T041 (partial)
