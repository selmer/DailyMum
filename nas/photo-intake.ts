import { createHash, randomInt } from "node:crypto";
import { isAbsolute } from "node:path";
import { maxPhotoBytes, photoPixels } from "./agenda-layout";
import { fileIdPattern, refreshAccessToken } from "./drive-publisher";
import { photoReaderScope } from "./calendar-setup";

export type PhotoApproval = { id: string; hash: string; destination: string };
type FolderApproval = { folder: string; destination: string };
export type PhotoConfig = { readerTokenFile: string; dayFolder: string; defaultFolder: string; approvals: PhotoApproval[]; folderApprovals?: FolderApproval[] };
export type DailyDefault = { date: string; sha256: string } & (
  { source?: never; fileId: string } | { source: "album"; albumKey: string; itemKey: string; destination: string });
export type DisplayDay = { dayOnly?: boolean; date: string; selected?: DailyDefault; draw?: (size: number) => number; deadline?: number };
type PhotoKind = "day" | "default";
export type PhotoChoice = { linkSha256?: string; kind: PhotoKind; pixels: Uint8Array; selection?: DailyDefault };
type FolderAccess = { day: boolean; defaults?: () => Promise<string[]> };
const supported = new Set(["image/jpeg", "image/png"]);
const validId = (id: unknown): id is string => typeof id === "string" && fileIdPattern.test(id);
const digestPattern = /^[a-f0-9]{64}$/;

export function isDailyDefault(value: unknown): value is DailyDefault {
  const saved = value as Partial<DailyDefault> | null;
  if (!saved || typeof saved.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(saved.date) ||
      typeof saved.sha256 !== "string" || !digestPattern.test(saved.sha256)) return false;
  if (saved.source === "album") {
    if (Object.keys(saved).length !== 6 || !validId(saved.destination) ||
        typeof saved.albumKey !== "string" || !digestPattern.test(saved.albumKey) ||
        typeof saved.itemKey !== "string" || !digestPattern.test(saved.itemKey)) return false;
  } else if ("source" in saved || Object.keys(saved).length !== 3 || !validId(saved.fileId)) return false;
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
  const folderApprovals = c.folderApprovals ?? [];
  if ((c.folderApprovals !== undefined && !Array.isArray(c.folderApprovals)) ||
      !folderApprovals.every(a => a && (a.folder === c.dayFolder || a.folder === c.defaultFolder) && validId(a.destination))) {
    throw new Error("Invalid photo folder approval");
  }
  return { readerTokenFile: c.readerTokenFile, dayFolder: c.dayFolder, defaultFolder: c.defaultFolder, approvals: c.approvals, folderApprovals };
}

export async function choosePhoto(day: string | undefined, destination: string, approvals: PhotoApproval[],
  load: (id: string, kind: PhotoKind) => Promise<Uint8Array | undefined>,
  { date, selected, dayOnly, draw = randomInt, deadline = Infinity }: DisplayDay,
  folders?: FolderAccess): Promise<PhotoChoice | undefined> {
  const approved = approvals.filter(approval => approval.destination === destination);
  async function read(id: string, kind: PhotoKind, pinnedHash?: string) {
    // Folder authorization requires the Drive loader below to verify membership.
    const folderAllowed = kind === "day" ? folders?.day : Boolean(folders?.defaults);
    const allowed = approved.filter(approval => approval.id === id && (!pinnedHash || approval.hash === pinnedHash));
    if ((!folderAllowed && !allowed.length) || performance.now() >= deadline) return;
    try {
      const bytes = await load(id, kind);
      if (!bytes || bytes.length > maxPhotoBytes || performance.now() >= deadline) return;
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      if ((pinnedHash && pinnedHash !== sha256) || (!folderAllowed && !allowed.some(approval => approval.hash === sha256))) return;
      const pixels = photoPixels(bytes, deadline);
      if (performance.now() < deadline) return { pixels, sha256 };
    } catch { /* An invalid or inaccessible photo leaves the agenda usable. */ }
  }
  if (day) {
    const preferred = await read(day, "day");
    if (preferred) return { kind: "day", pixels: preferred.pixels };
  }
  if (dayOnly || (selected && date < selected.date)) return;
  if (selected?.date === date) {
    if (selected.source === "album") return;
    const pinned = await read(selected.fileId, "default", selected.sha256);
    if (pinned) return { kind: "default", pixels: pinned.pixels };
    return;
  }
  // Sample without replacement. The first valid photo in the random order
  // has the same chance as any other valid photo, without loading every image.
  let candidates: string[];
  try { candidates = [...new Set(folders?.defaults ? await folders.defaults() : approved.map(approval => approval.id))]; }
  catch { return; }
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
  const approvedFolders = new Set(config.folderApprovals?.filter(item => item.destination === destination).map(item => item.folder));
  const dayAllowed = approvedFolders.has(config.dayFolder);
  const defaultAllowed = approvedFolders.has(config.defaultFolder);
  if (budgetMs <= 0 || (!dayAllowed && !defaultAllowed && !config.approvals.some(item => item.destination === destination))) return;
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
  const listDefaults = async () => {
    const query = new URLSearchParams({
      q: `'${config.defaultFolder}' in parents and trashed = false and (mimeType = 'image/jpeg' or mimeType = 'image/png')`,
      fields: "nextPageToken,incompleteSearch,files(id)",
      pageSize: "1000",
    });
    const ids = new Set<string>();
    const tokens = new Set<string>();
    for (let pageNumber = 0; pageNumber < 100; pageNumber++) {
      const { files, nextPageToken, incompleteSearch } = await (await request(`?${query}`)).json();
      if (incompleteSearch || !Array.isArray(files)) break;
      for (const file of files) if (validId(file?.id)) ids.add(file.id);
      if (!nextPageToken) return [...ids];
      if (typeof nextPageToken !== "string" || tokens.has(nextPageToken)) break;
      tokens.add(nextPageToken);
      query.set("pageToken", nextPageToken);
    }
    throw new Error("Incomplete default photo list");
  };
  const get = async (id: string, kind: PhotoKind) => {
    if (!validId(id)) return;
    const folder = kind === "day" ? config.dayFolder : config.defaultFolder;
    const folderAllowed = approvedFolders.has(folder);
    const fields = "id,mimeType,parents,trashed,size,capabilities(canDownload)" + (folderAllowed ? ",version,sha256Checksum" : "");
    const info = await (await request(`/${id}?fields=${fields}`)).json();
    const expectedLength = Number(info.size);
    if (info.id !== id || !supported.has(info.mimeType) || info.trashed !== false ||
        !Array.isArray(info.parents) || !info.parents.includes(folder) || info.capabilities?.canDownload !== true ||
        !Number.isInteger(expectedLength) || expectedLength < 1 || expectedLength > maxPhotoBytes ||
        (folderAllowed && (typeof info.version !== "string" || !/^\d+$/.test(info.version)))) return;
    const response = await request(`/${id}?alt=media`);
    const reader = response.body?.getReader();
    if (!reader) return;
    const bytes = Buffer.allocUnsafe(expectedLength);
    let length = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (length + value.length > bytes.length) return;
        bytes.set(value, length);
        length += value.length;
      }
      if (length !== bytes.length) return;
      if (folderAllowed) {
        const latest = await (await request(`/${id}?fields=id,parents,trashed,version`)).json();
        if (latest.id !== id || latest.version !== info.version || latest.trashed !== false ||
            !Array.isArray(latest.parents) || !latest.parents.includes(folder) ||
            (info.sha256Checksum !== undefined && info.sha256Checksum !== createHash("sha256").update(bytes).digest("hex"))) return;
      }
      return bytes;
    } finally { await reader.cancel().catch(() => {}); }
  };
  return choosePhoto(day, destination, config.approvals, get, { ...displayDay, deadline }, {
    day: dayAllowed, defaults: defaultAllowed ? listDefaults : undefined,
  });
}
