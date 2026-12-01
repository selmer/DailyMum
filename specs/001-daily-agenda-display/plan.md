# Implementation Plan: Daily Agenda Display

**Branch**: `master` (actual Git branch) | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: `specs/001-daily-agenda-display/spec.md`
**Feature identifier**: `001-daily-agenda-display`. Setup reports this identifier as
BRANCH; `git branch --show-current` reports master. No branch was created.
**Status**: Phase 1 design complete; feasibility and acceptance probes NOT executed.
**Revision basis**: Confirmed periodic-update workflow and supplied SVG reference;
existing hardware/Google research is retained. No new external feasibility claim is made.

## Summary

Build one NAS worker and one display client. The worker reads a dedicated private
calendar, validates a family message, renders Dutch black/white/red images, and updates
one link-readable Drive blob. The ESP32 downloads bounded binary content over validated
HTTPS and selects complete NAS-rendered frames, including offline expiry fallbacks.

Family prepares the agenda ahead of time and occasionally edits it. Polling is automatic
maintenance, not an expectation that family publishes frequently. Ordinary changes have
no fixed delivery-time guarantee. Message expiry, day invalidation and the two-hour
stale-content limit remain separate local deadlines, even without network access.

One private shared calendar supplies all entries. Saving is submission; the NAS handles
missing end times and long text without family checking another surface or correcting
ordinary input. A supplied valid end remains authoritative; otherwise use end of start day.
See the revised family input contract for classification and honest text-fit fallback.
No accounts, sharing permissions, services, firmware, or hardware are changed by this plan.

## Technical Context

**Language/Version**: Python 3.12 NAS baseline with Pillow, following the explicit project
brief; C++ using Arduino-ESP32 for the embedded target. Pin supported exact dependency
versions and container digest after the hardware/SDK spike, before integration.

**Primary Dependencies**: Pillow, google-api-python-client, google-auth,
google-auth-oauthlib, zoneinfo/tzdata; official Waveshare B V2-family driver;
Arduino-ESP32 TLS, time, flash filesystem and SHA-256 support.
Calendar and Drive are the only Google integrations; both entry types share a calendar adapter.

**Storage**: Private NAS configuration, token mount, small atomic state file, bounded
diagnostic records; one private shared source calendar; one app-created link-readable
Drive blob. ESP32 bounded staging/active flash files, no database, no OTA partitions required.

**Testing**: pytest for NAS rules and binary golden fixtures; firmware parser/scheduler
host tests and actual-board probes. Documentation checks do not substitute for these tests.

**Target Platform**: Docker on the existing NAS and purchased Waveshare ESP32 board +
7.5-inch B 800 x 480 panel; actual revision/flash partition must be identified.

**Project Type**: Scheduled worker + embedded display appliance, no public server.

**Update Cadence**: Periodic reads and retrieval support a calendar prepared in advance
and occasional family edits. Start with configurable NAS and device intervals of 300 s,
following the brief's example; these are provisional polling settings, not a delivery-time
guarantee or an expected family-edit frequency. Record propagation and physical completion
for cadence assessment without a fixed latency threshold. Automatic recovery follows its
configured retry/update schedule. One transfer timeout remains 45 s; bounded retries must
not monopolize scheduling or postpone mandatory expiry. Source revalidation and planned
frame renewal must occur before their validity limits during normal operation.

**Constraints**: Two-hour maximum source age; earlier message/day deadlines; no display
interaction; valid HTTPS on every redirect; no public NAS endpoint. Initial planning
allowance: >=180 s between physical refreshes and 45 s refresh-completion budget, subject
to actual panel measurements. No guarantee of instantaneous or flicker-free refresh.

**Scale/Scope**: One display, one programme calendar, one message row, one output file,
a few family editors. Use the [version 2 concept](../../design/agenda-concept-v2.svg) as
the candidate layout: two event rows, centered weekday/date, fixed time/title columns
and a separate message area. See [screen-layout.md](contracts/screen-layout.md).
The full heading is regular 42 px with no separate weekday emphasis; agenda 36 px and
message 30 px are reference sizes. Text is adapted automatically
without a family-facing character-limit rejection. Capacity and typography remain subject to
physical validation, not a claim that the concept is approved for placement.

## Constitution Check

Design compliance was checked before research and again after the contracts were defined.
A design pass means no identified governance conflict; runtime evidence is still owed.

| Principle | Before research | Post-design evidence |
|-----------|-----------------|----------------------|
| I. Calm orientation | Pass: no controls/audio | Reference-based two-row candidate, Dutch text, physical acceptance required |
| II. Architecture/privacy | Pass: retain Plan C | No listener on NAS; explicit public-field allowlist; only blob shared |
| III. Central intelligence | Pass: NAS rendering | Three complete NAS-rendered frames; ESP32 has no typography/layout rules |
| IV. Autonomous freshness | Pass: bounded validity | Offline frame deadlines, safe boot, staging, time/refresh admission gates |
| V. Simplicity/evidence | Pass: prototype first | Single worker, no database/web UI/provider; early disprovable probes |

Execution gates below are unrun, not passed. A failed gate stops its dependent work;
it does not authorize an alternate host, weakened TLS, or a relaxed expiry requirement.

## Project Structure

### Documentation (this feature)

```text
specs/001-daily-agenda-display/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── display-bundle.md
│   ├── family-input.md
│   └── screen-layout.md
└── checklists/          # requirements.md and reviewer-owned readiness.md
```

`tasks.md` is produced by a later speckit-tasks command, not this planning run.

### Source Code (repository root)

Proposed paths, not files created by this command:

```text
nas/
├── pyproject.toml
├── src/dailymum/       # config, sources, selection, rendering, protocol, publication
├── assets/            # licensed fonts and generated boot-safe raster
└── tests/             # unit, contract, synthetic integration
firmware/
├── platformio.ini     # or equivalent pinned Arduino build configuration after spike
├── src/               # download, bundle validation, deadline scheduler, panel adapter
└── test/
deploy/
├── compose.yaml
└── config.example.toml
tests/fixtures/        # synthetic binary and input fixtures shared by both components
```

**Structure Decision**: Separate NAS and embedded builds with one shared byte contract.
Native firmware language is required by the vendor SDK; no general-purpose framework
or custom family UI is introduced.

## Phase 0: Research Decisions

[research.md](research.md) records sources, alternatives and unproven assumptions.
Chosen design: fixed-size three-frame bundle, one shared calendar for all entries,
stable per-raster printed expiry, and same-ID Drive updates.
Research R9/R10 record the cadence correction and reference-layout choice.
Exact panel identity and anonymous Drive propagation cannot be settled by documentation;
they are explicit feasibility probes rather than unresolved product questions.

## Phase 1: Design and Contracts

[data-model.md](data-model.md) defines normalized inputs and state transitions.
[display-bundle.md](contracts/display-bundle.md) defines the byte format and deadlines.
[family-input.md](contracts/family-input.md) defines family editing and automatic input handling.
[screen-layout.md](contracts/screen-layout.md) defines candidate geometry and its
separate physical acceptance requirements.
[quickstart.md](quickstart.md) defines future commands and outcome probes; none was run.

The normal image expires at the earliest message or programme deadline. A second image
omits the message and retains the programme until its own deadline. A third, date-free
safe image has no personal content. All three are rendered on the NAS.
The device only validates bytes, checks time and selects a frame.

Reuse image bytes and printed validity while they remain useful; source validation
metadata can change without altering frame hashes. Renew the printed horizon when less
than 20 minutes remain or actual content changes. A changed printed expiry is a visible
change requiring refresh, not an identical frame. Manufacturer-required maintenance
refresh is necessary upkeep and is recorded separately.

Initial reads and retrieval are attempted automatically once prerequisites are ready;
later attempts use configured cadence/backoff. A change may wait for both source
publication and device retrieval. Polling alone never demands a panel refresh.
Local fallback deadlines have priority over ordinary content updates and are independent
of network scheduling.

## Delivery Milestones and Evidence Gates

| Gate | Exit evidence | Work enabled |
|------|---------------|--------------|
| G0 hardware identity | Panel/board revisions, safe wiring/mode, official color demo, measured BUSY/sleep | Panel adapter and real timing budgets |
| G1 Drive feasibility | Synthetic A/B updates at same ID, no cookies/tokens on device, correct current bytes through periodic retrieval before content expires | Full source/render pipeline |
| G2 resource/expiry | Staged three-frame download with TLS, measured heap/flash and fallback completion before deadlines | Integrated firmware |
| G3 functional prototype | Calendar + message edits, empty/failure cases, date transitions, overflow | Extended recovery tests |
| G4 placement readiness | SC-001..007 evidence, power/stand, privacy and credential lifecycle checks | Separate authorized placement/deployment |

G0 and G1 are the first usable slice; do not build a full integration against an unproven
download route. Physical access and explicitly authorized synthetic Google resources
are prerequisites for those execution gates. They do not block preparation of this plan.

## Validation Strategy

| Requirements | Probe that can falsify the design |
|--------------|---------------------------------|
| FR-001..003 / SC-001 | Reference dates/DST + physical viewing at recorded distance and lighting |
| FR-004..007 / SC-002 | Paginated recurrence/cancellation/all-day/day-boundary fixtures and overflow order |
| FR-008..010 / SC-002,003 | Missing end repaired; long text faithfully adapted; resolved expiry during outage; no cache freshness |
| FR-011..013 / SC-003,004 | Cold offline boot, six recovery trials, truncated/corrupt/TLS-error body, unchanged-raster counter |
| FR-014,015 / SC-005,006 | Synthetic prohibited fields excluded; no inbound ports; layout/source change without firmware change |
| FR-016,017 / SC-007 | Ten attempt records with edition IDs; unknown display status remains unknown; physical acceptance |

Live acceptance cannot be claimed from a build, API documentation, or image preview.
Cadence assessment records configured intervals and the complete observed update cycle
without a latency pass/fail threshold. Reference comparison records positions, capacity
and text fit against the version 2 SVG; an enlarged preview does not prove suitability.
No credential inspection, NAS deployment, account provisioning, or physical test occurred here.

## Complexity Tracking

No constitutional exception is requested. The three-frame bundle is a measured-complexity
proposal required by offline message expiry plus centralized rendering. It is rejected
if the real board cannot stage it safely; that failure triggers a documented design
decision before further integration, not silent removal of a requirement.
