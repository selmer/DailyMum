const zone = "Europe/Amsterdam";
const calendarDate = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" });
const clock = new Intl.DateTimeFormat("nl-NL", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const displayHour = new Intl.DateTimeFormat("nl-NL", { timeZone: zone, hour: "2-digit", hourCycle: "h23" });
const offset = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" });
const dayMs = 86_400_000;
const photoWidth = 274;
const photoHeight = 184;
export const maxPhotoBytes = 32 * 1024 * 1024;
const fullDecodePixels = 16_000_000;
const maxJpegPixels = 64_000_000;
const red = "#b02020";

type Timing = { date?: string; dateTime?: string };
type CalendarItem = { id?: string; summary?: string; start: Timing; end?: Timing; endTimeUnspecified?: boolean; status?: string };
type Entry = { id: string; title: string; start: number; end: number; allDay: boolean };

export function magick(args: string[], stdin?: Uint8Array, timeout = 10000) {
  const result = Bun.spawnSync(["magick", ...args], { stdin, stderr: "pipe", timeout });
  if (result.exitCode !== 0) throw new Error("ImageMagick could not process the display image");
  return result.stdout;
}

function joinTime(timing?: Timing) {
  const value = timing?.dateTime ?? (timing?.date && `${timing.date}T00:00:00`);
  if (!value) return NaN;
  if (/(?:Z|[+-]\d\d:\d\d)$/i.test(value)) return Date.parse(value);
  const wall = Date.parse(`${value}Z`);
  if (!Number.isFinite(wall)) return NaN;
  const zoneOffset = (instant: number) => {
    const name = offset.formatToParts(instant).find(part => part.type === "timeZoneName")!.value;
    const [, sign, hours, minutes] = name.match(/GMT([+-])(\d\d):(\d\d)/)!;
    return (sign === "+" ? 1 : -1) * (Number(hours) * 60 + Number(minutes)) * 60000;
  };
  // Keep the earlier occurrence of repeated wall times.
  const early = zoneOffset(wall - dayMs);
  const candidate = wall - early;
  if (zoneOffset(candidate) === early) return candidate;
  const late = zoneOffset(wall + dayMs);
  const adjusted = wall - late;
  if (late <= early || zoneOffset(adjusted) === late) return adjusted;

  // Neither offset maps back to this wall time. Use the first valid instant.
  let low = adjusted;
  let high = candidate;
  while (high - low > 1) {
    const midpoint = Math.floor((low + high) / 2);
    if (zoneOffset(midpoint) === early) low = midpoint;
    else high = midpoint;
  }
  return high;
}

export function photoPixels(bytes: Uint8Array, deadline = Infinity, downsampleJpeg = false) {
  if (bytes.length > maxPhotoBytes) throw new Error("Photo is too large");
  const png = Buffer.from(bytes.subarray(0, 8)).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (!png && !jpeg) throw new Error("Unsupported photo");
  const input = png ? "png:-[0]" : "jpeg:-[0]";
  const decode = (args: string[]) => {
    const remaining = Math.min(10000, Math.floor(deadline - performance.now()));
    if (remaining <= 0) throw new Error("Photo read timed out");
    return magick(args, bytes, remaining);
  };
  const [width, height] = decode(["identify", "-ping", "-format", "%w %h", input]).toString().split(" ").map(Number);
  const area = width * height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      area > (jpeg ? maxJpegPixels : fullDecodePixels)) throw new Error("Unsupported photo dimensions");
  const size = `${photoWidth}x${photoHeight}`;
  // Give the JPEG decoder a square target so a rotated source still has room for the crop.
  const decodeHint = 4 * photoWidth;
  const sampling = jpeg && (downsampleJpeg || area > fullDecodePixels) ? ["-define", `jpeg:size=${decodeHint}x${decodeHint}`] : [];
  const pixels = decode(["-limit", "memory", "128MiB", "-limit", "map", "128MiB", "-limit", "disk", "0",
    ...sampling, input, "-auto-orient", "-background", "white", "-alpha", "remove", "-alpha", "off", "-colorspace", "gray",
    "-resize", `${size}^`, "-gravity", "center", "-extent", size, "-dither", "FloydSteinberg", "-remap", "pattern:gray50",
    "-depth", "8", "gray:-"]);
  if (pixels.length !== photoWidth * photoHeight) throw new Error("Unexpected decoded photo size");
  return pixels;
}

const xml = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]!);
const clean = (value: string) => value.replace(/[\u0000-\u001f\u007f\u200b]/g, " ").trim().replace(/\s+/gu, " ");

export function renderAgenda(source: { items: CalendarItem[] }, now: number, [start, end]: readonly [number, number], photo?: Uint8Array) {
  const entries: Entry[] = [];
  const messages: Entry[] = [];
  for (const [index, item] of source.items.entries()) {
    if (item.status === "cancelled") continue;
    const summary = clean(item.summary ?? "");
    if (/^foto:/i.test(summary)) continue;
    const begins = joinTime(item.start);
    if (!Number.isFinite(begins)) throw new Error("Appointment has no valid start");
    let ends = joinTime(item.end);
    if (item.endTimeUnspecified || !(ends > begins)) {
      const following = new Date(Date.parse(calendarDate.format(begins) + "T00:00:00Z") + dayMs);
      ends = joinTime({ date: following.toISOString().slice(0, 10) });
    }
    if (!(begins < end && ends > start)) continue;
    const id = item.id ?? String(index);
    const entry = { id, title: summary || "Een afspraak in de agenda", start: begins, end: ends, allDay: !!item.start.date };
    if (!/^bericht:/i.test(summary)) entries.push(entry);
    else if (summary.slice(8).trim() && begins <= now && now < ends) messages.push({ ...entry, title: summary.slice(8).trim() });
  }
  const rank = (e: Entry) => e.allDay ? 0 : e.start <= now && now < e.end ? 1 : e.start > now ? 2 : 3;
  const prioritized = entries.sort((a, b) => rank(a) - rank(b) || (a.allDay && b.allDay
    ? a.title.localeCompare(b.title, "nl") : rank(a) === 3 ? b.end - a.end : a.start - b.start) || a.id.localeCompare(b.id));
  const selected = prioritized.slice(0, 3).sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start || a.id.localeCompare(b.id));
  const overflow = entries.length - selected.length;
  const message = messages.sort((a, b) => b.start - a.start || b.id.localeCompare(a.id))[0];

  const configured = process.env.DAILYMUM_FONT;
  const font = configured ?? magick(["-list", "font"]).toString().match(/glyphs:\s+([^\n]*?(?:NotoSans-Regular|DejaVuSans)\.ttf)\s*$/m)?.[1]
    ?? Bun.spawnSync(["fc-match", "-f", "%{file}", "sans-serif"]).stdout.toString();
  if (!font) throw new Error("No suitable display font");
  const family = Bun.spawnSync(["fc-scan", "-f", "%{family[0]}", font]).stdout.toString() || "sans-serif";
  const sizes = new Map<string, number>();
  const measure = (value: string, size: number) => {
    const key = `${size}:${value}`;
    const prior = sizes.get(key);
    if (prior !== undefined) return prior;
    if (value.length > 200) return Infinity;
    // The leading space prevents label's indirect-file input syntax.
    const literal = value.replace(/\\/g, "\\\\").replace(/%/g, "%%");
    const width = Number(magick(["-font", font, "-pointsize", String(size), `label: ${literal}`, "-format", "%w", "info:"]).toString());
    sizes.set(key, width);
    return width;
  };
  const fit = (value: string, size: number, width: number, maximum: number) => {
    const lines: string[] = [];
    for (const word of value.split(" ")) {
      if (measure(word, size) > width) return;
      const last = lines.at(-1);
      if (last && measure(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
      if (lines.length > maximum) return;
    }
    return lines;
  };
  const text = (x: number, y: number, value: string, size: number, bold = false, color = "black") =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold ? 700 : 400}" fill="${color}">${xml(value)}</text>`;
  const weekday = new Intl.DateTimeFormat("nl-NL", { timeZone: zone, weekday: "long" }).format(now).toUpperCase();
  const date = new Intl.DateTimeFormat("nl-NL", { timeZone: zone, dateStyle: "long" }).format(now);
  const headingSize = 32;
  const dividerX = 478;
  const base = [text(35, 57, "Vandaag is het", 36, true), text(35, 134, weekday, 65, true, red),
    text(35, 187, `${date}, ${displayHour.format(now)} uur`, 33),
    `<path d="M22 221H778 M${dividerX} 231V462" fill="none" stroke="${red}" stroke-width="3"/>`,
    `<path d="M29 253h32v29H29z M29 261h32 M36 248v9 M54 248v9" fill="none" stroke="${red}" stroke-width="4" stroke-linecap="round"/>`,
    text(75, 280, "Vandaag:", headingSize, true)];
  if (!selected.length) base.push(text(27, 331, "Vandaag geen afspraken", 30));
  if (overflow) base.push(text(27, 473, "Meer afspraken vandaag", 20));
  let baseline = 319;
  let extra = 1;
  let titleFallbacks = 0;
  const titleX = 132;
  const titleWidth = dividerX - 4 - titleX;
  for (const entry of selected) {
    const label = text(27, baseline, entry.allDay ? "Hele dag" : clock.format(entry.start), entry.allDay ? 20 : 32, true);
    base.push(`<g transform="translate(27 0) scale(0.86 1) translate(-27 0)">${label}</g>`);
    const fitted = fit(entry.title, headingSize, titleWidth, 1 + extra);
    const title = fitted ?? ["Titel te lang"];
    if (!fitted) titleFallbacks++;
    extra -= title.length - 1;
    for (const line of title) {
      base.push(text(titleX, baseline, line, headingSize));
      baseline += 41;
    }
  }
  const messageItems: string[] = [];
  if (message) {
    messageItems.push(`<path d="M493 267c0-10 8-17 20-17s20 7 20 17-8 17-20 17h-7l-10 6 3-10c-4-3-6-8-6-13z" fill="none" stroke="${red}" stroke-width="4"/>`,
      text(544, 280, "Bericht:", headingSize, true), `<rect x="492" y="302" width="285" height="154" rx="12" fill="none" stroke="${red}" stroke-width="2"/>`);
    const lines = fit(message.title, 36, 268, 4) ?? ["Er staat een", "lang bericht", "in de agenda"];
    lines.forEach((line, index) => messageItems.push(text(499, 335 + 37 * index, line, 36)));
  }
  function pixels(items: string[]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480"><rect width="800" height="480" fill="white"/><g font-family="${xml(family)}">${base.join("")}${items.join("")}</g></svg>`;
    const rsvg = Bun.which("rsvg-convert");
    let input = Buffer.from(svg);
    let format = "svg:-";
    if (rsvg) {
      // Call the renderer directly so ImageMagick does not need SVG delegate permissions.
      const converted = Bun.spawnSync([rsvg], { stdin: input, stderr: "pipe", timeout: 10000 });
      if (converted.exitCode !== 0) throw new Error("Could not render the agenda layout");
      input = converted.stdout;
      format = "png:-";
    }
    const rgba = magick(["-font", font, format, "-alpha", "off", "-alpha", "opaque", "-depth", "8", "rgba:-"], input);
    if (rgba.length !== 800 * 480 * 4) throw new Error("Incorrect display canvas size");
    for (let i = 0; i < rgba.length; i += 4) {
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const color = r - g >= 70 ? [176, 32, 32] : r + g + b < 384 ? [0, 0, 0] : [255, 255, 255];
      rgba.set(color, i);
    }
    if (photo) {
      if (photo.length !== photoWidth * photoHeight) throw new Error("Invalid display photo");
      for (let y = 0; y < photoHeight; y++) for (let x = 0; x < photoWidth; x++) {
        const dx = Math.max(12 - x, x - (photoWidth - 13), 0);
        const dy = Math.max(12 - y, y - (photoHeight - 13), 0);
        if (dx * dx + dy * dy > 144) continue;
        const shade = photo[y * photoWidth + x] < 128 ? 0 : 255;
        rgba.fill(shade, ((20 + y) * 800 + 508 + x) * 4, ((20 + y) * 800 + 508 + x) * 4 + 3);
      }
    }
    return rgba;
  }
  const programme = pixels([]);
  return { normal: message ? pixels(messageItems) : programme, programme, messageEnd: message?.end, shown: selected.length, overflow, titleFallbacks };
}
