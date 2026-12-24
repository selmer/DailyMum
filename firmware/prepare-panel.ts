import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { buildFixtureBundle } from "../nas/display-bundle";

const args = Bun.argv.slice(2);
const network = args.length === 1 && args[0] === "--network-clock";
const runtime = args.length === 1 && args[0] === "--runtime";
if (args.length && !network && !runtime) throw new Error("Usage: bun firmware/prepare-panel.ts [--network-clock|--runtime]");
const root = "/tmp/dailymum-hardware";
const name = runtime ? "runtime_probe" : network ? "panel_network" : "panel_probe";
const sketch = join(root, name);
const bundle = join(root, "panel-boot-fixture.bundle");
await mkdir(sketch, { recursive: true });
const driver = Bun.spawnSync([process.execPath, join(import.meta.dir, "prepare.ts")], {
  stdout: "inherit", stderr: "inherit",
});
if (driver.exitCode !== 0) throw new Error("Could not prepare Waveshare driver");
for (const name of ["epd7in5b_V2.cpp", "epd7in5b_V2.h", "epdif.cpp", "epdif.h"]) {
  await copyFile(join(root, "epd7in5b_V2", name), join(sketch, name));
}
await copyFile(join(import.meta.dir, runtime ? "runtime_probe.ino" : "panel_probe.ino"), join(sketch, `${name}.ino`));
if (network) await copyFile(join(import.meta.dir, "panel-network-clock.h"), join(sketch, "panel-network-clock.h"));
if (runtime) {
  await copyFile(join(import.meta.dir, "drive_probe/bundle-http.h"), join(sketch, "bundle-http.h"));
  await copyFile(join(import.meta.dir, "runtime-startup.h"), join(sketch, "runtime-startup.h"));
  for (const header of ["runtime-wifi.h", "runtime-bluetooth.h", "runtime-pairing-frame.h"]) {
    await copyFile(join(import.meta.dir, header), join(sketch, header));
  }
}
await copyFile(join(import.meta.dir, "drive_probe/receiver.h"), join(sketch, "receiver.h"));
await buildFixtureBundle(join(import.meta.dir, "../tests/fixtures/example-calendar.json"), "2026-12-01T10:00:00+01:00", 1n, bundle);
const bytes = (await Bun.file(bundle).bytes()).subarray(192256);
if (bytes.length !== 96000) throw new Error("Missing generic-safe boot frame");
const runs: number[] = [];
for (let start = 0; start < bytes.length;) {
  const value = bytes[start];
  let count = 1;
  while (count < 255 && start + count < bytes.length && bytes[start + count] === value) count++;
  runs.push(count, value);
  start += count;
}
const frame = runtime ? runs : bytes;
const rows: string[] = [];
for (let start = 0; start < frame.length; start += 24) {
  rows.push(Array.from(frame.slice(start, start + 24), byte => `0x${byte.toString(16).padStart(2, "0")}`).join(", "));
}
const arrayName = runtime ? "bootFrameRuns" : "bootFrame";
await Bun.write(join(sketch, "boot_frame.h"), `#pragma once\nstatic const uint8_t ${arrayName}[] PROGMEM = {\n${rows.join(",\n")}\n};\n`);
console.log(`Prepared panel sketch at ${sketch}`);
