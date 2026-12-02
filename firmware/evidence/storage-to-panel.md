# Stored Drive bundle to panel — 2026-12-02

## Setup

The active LittleFS file was the synthetic v1 bundle previously downloaded and
activated from Drive, sequence 1796236804. The panel sketch was compiled at
408,877 bytes of program space and 119,744 bytes of globals. Its USB upload
verified all four image hashes without erasing the files partition.

This standalone sketch never starts Wi-Fi. It displays the built-in unavailable
frame at boot, then accepts one test timestamp over USB. Selected stored bytes
are checked against the frame digest before any panel writes. The screen update
respects a 180-second minimum interval after the preceding sleep completion.

## Cold-start evidence

At 19:46:36 CET the ESP32 reported no trusted clock and started the built-in
safe frame. Panel sleep completed in 31,385 ms. The device rejected `0` as invalid
clock input, then accepted the host's current UTC time and verified the active
LittleFS bundle with sequence 1796236804.

## Stored frame evidence

At 19:50:08 CET the normal refresh started with the persisted sequence and the
SHA-256 below, matching the normal-frame digest in the original Drive candidate.

```text
FRAME sequence=1796236804 sha256=bc2b8d2cdb3e976435ed9f26f1f9012529bf5ac8c0396a531c48becea86fe9e5
SLEEP panel normal uptime_ms=244418 duration_ms=31390
PASS: stored frame reached panel sleep; expiry monitoring remains active
```

An independent serial-log check confirmed 180,096 ms between boot-frame sleep
and normal refresh start. The normal refresh finished at 19:50:39 CET. This run
verified the physical driver's BUSY/sleep path without directly observing the
panel pixels. The sketch remained active after disconnecting the USB monitor.
Production clock acquisition and automated bundle polling were not exercised.
