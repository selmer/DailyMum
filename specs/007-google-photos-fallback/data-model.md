# Daily choice and publication state

## Records

| Record | Lifetime | Fields and invariants |
| --- | --- | --- |
| Album approval | Private sidecar | One link, link digest, collection digest, destination and explicit future-content approval under the [contract](contracts/album.md). |
| Candidate | One cycle in memory | Source, stable identity, exact byte digest, verified crop and completion time. Never persist URLs, source files, album listings or metadata in worker state. |
| Drive default | Existing private state | Preserve the untagged dailyDefault object with date, fileId and sha256. Existing Drive membership and approval checks remain mandatory. |
| Album default | Same private state | Tagged dailyDefault with source equal to album, date, albumKey, itemKey, destination and sha256. Keys are digests of stable source identities. Reject mixed shapes and unknown tags. |

Dates are real calendar dates in YYYY-MM-DD form for Europe/Amsterdam. Digests are lowercase SHA-256 hex. Validate the existing calendar and destination binding before use. Corrupt state follows the current publisher failure path. Never silently clear a damaged selection.

## Decision for each fresh calendar snapshot

1. Retain the stored choice while an eligible calendar photo is displayed. The override does not initiate a default draw.

2. A future selection date suppresses default selection after a clock reversal. An earlier date opens a new choice. An equal date allows only the exact stored source, item and revision. If verification fails, display no default and preserve the record. Recovery can restore that same choice.

3. On an open date, deduplicate candidates per source and sample without replacement using the existing random draw. Skip unusable media. Each eligible item, including one on the last page, must have a chance. An incomplete album listing cannot supply a choice.

4. Only candidates fully verified before the single deadline count. Resolve calendar first, then the pinned choice if present, otherwise album before Drive. A ready Drive candidate survives a late album. Two late sources leave the date open. Discard losing and late results without any state writes.

5. Only the publisher commits the winning new default with the sequence before upload. Preserve it across ambiguous uploads, retries, restarts and previews. A failed state write permits no upload.

## Compatibility

Changing or disabling the album does not release today's choice. Removing the sidecar works with the new reader even while an album record exists. Older binaries require the legacy shape. Keep the compatible reader until a later date has a valid Drive record before downgrading. Never restore an older sequence or delete state to force a new choice.
