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
