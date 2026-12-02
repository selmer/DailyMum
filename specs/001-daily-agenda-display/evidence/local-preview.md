# Local Preview Evidence — 2026-12-01

## Scope

The principal approved example-agenda-to-PNG while ESP32 and panel are unavailable.
No Google access, recurrence expansion, Drive publication, device firmware, deployment
or hardware/reader acceptance is claimed. Existing review checkboxes remain unchanged.

## Executed Commands

Latest typography revision: 42 px for the day sentence, 36 px for all remaining
visible text, and no validity footer. Both example PNGs were regenerated from
the fixture CLI. Thirteen tests pass, including the comparison that shows
the reported validity can change while the image pixels stay identical.
The timing of physical refresh remains unverified.

Latest color revision: both PNGs now use exactly white, black and preview red (#b02020).
Red marks the first separator and "Vandaag" only. All twelve tests pass, including a
color-plane regression that prevents gray antialiased body-text edges mapping to red.
Independent review viewed both updated PNGs and returned pass with no clipping/overlap;
the uniformly regular lowercase sentence is retained. Earlier monochrome observations
below describe the previous revision, not the current output.

From the repository root:

```sh
python3 -m unittest discover -s nas/tests -v
PYTHONPATH=nas/src python3 -m dailymum --input tests/fixtures/example-calendar.json --now 2026-12-01T09:00:00+01:00 --output output/today.png
PYTHONPATH=nas/src python3 -m dailymum --input tests/fixtures/long-calendar.json --now 2026-12-01T09:00:00+01:00 --output output/long-message.png
magick identify output/today.png output/long-message.png
git diff --check
```

Ten tests pass, covering the real subprocess CLI, PNG dimensions/mode, missing/invalid
end repair, explicit expiry, cancellation and local-day filtering, DST all-day boundaries,
finished retention, overflow priority, measured full-word wrapping and neutral fallback.
Tests were first observed failing because implementation did not exist, then passing.
Both PNGs are 800 x 480 with only black/white pixels; neither has a transparency layer.
The host provides Python 3.15 and Pillow 12.3.0; Python 3.12/container behavior is untested.

The standard fixture reports two displayed appointments, no overflow, one repaired end
and no text fallback. The long-message fixture reports one appointment and overflow;
its complete two-line message retains "niet", the name Papa and the time 14:00.
The preview source text is synthetic and the metadata report does not include raw text.

## Independent Acceptance

A fresh non-forked reviewer executed the same CLI into /tmp/dailymum-acceptance.png and
viewed it alongside design/agenda-concept-v2.png. Verdict: **pass**, confined to the local
example-agenda-to-PNG request. No visible clipping, overlap or missing reference content.

Reported differences: font rasterization/letter widths differ, weekday slightly taller,
date slightly wider, first divider about one pixel lower, minor text baseline differences,
and the validity footer smaller/farther right. The generated images were also viewed
in the primary session; those observations are not substituted for independent acceptance.

## Limits and Remaining Work

### Header Correction

Latest correction: the entire sentence uses regular 42 px with normal word spacing;
"dinsdag" has no separate size/weight emphasis. Both output PNGs were regenerated.
All eleven tests pass with identical header-run size/weight and normal spacing asserted
for all seven weekdays. Independent visual review of both PNGs returned pass, without
clipping or overlap. Earlier mixed-size/weight observations below are superseded.

Subsequent lowercase correction: the renderer uses lowercase weekday names. Both
output/today.png and output/long-message.png were regenerated and independently viewed;
verdict pass, with no clipping or overlap. Eleven tests pass, now including lowercase
wording for every weekday. These are actual updated PNGs, not only a textual proposal.

The principal rejected the spacing of the separate introductory phrase and weekday.
They now share one centered baseline, keeping the weekday visually dominant. A new
all-seven-weekday geometry test covers the missing condition; all eleven tests pass.
Independent CLI/image acceptance of /tmp/dailymum-one-line-acceptance.png returned pass
against the reference with the principal's one-line correction. No clipping was reported.
The date, programme and message retain their earlier positions. Physical acceptance
remains unperformed.

- The LifeOS acceptance-record check reports pass. The separate model-based ladder
  drift check could not run because its inference cache is read-only (EROFS); it is
  unavailable, not passed. No permissions or guard were weakened to bypass it.

- Text is wrapped without semantic rewriting. If full words cannot fit, a neutral notice
  is used. No automatic semantic summarizer is claimed.

- Font discovery uses installed Noto/DejaVu TrueType files or explicit environment paths;
  a portable Docker image and pinned bundled font licensing remain later tasks.

- A static PNG does not update itself at expiry; live scheduling and physical panel
  behavior remain entirely unverified. Reopening an old file does not renew its date.

- The CLI consumes already-expanded occurrence JSON, not a Google endpoint. Calendar
  creation/sharing and credentials are unnecessary for this slice and have not occurred.

- Original hardware/live integration tasks stay open. Only T001 and local T044–T046
  are complete. I1's ordering is corrected: T026 integrates before T027 recovery trials.
