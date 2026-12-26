import { test, expect } from "bun:test";
import { mkdtempSync, writeFileSync, rmSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { approvalFor, digest, albumPath } from "../album-config";
import { albumPhoto } from "../album-source";
import { isDailyDefault } from "../photo-intake";
import { chooseEdition } from "../photo-worker";
import { magick } from "../agenda-layout";
import { watchDelay } from "../publisher";

const date = "2026-10-25", destination = "syntheticDestination";
const shareUrl = "https://photos.app.goo.gl/example";
const approval = { linkSha256: digest(shareUrl), albumKey: digest("example"), destination, includeFuturePhotos: true };
const selection = { source: "album" as const, date, destination, albumKey: approval.albumKey, itemKey: digest("last"), sha256: digest("bytes") };

test("only legacy and exact album state shapes, correct dates and valid keys survive", () => {
  expect(isDailyDefault(selection)).toBe(true);
  expect(isDailyDefault({ date, fileId: destination, sha256: digest("a") })).toBe(true);
  for (const edit of [{ source: "other" }, { date: "2026-02-29" }, { itemKey: "wrong" }, { fileId: destination },
    { albumKey: null }, { sha256: "oops" }, { destination: "" }]) expect(isDailyDefault({ ...selection, ...edit })).toBe(false);
});

test("current approval, last eligible entry, replacement, withdrawal and identical recovery", async () => {
  const dir = mkdtempSync(tmpdir() + "/album-live-test-");
  const file = dir + "/album.json";
  const save = (data: unknown) => writeFileSync(file, JSON.stringify(data), { mode: 0o600 });
  try {
    expect(approvalFor(file, destination)).toBeUndefined();
    for (const data of [{}, { shareUrl: shareUrl + "y", approval }, { shareUrl, approval: { ...approval, includeFuturePhotos: false } }]) {
      save(data);
      expect(approvalFor(file, destination)).toBeUndefined();
    }
    save({ shareUrl, approval });
    expect(approvalFor(file, "other")).toBeUndefined();
    chmodSync(file, 0o644);
    expect(approvalFor(file, destination)).toBeUndefined();
    chmodSync(file, 0o600);
    const image = magick(["-size", "40x30", "xc:red", "jpeg:-"]);
    const changed = magick(["-size", "40x30", "xc:black", "jpeg:-"]);
    let ids = ["video", "last"], downloads = 0, mode = "";
    const read = (selected?: typeof selection) => albumPhoto(file, destination, { date, selected, draw: () => 0 },
      async (url, init) => {
        expect(init.headers).toBeUndefined();
        expect(init.method).toBeUndefined();
        if (url === shareUrl) return Response.redirect("https://photos.google.com/share/example");
        if (url.startsWith("https://photos.google.com/")) {
          const meta = Array(22).fill(null);
          meta[0] = "example"; meta[21] = ids.length;
          const rows = ids.map(id => [id, ["https://lh3.googleusercontent.com/pw/" + id]]);
          const body = JSON.stringify([null, rows, "", meta]);
          return new Response("AF_initDataCallback({key: 'ds:1', data:" + body + ", sideChannel:{}})",
            { headers: { "content-type": "text/html" } });
        }
        if (url.includes("video")) return new Response("video");
        if (mode === "revoke") save({});
        downloads++;
        return new Response(mode === "replace" && downloads % 2 === 0 ? changed : image, { headers: { "content-type": "image/jpeg" } });
      }, new AbortController().signal, performance.now() + 2000);
    const first = await read();
    const pin = { ...selection, sha256: digest(image) };
    expect(first?.selection).toEqual(pin);
    ids = ["new"];
    expect(await read(pin)).toBeUndefined();
    expect(downloads).toBe(2);
    expect((await read())?.selection).toMatchObject({ itemKey: digest("new") });
    ids.push("last");
    mode = "replace";
    expect(await read(pin)).toBeUndefined();
    mode = "";
    expect((await read(pin))?.pixels).toEqual(first!.pixels);
    const pending = { album: file, destination, display: { date }, day: "today",
      drive: { readerTokenFile: "/missing", approvals: [], dayFolder: "a", defaultFolder: "b" } };
    expect(await chooseEdition(pending, 500, async input => {
      if (input.album) return first;
      if (input.day) { await Bun.sleep(10); save({}); }
    })).toBeUndefined();
    save({ shareUrl, approval });
    mode = "revoke";
    expect(await read(pin)).toBeUndefined();
    expect(await read(pin)).toBeUndefined();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("calendar wins regardless of completion order, late readers are cancelled, pinned losses cannot redraw", async () => {
  const job = { album: albumPath, drive: { readerTokenFile: "/missing", approvals: [], dayFolder: "a", defaultFolder: "b" }, destination, display: { date } };
  const never = new Promise<undefined>(() => {});
  let cancelled = 0;
  const run: NonNullable<Parameters<typeof chooseEdition>[2]> = async (input, _, signal) => {
    signal.addEventListener("abort", () => cancelled++);
    if (input.album) return never;
    return { pixels: new Uint8Array([1]), kind: "default", selection: { fileId: destination, date, sha256: digest("ok") } };
  };
  const fallback = await chooseEdition(job, 30, run);
  expect(fallback?.kind).toBe("default");
  expect(cancelled).toBe(2);
  const resumed = await chooseEdition({ ...job, display: { date, selected: fallback?.selection } }, 500, async (input, budget, signal) => {
    expect(input.album).toBeUndefined();
    return run(input, budget, signal);
  });
  expect(resumed).toEqual(fallback);
  expect(await chooseEdition(job, 10, () => never)).toBeUndefined();
  expect(await chooseEdition({ ...job, display: { date, selected: selection } }, 10, run)).toBeUndefined();
  expect(await chooseEdition({ ...job, display: { date: "2026-10-24", selected: selection } }, 10, run)).toBeUndefined();
  expect((await chooseEdition({ ...job, day: "today" }, 500, async input => {
    if (input.day) await Bun.sleep(20);
    return { pixels: new Uint8Array([1]), kind: input.day ? "day" : "default" };
  }))?.kind).toBe("day");
  expect(await chooseEdition(job, 1000)).toBeUndefined();
});

test("ten successful album periods, overruns and unchanged Drive timing", () => {
  let time = 0;
  for (let i = 1; i <= 10; i++) {
    const work = i * 1500;
    time += work + watchDelay(300000, work, true);
    expect(time).toBe(300000 * i);
    expect(watchDelay(300000, work, false)).toBe(300000);
  }
  expect(watchDelay(300000, 610000, true)).toBe(290000);
});
