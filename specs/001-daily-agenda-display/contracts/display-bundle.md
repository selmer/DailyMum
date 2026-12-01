# Display Bundle Contract v1

**Status**: Proposed producer/consumer contract; not yet implemented or hardware-proven.
Only the designated Drive blob is link-readable. Content-Type application/octet-stream.
No compression, text, URLs, credentials, calendar IDs, or variable-length metadata.

## Layout

Fixed 256-byte header followed by three 96,000-byte frames: total **288,256 bytes**.
Integers are unsigned little-endian. Times are Unix UTC seconds, never local timestamps.
Byte ranges below are zero-based; length is in bytes. Validate before allocating or drawing.

| Offset | Length | Field / required value |
|--------|--------|------------------------|
| 0 | 8 | ASCII magic DMUMEP01 |
| 8 | 2 | version = 1 |
| 10 | 2 | header_length = 256 |
| 12 | 2 | width = 800 |
| 14 | 2 | height = 480 |
| 16 | 1 | frame_count = 3 |
| 17 | 1 | plane_count = 2 |
| 18 | 2 | flags = 0 |
| 20 | 4 | body_length = 288000 |
| 24 | 8 | sequence |
| 32 | 8 | source_validated_at |
| 40 | 8 | issued_at |
| 48 | 8 | normal_not_after |
| 56 | 8 | programme_not_after |
| 64 | 32 | SHA-256 of normal frame |
| 96 | 32 | SHA-256 of programme-only frame |
| 128 | 32 | SHA-256 of generic-safe frame |
| 160 | 8 | display_day_start |
| 168 | 8 | display_day_end |
| 176 | 48 | reserved, all zero |
| 224 | 32 | SHA-256 of header bytes 0..223 |

Each frame is black plane (48,000 bytes), then red plane (48,000 bytes).
Rows run top-to-bottom, pixels left-to-right, 100 bytes per row, MSB first.
Bit 1 means ink in that plane; both bits 0 means white. Both bits 1 is invalid.
The panel adapter converts this logical polarity to the identified controller's polarity.
No padding between rows, planes or frames. Golden color/bit-order fixtures are mandatory.
Normal starts at offset 256; programme-only at 96256; generic-safe at 192256.

## Validation and Activation

Reject incorrect magic/version/length/dimensions, nonzero reserved fields, extra or missing
bytes, invalid plane overlap, or any digest mismatch. Check integer arithmetic bounds.
Require source_validated_at <= issued_at <= trusted_now + measured clock tolerance;
programme_not_after <= source_validated_at + 7200 and <= display_day_end;
normal_not_after <= programme_not_after. Normal may not outlive its message expiry,
which the producer encodes through normal_not_after. Both normal deadlines must match
their corresponding visible "Geldig tot" footer. Day end must be after day start.

An old candidate can supply safe fallback bytes but cannot reactivate expired content.
Ignore lower sequences while a newer one is active; a reused sequence with different
header/body hashes is invalid. No automatic sequence reset to accept cached old content.
After reboot with no trusted time, do not activate personal content regardless of sequence.
Hashes detect corruption and mixing; they are not signatures or authorization. TLS
authenticates Google endpoints; access control on the writer's account remains essential.

Stream to an inactive flash file when image hashes differ. Validate the entire candidate
before atomic activation. For identical frame hashes, stream/discard body while validating
its digests and update envelope metadata in RAM; avoid needless flash writes on heartbeat.
Persist only new raster sets and necessary bounded state. Never erase the active set
until a candidate has fully passed validation. Provision enough space for two full sets
plus filesystem overhead; probe wear/heap/partitions before integration.

## Display Selection and Deadlines

Before normal_not_after, choose normal only if time is trusted and transition admission
passes. Before programme_not_after after normal expiry, choose programme-only.
At programme expiry, invalid time, or unusable state, choose generic-safe.
Generic-safe contains only "Gegevens niet actueel" / "Vraag het even aan familie";
no date, appointments, personal message or validity claim. A NAS-generated copy bundled
with the firmware is the cold-boot fallback; validated later bundles may replace it.

The deadline is the time expired text must be physically gone, not when refresh starts.
Use a measured refresh budget plus clock margin and enforce minimum physical refresh
spacing. Account for the next fallback before admitting a new image. If transitions
cannot both fit, skip normal, skip programme-only, or enter SAFE early; never extend
the family end time. Test short-lived messages explicitly. Failed/BUSY-stuck hardware
cannot be claimed to meet this contract; it fails placement readiness.

## Stable Pixels and Source Freshness

source_validated_at can advance after a successful read while image bytes and printed
deadlines remain unchanged. It cannot extend normal_not_after or programme_not_after
without changing the corresponding footer pixels. Producer re-renders the horizon when
under 20 minutes remain or actual content/layout changes. Device compares selected frame
hashes, not whole-file hash, to decide whether to redraw. Record manufacturer-required
maintenance refresh separately; it is not content-change polling.

## HTTPS and Cache Contract

Start from the configured returned webContentLink including required resource key.
Allow only HTTPS with hostname/certificate validation at every hop. Redirect limit 5;
hosts must match a narrowly tested Google-host allowlist, not arbitrary supplied URLs.
Use a maintained CA bundle; never disable validation to bootstrap time.
Bound header size, total bytes, redirects and 45-second transfer deadline. Reject login
HTML or interstitials by binary validation even if status is 200. No cookies, OAuth,
API key or human interaction may be required on the device. Honor retry limits without
blocking scheduled safe-state transitions.

Same-ID A/B propagation, response cache behavior and resource-key handling require real
device probes. Request cache revalidation where supported, but never trust request headers
as proof of fresh content. Old downloads do not change source_validated_at or expiry.
If the Google path cannot satisfy these rules, G1 fails and dependent work stops.
