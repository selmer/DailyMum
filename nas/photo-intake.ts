import { createHash } from "node:crypto";
import { isAbsolute } from "node:path";
import { maxPhotoBytes, photoPixels } from "./agenda-layout";
import { fileIdPattern, refreshAccessToken } from "./drive-publisher";
import { photoReaderScope } from "./calendar-setup";

export type PhotoApproval = { id: string; hash: string; destination: string };
export type PhotoConfig = { readerTokenFile: string; dayFolder: string; defaultFolder: string; approvals: PhotoApproval[] };
type PhotoKind = "day" | "default";
const supported = new Set(["image/jpeg", "image/png"]);
const validId = (id: unknown): id is string => typeof id === "string" && fileIdPattern.test(id);

export function photoConfigFrom(input: unknown): PhotoConfig {
  const c = input as Partial<PhotoConfig> | null;
  if (!c || typeof c.readerTokenFile !== "string" || !isAbsolute(c.readerTokenFile) || !validId(c.dayFolder) ||
      !validId(c.defaultFolder) || c.dayFolder === c.defaultFolder || !Array.isArray(c.approvals) ||
      !c.approvals.every(a => a && validId(a.id) && validId(a.destination) && typeof a.hash === "string" && /^[a-f0-9]{64}$/.test(a.hash))) {
    throw new Error("Invalid private photo reader configuration");
  }
  return { readerTokenFile: c.readerTokenFile, dayFolder: c.dayFolder, defaultFolder: c.defaultFolder, approvals: c.approvals };
}

export async function choosePhoto(day: string | undefined, defaults: string[], destination: string, approvals: PhotoApproval[],
  load: (id: string, kind: PhotoKind) => Promise<Uint8Array | undefined>) {
  const candidates: [PhotoKind, string | undefined][] = [["day", day], ["default", defaults.length === 1 ? defaults[0] : undefined]];
  for (const [kind, id] of candidates) {
    if (!id) continue;
    const eligible = approvals.filter(approval => approval.id === id && approval.destination === destination);
    if (!eligible.length) continue;
    try {
      const bytes = await load(id, kind);
      if (!bytes || bytes.length > maxPhotoBytes) continue;
      const digest = createHash("sha256").update(bytes).digest("hex");
      if (!eligible.some(a => a.hash === digest)) continue;
      return { kind, pixels: photoPixels(bytes) };
    } catch { /* An invalid or inaccessible photo leaves the agenda usable. */ }
  }
}

export async function readApprovedPhoto(config: PhotoConfig, day: string | undefined, destination: string, fetcher: typeof fetch) {
  if (!config.approvals.some(item => item.destination === destination)) return;
  let bearer: string;
  try { bearer = await refreshAccessToken(config.readerTokenFile, photoReaderScope, fetcher); }
  catch { return; }
  async function request(route: string) {
    const response = await fetcher(`https://www.googleapis.com/drive/v3/files${route}`, {
      headers: { Authorization: `Bearer ${bearer}` }, redirect: "error", signal: AbortSignal.timeout(10000),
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
  const preferred = await choosePhoto(day, [], destination, config.approvals, get);
  if (preferred) return preferred;
  try {
    const query = new URLSearchParams({ q: `'${config.defaultFolder}' in parents and trashed = false and (mimeType = 'image/jpeg' or mimeType = 'image/png')`,
      pageSize: "2", fields: "nextPageToken,incompleteSearch,files(id)" });
    const page = await (await request(`?${query}`)).json();
    if (page.nextPageToken || page.incompleteSearch || !Array.isArray(page.files) || page.files.length !== 1 || !validId(page.files[0]?.id)) return;
    return await choosePhoto(undefined, [page.files[0].id], destination, config.approvals, get);
  } catch { return; }
}
