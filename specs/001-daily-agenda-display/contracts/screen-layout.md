# Candidate Screen Layout v2

**Status**: Planning baseline derived from the supplied visual reference, not final
physical approval. Source: [agenda-concept-v2.svg](../../../design/agenda-concept-v2.svg).
The PNG sibling is a preview; implementation renders with Pillow on the NAS.

## Canvas and Regions

Logical canvas: 800 x 480, white background, black type/rules. Red is available only for
important meaning; this candidate needs no red accent for an ordinary section heading.
Use a pinned licensed font matched to the reference, with actual glyph metrics determining
fit. No browser controls, interaction or decorative images.

| Region | Reference geometry | Content |
|--------|--------------------|---------|
| Day header | Center x=400; baselines y=46/114/159 | Intro 30 px, weekday bold 64 px, full date 36 px |
| First separator | x=28..772, y=193 | Black 2 px rule |
| Programme label | x=32, baseline y=240 | Vandaag, bold 28 px |
| Two agenda rows | Baselines y=298/359; time x=32, title x=174 | Time bold and title regular, 36 px |
| Message separator | x=28..772, y=393 | Black 2 px rule |
| Family message | Center x=400, baseline y=440 | 30 px; one reference line |
| Validity footer | Right edge x=772, baseline y=468 | 14 px secondary text |

Coordinates describe the editable candidate; they do not prove readability at the actual
chair-side distance. Example text is synthetic. Dates follow the configured local day.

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
omits the message and carries its own truthful validity footer.
The generic-safe frame uses the same calm style with only the unavailable wording
required by FR-010, without expired date, appointments or personal message. Deadline
transitions are independent of polling.

## Acceptance Basis

Reference comparison covers fixed positions, hierarchy and text fit, including maximum
accepted titles, no appointments, no message and overflow. Physical acceptance separately
covers panel size, viewing distance, lighting, refresh behavior and reader observation
under SC-001. A matching SVG or preview cannot close those checks.
