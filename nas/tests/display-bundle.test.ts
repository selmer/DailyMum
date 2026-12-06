import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildFixtureBundle, displayDayBounds, encodePlanes } from "../display-bundle";

const unix = (iso: string) => Date.parse(iso) / 1000;
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

test("v1 uses separate ink planes in row order, MSB first", () => {
  const rgba = new Uint8Array(800 * 480 * 4).fill(255);
  const put = (x: number, y: number, color: number[]) => rgba.set(color, (y * 800 + x) * 4);
  put(0, 0, [0, 0, 0]);
  put(7, 0, [0, 0, 0]);
  put(1, 0, [176, 32, 32]);
  put(0, 1, [176, 32, 32]);
  const frame = encodePlanes(rgba);
  expect(frame.length).toBe(96000);
  expect(frame[0]).toBe(0x81);
  expect(frame[48000]).toBe(0x40);
  expect(frame[48100]).toBe(0x80);
  put(0, 0, [255, 0, 0]);
  expect(() => encodePlanes(rgba)).toThrow("outside the DailyMum palette");
});

test("Amsterdam display-day boundaries include both DST transitions", () => {
  expect(displayDayBounds(unix("2026-03-29T12:00:00+02:00"))).toEqual([
    unix("2026-03-28T23:00:00Z"), unix("2026-03-29T22:00:00Z"),
  ]);
  expect(displayDayBounds(unix("2026-10-25T12:00:00+01:00"))).toEqual([
    unix("2026-10-24T22:00:00Z"), unix("2026-10-25T23:00:00Z"),
  ]);
  expect(displayDayBounds(unix("2026-12-01T00:00:00+01:00"))[0]).toBe(unix("2026-11-30T23:00:00Z"));
});

test("hour changes alter only the regular date row, while minute and repeated-hour editions retain their frames", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dailymum-hour-bundle-"));
  const input = join(directory, "fixture.json");
  const output = join(directory, "edition.bundle");
  let sequence = 0n;
  async function edition(now: string) {
    await buildFixtureBundle(input, now, ++sequence, output, false, {});
    return Buffer.from(await Bun.file(output).arrayBuffer());
  }
  try {
    await Bun.write(input, JSON.stringify({ items: [] }));
    const first = await edition("2026-09-10T09:05:00+02:00");
    const sameHour = await edition("2026-09-10T09:59:00+02:00");
    const nextHour = await edition("2026-09-10T10:00:00+02:00");
    expect(sameHour.readBigUInt64LE(24)).toBe(first.readBigUInt64LE(24) + 1n);
    expect(sameHour.subarray(64, 160)).toEqual(first.subarray(64, 160));
    expect(nextHour.subarray(64, 128)).not.toEqual(first.subarray(64, 128));
    expect(nextHour.subarray(128, 160)).toEqual(first.subarray(128, 160));
    expect(nextHour.readBigUInt64LE(56)).toBe(BigInt(unix("2026-09-10T12:00:00+02:00")));
    for (const offset of [256, 96256, 256 + 48000, 96256 + 48000]) {
      expect(nextHour.subarray(offset, offset + 14500)).toEqual(first.subarray(offset, offset + 14500));
      expect(nextHour.subarray(offset + 20400, offset + 48000)).toEqual(first.subarray(offset + 20400, offset + 48000));
    }
    const firstTwo = await edition("2026-10-25T02:59:00+02:00");
    const repeatedTwo = await edition("2026-10-25T02:00:00+01:00");
    expect(repeatedTwo.subarray(64, 160)).toEqual(firstTwo.subarray(64, 160));

    for (const [before, after] of [
      ["2026-09-10T23:59:00+02:00", "2026-09-11T00:00:00+02:00"],
      ["2026-03-29T01:59:00+01:00", "2026-03-29T03:00:00+02:00"],
    ]) {
      const old = await edition(before);
      const fresh = await edition(after);
      expect(fresh.subarray(64, 128)).not.toEqual(old.subarray(64, 128));
      expect(fresh.subarray(128, 160)).toEqual(old.subarray(128, 160));
    }
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("agenda messages expire at the first valid time after a spring gap and respect autumn offsets", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dailymum-wall-time-"));
  const input = join(directory, "fixture.json");
  const output = join(directory, "edition.bundle");
  async function edition(start: string, end: string, now: string) {
    await Bun.write(input, JSON.stringify({ items: [{ summary: "Bericht: Test", start: { dateTime: start }, end: { dateTime: end } }] }));
    await buildFixtureBundle(input, now, 7n, output, false, {});
    return Buffer.from(await Bun.file(output).arrayBuffer());
  }
  try {
    const start = "2026-03-29T01:30:00+01:00";
    const end = "2026-03-29T02:30:00";
    const beforeGap = await edition(start, end, "2026-03-29T01:55:00+01:00");
    expect(beforeGap.readBigUInt64LE(48)).toBe(BigInt(unix("2026-03-29T03:00:00+02:00")));
    expect(beforeGap.subarray(64, 96).equals(beforeGap.subarray(96, 128))).toBe(false);
    const afterGap = await edition(start, end, "2026-03-29T03:15:00+02:00");
    expect(afterGap.subarray(64, 96).equals(afterGap.subarray(96, 128))).toBe(true);

    for (const [wallEnd, expected] of [
      ["2026-10-25T02:30:00", "2026-10-25T02:30:00+02:00"],
      ["2026-10-25T02:30:00+01:00", "2026-10-25T02:30:00+01:00"],
    ]) {
      const autumn = await edition("2026-10-25T01:30:00+02:00", wallEnd, "2026-10-25T02:00:00+02:00");
      expect(autumn.readBigUInt64LE(48)).toBe(BigInt(unix(expected)));
    }
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test("real fixture bundle has verified hashes, separate deadlines, and safe fallbacks in both layouts", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dailymum-bundletest-"));
  const now = "2026-12-01T10:00:00+01:00";
  const messageEnd = "2026-12-01T10:30:00+01:00";
  let safeHash: string | undefined;
  try {
    for (const [file, divider] of [["example-calendar.json", 393], ["long-calendar.json", 322]] as const) {
      const fixture = await Bun.file(join(import.meta.dir, "../../tests/fixtures", file)).json();
      fixture.items.find((entry: { id: string }) => entry.id === "message").end = { dateTime: messageEnd };
      const input = join(directory, file);
      const output = join(directory, "example.bundle");
      await Bun.write(input, JSON.stringify(fixture));
      await buildFixtureBundle(input, now, 7n, output);
      const bundle = Buffer.from(await Bun.file(output).arrayBuffer());
      expect((await stat(output)).mode & 0o777).toBe(0o600);
      expect(bundle.length).toBe(288256);
      expect(bundle.toString("ascii", 0, 8)).toBe("DMUMEP01");
      expect([8, 10, 12, 14].map(offset => bundle.readUInt16LE(offset))).toEqual([1, 256, 800, 480]);
      expect([...bundle.subarray(16, 20)]).toEqual([3, 2, 0, 0]);
      expect(bundle.readUInt32LE(20)).toBe(288000);
      expect(bundle.readBigUInt64LE(24)).toBe(7n);
      expect([32, 40, 48, 56, 160, 168].map(offset => Number(bundle.readBigUInt64LE(offset)))).toEqual([
        unix(now), unix(now), unix(messageEnd), unix(now) + 7200,
        unix("2026-12-01T00:00:00+01:00"), unix("2026-12-02T00:00:00+01:00"),
      ]);
      expect(bundle.subarray(176, 224).some(Boolean)).toBe(false);
      expect(hash(bundle.subarray(0, 224))).toBe(bundle.toString("hex", 224, 256));
      const frames = [256, 96256, 192256].map((offset, index) => {
        const frame = bundle.subarray(offset, offset + 96000);
        expect(hash(frame)).toBe(bundle.toString("hex", 64 + index * 32, 96 + index * 32));
        expect(frame.subarray(0, 48000).some((byte, i) => byte & frame[48000 + i])).toBe(false);
        return frame;
      });
      const [normal, programme, safe] = frames;
      const messageStart = (divider + 2) * 100;
      for (const offset of [0, 48000]) {
        expect(programme.subarray(offset, offset + messageStart).equals(normal.subarray(offset, offset + messageStart))).toBe(true);
        expect(programme.subarray(offset + messageStart, offset + 48000).some(Boolean)).toBe(false);
      }
      expect(normal.subarray(messageStart, 48000).some(Boolean)).toBe(true);
      expect(safe.subarray(0, 16000).some(Boolean)).toBe(false);
      expect(safe.subarray(16000, 32000).some(Boolean)).toBe(true);
      expect(safe.subarray(32000).some(Boolean)).toBe(false);
      if (safeHash) expect(hash(safe)).toBe(safeHash);
      safeHash = hash(safe);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
