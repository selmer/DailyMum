import { expect, setSystemTime, spyOn, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildFixtureBundle, displayDayBounds } from "../display-bundle";
import { magick, maxPhotoBytes, renderAgenda, photoPixels } from "../agenda-layout";
import { choosePhoto, photoConfigFrom, readApprovedPhoto } from "../photo-intake";
import { publicationSnapshot } from "../calendar-publication";
import { calendarScope, driveScope, photoReaderScope } from "../calendar-setup";
import { configFrom, workerAction } from "../publisher";

const fixtures = join(import.meta.dir, "../../tests/fixtures/agenda-photo");
const fixture = await Bun.file(join(fixtures, "appointments.json")).json();
const wider = await Bun.file(join(fixtures, "wider-agenda.json")).json();
const message = fixture.items.at(-1);
const now = "2026-12-01T10:00:00+01:00";
const bounds = [Date.parse("2026-12-01T00:00:00+01:00"), Date.parse("2026-12-02T00:00:00+01:00")] as const;
const photo = (size: string) => Bun.spawnSync(["magick", "-size", size, "gradient:black-white", "png:-"]).stdout;
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

async function publishInFreshProcess(path: string, instant: string, fetcher: typeof fetch) {
  const replies = await mkdtemp(join(tmpdir(), "dailymum-worker-replies-"));
  const worker = Bun.spawn([process.execPath, join(import.meta.dir, "fixtures/publish-in-process.ts"), path, instant, replies], {
    stdout: "ignore", stderr: "ignore", signal: AbortSignal.timeout(8000),
  });
  let finished = false;
  const exited = worker.exited.then(code => {
    finished = true;
    return code;
  });
  try {
    for (let index = 0; !finished; index++) {
      const requestPath = join(replies, `request-${index}.json`);
      while (!finished && !(await Bun.file(requestPath).exists())) await Bun.sleep(5);
      if (finished) break;
      const request = await Bun.file(requestPath).json();
      let reply;
      try {
        const response = await fetcher(request.url, {
          method: request.method, headers: request.headers, redirect: request.redirect,
          body: request.form === undefined
            ? request.bytes === undefined ? undefined : Buffer.from(request.bytes, "base64")
            : new URLSearchParams(request.form),
        });
        reply = { status: response.status, body: Buffer.from(await response.arrayBuffer()).toString("base64") };
      } catch (error) {
        reply = { error: String(error) };
      }
      const responseFile = join(replies, `reply-${index}.json`);
      await Bun.write(responseFile + ".tmp", JSON.stringify(reply));
      await rename(responseFile + ".tmp", responseFile);
    }
    const exit = await exited;
    const result = Bun.file(join(replies, "result.json"));
    if (!(await result.exists())) throw new Error(`Publisher subprocess exited with code ${exit}`);
    const published = await result.json();
    if (exit !== 0) throw new Error(published.error || `Publisher subprocess exited with code ${exit}`);
    expect(published.result).toBe("published_verified");
    expect(published.pid).not.toBe(process.pid);
    return published.pid;
  } finally {
    worker.kill();
    await worker.exited;
    await rm(replies, { recursive: true, force: true });
  }
}

function renderWithLayout(items: Parameters<typeof renderAgenda>[0]["items"], pixels?: Uint8Array, instant = now) {
  const capture = spyOn(Bun, "spawnSync");
  try {
    const time = Date.parse(instant);
    const [dayStart, dayEnd] = displayDayBounds(Math.floor(time / 1000));
    const render = renderAgenda({ items }, time, [dayStart * 1000, dayEnd * 1000], pixels);
    const layouts = capture.mock.calls.flatMap(([, options]) => {
      const stdin = options?.stdin;
      if (!Buffer.isBuffer(stdin)) return [];
      const svg = stdin.toString();
      return svg.startsWith("<svg") ? [svg] : [];
    });
    expect(layouts).not.toHaveLength(0);
    return { ...render, svg: layouts.at(-1)! };
  } finally { capture.mockRestore(); }
}

test("the full Dutch date and hour fit beside the photo in both agenda frames", async () => {
  const [appointment, , , note] = wider.items;
  const ordinary = renderWithLayout([appointment, note]);
  expect(ordinary.svg).toMatch(/<text x="35" y="187" font-size="33"[^>]*>1 december 2026, 10 uur<\/text>/);
  expect(ordinary.normal).not.toEqual(ordinary.programme);

  const portrait = photoPixels(await Bun.file(join(fixtures, "portrait.png")).bytes());
  for (const pixels of [undefined, portrait]) {
    const render = renderWithLayout([], pixels, "2026-09-10T00:00:00+02:00");
    expect(render.svg).toMatch(/<text x="35" y="187" font-size="33"[^>]*>10 september 2026, 00 uur<\/text>/);
    for (let y = 145; y < 204; y++) {
      const gap = render.normal.subarray((y * 800 + 496) * 4, (y * 800 + 508) * 4);
      if (gap.some(channel => channel !== 255)) throw new Error(`The date line enters the photo gap at row ${y}`);
    }
  }
});

test("the date line uses Amsterdam's hour at midnight and both clock changes", () => {
  const cases = [
    ["2026-09-10T21:59:00Z", "10 september 2026, 23 uur"],
    ["2026-09-10T22:00:00Z", "11 september 2026, 00 uur"],
    ["2026-03-29T00:59:00Z", "29 maart 2026, 01 uur"],
    ["2026-03-29T01:00:00Z", "29 maart 2026, 03 uur"],
    ["2026-10-25T00:59:00Z", "25 oktober 2026, 02 uur"],
    ["2026-10-25T01:00:00Z", "25 oktober 2026, 02 uur"],
  ];
  for (const [instant, label] of cases) {
    expect(renderWithLayout([], undefined, instant).svg).toContain(`>${label}</text>`);
  }
});

function agendaTitles(svg: string) {
  return [...svg.matchAll(/<text x="132" y="\d+" font-size="32"[^>]*>([^<]+)<\/text>/g)].map(([, title]) => title);
}

test("agenda capacity, stable regions, and both photo orientations", async () => {
  for (const count of [0, 2, 3, 4]) {
    const result = renderAgenda({ items: [...fixture.items.slice(0, count), message] }, Date.parse(now), bounds);
    expect(result.shown).toBe(Math.min(3, count));
    expect(result.overflow).toBe(Math.max(0, count - 3));
    expect(result.titleFallbacks).toBe(0);
  }
  for (const name of ["portrait.png", "landscape.png"]) {
    const bytes = await Bun.file(join(fixtures, name)).bytes();
    expect(photoPixels(bytes)).toHaveLength(274 * 184);
    expect(() => photoPixels(bytes, 0)).toThrow("Photo read timed out");
  }
  const invalid = await Bun.file(join(fixtures, "invalid-photo.txt")).bytes();
  expect(() => photoPixels(invalid)).toThrow();
});

test("the wider column fits the reference titles and preserves the shared word-wrap budget", () => {
  const [coffee, visit, dinner] = wider.items;
  const reference = renderWithLayout(wider.items);
  expect(reference.shown).toBe(3);
  expect(reference.titleFallbacks).toBe(0);
  expect(reference.svg).toMatch(/font-size="32"[^>]*>Vandaag:<\/text>/);
  expect(agendaTitles(reference.svg)).toEqual(["Samen koffie drinken", "Je dochter komt op", "bezoek", "Avondeten"]);
  const long = { ...visit, summary: wider.wrappedTitle };
  const wrapped = agendaTitles(renderWithLayout([coffee, long, dinner]).svg);
  expect(wrapped).toHaveLength(4);
  expect(wrapped.slice(1, 3).join(" ")).toBe(wider.wrappedTitle);
  const competing = renderWithLayout([coffee, long, { ...dinner, summary: wider.competingTitle }]);
  expect(competing.titleFallbacks).toBe(1);
  expect(agendaTitles(competing.svg)).toEqual([...wrapped.slice(0, 3), "Titel te lang"]);
  const overwide = renderWithLayout([{ ...coffee, summary: wider.overwideWord }, long, dinner]);
  expect(overwide.titleFallbacks).toBe(1);
  expect(agendaTitles(overwide.svg)).toEqual(["Titel te lang", ...wrapped.slice(1)]);
});

test("the title column uses the full 342 px fitting width before wrapping", () => {
  const priorFont = process.env.DAILYMUM_FONT;
  const font = priorFont ?? Bun.spawnSync(["fc-match", "-f", "%{file}", "sans-serif"]).stdout.toString();
  const measure = (title: string) =>
    Number(magick(["-font", font, "-pointsize", "32", `label: ${title}`, "-format", "%w", "info:"]).toString());
  const boundaryTitle = ["Samen thee drinken?", "Samen buiten eten, nu"].find(title => measure(title) === 342);
  expect(boundaryTitle).toBeDefined();
  if (!boundaryTitle) throw new Error("No 342 px fixture for the configured display font");
  const widerTitle = `${boundaryTitle} bij ons`;
  expect(measure(widerTitle)).toBeGreaterThan(342);
  const [coffee, visit, dinner] = wider.items;
  const long = { ...visit, summary: wider.wrappedTitle };
  process.env.DAILYMUM_FONT = font;
  try {
    for (const lines of [[boundaryTitle], [boundaryTitle, "bij ons"]]) {
      const title = lines.join(" ");
      const agenda = renderWithLayout([{ ...coffee, summary: title }, long, dinner]);
      const titles = agendaTitles(agenda.svg);
      expect(titles.slice(0, lines.length)).toEqual(lines);
      expect(titles.slice(lines.length, -1).join(" ")).toBe(lines.length === 1 ? wider.wrappedTitle : "Titel te lang");
      expect(titles.at(-1)).toBe(dinner.summary);
      expect(agenda.shown).toBe(3);
    }
  } finally {
    if (priorFont === undefined) delete process.env.DAILYMUM_FONT;
    else process.env.DAILYMUM_FONT = priorFont;
  }
});

test("overflow keeps the all-day, ongoing and upcoming appointments with a wrapped title", () => {
  const timed = (summary: string, start: string, end: string) => ({
    summary, start: { dateTime: `2026-12-01T${start}:00+01:00` }, end: { dateTime: `2026-12-01T${end}:00+01:00` },
  });
  const allDay = { summary: "Vrij", start: { date: "2026-12-01" }, end: { date: "2026-12-02" } };
  const ongoing = timed(wider.wrappedTitle, "09:30", "10:30");
  const upcoming = timed("Lunch", "12:00", "13:00");
  const finished = timed("Ontbijt", "08:00", "09:00");
  const note = wider.items[3];
  const input = { items: [upcoming, finished, ongoing, allDay, note] };
  const image = photoPixels(photo("140x80"));
  const plain = renderWithLayout(input.items);
  const illustrated = renderWithLayout(input.items, image);
  expect(illustrated.svg).toBe(plain.svg);
  const titles = agendaTitles(plain.svg);
  expect([titles[0], titles.slice(1, 3).join(" "), titles[3]]).toEqual(["Vrij", wider.wrappedTitle, "Lunch"]);
  expect(plain.svg).toContain(">Meer afspraken vandaag</text>");
  expect(plain.svg).not.toContain("Ontbijt");
  const labels = [...plain.svg.matchAll(/<text x="27" y="(319|360|442)"[^>]*>([^<]+)<\/text>/g)];
  expect(labels.map(([, y, label]) => [Number(y), label])).toEqual([[319, "Hele dag"], [360, "09:30"], [442, "12:00"]]);
  for (const [, y] of labels) {
    for (let row = Number(y) - 32; row < Number(y) + 8; row++) {
      const gutter = plain.normal.subarray((row * 800 + 115) * 4, (row * 800 + 132) * 4);
      if (gutter.some(channel => channel !== 255)) throw new Error(`Time label overlaps title gutter at row ${row}`);
    }
  }
  const messageLines = [...plain.svg.matchAll(/<text x="499" y="\d+" font-size="36"[^>]*>([^<]+)<\/text>/g)].map(([, line]) => line);
  expect(messageLines).toEqual(["Papa is", "boodschappen", "doen."]);
  expect(illustrated.normal).not.toEqual(plain.normal);
  for (const variant of ["normal", "programme"] as const) {
    for (let y = 0; y < 480; y++) {
      const start = y * 800 * 4;
      const end = start + 800 * 4;
      const inPhoto = y >= 20 && y < 204;
      const left = inPhoto ? start + 508 * 4 : end;
      const right = inPhoto ? start + 782 * 4 : end;
      if (!Buffer.from(illustrated[variant].subarray(start, left)).equals(plain[variant].subarray(start, left)) ||
          !Buffer.from(illustrated[variant].subarray(right, end)).equals(plain[variant].subarray(right, end))) {
        throw new Error(`Photo changed pixels outside its slot in the ${variant} frame at row ${y}`);
      }
    }
  }
});

test("photo edition preserves v1 and clears only the message region", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dailymum-agenda-photo-"));
  try {
    const input = join(dir, "agenda.json");
    const output = join(dir, "display.bundle");
    await Bun.write(input, JSON.stringify({ items: [...fixture.items.slice(0, 3), message] }));
    await buildFixtureBundle(input, now, 7n, output, false, { photo: photoPixels(photo("140x80")) });
    const bytes = Buffer.from(await Bun.file(output).arrayBuffer());
    expect(bytes.length).toBe(288256);
    expect(bytes.toString("ascii", 0, 8)).toBe("DMUMEP01");
    expect(bytes.readBigUInt64LE(48)).toBe(BigInt(Date.parse(message.end.dateTime) / 1000));
    const frames = [256, 96256, 192256].map((offset, index) => {
      const frame = bytes.subarray(offset, offset + 96000);
      expect(hash(frame)).toBe(bytes.toString("hex", 64 + index * 32, 96 + index * 32));
      expect(frame.subarray(0, 48000).some((byte, i) => byte & frame[48000 + i])).toBe(false);
      return frame;
    });
    const [normal, programme] = frames;
    let changes = 0;
    for (let i = 0; i < normal.length; i++) {
      const difference = normal[i] ^ programme[i];
      if (difference === 0) continue;
      const offset = i % 48000;
      for (let bit = 0; bit < 8; bit++) {
        if (!(difference & (0x80 >> bit))) continue;
        if (Math.floor(offset / 100) < 232 || offset % 100 * 8 + bit <= 478) throw new Error("Changed pixels outside message column");
        changes++;
      }
    }
    expect(changes).toBeGreaterThan(0);
    const photoInk = (frame: Buffer) => {
      let total = 0;
      for (let y = 20; y < 155; y++) {
        for (let x = 64; x < 97; x++) total += Number(frame[y * 100 + x] !== 0);
      }
      return total;
    };
    expect(photoInk(programme)).toBeGreaterThan(300);
    expect(photoInk(normal)).toBe(photoInk(programme));
    expect(photoInk(frames[2])).toBe(0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("exact destination and bytes gate day, default and no-photo transitions", async () => {
  const day = photo("70x120");
  const fallback = photo("140x80");
  const images = new Map([["day", day], ["default", fallback]]);
  const approvals = [{ id: "day", hash: hash(day), destination: "display" }, { id: "default", hash: hash(fallback), destination: "display" }];
  const load = async (id: string) => images.get(id);
  const date = { date: "2026-12-01" };
  expect((await choosePhoto("day", "display", approvals, load, date))?.kind).toBe("day");
  expect((await choosePhoto(undefined, "display", approvals, load, date))?.kind).toBe("default");
  expect(await choosePhoto(undefined, "display", [], load, date)).toBeUndefined();
  expect(await choosePhoto("day", "wrong", approvals, load, date)).toBeUndefined();
  images.set("day", Buffer.from("new bytes"));
  expect((await choosePhoto("day", "display", approvals, load, date))?.kind).toBe("default");
});

test("each approved default can win a draw and an ineligible candidate cannot", async () => {
  const ids = ["originalDefault", "newDefault", "thirdDefault"];
  const images = new Map(ids.map((id, i) => [id, photo(`${140 + i * 10}x80`)]));
  const approvals = ids.map(id => ({ id, hash: hash(images.get(id)!), destination: "display" }));
  const date = "2026-12-01";
  const unreadable = { id: "corrupt", hash: hash(Buffer.from("bad")), destination: "display" };
  for (const [index, id] of ids.entries()) {
    const probed: string[] = [];
    const draw = (size: number) => {
      expect(size).toBe(4);
      return index;
    };
    const chosen = await choosePhoto(undefined, "display", [...approvals, approvals[0], unreadable,
      { ...approvals[0], id: "unapprovedHere", destination: "other" }], async candidate => {
      probed.push(candidate);
      return images.get(candidate);
    }, { date, draw });
    expect(chosen?.selection).toEqual({ date, fileId: id, sha256: hash(images.get(id)!) });
    expect(probed).toEqual([id]);
  }
  const probed: string[] = [];
  const chosen = await choosePhoto(undefined, "display", [unreadable, approvals[0]], async id => {
    probed.push(id);
    return images.get(id) ?? Buffer.from("bad");
  }, { date, draw: () => 0 });
  expect(chosen?.selection?.fileId).toBe(ids[0]);
  expect(probed).toEqual(["corrupt", ids[0]]);
});

test("the shared photo deadline cancels in-flight authorization, metadata and media reads", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dailymum-photo-deadline-"));
  try {
    const readerTokenFile = join(dir, "reader.json");
    await writeFile(readerTokenFile, JSON.stringify({
      type: "authorized_user", client_id: "synthetic", client_secret: "synthetic",
      refresh_token: "synthetic", scopes: [photoReaderScope],
    }), { mode: 0o600 });
    const destination = "syntheticDestination";
    const config = {
      readerTokenFile, dayFolder: "syntheticDayFolder", defaultFolder: "syntheticDefaultFolder",
      approvals: [{ id: "syntheticDefaultPhoto", hash: "0".repeat(64), destination }],
    };
    const stages = ["authorization", "metadata", "media"];
    for (const [index, slowStage] of stages.entries()) {
      const visited: string[] = [];
      let canceled = false;
      const fetcher: typeof fetch = Object.assign(async (request: Parameters<typeof fetch>[0], init?: RequestInit) => {
        const url = new URL(String(request));
        const stage = url.hostname === "oauth2.googleapis.com" ? "authorization"
          : url.searchParams.has("alt") ? "media" : "metadata";
        visited.push(stage);
        if (stage !== slowStage) {
          if (stage === "authorization") return Response.json({ access_token: "synthetic", scope: photoReaderScope });
          return Response.json({ id: config.approvals[0].id, mimeType: "image/png", parents: [config.defaultFolder],
            trashed: false, size: 1, capabilities: { canDownload: true } });
        }
        const signal = init!.signal!;
        const aborted = () => new Promise<void>(resolve => {
          if (signal.aborted) resolve();
          else signal.addEventListener("abort", () => resolve(), { once: true });
        }).then(() => { canceled = signal.aborted; });
        if (stage === "media") return new Response(new ReadableStream({
          async start(controller) {
            await aborted();
            controller.error(signal.reason);
          },
        }));
        await aborted();
        throw signal.reason;
      }, { preconnect: fetch.preconnect });
      expect(await readApprovedPhoto(config, undefined, destination, { date: "2026-04-02" }, fetcher, 150)).toBeUndefined();
      expect(canceled).toBe(true);
      expect(visited).toEqual(stages.slice(0, index + 1));
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("folder approval covers new eligible photos only within the approved folder and destination", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dailymum-photo-folder-"));
  try {
    const readerTokenFile = join(dir, "reader.json");
    await writeFile(readerTokenFile, JSON.stringify({
      type: "authorized_user", client_id: "synthetic", client_secret: "synthetic",
      refresh_token: "synthetic", scopes: [photoReaderScope],
    }), { mode: 0o600 });
    const dayFolder = "syntheticDayFolder", defaultFolder = "syntheticDefaultFolder", destination = "syntheticDestination";
    const day = "dayPhotoFixture", standard = "standardPhotoFixture", outside = "outsidePhotoFixture";
    const config = photoConfigFrom({ readerTokenFile, dayFolder, defaultFolder, approvals: [],
      folderApprovals: [{ folder: dayFolder, destination }, { folder: defaultFolder, destination }] });
    expect(() => photoConfigFrom({ ...config, folderApprovals: [{ folder: "differentFolder", destination }] })).toThrow();
    const image = photo("80x110");
    const largeDayPhoto = magick(["-limit", "thread", "2", "-seed", "42", "-size", "5000x3600", "xc:gray", "+noise", "Random",
      "-sampling-factor", "4:2:0", "-quality", "98", "jpeg:-"]);
    expect(largeDayPhoto.length).toBeGreaterThan(8 * 1024 * 1024);
    let standardBytes = image;
    let fileMovedDuringDownload = false;
    let dayExceedsSizeLimit = false;
    let requests = 0;
    const pages: (string | null)[] = [];
    const downloaded: string[] = [];
    const fetcher: typeof fetch = Object.assign(async (input: Parameters<typeof fetch>[0]) => {
      requests++;
      const url = new URL(String(input));
      if (url.hostname === "oauth2.googleapis.com") return Response.json({ access_token: "reader", scope: photoReaderScope });
      if (url.pathname === "/drive/v3/files") {
        expect(url.searchParams.get("q")).toContain(`'${defaultFolder}' in parents`);
        const page = url.searchParams.get("pageToken");
        pages.push(page);
        return Response.json(page ? { files: [{ id: standard }] } : { files: [{ id: outside }], nextPageToken: "page2" });
      }
      const id = url.pathname.split("/").at(-1)!;
      const bytes = id === day ? largeDayPhoto : id === standard ? standardBytes : image;
      if (url.searchParams.get("alt") === "media") {
        downloaded.push(id);
        return new Response(bytes);
      }
      const recheck = url.searchParams.get("fields") === "id,parents,trashed,version";
      const folder = id === day && !(recheck && fileMovedDuringDownload) ? dayFolder : id === standard ? defaultFolder : "outsideFolder";
      return Response.json({ id, mimeType: id === day ? "image/jpeg" : "image/png", parents: [folder], trashed: false,
        size: id === day && dayExceedsSizeLimit ? maxPhotoBytes + 1 : bytes.length,
        capabilities: { canDownload: true }, version: recheck && id === day && fileMovedDuringDownload ? "2" : "1", sha256Checksum: hash(bytes) });
    }, { preconnect: fetch.preconnect });
    const date = { date: "2026-04-02", draw: () => 0 };
    const read = (file?: string, selection?: NonNullable<Awaited<ReturnType<typeof readApprovedPhoto>>>["selection"]) =>
      readApprovedPhoto(config, file, destination, { ...date, selected: selection }, fetcher, 5000);
    expect(await readApprovedPhoto(config, day, "anotherDestination", date, fetcher, 5000)).toBeUndefined();
    expect(requests).toBe(0);
    const resized = await read(day);
    expect(resized?.kind).toBe("day");
    expect(resized?.pixels).toHaveLength(274 * 184);
    expect(pages).toEqual([]);
    expect(downloaded).toEqual([day]);
    const selected = await read(standard);
    expect(selected?.selection?.fileId).toBe(standard);
    expect(pages).toEqual([null, "page2"]);
    expect(downloaded).toEqual([day, standard]);
    fileMovedDuringDownload = true;
    const restored = await read(day, selected?.selection);
    expect(restored?.kind).toBe("default");
    expect(restored?.pixels).toEqual(selected?.pixels);
    expect(downloaded).toEqual([day, standard, day, standard]);
    dayExceedsSizeLimit = true;
    expect((await read(day, selected?.selection))?.kind).toBe("default");
    expect(downloaded).toEqual([day, standard, day, standard, standard]);
    expect(pages).toEqual([null, "page2"]);
    standardBytes = photo("90x110");
    expect(await read(undefined, selected?.selection)).toBeUndefined();
    expect(pages).toEqual([null, "page2"]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("the worker pins an approved daily default across retries, overrides and Amsterdam midnight", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dailymum-photo-worker-"));
  try {
    const calendar = "display@group.calendar.google.com";
    const binding = hash(Buffer.from(calendar));
    const display = "syntheticDisplayFile1";
    const dayFolder = "syntheticDayFolder1", defaultFolder = "syntheticDefaultFolder1";
    const dayId = "syntheticDayPhoto1", replacementId = "syntheticDayPhoto2";
    const defaultId = "syntheticDefaultPhoto1", nextId = "syntheticDefaultPhoto2";
    const calendarToken = join(dir, "calendar.json"), publishToken = join(dir, "output.json"), readerToken = join(dir, "reader.json");
    for (const [file, scope, refresh_token] of [[calendarToken, calendarScope, "calendar"],
      [publishToken, driveScope, "output"], [readerToken, photoReaderScope, "reader"]]) {
      await writeFile(file, JSON.stringify({ type: "authorized_user", client_id: "synthetic", client_secret: "synthetic", refresh_token, scopes: [scope] }), { mode: 0o600 });
    }
    const path = join(dir, "publisher.json");
    await writeFile(path, JSON.stringify({ sequence: "0", driveFile: display, driveReady: true, calendarBinding: binding }));
    const today = "2026-03-29", tomorrow = "2026-03-30";
    setSystemTime(new Date("2026-03-29T21:59:00Z")); // 23:59 in Amsterdam after the DST change.
    const files = new Map([[dayId, photo("80x110")], [defaultId, photo("180x90")]]);
    const original = files.get(defaultId)!;
    const config = configFrom({ stateDir: dir, source: { kind: "calendar", calendar, tokenFile: calendarToken },
      driveTokenFile: publishToken, layout: "agenda-photo", disclosure: { audience: "anyone-with-link", calendarId: calendar, fields: ["times", "titles", "messages"] },
      photo: { readerTokenFile: readerToken, dayFolder, defaultFolder, approvals: [...files].map(([id, bytes]) => ({ id, hash: hash(bytes), destination: display })) } });
    const albumBytes = photo("240x74");
    const link = "https://photos.app.goo.gl/example";
    let available = false;
    let stall = false;
    let headline = "Koffie";
    let stage = "day";
    let attachmentId = dayId;
    let attached = true;
    let attachmentDate = today, attachmentEnd = tomorrow;
    let upload: Buffer | undefined;
    let uploads = 0;
    let uploadFailed = false;
    let unreadable = false;
    let folderName = "DailyMum Standaardfoto";
    let simulatedTime = 0;
    let slowReads = 0;
    const loaded: string[] = [];
    const fetcher: typeof fetch = Object.assign(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.hostname === "oauth2.googleapis.com") {
        const account = (init?.body as URLSearchParams).get("refresh_token")!;
        return Response.json({ access_token: account, scope: { calendar: calendarScope, reader: photoReaderScope, output: driveScope }[account] });
      }
      if (url.href === link && stall) return new Promise<Response>(resolve =>
        init?.signal?.addEventListener("abort", () => resolve(new Response(null, { status: 504 })), { once: true }));
      if (url.href === link) return available ? Response.redirect("https://photos.google.com/share/example") : new Response(null, { status: 404 });
      if (url.hostname === "photos.google.com") {
        const meta = Array(22).fill(null);
        meta[0] = "example"; meta[21] = 1;
        const data = [null, [["privateItem", ["https://lh3.googleusercontent.com/pw/example"]]], "", meta];
        return new Response("AF_initDataCallback({key: 'ds:1', data:" + JSON.stringify(data) + ", sideChannel:{}})", { headers: { "content-type": "text/html" } });
      }
      if (url.hostname === "lh3.googleusercontent.com") return new Response(albumBytes, { headers: { "content-type": "image/png" } });
      expect(url.hostname).toBe("www.googleapis.com");
      expect(init?.redirect).toBe("error");
      const auth = new Headers(init?.headers).get("Authorization");
      if (url.pathname.startsWith("/calendar/")) {
        expect(auth).toBe("Bearer calendar");
        expect(url.searchParams.get("fields")).toContain("attachments(fileId,mimeType)");
        if (stage === "failure") return new Response(null, { status: 503 });
        if (stage === "state-failure") {
          await rename(path, path + ".fixture-backup");
          await mkdir(path);
        }
        const attachment = { fileId: attachmentId, mimeType: "image/png", fileUrl: "https://outside.invalid/unused" };
        const override = { id: "photo", summary: "Foto:", start: { date: attachmentDate }, end: { date: attachmentEnd },
          attachments: attached ? [attachment] : [] };
        return Response.json({ accessRole: "reader", items: [
          { id: "agenda", summary: headline, start: { date: attachmentDate }, attachments: [attachment] },
          ...(stage === "day" || stage === "outside" ? [override] : stage === "duplicate" ? [override, { ...override, id: "duplicate" }] : []),
          { ...override, visibility: "private" }, { ...override, status: "cancelled" },
        ] });
      }
      if (auth === "Bearer reader") {
        expect(init?.method).toBeUndefined();
        if (stage === "slow") {
          simulatedTime += 10_000;
          setSystemTime(slowStart + simulatedTime);
          slowReads++;
          return new Response(null, { status: 504 });
        }
        const id = url.pathname.split("/").at(-1)!;
        const image = files.get(id);
        if (!image) return new Response(null, { status: 404 });
        if (url.searchParams.get("alt") === "media") {
          loaded.push(id);
          if (id === defaultId && unreadable) return new Response(null, { status: 503 });
          return new Response(image);
        }
        const isDayAsset = id === dayId || id === replacementId;
        return Response.json({ id, mimeType: "image/png", parents: [isDayAsset ? (stage === "outside" ? "outside" : dayFolder) : defaultFolder],
          trashed: false, size: image.length, capabilities: { canDownload: true }, syntheticParentName: folderName });
      }
      expect(auth).toBe("Bearer output");
      if (url.pathname.endsWith("/permissions")) return Response.json({ permissions: [{ type: "user", role: "owner" }] });
      if (init?.method === "PATCH") {
        expect(url.pathname).toBe(`/upload/drive/v3/files/${display}`);
        upload = Buffer.from(init.body as Buffer);
        uploads++;
        if (uploadFailed) return new Response(null, { status: 503 });
        return Response.json({ id: display, size: upload.length });
      }
      if (url.searchParams.get("alt") === "media") return new Response(upload);
      return Response.json({ id: display, mimeType: "application/octet-stream", trashed: false, ownedByMe: true, isAppAuthorized: true,
        capabilities: { canEdit: stage !== "output-denied" }, appProperties: { dailymum: "approved-calendar-v1", calendarBinding: binding } });
    }, { preconnect: fetch.preconnect });

    attachmentDate = "2026-03-29"; attachmentEnd = "2026-03-30";
    expect((await publicationSnapshot(calendar, calendarToken, new Date("2026-03-29T10:00:00+02:00"), fetcher, true)).dayPhoto).toBe(dayId);
    stage = "duplicate";
    const duplicate = await publicationSnapshot(calendar, calendarToken, new Date("2026-03-29T10:00:00+02:00"), fetcher, true);
    expect(duplicate.dayPhoto).toBeUndefined();
    expect(duplicate.items.map(item => item.id)).toEqual(["agenda"]);
    expect(JSON.stringify(duplicate)).not.toContain(dayId);
    attachmentDate = today; attachmentEnd = tomorrow;
    const photoRegion = () => {
      expect(upload?.length).toBe(288256);
      expect(upload?.includes(Buffer.from(dayId))).toBe(false);
      expect(upload?.includes(Buffer.from(replacementId))).toBe(false);
      expect(upload?.includes(Buffer.from(defaultId))).toBe(false);
      expect(upload?.includes(Buffer.from(hash(original), "hex"))).toBe(false);
      return Buffer.concat([0, 48000].flatMap(plane => Array.from({ length: 184 }, (_, y) => {
        const row = 256 + plane + (y + 20) * 100;
        return upload!.subarray(row + 63, row + 98);
      })));
    };
    const agendaRegion = () => {
      const agenda = Buffer.from(upload!.subarray(256, 96_256));
      for (const plane of [0, 48_000]) {
        for (let y = 20; y < 204; y++) agenda.fill(0, plane + y * 100 + 63, plane + y * 100 + 98);
      }
      return agenda;
    };
    const publish = async () => {
      expect((await workerAction(config, "publish", fetcher)).result).toBe("published_verified");
      return photoRegion();
    };
    stage = "day";
    const override = await publish();
    expect((await Bun.file(path).json()).dailyDefault).toBeUndefined();
    stage = "output-denied";
    await expect(workerAction(config, "publish", fetcher)).rejects.toThrow("Unapproved Drive output file");
    expect(uploads).toBe(1);
    expect((await Bun.file(path).json()).dailyDefault).toBeUndefined();
    stage = "default";
    uploadFailed = true;
    await expect(workerAction(config, "publish", fetcher)).rejects.toThrow("Drive request failed (HTTP 503)");
    const originalRegion = photoRegion();
    const pin = { date: today, fileId: defaultId, sha256: hash(original) };
    expect((await Bun.file(path).json()).dailyDefault).toEqual(pin);
    const failedSequence = upload!.readBigUInt64LE(24);
    uploadFailed = false;
    folderName = "DailyMum Standaardfoto's";
    const nextPhoto = photo("80x140");
    files.set(nextId, nextPhoto);
    config.photo!.approvals.push({ id: nextId, hash: hash(nextPhoto), destination: display });
    for (let cycle = 0; cycle < 3; cycle++) expect(await publish()).toEqual(originalRegion);
    expect(upload!.readBigUInt64LE(24)).toBeGreaterThan(failedSequence);
    await workerAction(config, "preview", fetcher);
    expect((await Bun.file(path).json()).dailyDefault).toEqual(pin);
    stage = "day";
    expect(await publish()).toEqual(override);
    expect(override).not.toEqual(originalRegion);
    const replacement = photo("170x82");
    files.set(replacementId, replacement);
    attachmentId = replacementId;
    config.photo!.approvals.push({ id: replacementId, hash: hash(original), destination: display });
    expect(await publish()).toEqual(originalRegion);
    config.photo!.approvals.push({ id: replacementId, hash: hash(replacement), destination: display });
    const beforeReplacement = upload!.readBigUInt64LE(24);
    const newOverride = await publish();
    expect(upload!.readBigUInt64LE(24)).toBeGreaterThan(beforeReplacement);
    expect(newOverride).not.toEqual(override);
    expect(newOverride).not.toEqual(originalRegion);
    expect(loaded.at(-1)).toBe(replacementId);
    expect(upload!.includes(Buffer.from(hash(replacement), "hex"))).toBe(false);
    attached = false;
    expect(await publish()).toEqual(originalRegion);
    attached = true;
    attachmentId = dayId;
    stage = "outside";
    expect(await publish()).toEqual(originalRegion);
    stage = "default";
    unreadable = true;
    const noPhoto = await publish();
    expect(noPhoto.every(byte => byte === 0)).toBe(true);
    unreadable = false;
    files.set(defaultId, nextPhoto);
    config.photo!.approvals.push({ id: defaultId, hash: hash(nextPhoto), destination: display });
    expect(await publish()).toEqual(noPhoto);
    files.set(defaultId, original);
    expect(await publish()).toEqual(originalRegion);
    files.delete(defaultId);
    expect(await publish()).toEqual(noPhoto);
    expect(loaded).not.toContain(nextId);
    expect((await Bun.file(path).json()).dailyDefault).toEqual(pin);
    setSystemTime(new Date("2026-03-29T22:00:00Z"));
    attachmentDate = tomorrow; attachmentEnd = "2026-03-31";
    const nextRegion = await publish();
    expect(nextRegion).not.toEqual(noPhoto);
    expect(nextRegion).not.toEqual(originalRegion);
    expect((await Bun.file(path).json()).dailyDefault).toEqual({ date: tomorrow, fileId: nextId, sha256: hash(nextPhoto) });
    setSystemTime(new Date("2026-03-29T21:59:30Z"));
    attachmentDate = today; attachmentEnd = tomorrow;
    expect(await publish()).toEqual(noPhoto);
    setSystemTime(new Date("2026-03-29T22:01:00Z"));
    expect(await publish()).toEqual(nextRegion);
    const successfulUploads = uploads;
    stage = "state-failure";
    await expect(workerAction(config, "publish", fetcher)).rejects.toThrow(/EISDIR|ENOTDIR/);
    await rm(path, { recursive: true });
    await rename(path + ".fixture-backup", path);
    stage = "failure";
    await expect(workerAction(config, "publish", fetcher)).rejects.toThrow("Calendar publication read failed");
    expect(uploads).toBe(successfulUploads);

    setSystemTime(new Date("2026-04-01T10:00:00Z"));
    stage = "default";
    attachmentDate = "2026-04-01";
    const { dailyDefault, ...withoutSelection } = await Bun.file(path).json();
    expect(dailyDefault).toBeDefined();
    await Bun.write(path, JSON.stringify(withoutSelection));
    const originalApprovals = config.photo!.approvals;
    config.photo!.approvals = [];
    files.delete(nextId);
    expect(await publish()).toEqual(noPhoto);
    expect((await Bun.file(path).json()).dailyDefault).toBeUndefined();
    const emptyAgenda = agendaRegion();
    expect(emptyAgenda.subarray(225 * 100, 324 * 100).some(byte => byte !== 0)).toBe(true);
    files.set(nextId, nextPhoto);
    expect(await publish()).toEqual(noPhoto);
    expect((await Bun.file(path).json()).dailyDefault).toBeUndefined();
    config.photo!.approvals.push({ id: nextId, hash: hash(nextPhoto), destination: display });
    expect(await publish()).toEqual(nextRegion);
    expect(agendaRegion()).toEqual(emptyAgenda);
    expect((await Bun.file(path).json()).dailyDefault).toEqual({ date: attachmentDate, fileId: nextId, sha256: hash(nextPhoto) });

    const slowStart = Date.parse("2026-04-02T10:00:00Z");
    setSystemTime(slowStart);
    attachmentDate = "2026-04-02";
    stage = "slow";
    config.photo!.approvals = Array.from({ length: 31 }, (_, index) =>
      ({ id: `syntheticSlowPhoto${index}`, hash: hash(original), destination: display }));
    const monotonic = spyOn(performance, "now").mockImplementation(() => simulatedTime);
    try {
      expect(await publish()).toEqual(noPhoto);
      expect(agendaRegion().subarray(225 * 100, 324 * 100).some(byte => byte !== 0)).toBe(true);
      expect(slowReads).toBe(2);
      expect(upload!.readBigUInt64LE(56)).toBeGreaterThan(BigInt(Math.floor((slowStart + simulatedTime) / 1000)));
      expect((await Bun.file(path).json()).dailyDefault.date).toBe("2026-04-01");
    } finally {
      monotonic.mockRestore();
      config.photo!.approvals = originalApprovals;
    }
    stage = "default";
    expect(await publish()).toEqual(nextRegion);
    expect((await Bun.file(path).json()).dailyDefault.date).toBe("2026-04-02");

    const processDate = "2026-04-03";
    attachmentDate = processDate;
    const processInstant = "2026-04-03T10:00:00Z";
    const processConfig = join(dir, "worker-config.json");
    await Bun.write(processConfig, JSON.stringify(config));
    uploadFailed = true;
    await expect(publishInFreshProcess(processConfig, processInstant, fetcher)).rejects.toThrow("Drive request failed (HTTP 503)");
    expect(photoRegion()).toEqual(nextRegion);
    const uncertainSequence = upload!.readBigUInt64LE(24);
    expect((await Bun.file(path).json()).dailyDefault).toEqual({ date: processDate, fileId: nextId, sha256: hash(nextPhoto) });
    uploadFailed = false;
    files.set(defaultId, original);
    const firstPid = await publishInFreshProcess(processConfig, processInstant, fetcher);
    expect(photoRegion()).toEqual(nextRegion);
    const completedSequence = upload!.readBigUInt64LE(24);
    expect(completedSequence).toBeGreaterThan(uncertainSequence);
    const restartedPid = await publishInFreshProcess(processConfig, processInstant, fetcher);
    expect(restartedPid).not.toBe(firstPid);
    expect(photoRegion()).toEqual(nextRegion);
    expect(upload!.readBigUInt64LE(24)).toBeGreaterThan(completedSequence);

    config.albumFile = join(dir, "album.json");
    await writeFile(config.albumFile, JSON.stringify({ shareUrl: link, approval: {
      linkSha256: hash(Buffer.from(link)), albumKey: hash(Buffer.from("example")), destination: display, includeFuturePhotos: true,
    } }), { mode: 0o600 });
    const driveConfig = config.photo!;
    driveConfig.approvals = driveConfig.approvals.filter(a => a.id === dayId || a.id === nextId || a.id === replacementId);
    let albumRegion: Buffer | undefined;
    for (let mask = 0; mask < 8; mask++) {
      attachmentDate = "2026-04-" + String(10 + mask);
      attachmentEnd = "2026-04-" + String(11 + mask);
      setSystemTime(new Date(attachmentDate + "T10:00:00Z"));
      stage = mask & 4 ? "day" : "default";
      available = !!(mask & 2);
      config.photo = mask & 1 ? driveConfig : { ...driveConfig, approvals: driveConfig.approvals.filter(a => a.id !== nextId) };
      const region = await publish();
      if (mask === 2) {
        albumRegion = region;
        for (const other of [override, noPhoto, nextRegion]) expect(region).not.toEqual(other);
      }
      expect(region).toEqual(mask & 4 ? override : available ? albumRegion : mask & 1 ? nextRegion : noPhoto);
      expect(upload!.includes(Buffer.from("privateItem"))).toBe(false);
      expect(upload!.includes(Buffer.from(link))).toBe(false);
    }
    const before = (await Bun.file(path).json()).dailyDefault;
    expect(before.date).toBe("2026-04-13");
    attached = false;
    uploadFailed = true;
    await expect(workerAction(config, "publish", fetcher)).rejects.toThrow("HTTP 503");
    const albumPin = (await Bun.file(path).json()).dailyDefault;
    expect(albumPin.source).toBe("album");
    uploadFailed = false;
    const expiry = upload!.readBigUInt64LE(56);
    for (let cycle = 0; cycle < 10; cycle++) {
      attached = cycle === 2 || cycle === 3;
      attachmentId = cycle === 3 ? replacementId : dayId;
      available = cycle !== 5;
      if (cycle === 7) config.photo = undefined;
      const frame = await publish();
      expect(frame).toEqual(attached ? cycle === 3 ? newOverride : override : available ? albumRegion : noPhoto);
      expect((await Bun.file(path).json()).dailyDefault).toEqual(albumPin);
      expect(upload!.readBigUInt64LE(56)).toBe(expiry);
    }
    for (const n of [18, 19, 20]) {
      attachmentDate = "2026-04-" + n;
      stage = "default";
      setSystemTime(new Date(attachmentDate + "T21:59:54.200Z"));
      config.photo = n === 20 ? undefined : driveConfig;
      stall = true;
      headline = "Koffie";
      expect(await publish()).toEqual(n === 20 ? noPhoto : nextRegion);
      const oldAgenda = agendaRegion();
      stall = false;
      headline = "Wandeling";
      expect(await publish()).toEqual(n === 20 ? albumRegion : nextRegion);
      expect(agendaRegion()).not.toEqual(oldAgenda);
      expect((await Bun.file(path).json()).dailyDefault.date).toBe(attachmentDate);
    }
  } finally {
    setSystemTime();
    await rm(dir, { recursive: true, force: true });
  }
}, 45000);
