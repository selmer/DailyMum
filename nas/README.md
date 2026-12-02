# DailyMum local preview

This first slice reads synthetic, already-expanded Google-Calendar-shaped occurrences
from JSON and produces a black/white/red 800 x 480 palette PNG, with restrained red accents
on the first separator and programme heading. It does not access Google or hardware.
Python >=3.12 and Pillow >=11,<13 are required. The current development host already
provides Pillow; no account or credential is needed.

From the repository root:

```sh
PYTHONPATH=nas/src python3 -m dailymum --input tests/fixtures/example-calendar.json --now 2026-12-01T09:00:00+01:00 --output output/today.png
python3 -m unittest discover -s nas/tests -v
```

An isolated installation can use `uv venv nas/.venv` and
`uv pip install --python nas/.venv/bin/python -e ./nas` after dependency installation is authorized.
Substitute `nas/.venv/bin/python` in the commands above. No development token is required.
Fonts are discovered from common system Noto/DejaVu locations. Set DAILYMUM_FONT and
DAILYMUM_BOLD_FONT to explicit licensed TrueType paths on other systems.

Input has an `items` array of saved occurrences with `summary`, `start` and optional
`end`, `id`, `status`; the `timeZone` defaults to Europe/Amsterdam. Live recurring-event
expansion belongs to the later Google adapter. `Bericht:` marks a message; unmarked
items are appointments. Cancelled items and occurrences outside today are excluded.

Missing/unusable end times become the end of the item's start day. Source wording is
wrapped at measured word boundaries, never semantically rewritten. Longer messages
use the compact two-line variant; if full meaning still cannot fit, a neutral notice is
shown without asking family to repair input. No silent truncation or external text model.
The JSON report contains counts and expiry, not private source text or identifiers.

This is an offline static preview. No device reconnect, expiry-driven physical refresh,
Drive publishing, OAuth, panel driver or reader-suitability acceptance is implemented.
The JSON report carries the edition's validity deadline. The PNG has no validity footer.

## Read a shared Google Calendar locally

Install the `google-calendar` extra with `uv pip install --python nas/.venv/bin/python -e './nas[google-calendar]'`.
Use an authorized-user token file obtained via Google Desktop OAuth with the
`https://www.googleapis.com/auth/calendar.events.readonly` scope and offline access.
The authorized account must be able to read event details in the named shared calendar.
Keep the token outside the repository and give only its owner filesystem access.

```sh
umask 077
nas/.venv/bin/dailymum --google-calendar "$DAILYMUM_CALENDAR_LINK" \
  --calendar-token-file "$DAILYMUM_CALENDAR_TOKEN_PATH" --output output/calendar-preview.png
```

Set the link and token path privately. The reader requests only the display day and the
event fields the renderer uses, skips explicitly private events, and fails closed on a
failed or incomplete read. This command writes a local PNG only. It does not publish to
Drive or schedule updates. The production NAS consent and unattended refresh are later steps.
