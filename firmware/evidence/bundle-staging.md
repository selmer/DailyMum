# Bundle staging bench probe — 2026-12-02

The receiver reuses the expiry probe's v1 envelope checks. It streams one
candidate through a fixed buffer, validates payloads by SHA-256 without
palettes overlapping, reads a changed candidate back from LittleFS, then
atomically renames it over the active path. Identical frames are verified
without updating the on-disk bundle. The probe leaves the panel idle.

The first flash reproduced a loop-task stack-canary panic during the storage
self-test. The read buffers were moved out of the stack and the corrected
firmware was built and uploaded with all four flash hashes verified.

```text
PASS: valid staged replacement activated on the real device
ACTIVE sequence=2 normal_sha256=822fc0260fd5e607b9e11744fd935ea05c5012b3bacdb65a88468442490fde1b
PASS: corrupt, interrupted, older and expired candidates rejected; heartbeat stayed in RAM
ACTIVE sequence=2 normal_sha256=822fc0260fd5e607b9e11744fd935ea05c5012b3bacdb65a88468442490fde1b
DONE: staged flash readback verified
PASS: primary Wi-Fi connected
REJECT: invalid or expired v1 header
ACTIVE sequence=2 normal_sha256=822fc0260fd5e607b9e11744fd935ea05c5012b3bacdb65a88468442490fde1b
DONE: bundle poll finished
```

The final four lines came from the existing anonymous Google Drive fixture.
It was a raw transport fixture rather than a v1 display bundle, and the active
flash readback remained unchanged. A valid synthetic Drive payload was built
locally at `output/drive-v1-candidate.bundle` for the follow-up test. No Drive
write occurred in this run. Receive-to-panel integration remains a later step.

## Valid same-link activation

After explicit authorization, the original anonymous download was checked
byte-for-byte before replacing it with the synthetic v1 candidate. The candidate
was 288,256 bytes with SHA-256
`7c88a7db30350b768fbb32a0e8afb5319f0adbecc9e94a59007ae7527d0ce37e`.
Drive acknowledged the update at 19:42:22 CET with the original file ID, and
the anonymous workstation readback matched the candidate byte-for-byte.

```text
19:42:46 PASS: primary Wi-Fi connected
19:42:53 PASS: staged Drive bundle activated
19:42:53 ACTIVE sequence=1796236804 normal_sha256=bc2b8d2cdb3e976435ed9f26f1f9012529bf5ac8c0396a531c48becea86fe9e5
19:42:53 DONE: bundle poll finished
```

The active flash digest matched the candidate's normal-frame digest. The
receiver checks all three frame hashes before activation and at flash readback.
Drive acknowledged restoring the original raw fixture at 19:43:03 CET, and the
anonymous readback matched the original bytes with SHA-256
`8e2774a9ae240366511db640166fcb68b3df943dded14dfc583cbb34797d2e87`.
This verifies receipt and activation. The receiver did not refresh the panel.
