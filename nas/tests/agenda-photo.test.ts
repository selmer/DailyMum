import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildFixtureBundle } from "../display-bundle";
import { renderAgenda, photoPixels } from "../agenda-layout";
import { choosePhoto } from "../photo-intake";
import { publicationSnapshot } from "../calendar-publication";
import { calendarScope, driveScope, photoReaderScope } from "../calendar-setup";
import { configFrom, workerAction } from "../publisher";

const fixtures = join(import.meta.dir, "../../tests/fixtures/agenda-photo");
const fixture = await Bun.file(join(fixtures, "appointments.json")).json();
const message = fixture.items.at(-1);
const now = "2026-12-01T10:00:00+01:00";
const bounds = [Date.parse("2026-12-01T00:00:00+01:00"), Date.parse("2026-12-02T00:00:00+01:00")] as const;
const photo = (size: string) => Bun.spawnSync(["magick", "-size", size, "gradient:black-white", "png:-"]).stdout;
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

test("agenda capacity, stable regions, and both photo orientations", async () => {
  for (const count of [0, 2, 3, 4]) {
    const result = renderAgenda({ items: [...fixture.items.slice(0, count), message] }, Date.parse(now), bounds);
    expect(result.shown).toBe(Math.min(3, count));
    expect(result.overflow).toBe(Math.max(0, count - 3));
    expect(result.titleFallbacks).toBe(0);
    if (count) {
      for (let y = 292; y < 320; y++) {
        for (let x = 136; x < 142; x++) expect(result.normal[(y * 800 + x) * 4]).toBe(255);
      }
    }
  }
  for (const name of ["portrait.png", "landscape.png"]) {
    const bytes = await Bun.file(join(fixtures, name)).bytes();
    expect(photoPixels(bytes)).toHaveLength(274 * 184);
  }
  const invalid = await Bun.file(join(fixtures, "invalid-photo.txt")).bytes();
  expect(() => photoPixels(invalid)).toThrow();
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
      if (normal[i] === programme[i]) continue;
      const offset = i % 48000;
      if (Math.floor(offset / 100) < 225 || offset % 100 < 56) throw new Error("Changed pixels outside message column");
      changes++;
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
  expect((await choosePhoto("day", ["default"], "display", approvals, load))?.kind).toBe("day");
  expect((await choosePhoto(undefined, ["default"], "display", approvals, load))?.kind).toBe("default");
  expect(await choosePhoto(undefined, [], "display", approvals, load)).toBeUndefined();
  expect(await choosePhoto("day", ["default"], "wrong", approvals, load)).toBeUndefined();
  images.set("day", Buffer.from("new bytes"));
  expect((await choosePhoto("day", ["default"], "display", approvals, load))?.kind).toBe("default");
});

test("the worker selects photos over read-only routes and keeps approvals out of the bundle", async () => {
  const dir = await mkdtemp(join(tmpdir(), "dailymum-photo-worker-"));
  try {
    const calendar = "display@group.calendar.google.com";
    const binding = hash(Buffer.from(calendar));
    const display = "syntheticDisplayFile1";
    const dayFolder = "syntheticDayFolder1", defaultFolder = "syntheticDefaultFolder1";
    const dayId = "syntheticDayPhoto1", defaultId = "syntheticDefaultPhoto1";
    const calendarToken = join(dir, "calendar.json"), publishToken = join(dir, "output.json"), readerToken = join(dir, "reader.json");
    for (const [file, scope, refresh_token] of [[calendarToken, calendarScope, "calendar"],
      [publishToken, driveScope, "output"], [readerToken, photoReaderScope, "reader"]]) {
      await writeFile(file, JSON.stringify({ type: "authorized_user", client_id: "synthetic", client_secret: "synthetic", refresh_token, scopes: [scope] }), { mode: 0o600 });
    }
    await writeFile(join(dir, "publisher.json"), JSON.stringify({ sequence: "0", driveFile: display, driveReady: true, calendarBinding: binding }));
    const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam", dateStyle: "short" });
    const today = date.format(Date.now());
    const tomorrow = new Date(Date.parse(today + "T00:00:00Z") + 86_400_000).toISOString().slice(0, 10);
    const files = new Map([[dayId, photo("80x110")], [defaultId, photo("180x90")]]);
    const config = configFrom({ stateDir: dir, source: { kind: "calendar", calendar, tokenFile: calendarToken },
      driveTokenFile: publishToken, layout: "agenda-photo", disclosure: { audience: "anyone-with-link", calendarId: calendar, fields: ["times", "titles", "messages"] },
      photo: { readerTokenFile: readerToken, dayFolder, defaultFolder, approvals: [...files].map(([id, bytes]) => ({ id, hash: hash(bytes), destination: display })) } });
    let stage = "day";
    let attachmentDate = today, attachmentEnd = tomorrow;
    let upload: Buffer | undefined;
    let uploads = 0;
    const loaded: string[] = [];
    const fetcher: typeof fetch = Object.assign(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = new URL(String(input));
      if (url.hostname === "oauth2.googleapis.com") {
        const account = (init?.body as URLSearchParams).get("refresh_token")!;
        return Response.json({ access_token: account, scope: { calendar: calendarScope, reader: photoReaderScope, output: driveScope }[account] });
      }
      expect(url.hostname).toBe("www.googleapis.com");
      expect(init?.redirect).toBe("error");
      const auth = new Headers(init?.headers).get("Authorization");
      if (url.pathname.startsWith("/calendar/")) {
        expect(auth).toBe("Bearer calendar");
        expect(url.searchParams.get("fields")).toContain("attachments(fileId,mimeType)");
        if (stage === "failure") return new Response(null, { status: 503 });
        const attachment = { fileId: dayId, mimeType: "image/png", fileUrl: "https://outside.invalid/unused" };
        const override = { id: "photo", summary: "Foto:", start: { date: attachmentDate }, end: { date: attachmentEnd }, attachments: [attachment] };
        return Response.json({ accessRole: "reader", items: [
          { id: "agenda", summary: "Koffie", start: { date: attachmentDate }, attachments: [attachment] },
          ...(stage === "day" || stage === "outside" ? [override] : stage === "duplicate" ? [override, { ...override, id: "duplicate" }] : []),
          { ...override, visibility: "private" }, { ...override, status: "cancelled" },
        ] });
      }
      if (auth === "Bearer reader") {
        expect(init?.method).toBeUndefined();
        if (url.pathname === "/drive/v3/files") {
          expect(url.searchParams.get("q")).toContain(defaultFolder);
          return Response.json({ files: stage === "none" ? [] : [{ id: defaultId }] });
        }
        const id = url.pathname.split("/").at(-1)!;
        const image = files.get(id)!;
        if (url.searchParams.get("alt") === "media") {
          loaded.push(id);
          return new Response(image);
        }
        return Response.json({ id, mimeType: "image/png", parents: [id === dayId ? (stage === "outside" ? "outside" : dayFolder) : defaultFolder],
          trashed: false, size: image.length, capabilities: { canDownload: true } });
      }
      expect(auth).toBe("Bearer output");
      if (url.pathname.endsWith("/permissions")) return Response.json({ permissions: [{ type: "user", role: "owner" }] });
      if (init?.method === "PATCH") {
        expect(url.pathname).toBe(`/upload/drive/v3/files/${display}`);
        upload = Buffer.from(init.body as Buffer);
        uploads++;
        return Response.json({ id: display, size: upload.length });
      }
      if (url.searchParams.get("alt") === "media") return new Response(upload);
      return Response.json({ id: display, mimeType: "application/octet-stream", trashed: false, ownedByMe: true, isAppAuthorized: true,
        capabilities: { canEdit: true }, appProperties: { dailymum: "approved-calendar-v1", calendarBinding: binding } });
    }, { preconnect: fetch.preconnect });

    attachmentDate = "2026-03-29"; attachmentEnd = "2026-03-30";
    expect((await publicationSnapshot(calendar, calendarToken, new Date("2026-03-29T10:00:00+02:00"), fetcher, true)).dayPhoto).toBe(dayId);
    stage = "duplicate";
    const duplicate = await publicationSnapshot(calendar, calendarToken, new Date("2026-03-29T10:00:00+02:00"), fetcher, true);
    expect(duplicate.dayPhoto).toBeUndefined();
    expect(duplicate.items.map(item => item.id)).toEqual(["agenda"]);
    expect(JSON.stringify(duplicate)).not.toContain(dayId);
    attachmentDate = today; attachmentEnd = tomorrow;
    const frames: string[] = [];
    for (stage of ["day", "default", "outside", "none"]) {
      expect((await workerAction(config, "publish", fetcher)).result).toBe("published_verified");
      expect(upload?.length).toBe(288256);
      expect(upload?.includes(Buffer.from(dayId))).toBe(false);
      frames.push(upload!.toString("hex", 64, 96));
    }
    expect(loaded).toEqual([dayId, defaultId, defaultId]);
    expect(frames[1]).toBe(frames[2]);
    expect(new Set(frames).size).toBe(3);
    stage = "failure";
    await expect(workerAction(config, "publish", fetcher)).rejects.toThrow("Calendar publication read failed");
    expect(uploads).toBe(4);
  } finally { await rm(dir, { recursive: true, force: true }); }
}, 15000);
