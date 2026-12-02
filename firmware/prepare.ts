import { mkdir } from "node:fs/promises";
import { join } from "node:path";

// Official Waveshare B V2 demo, compatible with the supplied V3 panel.
const revision = "d28b3c4cfc78eef1c6cd6e6e3013654e449d2864";
const directory = "/tmp/dailymum-hardware/epd7in5b_V2";
const files = ["epd7in5b_V2.cpp", "epd7in5b_V2.h", "epd7in5b_V2.ino", "epdif.cpp", "epdif.h", "imagedata.cpp", "imagedata.h"];
const args = Bun.argv.slice(2);
const agenda = args[0] === "--agenda" && args.length === 1;
if (args.length !== 0 && !agenda) throw new Error("Usage: bun firmware/prepare.ts [--agenda]");

const width = 800;
const height = 480;
const fixturePng = "/tmp/dailymum-hardware/synthetic-agenda.png";
const repo = join(import.meta.dir, "..");

function replace(source: string, before: string, after: string) {
  if (source.split(before).length !== 2) throw new Error(`Unexpected upstream source: ${before}`);
  return source.replace(before, after);
}

await mkdir(directory, { recursive: true });
if (agenda) {
  const render = Bun.spawnSync([
    "python3", "-m", "dailymum", "--input", "tests/fixtures/example-calendar.json",
    "--now", "2026-12-01T09:00:00+01:00", "--output", fixturePng,
  ], { cwd: repo, env: { ...process.env, PYTHONPATH: join(repo, "nas/src") }, stdout: "inherit", stderr: "inherit" });
  if (render.exitCode !== 0) throw new Error("Synthetic agenda rendering failed");

  const size = Bun.spawnSync(["magick", "identify", "-format", "%wx%h", fixturePng]);
  if (size.exitCode !== 0 || size.stdout.toString() !== `${width}x${height}`) {
    throw new Error("Expected a single 800 x 480 agenda image");
  }
  const raster = Bun.spawnSync(["magick", fixturePng, "-depth", "8", "rgba:-"]);
  if (raster.exitCode !== 0 || raster.stdout.length !== 4 * width * height) {
    throw new Error("Could not read the full agenda raster");
  }

  // Displaypart expects zero bits for ink in both inputs. It inverts the red
  // bytes when sending them to the controller, whose red plane uses one for ink.
  const black = new Uint8Array(width * height / 8).fill(0xff);
  const red = new Uint8Array(black.length).fill(0xff);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const [r, g, b, alpha] = raster.stdout.subarray(pixel * 4, pixel * 4 + 4);
    if (alpha !== 255) throw new Error(`Unexpected transparency at pixel ${pixel}`);
    if (r === 255 && g === 255 && b === 255) continue;
    const plane = r === 0 && g === 0 && b === 0 ? black : r === 176 && g === 32 && b === 32 ? red : undefined;
    if (!plane) throw new Error(`Unexpected RGB at pixel ${pixel}: ${r},${g},${b}`);
    plane[pixel >> 3] &= ~(0x80 >> (pixel & 7));
  }

  const declaration = (name: string, plane: Uint8Array) => {
    const rows = [];
    for (let start = 0; start < plane.length; start += 24) {
      rows.push(Array.from(plane.subarray(start, start + 24), byte => `0x${byte.toString(16).padStart(2, "0")}`).join(", "));
    }
    return `static const unsigned char ${name}[] PROGMEM = {\n${rows.join(",\n")}\n};`;
  };
  await Bun.write(join(directory, "agenda_frame.h"), `#pragma once\n#include <pgmspace.h>\n${declaration("AGENDA_BLACK", black)}\n${declaration("AGENDA_RED", red)}\n`);
}

for (const file of files) {
  const url = new URL(`https://raw.githubusercontent.com/waveshareteam/e-Paper/${revision}/Arduino/epd7in5b_V2/${file}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  let source = await response.text();
  if (file === "imagedata.cpp") {
    source = replace(source, "#include <avr/pgmspace.h>", "#include <pgmspace.h>");
  }
  if (file === "epdif.h") {
    for (const [name, oldPin, newPin] of [["RST", 8, 26], ["DC", 9, 27], ["CS", 10, 15], ["BUSY", 7, 25]] as const) {
      const pattern = new RegExp(`#define ${name}_PIN\\s+${oldPin}\\b`);
      if (!pattern.test(source)) throw new Error(`Unexpected ${name} pin`);
      source = source.replace(pattern, `#define ${name}_PIN ${newPin}`);
    }
    source = replace(source, "#define PWR_PIN         6", "// ESP32 board has no separate PWR GPIO.");
  }
  if (file === "epdif.cpp") {
    source = replace(source, "    pinMode(PWR_PIN, OUTPUT);\n    DigitalWrite(PWR_PIN, 1);", "    // The board powers the panel directly.");
    source = replace(source, "SPI.begin();", "SPI.begin(13, -1, 14, 15);");
  }
  if (file === "epd7in5b_V2.cpp") {
    source = replace(source, "\tunsigned char busy;", "\tunsigned char busy;\n    const unsigned long started = millis();");
    source = replace(source, "\t\tSendCommand(0x71);", `        if (millis() - started > 60000) {
            Serial.println("ERROR: BUSY timeout; aborting without refresh retry");
            SendCommand(0x02);
            DelayMs(200);
            SendCommand(0x07);
            SendData(0xa5);
            DigitalWrite(reset_pin, LOW);
            while (true) DelayMs(1000);
        }
        DelayMs(1);
        SendCommand(0x71);`);
  }
  if (file === "epd7in5b_V2.ino") {
    source = replace(source, "    Serial.begin(115200);", '    Serial.begin(115200);\n    delay(5000);\n    Serial.println("DailyMum B V2/V3 demo: starting");');
    source = replace(source, "    epd.Displaypart(IMAGE_DATA,250, 100,240,103, 0);", '    Serial.println("Panel initialized; writing black plane");\n    epd.Displaypart(IMAGE_DATA,250, 100,240,103, 0);');
    source = replace(source, "    epd.Displaypart(IMAGE_DATA,250, 300,240,103, 1);", '    Serial.println("Writing red plane; refreshing once");\n    const unsigned long started = millis();\n    epd.Displaypart(IMAGE_DATA,250, 300,240,103, 1);\n    Serial.printf("Refresh BUSY completed in %lu ms\\n", millis() - started);');
    source = replace(source, "    epd.Sleep();", '    epd.Sleep();\n    Serial.println("DONE: panel sleep command completed; no further refreshes");');
    if (agenda) {
      source = replace(source, '#include "imagedata.h"', '#include "agenda_frame.h"');
      source = replace(source, "DailyMum B V2/V3 demo: starting", "DailyMum synthetic agenda: starting");
      source = replace(source, "epd.Displaypart(IMAGE_DATA,250, 100,240,103, 0);", `epd.Displaypart(AGENDA_BLACK, 0, 0, ${width}, ${height}, 0);`);
      source = replace(source, "epd.Displaypart(IMAGE_DATA,250, 300,240,103, 1);", `epd.Displaypart(AGENDA_RED, 0, 0, ${width}, ${height}, 1);`);
    }
  }
  await Bun.write(join(directory, file), source);
}
console.log(`Prepared official demo ${revision} at ${directory}`);
console.log("Fixed board pins: SCLK=13 MOSI=14 CS=15 DC=27 RST=26 BUSY=25");
