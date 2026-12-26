import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync, rmSync, chmodSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { magick, photoPixels } from "../agenda-layout";
import { runProbe } from "../album-probe";

const short = "https://photos.app.goo.gl/example";
const album = "https://photos.google.com/share/test";
const media = "https://lh3.googleusercontent.com/pw/example";
const image = magick(["-size", "30x20", "xc:red", "jpeg:-"]);

test("trial can downsample phone JPEGs below the usual 16 MP threshold", () => {
  for (const size of ["3072x4080", "3648x2736"]) {
    const bytes = magick(["-size", size, "xc:gray", "jpeg:-"]);
    expect(photoPixels(bytes, performance.now() + 3000, true)).toHaveLength(274 * 184);
  }
});
function listing(cursor = "", count = 1, size = 1) {
  const metadata = Array(22).fill(null);
  metadata[0] = "test";
  metadata[21] = count;
  const rows = Array.from({ length: size }, (_, i) =>
    [`privateID${i}`, [size === 1 ? media : media + i]]);
  const data = [null, rows, cursor, metadata, null, 0];
  return "AF_initDataCallback({key: 'ds:1', data:" + JSON.stringify(data) + ", sideChannel:{}})";
}

test("probe isolates private reports, rejects unsafe files, partial pages and changed media", async () => {
  const dir = mkdtempSync(tmpdir() + "/album-test-");
  const path = dir + "/album.json";
  try {
    writeFileSync(path, JSON.stringify({ shareUrl: short }), { mode: 0o600 });
    let page = listing(), redirect = album, calls = 0, downloads = 0;
    const fetcher = async (url: string, init: RequestInit) => {
      calls++;
      expect(init.credentials).toBe("omit");
      expect(init.redirect).toBe("manual");
      if (url === short) return Response.redirect(redirect);
      if (url === album) return new Response(page, { headers: { "content-type": "text/html" } });
      if (url !== media + "=d") throw Error("unexpected route");
      downloads++;
      return new Response(image, { headers: { "content-type": "image/jpeg" } });
    };
    const inspect = await runProbe("inspect", path, fetcher);
    expect(Object.keys(inspect).sort()).toEqual(["albumKey", "linkSha256"]);
    expect(downloads).toBe(0);
    expect(await runProbe("trial", path, fetcher)).toEqual({ result: "stable_sample" });
    expect(downloads).toBe(2);
    const file = dir + "/" + readdirSync(dir).find(x => x.startsWith("album-trial"));
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(readFileSync(file, "utf8")).not.toMatch(/privateID|https|example/);
    for (page of [listing("more"), listing("", 2), "invalid", listing().replace("lh3.", "evil.")]) {
      await expect(runProbe("trial", path, fetcher)).rejects.toThrow();
    }
    page = listing();
    redirect = "https://example.invalid/";
    await expect(runProbe("trial", path, fetcher)).rejects.toThrow();
    redirect = album;
    await expect(runProbe("trial", path, async (url, init) => {
      if (url === media + "=d" && downloads >= 3) return new Response("changed");
      return fetcher(url, init);
    })).rejects.toThrow();
    const before = calls;
    chmodSync(path, 0o644);
    await expect(runProbe("trial", path, fetcher)).rejects.toThrow();
    expect(calls).toBe(before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("final read rejects removal, replacement, revoked link or incomplete page without a report", async () => {
  const dir = mkdtempSync(tmpdir() + "/album-final-");
  const path = dir + "/album.json";
  const replacement = magick(["-size", "30x20", "xc:blue", "jpeg:-"]);
  try {
    writeFileSync(path, JSON.stringify({ shareUrl: short }), { mode: 0o600 });
    for (const change of ["removed", "reset", "cursor", "same-id"]) {
      let cycle = 0;
      const read = async (url: string) => {
        if (url === short) {
          cycle++;
          return cycle === 3 && change === "reset" ? new Response(null, { status: 404 }) : Response.redirect(album);
        }
        if (url === album) {
          const page = cycle === 3 && change === "removed" ? listing("", 0, 0)
            : cycle === 3 && change === "cursor" ? listing("continue") : listing();
          return new Response(page, { headers: { "content-type": "text/html" } });
        }
        return new Response(cycle === 3 && change === "same-id" ? replacement : image,
          { headers: { "content-type": "image/jpeg" } });
      };
      await expect(runProbe("trial", path, read)).rejects.toThrow();
      expect(cycle).toBe(3);
      expect(readdirSync(dir)).toEqual(["album.json"]);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("complete listings above 16 allow every position, incomplete listings never start downloads", async () => {
  const dir = mkdtempSync(tmpdir() + "/album-limit-");
  const path = dir + "/album.json";
  try {
    writeFileSync(path, JSON.stringify({ shareUrl: short }), { mode: 0o600 });
    let page = "";
    const downloads: string[] = [];
    const read = async (url: string) => {
      if (url === short) return Response.redirect(album);
      if (url === album) return new Response(page, { headers: { "content-type": "text/html" } });
      downloads.push(url);
      return new Response(image, { headers: { "content-type": "image/jpeg" } });
    };
    for (const invalid of [listing("", 17, 16), listing("continue", 256, 256), listing("", 0, 0)]) {
      page = invalid;
      await expect(runProbe("trial", path, read)).rejects.toThrow();
      expect(downloads).toHaveLength(0);
    }
    for (const [count, index] of [[17, 16], [256, 0], [256, 128], [256, 255]]) {
      page = listing("", count, count);
      downloads.length = 0;
      let draws = 0;
      expect(await runProbe("trial", path, read, size => {
        expect(size).toBe(count);
        draws++;
        return index;
      })).toEqual({ result: "stable_sample" });
      expect(draws).toBe(1);
      expect(downloads).toEqual([media + index + "=d", media + index + "=d"]);
    }
    const reports = readdirSync(dir).filter(name => name.startsWith("album-trial"));
    expect(reports).toHaveLength(4);
    const counts = reports.map(name => {
      const report = JSON.parse(readFileSync(dir + "/" + name, "utf8"));
      expect(report.items).toHaveLength(1);
      return report.count;
    });
    expect(counts.sort((a, b) => a - b)).toEqual([17, 256, 256, 256]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("the selected ID survives reordering and uses the refreshed media URL", async () => {
  const dir = mkdtempSync(tmpdir() + "/album-order-");
  const path = dir + "/album.json";
  try {
    writeFileSync(path, JSON.stringify({ shareUrl: short }), { mode: 0o600 });
    const downloads: string[] = [];
    let cycle = 0;
    await runProbe("trial", path, async url => {
      if (url === short) return Response.redirect(album);
      if (url === album) {
        const page = listing("", 2, 2);
        const reordered = page.replace("privateID0", "tmp").replace("privateID1", "privateID0")
          .replace("tmp", "privateID1").replace(media + "0", media + "Fresh");
        return new Response(++cycle === 1 ? page : reordered, { headers: { "content-type": "text/html" } });
      }
      downloads.push(url);
      return new Response(image, { headers: { "content-type": "image/jpeg" } });
    }, () => 1);
    expect(downloads).toEqual([media + "1=d", media + "Fresh=d"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
