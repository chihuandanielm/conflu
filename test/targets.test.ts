// Phase 5 of docs/EXPANSION_PLAN.md: the resource targets, measured over plans for every path's usual majors at each
// Rutgers campus that offers them (scripts/targets.ts). The data must stay at or above FLOORS; TARGETS are the goals
// (docs/EXPANSION_PLAN.md says which are met). Run: node --experimental-strip-types --test test/targets.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadDataset } from "../src/engine/load.ts";
import { measure, FLOORS, TARGETS } from "../scripts/targets.ts";

const m = measure(loadDataset(join(dirname(fileURLToPath(import.meta.url)), "..", "data")));
const pct = (x: number) => `${(100 * x).toFixed(1)}%`;

test("floors never sit above the targets", () => {
  assert.ok(FLOORS.ownPerPath <= TARGETS.ownPerPath && FLOORS.oppThreeCards <= TARGETS.oppThreeCards && FLOORS.genericOnlyMax >= TARGETS.genericOnlyMax
    && FLOORS.howtoTwoCards <= TARGETS.howtoTwoCards && FLOORS.eventsPerAreaSeason <= TARGETS.eventsPerAreaSeason);
});

test(`every path has at least ${FLOORS.ownPerPath} opportunity resources of its own (target ${TARGETS.ownPerPath})`, () => {
  assert.deepEqual(Object.entries(m.own).filter(([, n]) => n < FLOORS.ownPerPath), []);
});

test(`at least ${pct(FLOORS.oppThreeCards)} of opportunity steps show 3 or more cards (target ${pct(TARGETS.oppThreeCards)})`, () => {
  assert.ok(m.oppThreeCards >= FLOORS.oppThreeCards, pct(m.oppThreeCards));
});

test(`at most ${pct(FLOORS.genericOnlyMax)} of opportunity steps show only general cards (target under ${pct(TARGETS.genericOnlyMax)})`, () => {
  assert.ok(m.genericOnly <= FLOORS.genericOnlyMax, pct(m.genericOnly));
});

test(`at least ${pct(FLOORS.howtoTwoCards)} of how-to steps show 2 or more cards or guides`, () => {
  assert.ok(m.howtoTwoCards >= FLOORS.howtoTwoCards, pct(m.howtoTwoCards));
});

test("every area has events in both semesters", () => {
  for (const [a, e] of Object.entries(m.events)) {
    assert.ok(e.fall >= FLOORS.eventsPerAreaSeason, `${a} fall`);
    assert.ok(e.spring >= FLOORS.eventsPerAreaSeason, `${a} spring`);
  }
});
