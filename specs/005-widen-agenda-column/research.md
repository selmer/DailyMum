# Research: Wider Agenda Column

## Widen the lower column and match the heading

**Decision**: Move the title start from x=142 to x=132 and the divider from x=445 to x=475. Keep 13 px between the title measurement edge and the divider. Reuse 32 px for the programme heading and titles. Keep the existing bold timed labels, all-day label and title baselines.

**Rationale**: The extra 40 px increases the title width from 290 px to 330 px. At 32 px, the renderer's measurement of `Samen koffie drinken` is 301 px and `Je dochter komt op bezoek` is 384 px. The first fits on one line and the second still wraps. The test preview shows both next to their own times. See [the renderer](../../nas/agenda-layout.ts) and [the preview reference](reference.png).

**Alternatives considered**: Shrinking the font alone leaves 290 px, which still wraps the 301 px sample. Widening alone to 330 px at 36 px still wraps the measured 339 px sample. A fixed character cap would not represent glyph widths or word boundaries. A layout that shifts with photo availability would make the agenda positions variable.

## Keep the message readable and preserve the display contract

**Decision**: Move the complete lower message group right with the divider, align its box to the existing right edge, and use 260 px for wrapping at the existing 36 px. Keep width measuring, line allocation and fallback logic in the current renderer. Keep the upper area and the programme-only/safe contracts in their established positions and format.

**Rationale**: The example message still takes three lines at 260 px. Some other messages may wrap earlier, so retain the existing four-line budget and honest fallback when the new width cannot contain them. The current bundle already carries separate normal, programme-only and safe frames and their deadlines. The narrow change stays on the NAS. See [the current composer](../../nas/agenda-layout.ts) and [the bundle builder](../../nas/display-bundle.ts).

**Alternatives considered**: Shrinking the message would affect a second reading area. Unifying this work with the legacy preview or changing the display format would expand the feature beyond the proposed edition.

## Compare pixels and observe reading separately

**Decision**: Use the current SVG-capture and pixel tests to prove text, placement and column stability. Compare the upper area against the same pre-change synthetic fixture in both photo states. Verify the physical readability separately using SC-005.

**Rationale**: Two raster checks with different photo states establish in-frame placement without conflating optical and panel behavior. The [existing screen evidence](../002-expand-agenda-photo/evidence/panel-photo.md#readability-acceptance) distinguishes digital samples and device activity from chair-side readability. The new font-size choice needs its own observation.
