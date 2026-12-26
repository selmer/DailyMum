import { albumPath } from "./album-config";
import { chooseEdition, execute } from "./photo-worker";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, open, readFile, rename, rm, stat } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import { buildCalendarBundle, buildFixtureBundle, displayDateAt, displayDayBounds } from "./display-bundle";
import { publicationCalendarId, publicationSnapshot } from "./calendar-publication";
import { assertPrivateToken, driveClient, fileIdPattern, type Destination } from "./drive-publisher";
import { isDailyDefault, photoConfigFrom, readApprovedPhoto, type DailyDefault, type PhotoConfig } from "./photo-intake";

type Source = { kind: "synthetic"; variant?: "a" | "b" } | { kind: "calendar"; calendar: string; tokenFile: string };
type Disclosure = { calendarId: string; fields: string[]; audience: string };
type Config = { stateDir: string; source: Source; driveTokenFile?: string; intervalSeconds: number; disclosure?: Disclosure;
  layout?: "agenda-photo"; albumFile?: string; photo?: PhotoConfig };
type State = { sequence: string; driveFile?: string; driveReady?: boolean; calendarBinding?: string; dailyDefault?: DailyDefault };
type Action = "preview" | "init-drive" | "publish" | "watch";
const displayFields = ["times", "titles", "messages"];

export function configFrom(value: unknown): Config {
  const c = value as Partial<Config>;
  if (!c || typeof c.stateDir !== "string" || !isAbsolute(c.stateDir)) throw new Error("Set an absolute private stateDir");
  const intervalSeconds = c.intervalSeconds ?? 300;
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 30 || intervalSeconds > 900) throw new Error("Interval must be 30–900 seconds");
  if (c.source?.kind === "synthetic" && c.source.variant !== undefined &&
      c.source.variant !== "a" && c.source.variant !== "b") throw new Error("Invalid synthetic variant");
  if (c.source?.kind !== "synthetic" && (c.source?.kind !== "calendar" ||
      typeof c.source.calendar !== "string" || !c.source.calendar ||
      typeof c.source.tokenFile !== "string" || !isAbsolute(c.source.tokenFile))) throw new Error("Invalid source configuration");
  if (c.driveTokenFile !== undefined && (typeof c.driveTokenFile !== "string" || !isAbsolute(c.driveTokenFile))) throw new Error("Invalid Drive token path");
  if (c.layout !== undefined && c.layout !== "agenda-photo") throw new Error("Invalid display layout");
  const photo = c.photo === undefined ? undefined : photoConfigFrom(c.photo);
  if (photo && (c.layout !== "agenda-photo" || c.source.kind !== "calendar" ||
      photo.readerTokenFile === c.source.tokenFile || photo.readerTokenFile === c.driveTokenFile)) {
    throw new Error("Photo intake requires the agenda layout, a calendar and a separate reader grant");
  }
  return { stateDir: c.stateDir, source: c.source, driveTokenFile: c.driveTokenFile, intervalSeconds, disclosure: c.disclosure, layout: c.layout, photo,
    albumFile: c.layout === "agenda-photo" && c.albumFile === albumPath ? albumPath : undefined };
}

function authorizeAction(config: Config, action: Action) {
  if (action === "preview") return;
  if (!config.driveTokenFile) throw new Error("A separate drive.file token is required");
  if (config.source.kind === "synthetic") return;
  const approval = config.disclosure;
  if (!approval || approval.audience !== "anyone-with-link" || !Array.isArray(approval.fields) ||
      approval.fields.length !== displayFields.length || !displayFields.every(field => approval.fields.includes(field))) {
    throw new Error("Explicit approval for link-readable calendar publication is required");
  }
  const id = publicationCalendarId(config.source.calendar);
  if (approval.calendarId !== id) throw new Error("Disclosure approval belongs to a different calendar");
  return id;
}

async function stateFrom(path: string): Promise<State> {
  let state;
  try { state = JSON.parse(await readFile(path, "utf8")); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { sequence: "0" };
    throw error;
  }
  if (typeof state?.sequence !== "string" || !/^\d{1,20}$/.test(state.sequence) || BigInt(state.sequence) > 0xffffffffffffffffn ||
      (state.driveFile !== undefined && (typeof state.driveFile !== "string" || !fileIdPattern.test(state.driveFile))) ||
      (state.driveReady !== undefined && typeof state.driveReady !== "boolean") ||
      (state.calendarBinding !== undefined && (typeof state.calendarBinding !== "string" || !/^[a-f0-9]{64}$/.test(state.calendarBinding))) ||
      (state.dailyDefault !== undefined && (!state.calendarBinding || !isDailyDefault(state.dailyDefault))) ||
      ((state.driveReady || state.calendarBinding) && !state.driveFile)) {
    throw new Error("The publisher state is invalid");
  }
  return state;
}

async function saveState(directory: string, state: State) {
  const temporary = join(directory, `.state-${randomUUID()}`);
  try {
    const file = await open(temporary, "wx", 0o600);
    try { await file.writeFile(JSON.stringify(state) + "\n"); await file.sync(); }
    finally { await file.close(); }
    await rename(temporary, join(directory, "publisher.json"));
    const parent = await open(directory, "r");
    try { await parent.sync(); } finally { await parent.close(); }
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function workerAction(config: Config, action: Exclude<Action, "watch">, fetcher: typeof fetch = fetch) {
  const approvedCalendar = authorizeAction(config, action);
  const destination: Destination = approvedCalendar ? "calendar" : "synthetic";
  const calendarBinding = approvedCalendar ? createHash("sha256").update(approvedCalendar).digest("hex") : undefined;
  await mkdir(config.stateDir, { recursive: true, mode: 0o700 });
  const dir = await stat(config.stateDir);
  if (!dir.isDirectory() || (dir.mode & 0o077)) throw new Error("Publisher state directory must be private");
  const state = await stateFrom(join(config.stateDir, "publisher.json"));
  if (action !== "preview" && state.driveFile && state.calendarBinding !== calendarBinding) {
    throw new Error("This state directory belongs to a different publisher destination");
  }

  if (action === "init-drive") {
    const drive = await driveClient(config.driveTokenFile!, destination, calendarBinding, fetcher);
    if (!state.driveFile) {
      state.driveFile = await drive.reserveId();
      state.calendarBinding = calendarBinding;
      await saveState(config.stateDir, state);
    }
    await drive.ensureFile(state.driveFile);
    state.driveReady = true;
    await saveState(config.stateDir, state);
    return { result: destination === "calendar" ? "calendar_destination_ready" : "synthetic_destination_ready" };
  }

  if (action === "publish" && !state.driveReady) throw new Error("Initialize the Drive file before publishing");
  const start = new Date();
  const seconds = Math.floor(start.getTime() / 1000);
  const epoch = BigInt(seconds);
  const sequence = epoch > BigInt(state.sequence) ? epoch : BigInt(state.sequence) + 1n;
  const temporary = await mkdtemp(join(config.stateDir, ".cycle-"));
  try {
    const target = join(temporary, "edition.bundle");
    const newLayout = config.layout === "agenda-photo";
    if (config.source.kind === "synthetic") {
      const fixture = join(temporary, "fixture.json");
      const at = (minutes: number) => ({ dateTime: new Date(start.getTime() + minutes * 60000).toISOString() });
      const localDate = displayDateAt(seconds);
      const message = config.source.variant === "b" ? "Dit is de tweede testeditie." : "Dit is een test zonder privégegevens.";
      await Bun.write(fixture, JSON.stringify({ timeZone: "Europe/Amsterdam", items: [
        { id: "visit", summary: "Proefafspraak DailyMum", start: { date: localDate } },
        { id: "message", summary: `Bericht: ${message}`, start: at(-5), end: at(45) },
      ] }));
      await buildFixtureBundle(fixture, start.toISOString(), sequence, target, true, newLayout ? {} : undefined);
    } else if (approvedCalendar || newLayout) {
      const fixture = join(temporary, "publication-snapshot.json");
      const { dayPhoto, ...snapshot } = await publicationSnapshot(approvedCalendar ?? config.source.calendar,
        config.source.tokenFile, start, fetcher, newLayout);
      let photo;
      if ((config.photo || config.albumFile) && approvedCalendar && state.driveFile) {
        // Leave room for building and publishing the agenda after photo intake.
        const timeBeforeMidnight = displayDayBounds(seconds)[1] * 1000 - Date.now();
        const photoBudgetMs = Math.min(15_000, config.intervalSeconds * 250, timeBeforeMidnight - 5_000);
        const display = { date: displayDateAt(seconds), selected: state.dailyDefault };
        photo = config.albumFile
          ? await chooseEdition({ album: config.albumFile, drive: config.photo, day: dayPhoto, destination: state.driveFile, display },
              photoBudgetMs, fetcher === fetch ? undefined : (job, budget, signal) => execute(job, budget, signal, fetcher))
          : await readApprovedPhoto(config.photo!, dayPhoto, state.driveFile, display, fetcher, photoBudgetMs);
      }
      await Bun.write(fixture, JSON.stringify(snapshot));
      await buildFixtureBundle(fixture, start.toISOString(), sequence, target, true, newLayout ? { photo: photo?.pixels } : undefined);
      if (photo?.selection) state.dailyDefault = photo.selection;
    } else {
      await assertPrivateToken(config.source.tokenFile);
      await buildCalendarBundle(config.source.calendar, config.source.tokenFile, start.toISOString(), sequence, target);
    }

    state.sequence = sequence.toString();
    if (action === "preview") {
      await saveState(config.stateDir, state);
      await rename(target, join(config.stateDir, "preview.bundle"));
      return { result: "local_preview", sequence: state.sequence };
    }
    const drive = await driveClient(config.driveTokenFile!, destination, calendarBinding, fetcher);
    const bytes = Buffer.from(await Bun.file(target).arrayBuffer());
    const assertFresh = () => {
      if (bytes.readBigUInt64LE(56) <= BigInt(Math.floor(Date.now() / 1000))) throw new Error("Bundle expired before publish");
    };
    await drive.publish(state.driveFile!, bytes, async () => {
      assertFresh();
      // An ambiguous upload may have succeeded. Persist the choice and sequence
      // together before sending the edition so that a retry keeps the same photo.
      await saveState(config.stateDir, state);
      assertFresh();
    });
    return { result: "published_verified", sequence: state.sequence };
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

export function watchDelay(period: number, elapsed: number, enabled: boolean) {
  return enabled ? Math.max(period, Math.ceil(elapsed / period) * period) - elapsed : period;
}

async function main() {
  const [first, second, third, ...extra] = Bun.argv.slice(2);
  const locked = first === "--locked";
  const action = (locked ? second : first) as Action;
  const path = locked ? third : second;
  if (!["preview", "init-drive", "publish", "watch"].includes(action) || !path || extra.length || (!locked && third)) {
    throw new Error("Usage: bun nas/publisher.ts preview|init-drive|publish|watch PRIVATE_CONFIG_JSON");
  }
  const config = configFrom(await Bun.file(path).json());
  if (authorizeAction(config, action)) await assertPrivateToken(path);
  if (!locked) {
    await mkdir(config.stateDir, { recursive: true, mode: 0o700 });
    if ((await stat(config.stateDir)).mode & 0o077) throw new Error("Publisher state directory must be private");
    const child = Bun.spawn(["flock", "-n", "-F", join(config.stateDir, "publisher.lock"),
      process.execPath, import.meta.path, "--locked", action, resolve(path)], { stdout: "inherit", stderr: "inherit" });
    for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => child.kill(signal));
    process.exitCode = await child.exited;
    return;
  }
  if (action !== "watch") { console.log(JSON.stringify(await workerAction(config, action))); return; }
  let retry = 15;
  for (;;) {
    const started = performance.now();
    let delay: number;
    try {
      console.log(JSON.stringify(await workerAction(config, "publish")));
      delay = watchDelay(config.intervalSeconds * 1000, performance.now() - started, !!config.albumFile);
      retry = 15;
    } catch {
      console.error(JSON.stringify({ result: "cycle_failed", retrySeconds: retry }));
      delay = retry * 1000;
      retry = Math.min(config.intervalSeconds, retry * 2);
    }
    await Bun.sleep(delay);
  }
}

if (import.meta.main) {
  try { await main(); }
  catch {
    console.error("DailyMum publisher failed. Check private configuration, authorization, state lock and source availability.");
    process.exitCode = 1;
  }
}
