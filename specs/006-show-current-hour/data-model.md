# Data Model: Show the Current Hour

| Entity | Fields or basis | Invariants |
|---|---|---|
| Edition snapshot | Existing instant, Amsterdam display day and current agenda data | Date, weekday and hour resolve from the same instant, independently of host time zone. |
| Date-line text | Full Dutch date followed by a comma, one space and the local two-digit hour with `uur` | `00 uur` through `23 uur`. One line at the same position in both photo states. |
| Edition frame | Existing normal, programme-only and safe frames, digests and deadlines | The two regular frames share the date line. The safe frame carries the existing warning. |
| Display selection | Existing selected frame kind, digest, sequence, deadline and refresh timing | Equal selected kind and digest skip a physical refresh. A different eligible frame uses the ordinary rest and expiry checks. |

The hour is derived, so it requires no new record, configuration or published header field. A new hour yields a new label on the next fresh edition. During an outage, an existing edition follows its original deadlines, then gives way to the existing fallback. Recovery uses the fresh snapshot's hour.
