import { calendarScope } from "./calendar-setup";
import { displayDayBounds } from "./display-bundle";
import { fileIdPattern, refreshAccessToken } from "./drive-publisher";

const zone = "Europe/Amsterdam";
const calendarPattern = /^[A-Za-z0-9._-]+@group\.calendar\.google\.com$/;
const displayRoles = new Set(["reader", "writerWithoutPrivateAccess", "writer", "owner"]);

export function publicationCalendarId(source: string): string {
  const input = source.trim();
  if (calendarPattern.test(input)) return input;
  const url = new URL(input);
  const [encoded, ...extra] = url.searchParams.getAll("cid");
  if (url.origin !== "https://calendar.google.com" || url.username || url.password ||
      !url.pathname.startsWith("/calendar/") || !encoded || extra.length || !/^[\w+/=-]+$/.test(encoded)) {
    throw new Error("Use one shared secondary Calendar");
  }
  const decoded = Buffer.from(encoded, "base64").toString("utf8");
  if (!calendarPattern.test(decoded)) throw new Error("Use one shared secondary Calendar");
  return decoded;
}

function timing(value: unknown) {
  if (typeof value !== "object" || value === null) return undefined;
  const time = value as { date?: unknown; dateTime?: unknown };
  if (typeof time.date === "string") return { date: time.date };
  if (typeof time.dateTime === "string") return { dateTime: time.dateTime };
  return undefined;
}

export async function publicationSnapshot(calendar: string, token: string, now: Date, fetcher: typeof fetch = fetch, includePhoto = false) {
  const id = publicationCalendarId(calendar);
  const bearer = await refreshAccessToken(token, calendarScope, fetcher);
  const [start, end] = displayDayBounds(Math.floor(now.getTime() / 1000));
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short" });
  const localStart = date.format(start * 1000);
  const localEnd = date.format(end * 1000);
  const url = new URL("https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(id) + "/events");
  url.search = new URLSearchParams({
    timeZone: zone, singleEvents: "true", showDeleted: "false",
    timeMin: new Date(start * 1000).toISOString(), timeMax: new Date(end * 1000).toISOString(),
    fields: "nextPageToken,accessRole,items(id,summary,status,visibility,start(date,dateTime),end(date,dateTime),endTimeUnspecified" +
      (includePhoto ? ",attachments(fileId,mimeType))" : ")"),
  }).toString();

  const items = [];
  const photos: (string | undefined)[] = [];
  const seen = new Set<string>();
  for (let pageNumber = 0; pageNumber < 100; pageNumber++) {
    const response = await fetcher(url, {
      headers: { Authorization: `Bearer ${bearer}` },
      redirect: "error", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Calendar publication read failed (HTTP ${response.status})`);
    const page = await response.json();
    if (!displayRoles.has(page?.accessRole) || (page.items !== undefined && !Array.isArray(page.items))) {
      throw new Error("Calendar did not return a readable snapshot");
    }

    for (const event of page.items ?? []) {
      if (typeof event !== "object" || event === null || Array.isArray(event)) throw new Error("Invalid Calendar event");
      if (event.status === "cancelled" ||
          (event.visibility !== undefined && event.visibility !== "default" && event.visibility !== "public")) continue;
      const start = timing(event.start);
      if (includePhoto && typeof event.summary === "string" && /^foto:/i.test(event.summary.trim())) {
        if (start?.date === localStart && timing(event.end)?.date === localEnd && !event.endTimeUnspecified) {
          const attachment = Array.isArray(event.attachments) && event.attachments.length === 1 ? event.attachments[0] : undefined;
          const fileId = attachment?.fileId;
          photos.push(typeof fileId === "string" && fileIdPattern.test(fileId) &&
            ["image/jpeg", "image/png"].includes(attachment.mimeType) ? fileId : undefined);
        }
        continue;
      }
      if (!start) throw new Error("Publishable event has no start time");
      items.push({
        id: typeof event.id === "string" ? event.id : undefined,
        summary: typeof event.summary === "string" ? event.summary : undefined,
        start,
        end: timing(event.end),
        endTimeUnspecified: event.endTimeUnspecified === true,
      });
    }
    const next = page.nextPageToken;
    if (next === undefined) return { timeZone: zone, items, ...(photos.length === 1 && photos[0] ? { dayPhoto: photos[0] } : {}) };
    if (typeof next !== "string" || !next || seen.has(next)) throw new Error("Invalid Calendar pagination");
    seen.add(next);
    url.searchParams.set("pageToken", next);
  }
  throw new Error("Calendar publication exceeded its page limit");
}
