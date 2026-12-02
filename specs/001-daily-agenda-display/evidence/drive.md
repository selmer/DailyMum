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
file from one workstation. G1 remains open for the ESP32 and for additional cases
such as resource-key links, redirect validation and stale or partial responses.
The NAS OAuth path, actual bundle validation and physical refresh were not exercised.
