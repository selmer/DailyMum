import { createHash, randomBytes } from "node:crypto";
import { link, lstat, open, realpath, unlink } from "node:fs/promises";
import { basename, dirname, join, relative, resolve, sep } from "node:path";

export const calendarScope = "https://www.googleapis.com/auth/calendar.events.readonly";
export const driveScope = "https://www.googleapis.com/auth/drive.file";
export const photoReaderScope = "https://www.googleapis.com/auth/drive.readonly";
const tokenEndpoint = "https://oauth2.googleapis.com/token";
const callbackPath = "/calendar-oauth";

export async function setupCalendar(
  clientPath: string,
  tokenPath: string,
  show: (url: URL) => void,
  exchange: typeof fetch = fetch,
) {
  return setupGrant(calendarScope, clientPath, tokenPath, show, exchange);
}

export async function setupDrive(
  clientPath: string,
  tokenPath: string,
  show: (url: URL) => void,
  exchange: typeof fetch = fetch,
) {
  return setupGrant(driveScope, clientPath, tokenPath, show, exchange);
}

export async function setupPhotoReader(
  clientPath: string,
  tokenPath: string,
  show: (url: URL) => void,
  exchange: typeof fetch = fetch,
) {
  return setupGrant(photoReaderScope, clientPath, tokenPath, show, exchange);
}

async function setupGrant(scope: string, clientPath: string, tokenPath: string, show: (url: URL) => void, exchange: typeof fetch) {
  const directory = await realpath(dirname(resolve(tokenPath)));
  const repo = await realpath(join(import.meta.dir, ".."));
  const location = relative(repo, directory);
  if (!location || (location !== ".." && !location.startsWith(`..${sep}`))) {
    throw new Error("Choose an existing private directory outside the DailyMum repository.");
  }
  const destination = join(directory, basename(tokenPath));
  try {
    await lstat(destination);
    throw new Error("The requested token path already exists.");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  let client;
  try {
    client = (await Bun.file(clientPath).json()).installed;
  } catch {
    throw new Error("Could not read the Google Desktop OAuth client JSON.");
  }
  if (typeof client?.client_id !== "string" || !client.client_id ||
      typeof client.client_secret !== "string" || !client.client_secret) {
    throw new Error("Use the downloaded JSON for a Google Desktop OAuth client.");
  }

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const authorization = Promise.withResolvers<string | null>();
  let callbackUsed = false;
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      if (request.method !== "GET" || url.pathname !== callbackPath) return new Response("Not found", { status: 404 });
      if (callbackUsed || url.searchParams.getAll("state").length !== 1 || url.searchParams.get("state") !== state) {
        return new Response("Invalid authorization response", { status: 400 });
      }
      const codes = url.searchParams.getAll("code");
      callbackUsed = true;
      authorization.resolve(!url.searchParams.has("error") && codes.length === 1 && codes[0] ? codes[0] : null);
      return new Response("DailyMum received the authorization response. Return to your terminal.", {
        headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
      });
    },
  });
  const timeout = setTimeout(() => authorization.resolve(null), 300000);
  try {
    const redirect = `http://127.0.0.1:${server.port}${callbackPath}`;
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: client.client_id, redirect_uri: redirect, response_type: "code",
      scope, state, code_challenge: challenge, code_challenge_method: "S256",
      access_type: "offline", prompt: "consent",
    }).toString();
    show(url);
    const code = await authorization.promise;
    if (!code) throw new Error("Google consent was denied, invalid, or timed out.");

    const response = await exchange(tokenEndpoint, {
      method: "POST",
      body: new URLSearchParams({
        client_id: client.client_id, client_secret: client.client_secret, code,
        code_verifier: verifier, redirect_uri: redirect, grant_type: "authorization_code",
      }),
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Google did not exchange the authorization code (HTTP ${response.status}).`);
    const grant = await response.json() as { refresh_token?: unknown; scope?: unknown };
    if (typeof grant?.refresh_token !== "string" || !grant.refresh_token || grant.scope !== scope) {
      throw new Error("Google did not return an offline grant for exactly the requested scope.");
    }

    const temporary = join(directory, `.dailymum-${randomBytes(12).toString("hex")}`);
    const file = await open(temporary, "wx", 0o600);
    try {
      await file.writeFile(JSON.stringify({
        type: "authorized_user", client_id: client.client_id, client_secret: client.client_secret,
        refresh_token: grant.refresh_token, token_uri: tokenEndpoint, scopes: [scope],
      }) + "\n");
      await file.close();
      await link(temporary, destination);
    } finally {
      await file.close();
      await unlink(temporary);
    }
  } finally {
    clearTimeout(timeout);
    server.stop();
  }
}

if (import.meta.main) {
  const args = Bun.argv.slice(2);
  const mode = args[0]?.startsWith("--") ? args.shift() : undefined;
  if (args.length !== 2 || (mode !== undefined && !["--drive", "--photo-reader"].includes(mode))) {
    console.error("Usage: bun nas/calendar-setup.ts [--drive|--photo-reader] DESKTOP_CLIENT_JSON PRIVATE_TOKEN_JSON");
    process.exitCode = 2;
  } else {
    try {
      const setup = mode === "--drive" ? setupDrive : mode === "--photo-reader" ? setupPhotoReader : setupCalendar;
      await setup(args[0], args[1], url => console.log(`Open on this computer:\n${url.href}`));
      console.log(mode === "--drive" ? "App-file Google Drive token saved." :
        mode === "--photo-reader" ? "Read-only photo reader token saved." : "Read-only Google Calendar token saved.");
    } catch (error) {
      if (error instanceof Error && !('code' in error) && !['SyntaxError', 'TypeError'].includes(error.name)) {
        console.error(error.message);
      } else {
        console.error("OAuth setup failed while accessing Google or the local files.");
      }
      process.exitCode = 1;
    }
  }
}
