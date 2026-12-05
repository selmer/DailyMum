# Validation Quickstart

## Local baseline and candidate

From the repository root, use the existing Bun, Python/Pillow, fonts and ImageMagick prerequisites in the [NAS README](../../nas/README.md).

```bash
bun test nas/tests
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=nas/src python3 -m unittest discover -s nas/tests -v
bun nas/display-bundle.ts tests/fixtures/agenda-photo/appointments.json \
  2026-12-01T10:00:00+01:00 7 output/agenda-photo.bundle \
  --agenda-photo tests/fixtures/agenda-photo/landscape.png
```

The Bun suite includes synthetic 0/2/3/4-appointment cases, the two-line title, and portrait and landscape assets. Its bundle checks cover plane hashes, the message region and v1 size. The CLI writes a fixed-time fixture bundle for offline inspection. The installed receiver requires a current, separately authorized fixture edition and physical acceptance.

## Private Google source probe

With separate approval, use a synthetic Calendar item and two synthetic source files in a private test intake. Verify the Calendar read exposes the intended attachment ID, the dedicated reader can fetch newly added intake files, an outside file and a write both fail, and anonymous access to the source fails. Record result and account boundary without retaining credentials or source identifiers in evidence. A failed or unavailable probe leaves live photo intake unverified.

## Installed-panel validation

| Scenario | Expected observation |
|---|---|
| Day image, default and clear | Approved default appears without a day item. A valid day item overrides it. Removing the day item restores default. Emptying the fallback returns to agenda-only. |
| Invalid sources | Unapproved, missing, duplicate or corrupted day input falls back. With no valid default, a fresh agenda is still displayed without a photo. |
| Expiry and unchanged pixels | During message expiry, the photo and programme remain. At local midnight or source expiry, personal pixels clear within existing physical timing rules. Repeated identical pixels do not cause a redraw. |
| Readability | Compare the four regions with the reference on the 800 × 480 panel and capture SC-001 evidence at the intended viewing distance. Keep publisher, device and physical observation evidence distinct. |

Use the existing [hardware runtime guidance](../../firmware/README.md#combined-network-and-panel-runtime-probe) and [baseline fault checks](../001-daily-agenda-display/quickstart.md#4-expiry-power-and-connection-tests). A locally generated bundle or successful upload is distinct from observed panel acceptance.

For a repeat of the [isolated device trial](evidence/panel-photo.md#live-photo-trial-criteria),
read the exact synthetic Calendar control item and the two designated Drive
folders. Bind each source approval to the expected SHA-256 and the separate
test output. Confirm the full private output readback before serving it to the
test device. Compare the published sequence and frame digest with its serial
refresh completion, respecting the panel's minimum spacing. Record a
publisher-only deadline check at local midnight separately from a real-time
device check at a shortened fixture deadline.
