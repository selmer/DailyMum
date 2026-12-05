# Quickstart: Validate Daily Default Photos

## Local validation after implementation

From the repository root, use Bun and the same ImageMagick, Python/Pillow and fonts as the current test environment. Keep all inputs synthetic. Use the existing fixture image directory and worker mocks for Calendar and Drive. Each scenario needs a new owner-only temporary state directory, except the refresh and restart checks, which reuse the same directory.

```bash
bun test nas/tests/agenda-photo.test.ts nas/tests/publisher.test.ts nas/tests/calendar-publication.test.ts nas/tests/display-bundle.test.ts
```

The command runs current regressions and will include the feature scenarios as they are added. Use distinct synthetic photo-region digests and decode actual worker-produced bundles. Compare the photo region separately from agenda, message and freshness data.

| Probe | Steps and expected result | Coverage |
|---|---|---|
| Renamed folder and approvals | Keep the synthetic folder ID, change the name in the fixture, and add another separately approved candidate. Prove both the original and the addition can be selected. Check all five family instructions against the workflow. | FR-001, FR-006, SC-005, ISC-31 |
| First draw and midnight | Control the draw so each of three approved defaults is selected in an independent fixture. Include duplicate approvals, wrong-destination approval and an ineligible fourth candidate. Advance across midnight in Amsterdam with a clock separate from the host timezone. Verify one new draw and permit a repeated image. Check that a backwards clock correction cannot replace a newer pin. | FR-003, FR-005, SC-002, ISC-32 |
| Same day and restart | Publish three times with agenda changes, add an eligible default, then restart against the same directory. Check one default identity and inspect the pin. Also run preview against the same state and verify it preserves the pin. | FR-003, SC-001, ISC-32 |
| Interrupted publish | Let an upload reach the synthetic destination before its response or readback fails. Restart and verify the pin already exists and the retry uses the same photo with a new sequence. Force a failed state write and verify zero edition uploads. | FR-003, ISC-32 |
| Day override and clear | Publish a default, add a valid day photo, then clear it. Confirm the original default returns and every edition shows at most one photo. Also start a date with a day photo and verify the first default is picked only after clearing it. | FR-002, SC-003, ISC-33 |
| Safe fallback and recovery | Exercise an empty pool, unreadable image, unapproved image, moved file and newly approved different bytes at the pinned ID. Confirm the agenda stays usable and no second default appears that date. Restore the exact approved revision and confirm it returns. Verify private identifiers are absent from output. | FR-004, FR-005, SC-004, ISC-34 |

## Authorized rollout evidence

Capture the existing folder ID, parent, ACLs and reader capability and the original photo's existing approval. Capture the ordinary production route's latest verified output, sequence and matching device refresh when reachable. Keep raw source identifiers and approvals in the existing private setup. At an authorized cutover, rename the same folder and independently verify the before-and-after invariants. Add or use a second real photo only after its existing publication approval is established.

Verify successive ordinary-cycle output readbacks and matching completed device refreshes for changed rasters. Verify the first eligible default after local midnight and its stability within that date. Record the device evidence separately from publisher readback. For rollback, retain the previous image and existing output binding and state. If multiple supported files are already in the folder, the previous publisher may show the agenda without a fallback until the folder again matches its single-photo rule. Record the expected rollback display before enabling multiple real candidates.
