import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { searchTrails, trails } from "../src/trails.js";

const search = params => searchTrails(new URLSearchParams(params));

test("each trail has a unique ID and a local illustration", () => {
  assert.equal(new Set(trails.map(t => t.id)).size, trails.length);
  for (const { id } of trails) {
    assert.ok(existsSync(new URL("../public/images/" + id + ".webp", import.meta.url)));
  }
  assert.deepEqual(search({}).trails, trails);
});

test("search understands a trail, a park, a state or its abbreviation", () => {
  for (const q of ["Angels", " zION ", "utah", "UT"]) {
    assert.ok(search({ q }).trails.some(t => t.id === "angels-landing"));
  }
  assert.deepEqual(search({ q: "no such hike" }).trails, []);
});

test("the Worker combines all filters", () => {
  assert.deepEqual(search({ q: "Utah", difficulty: "Hard", distance: "long" })
    .trails.map(t => t.id), ["angels-landing"]);
  assert.deepEqual(search({ q: "Utah", difficulty: "Easy" }).trails, []);
  assert.ok(search({ distance: "short" }).trails.every(t => t.miles < 3));
});

test("unsupported filters and long queries return an error", () => {
  for (const bad of [{ difficulty: "flat" }, { distance: "constructor" }, { q: "x".repeat(81) }]) {
    assert.ok(search(bad).error);
  }
});
