# Quickstart: Verify the Current Hour

## Local checks after implementation

Use Bun, ImageMagick, librsvg and the regular DejaVu Sans font from [the NAS image](../../nas/Dockerfile). Run from the repository root. Set the path to the exact renderer font if it differs on the host.

```bash
export DAILYMUM_FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
test -r "$DAILYMUM_FONT" || exit 1
TZ=UTC bun test nas/tests/agenda-photo.test.ts nas/tests/display-bundle.test.ts

work=$(mktemp -d)
for minute in 05 59; do
  TZ=UTC bun nas/display-bundle.ts tests/fixtures/example-calendar.json \
    "2026-09-10T09:${minute}:00+02:00" "$((10#$minute))" "$work/${minute}.bundle" --agenda-photo
done
TZ=UTC bun nas/display-bundle.ts tests/fixtures/example-calendar.json \
  2026-09-10T10:00:00+02:00 60 "$work/next-hour.bundle" --agenda-photo
```

The example bundles should have equal visible-frame digests between 09:05 and 09:59, then new regular-frame digests at 10:00. The sequence and header can differ while the pixels match. Decode the two regular frames and check that the only hour-driven change is inside the date line.

| Probe | Expected evidence |
|---|---|
| Date and hour fit | Exercise all date and hour strings for the representative year, capture the widest one on the native raster with and without a photo, and verify the weekday and lower layout are preserved. |
| Local boundaries | Check `23 uur` to `00 uur` across midnight, `01 uur` to `03 uur` at the spring change, and `02 uur` on both sides of the autumn change. Run the same epoch cases from a non-Amsterdam host timezone. |
| Format and deadline parity | At one fixed instant, compare the pre-change and candidate v1 header timestamps and safe frames. Run a message expiry case and confirm the programme-only frame carries the same date line. |

## Installed-panel checks

- On the authorized route, record the configured normal publisher and panel poll intervals. With stable synthetic appointments and a fixed photo, observe two ordinary hour boundaries. Include a poll phase that narrowly misses the first new-hour edition. Timestamp successful publication and independent Drive readback, then correlate the accepted frame digest with ESP32 refresh start and completion. Check the 12-minute target from boundary to completed visible update, the 180-second rest between refreshes during uninterrupted operation, and the same-hour refresh count.
- Observe a mid-hour message change and a stale-data recovery separately. Record the existing warning and the recovered current hour. Verify the widest date line from the usual seat on the installed panel. Report any unavailable physical observations as unverified.
