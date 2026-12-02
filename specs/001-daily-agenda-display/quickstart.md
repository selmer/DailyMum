# Quickstart and Validation Guide

**Status**: Planned commands for the implementation phase. No application, Compose file,
firmware build, test suite, credential setup or hardware verification exists yet.
Do not treat the command names below as already runnable. No actual IDs or secrets appear.

## Prerequisites

- Identified purchased panel/board, safe wiring/mode, USB supply, accessible serial port
  and matching official demo. Record physical labels before driver selection.

- Docker on the existing NAS; an operator-accessible computer for Desktop OAuth consent.
  The consent browser and loopback callback must be reachable on that operator's own
  computer; no public NAS callback or actions on an inaccessible test computer.

- Authorized Google project with Calendar/Drive APIs enabled,
  one private shared calendar for appointments/messages, and app-created synthetic
  output blob. No sharing/credential/account changes are performed by this planning guide.

- Private mounted OAuth/config files supplied through the approved secrets workflow.
  Never print tokens, put them in URLs or commit them. Verify consent/refresh lifecycle;
  external Testing status is not a long-term token strategy.

## 1. First Hardware and Transport Slice

Run the matching official color demo. Record colors, dimensions, BUSY duration, refresh
completion time, sleep/reinitialize behavior and actual viewing distance. Do not select
a generic driver from the product name alone.

The following is the proposed CLI contract after implementation:

```sh
docker compose -f deploy/compose.yaml run --rm dailymum probe-drive --synthetic --rounds 10
docker compose -f deploy/compose.yaml run --rm dailymum inspect-bundle /work/synthetic.bin
```

Publish synthetic A and B through the same file ID, fetch without cookies/credentials
from both workstation and physical ESP32, verify all frame hashes, header, size, redirects,
cache behavior and propagation timestamps. Include stale A, changed bodies, login HTML,
resource-key routes, interruption, rate limits and permission rejection. Assess whether
the configured periodic cycle retrieves and displays the current version before its
validity ends; record timings without a fixed delivery-time threshold. HTTP 200 is not acceptance.
If G1 fails, report the failure and hold dependent integration without adding another host.

## 2. Source, Layout and Contract Checks

```sh
docker compose -f deploy/compose.yaml run --rm dailymum test
docker compose -f deploy/compose.yaml run --rm dailymum render --fixture /work/today.json --output /work/edition.bin
docker compose -f deploy/compose.yaml run --rm dailymum inspect-bundle /work/edition.bin
```

The proposed test command runs the NAS pytest suite and shared golden fixtures.
Cover local midnight, both DST transitions, recurring cancellations, exclusive all-day
end, pagination, past appointment retention, overflow priority and final chronological order.
Check prohibited fields never appear in payload/log fixtures. Confirm no listening service
or project-created public NAS route is configured.

Use pixel probes for exact dimensions, bit order and non-overlapping color planes.
Verify internal deadlines separately. Review actual physical layout for clipping/readability and repeat
with maximum titles/message length. Image files alone do not prove physical suitability.

Use the [candidate SVG](../../design/agenda-concept-v2.svg) and
[screen-layout.md](contracts/screen-layout.md) as the comparison baseline: centered header,
two appointment rows, fixed time/title columns and separate message region. Include
overflow and no-message fixtures. Do not silently restore the earlier four-row assumption
or shrink type to force more content into this reference. Geometry comparison is distinct
from unexecuted physical readability acceptance.

## 3. Family Editing and Healthy End-to-End Updates

With approved synthetic calendar inputs, cover SC-002. Save message occurrences in the
same calendar, including missing/unusable ends and overlong text. Verify automatic end-of-day
repair, readable faithful adaptation and neutral fallback without family intervention.
Include names, times and negations; a changed meaning fails acceptance. Cancel/delete
an occurrence to remove it. Confirm short deadlines
are omitted safely if panel timing cannot display and remove them before expiry.
Record publication and observed physical completion separately. Each still-valid change
appears through the next successful configured source-to-display cycle. Assess the cadence
for advance calendar preparation and occasional edits, without a response-time guarantee.
Status text must never claim retrieval/display without evidence.
Include an ordinary cycle without edits: source/device polling must not imply that family
has to act or the panel must refresh. Record both poll settings and the complete cycle,
without assessing them against a discarded response-time target.

## 4. Expiry, Power and Connection Tests

Interrupt downloads, tamper with hashes, stop publishing, simulate old cached responses,
invalidate time and reboot offline. Old content must never receive a renewed validity from
download success. While powered, verify fallback completion by message end, local midnight
and the two-hour source limit; start the physical refresh early using measured timing.

Run three power-recovery and three Wi-Fi-recovery trials. Each returns to current content
through the configured automatic recovery/update cycle after dependencies return, without
reader action or a fixed recovery-time threshold. Observe actual panel
completion and serial errors, not only BUSY-command submission.
Repeat unchanged-raster fetches and inspect refresh counters; metadata heartbeats alone
must not redraw. Record necessary manufacturer-maintenance refresh separately.

## 5. Placement Acceptance

Before any separately authorized deployment/placement, require G0-G4 evidence and SC-001
through SC-007. Confirm stable power, enclosure/stand, physical viewing and a valid token
refresh strategy. Check current file permissions; only output blob is link-readable.
Reader suitability observation remains a real-world acceptance dependency; no software
test or independent model can establish it. Do not mark it passed if unavailable.

Keep a concise result record per probe: requirement IDs, synthetic fixture identity,
edition sequence, source-validation/publication time, physical observation time, result
and limitations. Actual data and screenshots remain private. Any absent modality is
unverified; a successful build never closes physical acceptance.
