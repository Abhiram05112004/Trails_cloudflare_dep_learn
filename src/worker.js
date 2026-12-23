import { DurableObject } from "cloudflare:workers";
import { searchTrails, trails } from "./trails.js";

// Each anonymous browser gets its own small, persistent set of trail IDs.
// Synchronous storage operations in one object keep concurrent updates together.
export class Bookmarks extends DurableObject {
  list() {
    return this.ctx.storage.kv.get("ids") ?? [];
  }

  update(id, add) {
    const ids = new Set(this.list());
    if (add) ids.add(id);
    else ids.delete(id);

    if (ids.size) this.ctx.storage.kv.put("ids", [...ids]);
    else this.ctx.storage.kv.delete("ids");
    return [...ids];
  }
}

function json(data, status = 200, headers = {}) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers }
  });
}

function wrongMethod(allowed) {
  return json({ error: "Method not allowed." }, 405, { Allow: allowed });
}

async function savedTrails(request, env, id) {
  const method = request.method;
  if (!id && method !== "GET") return wrongMethod("GET");
  if (id && !trails.some(trail => trail.id === id)) {
    return json({ error: "Unknown trail." }, 404);
  }
  if (id && method !== "PUT" && method !== "DELETE") return wrongMethod("PUT, DELETE");

  // The cookie is a random lookup key. Never put it in a JSON response.
  const cookie = request.headers.get("Cookie") || "";
  const key = cookie.match(/(?:^|;\s*)trail_session=([a-f0-9]{32})(?:;|$)/)?.[1];
  if (!key && method !== "PUT") return json({ saved: [] });

  const session = key || crypto.randomUUID().replaceAll("-", "");
  const store = env.BOOKMARKS.getByName(session);
  const saved = id ? await store.update(id, method === "PUT") : await store.list();

  const headers = {};
  if (!key) {
    const secure = request.url.startsWith("https:") ? "; Secure" : "";
    headers["Set-Cookie"] = `trail_session=${session}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`;
  }
  return json({ saved }, 200, headers);
}

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    try {
      if (pathname === "/api/trails") {
        if (request.method !== "GET") return wrongMethod("GET");
        const result = searchTrails(searchParams);
        return json(result, result.error ? 400 : 200);
      }

      const match = pathname.match(/^\/api\/saved(?:\/([^/]+))?$/);
      if (match) return await savedTrails(request, env, match[1]);

      return json({ error: "API route not found." }, 404);
    } catch (error) {
      console.error(error);
      return json({ error: "The server could not complete this request." }, 500);
    }
  }
};
