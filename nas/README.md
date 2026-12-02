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

To obtain that token, enable Google Calendar API for the dedicated DailyMum Google
Cloud project and download its OAuth client JSON for the **Desktop app** type.
On the computer where you will approve consent in a browser, run:

```sh
mkdir -p -m 700 ~/.config/dailymum
bun nas/calendar-setup.ts /path/to/desktop-client.json ~/.config/dailymum/calendar-token.json
```

Open the printed Google consent URL in a browser on that computer. The helper
uses [Google's Desktop flow](https://developers.google.com/identity/protocols/oauth2/native-app)
with PKCE, a state check and a loopback callback. It writes the token with mode
0600, refuses to overwrite an existing file, and never prints credentials.
Grant access from an account that can read the dedicated shared calendar.
That Calendar scope permits event reads for calendars accessible to the Google
account. The DailyMum reader separately restricts requests to the configured
secondary calendar. For NAS use, transfer or mount the token privately and
keep it out of the repository, Drive and the ESP32.

```sh
umask 077
nas/.venv/bin/dailymum --google-calendar "$DAILYMUM_CALENDAR_LINK" \
  --calendar-token-file "$DAILYMUM_CALENDAR_TOKEN_PATH" --output output/calendar-preview.png
```

Set the link and token path privately. The reader requests only the display day and the
event fields the renderer uses, skips explicitly private events, and fails closed on a
failed or incomplete read. This command writes a local PNG only. It does not publish to
Drive or schedule updates. The production NAS consent and unattended refresh are later steps.

## Build a synthetic v1 display bundle

From the repository root, with the preview dependencies, Bun, ImageMagick 7,
and fontconfig installed:

```sh
bun nas/display-bundle.ts tests/fixtures/example-calendar.json \
  2026-12-01T10:00:00+01:00 1 output/example.bundle
bun test nas/tests/display-bundle.test.ts
```

The fixture producer writes one 288,256-byte file with the normal agenda, the
same programme without the message, and the generic unavailable screen. The
example uses an explicit bench sequence and a fixed fixture time. The file is
written atomically with mode 0600. No Drive, real Calendar source, or ESP32 is
accessed by this command.
