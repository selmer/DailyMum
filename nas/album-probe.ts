import { randomInt, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { digest, privateRecord } from "./album-config";
import { revision, sampleListing, type Transport } from "./album-source";

function fail(): never { throw Error("Trial unavailable"); }
const privateLink = (path: string) => privateRecord(path).shareUrl;

export async function runProbe(mode: string, path: string, get: Transport = fetch,
  draw: (size: number) => number = randomInt) {
  if (mode !== "inspect" && mode !== "trial") fail();
  const link = privateLink(path);
  const start = performance.now(), deadline = start + 15000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const read = () => sampleListing(link, get, controller.signal);
    const first = await read();
    if (mode === "inspect") return { linkSha256: digest(link), albumKey: digest(first.album) };
    // Two full byte samples bracket an independent membership check.
    if (!first.entries.size) fail();
    const ids = [...first.entries.keys()];
    const selected = ids[draw(ids.length)];
    const sample = (entries: Map<string, string>) =>
      revision(entries.get(selected) ?? fail(), get, controller.signal, deadline).then(item => item?.sha256 ?? null);
    const initial = await sample(first.entries);
    const reads = 3;
    let listingBytes = first.bytes;
    for (let i = 1; i < reads; i++) {
      if (privateLink(path) !== link || performance.now() >= deadline) fail();
      const current = await read();
      if (current.album !== first.album || current.entries.size !== ids.length ||
          ids.some(id => !current.entries.has(id))) fail();
      listingBytes += current.bytes;
      if (i === reads - 1 && await sample(current.entries) !== initial) fail();
    }
    if (privateLink(path) !== link || performance.now() >= deadline) fail();
    const result = initial ? "stable_sample" : "no_still";
    const items = [{ itemKey: digest(selected), revision: initial }];
    const report = { result, items, count: ids.length, pagesPerRead: 1, reads,
      listingBytes, elapsedMs: Math.ceil(performance.now() - start) };
    writeFileSync(join(dirname(path), "album-trial-" + randomUUID() + ".json"),
      JSON.stringify(report), { mode: 0o600, flag: "wx" });
    return { result };
  } finally {
    controller.abort();
    clearTimeout(timer);
  }
}

if (import.meta.main) {
  try {
    if (Bun.argv.length !== 4) fail();
    console.log(JSON.stringify(await runProbe(Bun.argv[2], Bun.argv[3])));
  } catch {
    console.error("Album probe unavailable");
    process.exitCode = 1;
  }
}
