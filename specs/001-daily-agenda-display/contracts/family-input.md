# Family Input Contract

**Status**: Proposed existing-tool workflow. Nothing has been created or shared.

## Programme Calendar

One private, dedicated shared calendar contains only display-approved appointment titles.
Family editors use ordinary calendar controls. Only title and occurrence start/end/all-day
state enter the normalized display model. Description, attendees, location and organizer
are neither display text nor logging material. Never fall back to the primary calendar.
Calendar source and allowed title content need owner approval before any public publication.

Use daily bounded recurring-instance queries with pagination. Ignore cancelled instances.
Events with unavailable/invalid titles or no readable short title are rejected privately;
do not silently omit a relevant appointment and then claim an empty successful programme.

## Message Sheet

Propose one app-created spreadsheet, private to the owner and selected family editors.
The worker has drive.file access because the app created it, not broad spreadsheet access.
Enable Sheets API during explicitly authorized setup. No public sharing of this sheet.

One input row on tab Bericht:

| Cell | Label | Semantics |
|------|-------|-----------|
| A2 | Bericht | Plain Dutch message; empty means intentional removal |
| B2 | Vanaf | Explicit local effective date/time |
| C2 | Tot | Mandatory explicitly entered local end date/time, no default |
| D2 | Status | Worker-owned private validation status and last check time |

Read A2:C2 as one range with values.get; write only D2. Prefer plain-text date fields
using YYYY-MM-DD HH:mm, with explicit UTC offset for an ambiguous DST hour. An entirely
missing start or end for a populated message is invalid; end must be later than start.
Protect headings/status and add native validation where available. Application validation
remains authoritative: ordinary spreadsheet saving cannot be prevented by the NAS worker.
The status reports acceptance/rejection, not successful delivery to the physical display.

Initial proposed message limit is 80 characters, subject to stricter measured pixel fit.
Unsupported glyphs or overflow produce "Niet geplaatst: korter bericht nodig" in D2;
missing expiry produces "Niet geplaatst: vul een eindtijd in". No silent truncation.
Family edits within one row are collaborative; the next complete valid row wins.
Use one read result and its content hash, never combine text from one read with another's end.

Invalid populated input omits the message and marks D2 rejected; programme may continue.
An API failure preserves no illusion of new approval: previous valid content remains
bounded by its existing expiry and source-age limit. Empty A2 removes the message on
the next healthy update regardless of leftover time cells. A message's expiry is not a
programme item and is never displayed as an appointment time.

## Privacy and Maintenance

Approval of the source and allowed field meaning is a human prerequisite, not an automatic
classifier's claim that arbitrary text is non-sensitive. A title/text allowlist prevents
private fields leaking, but cannot prove every family-entered sentence safe. Document
the public-link boundary prominently for editors. Publish only after explicit source/content
approval; synthetic data is used until then.

The NAS requires no listening port or public callback. Maintenance uses private config,
local logs and existing Tailscale access. OAuth tokens and links stay out of logs and Git.
Only the designated binary output file can be made anyone-reader. File/sheet provisioning,
permissions, OAuth consent and deployment are separate actions requiring the applicable
authorization; this contract does not perform them.
