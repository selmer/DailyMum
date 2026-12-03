# Validation Quickstart

## Local baseline and candidate

From the repository root, use the existing Bun, Python/Pillow, fonts and ImageMagick prerequisites in the [NAS README](../../nas/README.md).

```bash
bun test nas/tests
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=nas/src python3 -m unittest discover -s nas/tests -v
```

The same commands will run the feature assertions once implemented. To validate the new geometry, render synthetic 0/2/3/4-appointment cases with and without a message and photo. Include a long weekday and date, a two-line appointment title, a portrait and a landscape photo. Check the four regions against the supplied reference, the three ink colors, order, overflow and text fit. Decode both personal-content frames and compare pixels outside the message region. Decode generic-safe and verify it contains no personal content. Check the installed receiver's v1 size, hashes and deadline decisions.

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
