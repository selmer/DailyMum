import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { calendarScope, driveScope } from "../calendar-setup";
import { publicationCalendarId, publicationSnapshot } from "../calendar-publication";
import { configFrom, workerAction } from "../publisher";

test("the approved Calendar publishes only the projected display snapshot to its own Drive file", async () => {
  const directory = await mkdtemp(join(tmpdir(), "dailymum-calendar-publication-"));
  const calendar = "display@group.calendar.google.com";
  const calendarBinding = createHash("sha256").update(calendar).digest("hex");
  const id = "dailyMumCalendarFile123";
  const calendarToken = join(directory, "calendar.json");
  const driveToken = join(directory, "drive.json");
  let marker = "approved-calendar-v1";
  let discoverable = false;
  let created = false;
  let uploads = 0;
  let media: Buffer | undefined;
  const pageTokens: (string | null)[] = [];
  const payload = {
    id: "show", summary: "Fictieve afspraak", start: { date: "2026-03-29", extra: "hidden" },
    end: { date: "2026-03-30" }, attendees: ["hidden"], location: "hidden", description: "hidden",
  };
  const transport: typeof fetch = Object.assign(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = new URL(String(input));
    const auth = new Headers(init?.headers).get("Authorization");
    expect(init?.redirect).toBe("error");
    if (url.hostname === "oauth2.googleapis.com") {
      const refresh = (init?.body as URLSearchParams).get("refresh_token");
      expect(["calendar-synthetic", "drive-synthetic"]).toContain(refresh!);
      return Response.json({ access_token: refresh, scope: refresh === "calendar-synthetic" ? calendarScope : driveScope });
    }

    expect(url.hostname).toBe("www.googleapis.com");
    if (url.pathname.startsWith("/calendar/")) {
      expect(auth).toBe("Bearer calendar-synthetic");
      expect(decodeURIComponent(url.pathname)).toBe(`/calendar/v3/calendars/${calendar}/events`);
      expect(url.searchParams.get("singleEvents")).toBe("true");
      expect(url.searchParams.get("fields")).not.toMatch(/description|attendees|location/);
      if (pageTokens.length < 2) {
        expect(url.searchParams.get("timeMin")).toBe("2026-03-28T23:00:00.000Z");
        expect(url.searchParams.get("timeMax")).toBe("2026-03-29T22:00:00.000Z");
      }
      const fixtureDay = pageTokens.length < 2;
      const day = fixtureDay ? "2026-03-29" : new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
      const page = url.searchParams.get("pageToken");
      pageTokens.push(page);
      return page ? Response.json({ accessRole: "reader", items: [
        { id: "note", visibility: "default", summary: "Bericht: Fictief bericht", start: { date: day } },
      ] }) : Response.json({ accessRole: "reader", nextPageToken: "next", items: [
        fixtureDay ? payload : { ...payload, start: { date: day }, end: undefined },
        ...["private", "confidential", "unknown"].map(visibility => ({ ...payload, visibility, summary: "hidden" })),
        { ...payload, status: "cancelled", summary: "hidden" },
      ] });
    }

    expect(auth).toBe("Bearer drive-synthetic");
    const metadata = { id, mimeType: "application/octet-stream", ownedByMe: true, isAppAuthorized: true,
      trashed: false, capabilities: { canEdit: true }, appProperties: { dailymum: marker, calendarBinding } };
    if (url.pathname.endsWith("/generateIds")) return Response.json({ ids: [id] });
    if (url.pathname === "/drive/v3/files" && init?.method === "POST") {
      expect(JSON.parse(String(init.body))).toEqual({ id, name: "DailyMum display bundle.bin",
        mimeType: "application/octet-stream", appProperties: { dailymum: "approved-calendar-v1", calendarBinding } });
      created = true;
      return Response.json(metadata);
    }
    if (url.pathname === `/upload/drive/v3/files/${id}` && init?.method === "PATCH") {
      uploads++;
      media = Buffer.from(init.body as Buffer);
      return Response.json({ id, size: String(media.length) });
    }
    if (url.pathname === `/drive/v3/files/${id}/permissions`) {
      expect(init?.method).toBeUndefined();
      return Response.json({ permissions: [{ type: "user", role: "owner" },
        { type: "anyone", role: "reader", allowFileDiscovery: discoverable }] });
    }
    if (url.pathname === `/drive/v3/files/${id}`) {
      if (!created) return new Response(null, { status: 404 });
      if (url.searchParams.get("alt") === "media") return new Response(media);
      return Response.json(metadata);
    }
    throw new Error("Unexpected request");
  }, { preconnect: fetch.preconnect });

  try {
    await Promise.all([[calendarToken, "calendar-synthetic", calendarScope], [driveToken, "drive-synthetic", driveScope]].map(
      ([path, refresh_token, scope]) => writeFile(path, JSON.stringify({
        type: "authorized_user", client_id: "synthetic-client", client_secret: "synthetic-secret", refresh_token, scopes: [scope],
      }), { mode: 0o600 })));
    const link = "https://calendar.google.com/calendar/u/0?cid=" + Buffer.from(calendar).toString("base64url");
    expect(publicationCalendarId(link)).toBe(calendar);
    const snapshot = await publicationSnapshot(link, calendarToken, new Date("2026-03-29T10:00:00+02:00"), transport);
    expect(pageTokens).toEqual([null, "next"]);
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual({ timeZone: "Europe/Amsterdam", items: [
      { id: "show", summary: "Fictieve afspraak", start: { date: "2026-03-29" }, end: { date: "2026-03-30" }, endTimeUnspecified: false },
      { id: "note", summary: "Bericht: Fictief bericht", start: { date: "2026-03-29" }, endTimeUnspecified: false },
    ] });

    const config = configFrom({ stateDir: directory, driveTokenFile: driveToken, source: { kind: "calendar", calendar: link, tokenFile: calendarToken },
      disclosure: { audience: "anyone-with-link", fields: ["times", "titles", "messages"], calendarId: calendar } });
    expect(await workerAction(config, "init-drive", transport)).toEqual({ result: "calendar_destination_ready" });
    expect((await workerAction(config, "publish", transport)).result).toBe("published_verified");
    expect(media?.length).toBe(288256);
    expect(uploads).toBe(1);
    discoverable = true;
    await expect(workerAction(config, "publish", transport)).rejects.toThrow("access exceeds");
    marker = "synthetic-v1";
    await expect(workerAction(config, "publish", transport)).rejects.toThrow("Unapproved Drive output file");
    expect(uploads).toBe(1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}, 15000);
