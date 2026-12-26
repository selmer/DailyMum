import { expect, test } from "bun:test";
import { sampleListing, readListing, type ListingPage } from "../album-source";

const first = "https://photos.google.com/share/fixture";
const second = first + "?page=2";
const a = { id: "a", revision: "v1" };
const b = { id: "b", revision: "v2" };
const page: ListingPage = { album: "fixture", total: 2, items: [a], next: second };
const end = { ...page, items: [b], next: null };
const fixture = (pages: unknown[]) => async () => Response.json(pages.shift());
const read = (pages: unknown[]) => readListing(first, fixture(pages), JSON.parse, 1000);

test("the live single-response reader accepts 10001 distinct rows within its byte budget", async () => {
  const rows = Array.from({ length: 10001 }, (_, i) => ["i" + i, ["https://lh3.googleusercontent.com/pw/i" + i]]);
  const meta = Array(22).fill(null);
  meta[0] = "fixture"; meta[21] = rows.length;
  const body = "AF_initDataCallback({key: 'ds:1', data:" + JSON.stringify([null, rows, "", meta]) + ", sideChannel:{}})";
  const result = await sampleListing("https://photos.app.goo.gl/example", async url =>
    url === first ? new Response(body, { headers: { "content-type": "text/html" } }) : Response.redirect(first),
    new AbortController().signal);
  expect(result.entries.size).toBe(10001);
});

test("collects only complete synthetic listings and detects changed revisions", async () => {
  expect(await read([page, end])).toEqual([a, b]);
  expect(await read([page, { ...end, items: [{ ...a, revision: "changed" }] }])).toBeUndefined();
});

test("rejects ambiguous, partial, looping and malformed listings", async () => {
  for (const pages of [
    [end], [page, page], [page, { ...end, album: "other" }],
    [page, { ...end, total: 1 }], [{ ...end, items: [a, { id: "b" }] }],
    [null], [{ ...end, next: undefined }], [{ ...page, items: {} }],
  ]) expect(await read(pages)).toBeUndefined();
});

test("never follows an unreviewed route or automatic redirect", async () => {
  for (const next of ["http://localhost", first + "/other", "https://photos.google.com/shared",
    "https://photos.google.com.evil.invalid/share/fixture", "https://x@photos.google.com/share/fixture"]) {
    let calls = 0;
    expect(await readListing(first, async () => {
      calls++;
      return Response.json({ ...page, next });
    }, JSON.parse, 1000)).toBeUndefined();
    expect(calls).toBe(1);
  }
  expect(await readListing(first, async () => Response.redirect(second), JSON.parse, 1000)).toBeUndefined();
});

test("rejects oversized, stalled or invalid responses without exposing errors", async () => {
  expect(await readListing(first, () => new Promise<Response>(() => {}), JSON.parse, 20)).toBeUndefined();
  for (const response of [new Response("x".repeat(2_100_000)), new Response("bad json"),
    new Response(new ReadableStream()), new Response(null, { status: 403 })]) {
    expect(await readListing(first, async () => response, JSON.parse, 50)).toBeUndefined();
  }
});
