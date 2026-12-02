# Candidate Screen Layout v2

**Status**: Planning baseline derived from the supplied visual reference, not final
physical approval. Source: [agenda-concept-v2.svg](../../../design/agenda-concept-v2.svg).
The PNG sibling is a preview; implementation renders with Pillow on the NAS.

## Canvas and Regions

Logical canvas: 800 x 480, white background, black body text. The first separator and
the "Vandaag" heading use a restrained red accent (#b02020 in previews); all other type
and the message separator remain black. Only these three colors occur in the PNG palette.
These accents indicate structure, not urgency; wording remains understandable without color.
Use a pinned licensed font matched to the reference, with actual glyph metrics determining
fit. No browser controls, interaction or decorative images.

| Region | Reference geometry | Content |
|--------|--------------------|---------|
| Day header | Combined sentence centered x=400, baseline y=100; date baseline y=159 | Entire sentence regular 42 px with normal word spacing; date 36 px |
| First separator | x=28..772, y=193 | Red 2 px rule |
| Programme label | x=32, baseline y=240 | Vandaag, red bold 36 px; overflow label regular 36 px |
| Two agenda rows | Baselines y=298/359; time x=32, timed title x=174 | Time bold and title regular, 36 px; all-day titles allow room for their label |
| Message separator | x=28..772, y=393 | Black 2 px rule |
| Family message | Center x=400, baseline y=440 | 36 px; one reference line |

Coordinates describe the editable candidate; they do not prove readability at the actual
chair-side distance. Example text is synthetic. Dates follow the configured local day.
The principal's 2026-12-01 correction supersedes the reference's separate introductory
and weekday lines: "Vandaag is het dinsdag" is one centered sentence sharing a baseline.
Weekday names use lowercase, following the principal's subsequent correction.
Its measured width must fit all seven Dutch weekdays. Every word has identical size and
normal weight: the weekday receives no separate emphasis, per the principal's correction.

## Capacity and Text Fit

Start with two appointment rows. Select overflow using FR-006 and reserve a readable
"Meer afspraken vandaag" indication within the programme region, for example beside
the section label when its measured width permits. Final placement must not collide
with appointments or message. Never omit overflow or reduce the established physical
reading size merely to add rows.

Long text is normalized, wrapped and faithfully concised automatically; there is no
family-facing character limit or requirement to rewrite it. If two readable message lines
are needed, use a predefined variant retaining the header and first appointment baseline,
omitting the second appointment with the normal overflow indication, separator y=322,
and message baselines y=370/412. This variant never shrinks the established text size.
If faithful fit remains impossible, use the neutral notice in the family input contract. A blank message leaves its reserved region
empty; it does not move the header or appointment columns. Final safe capacity is established
through physical validation before placement.

## Normal and Degraded States

Normal and programme-only frames retain the same date/programme geometry; the latter
omits the message. Validity is tracked internally and has no visible footer.
The generic-safe frame uses the same calm style with only the unavailable wording
required by FR-010, without expired date, appointments or personal message. Deadline
transitions are independent of polling.

## Acceptance Basis

Reference comparison covers fixed positions, hierarchy and text fit, including maximum
accepted titles, no appointments, no message and overflow. Physical acceptance separately
covers panel size, viewing distance, lighting, refresh behavior and reader observation
under SC-001. A matching SVG or preview cannot close those checks.
