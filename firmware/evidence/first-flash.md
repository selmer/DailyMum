# First USB flash — 2026-12-02

## Configuration

- Panel: Waveshare 7.5-inch HAT (B), black/white/red, V3.
- Board: Waveshare Universal e-Paper ESP32 Driver Board.
- Chip probe: ESP32-D0WD-V3, revision 3.1.
- Connection: panel ribbon through the e-paper adapter, as confirmed in chat.
- A/B switch: A, as confirmed in chat.
- Firmware: pinned official B V2 sample prepared by `firmware/prepare.ts`.
- Tools: Arduino CLI 1.6.0; ESP32 Arduino core 2.0.17.

## Upload

The real upload command exited 0:

```sh
ARDUINO_DIRECTORIES_DATA=/tmp/dailymum-arduino/data \
ARDUINO_DIRECTORIES_USER=/tmp/dailymum-arduino/user \
/tmp/dailymum-arduino/bin/arduino-cli upload \
  --fqbn esp32:esp32:esp32 --port /dev/ttyACM0 \
  --input-dir /tmp/dailymum-hardware/build
```

esptool 4.5.1 wrote bootloader, partitions, boot application and sketch.
Each of the four writes returned `Hash of data verified.`
Sketch write: 272976 bytes, compressed to 150766 bytes.
The board was then reset through RTS.

## Serial execution

Arduino CLI monitor used 115200 baud. A monitor without a PTY exited without
capture; the PTY monitor remained open. Initial received bytes were unreadable,
so startup text was not captured reliably. The final execution messages were:

```text
Refresh BUSY completed in 35840 ms
DONE: panel sleep command completed; no further refreshes
```

The monitor was closed after those messages. No additional flash or explicit reset
was issued. The sketch has an empty loop after the sleep command.

## Acceptance boundary

Upload integrity and the completed BUSY/sleep path are verified. No timeout or
reset failure was present in the captured final messages. Physical image pixels,
color fidelity and readability cannot be established from serial output. No camera
or physical capture was available during the run.

You subsequently confirmed physical success with "We have liftoff" on 2026-12-02.
HW-4 is accepted on that direct report. I have not independently inspected pixels,
and detailed color fidelity or final agenda readability is outside this first test.
