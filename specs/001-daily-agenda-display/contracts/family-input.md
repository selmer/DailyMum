# Family Input Contract

**Status**: Revised design: one shared Google Calendar, automatic input handling.
No application or account configuration has been implemented by this document.

## Shared Calendar

Family edits one private, display-approved shared calendar using ordinary calendar controls.
Saving an item is submission. There is no separate input surface, status-cell monitoring,
publish button or required repair workflow. Only approved title and occurrence times
enter the display model; descriptions, attendees, locations and account identifiers stay private.

Unmarked items are appointments. The default case-insensitive title prefix `Bericht:`
identifies a family message and is stripped from display text. A saved occurrence provides
one coherent item revision; do not combine title from one revision with times from another.
Use the same bounded daily occurrence query, pagination and cancellation rules for both types.
A missing prefix does not lose an entry: it remains a normal appointment.

## Automatic Normalization

Honor a supplied usable end. For missing/unspecified end or end <= start, use the next
local midnight after the item's local start date. All-day date ranges use their normal
exclusive end. When the start is date-only, local midnight is its effective start.
Resolve a repeated local time using its supplied offset, otherwise the earlier occurrence;
move a nonexistent local time to the first valid time after the gap. These are deterministic
fallbacks, not claims about the author's intent. They do not modify the source calendar.

Past items do not reappear after expiry. No fresh download renews the original end.
If several messages are active, select the latest start, then stable occurrence ID.
Deleting/cancelling a message removes it at the next successful periodic update.

## Text That Fits Without Family Repair

Normalize whitespace and unsupported typography, wrap at word boundaries, then use a
documented compact layout or faithful concise wording. Preserve who/what/when, numbers,
names and negations. Never make type unreadably small, cut essential meaning mid-word,
invent information, or turn "niet" into an affirmative. Do not send private text to a new
external service. Text adaptation belongs on the NAS and its method must pass anchored
synthetic meaning-preservation checks before being considered reliable.

If text still cannot be faithfully represented, display the neutral notice "Er staat een
lang bericht in de agenda" (or "Een afspraak past niet volledig") without inventing its
content. This is an honest degraded display, not a request that family inspect a log.
A notice inherits the source item's expiry. Empty message content clears its message;
an unreadable appointment title uses a neutral appointment notice rather than a false
"Vandaag geen afspraken" claim. Private diagnostics can help maintenance but are not
the normal family workflow.

## Privacy and Failures

Source/content approval remains a prerequisite to public-link publication. Automatic
normalization is not authority to disclose private fields. Authentication failure, an
unreadable source, corrupt downloads and unsafe transport remain failures; their existing
freshness and security rules are unchanged. Input repair must not manufacture a successful
calendar read.

Only the output blob can be made anyone-reader. The source calendar stays private.
Use read-only Calendar access and per-file Drive access; no calendar writeback, extra
input API or public NAS endpoint is required. Credentials and download links stay out
of logs/Git. Deployment and sharing changes retain their separate authorization boundaries.
