# Combined network and panel runtime — 2026-12-02

## Setup

The ESP32 already held synthetic Drive sequence 1796236804. The combined bench
sketch used the normal Google HTTPS endpoint and the authorized local Wi-Fi
profile. The original, intentionally invalid Drive transport fixture stayed in
place. The sketch uses the Waveshare B V2 driver for the V3 panel.

The accelerated build uses a 30-second poll interval. For the overlap probe only,
it caps both synthetic expiries at one earlier deadline and injects a 90-second
delay into the network task around it. The e-ink timings and minimum 180-second
spacing run at normal speed. The delay models a blocked network task rather than
an external outage or Wi-Fi fault. The standard build has no injected delay or
deadline cap and compiled separately.

The integrated benchmark build used 1,099,353 bytes of program space and 96,480
bytes of globals. All four USB flash segments were verified. The standard
runtime and standalone Drive receiver also compiled. All three bundle and 16 NAS
tests passed, and the ISA format check was clean.

## Concurrent transport and refresh

The boot fallback reached sleep at 20:12:08 CET. SNTP synchronized at 20:12:11.
The normal refresh began at 20:15:09 with the stored sequence 1796236804 and
the exact candidate raster SHA-256
`bc2b8d2cdb3e976435ed9f26f1f9012529bf5ac8c0396a531c48becea86fe9e5`.
During that refresh, at 20:15:13, a fresh poll rejected the invalid v1 header.
The normal refresh reached sleep at 20:15:45. A later transport failure retried
without invalidating the current display state.

## Deadline during network hold

| Event | Uptime (ms) |
|---|---:|
| Boot safe sleep | 38,675 |
| Normal refresh start | 218,689 |
| Normal sleep | 255,927 |
| Injected network hold starts | 444,719 |
| Safe refresh starts | 459,029 |
| Safe sleep | 496,161 |
| Network task resumes | 534,719 |

An independent serial-log parse confirmed a 90,000 ms hold and that the safe
refresh started and finished entirely inside it. The logged margin to the
effective synthetic expiry was 22,845 ms after timestamp rounding. Measured
sleep-to-start gaps were 180,014 ms and 203,102 ms. This confirms driver
completion. The physical pixels were not observed directly.

A different, valid synthetic bundle (`output/runtime-update.bundle`) was
prepared locally for a positive same-ID update. The earlier raw fixture in
Drive was not replaced in this run.

## Kermit to ESP32, first complete edition

The standard runtime was flashed and verified. Kermit's app-owned synthetic
file was temporarily given unlisted reader access after checking its identity,
permissions and current edition. The anonymous direct HTTPS response matched
the entire 288,256-byte authenticated Drive readback without redirects.

The ESP32 synchronized its clock and reported that it activated the staged
bundle. The test immediately removed the temporary permission and verified
that the permission list matched the baseline. A separate anonymous request
then returned HTTP 302 without serving the bundle.

| Serial event | Uptime (ms) |
|---|---:|
| Safe frame sleep | 38,672 |
| Normal frame starts | 218,705 |
| Normal frame sleep | 255,930 |

The normal frame was sequence `1796240576` with expected SHA-256
`9c55b83d92c2a1894252bce194f84e35828268f4568d189055caf2cdec9db2b8`.
The 180,033 ms gap met the panel's minimum spacing. This is the first
end-to-end rendition of a Kermit edition. It proves panel-driver completion
via USB telemetry. The physical pixels and live replacement of an already
displayed edition were outside this test.

## Automatic replacement with the scheduled Kermit worker

The fast-poll build shortened polling to 30 seconds. Panel spacing and
freshness deadlines used normal timing. Kermit's one-shot worker published A.
After A reached sleep, a single Kermit watcher started variant B on the same
Drive file and repeated it automatically at the 60-second test interval.
The first watcher sequences were 1796242217, 1796242280 and 1796242343.

| Frame | Sequence shown | Frame start (ms) | Panel sleep (ms) |
|---|---:|---:|---:|
| A | 1796242002 | 218,692 | 255,921 |
| B | 1796242343 | 435,955 | 473,206 |

A authenticated raster SHA-256 was
`df24e153090eaa0b6dd4e36ed9d16a99cdda4ee54bb35a2583d7f27d82c449a9`.
B authenticated raster SHA-256 was
`f722850554193050f63828e103ee6a5319042b226c41a2f057f73be295e0b7d2`.
Both matched the serial trace. B started 180,034 ms after A went to sleep.
The ESP32 accepted B without a new provisioning command. It also resumed
successful polling after the simulated, ESP32-only 45-second network pause.

After B reached sleep, the bench requested a controlled ESP32 restart and
honored the same 180-second interval. The new uptime trace began with the safe
screen and reported its sleep at 38,676 ms. The runtime loaded the NVS profile,
synced its clock and verified the current Drive raster without any new USB
provisioning. The test then verified removal of the NVS entry. Independent
checks confirmed that Kermit's temporary token directory and watcher were gone
and anonymous Drive access returned HTTP 302 without the bundle. This is a
controlled restart and simulated network pause. A cold power interruption or
an access-point outage was not exercised.

## Physical access-point outage trials

Fedora served a temporary independent 2.4 GHz access point on channel 6 while
its default route stayed on Ethernet. The ESP32 received the synthetic hotspot
profile through the RAM-only `RUN` command. Each trial stopped the access
point, verified that its connection was inactive, waited for the USB Wi-Fi
unavailable message, and restored the access point. The station table tracked
the same ESP32 across the procedure.

| Trial | Outcome after AP was restored |
|---|---|
| 1 | Same station reassociated after 16.2 s |
| 2 | Same station reassociated after 31.3 s |
| 3 | No reassociation during 320 s of observation |

The initial internet preflight did associate but did not complete SNTP. These
trials therefore measured link-layer recovery only. They neither establish
Drive or display recovery in this setup nor meet SC-004. The serial runtime
stopped at cleanup. A separate check found the test profiles removed and
Fedora back on its original Wi-Fi and Ethernet connections.

The ESP32 USB port exposes a hub control that the current account cannot
operate. A verified cut to ESP32 power and the three cold restoration trials
remain pending.

The first manual trial later recorded USB disconnect at kernel uptime
12638.109 s and the same adapter reenumerating at 12824.923 s. The serial
monitor's return window had expired before reenumeration, so there is no
serial evidence for automatic boot recovery from this attempt. After the
adapter returned, the running firmware confirmed that the temporary saved
Wi-Fi profile was removed.

## Live cold-power recovery

The second manual attempt observed the same USB adapter return after 7.7 s
unplugged and captured a new firmware boot. The safe frame reached sleep
at uptime 32930 ms, the persistent profile loaded, and the ESP32 synchronized
and verified Drive rasters without USB provisioning. Live Kermit edition
1796250917 matched the expected raster. The normal frame started at
uptime 212942 ms and reached panel sleep at 244427 ms. This is one complete
cold restoration trial of the three required by HW-33.

The second completed cold trial observed 11.8 s of USB disconnection, then
automatic profile load, SNTP synchronization and accepted live Drive polls.
Kermit edition 1796251524 matched the normal raster. The normal refresh
started at uptime 212938 ms and reached sleep at 244421 ms.

The third completed cold trial observed 8.8 s of USB disconnection just
before Amsterdam midnight. After cold boot, the board loaded its profile
and synchronized. It rejected the prior day's expired header and then
activated Kermit's first post-midnight edition, 1796252435. Its raster
matched the independent readback and reached panel sleep at uptime 271879 ms.
This closes the three-trial cold power criterion. The separate Wi-Fi
recovery criterion remains open.
