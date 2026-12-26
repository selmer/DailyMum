# Album access review — 2026-12-26

Read-only testing was authorized for one supplied test album. No approval covers changing its contents, resetting its link, reading a family album or publishing.

| Candidate | Decision |
| --- | --- |
| photos.google.com | [Directives](https://photos.google.com/robots.txt) exclude /album/, /photo/, /shared and /sharing. The separate /share/ page returned 200 with noindex. No indexing performed. |
| photos.app.goo.gl and lh3.googleusercontent.com | Both robots.txt checks returned HTTP 400. [RFC 9309 §2.3.1.3](https://www.rfc-editor.org/rfc/rfc9309.html#section-2.3.1.3) treats these instructions as unavailable. The explicitly supplied link returned one 302 to the reviewed share path. Media reads were limited to direct HTTPS responses without further redirects. |
| Other hosts, login, private calls | Reject. No automatic redirect following or authorization forwarding. |

[Google terms](https://policies.google.com/terms?hl=en) require respecting machine-readable restrictions. This limited test does not establish permission for unattended production access.

The [community example](https://github.com/simonmiddleton/download-google-photos/blob/main/download_google_photos_album.py) relies on an undocumented continuation call for additional pages. Its first-page image URLs alone cannot establish completeness or exact revision membership. [Library API changes](https://developers.google.com/photos/support/updates) removed the shared album operations.

## Read-only sample

The trial program read one page with three distinct IDs, a matching observed count and an empty continuation field. The initial renderer hit ImageMagick cache limits on two JPEGs. Both sizes reproduced locally with generated solid images. Requesting JPEG subsampling during the trial fixed both with unchanged memory limits and no change to default Drive decoding.

The final trial took 11,591 ms within the 15-second ceiling. All three original JPEGs yielded 274 × 184 crops twice with matching byte digests. Three listing reads agreed on membership. No source was changed or published. The NAS suite passed 28 tests with 1,387 assertions across seven files.

T003 and T005 remain partial. The parser rejects continuation tokens. A single observed page cannot establish pagination behavior, source version guarantees, removal latency or rejection after link reset. The trial caps are provisional. T006 is on hold. Keep Drive unchanged.

## T029 follow-up — 2026-12-26

**Decision — stop before integration.** The previous 11,591 ms success did not demonstrate repeatable timing. Fresh reads without cache reuse hit the unchanged 15-second deadline on the authorized three-item sample. No new successful trial report or approval was produced.

| Probe | Result |
| --- | --- |
| Same ID, different JPEG on final read | The previous probe returned success. The regression now rejects the change without a report. |
| Simulated removal, link reset, unexpected continuation | Each failed closed on the last read. These responses were injected into the actual single-page parser. No live source changes were made. |
| Synthetic size boundary | 16 eligible entries completed. 17 or a continuation stopped before any media request. The separate paginated JSON fixture does not establish a Google continuation route. |
| Live, three full downloads per image | Deadline abort observed at 15,004 ms. |
| Live, final implementation | Two byte samples around an intermediate membership check. Deadline abort observed at 15,003 ms. HTTP success alone does not establish complete, identical, decodable bytes. |
| Regression suite | 30 NAS tests passed with 1,397 assertions across seven files. |

T029 remains open. The next design must demonstrate bounded reads under the original time limit, complete enumeration on permitted routes and fresh evidence after real removal, replacement and sharing reset. Read-only consent does not authorize those mutations. T006 and downstream integration remain on hold.

## One-photo timing trial

Three independent runs used a random permutation of the three test indices to cover each distinct item once. Each run checked the whole listing three times and downloaded one item twice. Each pair decoded and matched by byte digest. The runs took 4,054 ms, 5,274 ms and 11,522 ms against the original 15,000 ms budget. Temporary reports were discarded. These measurements do not guarantee future latency.

The NAS suite passed 31 tests with 1,420 assertions. Synthetic tests cover first, middle and last selections from 16 entries, reordered listings and changed media URLs. The earlier full-collection timings are historical. The single-page and live withdrawal limitations still apply.

## Release decision

The owner requested deployment and explicitly approved the designated album's current and future eligible photos for the existing display destination. No permission to change source content or reset sharing was granted. Keep all identifiers in private configuration only.

The approval portion of T006 is satisfied. Its independent evidence requirement remains open. T029 still lacks a permitted complete multi-page read and live withdrawal evidence on a separately authorized disposable fixture. The trial is excluded from the runtime image, and the publisher still selects only Drive photos. Do not mark the release complete.

## Complete single-page lists above 16 entries

The former 16-item cutoff rejected a complete 17-entry fixture before the draw. After removing that obsolete full-download limit, the same trial selected the final item of 17 and the first, middle and final items of 256. Each draw fetched the chosen image exactly twice. Empty, inconsistent and continued pages made zero media requests. The existing byte, time and parser resource limits still apply. The full NAS suite passed 31 tests and 1,423 assertions.

The owner authorized creating and modifying a separate temporary Google Photos album with synthetic images only. The only connected test profile reached Google sign-in. No disposable album was created and no live sharing settings or photos were changed. T029 and T006 remain open.

## Live withdrawal trial

On 2026-12-26 the owner supplied a separate disposable album and changed it between independent unauthenticated reads. The reader used the original test link and disabled cache reuse. Only anonymous counts and timings are recorded here.

| State | First fresh observation after owner confirmation |
| --- | --- |
| Initial | Three distinct items on one complete page. The first item decoded twice with equal byte digests in 3,592 ms. |
| Selected item removed | Two items in the same album. Both original survivors remained, and the selected ID was absent. |
| Different item added | Three items. Exactly one new ID, the two survivors and no return of the removed ID. A separate read confirmed the same ordered IDs and the new item decoded twice with equal digests in 3,119 ms. |
| Sharing disabled | The old short link redirected once, then the share page returned HTTP 404. The reader rejected access before any media request. |

This tests live changes between reads, not propagation time from the exact instant of the edit, same-ID byte replacement, or a deployed device. No production state changed. The withdrawal portion of T005 and T029 is evidenced. The existing multi-page requirement remains open.

## Approved scope for release

The owner subsequently approved deployment for complete single-response lists and deferred multi-page retrieval. The earlier hold is resolved for this scope only. A nonempty continuation, a missing or inconsistent count, duplicate IDs, an unknown shape or an exhausted resource budget makes the album unavailable. The Drive reserve applies to an open date only. No incomplete page supplies a candidate. The one-photo trial and live withdrawal observations above cover the approved access trial. Real multi-page retrieval remains unsupported.
