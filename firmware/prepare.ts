import { mkdir } from "node:fs/promises";
import { join } from "node:path";

// Official Waveshare B V2 demo, compatible with the supplied V3 panel.
const revision = "d28b3c4cfc78eef1c6cd6e6e3013654e449d2864";
const directory = "/tmp/dailymum-hardware/epd7in5b_V2";
const files = ["epd7in5b_V2.cpp", "epd7in5b_V2.h", "epd7in5b_V2.ino", "epdif.cpp", "epdif.h", "imagedata.cpp", "imagedata.h"];

function replace(source: string, before: string, after: string) {
  if (source.split(before).length !== 2) throw new Error(`Unexpected upstream source: ${before}`);
  return source.replace(before, after);
}

await mkdir(directory, { recursive: true });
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
  }
  await Bun.write(join(directory, file), source);
}
console.log(`Prepared official demo ${revision} at ${directory}`);
console.log("Fixed board pins: SCLK=13 MOSI=14 CS=15 DC=27 RST=26 BUSY=25");
