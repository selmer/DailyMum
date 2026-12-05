import { createHash, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, open, rename, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { maxPhotoBytes, photoPixels, renderAgenda } from "./agenda-layout";

const width = 800;
const height = 480;
const rowBytes = width / 8;
const planeBytes = rowBytes * height;
const frameBytes = 2 * planeBytes;
const headerBytes = 256;
const repo = resolve(import.meta.dir, "..");
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", dateStyle: "short" });

function run(argv: string[], env = process.env) {
  const result = Bun.spawnSync(argv, { cwd: repo, env });
  if (result.exitCode !== 0) throw new Error(`${argv[0]} failed: ${result.stderr.toString().trim()}`);
  return result.stdout;
}

export function displayDateAt(seconds: number) {
  return dateFormat.format(seconds * 1000);
}

export function displayDayBounds(seconds: number) {
  const today = displayDateAt(seconds);
  const sameDate = (time: number) => displayDateAt(time) === today;
  // Amsterdam display days are 23–25 hours across DST. Find both midnights
  // in epoch seconds without assuming the offset at midday applies at midnight.
  function boundary(low: number, high: number, upperIsToday: boolean) {
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (sameDate(mid) === upperIsToday) high = mid;
      else low = mid;
    }
    return high;
  }
  return [boundary(seconds - 26 * 3600, seconds, true), boundary(seconds, seconds + 26 * 3600, false)] as const;
}

export function encodePlanes(rgba: Uint8Array) {
  if (rgba.length !== width * height * 4) throw new Error("Expected 800 × 480 opaque RGBA pixels");
  const frame = Buffer.alloc(frameBytes);
  for (let pixel = 0; pixel < width * height; pixel++) {
    const offset = pixel * 4;
    const r = rgba[offset];
    const g = rgba[offset + 1];
    const b = rgba[offset + 2];
    if (rgba[offset + 3] !== 255) throw new Error("Unexpected transparent pixel");
    if (r === 255 && g === 255 && b === 255) continue;
    const offsetInFrame = r === 0 && g === 0 && b === 0 ? 0 : r === 176 && g === 32 && b === 32 ? planeBytes : -1;
    if (offsetInFrame < 0) throw new Error("Pixel outside the DailyMum palette");
    frame[offsetInFrame + (pixel >> 3)] |= 0x80 >> (pixel & 7);
  }
  return frame;
}

function programmeOnly(normal: Buffer) {
  const separators = [322, 393].filter(y => {
    for (let x = 28; x <= 772; x++) {
      const pixel = y * width + x;
      if (!(normal[pixel >> 3] & (0x80 >> (pixel & 7)))) return false;
    }
    return true;
  });
  if (separators.length !== 1) throw new Error("Unrecognised agenda layout: expected one message divider");
  // The renderer draws a two-pixel line. Clearing rows below it preserves the
  // agenda geometry, including the compact layout used for a two-line message.
  const programme = Buffer.from(normal);
  const firstClearByte = (separators[0] + 2) * rowBytes;
  programme.fill(0, firstClearByte, planeBytes);
  programme.fill(0, planeBytes + firstClearByte, frameBytes);
  return programme;
}

export type AgendaLayoutOptions = { photo?: Uint8Array };

export async function buildFixtureBundle(input: string, now: string, sequence: bigint, output: string, liveClock = false, layout?: AgendaLayoutOptions) {
  const source = await Bun.file(input).json();
  if ((source.timeZone ?? "Europe/Amsterdam") !== "Europe/Amsterdam") throw new Error("Use an Amsterdam display-day fixture");
  return buildBundle(["--input", resolve(input)], now, sequence, output, liveClock, layout && { source, photo: layout.photo });
}

export async function buildCalendarBundle(calendar: string, token: string, now: string, sequence: bigint, output: string) {
  return buildBundle(["--google-calendar", calendar, "--calendar-token-file", resolve(token)], now, sequence, output, true);
}

async function buildBundle(sourceArgs: string[], now: string, sequence: bigint, output: string, liveClock: boolean, layout?: { source: Parameters<typeof renderAgenda>[0]; photo?: Uint8Array }) {
  const milliseconds = Date.parse(now);
  if (!Number.isFinite(milliseconds) || milliseconds < 0 || !/(Z|[+-]\d{2}:\d{2})$/i.test(now)) {
    throw new Error("Supply an ISO date/time with an explicit UTC offset");
  }
  if (sequence <= 0n || sequence > 0xffffffffffffffffn) throw new Error("Sequence must be a positive uint64");

  const temporary = await mkdtemp(join(tmpdir(), "dailymum-bundle-"));
  try {
    const seconds = Math.floor(milliseconds / 1000);
    const [dayStart, dayEnd] = displayDayBounds(seconds);
    let normal: Buffer, programme: Buffer, messageEnd: number;
    if (layout) {
      const render = renderAgenda(layout.source, milliseconds, [dayStart * 1000, dayEnd * 1000], layout.photo);
      normal = encodePlanes(render.normal);
      programme = encodePlanes(render.programme);
      messageEnd = render.messageEnd ?? dayEnd * 1000;
    } else {
      const png = join(temporary, "normal.png");
      const report = JSON.parse(run([process.env.DAILYMUM_PYTHON || "python3", "-m", "dailymum", ...sourceArgs, "--now", now, "--output", png], {
        ...process.env, PYTHONPATH: join(repo, "nas/src"),
      }).toString());
      const size = run(["magick", "identify", "-format", "%wx%h", png]).toString();
      if (size !== `${width}x${height}`) throw new Error("The renderer returned an unexpected canvas");
      normal = encodePlanes(run(["magick", png, "-depth", "8", "rgba:-"]));
      programme = programmeOnly(normal);
      messageEnd = Date.parse(report.valid_until);
    }
    const font = process.env.DAILYMUM_FONT || run(["fc-match", "-f", "%{file}", "Noto Sans"]).toString().trim();
    const safe = encodePlanes(run(["magick", "-size", `${width}x${height}`, "xc:white", "-font", font,
      "-fill", "black", "-gravity", "center", "-pointsize", "42", "-annotate", "+0-30", "Gegevens niet actueel",
      "-pointsize", "36", "-annotate", "+0+30", "Vraag het even aan familie", "-colorspace", "gray", "-threshold", "50%",
      "-alpha", "opaque", "-depth", "8", "rgba:-"]));
    const frames = [normal, programme, safe];

    const issued = liveClock ? Math.floor(Date.now() / 1000) : seconds;
    const programmeEnd = Math.min(seconds + 7200, dayEnd);
    const normalEnd = Math.min(Math.floor(messageEnd / 1000), programmeEnd);
    if (!Number.isFinite(normalEnd) || normalEnd < seconds) throw new Error("The renderer returned an invalid deadline");
    if (issued < seconds || issued >= programmeEnd) throw new Error("The snapshot is no longer current");
    const header = Buffer.alloc(headerBytes);
    header.write("DMUMEP01");
    header.writeUInt16LE(1, 8);
    header.writeUInt16LE(headerBytes, 10);
    header.writeUInt16LE(width, 12);
    header.writeUInt16LE(height, 14);
    header[16] = frames.length;
    header[17] = 2;
    header.writeUInt32LE(frames.length * frameBytes, 20);
    header.writeBigUInt64LE(sequence, 24);
    for (const [offset, value] of [[32, seconds], [40, issued], [48, normalEnd], [56, programmeEnd], [160, dayStart], [168, dayEnd]]) {
      header.writeBigUInt64LE(BigInt(value), offset);
    }
    for (const [index, frame] of frames.entries()) createHash("sha256").update(frame).digest().copy(header, 64 + 32 * index);
    createHash("sha256").update(header.subarray(0, 224)).digest().copy(header, 224);

    const destination = resolve(output);
    await mkdir(dirname(destination), { recursive: true });
    const staging = join(dirname(destination), `.dailymum-${randomUUID()}.tmp`);
    try {
      const file = await open(staging, "wx", 0o600);
      try {
        await file.writeFile(Buffer.concat([header, ...frames]));
      } finally {
        await file.close();
      }
      await rename(staging, destination);
    } finally {
      await rm(staging, { force: true });
    }
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const [input, now, counter, output, flag, photo, ...extra] = Bun.argv.slice(2);
  if (!input || !now || !counter || !/^\d+$/.test(counter) || !output || extra.length || (flag && flag !== "--agenda-photo")) {
    console.error("Usage: bun nas/display-bundle.ts FIXTURE_JSON ISO_TIME SEQUENCE OUTPUT [--agenda-photo [PHOTO]]");
    process.exitCode = 2;
  } else {
    try {
      if (photo) {
        const info = await stat(photo);
        if (!info.isFile() || info.size > maxPhotoBytes) throw new Error("Use a regular photo file within the configured size limit");
      }
      const layout = flag ? { photo: photo ? photoPixels(await Bun.file(photo).bytes()) : undefined } : undefined;
      await buildFixtureBundle(input, now, BigInt(counter), output, false, layout);
      console.log("Wrote a 288256-byte v1 fixture bundle.");
    } catch (error) {
      console.error(error instanceof Error ? error.message : "Could not build the fixture bundle");
      process.exitCode = 1;
    }
  }
}
