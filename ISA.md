---
phase: climbing
progress: 46/50
principal_stated_goal: "Okay voor voorbeeldagenda naar PNG, wil je al een google calendar gedeelde kalender?"
iteration: 4
resumed_at: 2026-12-02T19:29:50.047Z
resumed_from_phase: complete
---
# DailyMum: Local Agenda-to-PNG Slice

## Ideal State

### L3
An ordinary saved agenda becomes a calm readable image without family repair work.

### L2
The first useful local slice turns synthetic Google-Calendar-shaped occurrences into
the reference-based 800 x 480 PNG, independently of undelivered hardware and account setup.

- One source supplies appointments and messages.
- Missing ends are resolved automatically.
- Long text is wrapped or honestly represented without invented meaning.
- Real CLI evidence is distinct from unperformed hardware/Google verification.

Direction confirmed by the principal's approval of the local example-agenda-to-PNG slice,
2026-12-01. Reference: design/agenda-concept-v2.svg and the supplied original SVG.

### L1

The principal runs one local command against synthetic saved agenda occurrences and sees
a calm, crisp Dutch day screen matching the supplied reference: centered date hierarchy,
fixed time/title columns and a separate message area. The software supplies missing end
times and wraps full text before using an honest non-invented notice when space is exhausted.
It makes no account request and imposes no extra family workflow. Automated tests cover
local-day selection and measured text fit; an actual PNG is generated and inspected.
Neither its appearance on a computer nor its test results count as panel, transport or
reader acceptance. Those remain explicit later milestones of the existing specification.

## Vision

You can see a working, repeatable daily display before the panel arrives, with no new
family administration and no claim that a preview proves physical readability.

## Criteria

- [x] ISC-1: A documented local CLI reads synthetic Calendar-shaped JSON and writes a
  valid 800 x 480 black/white/red PNG. Falsifier: run the CLI and inspect output dimensions/palette.
- [x] ISC-2: Local-day selection, cancellation, finished-item retention, message selection
  and missing-end fallback match fixed fixtures. Falsifier: normalization unit tests.
- [x] ISC-3: Text fits measured regions without changing names/times/negations; when full
  text cannot fit, an honest notice replaces it. Falsifier: wrap/overflow/negation tests.
- [x] ISC-4: Actual output follows the candidate's header, columns and message hierarchy.
  Falsifier: view generated PNG beside the SVG; independent visual acceptance is recorded
  separately if available, never inferred from tests.
- [x] ISC-5: "Vandaag is het" and every Dutch weekday in lowercase share one centered baseline,
  using identical regular size/weight and normal word spacing, with no clipping. Falsifier: all-seven-weekday header
  geometry test plus actual PNG inspection; the previous separate introductory line fails.

- [x] ISC-6: Restrained red accents mark only the first separator and "Vandaag" heading;
  output uses exactly white, black and red, and content stays understandable without
  color. Falsifier: palette, red-region and red-area tests plus actual PNG inspection.

- [x] ISC-7: Both preview layouts use only 42 px for the day sentence and 36 px for
  other text, with expiry in metadata only. Falsifier: unchanged pixels when only
  validity changes, plus inspection of both rendered layouts.

- [x] ISC-8: The local preview adapter targets exactly one configured Google Calendar using
  read-only access. It requests the display day with recurrence expansion, consumes
  all pages, and distinguishes a failed read from an empty agenda. Falsifier: adapter
  tests for scope, day bounds, pagination, field filtering and failure.

- [x] ISC-9: The supplied shared calendar produces a local preview using a read-only
  NAS authorization. Falsifier: run the real CLI against the configured calendar and
  verify the local output without publishing the calendar or image.
- [x] ISC-10: Desktop consent produces an owner-only token consumable by the NAS reader. Falsifier: synthetic OAuth round trip with token-format readback.
- [x] ISC-11: The synthetic producer emits the fixed v1 bundle layout. Falsifier: independent header, hash, and golden bit-order assertions.
- [x] ISC-12: Each synthetic fallback frame contains only its permitted visual content. Falsifier: decoded frame comparison with the expected agenda variants.
- [x] ISC-13: Encoded expiry matches the source freshness, display day, and message limits. Falsifier: decode deadlines across DST and check that the active renderer clears offsetless spring-gap messages at the first valid instant.
- [x] ISC-14: The worker produces a fresh v1 edition from a single snapshot. Falsifier: decode the freshness header from the container-produced bundle.
- [x] ISC-15: The worker updates exactly one tagged synthetic Drive file. Falsifier: transport contract test with fixed same-ID readback.
- [x] ISC-16: The worker never sends a real calendar bundle to the synthetic publication target. Falsifier: forbidden-source test with zero outgoing requests.
- [x] ISC-17: The synthetic worker can publish a visually distinct replacement. Falsifier: compare the normal raster digest for variants A and B.
- [x] ISC-18: The worker publishes again without an operator command. Falsifier: observe increasing verified sequences from one continuously running worker.
- [x] ISC-19: The worker requires approval for the exact calendar before any real publication request. Falsifier: a missing or mismatched approval causes zero network requests.
- [x] ISC-20: The publication snapshot contains only the approved display data. Falsifier: exercise the exact renderer projection with raw Calendar fixtures.
- [x] ISC-21: A real edition can update only its dedicated Drive destination. Falsifier: a mismatched destination marker causes zero uploads.
- [x] ISC-22: Kermit renews the approved calendar edition on the live link without manual writes. Falsifier: two consecutive scheduled Drive editions fail exact anonymous readback.

## Anti-criteria

- The fixture CLI remains offline. The Calendar grant is read-only. Drive writes require
  the separate app-file grant. A real Calendar publish also requires an explicit source
  disclosure and a dedicated destination bound to that source.
- No silent semantic shortening, external text service or family correction workflow.
- Existing hardware feasibility gates stay unverified; preview cannot close them.

## Iteration 2 Criteria

Direction confirmed 2026-12-04 against the [specification and selected reference](specs/002-expand-agenda-photo/spec.md#visual-reference). The build uses the reviewed specification and the principal's approval to resume.

- [x] ISC-23: The iteration 2 render fits the selected three appointments beside an optional message. Probe: check the exact rendered overflow priorities and compare the programme and message pixels with and without the photo.
- [x] ISC-24: The current eligible day photo overrides the eligible default. Probe: replace and clear the attachment of the same event in the synthetic publisher and compare photo-region bytes.
- [x] ISC-25: Published photo pixels require approval bound to the exact destination and either the exact source bytes or the source's verified membership in an explicitly approved intake folder. Probe: mismatch, changed membership and failed-read fixtures.
- [x] ISC-26: The new variant uses the existing v1 display envelope. Probe: header, planes, hashes and expired-message region regression checks.
- [ ] ISC-27: The intended reader can read the new layout at the usual seat. Probe: physical panel acceptance under SC-001.
- [x] ISC-28: The saved display profile receives the new agenda layout through the ordinary Kermit route, with no photo intake configured. Probe: restore the stock app, verify a matching old-route refresh, then match the new publisher's Drive frame to a completed panel refresh and verify consecutive scheduled publications.
- [x] ISC-29: The ordinary publisher has dedicated private day and default intake folders with read-only access for the designated account. Probe: verify exact folder ACLs, the reader grant from Kermit, an empty approval list, and successive verified publications on the existing output.
- [x] ISC-30: The root GitHub README links to the public DailyMum example and lets a family member add an appointment, a timed message, a day photo and a default photo, and explains how to clear each photo. Probe: trace each instruction against the current renderer, Calendar projection and photo policy, and verify the rendered introduction links to https://dailymum.vanalten.net/ with working public and repository links and no private identifiers.

Iteration 2 anti-criteria: no public source-photo permissions, no source metadata in the output, no unverified physical acceptance, and no new firmware format.

## Daily Default Photo Criteria

Lane: inline. Implementation reference: [the requested feature and its acceptance scenarios](specs/004-daily-default-photos/spec.md).

Principal's request: “In plaats van 1 dagfoto zou ik van de standaardfoto map een standaardfotos map willen maken. Als er geen dagfoto is geuploaded dan random één foto pakken uit die map. Per dag 1 foto gebruiken.”

The reader gets one familiar photo for the day without family having to upload a daily photo. The family can keep a collection in `DailyMum Standaardfoto's`, and an approved day photo still takes priority. The requested behaviour is specified in [feature 004](specs/004-daily-default-photos/spec.md).

- [ ] ISC-31: The family can maintain multiple approved defaults in the renamed folder, with working instructions and the existing photo still eligible. Falsifier: follow the instructions against a renamed intake with an eligible legacy photo and verify it and the approved addition remain candidates.

- [x] ISC-32: With no eligible day photo, one random eligible default is chosen per display day and remains the only default for that day. Falsifier: exercise candidate selection, repeated publications, a cold publisher process after an ambiguous upload, folder additions and local midnight with synthetic photos.

- [x] ISC-33: An eligible day photo takes priority and removing it restores the same day's previously selected default, if still eligible. Falsifier: publish default, add a day photo, remove it and compare default identity.

- [x] ISC-34: An unavailable photo never prevents a fresh agenda from being published. Falsifier: verify the complete photo box and agenda through an empty collection, later first approval, invalidation and a collection of repeatedly timing-out candidates.

Anti-criteria: no redraw on refresh, no second default after invalidation on the same display day, and no change to source privacy or the approved output destination.

## Wider Agenda Column Criteria

The reader can scan three appointments at a glance and see more of their original titles. The [feature specification and reference](specs/005-widen-agenda-column/spec.md) capture the direction for this slice.

- [x] ISC-35: The three-appointment preview gives titles at least 330 px and uses the same 32 px type size as the programme heading. Falsifier: measure title bounds and captured text geometry in the actual 800 × 480 renderer.

- [x] ISC-36: The ordinary fixture retains all three appointments when one title needs a second line. Falsifier: compare captured title text, time alignment and pixels against the fixtures in SC-002 and SC-003.

- [x] ISC-37: The wider column preserves the date, photo and message hierarchy. Falsifier: compare both photo states and check message boundaries, palette, overflow notice and upper-area parity against the reference.

- [ ] ISC-38: The revised agenda is readable from the usual seat. Falsifier: the specified physical observation probe falls below its threshold.

- [x] ISC-39: The existing Kermit publication route serves the wider agenda layout at its established cadence. Falsifier: compare the running renderer, service settings and output binding before and after the replacement, then verify successive ordinary Drive editions and the new divider in the decoded live raster.

- [x] ISC-40: A folder-level approval makes a newly added eligible photo selectable without a per-file approval. Falsifier: use synthetic Drive files to verify daily and standard intake, destination and parent isolation, pagination, the pinned daily default and invalidation during a download.

- [x] ISC-41: The publisher converts eligible large phone JPEGs to the existing screen crop within the photo budget. Falsifier: a synthetic JPEG larger than 8 MiB and 16 megapixels fails to produce the 274 × 184 crop, or a source over the new download limit reaches the media request.

Anti-criteria: no fixed character filter, title clipping, rewording, type smaller than the agreed size, or acknowledgement required from the reader.

## Hour on the Date Line Criteria

The reader can tell the current local hour at a glance while the panel stays quiet. See [feature 006](specs/006-show-current-hour/spec.md).

- [x] ISC-42: The complete Dutch date and zero-padded local hour fit on one readable line in both regular layouts, separated by a comma and one space. Falsifier: the separator is missing, the longest label overlaps or clips in either photo state, or an installed-panel observation fails to read it at the usual distance.

- [ ] ISC-43: Hour changes appear within 12 minutes in normal operation without creating minute-driven panel refreshes. Falsifier: a two-hour hardware trace exceeds the latency or refresh-count targets, violates the panel rest interval, or changes the existing stale-data behavior.

Feature 006 planning uses a fixed 34 px date line. The representative Kermit-font measurement fits the 461 px budget. The 12-minute end-to-end target remains unverified because the publish and retrieval loops each sleep after their work completes, and a late poll can miss the first new-hour edition. See [the plan](specs/006-show-current-hour/plan.md).

Feature 006 implementation reproduces the missing hour and unchanged hour-boundary raster against the old renderer before applying the date-line change. The normal and programme-only frames inherit the same Amsterdam hour from the existing snapshot instant.

Feature 006 digital acceptance passed on 2026-12-05. The exact Kermit DejaVu Sans font fit 8,760 date and hour strings, with a maximum measured width of 459 px. Isolated Kermit rasters with and without a photo changed only the date row, ending at x=491 with 16 clear columns before the photo. The v1 timestamps and safe frames matched the baseline. The 22 NAS tests, four candidate tests and independent OpenAI review passed. The candidate captures were independently inspected. The installed-panel observation and live-hour cadence remain unverified, so ISC-42 and ISC-43 stay open.

Feature 006 rollout probe: deploy the one reviewed renderer file and compare the ordinary Drive edition's date row in both visible frames with the hour of its captured instant. Check the existing destination, configuration, frame digests and consecutive publications. Installed-panel timing requires matched device telemetry.

Feature 006 cutover: Kermit activated the reviewed renderer, with the previous image and source retained for rollback. The service settings and private configuration matched the baseline. The first regular Drive edition verified the Dutch date and hour in both visible frames, with all three frame hashes valid and the safe frame unchanged.

Feature 006 installed-panel trace: for the first live edition captured at 15:15:09 CET, the ESP32 selected the normal frame with the exact digest from the independent Drive readback. The refresh completed at 15:17:44 CET. This proves an update through the ordinary route. Natural hour boundaries and reading distance require separate observations.

Feature 006 steady-hour readback: the 15:15:15 and 15:20:22 CET publications advanced their sequences while keeping all three frame digests identical. Both regular frames read `5 december 2026 15 uur`. At 15:27:21 CET the ESP32 reported unchanged Drive rasters and made no panel refresh at that poll.

Feature 006 first natural boundary: Kermit published at 16:01:14 CET. The independent Drive readback verified `5 december 2026 16 uur` at 16:01:26 CET. The ESP32 selected the same normal frame and completed refresh at 16:03:48 CET, 228 seconds after the boundary. Seven unchanged polls immediately before that refresh caused no redraw.

Feature 006 second natural boundary: Kermit published at 17:02:29 CET. The independent Drive readback verified `5 december 2026 17 uur` at 17:02:58 CET. The ESP32 selected the same normal frame and completed refresh at 17:05:13 CET, 313 seconds after the boundary. Both regular frames matched their previous edition outside the date line, and the safe frame stayed identical. The panel skipped 11 unchanged polls between the two hour-driven refreshes and rested for 3,647.352 seconds from the first completion to the second start. The next unchanged poll also caused no refresh. Both observed transitions met the 12-minute target. Neither exercised a poll that narrowly missed the first new-hour edition. The passive run did not exercise a live message change or expiry recovery.

Feature 006 punctuation follow-up: the date line uses a comma and one space before the hour. The fixed date-line size is 33 px: the longest of 8,760 representative labels measures 456 px within the 461 px fitting budget, compared with 470 px at 34 px. The NAS suite passed all 22 tests.

Feature 006 punctuation rollout: OpenAI approved the one-line renderer diff against the previous live source. Native Kermit candidate rasters ended at x=488 with or without a photo and matched the previous image outside the date row. Kermit published `6 december 2026, 00 uur` in both regular frames, with the safe frame unchanged. The installed ESP32 reported the same normal frame digest and completed the refresh at 00:25:30 CET on 2026-12-06.

Feature 006 reading acceptance: on 2026-12-06 the principal confirmed “De zichtbaarheid is goed” for the installed display. The long-label stress case is covered by the native raster measurement. No special long-label edition was displayed for the physical confirmation.

Feature 006 isolated receiver trial: no spare ESP32 was attached. A host test exercised the production receiver and the runtime `tick()` with six synthetic v1 bundles, a simulated clock, RAM storage and a panel driver stand-in. Each ordinary loop waited 300 seconds after a modeled seven seconds of work. The poll one second before the first new-hour publication kept the old hour. The subsequent poll completed the `15 uur` refresh at +663.233 seconds with the observed 37.233-second panel duration as an input. An unchanged edition advanced the displayed sequence and deadline without a redraw, and an older sequence was rejected. A new message kept `15 uur`, then the programme-only frame replaced it before expiry. The generic warning completed before the programme deadline, an expired edition was rejected, and a fresh edition recovered to `17 uur` after the 180-second rest. Seven existing publisher, bundle and firmware-startup tests also passed. The late-poll and expiry timing estimates are host results; the corresponding ESP32 hardware trace remains open under ISC-43.

## DailyMum public information site

Approved 2026-12-24. The Dutch homepage shows how a family can use the screen,
with “Vandaag in één oogopslag”, a light background, a red accent and a fictional
example based on [the agenda concept](design/agenda-concept-v2.svg).

- [x] ISC-44: Visitors can open the homepage, privacy notice and terms directly and reach each from every page. Probe all nine navigation paths and an unknown path.
- [x] ISC-45: Only fictional content and public product information ship. Check the asset list and compare the access, sharing, retention and deletion copy with the publisher and firmware.
- [x] ISC-46: The approved design and all links are legible at phone and desktop widths. Inspect the six rendered views independently for clipping, overflow and navigation.
- [x] ISC-47: Each approved HTTPS URL on dailymum.vanalten.net serves the reviewed content without authentication. Compare live responses and browser views to the approved preview.
- [x] ISC-48: Shared links preview the public example only. Probe the three public routes with SocialCard and compare the served image with the approved example capture.

## Shared Google Photos album

Lane: inline

Requested on 2026-12-26 for [the album specification](specs/007-google-photos-fallback/spec.md) and [implementation plan](specs/007-google-photos-fallback/plan.md). “Als er geen foto is gedefinieerd in de agenda zou ik graag een foto uit een gedeeld google photos album laten zien.”

Planning acceptance for ISC-49 and ISC-50 requires a private configuration contract, a daily choice model, a decision on supported access and observable tests for timing and revocation. A plan that assumes a shared link proves current membership fails this check.

The [implementation tasks](specs/007-google-photos-fallback/tasks.md) must trace both criteria to independent story checks and prevent integration before the synthetic trial and owner decision. Missing coverage of any FR-001 through FR-007 or SC-001 through SC-005 fails task preparation.

Trial scope for ISC-50: read-only access to the authorized synthetic album only. Reject a listing that needs a private continuation call or lacks verifiable revision and completeness evidence. Probe malformed responses, partial results and redirects without publication credentials. Missing live evidence leaves both criteria open.

The supplied short link authorizes a bounded read-only trial. Check repeated fresh snapshots, identity and byte equality, and crop eligibility. Treat an unrecognized page or nonempty private cursor as unavailable. Repeat reads alone cannot prove withdrawal or authorize publication.

T029 falsifier for ISC-50: replay removal, link reset, changed bytes under an unchanged ID at the last read and incomplete pagination through the actual probe. No rejected run may emit a fresh success report. Synthetic results cannot close the live trial.

Single-photo trial for ISC-49 and ISC-50: on an accepted list, draw once and download only that item on the first and final reads within the existing deadline. Verify exactly two requests for the chosen identity after reordering, fresh media URLs, and no other media. Report album size separately from sample size.

ISC-49 size regression: a complete 17- or 256-item page must allow the last item to win with only two media reads. Keep the listing byte budget, deadline, count checks and rejection of incomplete data. ISC-50 withdrawal testing may modify only a separate disposable synthetic album.

The family can add a photo once to a designated album and see it on a day without a calendar photo. The specification must make the choice predictable across calendar changes, restarts, outages and withdrawal of approval. Check the scenarios against feature 004 and the publication boundary before planning.

- [x] ISC-49: A valid calendar photo wins. For the first default choice of a local day, an eligible shared album photo wins over Drive. Probe the source combinations, an override and removal, restart, source recovery and midnight against the one-default rule in ISC-32.

- [x] ISC-50: Album access alone never authorizes publication. Only a current member of the explicitly approved album may appear on its approved display link. Probe a different destination, removal, replacement, revoked access and failed reads for unauthorized content, leaked source details or interrupted agenda updates.

Anti-criteria: no change to sharing permissions, no second default on the same display day, and no approval implied by either existing Drive folder. These proposed criteria confer no access or release approval.

## Test Strategy

| isc | type | check | threshold | tool | anchors_to |
|-----|------|-------|-----------|------|------------|
| ISC-1 | bash | CLI creates an 800 x 480 PNG | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-2 | bash | Fixture normalization is correct | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-3 | bash | Full words fit or an honest notice is used | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-4 | manual | Reference-based image acceptance | independent pass | View /tmp/dailymum-acceptance.png against design/agenda-concept-v2.png | literal |
| ISC-5 | bash | One-line header fits all weekdays | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-6 | bash | Palette and restricted red regions match the design | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-7 | bash | Validity changes without altering visible pixels | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-8 | bash | Fixture adapter reads one calendar with bounded day and pages | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-9 | manual | Real shared calendar renders locally under read-only access | live probe passes | Run documented authorized calendar preview CLI | literal |
| ISC-10 | bash | Desktop helper handles verified loopback callback | reader-compatible token at mode 0600 | bun test nas/tests/calendar-setup.test.ts | literal |
| ISC-11 | bash | Bundle matches v1 layout | exact bytes and digests | bun test nas/tests/display-bundle.test.ts | literal |
| ISC-12 | bash | Programme-only and generic-safe omit expired content | expected decoded pixels | bun test nas/tests/display-bundle.test.ts | literal |
| ISC-13 | bash | Deadlines match source limits, including nonexistent and repeated wall times | exact deadline and message-region removal | bun test nas/tests/display-bundle.test.ts | literal |
| ISC-14 | bash | Worker renders a fresh v1 edition | matching header with conservative freshness | worker CLI and publisher unit test | literal |
| ISC-15 | bash | Worker writes one authorized synthetic file | verified same-ID media update | bun test nas/tests/publisher.test.ts | literal |
| ISC-16 | bash | Worker blocks real calendar publication | no outgoing request | bun test nas/tests/publisher.test.ts | literal |
| ISC-17 | bash | Synthetic replacement changes the normal raster | different normal raster digests | bun test nas/tests/publisher.test.ts | literal |
| ISC-18 | bash | A single worker publishes again on schedule | two increasing verified sequences | NAS watch trace | literal |
| ISC-19 | bash | Scope disclosure to one approved calendar | zero network requests with absent or mismatched approval | bun test nas/tests/publisher.test.ts | literal |
| ISC-20 | bash | Limit publication snapshot | only allowed fields from eligible events | bun test nas/tests/calendar-publication.test.ts | literal |
| ISC-21 | bash | Keep synthetic and calendar destinations distinct | zero uploads when target marker differs | bun test nas/tests/publisher.test.ts | literal |
| ISC-22 | bash | Keep the approved live edition refreshed | two increasing verified sequences from one Kermit service | Compose logs and live Drive readback | literal |
| ISC-23 | bash | Validate overflow selection and photo-independent agenda geometry | exact selected rows, overflow notice and stable programme and message pixels | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-24 | bash | Select the eligible photo through same-event attachment changes | approved A, reject unapproved B, approved B, then default on clear | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-25 | bash | Enforce asset and destination approval | no unauthorized photo pixels | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-26 | bash | Preserve v1 and message expiry | exact envelope and region checks | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-27 | manual | Observe the installed e-ink layout | SC-001 physical pass | physical panel and reader evidence | literal |
| ISC-28 | bash | Restore the saved route and verify the layout rollout | old and new digest-matched panel refreshes and consecutive verified publications | ESP32 serial, exact Drive readback, and Compose logs | literal |
| ISC-29 | bash | Connect the private production photo intake | both folders readable without edit rights and successive verified publications with no unapproved image | Drive ACL readback, Kermit config and worker logs | literal |
| ISC-30 | bash | Check the family README against the active workflows | all four inputs, both photo removals, public viewing boundary and working links | Markdown render and source trace | literal |
| ISC-31 | manual | Probe renamed existing intake and family instructions with existing and newly added approved photos | folder ID and access match, both approved photos remain eligible and instructions match | SC-005 local evidence and authorized Drive readback | literal |
| ISC-32 | bash | Probe a random daily choice across refreshes, fresh publisher processes, ambiguous upload and midnight | one distinct default at most per display date | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-33 | bash | Probe the day photo override and removal | day photo overrides, original default returns | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-34 | bash | Decode editions through initially empty, later approved, invalidated and slow photo inputs | fresh agenda, no ineligible photo and no reservation after a scan times out | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-35 | bash | Probe the 342 px title budget and the raster gutter after time labels | the production-font 341 px reference title stays on one line and timed and all-day labels clear at least 17 pixels before the title area | bun test nas/tests/agenda-photo.test.ts and isolated Kermit image fixture | literal |
| ISC-36 | bash | Compare one- and two-line title scenarios and overflow | complete expected text and three rows | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-37 | bash | Compare the right column, photo states and decoded v1 variants | stable upper area, full reference message, unchanged safe frame | bun test nas/tests/agenda-photo.test.ts nas/tests/display-bundle.test.ts | literal |
| ISC-38 | manual | Observe the installed e-ink layout at the usual seat | SC-005 physical acceptance | installed-panel observation | literal |
| ISC-39 | manual | Compare live service identity, configured data mounts, cadence and decoded Drive editions | same route, stable five-minute publications and divider at x=478 | Kermit baseline, Compose log timestamps and public output readback | literal |
| ISC-40 | bash | Publish from explicitly approved folders | photo works without a per-file approval and never crosses folders, destinations or inconsistent revisions | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-41 | bash | Inspect, download and resize a large synthetic JPEG under the shared deadline | eligible rendered crop succeeds and data over the hard cap never downloads | bun test nas/tests/agenda-photo.test.ts | literal |
| ISC-42 | manual | Render the date and hour across photo states and check the installed panel | same row without clipping or overlap, readable from the usual seat | synthetic raster and physical observation | literal |
| ISC-43 | manual | Observe successive hour changes on the ordinary route | at most one time-only refresh each hour and visible update within 12 minutes in normal operation | time-controlled editions and installed ESP32 refresh trace | literal |
| ISC-44 | bash | Navigation and unknown route | exit 0 | bun test tests/website.test.ts -t ISC-44 | literal |
| ISC-45 | bash | Public content and asset boundary | exit 0 | bun test tests/website.test.ts -t ISC-45 | literal |
| ISC-46 | manual | Independent Interceptor review | six legible views | phone and desktop screenshots | literal |
| ISC-47 | manual | Production matches preview | three routes | HTTPS readback and Interceptor | literal |
| ISC-48 | manual | Public preview image | all three links valid | SocialCard and PNG readback | literal |
| ISC-49 | manual | Compare the displayed photo across source changes | all choices match SC-001 to SC-003 | Album specification, stories 1 and 2 | literal |
| ISC-50 | manual | Check withdrawal, access failure and source isolation | zero unauthorized photos or source details and no lost agenda updates | Album specification, story 3 and SC-004 to SC-005 | literal |

## Decisions

- 2026-12-26: [Selection and recovery](specs/007-google-photos-fallback/evidence/acceptance.md) for ISC-49 and ISC-50 cover the source matrix, exact revision and withdrawal. The independent review found a count cutoff and a pending-choice approval race. Regression probes now include a complete 10,001-item list and revocation while the calendar is pending. Actual device refresh is separate.

- 2026-12-26: Approved release scope for ISC-49 and ISC-50 is a complete single-response album, with no product count cutoff. Multi-page retrieval is deferred. Reject every partial list and preserve Drive as the first-choice reserve. The live withdrawal trial and the explicit album, deployment and branch approvals cover this scope. Verify the packaged worker and successful ordinary publications separately.

- 2026-12-26: [Live withdrawal trial](specs/007-google-photos-fallback/evidence/access.md#live-withdrawal-trial) for ISC-50 observed the selected item disappear, a different item appear and the old link return 404 after sharing stopped. These results cover one complete page. Multi-page enumeration and the publication path remain unverified.

- 2026-12-26: Removed the obsolete trial cutoff of 16 for ISC-49. [Complete single-page fixtures](specs/007-google-photos-fallback/evidence/access.md#complete-single-page-lists-above-16-entries) passed at 17 and 256 items. ISC-50 still needs a signed-in session for the authorized disposable album. No deployment.

- 2026-12-26: Integration and deployment requested. The owner explicitly approved current and future eligible photos from the designated album for the existing screen link. This does not grant permission to modify the album. ISC-49 and ISC-50 remain open pending T029 and production integration. The live service was observed running and left unchanged.

- 2026-12-26: [One-photo trial](specs/007-google-photos-fallback/evidence/access.md#one-photo-timing-trial) passed for each of three test items with exactly two media requests per run. Maximum observed time was 11,522 ms. This closes the requested trial change only. ISC-49 and ISC-50 remain open.

- 2026-12-26: [T029 follow-up](specs/007-google-photos-fallback/evidence/access.md#t029-follow-up--2026-12-26) supersedes the earlier timing inference. Both fresh-read trials reached the 15-second deadline. Same-ID replacement on the final read now fails the synthetic probe. No live withdrawal or multi-page proof. Keep ISC-49 and ISC-50 open and the publisher unchanged.

- 2026-12-26: [Baseline](specs/007-google-photos-fallback/evidence/baseline.md) and [single-page trial](specs/007-google-photos-fallback/evidence/access.md#read-only-sample) complete. Three images produced repeatable crops after trial-only JPEG downsampling. Multiple pages and withdrawal remain unverified. ISC-49 and ISC-50 remain open.

- 2026-12-26: Album planning separates a synthetic access trial from production. Review identified two requirements for evidence. The trial needs private revision comparisons, and watch timing must include work time so a slow album cannot accumulate delay. See the [validation guide](specs/007-google-photos-fallback/quickstart.md). No live trial was run.

- 2026-12-26: The album proposal keeps feature 004's single daily choice. Independent specification review identified a deadline ambiguity. A timely Drive fallback counts as today's choice. If neither source is ready in time, the next update can try again. [Review and coverage](specs/007-google-photos-fallback/checklists/requirements.md). ISC-49 and ISC-50 remain open for implementation.

- 2026-12-01: Principal authorized occasional color accents. Use restrained structural
  red on the first rule and programme heading, keeping the date/header/body black and
  no color-only meaning. This expands the earlier importance-only color guidance.

- 2026-12-01: Principal wants no separate weekday emphasis. All words in the header
  use regular 42 px with one normal space; this supersedes the earlier mixed-size/weight
  design. The whole header remains larger than the date, without stressing one word.

- 2026-12-01: Principal requested lowercase weekday wording in the actual PNGs, not
  merely agreement in chat. The all-weekday header check also rejects uppercase names.

- 2026-12-01: Principal requested a single line for the introductory phrase and weekday.
  This supersedes the reference's separate header lines. ISC-5 is the missing check that
  catches the rejected spacing; remaining geometry stays fixed.

- 2026-12-01: Principal authorized this hardware-independent local slice despite open
  reviewer questions; checklist markers remain untouched. Only offline work can advance.
- Python/Pillow follows the explicit project-specific brief. Standard-library unittest
  avoids installing a test service/dependency for the initial local slice.
- Live recurrence expansion, API authorization, firmware, binary publication and physical
  acceptance remain outside this milestone.
- D-auto-2026-12-01T20:28:02.321Z: Auto-resumed from complete to learn at 2026-12-01T20:28:02.321Z — iteration 2
- D-auto-2026-12-01T22:49:58.277Z: Auto-resumed from complete to learn at 2026-12-01T22:49:58.277Z — iteration 3
- D-auto-2026-12-02T19:29:50.047Z: Auto-resumed from complete to learn at 2026-12-02T19:29:50.047Z — iteration 4

## Status

acceptance: pass 2026-12-24 local website preview, ISC-46. Independent Interceptor captures at `/tmp/dm-review-large-{home,privacy,voorwaarden}-{390,1440}.png`. All six views fit. The website uses a framed fictional agenda illustration.

acceptance: pass 2026-12-24 website v0.1.1, ISC-47 and ISC-48. The six live Interceptor captures at `/tmp/dm-review-live-{home,privacy,voorwaarden}-{390,1440}.png` matched the local previews byte for byte. All three routes returned HTTPS 200. The live preview PNG matched the source and SocialCard passed for all three links with ordinary DNS.

2026-12-24, ISC-44 and ISC-45. The two Bun tests passed 61 assertions. The compiled Worker returned the same three responses and 404 as the source. Its single module has no data bindings. The notice covers the read-only sources, link access and retained copy in the receiver.

2026-12-05, feature 005, ISC-39: the deployment candidate applied only the layout patch to Kermit's running renderer. The network-isolated candidate failed the reference fixture with one title fallback. The actual NAS font and renderer measured `Samen koffie drinken` at 341 px, and the raster ink spanned 335 px, against the 330 px fit limit. After the owner authorized external review of the renderer diff, the review provider returned an API error and the configured fallback was unavailable. The live container was left running and verified three publications at approximately 305-second intervals. Anonymous output readback verified the existing divider and all frame hashes. ISC-39 remains open.

2026-12-05, feature 005 follow-up, ISC-35: the original title fitting regression measured 328, 330 and 331 px on the workstation. The renderer passed the wrap and shared-line assertions, and temporary renderer copies at 320, 329 and 331 px failed the check. The installed-panel observation remains open under ISC-38.

2026-12-05, feature 005 recovery, ISC-35/39: the earlier width test fell back to a host font because its Debian font path did not exist on Fedora. An isolated image built from Kermit's deployed renderer passed the reference fixtures with the actual production font after widening the title budget to 342 px, moving the divider to x=478 and giving the 36 px message body 268 px. The raster preserved five clear pixels after the timed and all-day labels. The upper region, safe frame and validity boundaries matched the production baseline for the same synthetic inputs. Independent review of the revised renderer diff failed with the same provider error. The installed panel and live rollout remain open.

2026-12-05, feature 005, ISC-39: the subsequent independent OpenAI review passed on the exact renderer diff used for the isolated Kermit candidate. The review covered only `nas/agenda-layout.ts` and reported no findings. The live rollout remains open.

2026-12-05, feature 005 acceptance: the independent native-size raster comparison found the 5–7 px gap made the time and title read together. Match the reference’s minimum 17 px visual gap while keeping the title budget and time label height.

2026-12-05, feature 005 revised acceptance: horizontal label scaling provided 19–21 px clear visual separation in the Kermit capture. The independent comparison passed against the reference. The isolated fixture showed three full appointments and the complete message, and the upper crop, safe frame and deadline bytes matched the original running image. A fresh independent code review passed on the full revised renderer diff.

2026-12-05, feature 005 production cutover, ISC-39: Kermit switched to the approved renderer image. The service settings matched the baseline and the previous image and source were retained. Two ordinary editions at 12:07:25 and 12:12:30 CET were read back anonymously from the existing Drive binding. Each had all three frame hashes valid and the divider at x=478. The publications were 305.5 seconds apart, matching the prior cadence, with zero failed cycles between them. The 18 NAS tests passed with Kermit's font. Physical readability from the usual seat remains unobserved (ISC-38).

2026-12-05, ISC-40: the principal approved folder-level photo publication for DailyMum’s two configured intake folders and the existing display destination. Placing an eligible file there expresses permission to publish its rendered photo. The day event remains the timing signal. The change removes the per-file workflow for opted-in folders while retaining byte-bound approvals for existing configurations.

ISC-40 acceptance: the synthetic photo intake exercised both folder routes without file approvals, a wrong destination with zero requests, paginated default listing, a wrong parent, a move during download and a modified pinned default. The full 19-test NAS suite passed with Kermit's font and OpenAI independently approved the exact runtime diff. The folder approvals have not been activated in the live publisher.

ISC-40 rollout criteria: install the folder intake with its dependent daily selection and read deadline support. The existing screen binding, NAS service configuration and wider renderer geometry must survive the cutover. The intended production mappers are the two existing private folders only. A matching existing default is retained for the current display day.

ISC-40 rollout evidence: the exact six-file rollout diff passed OpenAI review and 12 isolated tests on Kermit. The production preview showed one default-folder JPEG above the existing size limit, and the previous live edition had no photo or daily pin to migrate. The production service was replaced, retained its prior settings, and the live configuration verified both destination-bound folder approvals. Consecutive ordinary editions at 13:10:57 and 13:16:01 CET were read back via the same binding, with the wider renderer and all three frame hashes valid. Both editions omitted the ineligible photo. The existing publication cadence remained approximately five minutes.

ISC-41 decision: resize in memory on the NAS without changing Drive originals or the configured approval boundary. An existing JPEG measures 18,711,131 bytes and 7,429 × 4,953 pixels. A bounded 32 MiB transfer and JPEG decoder downsampling up to 64 megapixels cover that input. PNG retains its 16-megapixel decode limit.

ISC-41 acceptance: before the change, a synthetic JPEG above 8 MiB was rejected. The synthetic Drive test now produces exactly 50,416 grayscale pixels from a 5,000 × 3,600 JPEG and skips media retrieval when the source exceeds 32 MiB. All 19 NAS tests passed. The isolated production-compatible image on Kermit rendered the existing 18.7 MB JPEG as an eligible default without posting an edition. The approved two-file OpenAI review identifies the rollout candidate. Production activation remains separate.

ISC-41 rollout: install only the two reviewed source files on the existing Kermit route. Verify that the exact authorized crop reaches a fresh live edition, the daily selection survives the next publication, and service and publication settings match the baseline.

ISC-41 rollout evidence: the prior image and two source files were retained. Kermit activated the reviewed image with the same service settings and an identical private publisher configuration. Two regular live editions at 13:28:29 and 13:33:35 CET reused the existing destination. In both editions the normal and programme-only photo crops matched the same locally decoded approved default at every pixel. The daily default remained pinned and all three frame hashes were valid. A matching physical refresh was not observed.

2026-12-05, feature 005, ISC-35–37: [actual 800 × 480 capture](output/dailymum-005-implemented.png) independently compared with [the proposed reference](specs/005-widen-agenda-column/reference.png), with zero different pixels. The DejaVu Sans fixtures passed 1/2/1 title lines, a separate 40-character title, competing wraps, an overwide word, timed and all-day label clearance, overflow and the full reference message. Both upper-region baselines matched, and the safe frame and deadline fields were byte-identical across old and new v1 bundles. [The renderer tests](nas/tests/agenda-photo.test.ts) preserve the photo-slot and programme-only checks. ISC-38 remains unverified pending an authorized observation on the installed panel.

2026-12-05, feature 002 convergence, ISC-23–25: the NAS fixture captured the exact rendered overflow notice, selected the all-day, ongoing and upcoming entries in display order, and matched programme and message pixels with and without a photo. The normal publisher rejected the replacement's mismatched hash, accepted the newly approved attachment on the same event, then restored the existing default after the attachment was cleared. See [the synthetic acceptance tests](nas/tests/agenda-photo.test.ts). No new physical trial was performed, and the T017 waiver remains in effect.

2026-12-05, ISC-13: the TypeScript agenda bundle now expires an offsetless spring-gap message at the first valid Amsterdam instant. The new bundle probe failed at 03:30 and passed at 03:00 after the fix. At 03:15 the normal and programme-only rasters match. The autumn fold and explicit offset still produce their distinct expected deadlines. See [the bundle test](nas/tests/display-bundle.test.ts). The separate Python renderer remains under T067.

2026-12-05, convergence for ISC-32 and ISC-34: 14 Bun and 16 Python tests passed. The slow-source worker fixture failed at 31 candidate reads before the fix and passed at two after it; a separate test confirmed the shared deadline aborts an in-flight OAuth request or metadata read. Fresh Bun processes reused the same photo and increased the sequence after an ambiguous upload and after a successful publication. An initially empty date published the complete photo-free agenda, then selected a newly approved source without changing the agenda region. See [the worker fixture](nas/tests/agenda-photo.test.ts).

2026-12-05, ISC-32–34: the normal worker path against synthetic Calendar and Drive passed decoded photo-region comparisons across repeated editions, worker re-entry, overrides, removed or changed bytes, and Amsterdam midnight. Denied destination and failed state write caused zero uploads. An uncertain upload retained the reserved photo. All 13 NAS Bun tests and 16 Python regressions passed. See [the worker fixture](nas/tests/agenda-photo.test.ts) and [the validation guide](specs/004-daily-default-photos/quickstart.md).

2026-12-05, ISC-31: the local fixture kept the original folder ID and verified selection of the existing approved photo and a separately approved addition. The family instructions reflect the plural folder, multiple-photo workflow, approval, daily choice and override. Production folder name, ACL readback and matching device refresh remain pending authorized rollout.

2026-12-05, ISC-30: the family README rendered as Markdown. Its appointment, message and photo instructions matched the production source rules. The two public Google links and the repository link were checked, and the README contains no private identifiers. See [the README](README.md).

2026-12-05, ISC-25: the first explicitly approved default photo matched the published photo-region pixels and the ESP32 completed the corresponding refresh. The source remained private. See the [first-photo evidence](specs/002-expand-agenda-photo/evidence/photo-intake.md#2026-12-05-first-approved-default-photo).

2026-12-05, ISC-29: both production intake folders passed Drive ACL inspection and the Kermit reader capability probe. Before the first photo approval, Kermit published two increasing sequences on the existing destination 303 seconds apart, with the same verified photo-free raster. See the [production intake evidence](specs/002-expand-agenda-photo/evidence/photo-intake.md#2026-12-05-production-intake).

2026-12-05, ISC-28: the original app returned to the saved route, then the new Kermit layout reached a digest-matched normal refresh. Kermit published two increasing sequences on the same Drive output, 303 seconds apart, and the ESP32 accepted the unchanged raster on retry. Photo intake remains off. See the [ordinary-route rollout](specs/002-expand-agenda-photo/evidence/panel-photo.md#2026-12-05-ordinary-route-rollout).

2026-12-04, iteration 2 display trial: the ESP32 matched Drive readback across the day, default and no-photo editions, removed the expired message without changing the photo, skipped unchanged rasters and completed safe fallback before a shortened fixture day ended. The producer's Amsterdam midnight limit passed a separate fixture check. ISC-27 retains its unmeasured physical reader criterion. See [live photo trial evidence](specs/002-expand-agenda-photo/evidence/panel-photo.md#live-photo-trial-criteria).

2026-12-04, iteration 2 Drive trial: the dedicated OAuth reader retrieved both private synthetic intake images, with byte checks and denied outside access and writes. A read of the exact Calendar fixture confirmed its image attachment and DailyMum selected it. The resulting synthetic bundle matched the private Drive output checksum. Device retrieval remains unverified. See [Drive trial evidence](specs/002-expand-agenda-photo/evidence/photo-intake.md).

2026-12-04, iteration 2: ISC-23–26 passed local visual and synthetic publisher checks in `nas/tests/agenda-photo.test.ts`. The canonical v1 byte layout is unchanged. Actual private Google access and ISC-27 remain unverified. See [layout evidence](specs/002-expand-agenda-photo/evidence/layout.md) and [photo workflow evidence](specs/002-expand-agenda-photo/evidence/photo-workflow.md).

2026-12-03, first live prototype closeout: all 16 NAS Python tests and all
7 Bun tests passed on the code at `0661909`. The Bun suite used a local
loopback listener for the two synthetic OAuth callbacks. The integrated
prototype rests on the recorded Kermit publication and ESP32 recovery evidence.
See the [iteration closeout](specs/001-daily-agenda-display/tasks.md#first-iteration-closeout)
for the remaining field acceptance and specification work.

Kermit live publication, ISC-22: The Compose worker published sequences
1796249702 and 1796250006 304 seconds apart. Each independently downloaded
288256-byte edition matched its authenticated Drive readback byte for byte.
The first edition's matching normal frame reached panel sleep on the ESP32.
The container was running with zero restarts at the final check. It uses
read-only token mounts, owner-only 0600 token files and no published ports.
The ESP32 live link and Wi-Fi profile were provisioned in RAM for this run.

First approved live Calendar edition: the Fedora worker initialized the
dedicated Drive output and verified sequence 1796249462 after upload. The
file's owner-only baseline was checked before adding the approved unlisted
reader link. The anonymous direct endpoint returned the exact 288256 bytes
matched to the authenticated readback, including the header and all three
frame digests. This was a single publication. Kermit scheduling and ESP32
retrieval of this real edition have no evidence from this run.

Calendar publication preparation, ISC-19–21: The real Calendar API accepted the
read-only field projection. Synthetic API tests proved that absent or mismatched
approval performs zero requests, rejected visibility and fields stay out of the
renderer snapshot, and a mismatched destination marker or searchable Drive
permission performs zero uploads. Live publication remains unperformed.

2026-12-02 scheduled test, ISC-17–18: One temporary Kermit worker returned
`published_verified` for consecutive B sequences 1796242217 and 1796242280
with the configured 60-second pause. A and B used the same Drive ID with
distinct normal-frame digests. Six Bun tests and 16 Python tests passed.

2026-12-02 live Kermit probe, ISC-15 / T059: The NAS created one synthetic
Drive file and returned `published_verified` for sequences 1796240572 and
1796240576. Both uploads were read back byte-for-byte through the file ID
persisted by the worker. A separate SSH check found the state at mode 0600,
the temporary credential directory removed, and no running probe container.
The file's sharing permissions were left untouched. Continuous publication
and anonymous ESP32 retrieval were outside this probe.

2026-12-02 publisher milestone, ISC-14–16: The built image rendered a fresh
288256-byte v1 synthetic bundle at mode 0600 with the network disabled, a read-only
root filesystem and separate mounts. The host CLI refused a second publisher
under its held lock. Six Bun tests (179 assertions) and 16 Python tests passed.
The Drive test verified one synthetic file creation, same-ID updates, rejection of
different readback bytes, monotonic retries, and zero requests for real-calendar
publication. This local milestone preceded the live Kermit probe under T059.

ISC-11–13: The fixture CLI emitted a 288256-byte v1 bundle with mode 0600. Three
bundle tests passed 57 assertions, covering bit order, all digests, independent
deadlines, both Amsterdam DST changes, and unchanged programme geometry in both
message layouts. All 16 NAS preview and Calendar tests passed. This is the fixture
producer slice only. Managed sequence allocation, firmware consumption, unattended NAS
operation and publication remain outside this milestone.

2026-12-02 calendar milestone: `nas/calendar-setup.ts` prepares a Calendar events read-only grant for ISC-9. The synthetic local callback test passed 18 assertions for scope, PKCE, state, overwrite protection, and mode 0600. The installed Google auth reader expects the refresh token and Desktop client fields that the helper writes. The 16 NAS tests passed and the synthetic CLI rendered an 800 × 480 PNG in the temporary environment with Calendar dependencies installed. The ISA bar reported six pre-existing findings, none on ISC-10.

ISC-8: Sixteen unittest cases pass in total. The Calendar tests exercise the DST day
boundary, paginated responses through the renderer, restricted fields, private entries
and failure on a later page. CLI help exposes the fixture and Calendar modes.
ISC-9: The real Calendar CLI read the designated shared secondary calendar using the
Calendar events read-only grant on 2026-12-02 and rendered today's preview locally.
The report identified one displayed appointment, zero overflow, and an 800 × 480 PNG.
The preview was written with mode 0600 in a private local directory. Calendar identifiers,
event details, and the preview were not published. Unattended NAS operation remains unverified.

ISC-7: Thirteen tests pass. Both fixture PNGs were regenerated and independently viewed:
the two sizes preserve hierarchy, the longer message and overflow label fit, and the
footer is absent. Changing only validity updates the JSON report without changing pixels.

acceptance: pass 2026-12-01 output/today.png output/long-message.png (principal's lowercase, one-line correction)

ISC-6: all twelve tests pass, including exact three-color palette, red-region confinement
and red area below 2 percent. Both regenerated PNGs received independent visual pass:
red first rule and programme heading, black remaining content, uniform regular header.

Latest acceptance supersedes the earlier mixed typography: both PNGs now have an entirely
regular 42 px sentence with normal spacing, no separate weekday emphasis. All eleven
tests pass, including equal size/weight for every weekday. Independent image acceptance
viewed both outputs and returned pass with no clipping or overlap.

Latest ISC-5 evidence: all eleven tests pass with lowercase checked for every weekday.
Both regenerated output PNGs were independently viewed and accepted with no clipping or
overlap; the reference's uppercase lettering is superseded by the principal's correction.

ISC-5: eleven unittest cases pass, including all-seven-weekday header geometry. Fresh
independent CLI/image acceptance passes the requested one-line correction; the intro
is regular 30 px and weekday bold 64 px on baseline 100. Other regions retain their positions.

ISC-1..3: ten unittest cases pass; both documented fixture CLI runs produce 800 x 480
black/white PNGs. ISC-4: fresh non-forked acceptance reviewed the real CLI capture against
the reference and returned pass; font rasterization, widths and minor baselines differ.
The long-message image was also generated and viewed; it retains full wording and "niet".
Evidence: specs/001-daily-agenda-display/evidence/local-preview.md.
This completion is only the local slice; the broader Spec Kit tasks remain predominantly
open, with Google/hardware/physical-reader acceptance unperformed.

Additional tooling: IsaCheck acceptance reported pass. IsaLadder drift could not run:
its inference process requires a cache directory on a read-only filesystem (EROFS).
That unavailable check is not counted as a pass; no cache permissions or guard was changed.
