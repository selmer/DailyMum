import { createHash } from "node:crypto";
import { constants, openSync, fstatSync, closeSync, readFileSync, statSync } from "node:fs";
import { dirname } from "node:path";

export const albumPath = "/run/dailymum/album.json";
export const digest = (input: string | Uint8Array) => createHash("sha256").update(input).digest("hex");

export function privateRecord(path: string) {
  const dir = statSync(dirname(path));
  if (dir.uid !== process.getuid!() || (dir.mode & 0o077)) throw Error("Private directory required");
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const file = fstatSync(fd);
    if (!file.isFile() || file.uid !== dir.uid || (file.mode & 0o077) || file.size > 4096) throw Error("Private file required");
    return JSON.parse(readFileSync(fd, "utf8"));
  } finally { closeSync(fd); }
}

export function approvalFor(path: string, destination: string) {
  try {
    const { shareUrl, approval } = privateRecord(path);
    if (typeof shareUrl === "string" && approval.destination === destination &&
        approval.includeFuturePhotos === true && approval.linkSha256 === digest(shareUrl) &&
        typeof approval.albumKey === "string" && /^[a-f0-9]{64}$/.test(approval.albumKey)) {
      return { link: shareUrl, albumKey: approval.albumKey as string };
    }
  } catch { /* Missing or revoked. */ }
}
