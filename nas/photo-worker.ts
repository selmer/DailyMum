import { approvalFor, digest } from "./album-config";
import { albumPhoto } from "./album-source";
import { readApprovedPhoto, type DisplayDay, type PhotoChoice, type PhotoConfig } from "./photo-intake";

type Job = { drive?: PhotoConfig; album?: string; day?: string; destination: string; display: DisplayDay };
type Run = (job: Job, budget: number, signal: AbortSignal) => Promise<PhotoChoice | undefined>;

export async function execute(job: Job, budget: number, signal: AbortSignal, get: typeof fetch = fetch) {
  if (job.album) return albumPhoto(job.album, job.destination, job.display, get, signal, performance.now() + budget);
  if (job.drive) return readApprovedPhoto(job.drive, job.day, job.destination, job.display, get, budget);
}

// A killed reader cannot mutate publisher state. Image decoding and authentication
// run off the publisher's event loop. Only the crop and private choice travel back.
async function isolated(job: Job, budget: number, signal: AbortSignal) {
  const child = Bun.spawn([process.execPath, import.meta.path], {
    stdin: new Blob([JSON.stringify({ job, budget })]), stdout: "pipe", stderr: "ignore",
  });
  const stop = () => { if (child.exitCode === null) child.kill("SIGKILL"); };
  signal.addEventListener("abort", stop, { once: true });
  try {
    const data = await new Response(child.stdout).text();
    if (await child.exited || !data || signal.aborted) return;
    const result = JSON.parse(data);
    return { ...result, pixels: Buffer.from(result.pixels, "base64") } as PhotoChoice;
  } finally {
    signal.removeEventListener("abort", stop);
    stop();
  }
}

export async function chooseEdition(job: Job, budget: number, run: Run = isolated) {
  if (budget <= 0) return;
  const controller = new AbortController();
  const deadline = performance.now() + budget;
  const { drive, album, destination, display, day } = job;
  const pinned = display.selected;
  const jobs: Job[] = [];
  if (day && drive) jobs.push({ drive, destination, day, display: { ...display, dayOnly: true } });
  if (!pinned || pinned.date <= display.date) {
    const open = !pinned || pinned.date < display.date;
    if (album && (open || pinned?.source === "album")) jobs.push({ album, destination, display });
    if (drive && (open || pinned?.source !== "album")) jobs.push({ drive, destination, display });
  }
  function eligible(candidate?: PhotoChoice) {
    const pin = candidate?.selection;
    if (pin?.source !== "album") return candidate;
    const current = album && approvalFor(album, destination);
    if (current && current.albumKey === pin.albumKey && pin.destination === destination &&
        digest(current.link) === candidate?.linkSha256) return candidate;
  }
  const ready: (PhotoChoice | undefined)[] = [];
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<void>(resolve => { timer = setTimeout(resolve, budget); });
  try {
    const tasks = jobs.map(async (candidate, i) => {
      try {
        const value = await run(candidate, budget, controller.signal);
        if (!controller.signal.aborted && performance.now() < deadline) ready[i] = value;
      } catch { /* A failed source cannot block publication. */ }
    });
    for (const [index, task] of tasks.entries()) {
      await Promise.race([task, timeout]);
      const choice = eligible(ready[index]);
      if (choice) return choice;
      if (performance.now() >= deadline) break;
    }
    return ready.find(eligible);
  } finally {
    clearTimeout(timer!);
    controller.abort();
  }
}

if (import.meta.main) {
  try {
    const { job, budget } = JSON.parse(await Bun.stdin.text());
    const result = await execute(job, budget, AbortSignal.timeout(budget));
    if (result) await Bun.write(Bun.stdout, JSON.stringify({ ...result, pixels: Buffer.from(result.pixels).toString("base64") }));
  } catch { process.exitCode = 1; }
}
