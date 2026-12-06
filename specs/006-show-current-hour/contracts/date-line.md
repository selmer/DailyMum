# Contract: Date Line and Edition

| Surface | Expected behavior |
|---|---|
| Date row | One line such as `10 september 2026, 09 uur`, at x=35 and baseline y=187 in the 800 × 480 renderer, with black regular 33 px type and a fitting width of 461 px. Keep clear of the photo beginning at x=508. |
| Normal and programme-only frames | Identical date-line pixels for the same edition. The date row is the only allowed pixel change relative to a feature-off baseline using the same instant and inputs. |
| Time zone | `Europe/Amsterdam` and two-digit 24-hour display. At local midnight use the new date and `00 uur` together. The repeated local hour keeps the same label. |
| Bundle | Retain the v1 envelope, 288,256-byte size, three frame digests, palette, sequence rules, and the existing message, programme and day-boundary deadlines. The safe frame remains pixel-identical. |
| Receiver | Read the normal Drive destination using the existing fetch and validation path. Apply the existing rest and expiry rules. A new sequence with unchanged selected kind and frame pixels adds no time-only redraw. |

Use the native raster at both photo states to check placement. Verify physical readability and refresh completion separately from bundle inspection.
