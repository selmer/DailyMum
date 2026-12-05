# Data Model: Daily Default Photos

| Entity | Fields and ownership | Validation |
|---|---|---|
| Default collection | The existing `PhotoConfig.defaultFolder` Drive ID. The display name is `DailyMum Standaardfoto's`. | Direct parent must match the configured ID. The folder name is family-facing. |
| Photo approval | File-level `id`, `hash` and `destination`, or folder-level `folder` and `destination` in private publisher configuration. | The output ID must match. File approval requires the downloaded photo's SHA-256. Folder approval requires the configured direct parent and an unchanged Drive version across the download. |
| Daily default | Optional `dailyDefault` record in existing private `publisher.json`, with `date`, `fileId` and `sha256`. | `date` is a valid display-local Gregorian date in `YYYY-MM-DD` form, `fileId` uses the existing Drive ID format, and `sha256` is 64 lowercase hex characters. The existing state destination and Calendar binding scope the record. |
| Day photo | Existing optional Calendar snapshot attachment ID for that display date. | The current day-photo restrictions and approval checks apply. No daily-default state is recorded for it. |

Existing state without `dailyDefault` loads normally. Store at most one pin and no photo bytes or pixels. The pin contains private source identifiers and stays in the existing owner-only state. Treat malformed state according to the existing state validation and retry policy. Skipping validation and drawing again could let a second default reach the display.

## State Transitions

| Cycle condition | Default state | Output on a fresh edition |
|---|---|---|
| Eligible day photo | Preserve any pin | Day photo |
| Unchosen date, no eligible day photo, eligible default found | Reserve date and revision before upload | Selected default |
| Unchosen date and no eligible photo | Preserve prior state | Agenda without photo |
| Same date, pinned revision eligible | Preserve the pin | Pinned default |
| Same date, pinned revision ineligible | Preserve the pin | Agenda without photo |
| Later date, first eligible fallback needed | Replace earlier pin when reserving the new edition | New daily choice, which may repeat the same photo |
| Cycle date older than the stored date | Preserve the newer pin and suppress the default | Agenda without photo unless a day photo is eligible |

An unchosen date has no pin or a pin for an earlier date. Preview and initialization preserve the optional field and neither makes a default draw. A temporarily inaccessible pin can return the same date if the exact approved revision is eligible again.
