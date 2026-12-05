import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { driveScope, photoReaderScope, setupCalendar, setupDrive, setupPhotoReader } from "../calendar-setup";

const calendarScope = "https://www.googleapis.com/auth/calendar.events.readonly";

test.each([
  { name: "Calendar", scope: calendarScope, setupGrant: setupCalendar },
  { name: "Drive", scope: driveScope, setupGrant: setupDrive },
  { name: "photo reader", scope: photoReaderScope, setupGrant: setupPhotoReader },
])("Desktop consent saves a private grant for $name only", async ({ scope, setupGrant }) => {
  const directory = await mkdtemp(join(tmpdir(), "dailymum-oauth-test-"));
  try {
    const client = join(directory, "client.json");
    const token = join(directory, "token.json");
    await Bun.write(client, JSON.stringify({ installed: { client_id: "synthetic-client", client_secret: "synthetic-secret" } }));
    const started = Promise.withResolvers<URL>();
    let exchanges = 0;
    const setup = setupGrant(client, token, started.resolve, (async (input, init) => {
      exchanges++;
      expect(input).toBe("https://oauth2.googleapis.com/token");
      expect(init?.redirect).toBe("error");
      const body = init?.body as URLSearchParams;
      expect(body.get("code")).toBe("synthetic-code");
      expect(body.get("redirect_uri")).toBe(redirect.href);
      expect(createHash("sha256").update(body.get("code_verifier")!).digest("base64url")).toBe(url.searchParams.get("code_challenge"));
      return Response.json({ refresh_token: "synthetic-refresh", scope });
    }) as typeof fetch);
    const url = await Promise.race([started.promise, setup.then(() => { throw new Error("Missing consent URL"); })]);
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("scope")).toBe(scope);
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("client_secret")).toBeNull();
    const redirect = new URL(url.searchParams.get("redirect_uri")!);
    expect(redirect.hostname).toBe("127.0.0.1");
    const request = new URL(redirect);
    request.searchParams.set("state", "wrong-state");
    request.searchParams.set("code", "synthetic-code");
    expect((await fetch(request)).status).toBe(400);
    expect(exchanges).toBe(0);
    request.searchParams.set("state", url.searchParams.get("state")!);
    expect((await fetch(request)).status).toBe(200);
    await setup;
    expect(exchanges).toBe(1);
    expect((await stat(token)).mode & 0o777).toBe(0o600);
    expect(await Bun.file(token).json()).toEqual({
      type: "authorized_user", client_id: "synthetic-client", client_secret: "synthetic-secret",
      refresh_token: "synthetic-refresh", token_uri: "https://oauth2.googleapis.com/token", scopes: [scope],
    });
    await expect(setupGrant(client, token, () => { throw new Error("Unexpected second consent"); }))
      .rejects.toThrow("already exists");
    expect((await readdir(directory)).sort()).toEqual(["client.json", "token.json"]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
