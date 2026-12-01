# Feature Specification: Daily Agenda Display

**Feature Branch**: Not created; this feature is selected through `.specify/feature.json`.

**Created**: 2026-12-01

**Status**: Draft, ready for planning; acceptance checks have not been executed.

**Input**: Project owner's supplied brief, "E-ink agendascherm voor mijn moeder":
an unattended, remotely maintained display for day orientation, today's programme,
and short family messages. The approved architecture and hardware are governed by
the DailyMum Constitution v1.1.0.

## Clarifications

### Session 2026-12-01

- Q: After how long without current data must the programme and family message stop
  appearing current? -> A: Two hours (option B); the previous day's programme expires
  at the local day boundary even when two hours have not elapsed.

- Q: Should appointments that have already ended remain visible today? -> A: Yes
  (option A); retain the whole day when it fits, prioritizing ongoing and upcoming
  appointments if space is insufficient. Display selected timed appointments chronologically.

- Q: Must family repair missing end times or overlong text after saving? -> A: No.
  Saving in the single shared calendar is sufficient. The system supplies a missing or
  unusable end time and adapts long text automatically. This supersedes the earlier
  mandatory-explicit-end and rejection assumptions. A supplied valid end remains authoritative.

- Q: Does occasional family editing require a guaranteed short delivery time? -> A: No.
  The calendar is prepared ahead of time; occasional edits are picked up by periodic
  updates. There is no fixed delivery-time guarantee. This replaces the assistant's
  unrequested response-time target; message expiry, day boundaries and the two-hour
  stale-content limit remain binding.

- Q: Where do family members maintain appointments and messages? -> A: In the same
  shared Google Calendar. No separate input tool, status-cell monitoring, confirmation
  step or correction queue is required. The system handles normal input imperfections.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand Today at a Glance (Priority: P1)

As the reader, I can see what day it is and today's date beside my chair without
touching anything or relying on sound.

**Why this priority**: Day orientation is useful even before calendar or message integration.

**Independent Test**: Present a dated sample on the physical display at the intended
viewing distance; compare its text with the configured local date and verify that no
reader action or sound is needed. Simulate a day rollover separately.

**Acceptance Scenarios**:

1. **Given** a valid current-day display, **When** the reader looks at it,
   **Then** the Dutch weekday is more prominent than the full Dutch date.
2. **Given** operation across midnight, **When** the local day boundary is reached,
   **Then** yesterday's programme is no longer presented as current; the new local
   day/date and programme appear through the next successful periodic update.
3. **Given** no appointments or message, **When** a valid frame is displayed,
   **Then** day/date remain clear in their fixed positions without empty placeholders.

---

### User Story 2 - See Today's Programme (Priority: P2)

As the reader, I see a short, chronological programme for today. As a family editor,
I maintain its display-safe appointments remotely in the shared calendar.

**Why this priority**: A current programme provides useful expectations for the day.

**Independent Test**: Use synthetic events for yesterday, today, and tomorrow; add,
change, and remove today's events and compare the physical display with expected text.
This story can be verified without a family message.

**Acceptance Scenarios**:

1. **Given** display-approved events on several days, **When** today's programme appears,
   **Then** only events overlapping today appear, with timed items in chronological order.
2. **Given** a family editor changes or cancels an event, **When** the next successful
   periodic source-to-display update completes,
   **Then** the change appears or the cancelled item disappears.
3. **Given** a successful calendar read with no events today, **When** it is displayed,
   **Then** it says "Vandaag geen afspraken"; a failed read never produces that claim.
4. **Given** more events than fit, **When** the programme appears,
   **Then** text is not clipped or shrunk below the readable layout size and overflow
   is clearly indicated using the selection policy in FR-006.
5. **Given** today's appointments fit, **When** an appointment ends,
   **Then** it remains visible for the rest of the day in chronological position.
6. **Given** today's appointments exceed capacity, **When** the visible selection is made,
   **Then** ongoing and upcoming appointments take priority over finished appointments;
   remaining capacity may show finished appointments in the order specified by FR-006.

---

### User Story 3 - Receive a Simple Family Message (Priority: P2)

As a family editor, I can set, replace, expire, or remove one short message remotely
using the same shared calendar as appointments. As the reader, I see it in a stable place.

**Why this priority**: Simple context can explain a family member's absence or a visit.

**Independent Test**: Publish synthetic, display-safe messages, replace and remove them,
and advance past their expiry; verify the visible result without calendar events.

**Acceptance Scenarios**:

1. **Given** an authorized family editor saves a valid approved message, **When** the
   next successful periodic source-to-display update completes while it is still valid,
   **Then** the replacement appears, subject to safe panel refresh scheduling.
2. **Given** a message is manually removed, **When** the next successful periodic
   source-to-display update completes, **Then** the previous wording disappears.
   Automatic expiry remains governed by the explicit end time in scenario 5.
3. **Given** a saved message exceeds the reference layout capacity, **When** it is processed,
   **Then** the system wraps or concisely shortens it while preserving its essential meaning,
   names, times and negations; family need not shorten or resubmit it.
4. **Given** a saved message has a missing or unusable end, **When** it is processed,
   **Then** the system supplies the end of its start day in the display timezone and
   handles its lifecycle without asking family to repair it.
5. **Given** a message with a valid supplied or automatically resolved end date/time,
   **When** it appears, **Then** its expiry is not presented as a programme appointment;
   while powered, it disappears no later than its chosen expiry even during an outage.

---

### User Story 4 - Remain Trustworthy Through Interruptions (Priority: P1)

As the maintaining family member, I can leave the powered device operating without
requiring the reader to reconnect it, and I can distinguish publication evidence
from evidence of what the physical screen actually showed.

**Why this priority**: A reassuring but outdated programme can mislead its reader.

**Independent Test**: With synthetic content, interrupt the connection, reject an invalid
update, stop publication, and power-cycle the device. Observe the actual screen and
record separately what was published, retrieved, and visibly refreshed.

**Acceptance Scenarios**:

1. **Given** a displayed valid frame, **When** an update is incomplete or invalid,
   **Then** it never appears and the last valid frame follows the freshness policy.
2. **Given** continuous power but no newly validated current data, **When** two hours
   have elapsed since the last successful source validation,
   **Then** the programme and message are replaced with a calm unavailable state.
   Yesterday's programme expires at the local day boundary even if two hours have
   not elapsed; message expiry may also require earlier removal.
3. **Given** network or power returns and services are available, **When** the automatic
   scheduled recovery and source-to-display update complete,
   **Then** a valid current frame appears without reader interaction.
4. **Given** identical visible content is retrieved repeatedly, **When** freshness is
   renewed, **Then** no unnecessary physical refresh occurs.

### Edge Cases

- Midnight, daylight-saving transitions, and different host/display timezones: selection
  follows the configured display timezone; ambiguous event times retain source offsets.

- Recurring events, cancelled occurrences, all-day events, and events spanning midnight:
  include only uncancelled occurrences overlapping today; do not invent midnight times
  for all-day events or display an old date as today.

- Excess appointments, long titles, unsupported characters, or overlong messages:
  apply an explicit capacity policy without clipping, unreadably small text, or silent loss.

- Calendar unavailable versus genuinely empty: display unavailable content rather than
  claiming there are no appointments. Failure to validate any included source MUST NOT
  extend the validity of that source's old content.

- Message expiry, day rollover, and an invalid device clock: do not present expired
  messages or uncertain dates as current. A safe state is allowed until time is established.

- Rejected access, redirects, corrupt downloads, incompatible content, and partial
  publication: reject unsafe updates and preserve the freshness boundary.

- Reboot while offline or with no previously valid content: show a neutral unavailable
  state once the powered device can refresh; do not manufacture a date or programme.

- Total power loss: an e-ink image may remain visible without power. Active expiry
  behavior is guaranteed only while powered; permanent power and a visible content-validity
  date/time are required mitigations, not a claim that the powerless panel can update.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The display MUST provide Dutch weekday and full date without reader controls
  or sound, with weekday visually dominant. Verify against a known local date (Story 1).

- **FR-002**: Recurring information MUST retain fixed positions, use high contrast and
  large readable text, and omit animation and decorative clutter. Important information
  MUST remain understandable without color. Restrained red structural accents are allowed
  without implying urgency, following the project owner's color direction (SC-001).

- **FR-003**: The system MUST use a configurable display timezone, initially Europe/Amsterdam,
  for date selection and day rollover (Story 1 scenario 2 and timezone edge cases).

- **FR-004**: Authorized family editors MUST be able to add, change, and cancel display-safe
  appointments remotely using the existing shared calendar (Story 2 scenario 2).

- **FR-005**: The programme MUST include only uncancelled event occurrences overlapping
  today, including recurring and all-day events. Finished appointments MUST remain for
  the rest of today when capacity permits. All-day items appear before timed items;
  selected timed items use local 24-hour time and chronological order
  (Story 2 scenarios 1 and 5).

- **FR-006**: Readable event capacity MUST be fixed during physical layout validation.
  If capacity is exceeded, select all-day items, then ongoing timed items, then upcoming
  timed items in start-time order, then the most recently finished timed items until
  capacity is reached. Render selected timed items chronologically, independently of
  selection priority, with "Meer afspraken vandaag" as an overflow indication. Long titles
  MUST be wrapped or concisely adapted by the system without requiring family rewriting;
  essential meaning MUST NOT be silently clipped or inverted. Existing readable type size
  takes precedence over fitting extra content (Story 2 scenarios 4 and 6).

- **FR-007**: A successful empty-day read MUST produce "Vandaag geen afspraken";
  unsuccessful reads MUST produce the unavailable state when validity expires (Story 2 scenario 3).

- **FR-008**: Family MUST maintain appointments and messages in the same shared Google
  Calendar. Saving is submission; no separate status view, confirmation or correction action
  is required. Message start/end come from the saved calendar item. A valid supplied end
  MUST be honored; a missing, unspecified or non-positive end MUST automatically resolve
  to the end of the item's start day in the display timezone. Long text MUST be made readable
  through wrapping, space adaptation or faithful concise wording without inventing facts or
  changing names, times or negations. If faithful adaptation cannot be established, show a
  neutral notice that a calendar item cannot be displayed fully, never misleading shortened
  wording or silently retained old text. This notice requires no family acknowledgment.
  Expiry is not a programme appointment; while powered, removal MUST complete by the
  resolved expiry, including during network outages (Story 3 scenarios 1–5).

- **FR-009**: The system MUST pick up valid appointment/message changes and manual
  removals through periodic updates, using a documented configurable cadence suited
  to a calendar prepared ahead of time and occasional family edits. Changes MUST appear
  when the next successful source-to-display cycle completes, subject to content validity
  and safe panel scheduling; there is no fixed delivery-time guarantee. Time spent waiting
  for scheduled source reads and device retrieval is part of this cycle. Automatic expiry
  and local-day invalidation MUST still meet FR-008 and FR-010 (SC-002).

- **FR-010**: Validity MUST be based on successful source validation rather than upload or
  download alone. While continuously powered, after at most two hours without
  validated current content, the device MUST replace programme/message with
  "Gegevens niet actueel" and "Vraag het even aan familie". It MAY retain day/date only
  when its local time is trustworthy. Every normal frame MUST include a small but legible
  "Geldig tot" date/time that never displaces the primary information. The validity
  deadline MUST NOT extend yesterday's programme past the local day boundary or a message
  past its explicit expiry (Story 4 scenario 2).

- **FR-011**: Network and power recovery MUST require no reader action. Once dependencies
  become available, the system MUST resume its configured automatic recovery and periodic
  updates and restore valid current content through a successful cycle. There is no fixed
  recovery-time guarantee; the unavailable-state and expiry rules still apply (SC-004).

- **FR-012**: Unsafe, incomplete, corrupt, or unsupported updates MUST be rejected without
  replacing the valid display. Transport MUST authenticate the content-serving endpoint;
  a failed identity check MUST NOT be bypassed to obtain content (SC-003).

- **FR-013**: Unchanged visible content MUST NOT cause a physical refresh; valid source
  freshness MUST still renew without relying on a redraw (Story 4 scenario 4).

- **FR-014**: Publicly retrievable content MUST contain only explicitly approved non-sensitive
  display text. A dedicated display-safe source and approved field selection MUST prevent
  automatic copying of descriptions, attendees, locations, account data, or secrets.
  Candidate content failing this policy MUST be withheld with a private diagnostic (SC-005).

- **FR-015**: The project MUST introduce no public access to the home server or additional
  infrastructure outside the constitutional architecture. Changes to layout, text style,
  and data selection MUST not require changes to the physical device's software while
  the agreed content contract remains supported (SC-006).

- **FR-016**: Maintenance evidence MUST record last successful source validation and
  publication and identify the content version concerned. Retrieval or display status
  MUST be explicitly unknown when no evidence exists; publication MUST never be labeled
  as proof of display. Automated device reporting is optional for this prototype (SC-007).

- **FR-017**: Placement readiness MUST require the physical readability, freshness,
  restart/reconnection, and publication-safety checks to pass, plus continuous power and
  a stable stand/enclosure. Missing hardware evidence MUST remain unverified (SC-001, 003–005).

### Key Entities *(include if feature involves data)*

- **Display Day**: Local date, weekday, timezone, and the interval defining today.

- **Display Appointment**: Approved short title, occurrence identity, start/end time,
  all-day status, and cancellation state; belongs to a display day when intervals overlap.

- **Family Message**: Calendar occurrence identity, source text, readable display text,
  effective time, resolved expiry, and editor authorization; expiry is not an appointment.

- **Display Edition**: Selected day/programme/message, content identity, successful source
  validation time, validity deadline, and normal or unavailable presentation state.

- **Maintenance Evidence**: Publication, retrieval, and refresh observations, each with
  time, edition identity, and a known/unknown outcome. Absence of evidence is not success.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At the actual chair-side viewing distance, the reader can identify weekday
  and the next displayed timed activity without touching the device in at least four of
  five calm observation opportunities. A family observer records distance, lighting,
  prompting, and outcomes; if observation is unavailable, suitability remains unverified.

- **SC-002**: Representative changes covering calendar addition/edit/cancellation and
  message replacement/removal appear after the next successful configured source-to-display
  cycle while still valid. Record the configured cadence and observed cycle completion;
  do not apply a fixed delivery-time threshold or imply frequent real-world family edits.
  Message expiry and day-boundary invalidation meet their separately defined deadlines.
  Today's content contains zero yesterday-only or tomorrow-only appointments.
  Separate capacity checks MUST confirm finished appointments remain when all fit,
  ongoing/upcoming items outrank finished items during overflow, and selected timed
  items remain chronologically ordered.
  Additional message checks MUST demonstrate automatic end-time repair and faithful
  adaptation of long text without family intervention, plus removal at resolved expiry
  while powered, including without connectivity. Include names, times and negations in
  the acceptance fixtures so that an attractive but incorrect summary fails acceptance.

- **SC-003**: Every case in a failure set covering interrupted content, corrupted content,
  rejected access, publication loss, offline reboot, and invalid local time avoids presenting
  invalid new content as current. While powered, all expired editions enter the agreed safe
  state within the two-hour source-validity limit. During an outage spanning local
  midnight, yesterday's programme expires at the day boundary; expired messages are
  removed at their explicit expiry even if the two-hour limit has not elapsed.

- **SC-004**: Three power-restoration trials and three connection-restoration trials all
  resume correct content through the configured automatic recovery and periodic update
  cycle after dependencies return, with zero reader actions. Record completion and the
  configured retry/cadence settings; do not impose a fixed recovery-time threshold.

- **SC-005**: Every published field in the acceptance dataset is approved for public
  disclosure. Synthetic private-field and unapproved-source cases publish zero restricted
  fields, and the home server remains inaccessible through any project-created public route.

- **SC-006**: A maintainer can change the arrangement and text size and add an approved
  content source without changing software on the physical display device, within the
  existing supported content capabilities.

- **SC-007**: For ten observed update attempts, maintenance evidence identifies the last
  validated/published edition correctly and makes zero unsupported claims that an edition
  was retrieved or displayed. Physical observations are kept distinct from publication.

## Assumptions

- This specification covers the first complete functional prototype. Safe unattended
  placement is a separate acceptance milestone within this scope; a static demo alone
  does not satisfy the feature. No implementation is authorized by this document itself.

- The two-hour validity limit and earlier local-day boundary for yesterday's programme
  are confirmed choices from the clarification session, not proposed defaults.

- Keeping finished appointments when they fit and prioritizing ongoing/upcoming items
  during overflow are confirmed choices. The detailed within-group overflow ordering
  in FR-006 remains a proposed deterministic default for planning.

- One shared calendar for all entries and automatic handling of normal input imperfections
  are confirmed. Explicit-end-only and separate-input proposals are superseded. Default
  message classification uses a case-insensitive `Bericht:` title prefix, removed from
  displayed wording; unmarked entries remain appointments. Multiple active messages use
  the most recently started occurrence, with occurrence ID as a deterministic tie-breaker.

- The intended workflow is a calendar prepared in advance with occasional family edits,
  not time-critical live messaging. Periodic update cadence is configurable, documented
  and assessed for fit with this use. The one-message limit and Europe/Amsterdam timezone
  remain proposed defaults, subject to validation; they are not measured hardware facts.

- The shared calendar is dedicated to display-safe content; authorized family members
  control it. Approval may be established for that source and allowed fields rather than
  requiring a separate approval click for each ordinary edit. The message source must
  provide equivalent authorization and disclosure controls.

- Existing connectivity, account access, calendar sharing, compatible purchased hardware,
  and a suitable power supply are dependencies to verify, not completed prerequisites.

- Actual panel revision/driver, content encoding, readable capacities,
  font sizes, and enclosure design belong to planning and physical validation. This spec
  does not turn the brief's format or library suggestions into binding choices.

- OTA, automated heartbeat reporting, custom family applications, historical browsing,
  weekly/monthly views, audio, reader interactions, and additional providers are outside
  this prototype. Family messages are informational, not emergency or medical instructions.
