# Live Drive Test Intake Evidence

2026-12-04. With the principal's approval, created an isolated private Google Drive test folder. It contains two photo intake folders, an outside-folder control image, and a synthetic v1 display bundle. All files are generated fixtures.

| Probe | Result |
|---|---|
| Direct folder membership | Authenticated Drive queries returned exactly one expected image in each intake folder. The outside control sits under the trial root, outside both intake folders. |
| Upload integrity | Google Drive's file sizes and MD5 checksums matched the local fixtures and the 288,256-byte output bundle. |
| Source privacy | Drive returned owner-only permissions for all four uploaded files. Cookie-free requests to the direct Drive download route returned HTML for all four instead of media bytes. The day-photo route was confirmed to redirect to the Google sign-in page. |
| Dedicated reader | Verified with the separate OAuth grant. It matched the designated account, discovered each fixture through its parent folder and returned the expected source SHA-256. The outside control and output both returned HTTP 404. A same-name write attempt returned HTTP 403. |
| Calendar attachment | Verified by an authenticated GET of the exact test event. Google returned its all-day dates and one `image/png` attachment with the expected Drive identity. The DailyMum projection selected it without adding the marker to the programme. |
| Display retrieval | The generated 288,256-byte synthetic bundle replaced the same private test Drive file and its checksum matched on readback. The installed display retains the existing agenda route. Device retrieval and refresh remain unverified. |

The test files remain private. The live Drive source adapter selected the day photo with a day candidate, the default without one, and no photo for a different output ID. The Calendar request was restricted to the supplied synthetic test event. Only synthetic programme text was added to the test bundle. No Calendar entries, live display output or hardware configuration were changed in this run. Physical checks retain their separate evidence requirements.

Later on 2026-12-04, authenticated permission readback found the designated test
account on both intake folders with the `writer` role. That exceeds the required
`reader` role. The trial root, outside-folder control image and synthetic output
remained owner-only in the same readback.

A subsequent authenticated readback confirmed the designated test account now
has `reader` on both intake folders. The outside control remained owner-only.

## 2026-12-05 production intake

Two dedicated production intake folders were created under an owner-only
parent. Drive readback verified owner access and one designated reader on
each child. The Kermit container refreshed its separate Drive read-only
grant and verified both folder capabilities directly. It could list both
folders and could not add files. The grant file is private at mode 0600.

The existing publisher received the folder bindings and an empty approval
list. The configuration comparison confirmed that only the optional
`photo` object changed. The same ordinary Drive destination received the
first verified publication after restart. A photo is eligible only after
the exact source bytes are approved for the link-accessible display.

The worker verified sequences `1796458520` and `1796458823` 303 seconds
apart. Independent Drive reads confirmed the normal raster was unchanged
from before photo intake was enabled and the photo position contained no
pixels. There are no approved production photos yet.

## 2026-12-05 first approved default photo

The principal explicitly approved the uploaded default photo for the
existing link-accessible display edition. Kermit bound the approval to the
exact source bytes and the existing destination. No permission was changed
on the source file, and an anonymous download did not return the original.

An independent readback of ordinary edition `1796458979` matched the expected
approved photo pixels throughout the photo region. The ESP32 reported the same
normal frame hash and completed the refresh at 09:24:06 CET.
