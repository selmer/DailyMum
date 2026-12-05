# Research: Daily Default Photos

## Candidate discovery and random choice

**Decision**: For a date requiring its first fallback, uniformly shuffle the distinct IDs in the approval list for the active display destination and take the first that passes existing default-source checks. A small injectable draw gives deterministic fixtures for each candidate and lets production use `crypto.randomInt`.

**Rationale**: Eligibility already requires approval for the specific ID, exact bytes and destination. The current intake validates direct parent, MIME type, trash status, download capability, byte length, hash and image decoding. A uniform random permutation gives each currently eligible ID the same chance of appearing first, with at most one decoded candidate retained. Deduplicating IDs prevents multiple approved revisions from weighting the draw. Candidate eligibility is evaluated from current metadata and downloaded bytes. See [photo intake](../../nas/photo-intake.ts).

**Alternatives considered**: Listing and paginating the Drive folder returns IDs beyond the approval list and requires incomplete-search handling. Validating and retaining every image before drawing would load the whole collection on the first fallback. The prior two-result folder query rejects multi-photo folders.

## Stable identity, retry and display date

**Decision**: Pin the display-local date, selected file ID and exact approved digest in the private publisher state. Build the bundle and check known preconditions, then persist the choice with the sequence before attempting to publish. Retain the pin on uncertain upload or readback. Use the existing display-day boundaries and cycle timestamp, with a final existing expiry check before upload.

**Rationale**: The state directory already persists across container restarts. The publisher serializes CLI invocations with `flock`, and the state writer fsyncs a private temporary file and atomically renames it. A remote write can succeed before a timeout or readback failure. Saving the pin first gives every retry a consistent candidate. A single latest-date pin is sufficient if older cycle dates cannot draw or overwrite it. Keep the record while a day photo takes priority or the selected default is temporarily unavailable. See [publisher](../../nas/publisher.ts), [display-day bounds](../../nas/display-bundle.ts), and [Compose state mount](../../deploy/compose.yaml).

**Alternatives considered**: A process-local choice disappears after restart. A date seed applied to a changing list can choose a second photo on the same day. A separate state file or database adds another write boundary alongside the existing sequence reservation.

## Folder continuity and rollout

**Decision**: Rename the existing folder by ID via the authorized folder administrator. The publisher and its read-only photo reader continue using the same configured folder ID. Verify ID, permissions and existing approval before and after the name change. Keep the old image, output binding and state available for the cutover. If the current display date already showed a legacy default, arrange the first multi-photo selection for the next local date. The legacy publisher rejects a default folder with multiple supported children, so document rollback behaviour before adding the second live file.

**Rationale**: Drive represents folders as file resources. It exposes metadata updates by file ID and parent membership by parent ID. Existing intake and approval validation are ID based. Evidence from a synthetic rename-and-add trial supports the design. Production identity, access and continuity require separate readback during authorized rollout. See [Drive files.update](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/update), [Drive file metadata](https://developers.google.com/workspace/drive/api/reference/rest/v3/files) and [the existing intake evidence](../002-expand-agenda-photo/evidence/photo-intake.md).

**Alternatives considered**: A replacement folder would require changing the configured ID, re-establishing access and moving or copying photos. The in-place rename keeps the current file identities and approval tuples.
