import { expect, test } from "bun:test";
import site from "../website/src/index";

const paths = ["/", "/privacy", "/voorwaarden"];
const origin = "https://dailymum.vanalten.net";
const get = (path: string) => site.fetch(new Request(origin + path));

test("ISC-44 direct routes and navigation", async () => {
  for (const path of paths) {
    const response = get(path);
    expect(response.status).toBe(200);
    const html = await response.text();
    const nav = html.match(/<nav[^>]*>(.*?)<\/nav>/s)?.[1];
    for (const destination of paths) {
      expect(nav).toContain(`href="${destination}"`);
    }
    expect(nav).toContain(`href="${path}" aria-current="page"`);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html).toContain('lang="nl"');
  }
  expect(get("/unknown").status).toBe(404);
});

test("ISC-45 public example and privacy boundaries", async () => {
  const [home, privacy, terms] = await Promise.all(paths.map(path => get(path).text()));
  expect(home).toContain("Voorbeeld met verzonnen afspraken");
  expect(privacy).toContain("Iedereen met de schermlink");
  expect(privacy).toContain("https://myaccount.google.com/connections");
  expect(terms).toContain("Gebruiksvoorwaarden");
  for (const html of [home, privacy, terms]) {
    expect(html).not.toMatch(/<script|<iframe|<form|\bsrc=|url\(|@gmail|drive\.google|usercontent\.google|\.bundle|\.bin\b/i);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      const url = new URL(href, origin);
      if (url.origin === origin) expect(paths).toContain(url.pathname);
      else expect(["https://developers.google.com", "https://myaccount.google.com", "https://www.cloudflare.com"]).toContain(url.origin);
    }
  }
  for (const path of ["/publisher.json", "/.env", "/nas", "/firmware", "/src/index.ts"]) {
    expect(get(path).status).toBe(404);
  }
});
