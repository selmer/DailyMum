# Network clock and stored agenda — 2026-12-02

## Scope

The standalone panel sketch retains the persisted synthetic Drive fixture. At
boot it draws the unavailable frame. USB supplies only the bench Wi-Fi profile,
never a timestamp. The ESP32 waits for an SNTP completion event, turns off its
radio, then uses a monotonic elapsed clock for selection and expiry. This test
does not exercise persistent Wi-Fi provisioning or subsequent Drive polling.

The first build exceeded the ESP32 static DRAM segment by 18,680 bytes. The
second panel plane is now reserved only while drawing with the radio off. The
corrected sketch compiled at 882,377 bytes of program space and 95,252 bytes of
globals. All four flash segments verified. The manual-clock variant also compiled,
the three bundle tests passed, and all 16 NAS tests passed.

## Hardware evidence

```text
19:53:57 BOOT: no trusted time; drawing built-in safe frame
19:54:28 SLEEP panel safe uptime_ms=32934 duration_ms=31387
19:54:48 RETRY: Wi-Fi unavailable; safe frame retained
19:54:54 PASS: SNTP synchronized epoch=1796237694; Wi-Fi off
19:54:54 PASS: active flash bundle sequence=1796236804 validated using SNTP network time
19:57:28 START panel normal uptime_ms=213028
19:57:28 FRAME sequence=1796236804 sha256=bc2b8d2cdb3e976435ed9f26f1f9012529bf5ac8c0396a531c48becea86fe9e5
19:58:00 SLEEP panel normal uptime_ms=244419 duration_ms=31391
19:58:00 PASS: stored frame reached panel sleep; expiry monitoring remains active
```

An independent parse showed that the failed Wi-Fi attempt came before clock
acquisition and that no stored frame was sent in between. The network epoch
agreed with the serial capture to the second. Sleep-to-start spacing was
180,094 ms. The frame digest matched the previously downloaded synthetic bundle.
The panel pixels were not directly observed in this run.
