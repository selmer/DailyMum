# Data Model: Daily Agenda Display

## Configuration

One display profile: timezone Europe/Amsterdam, approved calendar ID, app-owned message
sheet ID/range, app-owned Drive output ID, disclosure-approved fields, layout version,
capacity limits, poll intervals, measured panel timing budget and redirect-host allowlist.
Keep account IDs and download address private. Credentials are separate mounted files.
Settings are validated at startup; no default access to primary calendar or arbitrary sheets.
NAS and device intervals are independent configuration values, initially 300 seconds each.
These schedule periodic work, not an edit-delivery guarantee. A due poll does not reset
source validation or validity. Attempt initial reads/retrieval automatically when ready;
bounded retries must not starve local expiry transitions.

## Layout Profile

Fields: layout_version, reference_asset, canvas_width/height, appointment_capacity,
font identities/sizes, text-region bounds, glyph support and overflow-indicator allocation.
Candidate v2 uses an 800 x 480 canvas and two appointment rows; layout is NAS-owned.
Text must satisfy both any character ceiling and measured pixel fit. A changed layout
invalidates cached rasters, not the firmware contract while dimensions/encoding stay supported.
See [screen-layout.md](contracts/screen-layout.md) for geometry and acceptance.

## Display Day

Fields: local_date (ISO date), timezone (IANA identifier), start_utc and end_utc.
Compute both boundaries from local dates, not start + 24 hours. An appointment overlaps
today iff start < end_utc and end > start_utc. All-day end dates are exclusive.

## Display Appointment

Private identity: configured calendar ID + occurrence event ID. Recurring originals
also retain originalStartTime for cancellation/exception fixtures. Fields: approved
short_title, start/end instants or local all-day dates, all_day, cancelled, source_updated.
Never copy attendees, description, location, organizer, links or private event IDs into
public payloads. Validate allowed text and pixel fit; refuse invalid visible titles.

Derived state: all-day, ongoing, upcoming or finished. Cancelled instances are absent.
When all fit, retain finished appointments until day end. On overflow select all-day,
ongoing, upcoming by start, then most recently finished. Render selected timed rows
chronologically. Resolve equal times by occurrence ID privately for reproducibility.
If all-day items alone overflow, order by normalized title then private ID; indicate overflow.

## Family Message

One row: text, effective_at, expires_at, input_revision (hash of input cells), status.
Dates are explicit local date/time plus offset where needed for a DST ambiguity.
Reject missing end, end <= effective time, ambiguous/nonexistent local times, unsupported
text or over-capacity text. Empty text intentionally removes the message regardless of
old time cells. A populated row with invalid fields is not equivalent to a successful empty read.
State: empty -> scheduled -> active -> expired; edit/removal may occur at any state.
On invalid edit, publish no replacement message and expose private diagnostic; do not
silently continue the previous wording as if approved. If the source read itself fails,
last-valid content remains bounded by its original deadline and source-age limit.
Family can collaboratively edit one row; latest complete valid row observed wins.
No message history, queue, or automatic conflict winner is introduced.

## Source Snapshot

Fields: source ID privately, last_successful_validation_at, input_revision and read_status.
Set validation time only after a complete authorized source read and validation.
Rate-limit errors, partial pagination, cached display downloads and upload success cannot
advance this time. For a combined normal bundle use the oldest validation time of its
included sources. This conservative policy may clear the whole frame if one source fails.

## Display Edition

Fields: durable increasing sequence, issued_at, source_validated_at, display-day start/end,
normal_not_after, programme_not_after, three frame SHA-256 digests, layout version privately.
Frame bodies are normal, programme-without-message, and generic-safe.

Programme deadline = min(render horizon, local midnight, included-source age limit).
Render horizon initially <= successful validation + 7200 seconds. Reusing an existing
raster never extends its printed deadline. Normal deadline additionally respects message
expiry when a message is present. If none is present, normal and programme pixels/deadlines
are identical. Generic-safe is date-free, contains no message/programme and can persist.
Use a new sequence for changed envelope metadata, even when pixel digests are unchanged.
Persist sequence atomically before publication; one publisher holds an exclusive local lock.

## Device State

BOOT_SAFE -> TIME_READY -> CANDIDATE_VALIDATED -> NORMAL -> PROGRAMME_ONLY -> SAFE.
Downloads run alongside the deadline scheduler; network timeouts cannot block expiry.
Invalid candidates leave the active edition unchanged. Reboot without trustworthy time
selects SAFE rather than replaying a possibly expired normal edition. Persisted clock
values alone do not establish current time. Use synchronized wall time plus monotonic
elapsed time; treat backwards jumps or excessive clock uncertainty as invalid.

Activating a candidate is atomic only after complete header/body validation. Admit each
normal transition only if its fallback refresh can complete before deadline while obeying
measured minimum spacing. If necessary select PROGRAMME_ONLY or SAFE directly; do not
briefly show a message too close to expiry. A BUSY timeout records failure, not success.

## Maintenance Evidence

Fields: timestamp, component, operation, edition sequence, result, reason code, pixel
digest prefix when useful, duration, and optional observed refresh completion.
NAS publication, device retrieval and physical display observation are distinct events.
No device acknowledgement path is introduced in v1; NAS retrieval/display state remains
unknown unless corroborated by authorized serial/physical evidence. Store only bounded
non-content diagnostics; no tokens, personal text, source IDs or bearer-like links in logs.
