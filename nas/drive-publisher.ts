import { stat } from "node:fs/promises";
import { driveScope } from "./calendar-setup";

const google = "https://www.googleapis.com";
const mediaType = "application/octet-stream";
const expectedBytes = 288256;
export const fileIdPattern = /^[A-Za-z0-9_-]{10,100}$/;
export type Destination = "synthetic" | "calendar";
const destinations = {
  synthetic: { name: "DailyMum synthetic bundle.bin", marker: "synthetic-v1" },
  calendar: { name: "DailyMum display bundle.bin", marker: "approved-calendar-v1" },
};

export async function assertPrivateToken(path: string) {
  const details = await stat(path);
  if (!details.isFile() || (details.mode & 0o077)) throw new Error("Token must be a private regular file");
}

export async function refreshAccessToken(path: string, expectedScope: string, fetcher: typeof fetch, signal?: AbortSignal) {
  await assertPrivateToken(path);
  const credential = await Bun.file(path).json();
  if (credential.type !== "authorized_user" || !Array.isArray(credential.scopes) ||
      credential.scopes.length !== 1 || credential.scopes[0] !== expectedScope ||
      ![credential.client_id, credential.client_secret, credential.refresh_token].every(v => typeof v === "string" && v.length)) {
    throw new Error("Expected a separate OAuth grant for the configured scope");
  }
  const timeout = AbortSignal.timeout(15000);
  const refreshed = await fetcher("https://oauth2.googleapis.com/token", {
    method: "POST", redirect: "error", signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    body: new URLSearchParams({ client_id: credential.client_id, client_secret: credential.client_secret,
      refresh_token: credential.refresh_token, grant_type: "refresh_token" }),
  });
  if (!refreshed.ok) throw new Error(`OAuth token refresh failed (HTTP ${refreshed.status})`);
  const { access_token: bearer, scope } = await refreshed.json();
  if (typeof bearer !== "string" || !bearer || (scope && scope !== expectedScope)) throw new Error("Unexpected OAuth grant");
  return bearer;
}

export async function driveClient(path: string, destination: Destination, calendarBinding: string | undefined, fetcher: typeof fetch = fetch) {
  const { marker, name } = destinations[destination];
  if ((destination === "calendar") !== (calendarBinding !== undefined)) throw new Error("Missing destination binding");
  const appProperties = { dailymum: marker, calendarBinding };
  const matchesProperties = (properties: typeof appProperties | undefined) =>
    properties?.dailymum === marker && properties.calendarBinding === calendarBinding;
  const bearer = await refreshAccessToken(path, driveScope, fetcher);

  async function request(route: string, init?: RequestInit, allowMissing = false) {
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${bearer}`);
    const response = await fetcher(`${google}${route}`, {
      ...init, headers, redirect: "error", signal: AbortSignal.timeout(30000),
    });
    if (!response.ok && !(allowMissing && response.status === 404)) throw new Error(`Drive request failed (HTTP ${response.status})`);
    return response;
  }

  return {
    async reserveId(): Promise<string> {
      const { ids } = await (await request("/drive/v3/files/generateIds?count=1&space=drive&type=files")).json();
      if (!Array.isArray(ids) || ids.length !== 1 || typeof ids[0] !== "string" || !fileIdPattern.test(ids[0])) {
        throw new Error("Drive did not reserve one file ID");
      }
      return ids[0];
    },

    async ensureFile(id: string) {
      if (!fileIdPattern.test(id)) throw new Error("Invalid reserved Drive file ID");
      const fields = "id,mimeType,appProperties";
      const previous = await request(`/drive/v3/files/${id}?fields=${fields}`, undefined, true);
      const response = previous.ok ? previous : await request(`/drive/v3/files?fields=${fields}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, name, mimeType: mediaType, appProperties }),
      });
      const created = await response.json();
      if (created.id !== id || created.mimeType !== mediaType || !matchesProperties(created.appProperties)) {
        throw new Error("Drive file creation did not return the expected identity");
      }
    },

    async publish(id: string, bundle: Buffer, beforeUpload: () => Promise<void>) {
      if (!fileIdPattern.test(id) || bundle.length !== expectedBytes || bundle.toString("ascii", 0, 8) !== "DMUMEP01") {
        throw new Error("Invalid publish input");
      }
      const route = `/drive/v3/files/${id}`;
      const info = await (await request(`${route}?fields=id,mimeType,trashed,ownedByMe,isAppAuthorized,capabilities(canEdit),appProperties`)).json();
      if (info.id !== id || info.mimeType !== mediaType || info.trashed !== false ||
          info.ownedByMe !== true || info.isAppAuthorized !== true || info.capabilities?.canEdit !== true ||
          !matchesProperties(info.appProperties)) throw new Error("Unapproved Drive output file");
      if (destination === "calendar") {
        const access = await (await request(`${route}/permissions?fields=nextPageToken,permissions(type,role,allowFileDiscovery)`)).json();
        if (access.nextPageToken || !Array.isArray(access.permissions) ||
            !access.permissions.some(p => p.type === "user" && p.role === "owner") ||
            access.permissions.some(p => !(p.type === "user" && p.role === "owner") &&
              !(p.type === "anyone" && p.role === "reader" && p.allowFileDiscovery === false))) {
          throw new Error("Calendar destination access exceeds the disclosure approval");
        }
      }

      await beforeUpload();
      const update = await request(`/upload${route}?uploadType=media&fields=id,size`, {
        method: "PATCH", headers: { "Content-Type": mediaType }, body: bundle,
      });
      const updated = await update.json();
      if (updated.id !== id || Number(updated.size) !== expectedBytes) throw new Error("Drive acknowledged unexpected media");

      const readback = await request(`${route}?alt=media`);
      if (!readback.body) throw new Error("Drive readback contained no bytes");
      const reader = readback.body.getReader();
      let offset = 0;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          if (offset + value.length > bundle.length ||
              !bundle.subarray(offset, offset + value.length).equals(value)) throw new Error("Drive readback does not match the edition");
          offset += value.length;
        }
        if (offset !== bundle.length) throw new Error("Drive readback is incomplete");
      } finally {
        await reader.cancel().catch(() => {});
      }
    },
  };
}
