import { createHash, randomInt } from "node:crypto";
import { isAbsolute } from "node:path";
import { maxPhotoBytes, photoPixels } from "./agenda-layout";
import { fileIdPattern, refreshAccessToken } from "./drive-publisher";
import { photoReaderScope } from "./calendar-setup";

export type PhotoApproval = { id: string; hash: string; destination: string };
export type PhotoConfig = { readerTokenFile: string; dayFolder: string; defaultFolder: string; approvals: PhotoApproval[] };
export type DailyDefault = { date: string; fileId: string; sha256: string };
type DisplayDay = { date: string; selected?: DailyDefault; draw?: (size: number) => number; deadline?: number };
type PhotoKind = "day" | "default";
type PhotoChoice = { kind: PhotoKind; pixels: Uint8Array; selection?: DailyDefault };
const supported = new Set(["image/jpeg", "image/png"]);
const validId = (id: unknown): id is string => typeof id === "string" && fileIdPattern.test(id);
const digestPattern = /^[a-f0-9]{64}$/;

export function isDailyDefault(value: unknown): value is DailyDefault {
  const saved = value as Partial<DailyDefault> | null;
  if (!saved || typeof saved.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(saved.date) ||
      !validId(saved.fileId) || typeof saved.sha256 !== "string" || !digestPattern.test(saved.sha256)) return false;
  const date = new Date(`${saved.date}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === saved.date;
}

export function photoConfigFrom(input: unknown): PhotoConfig {
  const c = input as Partial<PhotoConfig> | null;
  if (!c || typeof c.readerTokenFile !== "string" || !isAbsolute(c.readerTokenFile) || !validId(c.dayFolder) ||
      !validId(c.defaultFolder) || c.dayFolder === c.defaultFolder || !Array.isArray(c.approvals) ||
      !c.approvals.every(a => a && validId(a.id) && validId(a.destination) && typeof a.hash === "string" && digestPattern.test(a.hash))) {
    throw new Error("Invalid private photo reader configuration");
  }
  return { readerTokenFile: c.readerTokenFile, dayFolder: c.dayFolder, defaultFolder: c.defaultFolder, approvals: c.approvals };
}

export async function choosePhoto(day: string | undefined, destination: string, approvals: PhotoApproval[],
  load: (id: string, kind: PhotoKind) => Promise<Uint8Array | undefined>,
  { date, selected, draw = randomInt, deadline = Infinity }: DisplayDay): Promise<PhotoChoice | undefined> {
  const approved = approvals.filter(approval => approval.destination === destination);
  async function read(id: string, kind: PhotoKind, pinnedHash?: string) {
    const allowed = approved.filter(approval => approval.id === id && (!pinnedHash || approval.hash === pinnedHash));
    if (!allowed.length || performance.now() >= deadline) return;
    try {
      const bytes = await load(id, kind);
      if (!bytes || bytes.length > maxPhotoBytes || performance.now() >= deadline) return;
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      if (!allowed.some(approval => approval.hash === sha256)) return;
      const pixels = photoPixels(bytes, deadline);
      if (performance.now() < deadline) return { pixels, sha256 };
    } catch { /* An invalid or inaccessible photo leaves the agenda usable. */ }
  }
  if (day) {
    const preferred = await read(day, "day");
    if (preferred) return { kind: "day", pixels: preferred.pixels };
  }
  if (selected && date < selected.date) return;
  if (selected?.date === date) {
    const pinned = await read(selected.fileId, "default", selected.sha256);
    if (pinned) return { kind: "default", pixels: pinned.pixels };
    return;
  }
  // Sample without replacement. The first valid photo in the random order
  // has the same chance as any other valid photo, without loading every image.
  const candidates = [...new Set(approved.map(approval => approval.id))];
  while (candidates.length && performance.now() < deadline) {
    const index = draw(candidates.length);
    const fileId = candidates[index];
    const last = candidates.pop()!;
    if (index < candidates.length) candidates[index] = last;
    const fallback = await read(fileId, "default");
    if (fallback) return { kind: "default", pixels: fallback.pixels, selection: { date, fileId, sha256: fallback.sha256 } };
  }
}

export async function readApprovedPhoto(config: PhotoConfig, day: string | undefined, destination: string,
  displayDay: DisplayDay, fetcher: typeof fetch, budgetMs: number) {
  if (budgetMs <= 0 || !config.approvals.some(item => item.destination === destination)) return;
  const deadline = performance.now() + budgetMs;
  const budgetSignal = AbortSignal.timeout(budgetMs);
  let bearer: string;
  try { bearer = await refreshAccessToken(config.readerTokenFile, photoReaderScope, fetcher, budgetSignal); }
  catch { return; }
  async function request(route: string) {
    if (performance.now() >= deadline) throw new Error("Photo read timed out");
    const response = await fetcher(`https://www.googleapis.com/drive/v3/files${route}`, {
      headers: { Authorization: `Bearer ${bearer}` }, redirect: "error",
      signal: AbortSignal.any([budgetSignal, AbortSignal.timeout(10000)]),
    });
    if (!response.ok) throw new Error("Photo source unavailable");
    return response;
  }
  const get = async (id: string, kind: PhotoKind) => {
    if (!validId(id)) return;
    const folder = kind === "day" ? config.dayFolder : config.defaultFolder;
    const info = await (await request(`/${id}?fields=id,mimeType,parents,trashed,size,capabilities(canDownload)`)).json();
    if (info.id !== id || !supported.has(info.mimeType) || info.trashed !== false ||
        !Array.isArray(info.parents) || !info.parents.includes(folder) || info.capabilities?.canDownload !== true ||
        !Number.isInteger(Number(info.size)) || Number(info.size) < 1 || Number(info.size) > maxPhotoBytes) return;
    const response = await request(`/${id}?alt=media`);
    const reader = response.body?.getReader();
    if (!reader) return;
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > maxPhotoBytes) return;
        chunks.push(value);
      }
      if (length === Number(info.size)) return Buffer.concat(chunks, length);
    } finally { await reader.cancel().catch(() => {}); }
  };
  return choosePhoto(day, destination, config.approvals, get, { ...displayDay, deadline });
}
