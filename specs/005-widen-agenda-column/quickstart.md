# Quickstart: Verify the Wider Agenda Column

## Local validation after implementation

Run from the repository root with Bun and the current renderer dependencies. Use the deployment fonts from [the NAS Dockerfile](../../nas/Dockerfile). The paths below apply when the same DejaVu Sans fonts are installed locally.

```bash
export DAILYMUM_FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
export DAILYMUM_BOLD_FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
TZ=UTC bun test nas/tests/agenda-photo.test.ts nas/tests/display-bundle.test.ts nas/tests/calendar-publication.test.ts nas/tests/publisher.test.ts
```

The suite already exercises the agenda-photo renderer and normal publisher path with synthetic data. Extend its fixtures and expectations for the cases below. Capture the proposed local 800 × 480 output at native size for comparison with [the reference](reference.png).

| Probe | Expected result |
|---|---|
| Title geometry and time labels | SVG and raster show x=132 and 32 px title text, at least 330 px of fitting width, and readable timed and all-day labels without title overlap. Covers SC-001. |
| Reference titles and long-title fixture | `Samen koffie drinken`, `Je dochter komt op bezoek` and `Avondeten` use 1, 2 and 1 lines. The specified 40-character title fits in a separate two-line fixture. Covers SC-002. |
| Shared line, overwide word and overflow | A second title that needs two lines and a single overwide word trigger the expected fallback in separate cases. Four eligible events with one wrapped title preserve three times and the Dutch overflow notice. Covers SC-003. |
| Message, photo and bundle | The reference message uses no more than three lines. Compare upper pixels against the matching pre-change render and verify the photo-state comparison changes only its rectangle. Check message-only changes against the new divider and run the existing three-frame and expiry regressions. Covers SC-004. |

## Installed-panel validation

During an authorized trial, compare the rendered edition at the usual reading distance using SC-005. Include a wrapped title, record the viewing conditions and count the five observations. At least four successful observations are required to record readability as verified. Local pixels, upload readback and completed panel refresh do not measure reading performance.
