# Repeated Wi-Fi and Drive polling — 2026-12-02

## Scope and build

The receiver-only bench firmware was built at 996,093 bytes program / 96,408
bytes globals, and all four USB upload hashes verified. The standard build
without the accelerated benchmark mode also compiled (996,053 bytes program).
The nominal interval is 300 seconds. A compile-gated test mode shortens completed
poll intervals to 15 seconds. The existing synthetic Drive file was read only.

## One provisioning message, two polls

The test ran with an intentionally unavailable primary network and the already
authorized Wi-Fi as backup. The radio was stopped between polls, so the second
cycle had to connect again. The only other serial input was the stop command at
the end. Times below are CET.

| Time | Measured event |
|---|---|
| 20:01:41 | Single provision, poll 1 started. |
| 20:02:02 | Backup joined after primary timeout. |
| 20:02:07 | Network time acquired by SNTP. |
| 20:02:11 | Invalid v1 header rejected, active flash read back, radio off. |
| 20:02:26 | Poll 2 started without another provision. |
| 20:02:47 | Backup joined again after primary timeout. |
| 20:02:51 | Same invalid header rejected, same active flash read back, radio off. |
| 20:02:51 | Stop accepted and runtime configuration cleared. |

Both active readbacks reported sequence `1796236804` and normal raster SHA-256
`bc2b8d2cdb3e976435ed9f26f1f9012529bf5ac8c0396a531c48becea86fe9e5`.
An independent serial-log check confirmed both values against the previously
accepted synthetic v1 bundle and measured a 15-second off-to-poll interval.

## Connection failure backoff

With no reachable network or backup in `WATCH`, the ESP32 timed out on its
first connection at 20:03:25 CET. It waited 15 seconds and started poll 2 at
20:03:40 without input. The second connection timed out at 20:04:00 and the
next delay increased to 30 seconds. The host then stopped the watch and the
board confirmed runtime configuration was cleared. No Drive request occurred
while all networks were unavailable.

The probe verifies reconnect, repeat polling, backoff and failed-candidate
preservation. It does not exercise unattended provisioning after a reboot,
panel refresh or expiry under simultaneous network work.
