<!--
Sync Impact Report
Version: 1.0.0 -> 1.1.0 (project-owner-authorized restrained color-accent guidance).
Modified principles: I. Calm, Accessible Orientation (restrained red structural accents).
Added sections: none.
Removed sections: none.
Template synchronization: not required; dependent templates read this file at runtime.
Deferred decisions: panel revision/driver, payload format, message entry, freshness limits
and fallback, USB supply, and enclosure. No unresolved governance placeholders.
-->
# DailyMum Constitution

## Core Principles

### I. Calm, Accessible Orientation

DailyMum MUST help its intended reader understand today without operating the device.
The display MUST use simple Dutch, large readable text, high contrast, stable positions,
and little simultaneous information. The weekday MUST have greater visual prominence
than the exact date. Initial content MUST comprise day/date, today's relevant calendar
items, and short family messages. Audio, animations, interactive controls, notification
interruptions, and decorative clutter MUST NOT be required or introduced.
Red MAY provide restrained structural accents as well as important information, following
the project owner's 2026-12-01 direction; it MUST NOT imply urgency without cause.
Meaning MUST remain understandable without color alone. Physical readability MUST be verified on the actual panel at the
intended chair-side viewing distance, rather than inferred from a desktop preview.

### II. Preserve the Architecture and Privacy Boundary

The approved path MUST remain Google Calendar -> NAS -> Google Drive -> ESP32 -> display,
unless concrete technical evidence justifies an explicitly approved change.
The NAS MUST NOT acquire a public endpoint for this project; remote administrative
access MUST remain through Tailscale. The NAS MUST update the same designated Drive
file, shared using "Anyone with the link," for HTTPS retrieval by the ESP32.

Link-accessible content MUST be treated as publicly disclosable, not confidential.
Only explicitly approved, non-sensitive display content MAY be published. Private
calendar fields and family messages MUST NOT be published automatically merely because
they exist in an input source. Credentials, private source data, and secrets MUST NOT
enter the payload or logs. If requested content cannot meet this boundary, publication
MUST stop pending a content or architecture decision. Other Drive files MUST retain
their existing sharing permissions.

### III. Central Intelligence, Minimal Display Client

Rendering, layout, typography, data integration, and content selection MUST reside
on the NAS wherever practical. Changes to these concerns MUST NOT require ESP32
firmware updates while the supported payload contract remains unchanged.
The ESP32 MUST primarily retrieve, validate, and display prepared content.
The producer and consumer MUST share a documented contract for dimensions, color
representation, integrity, and freshness. Two monochrome bitmap planes and a header
remain a proposal, not an adopted format. The simplest format proven reliable on the
purchased hardware MUST take precedence over speculative flexibility.

### IV. Autonomous Operation and Honest Freshness

The device MUST operate unattended on continuous USB power, reconnect to Wi-Fi,
and recover after power or connection loss without reader intervention. HTTPS MUST
validate certificates, including at permitted redirect destinations. Incomplete,
corrupt, or unsupported downloads MUST NOT replace a valid frame. Unchanged content
MUST NOT trigger unnecessary panel refreshes.

Expired information MUST NOT remain indefinitely presented as current without a visible
indication. Before unattended placement, freshness limits and visible fallback behavior
MUST be defined and verified, including network and publication failure.
Upload success MUST NOT be reported as proof of device retrieval or physical refresh.
Prototype gaps MAY be recorded, but MUST NOT be represented as readiness for unattended
use. Watchdogs, heartbeats, and OTA remain optional mechanisms, not initial requirements.

### V. Evidence-Led Simplicity and Incremental Delivery

Development MUST prioritize a working prototype and introduce complexity only for a
demonstrated need. Existing family-accessible tools MUST be considered before a custom
message-entry application. Decisions MUST distinguish adopted requirements, proposals,
and unresolved questions. Progress MUST be recorded against observable outcomes.
Hardware-dependent decisions MUST use verified documentation for the purchased revision
and controller, rather than assumptions about similarly named models.
Infrastructure and enterprise abstractions MUST NOT be added for hypothetical problems.

## Architecture and Constraints

- The hardware baseline is the purchased Waveshare 7.5-inch black/white/red 800 x 480
  panel and Waveshare universal ESP32 raw-panel driver board. Exact panel revision,
  electrical compatibility, and driver selection remain verification items.

- The NAS application baseline is Python, Pillow, Google Calendar API, Google Drive API,
  and Docker, as proposed in the project brief. The ESP32 firmware toolchain remains
  to be selected based on actual hardware support.

- The NAS and screen MUST work at separate locations using the parents' Wi-Fi and Drive
  transport. A five-minute polling interval remains a proposal; the adopted interval
  MUST respect verified panel and service constraints.

- Today's calendar selection MUST use the configured display timezone. Day boundaries
  MUST NOT accidentally depend on the NAS or container timezone.

- Raspberry Pi, ESP32 Tailscale, Tailscale Funnel, public NAS endpoints, Azure Blob Storage,
  additional cloud providers, and ESP32 service-account or OAuth authentication remain
  outside the approved architecture. The bundled HAT is only a possible future fallback.

- USB supply and a stable enclosure/table stand MUST be resolved before placement.
  Technical documentation MUST be in English; display text MUST be simple Dutch.
  Project documentation MUST avoid unnecessary personal or medical details.

## Development and Verification

Work MUST stay scoped to the current milestone. Hardware display, a custom static frame,
cross-location Drive retrieval, rendered calendar content, and autonomous operation
MUST each have direct evidence before being recorded as achieved. The supplied
development sequence is the initial roadmap, not a request to implement everything now.

Specifications and plans MUST state acceptance criteria and check compliance with this
constitution before implementation. Verification MUST cover the boundary affected by
a change: rendering dimensions/colors, today's events and day rollover, payload validation,
conditional refresh, and recovery from stale or failed downloads as these are introduced.

Rendered previews and emulation MAY support software verification but MUST NOT establish
physical readability, driver compatibility, or actual panel refresh. Unavailable hardware
checks MUST be recorded as unverified. Placement readiness MUST include physical display
verification, automatic restart/reconnection, privacy-safe publication, and the agreed
stale-content behavior. Practical experience with the intended reader MUST inform later
refinements; suitability MUST NOT be assumed from technical checks alone.

## Governance

This constitution governs DailyMum specifications, plans, tasks, implementation, and
reviews. It does not itself authorize deployments, sharing changes, purchases, or access
to personal accounts. Reviews MUST identify applicable principles and compliance evidence;
unresolved violations MUST block release.

Amendments MUST document their reason, affected principles, compatibility impact, and
any migration or dependent-artifact follow-up. Changes to architecture, privacy boundaries,
or product direction MUST receive explicit project-owner approval before implementation.
Exceptions MUST be scoped, justified with evidence, and explicitly approved.

Versions MUST follow semantic versioning: MAJOR for incompatible principle removals or
redefinitions, MINOR for new principles or materially expanded guidance, PATCH for
non-semantic clarification. Ratification records initial adoption from the supplied
project brief; the amendment date MUST change only when the constitution changes.
Unresolved implementation choices MUST be settled in specifications or plans without
being presented as already adopted decisions.

**Version**: 1.1.0 | **Ratified**: 2026-12-01 | **Last Amended**: 2026-12-01
