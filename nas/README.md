# DailyMum NAS worker and local preview

## Optional shared Google Photos album

For a calendar publisher with the agenda-photo layout, add `"albumFile": "/run/dailymum/album.json"` to the private publisher configuration and restart watch. Use the existing read-only mount. Follow the [private approval contract](../specs/007-google-photos-fallback/contracts/album.md). Keep the directory at 0700 and the sidecar at 0600 under the worker UID. Never put the link in command arguments. The source checkout's `bun nas/album-probe.ts inspect PRIVATE_PATH` returns the two digests only. The separate `trial` mode is for disposable synthetic albums and writes a private report. Neither grants publication rights.

Obtain explicit approval for current and future eligible contributions to the existing link-readable display before recording the destination and enabling the sidecar. A valid calendar photo wins. The first daily choice prefers the album and uses Drive if the album is incomplete, unavailable or late. The unofficial single-response reader requires a complete list within 2 MiB. The total photo budget is at most 15 seconds. The selected original is fetched twice per check, so large files can increase bandwidth and miss that deadline.

Remove the sidecar to disable album reads on the next cycle. An unavailable daily choice leaves a blank region until that exact photo qualifies again or the day changes. Wait for a later date with a valid Drive choice before returning to a Drive-only binary. Preserve publisher state and sequence throughout. Revoking the album link cannot erase downloaded editions or an offline screen.

## Synthetic preview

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

This command runs offline. The JSON report carries the edition's validity deadline.
The PNG has no validity footer.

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
Drive or schedule updates.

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

## Publish a synthetic edition from the NAS

The worker refreshes one edition every five minutes by default. It generates all
three frames from one snapshot, advances a sequence in persistent state, and
verifies each upload by reading the bytes back from the same Drive file. Each
worker holds a filesystem lock for its state directory. On errors it retries
with backoff and the device can keep using its existing bundle until it expires.
The service needs outbound HTTPS and has no incoming ports.

Enable the Google Drive API in the DailyMum Cloud project. On the computer with
the browser and Google Desktop OAuth client JSON, authorize the separate Drive
grant. Keep the existing Calendar token for read-only access.

```sh
bun nas/calendar-setup.ts --drive /path/to/desktop-client.json ~/.config/dailymum/drive-token.json
```

Choose a private NAS configuration directory and a separate private state directory
owned by the UID/GID running the service. Prepare both with mode 0700. Transfer the
Drive token privately as `drive-token.json` with mode 0600 to the configuration
directory. Save this worker configuration there as `publisher.json`:

```json
{
  "stateDir": "/var/lib/dailymum",
  "source": { "kind": "synthetic" },
  "driveTokenFile": "/run/dailymum/drive-token.json",
  "intervalSeconds": 300
}
```

With the directories and service UID/GID set in `DAILYMUM_STATE_DIR`,
`DAILYMUM_CONFIG_DIR`, `DAILYMUM_UID` and `DAILYMUM_GID`:

```sh
docker compose -f deploy/compose.yaml build
docker compose -f deploy/compose.yaml run --rm dailymum preview /run/dailymum/publisher.json
docker compose -f deploy/compose.yaml run --rm dailymum init-drive /run/dailymum/publisher.json
docker compose -f deploy/compose.yaml run --rm dailymum publish /run/dailymum/publisher.json
docker compose -f deploy/compose.yaml up -d
```

`init-drive` creates one private file named `DailyMum synthetic bundle.bin` and
records its ID in the state directory. Keep that directory across container
restarts. The worker leaves Drive permissions unchanged. If testing anonymous
ESP32 retrieval, explicitly share only this synthetic file and provision its
link separately.

For a visible replacement test, publish with `"source": {"kind":"synthetic","variant":"a"}`,
then run the worker with `variant` set to `"b"` and the same state directory.
The variants use different test messages. The default is A.

For private real-calendar rendering, use `preview` and replace `source` with
`{"kind":"calendar","calendar":"<shared-calendar-link>","tokenFile":"/run/dailymum/calendar-token.json"}`.
This writes `preview.bundle` to the state directory with mode 0600.

## Configure publication of a display-safe calendar

After the owner approves one dedicated calendar for link-readable display, use
a **different private state directory** from the synthetic worker. Use
`source.kind: "calendar"` as above and keep the read-only Calendar token and
the app-file Drive token in separate private files. In the owner-only publisher
config, record the scope of the approval:

```json
{
  "calendarId": "<approved-calendar-id>@group.calendar.google.com",
  "audience": "anyone-with-link",
  "fields": ["times", "titles", "messages"]
}
```

Put this object at `disclosure` in the worker config. The ID must match the
configured Calendar source. Only enter display-safe text in the dedicated
calendar. The publication reader omits private and confidential entries and
selects titles and timing for rendering, with `Bericht:` interpreted by the
existing layout. Free text in a title or message is the text for the display.

`init-drive` prepares a dedicated file for this source. Before publishing, the
worker checks the file binding and allows only its owner and an optional
unlisted reader link. Drive sharing is configured separately after approval.

## Three-appointment layout and optional photos

The TypeScript publisher accepts `"layout": "agenda-photo"` in its private
configuration. Existing configurations continue to use their existing layout.
The new layout runs without photos when `photo` is absent. Use the [local
quickstart](../specs/002-expand-agenda-photo/quickstart.md) for a synthetic bundle
with the current firmware format.

For live photo intake, first complete the authorized synthetic access probe.
Use a dedicated Google reader identity with access limited to the two private
photo folders. The `drive.readonly` OAuth scope covers every file that identity
can read, so keep its accessible files limited to those folders. For a separately
authorized Desktop OAuth grant, the local helper accepts `--photo-reader`.
Keep its token distinct from the Calendar and output writer tokens.

In the private publisher configuration, the optional `photo` object has
`readerTokenFile` (an absolute private path), `dayFolder`, `defaultFolder`,
`approvals` and optional `folderApprovals`. Each folder approval pairs one of
the configured source folder IDs as `folder` with the existing display file ID
as `destination`. Adding an eligible file directly to that folder makes its
rendered photo eligible for that link-readable display. For file-level
approval outside this mode, each `approvals` entry retains `id`, `hash`
(lowercase SHA-256 of the approved source bytes) and `destination`. An
installation that uses only folder approvals can set `approvals` to `[]`.

Keep one or more approved JPEG or PNG files directly in the private
`DailyMum Standaardfoto's` folder. An approved image attached to a whole-day
`Foto:` item takes priority and must be a direct child of the day folder.
Without an eligible day photo, the publisher randomly chooses one eligible
default per Amsterdam display date. It saves that date and the exact approved
revision in the private publisher state before uploading. Clearing an override
restores the eligible daily default or allows the first default draw for the
date. If the chosen revision is no longer eligible, publish the agenda without
a photo until that revision is eligible again or the next display day starts.
Photo intake shares one deadline across authorization, downloads and decoding.
Input JPEG and PNG files are capped at 32 MiB. JPEGs up to 64 megapixels can
be downsampled during decoding for the 274 × 184 crop. PNGs are limited to
16 megapixels. The resize runs in memory and leaves the Drive source untouched.
It gets at most 15 seconds or a quarter of the configured publication interval,
whichever is shorter, and may get less near Amsterdam midnight. An expired
search leaves the agenda photo-free and lets an unchosen date try again on
the next cycle.

For an authorized rollout, rename the existing default folder in place.
Verify that its ID, access and existing photo approvals are preserved. See the
[daily default rollout checks](../specs/004-daily-default-photos/quickstart.md#authorized-rollout-evidence)
for local-day cutover, normal publication readback and rollback.

After adding, replacing or removing a photo, allow the publisher to generate a
new edition and the panel to finish its refresh interval. If the photo remains
the same after the family message expires, that is expected. The programme-only
edition removes the message while retaining the approved photo and appointments.
See the [isolated device trial](../specs/002-expand-agenda-photo/evidence/panel-photo.md#live-photo-trial-criteria)
for the publisher readback and matching ESP32 frame evidence.
