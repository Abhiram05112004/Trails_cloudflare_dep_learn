// All URLs are relative so this same code works locally and on workers.dev.
const history = [];
const inspector = document.querySelector("#inspector");
const status = document.querySelector("#status");

export async function api(path, method = "GET") {
  const start = performance.now();
  const entry = { path, method, status: "Offline" };
  try {
    const response = await fetch(path, { method });
    entry.status = response.status;
    entry.body = await response.json();
    if (!response.ok) throw new Error(entry.body.error || "Request failed.");
    return entry.body;
  } catch (error) {
    entry.error = error.message;
    throw error;
  } finally {
    entry.ms = Math.round(performance.now() - start);
    history.unshift(entry);
    if (history.length > 20) history.pop();
    status.textContent = entry.error ? "API error" : "API online";
    status.className = entry.error ? "offline" : "online";
    if (inspector.open) showHistory();
  }
}

function showHistory() {
  const log = document.querySelector("#log");
  log.replaceChildren();
  if (!history.length) {
    log.textContent = "Waiting for a response…";
    return;
  }
  for (const entry of history) {
    const button = document.createElement("button");
    const name = document.createElement("span");
    name.textContent = entry.method + " " + entry.path;
    const result = document.createElement("span");
    result.textContent = entry.status + " · " + entry.ms + " ms";
    button.append(name, result);
    button.onclick = () => {
      for (const row of log.children) row.setAttribute("aria-pressed", row === button);
      const raw = document.querySelector("#raw");
      raw.href = entry.path;
      raw.hidden = entry.method !== "GET";
      document.querySelector("#json").textContent = JSON.stringify(entry.body ?? { error: entry.error }, null, 2);
      document.querySelector("#json").scrollTop = 0;
      document.querySelector("#explanation").textContent = entry.error
        ? "The request failed. Check the response below."
        : entry.method === "PUT" ? "PUT adds this trail to your browser’s saved list on the server."
        : entry.method === "DELETE" ? "DELETE removes this trail from your saved list on the server."
        : entry.path === "/api/saved" ? "GET reads your saved IDs. Your browser sends its session cookie automatically."
        : "GET asks the Worker for trails. It applies any filters in the URL and returns the matching records as JSON.";
    };
    log.append(button);
  }
  log.firstElementChild.click();
  log.scrollTop = 0;
}

document.querySelector("#inspect").onclick = () => {
  showHistory();
  inspector.showModal();
};
