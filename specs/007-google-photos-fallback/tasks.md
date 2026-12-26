# Tasks: Shared Google Photos fallback

**Input** — [Plan](plan.md), [stories](spec.md), [research](research.md), [records](data-model.md), [album contract](contracts/album.md) and [validation guide](quickstart.md).

**Scope** — Branch `008-google-photos-fallback`. Paths start at the repository root. Each checkbox includes its acceptance condition. [P] marks independent work within a ready group. The [approved single-response scope](evidence/access.md#approved-scope-for-release) supersedes the original pagination requirement. See [acceptance](evidence/acceptance.md). Tests for configuration, state and cancellation are grouped in album-selection.test.ts. Publisher readbacks are in agenda-photo.test.ts. No task authorizes a live deployment or access to family photos.

## Phase 1: Setup

- [X] T001 [P] Run the synthetic baseline from `specs/007-google-photos-fallback/quickstart.md` against the existing NAS tests. Record frame, expiry and watch timing comparisons in `specs/007-google-photos-fallback/evidence/baseline.md` without private content.

- [X] T002 [P] Document authorized synthetic fixture scope and permitted hosts, paths and redirects in `specs/007-google-photos-fallback/evidence/access.md` using [research](research.md). Stop before automated access if permissions or machine-readable rules are unclear. Exclude credentials, album URLs and personal images.

## Phase 2: Foundational prerequisites

- [X] T003 Build the trial-only reader in `nas/album-source.ts` with bounded reads, reviewed HTTPS routes, per-hop validation, no credentials, complete single-response enumeration and stable revision checks. Exercise rejected redirects, loops, unexpected shapes and partial listings in `nas/tests/album-source.test.ts`. Reject any need for private calls or login.

- [X] T004 Implement the [inspection and trial modes](contracts/album.md) in `nas/album-probe.ts` using the single-page portion of T003. Verify owner-only file input, separate digest and synthetic-report outputs, sanitized failures and zero publication capability in `nas/tests/album-probe.test.ts`. [Trial results](evidence/access.md#read-only-sample).

- [X] T005 Run the [access trial](quickstart.md#access-trial) on the separately authorized disposable album. Capture sanitized counts, bounds, timing, repeat-read stability, last-page coverage and immediate withdrawal results in `specs/007-google-photos-fallback/evidence/access.md`. Include independent fresh reads after removal, replacement and link reset. Discard temporary reports. A failure ends this route with Drive unchanged.

- [X] T006 Record the trial verdict, proven limits and explicit owner decision in `specs/007-google-photos-fallback/evidence/access.md`. Complete only on full trial success and approval for integration under the [constitution](../../.specify/memory/constitution.md). This decision does not approve any actual album for publication.

**Stop before T007** if either proof or approval is absent. Leave T006 and all later boxes open. Never substitute manual exports or a broader sharing policy.

- [X] T007 [P] Implement optional albumFile handling in `nas/album-config.ts` and cover absent, malformed, changed and mismatched approval in `nas/tests/album-config.test.ts`. Apply [data-model.md](data-model.md#records) Album approval.shareUrl, Album approval.approval.linkSha256, Album approval.approval.albumKey, Album approval.approval.destination and Album approval.approval.includeFuturePhotos as named in the [sidecar contract](contracts/album.md#configuration-on-the-nas). Re-read per cycle and disable only this input on failure (FR-001).

- [X] T008 [P] Extend DailyDefault and validation in `nas/photo-intake.ts` for [data-model.md](data-model.md#records) Drive default.date, Drive default.fileId, Drive default.sha256, Album default.source, Album default.date, Album default.albumKey, Album default.itemKey, Album default.destination and Album default.sha256. Cover both shapes, invalid dates, unknown tags and corrupt records in `nas/tests/album-state.test.ts`.

- [X] T009 Connect the approved reader to `nas/album-source.ts` using T007 and the proven limits. Implement [data-model.md](data-model.md#records) Candidate.Source, Candidate.stable identity, Candidate.exact byte digest, Candidate.verified crop and Candidate.completion time. Enforce existing image limits and verify current membership, approval and revision after transfer. Prove rejected replacements and redacted errors in `nas/tests/album-source.test.ts` (FR-005, FR-007).

**Checkpoint** — Require T007–T009 to pass before story work. Existing Drive-only configurations must remain usable.

## Phase 3: User Story 1 - A family photo without a calendar entry (P1, MVP)

**Goal** — One approved album default per Amsterdam date without a copy to Drive.

**Independent check** — With distinct album and Drive pictures and no calendar photo, observe the album crop through refresh, addition and restart. Force each eligible candidate to win on a fresh date (SC-002, SC-003).

- [X] T010 [P] [US1] Specify deterministic draws in `nas/tests/album-selection.test.ts` covering duplicate items, mixed media, the last page, a new contribution, both daylight-saving transitions, local midnight and clock reversal. Demonstrate the missing album behavior before T012.

- [X] T011 [P] [US1] Implement cancellable source execution in `nas/photo-worker.ts`. Isolate synchronous decoding, bound subprocess lifetime and suppress late results. Prove cancellation releases resources without state writes in `nas/tests/photo-worker.test.ts`.

- [X] T012 [US1] Coordinate first choice and exact same-day reuse in `nas/photo-intake.ts` after T010 and T011. Sample distinct candidates without replacement, prefer a timely album result over Drive, retain the existing calendar override and never redraw a lost choice. Pass T010 (FR-002, FR-003, FR-004).

- [X] T013 [US1] Wire approved optional intake into `nas/publisher.ts` independently of Drive reader authorization while retaining the calendar and output checks. Persist only the winning choice with the sequence before upload. Verify ten updates, restart, preview, ambiguous upload and zero uploads after failed state writes in `nas/tests/publisher.test.ts`.

- [X] T014 [US1] Include runtime modules in `nas/Dockerfile`. Exclude probe, test reports and private inputs. Compare decoded synthetic editions from the container with T001 and document the independent check in `specs/007-google-photos-fallback/evidence/selection.md`.

**Checkpoint** — Local MVP only. Keep real album intake disabled.

## Phase 4: User Story 2 - Calendar photo takes priority (P2)

**Goal** — A deliberate calendar selection wins without erasing the day's default.

**Independent check** — Add and clear an all-day Foto: attachment before and after the first default draw. Compare the exact photo regions across all eight availability combinations (SC-001, SC-002).

- [X] T015 [P] [US2] Add the eight-source matrix and same-day override sequence to `nas/tests/agenda-photo.test.ts` using distinct crops. Include an unreachable album, rejected day photo, ordinary attachment and clearing before any default was selected.

- [X] T016 [P] [US2] Verify the existing all-day photo projection in `nas/tests/calendar-publication.test.ts` against `nas/calendar-publication.ts`. Cover attachment replacement and clearing on the same event without leaking unrelated attachments into the candidate pool.

- [X] T017 [US2] Finalize priority handling in `nas/photo-intake.ts` after T015 and T016. Allow no speculative default commit during an override. Restore only the still-eligible prior revision or make the first draw if none existed. Prove calendar priority independent of completion order (FR-002).

- [X] T018 [US2] Exercise the full override sequence through `nas/tests/publisher.test.ts` and record decoded frame comparisons and unchanged expiry in `specs/007-google-photos-fallback/evidence/selection.md` for ISC-49.

## Phase 5: User Story 3 - Continue after withdrawal or delay (P3)

**Goal** — Keep the agenda fresh and respect withdrawal on every new edition.

**Independent check** — Change an appointment while delaying both sources independently. Revoke a displayed photo, restart and restore its exact revision. Inspect new frames, diagnostics and timing (SC-004, SC-005).

- [X] T019 [P] [US3] Exercise absent, empty, unreadable and delayed albums, slow decoding, failed Drive authorization and both deadline outcomes in `nas/tests/album-selection.test.ts`. Assert a timely Drive winner sticks and two misses leave the date open.

- [X] T020 [P] [US3] Simulate revoked access, switched destinations, revoked sidecars, mid-read replacements and still-working old media links in `nas/tests/album-source.test.ts`. Require zero excluded candidates, source writes or identifying diagnostics.

- [X] T021 [US3] Complete failure and recovery handling in `nas/photo-intake.ts` and `nas/album-source.ts` against T019 and T020. Apply the single remaining budget including the midnight reserve, cancel losers and recheck pinned items without stale reuse (FR-005, FR-006).

- [X] T022 [US3] Account for elapsed work in album-enabled watch scheduling in `nas/publisher.ts`. Prove ten start intervals with a fake monotonic clock, skipped overruns, no overlap, unchanged retry backoff and unchanged no-album timing in `nas/tests/publisher.test.ts` (FR-006).

- [X] T023 [US3] Check actual mocked publication readbacks in `nas/tests/publisher.test.ts` for changed agenda, message removal, expiry, original revision recovery and absence of source details. Record before-and-after cadence and sanitized privacy evidence in `specs/007-google-photos-fallback/evidence/recovery.md` for ISC-50 (FR-007).

## Phase 6: Polish and cross-cutting concerns

- [X] T024 [P] Document private setup, approval of future contributions, sidecar withdrawal and compatible downgrade in `nas/README.md`. Include the distinction between trial and inspection, preserving sequence and waiting for a later valid Drive record.

- [X] T025 [P] Document calendar priority, contributions, sharing exposure, withdrawal and offline screen limitations in Dutch in `README.md`. Check the public privacy wording against the new source and record any required revision in `specs/007-google-photos-fallback/evidence/privacy.md` before release.

- [X] T026 Run `bun test nas/tests` and the [acceptance guide](quickstart.md#acceptance-after-implementation) with synthetic data. Compare the packaged worker against T001 under target resource limits. Record SC-001 through SC-005 results, including the no-album regression, in `specs/007-google-photos-fallback/evidence/acceptance.md`. Keep actual Drive delivery and physical refresh explicitly unverified until separately authorized and observed.

## Dependencies & Execution Order

```text
(T001 + T002) → T003 → T004 → T005 → T006
T006 → (T007 + T008) → T009
T009 → US1 → US2 → US3 → (T024 + T025) → T026
```

Story checks use fresh synthetic fixtures. Integration proceeds in order because the stories share the chooser and publisher. Within each phase, finish the paired work before the next unmarked task. T009 depends on the configuration interface and the accepted state shapes.

## Parallel examples

| Story | Independent work | Join |
| --- | --- | --- |
| US1 | T010 selection fixtures and T011 worker isolation | T012 |
| US2 | T015 crop matrix and T016 calendar projection | T017 |
| US3 | T019 timing cases and T020 withdrawal cases | T021 |

## Implementation Strategy

Start with T001–T006. Stop on inconclusive access. After approval, complete foundations and US1 as the first demonstrable increment. Add override and recovery evidence before considering release. The [rollout guide](quickstart.md#separately-authorized-rollout) is outside this checklist.

## Phase 7: Convergence

These checks consolidate the remaining work in T003–T026. Use the existing tasks for implementation and close each corresponding check on the same evidence. Severity order is independent of execution order. Resolve T029 first. T006 still blocks all integration, including T027 and T028. Deployment requires separate authorization.

- [X] T027 [US1] CRITICAL — F1. Implement T007 and the configuration part of T013 in `nas/album-config.ts` and `nas/publisher.ts`. Verify per-cycle approval of the link, album, destination and future contributions independently of Drive reader access. Missing, changed or invalid approval must suppress only the album. Preserve existing output authorization per FR-001, US3/AC4 and plan: private input

- [X] T028 [US1] CRITICAL — F2. Complete T008 and T010–T013 in `nas/photo-intake.ts` and `nas/publisher.ts`. Give every eligible album item a chance before Drive, preserve legacy records and commit one winning source and revision with the sequence. Exercise additions, retries, restarts, clock reversal and Amsterdam midnight in `nas/tests/album-selection.test.ts` and `nas/tests/publisher.test.ts` per FR-002, FR-003, FR-004, US1/AC1–AC3 and SC-003

- [X] T029 HIGH — F3. Resolve T003, T005 and T006 in `nas/album-source.ts`, `nas/tests/album-source.test.ts` and `specs/007-google-photos-fallback/evidence/access.md`. Distinguish the injected pagination tests from the real single-page parser without a product count cutoff. Establish a permitted complete listing with last-page evidence, stable revisions, tested limits and immediate rejection after removal, replacement and link reset on separately authorized fixtures. Stop on inconclusive results or private continuation calls. Require the owner's explicit integration decision before proceeding per plan: access trial and T003–T006

- [X] T030 [US3] HIGH — F4. In `nas/album-probe.ts` and `nas/album-source.ts`, resolve T009 and T020 by tying the downloaded bytes to a freshly verified current revision and destination approval. The final membership check alone cannot detect an unchanged ID with replaced bytes. Add a last-read replacement case to `nas/tests/album-probe.test.ts` and reject stale media even when its old URL still works. Keep today's selection reserved on withdrawal per FR-005, US3/AC3 and SC-005

- [X] T031 [US3] HIGH — F5. Complete T011, T019 and T021 in `nas/photo-worker.ts` and `nas/photo-intake.ts`. Isolate blocking decode and Drive authentication, enforce one deadline with the midnight reserve, cancel losers and prohibit late writes. Verify timely Drive fallback, both sources late, temporary loss and recovery without a second choice in `nas/tests/photo-worker.test.ts` and `nas/tests/album-selection.test.ts` per FR-006, US3/AC1–AC3 and SC-004

- [X] T032 [US2] HIGH — F6. Complete T015–T018 in `nas/photo-intake.ts`, `nas/tests/calendar-publication.test.ts`, `nas/tests/agenda-photo.test.ts` and `nas/tests/publisher.test.ts`. Show the eligible calendar override regardless of arrival order. Verify all eight combinations, unrelated attachments, replacement and clearing before and after the first draw. Restore only the still-approved exact choice across ten updates per FR-002, US2/AC1–AC3, SC-001 and SC-002

- [X] T033 [US3] HIGH — F7. Implement T022 in `nas/publisher.ts` and verify ten successful starts under variable work durations in `nas/tests/publisher.test.ts`. Skip missed starts without overlap, preserve retry behavior and keep Drive-only timing unchanged per FR-006 and plan: cadence

- [X] T034 [US1] HIGH — F8. Complete T014 by reconciling `nas/.dockerignore` with the explicit copy list in `nas/Dockerfile`. Verify the approved runtime modules are present, the standalone probe and private files are absent, and the packaged worker matches the fixture baseline in `specs/007-google-photos-fallback/evidence/selection.md` per plan: project structure and T014

- [X] T035 [US3] HIGH — F9. Complete T023 and T026 with decoded mock destination readbacks and private state comparisons in `nas/tests/publisher.test.ts`. Record selection, recovery, timing and privacy evidence under `specs/007-google-photos-fallback/evidence/` including unchanged message expiry, no source writes or leaked metadata, full NAS results and no-album regression. Separate simulated results from device or live delivery evidence per FR-007, SC-001–SC-005 and plan: verification

- [X] T036 MEDIUM — F10. Complete T024–T025 in `nas/README.md` and `README.md` after verification. Cover the private sidecar, future contributions, link exposure, priority, withdrawal, offline retention and safe downgrade. Record the public privacy wording review in `specs/007-google-photos-fallback/evidence/privacy.md` per plan: documentation and T024–T025
