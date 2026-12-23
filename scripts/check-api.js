// Start npm run dev in another terminal first. Use only a local test session.
import assert from "node:assert/strict";

const base = "http://127.0.0.1:8787";
let cookie = "";

async function request(path, method = "GET", status = 200) {
  const response = await fetch(base + path, {
    method,
    headers: cookie ? { Cookie: cookie } : {}
  });
  console.log(method, path, response.status);
  assert.equal(response.status, status);
  const newCookie = response.headers.get("set-cookie");
  if (newCookie) cookie = newCookie.split(";")[0];
  return response.json();
}

const results = await request("/api/trails?q=zion");
assert.equal(results.trails[0].id, "angels-landing");
await request("/api/trails?distance=unknown", "GET", 400);
await request("/api/trails", "POST", 405);
await request("/api/no-such-route", "GET", 404);
await request("/api/saved/unknown", "PUT", 404);

const path = "/api/saved/angels-landing";
assert.deepEqual((await request("/api/saved")).saved, []);
await request(path, "PUT");
assert.ok(cookie);
await request(path, "PUT");
assert.deepEqual((await request("/api/saved")).saved, ["angels-landing"]);

// Another visitor without our cookie should see an empty list.
const other = await fetch(base + "/api/saved");
assert.deepEqual((await other.json()).saved, []);

await request(path, "DELETE");
assert.deepEqual((await request("/api/saved")).saved, []);
console.log("API checks passed.");
