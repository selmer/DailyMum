# Contract: NAS Photo Selection and Publication

## Inputs and eligibility

- The existing Calendar photo input supplies at most one day candidate. Selection uses the same display day as Calendar bounds and the v1 edition, anchored by the cycle start time.

- Use the dedicated read-only photo reader for metadata and media requests. Assess day and default candidates against their respective exact configured parent IDs. Require an untrashed, downloadable JPEG or PNG of a supported size, byte length matching metadata and successful conversion into display pixels. Eligibility requires exact destination-bound SHA-256 approval or destination-bound folder approval. With folder approval, recheck parent membership and version after download. Never download media after metadata has disproved eligibility.

## Selection

1. Return the eligible day photo first and preserve any default pin.
2. With no eligible day photo and a pin for this date, revalidate only the pinned file and digest. Return its pixels if eligible. Otherwise return no photo and preserve the pin even if another default is available.
3. If the date is newer than the stored date or there is no pin, iterate distinct eligible candidate IDs in uniform random order. Read the complete paginated default folder list when it has destination-bound approval. The first candidate that satisfies the default checks is the proposed daily choice. If none qualify, return no photo and leave the date unchosen. An older date cannot overwrite a more recent pin.

Only the selected photo's raster enters the bundle. Keep source IDs, hashes, approval data and folder metadata out of the bundle and service logs. No photo when inputs fail still permits publishing a fresh agenda from a valid Calendar snapshot.

## Publication boundary

Use the existing lock on the private state directory for the whole worker action. Build and validate the bundle before reserving the proposed pin with its sequence in the existing atomic state write. The pin must be durable before any outgoing edition write. A known render or expiry failure before reservation can retry selection. A reservation followed by an ambiguous upload or failed readback keeps its pin so the next edition for that date can only show the same default. Recheck the existing expiry guard immediately before upload. A failed state write must prevent the edition upload.

## Drive and display compatibility

The folder is renamed in place by an authorized administrator. The configured folder ID, ACLs, source IDs, approval tuple and read-only reader remain applicable. The existing destination ID, v1 payload, deadlines, device fetch path and unchanged-raster handling continue to apply. The family workflow uses `DailyMum Standaardfoto's` and the existing day-photo and approval instructions.
