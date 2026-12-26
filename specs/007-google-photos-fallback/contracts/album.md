# Private album contract

Operator interface for FR-001, FR-005 and FR-007.

## Configuration on the NAS

Keep the existing publisher configuration and Drive approvals intact. Add this optional top-level field to the private publisher.json in the existing read-only configuration mount.

```json
{
  "albumFile": "/run/dailymum/album.json"
}
```

The separate owner-only file contains one record. The example is deliberately unusable.

```json
{
  "shareUrl": "[REDACTED]",
  "approval": {
    "linkSha256": "<digest of exact approved link>",
    "albumKey": "<digest of stable album identity>",
    "destination": "<existing display file ID>",
    "includeFuturePhotos": true
  }
}
```

The operator supplies the link privately and separately accepts publication of current and future non-sensitive images to anyone holding the specified screen link. A local inspection mode in the standalone probe reads the file and reports only the two approval digests after validation. It never writes approval. Hash the exact UTF-8 URL string without trimming. Bind the album key to the provider's stable collection ID. A changed link, album or destination requires fresh approval.

Only accept the fixed path above, a regular owner-only file and a complete matching record. Re-read per edition, including in watch mode. Missing configuration means disabled. Malformed, unreadable or mismatched album data disables album intake alone. Keep existing publisher configuration and state validation strict. Removing the sidecar revokes use on the next cycle. Never put its content in Git, Compose, arguments, diagnostics or test captures.

## Synthetic trial interface

Each trial draws one random item from a complete, nonempty single page within the reader's existing resource limits. It checks full membership three times and downloads only the selected ID on the first and last reads using each listing's current media URL. The two byte digests must match within 15 seconds. The private report's `count` is the listing size and `items` describes only the sampled item. A non-decodable sample gives no evidence about the other entries. No second choice is made during a trial.

The separate `trial` mode accepts a synthetic fixture file path only. It uses no display credentials or production state. In an owner-only temporary report beside the fixture, record unique item counts, anonymous item and revision digests, page counts, listing byte totals, elapsed milliseconds and a coarse access result. Never include URLs, raw identities, captions or images. Compare reports locally and discard them after the trial. Standard output carries just the result. Keep this mode outside the runtime image.

## Read-only source

- Use HTTPS with normal certificate validation. Allow only reviewed Google Photos link and media hosts and permitted paths established by the trial. Reject userinfo, nonstandard ports, IP literals, private network targets and unreviewed redirects. Check every hop before following, limit redirects to three and never forward cookies, authorization headers or referrers.

- Accept bounded data only. Require a complete current listing for initial selection, unique stable album and item identities, unambiguous still-image types and a detectable end of pagination. Reject loops, partial results and unexpected formats. Set explicit listing byte and page limits from the trial before enabling. Never execute remote scripts.

- Use the existing JPEG and PNG size, dimension and decoding checks. Verify exact bytes by digest and recheck approval, membership and revision after download before emitting a candidate. If the source cannot tie the revision to those bytes, the trial fails. Never reuse yesterday's or a previous edition's proof.

- Return only a verified crop and private selection identity to the chooser, or no candidate. Report coarse reasons such as disabled, unavailable, deadline or ineligible. Suppress raw exceptions, links, private identifiers and metadata. No changes to the public display contract, source permissions or originals.
