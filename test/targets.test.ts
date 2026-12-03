// Phase 5 of docs/EXPANSION_PLAN.md: the resource targets, measured over plans for every path's usual majors at the three
// Rutgers campuses (scripts/targets.ts). Run: node --experimental-strip-types --test test/targets.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadDataset } from "../src/engine/load.ts";
import { measure, TARGETS } from "../scripts/targets.ts";

const m = measure(loadDataset(join(dirname(fileURLToPath(import.meta.url)), "..", "data")));

test(`every path has at least ${TARGETS.ownPerPath} opportunity resources of its own`, () => {
  const short = Object.entries(m.own).filter(([, n]) => n < TARGETS.ownPerPath);
  assert.deepEqual(short, []);
});

test(`at least ${100 * TARGETS.oppThreeCards}% of opportunity steps show 3 or more cards`, () => {
  assert.ok(m.oppThreeCards >= TARGETS.oppThreeCards, `${(100 * m.oppThreeCards).toFixed(1)}%`);
});

test(`under ${100 * TARGETS.genericOnlyMax}% of opportunity steps show only general cards`, () => {
  assert.ok(m.genericOnly < TARGETS.genericOnlyMax, `${(100 * m.genericOnly).toFixed(1)}%`);
});

test(`at least ${100 * TARGETS.howtoTwoCards}% of how-to steps show 2 or more cards`, () => {
  assert.ok(m.howtoTwoCards >= TARGETS.howtoTwoCards, `${(100 * m.howtoTwoCards).toFixed(1)}%`);
});

test("every area has events in both semesters", () => {
  for (const [a, e] of Object.entries(m.events)) {
    assert.ok(e.fall >= TARGETS.eventsPerAreaSeason, `${a} fall`);
    assert.ok(e.spring >= TARGETS.eventsPerAreaSeason, `${a} spring`);
  }
});
