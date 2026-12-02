# Drive transport probe

The workstation part of G1 passed on 2026-12-01 at approximately 23:56 CET.
The test used one explicitly link-shared Drive file containing only synthetic bytes.
Both payloads were 288,256 bytes, matching the planned bundle size. They were
transport fixtures, without the display bundle's application header or frame data.

| Step | Evidence |
|---|---|
| Before replacement | Anonymous HTTPS GET returned HTTP 200, 288,256 bytes, SHA-256 `fefca02c958d7e9a2d833d11335feba20bc6f82a2b1e5a9ac1efce90d57de4f0` (fixture B). |
| Replacement | The Drive connector replaced the bytes with fixture A and returned the same Drive ID. |
| After replacement | Three consecutive anonymous GETs to the identical URL returned HTTP 200 and matched fixture A byte for byte, SHA-256 `8e2774a9ae240366511db640166fcb68b3df943dded14dfc583cbb34797d2e87`. |

The workstation used curl with its config disabled, without cookies, API keys or
authorization headers, and restricted the request and any redirects to HTTPS.
The tested URL shape was `https://drive.usercontent.google.com/download?id=<file-id>&export=download`.
Observed responses had no redirects and used `application/octet-stream`.
The final response advertised `Cache-Control: private, max-age=0`.
The first request after replacement already returned the new bytes. The exact
propagation interval was not measured.

This establishes same-ID replacement and anonymous retrieval for one synthetic
file from one workstation. The next sections record the ESP32 results. G1 still
has additional cases such as resource-key links, redirect validation and stale
or partial responses.
The NAS OAuth path, actual bundle validation and physical refresh were not exercised.

## ESP32 first download, 2026-12-02

The USB trace reported primary Wi-Fi connected at 18:38:10 CET. At 18:38:20 CET
it reported fixture A, 288,256 bytes, the exact A SHA-256 above, 5,528 ms for the
HTTPS download, and 246,128 bytes of free heap after the transfer. Host curl also
returned HTTP 200 with the expected bytes and digest. Fixture B was reconstructed
locally and matched the previously recorded B SHA-256 exactly.

The connector's automatic approval review declined the in-place B upload because
changing the existing file was not explicitly authorized for the current test.
The file remained on A in that attempt.

The original file reference was missing from the local setup. It is now stored
in the Git-ignored `output/drive-probe.file-id` with mode 0600. A useful setup
check for future fixtures is to read back that local reference and verify it
identifies the created file before ending the creation task.

## ESP32 same-ID replacement and restore, 2026-12-02

| Time (CET) | System | Result |
|---|---|---|
| 18:43:02 | ESP32 | A matched its SHA-256, 288,256 bytes in 4,654 ms. |
| 18:43:06 | Drive | Authorized replacement with B acknowledged on the same ID. Anonymous workstation readback matched B byte-for-byte. |
| 18:44:06 | ESP32 | B matched its SHA-256, 288,256 bytes in 4,603 ms. The same probe exited successfully after observing both. |
| 18:44:15 | Drive | A restored on the same ID. Anonymous workstation readback matched A byte-for-byte. |

The ESP32 observed B on its first subsequent poll, about 60 seconds after Drive
acknowledged the write. This measures the update as seen by this polling run.
It does not measure Drive's exact propagation latency. An earlier session
rejected a partial body, and the complete session is the one recorded above.
This bench result does not verify application bundle validation or physical display updates.
