# Offline bundle expiry bench probe — 2026-12-02

## Setup

The Waveshare 7.5-inch B V3 panel used the previously verified ESP32 and B V2
driver. `bun firmware/prepare-expiry.ts` generated a synthetic, 288,256-byte
bundle. SHA-256: `1a7bf282c324d3e6bbfd21d10a5be50e0ec88457bd0d3c35b717d2a25c9f027b`.
Decoded pixels showed the full test agenda, the same programme without the
message, and only the two unavailable lines in the generic-safe frame.

The firmware froze the initial clock at the fixture's 23:51 local time and then
used real elapsed milliseconds. The message deadline was +300,000 ms and the
programme deadline was +540,000 ms. Wi-Fi was off. The bundle was embedded for
the bench run, with no external clock, download or active-file staging.

## Driver and validation

An initial run completed the normal refresh. Code inspection then found that
the upstream one-shot driver left the Arduino SPI transaction open across sleep.
The bench adapter releases it after each sleep so reinitialization can acquire
it again. The corrected image was flashed while the panel was asleep, and its
serial start was held for the full minimum interval before refreshing again.

Arduino CLI built the corrected sketch at 560,005 bytes program space and 70,676
bytes of globals. USB upload verified all four image hashes. On the board, the
validator accepted the complete synthetic bundle and rejected both the truncated
bundle and the modified frame digest with a valid header digest.

## Measured run

| Frame | Start (ms) | Sleep complete (ms) | Deadline (ms) | Margin (ms) |
|---|---:|---:|---:|---:|
| Normal | 0 | 31,394 | | |
| Programme only | 240,044 | 271,438 | 300,000 | 28,562 |
| Generic safe | 480,038 | 511,432 | 540,000 | 28,568 |

The off-radio run started at 19:23:35 CET. The serial monitor exited 0 after
`DONE: both offline transitions completed before deadlines`. The measured gaps
after the previous sleep completion were 208,650 ms and 208,600 ms, both above
the 180,000 ms minimum. A separate parsing check verified order, duration,
spacing and margins directly against the serial trace.

The timings verify the driver BUSY/sleep path on the real hardware. You confirmed
seeing all three frames on the panel: the full agenda, programme without the
message, and final unavailable screen. Production staging, trusted time across
reboot, and recovery after lost power or Wi-Fi are separate tests.
