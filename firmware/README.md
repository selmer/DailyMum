# First hardware test

Hardware: Waveshare 7.5-inch HAT (B), black/white/red, panel V3; Waveshare
Universal e-Paper ESP32 Driver Board. The real chip identified as ESP32-D0WD-V3
revision 3.1 through `/dev/ttyACM0`.

This test uses the official B V2 sample, which Waveshare documents as compatible
with the V3 panel. It displays the same official sample twice: black near the top,
red below, on a white background. No calendar or Wi-Fi credentials are involved.

## Sources and adaptations

- [Panel manual](https://www.waveshare.com/wiki/7.5inch_e-Paper_HAT_%28B%29_Manual)
- [ESP32 board manual](https://www.waveshare.com/wiki/E-Paper_ESP32_Driver_Board)
- [Pinned upstream demo](https://github.com/waveshareteam/e-Paper/tree/d28b3c4cfc78eef1c6cd6e6e3013654e449d2864/Arduino/epd7in5b_V2)

`prepare.ts` downloads that pinned demo into `/tmp/dailymum-hardware/epd7in5b_V2`.
It adapts the default Arduino pins to the board's documented fixed wiring:
MOSI 14, SCLK 13, CS 15, DC 27, RST 26 and BUSY 25. This board has no separate
panel power GPIO. It uses ESP32's `pgmspace.h` instead of the AVR-only header.
It adds serial progress at 115200 baud and a 60-second BUSY
timeout that stops without retrying. The upstream one-shot demo sleeps the panel
after refreshing; its loop is empty.

The panel ribbon must connect to the ESP32 raw-panel driver directly or via its
passive extension adapter, rather than routing two active driver circuits together.
The A/B switch must be matched to the actual board revision: Waveshare's older
schematic and newer manual disagree about the A/B labels. Confirm the physical
board's resistor marking before selecting a setting.

## Build

Pinned tools: Arduino CLI 1.6.0; Espressif Arduino core 2.0.17.
The initial toolchain lives under `/tmp/dailymum-arduino`, with data in `data/`
and sketches/libraries in `user/`. It can be installed again from Arduino's official
CLI download and Espressif's package index. No system configuration changes are required.

```sh
bun firmware/prepare.ts
ARDUINO_DIRECTORIES_DATA=/tmp/dailymum-arduino/data \
ARDUINO_DIRECTORIES_USER=/tmp/dailymum-arduino/user \
/tmp/dailymum-arduino/bin/arduino-cli compile \
  --fqbn esp32:esp32:esp32 --build-path /tmp/dailymum-hardware/build \
  /tmp/dailymum-hardware/epd7in5b_V2
```

Compilation does not flash the device. Hardware wiring and mode confirmation are
required before upload. Successful compilation or serial completion does not prove
the physical image appeared. Hardware verification is tracked in `ISA.md`.

## First execution

The first USB flash on 2026-12-02 completed with all flash hashes verified.
The serial trace reported a 35840 ms refresh followed by completed panel sleep.
The switch was A and the ribbon used the e-paper adapter. Physical pixels remain
unverified. Exact upload command and observations: [first-flash evidence](evidence/first-flash.md).

## Show the synthetic example agenda

Use `bun firmware/prepare.ts --agenda` in place of the first command above.
This mode uses the existing NAS renderer and the version-controlled synthetic
calendar fixture with a fixed date. It requires the NAS preview dependencies
and ImageMagick 7 (`magick`). The generated PNG and the two panel planes remain
under `/tmp/dailymum-hardware`. The driver performs one full-screen refresh per
boot and sends the panel sleep command. Running preparation without `--agenda`
selects the original Waveshare sample again.

## Drive bench probe

`drive_probe/` is a separate Arduino sketch. Compile it for `esp32:esp32:esp32`
using the same toolchain with `--libraries "$PWD/firmware/libraries"`. It leaves the panel idle and checks the direct anonymous
Drive endpoint used in the workstation test. It rejects redirects, checks the
binary response length, and hashes the body as it arrives to identify the two
known synthetic fixtures. This probe does not implement the production bundle.

At 115200 baud the sketch accepts six newline-delimited fields over USB:
`PROBE`, primary SSID, primary password, backup SSID, backup password, and
the synthetic Drive file ID. Send two empty backup fields to skip the backup,
or an empty file ID to test Wi-Fi only. Provision from a local secret-aware
process, without command-line credentials or terminal echo.

The bench workstation stores the fixture ID in `output/drive-probe.file-id`
with mode 0600. This file is ignored by Git.

Wi-Fi settings are held in RAM for one run. If the primary cannot connect
within 20 seconds, the ESP32 tries the optional backup once. The ESP32 polls the
one configured URL up to five times at 60-second intervals and stops early if
it observes both fixture hashes.

For staging, send `BUNDLE` in place of `PROBE` with a synthetic Drive file ID.
It performs one bounded poll, checks the v1 envelope and reads back the inactive
LittleFS file before atomic replacement. Identical frames receive full body
validation without a new flash write. The bench uses dedicated paths named
`bench-active.v1` and `bench-stage.v1`. The sketch only initializes an unformatted
partition if its raw bytes are all erased. It does not erase existing data.

For the USB self-test, run `bun firmware/prepare-receiver.ts`, compile the
generated `/tmp/dailymum-hardware/drive_probe` sketch with the same library flag,
and send `!` at 115200 baud. This explicitly exercises the bench storage paths
using embedded synthetic data. The ordinary receiver build omits that fixture.
Neither receiver command drives the panel. The one-poll receiver still requires
integration with the offline display selector and production scheduling.

`WATCH` uses the same six USB fields as `BUNDLE`, retaining the Wi-Fi credentials
in RAM for the powered session. It reconnects for each poll and switches the
radio off afterward. The normal interval is 300 seconds after a completed poll.
Connection and transfer failures retry with bounded exponential delay, starting
at 15 seconds and capped at 300 seconds. A single `Q` stops the watch after the
current bounded attempt and clears the configuration. The compile flag
`-DDAILYMUM_FAST_BENCH` additionally enables `WATCH_TEST` at 15-second intervals.
This remains a receiver-only bench sketch. Panel scheduling is separate.

## Offline expiry bench probe

`bun firmware/prepare-expiry.ts` creates the NAS fixture bundle and prepares the
standalone Arduino sketch at `/tmp/dailymum-hardware/expiry_probe`. Compile it
for `esp32:esp32:esp32` and upload to the already identified Waveshare board.
Send the single character `R` over raw USB serial at 115200 baud to start. A
fresh boot waits for this command instead of re-running the screen update.

The probe checks the bundle's size, header, deadlines, plane overlap and SHA-256
digests on the device. It also checks that a truncated bundle and a deliberately
wrong frame digest are rejected before the first refresh. The bundle resides in
program flash for this test. The test clock starts at the fixture's 23:51 local
time and then follows real elapsed milliseconds, with the Wi-Fi radio off.

The fixture message expires after five minutes and the programme at midnight,
nine minutes after the start. The probe targets completion before each deadline,
leaving at least 180 seconds between the previous sleep completion and the next
refresh start. The panel remains asleep with the generic unavailable image at
the end. Observe the `START` and `SLEEP` records to measure both transitions.

## Display the persisted Drive bundle

`bun firmware/prepare-panel.ts` prepares a standalone sketch at
`/tmp/dailymum-hardware/panel_probe`. Compile it with `--libraries
"$PWD/firmware/libraries"` for `esp32:esp32:esp32` and upload without erasing
the existing LittleFS partition. Use a board whose panel has rested at least
180 seconds. This bench sketch draws the built-in unavailable image at boot.

When it reports `READY`, supply current UTC Unix seconds followed by a newline
over raw USB serial at 115200 baud. The bench trusts that input once per boot.
It validates the persisted bundle using that time, observes the panel's minimum
spacing, and rechecks the selected frame before drawing it. The serial log
reports the sequence, frame hash and completed sleep. The device uses its own
elapsed clock for subsequent expiry. This sketch uses no Wi-Fi or Drive traffic,
and the USB timestamp is a bench input rather than a production clock source.

For the network-clock variant, run `bun firmware/prepare-panel.ts --network-clock`
and compile the generated `/tmp/dailymum-hardware/panel_network` sketch with the
same library flag. After `READY`, provision the `NET` command, the Wi-Fi SSID,
and the Wi-Fi password as three newline-delimited fields over raw serial, using
a local secret-aware process without terminal echo. Credentials stay in RAM.
The sketch waits for a successful SNTP synchronization event, stops the radio,
then uses the acquired time and an elapsed clock for rendering and expiry. A
failed connection leaves the safe screen in place and permits a retry. This is
still a bench provisioning flow and does not poll Drive.

## Combined network and panel runtime probe

`bun firmware/prepare-panel.ts --runtime` generates the standalone sketch at
`/tmp/dailymum-hardware/runtime_probe`. Compile for `esp32:esp32:esp32` with
`--libraries "$PWD/firmware/libraries"`. The nominal poll interval is 300 seconds.
After the safe boot refresh, send `RUN`, SSID, Wi-Fi password and synthetic Drive
file ID as four newline-delimited inputs over raw USB serial at 115200 baud.
Use the local secret-aware provisioning process. `RUN` keeps the supplied
profile in RAM. `SAVE` accepts the same inputs and stores the profile in the
DailyMum NVS namespace so the next boot resumes polling. Use it only with
explicit approval for this board. This build has no flash encryption.
`CLEAR` removes the saved entry and stops polling without formatting the
filesystem. A logical NVS deletion does not securely overwrite old flash cells.

The network task reconnects, synchronizes its clock and validates candidate bytes
before publishing a new active file. With a saved profile, the panel holds its
previous pixels while the first network attempt runs. An eligible edition can
then be the first refresh. If no eligible edition is ready after 45 seconds, the
runtime refreshes the generic-safe screen. A board without a saved profile
shows the generic-safe screen immediately. Only flash activation and frame reads share
a lock. The panel streams the validated color planes with a small buffer and
never waits for the network to publish. Expiry is derived from the displayed
frame, so replacement metadata cannot extend different pixels already on screen.
Matching pixels can adopt a newer validated expiry without a physical refresh.

The `-DDAILYMUM_RUNTIME_BENCH` build flag enables 30-second polling and a
synthetic-only deadline cap. It injects a 90-second pause into the network task
across that deadline. The normal build does not use this cap or pause.
The independent `-DDAILYMUM_RUNTIME_FAST_POLL` build uses 30-second polling with
normal panel timing and normal deadlines. Its `NETPAUSE` command suspends device
polls for 45 seconds. `REBOOT` restarts after the required refresh spacing.
The probe does not exercise unattended provisioning after reboot, redirects,
resource-key links, or simultaneous positive Drive replacement and panel update.
