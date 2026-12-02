import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { buildFixtureBundle } from "../nas/display-bundle";

const root = "/tmp/dailymum-hardware";
const sketch = join(root, "expiry_probe");
const now = "2026-12-01T23:51:00+01:00";
const fixture = join(root, "expiry-source.json");
const bundle = join(root, "expiry.bundle");

await mkdir(sketch, { recursive: true });
const driver = Bun.spawnSync([process.execPath, join(import.meta.dir, "prepare.ts")], {
  stdout: "inherit", stderr: "inherit",
});
if (driver.exitCode !== 0) throw new Error("Could not prepare the known panel driver");
for (const name of ["epd7in5b_V2.cpp", "epd7in5b_V2.h", "epdif.cpp", "epdif.h"]) {
  await copyFile(join(root, "epd7in5b_V2", name), join(sketch, name));
}
await copyFile(join(import.meta.dir, "expiry_probe.ino"), join(sketch, "expiry_probe.ino"));
await copyFile(join(import.meta.dir, "libraries/DailyMumBundle/src/DailyMumBundle.h"), join(sketch, "DailyMumBundle.h"));
await Bun.write(fixture, JSON.stringify({
  timeZone: "Europe/Amsterdam",
  items: [
    { id: "visit", summary: "Bezoek om half twaalf", start: { dateTime: "2026-12-01T23:30:00+01:00" }, end: { dateTime: "2026-12-01T23:55:00+01:00" } },
    { id: "message", summary: "Bericht: Dit testbericht verloopt.", start: { dateTime: "2026-12-01T23:45:00+01:00" }, end: { dateTime: "2026-12-01T23:56:00+01:00" } },
  ],
}));
await buildFixtureBundle(fixture, now, 1n, bundle);
const bytes = await Bun.file(bundle).bytes();
const lines: string[] = [];
for (let start = 0; start < bytes.length; start += 24) {
  lines.push(Array.from(bytes.subarray(start, start + 24), byte => `0x${byte.toString(16).padStart(2, "0")}`).join(", "));
}
await Bun.write(join(sketch, "expiry_fixture.h"),
  `#pragma once\n#include <stdint.h>\nconstexpr uint64_t fixtureEpoch = ${Date.parse(now) / 1000};\n` +
  `static const uint8_t fixture[] PROGMEM = {\n${lines.join(",\n")}\n};\n`);
console.log(`Prepared offline expiry sketch at ${sketch}`);
