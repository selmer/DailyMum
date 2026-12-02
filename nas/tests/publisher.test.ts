import { expect, test } from "bun:test";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { driveScope } from "../calendar-setup";
import { configFrom, workerAction } from "../publisher";

test("the NAS renders fresh editions and updates only its dedicated synthetic Drive file", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dailymum-worker-test-"));
  const token = join(directory, "drive.json");
  const id = "dailyMumTestFile123";
  const calls: string[] = [];
  const editions: Buffer[] = [];
  let created = false;
  let readbackValid = true;
  let approved = true;

  const transport: typeof fetch = Object.assign(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    calls.push(`${method} ${url.pathname}`);
    if (url.hostname === "oauth2.googleapis.com") {
      expect(init?.body).toBeInstanceOf(URLSearchParams);
      return Response.json({ access_token: "mock-access-token", scope: driveScope });
    }

    expect(url.hostname).toBe("www.googleapis.com");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer mock-access-token");
    expect(init?.redirect).toBe("error");
    const metadata = { id, mimeType: "application/octet-stream", ownedByMe: true, isAppAuthorized: true,
      trashed: false, capabilities: { canEdit: true }, appProperties: { dailymum: approved ? "synthetic-v1" : "other" } };
    if (url.pathname === "/drive/v3/files/generateIds" && method === "GET") return Response.json({ ids: [id] });
    if (url.pathname === "/drive/v3/files" && method === "POST") {
      expect(JSON.parse(String(init?.body))).toEqual({
        id, name: "DailyMum synthetic bundle.bin", mimeType: "application/octet-stream",
        appProperties: { dailymum: "synthetic-v1" },
      });
      created = true;
      return Response.json(metadata);
    }
    if (url.pathname === `/upload/drive/v3/files/${id}` && method === "PATCH") {
      expect(url.searchParams.get("uploadType")).toBe("media");
      editions.push(Buffer.from(init?.body as Buffer));
      return Response.json({ id, size: String(editions.at(-1)!.length) });
    }
    if (url.pathname === `/drive/v3/files/${id}` && method === "GET") {
      if (!created) return new Response(null, { status: 404 });
      if (url.searchParams.get("alt") === "media") {
        return new Response(readbackValid ? editions.at(-1)! : Buffer.alloc(288256));
      }
      return Response.json(metadata);
    }
    throw new Error("Unexpected Drive request");
  }, { preconnect: fetch.preconnect });

  try {
    await writeFile(token, JSON.stringify({
      type: "authorized_user", client_id: "mock-client", client_secret: "mock-secret",
      refresh_token: "mock-refresh", scopes: [driveScope],
    }), { mode: 0o600 });
    const config = configFrom({ stateDir: directory, source: { kind: "synthetic" }, driveTokenFile: token });
    await expect(workerAction(config, "publish", transport)).rejects.toThrow("Initialize");
    expect(calls).toEqual([]);
    await workerAction(config, "init-drive", transport);
    await workerAction(config, "init-drive", transport);
    expect(calls.filter(call => call === "POST /drive/v3/files")).toHaveLength(1);

    const first = await workerAction(config, "publish", transport);
    const before = Math.floor(Date.now() / 1000);
    const second = await workerAction({ ...config, source: { kind: "synthetic", variant: "b" } }, "publish", transport);
    expect(first.result).toBe("published_verified");
    expect(second.result).toBe("published_verified");
    expect(editions).toHaveLength(2);
    const current = editions[1];
    expect(current.length).toBe(288256);
    expect(current.toString("ascii", 0, 8)).toBe("DMUMEP01");
    expect(current.readBigUInt64LE(24)).toBeGreaterThan(editions[0].readBigUInt64LE(24));
    expect(current.subarray(64, 96).equals(editions[0].subarray(64, 96))).toBe(false);
    const validated = Number(current.readBigUInt64LE(32));
    const issued = Number(current.readBigUInt64LE(40));
    expect(validated).toBeGreaterThanOrEqual(before);
    expect(issued).toBeGreaterThanOrEqual(validated);
    expect(Number(current.readBigUInt64LE(56)) - validated).toBeLessThanOrEqual(7200);

    readbackValid = false;
    await expect(workerAction(config, "publish", transport)).rejects.toThrow("readback does not match");
    readbackValid = true;
    await workerAction(config, "publish", transport);
    expect(editions[3].readBigUInt64LE(24)).toBeGreaterThan(editions[2].readBigUInt64LE(24));

    approved = false;
    await expect(workerAction(config, "publish", transport)).rejects.toThrow("Unapproved Drive output file");
    expect(editions).toHaveLength(4);
    expect(calls.some(call => call.includes("/permissions"))).toBe(false);

    const calendar = configFrom({ ...config, source: {
      kind: "calendar", calendar: "display@group.calendar.google.com", tokenFile: join(directory, "unused-token.json"),
    } });
    const requestCount = calls.length;
    await expect(workerAction(calendar, "init-drive", transport)).rejects.toThrow("Explicit approval");
    await expect(workerAction(calendar, "publish", transport)).rejects.toThrow("Explicit approval");
    const approval = { audience: "anyone-with-link", fields: ["times", "titles", "messages"], calendarId: "other@group.calendar.google.com" };
    await expect(workerAction({ ...calendar, disclosure: approval }, "publish", transport)).rejects.toThrow("different calendar");
    await expect(workerAction({ ...calendar, disclosure: {
      ...approval, calendarId: "display@group.calendar.google.com",
    } }, "publish", transport)).rejects.toThrow("different publisher destination");
    expect(calls).toHaveLength(requestCount);

    await workerAction(config, "preview", transport);
    const local = await stat(join(directory, "preview.bundle"));
    expect(local.size).toBe(288256);
    expect(local.mode & 0o777).toBe(0o600);
    expect(calls).toHaveLength(requestCount);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}, 20000);
