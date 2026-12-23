import { api } from "./api.js";

const $ = selector => document.querySelector(selector);
const form = $("#search");
const cards = $("#cards");
const detail = $("#detail");
const exploreTitle = $("#headline").textContent;
const exploreSubtitle = $(".hero p").textContent;
let trails = [];
let saved = [];
let savedOnly = false;
let query = "";
let searchNumber = 0;
let saving = false;
let loadFailed = false;
let activeTrail;

async function loadTrails() {
  const current = ++searchNumber;
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (value.trim()) params.set(key, value.trim());
  }
  query = params.get("q") || "";
  cards.setAttribute("aria-busy", "true");
  try {
    const data = await api("/api/trails" + (params.size ? "?" + params : ""));
    // A slow earlier search must never replace a newer result.
    if (current !== searchNumber) return;
    trails = data.trails;
    loadFailed = false;
  } catch {
    if (current !== searchNumber) return;
    loadFailed = true;
    trails = [];
  }
  cards.setAttribute("aria-busy", "false");
  render();
}

async function restoreSaved() {
  try {
    const data = await api("/api/saved");
    saved = data.saved;
    return true;
  } catch {
    showError("Cannot load saved trails. Refresh to try again.");
    return false;
  }
}

function showError(message) {
  const error = detail.open ? $("#detail .error") : $(".results .error");
  error.textContent = message;
  error.hidden = !message;
}

function updateSaveButton(button, trail) {
  const marked = saved.includes(trail.id);
  button.setAttribute("aria-pressed", marked);
  button.setAttribute("aria-label", "Save " + trail.name);
  button.title = marked ? "Remove from saved" : "Save trail";
  button.disabled = saving;
  const label = button.querySelector("span");
  if (label) label.textContent = marked ? "Remove from saved" : "Save trail";
  button.onclick = () => toggleSaved(trail);
}

async function toggleSaved(trail) {
  if (saving) return;
  showError("");
  saving = true;
  document.querySelectorAll(".save").forEach(button => button.disabled = true);
  try {
    const method = saved.includes(trail.id) ? "DELETE" : "PUT";
    const data = await api("/api/saved/" + trail.id, method);
    saved = data.saved;
  } catch {
    showError("Could not update saved trails. Please try again.");
  } finally {
    saving = false;
    render();
    if (detail.open) updateSaveButton($("#detail .save"), activeTrail);
  }
}

function openTrail(trail, card) {
  activeTrail = trail;
  $("#detail .cover").src = card.querySelector("img").src;
  $("#trail-name").textContent = trail.name;
  $("#detail .park").textContent = trail.park + " National Park, " + trail.state;
  $("#detail .facts").replaceWith(card.querySelector(".facts").cloneNode(true));
  const gain = document.createElement("span");
  gain.textContent = trail.gain.toLocaleString("en-US") + " ft gain";
  $("#detail .facts").append(gain);
  $("#detail .description").textContent = trail.description;
  $("#detail .error").hidden = true;
  updateSaveButton($("#detail .save"), trail);
  detail.showModal();
}

function createCard(trail) {
  const card = $("#card").content.firstElementChild.cloneNode(true);
  const find = selector => card.querySelector(selector);
  find("img").src = "/images/" + trail.id + ".webp";
  find(".open").textContent = trail.name;
  find(".open").onclick = () => openTrail(trail, card);
  find(".rating span").textContent = trail.rating;
  find(".rating").setAttribute("aria-label", trail.rating + " out of 5");
  find(".location span").textContent = trail.park + " National Park, " + trail.code;
  find(".level").textContent = trail.difficulty;
  find(".level").classList.add(trail.difficulty.toLowerCase());
  find(".length").textContent = trail.miles + " mi";
  find(".time").textContent = trail.time;
  updateSaveButton(find(".save"), trail);
  return card;
}

function render() {
  const results = savedOnly ? trails.filter(trail => saved.includes(trail.id)) : trails;
  $("#saved-count").hidden = !saved.length;
  $("#saved-count").textContent = saved.length;
  $("#heading").textContent = savedOnly ? "Saved trails" : query ? "Search results" : "Explore trails";
  $("#count").textContent = results.length;
  cards.replaceChildren(...results.map(createCard));

  let filtered = Boolean(query);
  for (const select of document.querySelectorAll("select")) {
    select.parentElement.classList.toggle("active", Boolean(select.value));
    select.parentElement.querySelector("span").textContent = select.value
      ? select.selectedOptions[0].text : select.getAttribute("aria-label");
    if (select.value) filtered = true;
  }
  $(".filters-summary").hidden = !filtered;
  $("#summary").textContent = query ? "Results for “" + query + "”" : "Filters applied";
  $("#empty").hidden = results.length > 0;
  if (results.length) return;

  const noSaved = savedOnly && !saved.length;
  $("#empty h3").textContent = loadFailed ? "Couldn’t load trails" : noSaved ? "No saved trails yet" : "No trails found";
  $("#empty p").textContent = loadFailed ? "Check your connection and try again." :
    noSaved ? "Tap a bookmark on any trail to save it here." : "Try a different park or clear the filters.";
  $("#empty button").textContent = loadFailed ? "Retry" : noSaved ? "Explore trails" : "Clear search and filters";
  $("#empty button").onclick = loadFailed ? loadTrails : noSaved ? () => location.hash = "explore" : resetSearch;
}

function resetSearch() {
  form.reset();
  return loadTrails();
}

async function navigate() {
  savedOnly = location.hash === "#saved";
  const selected = savedOnly ? "#nav-saved" : "#nav-explore";
  $("nav [aria-current]")?.removeAttribute("aria-current");
  $(selected).setAttribute("aria-current", "page");
  $("#headline").textContent = savedOnly ? "Your saved trails" : exploreTitle;
  $(".hero p").textContent = savedOnly ? "Your bookmarked hikes are linked to this browser." : exploreSubtitle;
  await resetSearch();
}

form.onsubmit = event => {
  event.preventDefault();
  loadTrails();
};
form.elements.q.oninput = () => {
  if (!form.elements.q.value && query) loadTrails();
};
document.querySelectorAll("select").forEach(select => select.onchange = loadTrails);
$("#clear").onclick = resetSearch;
window.onhashchange = navigate;

for (const mode of ["grid", "list"]) {
  $("#" + mode).onclick = () => {
    cards.classList.toggle("list", mode === "list");
    $("#list").setAttribute("aria-pressed", mode === "list");
    $("#grid").setAttribute("aria-pressed", mode === "grid");
  };
}

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
}
$("#learn").onclick = $("#guide").onclick = () => $("#instructions").showModal();

await restoreSaved();
navigate();
