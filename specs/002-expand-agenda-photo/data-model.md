# Data Model: DailyMum Photo and Programme

| Entity | Fields | Validation and relation |
|---|---|---|
| Display day | Local date, timezone, start and exclusive end | Reuse the current Amsterdam display-day calculation. The Calendar all-day occurrence covers dates from its start to its exclusive end. The `Foto:` convention accepts one local day. |
| Programme snapshot | Source validation time, day, appointments, optional message | Reuse existing cancellation, privacy and ordering rules. A `Foto:` control occurrence is excluded from programme rows regardless of attachment validity. A Calendar read failure retains the existing no-renewal behavior. |
| Photo candidate | Kind (`day` or `default`), Drive file ID, intake membership, content identity | A day candidate comes from exactly one valid all-day `Foto:` occurrence and exactly one image attachment. A default is the sole supported image in its configured fallback folder. Pronounced ambiguity at either tier yields no candidate at that tier. |
| Photo approval | File ID, SHA-256 of source bytes, approved display destination | A distinct affirmative act authorizes the exact bytes for the link-readable output. Replacement bytes require separate approval. Keep the private approval record on the NAS. |
| Selected photo | Source kind, validated asset, effective edition day | Choose eligible day, eligible default or no photo. Enforce the configured folder boundary and content limits before rendering. Keep source details out of the bundle and ordinary logs. |
| Display edition | Existing sequence, validation/issue times, day bounds and two deadlines, three frame digests | The normal frame contains valid message and photo when applicable. The programme-only frame retains the same date, programme and photo, with the message region cleared. Generic-safe contains neither personal content nor today's date. |

## Transitions

- Removing a day item or its attachment makes the next validated edition select the default, if one is eligible. Emptying the default folder then yields a photo-free edition.
- A blocked, malformed, ambiguous or unreadable photo falls through from day to default to no photo. It never refreshes the lifetime of an older image on its own.
- A complete Calendar failure does not produce a new valid edition. Active content follows existing message, source-age and day deadlines.
