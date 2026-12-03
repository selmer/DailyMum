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

The date line ends with the time of the render as 24-hour `HH:MM` in the display time
zone (`timeZone`, default Europe/Amsterdam), for example "1 december 2026, 13:52"; the
JSON report repeats it as `clock`. Add `--watch` (instead of `--now`) to render again at
every minute boundary with the current time. Each frame replaces the PNG atomically and
the input is read again every minute. The loop checks the wall clock at least once a
second, so a suspend or clock step is corrected within a second. Ctrl+C or SIGTERM stops
it with exit 0, also when a shell started it in the background with SIGINT ignored; an
error stops it with exit 2, and the last PNG then keeps its time:

```sh
PYTHONPATH=nas/src python3 -m dailymum --input tests/fixtures/example-calendar.json --output output/today.png --watch
```

A minute clock changes the frame every minute. Waveshare lists about 26 s for a full
refresh of the planned three-color 7.5-inch B panel, and the plan budgets at least 180 s
between physical refreshes, so that panel cannot follow this cadence with full refreshes.
Whether a black-and-white partial refresh of only the clock region works must be measured
on the actual panel first. The validity footer still allows a frame up to two hours while
its clock is right for one minute; how a clock fits the freshness rules is still open.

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
The JSON report contains counts, expiry and the drawn time, not private source text or identifiers.

This is an offline static preview. No device reconnect, expiry-driven physical refresh,
Drive publishing, OAuth, panel driver or reader-suitability acceptance is implemented.
The footer belongs to this generated edition; an old PNG never becomes current again
merely because someone opens it later.
