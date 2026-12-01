---
phase: complete
progress: 6/6
principal_stated_goal: "Okay voor voorbeeldagenda naar PNG, wil je al een google calendar gedeelde kalender?"
iteration: 2
resumed_at: 2026-12-01T20:28:02.321Z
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

## Anti-criteria

- No account access, deployment or device tests occur in this local slice.
- No silent semantic shortening, external text service or family correction workflow.
- Existing hardware feasibility gates stay unverified; preview cannot close them.

## Test Strategy

| isc | type | check | threshold | tool | anchors_to |
|-----|------|-------|-----------|------|------------|
| ISC-1 | bash | CLI creates an 800 x 480 PNG | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-2 | bash | Fixture normalization is correct | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-3 | bash | Full words fit or an honest notice is used | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-4 | manual | Reference-based image acceptance | independent pass | View /tmp/dailymum-acceptance.png against design/agenda-concept-v2.png | literal |
| ISC-5 | bash | One-line header fits all weekdays | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |
| ISC-6 | bash | Palette and restricted red regions match the design | exit 0 | python3 -m unittest discover -s nas/tests -v | literal |

## Decisions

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

## Status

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
