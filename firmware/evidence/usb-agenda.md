# Synthetic agenda USB test — 2026-12-02

`bun firmware/prepare.ts --agenda` rendered the fixed example calendar. The PNG
matched the accepted local preview byte for byte. Decoding the generated planes
also matched all 384,000 pixels, including 17,144 black and 3,312 red pixels.
Each plane occupied 48,000 bytes. All 16 NAS tests passed.

Arduino CLI 1.6.0 with ESP32 core 2.0.17 built the firmware. The connected ESP32
accepted the USB upload and esptool verified all four flash hashes. At 115200 baud,
the new firmware reported:

```text
DailyMum synthetic agenda: starting
Panel initialized; writing black plane
Writing red plane; refreshing once
Refresh BUSY completed in 35845 ms
DONE: panel sleep command completed; no further refreshes
```

The serial trace establishes the one-shot refresh and sleep command. No direct
physical observation of the agenda was available through this session.
