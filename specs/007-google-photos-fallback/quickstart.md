# Validation guide

Run from the repository root with Bun, ImageMagick 7, the existing NAS fonts, librsvg and the project's Python environment. The probe and album tests below are planned interfaces. They do not exist at planning time.

## Baseline

Use synthetic fixtures and mocked Calendar and Drive. Keep credentials and production state outside the test environment.

```bash
bun test nas/tests/agenda-photo.test.ts nas/tests/publisher.test.ts nas/tests/calendar-publication.test.ts nas/tests/display-bundle.test.ts
```

Record frame dimensions, unchanged agenda regions, freshness deadlines and elapsed cycle time. Repeat these tests after integration with album configuration omitted.

## Access trial

The current one-photo timing trial covers a single complete page. Expect two media requests for the same selected ID, even after reordering. Compare its digest across successful runs only when the item identity matches. To measure all fixture items, run the probe separately for each index using the injected draw. A continuation or count mismatch stops this trial before downloads. The broader acceptance conditions below remain outstanding.

1. Use a separately authorized, already link-shared test album with recognizable synthetic images, a video and enough items for multiple pages. Check provider terms and machine-readable rules for each required host and route before automated reads. Stop if permission is unclear. Never expand permissions for this test.

2. Prepare an isolated directory and an owner-only file containing just the shareUrl field from the [contract](contracts/album.md). Supply it privately outside shell history. The probe has no publisher state or upload credentials.

```bash
trial_dir=$(mktemp -d)
chmod 700 "$trial_dir"
install -m 600 /dev/null "$trial_dir/album.json"
```

3. After populating the private file, use the planned read-only inspection command. It accepts a file path only. Keep digests inside the private environment.

```bash
bun nas/album-probe.ts inspect "$trial_dir/album.json"
bun nas/album-probe.ts trial "$trial_dir/album.json"
```

4. Repeat the synthetic trial command and compare its private reports against the known collection across repeat reads, additions, reordering and a restart. Confirm the last page is reachable and only eligible stills qualify. Record elapsed time, listing sizes and page count. Freeze tested limits. Over-limit collections must fail closed.

5. With permission for the disposable fixture, have its owner remove the selected item, replace it, and finally reset sharing. Repeat the synthetic trial immediately after each change. Even with an old media URL still usable, the next read must reject withdrawn content and the old link after reset. Check with an independent fresh session. Retain only sanitized results.

**Stop** if any route is disallowed, enumeration is incomplete, identity or revision is unstable, withdrawal lags, a login or private operation is required, or complete verification cannot finish inside the photo budget. Keep Drive unchanged. A passing trial still requires approval before integration.

## Acceptance after implementation

```bash
bun test nas/tests/album-source.test.ts nas/tests/album-selection.test.ts nas/tests/agenda-photo.test.ts nas/tests/publisher.test.ts nas/tests/display-bundle.test.ts
```

Use a new private state directory per case except when testing continuity. Compare decoded display bundles from the mock destination with known unique crops. Inspect private state separately.

| Coverage | Experiment and expected observation |
| --- | --- |
| SC-001 | Run all eight calendar, album and Drive availability combinations. Check the first eligible source in that order. Include failed Drive reader authorization with a working album and an ordinary attachment. |
| SC-002 | Ten updates across additions, override, clear, restart and ambiguous upload retain one default. Assert zero uploads on failed state write. Exercise a legacy Drive choice and clock rollback. |
| SC-003 | Force each distinct eligible item to win a fresh draw, including a late-page contribution. Check Amsterdam midnight across both daylight-saving transitions. |
| SC-004 | Test missing, empty, corrupt, slow and revoked inputs. Delay each competing source to either side of the deadline including slow decoding. A timely Drive choice sticks. Two misses leave the date open. Verify the changed appointment, message expiry, no extra timeout and no late writes. Compare normal watch cadence to the baseline including work before sleep. |
| SC-005 | Change approval, destination, membership and bytes during reads. Reject invalid redirects, truncated listings and oversized media. Check zero unauthorized pixels and zero source details in output and logs. Verify no source writes. Recover only the exact pinned revision. |

For watch timing use a fake monotonic clock. With album intake configured and each successful cycle shorter than the interval, ten consecutive starts must be exactly one configured interval apart despite variable album delays. Force an overrun and verify missed starts are skipped. Compare failure retries and no-album timing with the existing worker.

## Separately authorized rollout

Capture current sequence, destination, timing and installed screen baseline. Use the existing private mount and an explicitly approved album. Match two ordinary Drive readbacks to scheduled editions, then verify changed pixels on the actual device separately. Check the first new local date. Keep hardware results open without a matching refresh.

To disable intake, withdraw the sidecar and check the next fresh edition. An album choice already made suppresses replacement until the next display day. Follow [state compatibility](data-model.md#compatibility) before any binary downgrade.
