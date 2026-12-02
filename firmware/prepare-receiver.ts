import { cp, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { buildFixtureBundle } from "../nas/display-bundle";

const root = "/tmp/dailymum-hardware";
const sketch = join(root, "drive_probe");
const file = join(root, "receiver.bundle");
await mkdir(root, { recursive: true });
await cp(join(import.meta.dir, "drive_probe"), sketch, { recursive: true });
await buildFixtureBundle(join(import.meta.dir, "../tests/fixtures/example-calendar.json"), "2026-12-01T10:00:00+01:00", 1n, file);
const bytes = await Bun.file(file).bytes();
const lines: string[] = [];
for (let start = 0; start < bytes.length; start += 24) {
  lines.push(Array.from(bytes.subarray(start, start + 24), byte => `0x${byte.toString(16).padStart(2, "0")}`).join(", "));
}
await Bun.write(join(sketch, "receiver_fixture.h"),
  `#pragma once\nstatic const uint8_t receiverFixture[] PROGMEM = {\n${lines.join(",\n")}\n};\n`);
console.log(`Prepared receiver bench sketch at ${sketch}`);
