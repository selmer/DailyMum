# Photo Intake and Display Contract

## Family input and selection

| Input | Accepted form | Outcome |
|---|---|---|
| Day override | One non-cancelled, display-eligible, single-day all-day `Foto:` occurrence on the configured calendar with one supported Drive image attachment in the designated day-photo folder | Display the approved photo on that local day. Exclude the control occurrence from the appointment list. Ordinary event attachments are ignored. |
| Default | A supported direct child in the configured private default-photo folder | When the day override is absent or ineligible, use the daily selection among photos with destination-bound file or folder approval. |
| No eligible photo | Absent, ambiguous, unreadable, unsupported, or otherwise ineligible at both tiers | Publish a valid agenda edition with the photo area empty when Calendar validation succeeds. |

The NAS obtains a photo by validated Drive file ID from the configured private intake, using a distinct least-privilege reader. It checks folder membership, downloadability, size, content and approval before rendering. It never follows a Calendar-supplied arbitrary URL. Source files, filenames, metadata, input IDs and credentials are excluded from the shared edition. Default eligibility and day eligibility are evaluated afresh each cycle.

## Renderer and wire output

- 800 × 480 opaque output using the current exact black, white and red encoder colors. Dither the photo only within its upper-right region. Preserve proportions using an explicit crop or safe fit.
- Weekday and date occupy the upper left. The lower-left region accommodates three ordinary rows, including a representative two-line title, and the baseline overflow indication. The family message occupies a separate lower-right region. Its absence keeps the rest of the placement stable.
- Generate normal and programme-only renders independently from the same layout and snapshot. They are pixel-identical outside the message region. The safe frame carries only the baseline safe copy and no photo or calendar details.
- Preserve the [v1 transport contract](../../001-daily-agenda-display/contracts/display-bundle.md), including 288,256 bytes, plane polarity, SHA-256 integrity, existing deadlines and generic-safe behavior. Identical rendered pixels with new timing metadata must not cause a panel redraw.
- Message expiry clears only the message. At programme expiry, including local midnight or source staleness, the installed unit switches to generic-safe subject to the existing refresh admission rules.
