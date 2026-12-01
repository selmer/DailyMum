# Research: Daily Agenda Display

**Date**: 2026-12-01. Documentation research only; no physical or authenticated probes.
Decisions below are implementation proposals within the approved architecture.

## R1. Identify Before Selecting a Panel Driver

**Decision**: Start with the official Waveshare B V2-family ESP32 example, conditional
on matching physical panel and board identification. Pin the tested toolchain afterward.
**Rationale**: The specified resolution is consistent with the newer B family but is not
proof of the delivered revision. The manufacturer lists approximately 26-second full
refresh and recommends spacing updates by at least 180 seconds, with panel sleep between
updates. Budget conservatively until measured; do not assume monochrome partial refresh.
**Alternatives considered**: GxEPD2 after matching its exact panel driver; Raspberry Pi
is outside the approved architecture. No platform switch is made.
**Probe**: Actual label, connector/mode, color demo, measured refresh duration and sleep.
[Waveshare B manual](https://www.waveshare.com/wiki/7.5inch_e-Paper_HAT_%28B%29_Manual),
[manufacturer product](https://www.waveshare.com/product/displays/7.5inch-e-paper-hat-b.htm).
The manual was available through indexed official content; direct retrieval returned 403.

## R2. Bounded Staging Rather Than Multiple RAM Framebuffers

**Decision**: Stream fixed-size frames into inactive flash storage; validate before
activation. Stream accepted frame planes through the panel adapter using bounded buffers.
**Rationale**: Board documentation lists 4 MB flash, 520 KB SRAM and no PSRAM. One
two-plane 800 x 480 raster is 96,000 bytes by arithmetic; TLS and Wi-Fi also need heap.
Three frames are 288,000 bytes, making full duplication in RAM an unjustified assumption.
**Alternatives considered**: Full RAM bundle, RGB bitmap decoding, and cloud rendering
are unnecessary. A two-slot flash partition must be proven, including write endurance.
**Probe**: Actual flash partition, maximum binary size, heap low-water mark during TLS,
interrupted staging and power recovery. The board's fixed SPI pins must follow its
actual revision documentation, not a generic ESP32 example.
[Board wiki](https://www.waveshare.com/wiki/E-Paper_ESP32_Driver_Board).

## R3. Calendar Queries Remain Small and Explicit

**Decision**: Read one configured private calendar using a bounded daily full query,
expand recurring instances with singleEvents=true, and consume every result page.
**Rationale**: Google's timeMin bound applies to event end and timeMax to event start;
normalize overlapping events and compute local midnight boundaries independently for DST.
Handle all-day exclusive end dates and cancellations before selecting visible rows.
**Alternatives considered**: Incremental sync adds token lifecycle complexity without
benefit for this small prototype. Public calendar sharing is unnecessary.
[Events list](https://developers.google.com/workspace/calendar/api/v3/reference/events/list),
[event schema](https://developers.google.com/workspace/calendar/api/v3/reference/events).

## R4. Explicit Message Expiry Through a Private Sheet

**Decision**: Propose one app-created private Google Sheet with a single input row and
explicit text/start/end cells. The worker reads these and writes a private status cell.
**Rationale**: A timed Calendar event already contains an end supplied by the editor;
its API cannot prove a conscious family choice. An initially blank required end cell
expresses the clarified requirement without a custom UI or new cloud provider.
**Alternatives considered**: A second private message calendar is simpler in service
count but would require explicit confirmation beyond its automatic event duration;
a custom app is unnecessary. The sheet tool is a plan proposal, not a provisioned resource.
**Probe**: Family editing usability, invalid/missing-end rejection, and app access to
only its own sheet. Native data validation is helpful but worker validation is authoritative.
[Sheets values](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/get)
supports a precise range read; [Sheets scopes](https://developers.google.com/workspace/sheets/api/scopes)
documents drive.file for app-authorized files. No broad spreadsheets scope is needed if
the app creates this file. This adds an API integration, not an added hosting service.

## R5. Account Authorization Stays on the NAS Side

**Decision**: Desktop OAuth on an operator-accessible computer, offline refresh token
mounted privately into the NAS worker; calendar.events.readonly and drive.file scopes.
**Rationale**: Loopback desktop authorization avoids a public NAS callback. Calendar
scope is broader than one calendar, so configured-ID restrictions remain mandatory.
Tokens go only in Authorization headers and private files, never URLs, firmware or logs.
**Alternatives considered**: No ESP32 OAuth/service account, deprecated out-of-band flow,
public callback, or extra credential broker.
**Probe**: Consent configuration and refresh lifecycle before unattended operation.
External OAuth Testing status can produce seven-day refresh-token expiry; do not
assume a successful initial login proves long-term operation. Resolve the appropriate
personal-use/published-consent configuration without treating it as public project hosting.
[Desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app),
[token expiry](https://developers.google.com/identity/protocols/oauth2#expiration).

## R6. Same-ID Drive Transport Has an Early Feasibility Gate

**Decision**: Update the media of one app-created application/octet-stream file; use
its returned webContentLink as the candidate device address. Only that output file
may receive anyone-reader link access; source sheet/calendar remain private.
**Rationale**: Media replacement on the existing file is documented. Google documents
webContentLink for browser download, which does not establish a cookie-free embedded
download contract, cache propagation time, or freedom from interactive interstitials.
**Alternatives considered**: Do not assume a synthesized uc URL is a supported contract;
do not add a public NAS endpoint or another provider if this fails.
**Probe**: Publish synthetic A/B bodies to the same file ID, fetch without browser cookies,
OAuth or API key on both workstation and device, verify bytes and timestamps. Include
resource-key links, redirects, stale cache, HTML responses, interrupted bodies and throttling.
Use bounded exponential retry with jitter; retries never renew source freshness.
[Uploads](https://developers.google.com/workspace/drive/api/guides/manage-uploads),
[downloads](https://developers.google.com/workspace/drive/api/guides/manage-downloads).

## R7. Separate Source Validation, Printed Validity and Pixel Identity

**Decision**: Keep each rendered image's printed deadline fixed; reuse its pixels during
source revalidation. Renew the rendered horizon near expiry, not at every metadata heartbeat.
**Rationale**: A changed "Geldig tot" footer changes pixels even when appointments do not.
Normal and message-free frames have different deadlines. Metadata cannot extend their
printed validity. A generic pre-rendered safe frame is selected offline when validity ends.
**Alternatives considered**: Firmware typography violates centralized rendering;
retaining expired content violates the spec; redrawing for every heartbeat is unnecessary.
**Probe**: Hash fixture tests, unchanged-frame redraw count, visible deadline versus
metadata consistency, and scheduled message removal without connectivity.
This is a design inference from FR-008/010/013, not a vendor-guaranteed capability.

## R8. Expiry Is a Panel Completion Deadline

**Decision**: Admit a normal frame only if its scheduled transitions can respect both
minimum refresh spacing and measured completion time. Start fallback refresh early
enough that expired text is gone by its deadline, with clock-error margin.
**Rationale**: A full refresh takes time. A message received just before expiry may be
omitted rather than briefly shown and then left visible past expiry. Never rewrite its
family-chosen end time. If two transitions are too close, omit the message or enter the
safe state earlier. Availability can degrade; the expiration promise cannot.
**Alternatives considered**: Instant clearing and arbitrary rapid refresh are not defensible.
**Probe**: Actual panel completion timing at close deadlines, reboot, invalid clock and
Wi-Fi outage. Secure HTTPS also needs trusted time and root certificates; no insecure mode.
[Espressif TLS bundle](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/protocols/esp_crt_bundle.html),
[system time](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/system/system_time.html).

## R9. Periodic Maintenance Rather Than Urgent Family Messaging

**Decision**: The confirmed workflow is advance agenda preparation and occasional edits.
Keep NAS/device polling provisionally at five minutes each; assess fit with use without
a delivery-time guarantee.
**Rationale**: The previous speed target was introduced by the assistant, not requested
by the project owner. Poll frequency is neither family-edit nor panel-refresh frequency.
Ordinary change pickup and mandatory validity deadlines are different responsibilities.
**Alternatives considered**: Real-time push or a short delivery SLA has no established
value here. Removing offline expiry would contradict confirmed requirements.
**Probe**: Observe a complete periodic update cycle and record configured cadence;
assess local expiry independently. Source: Spec §Clarifications and FR-009/011.

## R10. Preserve the Supplied Visual Reference

**Decision**: Use the version 2 SVG as a candidate layout: centered day/date, two appointment
rows, fixed columns, horizontal separators and one family-message area.
**Rationale**: This follows the supplied example rather than imposing four rows.
The 800 x 480 SVG provides explicit geometry; physical reading remains unproven.
**Alternatives considered**: The earlier large left-aligned generated concept and four-row
planning assumption are superseded as layout baselines; their artifacts are not deleted.
**Probe**: Reference comparison and pixel-fit checks, then physical viewing. Reviewing
an enlarged image cannot establish suitability for the intended reader.
Source: [candidate SVG](../../design/agenda-concept-v2.svg), derived from the supplied reference.

## Research Closure

All design unknowns have proposed decisions or named execution probes. G0/G1/G2 are
unrun feasibility gates, not proven facts. A failing probe stops dependent integration
and requires a recorded design decision; no hardware compatibility, latency, account
authorization, privacy approval, or usable physical output is claimed here.
