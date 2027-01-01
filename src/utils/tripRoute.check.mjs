import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isCurrent, readSaved, readShare, route, shareParam } from "./tripRoute.js";

const data = JSON.parse(readFileSync(new URL("../trips/europe.json", import.meta.url), "utf8"));
const { cities } = data;

// the owner's example: Madrid, Barcelona, Nice, Venice
const legs = [["madrid", "barcelona"], ["barcelona", "niza"], ["niza", "venecia"]].map(([a, b]) => route(data, a, b));
assert.equal(legs.reduce((sum, r) => sum + r.minutes, 0), 19 * 60 + 42);
assert.equal(["madrid", "barcelona", "niza", "venecia"].reduce((sum, c) => sum + cities[c].nights, 0), 10);

// a pair without a direct leg goes through other cities, never through snow
for (const a of Object.keys(cities))
  for (const b of Object.keys(cities).filter((c) => c !== a)) {
    const r = route(data, a, b);
    assert.ok(r, `${a} to ${b}`);
    assert.equal(r.steps.at(-1).to, b);
    assert.ok(r.via.every((c) => !cities[c].snow), `${a} to ${b} passes through snow`);
  }

const stops = [{ c: "madrid", n: 2 }, { c: "barcelona", n: 3 }];
assert.equal(shareParam(stops), "madrid-2.barcelona-3");
assert.deepEqual(readShare("madrid-2.barcelona-3", cities), stops);
assert.deepEqual(readShare("atlantis-2.madrid-99.barcelona-0.madrid-1.constructor-2", cities), [{ c: "madrid", n: 14 }, { c: "barcelona", n: 1 }]);
assert.deepEqual(readShare("", cities), []);
assert.deepEqual(readShare(null, cities), []);

const saved = { when: "summer", stops, fixed: true };
assert.deepEqual(readSaved(JSON.stringify(saved), cities), saved);
for (const bad of [null, "x", "{}", '{"stops":[]}', JSON.stringify({ ...saved, stops: [{ c: "atlantis", n: 1 }] }), JSON.stringify({ ...saved, stops: [{ c: "madrid", n: 99 }] })])
  assert.deepEqual(readSaved(bad, cities), { when: "winter", stops: [], fixed: false });

assert.ok(isCurrent({ validUntil: "2027-12-10" }, "2027-12-10"));
assert.ok(!isCurrent({ validUntil: "2027-12-10" }, "2027-12-11"));
console.log("tripRoute ok");
