// node src/pages/demoLasLenas/logic.check.mjs
import assert from "node:assert/strict";
import { FILTERS, findDuplicates, merge, seedClients, toCsv, STORES } from "./logic.js";

const today = new Date(2026, 11, 28);
const who = (events) => ({ events });
const only = (key, events) => FILTERS[key].test(who(events), today);

assert.ok(only("upcoming", [{ type: "planned", date: "2027-01-04" }]));
assert.ok(!only("upcoming", [{ type: "planned", date: "2027-01-05" }]));
assert.ok(!only("upcoming", [{ type: "planned", date: "2026-12-28" }]));
assert.ok(only("now", [{ type: "planned", date: "2026-12-26", end: "2026-12-28" }]));
assert.ok(!only("now", [{ type: "planned", date: "2026-12-20", end: "2026-12-27" }]));
assert.ok(only("returned", [{ type: "visited", date: "2025-07-01" }, { type: "returned", date: "2026-07-01" }]));
assert.ok(!only("returned", [{ type: "visited", date: "2026-07-01" }, { type: "visited", date: "2026-08-01" }]));
assert.ok(only("lapsed", [{ type: "visited", date: "2025-07-01" }]));
assert.ok(!only("lapsed", [{ type: "visited", date: "2025-07-01" }, { type: "visited", date: "2026-06-01" }]));
assert.ok(!only("lapsed", [{ type: "visited", date: "2025-07-01" }, { type: "visited", date: "2026-12-01" }]));
assert.ok(!only("lapsed", [{ type: "visited", date: "2026-07-01" }]));
// during a season, the latest finished one is last year's
assert.ok(!FILTERS.lapsed.test(who([{ type: "visited", date: "2025-07-01" }]), new Date(2026, 6, 15)));

const clients = seedClients(today);
assert.equal(clients.length, 40);
assert.deepEqual(clients, seedClients(today));
assert.ok(clients.every((c) => c.email.endsWith("@example.com")));
for (const key of Object.keys(FILTERS)) assert.ok(clients.some((c) => FILTERS[key].test(c, today)), key);
const pairs = findDuplicates(clients);
assert.deepEqual(pairs.map((p) => p.why.join()).sort(), ["mismo correo", "mismo nombre", "mismo teléfono"]);

const { a, b } = pairs[0];
const merged = merge(a, b, { name: "b" });
assert.equal(merged.name, b.name);
assert.equal(merged.email, a.email);
assert.equal(merged.events.length, a.events.length + b.events.length);

for (const bad of ["=1+1", "+1", "-1", "@x"]) assert.ok(toCsv([{ ...a, name: bad }]).includes(`"'${bad}"`), bad);
assert.ok(!STORES.clients.valid({}) && !STORES.clients.valid([null]) && STORES.clients.valid(clients));
assert.ok(!STORES.mountain.valid({ slopes: [], hazards: [], log: [] }) && STORES.mountain.valid(STORES.mountain.seed(today)));
console.log("logic ok");

const { setWork, setOpen, seedMountain } = await import("./logic.js");
const slope = (m, id) => m.slopes.find((s) => s.id === id);
let m = seedMountain(today);
m = setWork(m, "venus", "winch", "Máquina 2", 1);
assert.equal(slope(m, "venus").open, false, "the winch closes an open slope");
assert.equal(setOpen(m, "venus", true, 2), m, "cannot open with the winch on");
m = setWork(m, "venus", "working", "Máquina 2", 3);
assert.equal(setOpen(m, "venus", true, 4), m, "cannot open while working");
m = setWork(m, "venus", "done", "Máquina 2", 5);
assert.equal(slope(m, "venus").open, false, "done does not open");
m = setOpen(m, "venus", true, 6);
assert.equal(slope(m, "venus").open, true);
assert.deepEqual(m.log.slice(-4).map((e) => e.what), ["winch", "working", "done", "open"]);
console.log("mountain ok");
