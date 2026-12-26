import { randomInt } from "node:crypto";
import { maxPhotoBytes, photoPixels } from "./agenda-layout";
import { approvalFor, digest } from "./album-config";
import type { DisplayDay, PhotoChoice } from "./photo-intake";

export async function revision(url: string, get: Transport, signal: AbortSignal, deadline: number) {
  const response = await get(url, { signal, redirect: "manual", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" });
  if (response.status !== 200 || !response.body) reject();
  const type = response.headers.get("content-type")?.split(";")[0];
  if (type !== "image/jpeg" && type !== "image/png") {
    await response.body.cancel();
    return null;
  }
  const chunks: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > maxPhotoBytes || performance.now() >= deadline) reject();
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  try {
    return { pixels: photoPixels(bytes, deadline, true), sha256: digest(bytes) };
  } catch {
    if (performance.now() >= deadline) reject();
    return null;
  }
}


export async function albumPhoto(path: string, destination: string, day: DisplayDay, get: Transport,
  signal: AbortSignal, deadline: number): Promise<PhotoChoice | undefined> {
  const approved = approvalFor(path, destination);
  const pinned = day.selected && day.selected.date >= day.date ? day.selected : undefined;
  if (!approved || (pinned && (pinned.date !== day.date || pinned.source !== "album" ||
      pinned.destination !== destination || pinned.albumKey !== approved.albumKey))) return;
  const listing = async () => {
    signal.throwIfAborted();
    const current = await sampleListing(approved.link, get, signal);
    if (digest(current.album) !== approved.albumKey) reject();
    return current.entries;
  };
  const first = await listing();
  const ids = [...first.keys()].filter(id => !pinned || digest(id) === pinned.itemKey);
  while (ids.length && performance.now() < deadline) {
    signal.throwIfAborted();
    const index = pinned ? 0 : (day.draw ?? randomInt)(ids.length);
    const [id] = ids.splice(index, 1);
    const initial = await revision(first.get(id)!, get, signal, deadline).catch(() => null);
    if (!initial) continue;
    if (pinned && initial.sha256 !== pinned.sha256) return;
    const latest = await listing();
    if (latest.size !== first.size || [...first.keys()].some(key => !latest.has(key))) return;
    const final = await revision(latest.get(id)!, get, signal, deadline);
    if (!final || final.sha256 !== initial.sha256 || !(await listing()).has(id)) return;
    const current = approvalFor(path, destination);
    if (current?.link !== approved.link || current?.albumKey !== approved.albumKey ||
        signal.aborted || performance.now() >= deadline) return;
    return { kind: "default", linkSha256: digest(current.link), pixels: final.pixels, selection: {
      date: day.date, source: "album", destination, albumKey: approved.albumKey,
      itemKey: digest(id), sha256: final.sha256,
    } };
  }
}

// The general listing validator has no default transport. The live reader
// accepts only complete single-page samples, never private continuation calls.
type Item = { id: string; revision: string };
export type ListingPage = { album: string; total: number; items: Item[]; next: string | null };
export type Transport = (url: string, init: RequestInit) => Promise<Response>;
const identifier = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,512}$/.test(value);

function reject(): never { throw Error("Unavailable album sample"); }

export async function sampleListing(link: string, get: Transport, signal: AbortSignal) {
  if (typeof link !== "string" || !/^https:\/\/photos\.app\.goo\.gl\/[A-Za-z0-9_-]+$/.test(link)) reject();
  const options = { signal, redirect: "manual", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" } as const;
  const short = await get(link, options);
  await short.body?.cancel();
  if (![301, 302, 307, 308].includes(short.status)) reject();
  const url = new URL(short.headers.get("location") ?? "");
  if (url.origin !== "https://photos.google.com" || url.username || url.password || url.hash ||
      !/^\/share\/[A-Za-z0-9_-]+$/.test(url.pathname)) reject();
  const response = await get(url.href, options);
  if (response.status !== 200 || !response.headers.get("content-type")?.startsWith("text/html")) reject();
  const limit = 2 * 1024 * 1024;
  const { text, remaining } = await boundedBody(response, signal, limit);
  if (/<meta[^>]+name="robots"[^>]*(?:none|nofollow)/i.test(text)) reject();
  const blocks = [...text.matchAll(/AF_initDataCallback\(\{key:\s*'ds:1'[^<]*?data:(\[.*?\]), sideChannel:/gs)];
  if (blocks.length !== 1) reject();
  const data = JSON.parse(blocks[0][1]);
  // Observed indices are experimental. A count match is not a provider guarantee.
  const album = url.pathname.slice(7);
  if (!Array.isArray(data) || !Array.isArray(data[1]) || data[2] !== "" ||
      !Array.isArray(data[3]) || data[3][0] !== album || data[3][21] !== data[1].length) reject();
  const entries = new Map<string, string>();
  for (const row of data[1]) {
    if (!Array.isArray(row) || !identifier(row[0]) || entries.has(row[0]) || !Array.isArray(row[1])) reject();
    const base = row[1][0];
    if (typeof base !== "string" || !/^https:\/\/lh3\.googleusercontent\.com\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/.test(base)) reject();
    entries.set(row[0], base + "=d");
  }
  return { album, entries, bytes: limit - remaining };
}

async function boundedBody(response: Response, signal: AbortSignal, remaining: number) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing listing");
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  try {
    while (true) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      if (done) return { text: text + decoder.decode(), remaining };
      remaining -= value.byteLength;
      if (remaining < 0) throw new Error("Listing too large");
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
  }
}

export async function readListing(first: string, transport: Transport,
  decode: (body: string) => unknown, budgetMs: number): Promise<Item[] | undefined> {
  if (!Number.isFinite(budgetMs) || budgetMs <= 0) return;
  const controller = new AbortController();
  const budget = Math.min(15_000, budgetMs);
  const deadline = performance.now() + budget;
  const timer = setTimeout(() => controller.abort(), budget);
  const timeout = new Promise<undefined>(resolve => {
    controller.signal.addEventListener("abort", () => resolve(undefined), { once: true });
  });
  try {
    const root = new URL(first);
    if (!/^\/share\/[A-Za-z0-9_-]+$/.test(root.pathname)) return;
    const seen = new Set<string>();
    const ids = new Set<string>();
    const result: Item[] = [];
    let remaining = 2 * 1024 * 1024;
    let total: number | undefined;
    let next = first;
    // Provisional offline limits. An incomplete collection is never sampled.
    while (seen.size < 16 && performance.now() < deadline) {
      const url = new URL(next);
      if (url.origin !== "https://photos.google.com" || url.username || url.password ||
          url.hash || url.pathname !== root.pathname || seen.has(url.href)) return;
      seen.add(url.href);
      const response = await Promise.race([timeout, transport(url.href, {
        signal: controller.signal, redirect: "error", credentials: "omit", referrerPolicy: "no-referrer",
      })]);
      if (!response) return;
      if (response.status !== 200 || response.redirected) {
        void response.body?.cancel().catch(() => {});
        return;
      }
      const body = await boundedBody(response, controller.signal, remaining);
      remaining = body.remaining;
      const page = decode(body.text) as ListingPage;
      if (!page || page.album !== root.pathname.slice(7) || !Array.isArray(page.items) ||
          !Number.isSafeInteger(page.total) || page.total < 0 || page.total > 10_000 ||
          (total !== undefined && total !== page.total)) return;
      total = page.total;
      for (const item of page.items) {
        if (!identifier(item?.id) || !identifier(item.revision) || ids.has(item.id)) return;
        ids.add(item.id);
        result.push({ id: item.id, revision: item.revision });
      }
      if (page.next === null) return result.length === total && performance.now() < deadline ? result : undefined;
      if (typeof page.next !== "string" || !page.items.length || result.length >= total) return;
      next = page.next;
    }
  } catch {
    // Source errors can contain private links.
    return;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
