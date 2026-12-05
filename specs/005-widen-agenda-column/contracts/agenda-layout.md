# Contract: Agenda Layout and Display Edition

Pixel positions are measured in the existing 800 × 480 coordinate system and reflect the typography measured on Kermit.

| Region | Coordinates and type |
|---|---|
| Upper area | Rows 0–220 retain the same date and photo placement for the same input. The optional photo remains in x=508–781, y=20–203. |
| Lower divider | Vertical rule at x=478 from y=231 to y=462. |
| Programme heading and labels | Heading remains at 32 px. Timed and all-day labels begin at x=27 and use bold 32 px and 20 px, respectively, with horizontal scaling to 86%. Their raster leaves at least 17 clear pixels before the title start on Kermit. |
| Appointment titles | Start x=132, 342 px fitting width, 32 px type. Preserve the first baseline at y=319 and existing 41 px line advance. Preserve the overflow baseline at y=473. |
| Message column | Heading at x=544 and speech icon shifted 30 px right. Box at x=492, y=302, width 285 and height 154. Body begins at x=499 with 268 px fitting width, unchanged 36 px type and existing line spacing. |

## Output checks

- For the same fixture, adding or clearing the photo changes pixels only within the upper photo rectangle. With the photo state held constant, changing only the layout leaves rows 0–220 identical to the pre-change renderer.

- Overflow and wrapping preserve the three selected time labels and the correct entry order. Inspect the complete rendered row and the measured gutter, including for `Hele dag`.

- In decoded normal and programme-only renders, message-only changed bits appear below the upper region and right of the divider. Neither frame draws in the other column.

- The v1 edition retains 288,256 bytes with three 96,000-byte frames, disjoint black/red planes, the existing frame hashes and the existing expiry fields. Use the same input to verify safe-frame parity and unchanged expiry semantics.
