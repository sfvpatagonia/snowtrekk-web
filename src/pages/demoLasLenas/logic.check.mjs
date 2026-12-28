// node src/pages/demoLasLenas/logic.check.mjs
import assert from "node:assert/strict";
import { FILTERS, findDuplicates, followUp, merge, seedClients, toCsv, STORES } from "./logic.js";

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
// next visit against latest event
const says = (events) => followUp(who(events), today);
const visited = { type: "visited", date: "2026-07-07" };
assert.equal(says([visited, { type: "planned", date: "2027-01-02" }]), "Próxima visita: 02/01/2027");
assert.equal(says([{ type: "returned", date: "2026-07-07" }]), "Volvió: 07/07/2026");
assert.equal(says([visited, { type: "planned", date: "2026-08-01", end: "2026-08-05" }]), "Vino: 07/07/2026", "an ended stay is not a next visit");
assert.equal(says([{ type: "planned", date: "2026-12-27", end: "2026-12-30" }]), "Está ahora, hasta el 30/12/2026");
assert.equal(says([]), "");

// full stories
const story = ["signup", "planned", "visited", "contacted", "returned", "planned"];
const full = clients.slice(0, 37).filter((c) => c.events.map((e) => e.type).join() === story.join());
assert.equal(full.length, 6);
for (const c of full) {
  assert.ok(c.events.every((e) => e.note), "notes");
  assert.deepEqual(c.events.map((e) => e.date), c.events.map((e) => e.date).sort(), "in order");
  assert.ok(followUp(c, today).startsWith("Próxima visita"), c.name);
}
// the sample data works on any day of the year
for (let month = 0; month < 12; month++) {
  const day = new Date(2027, month, 15);
  const all = seedClients(day);
  assert.ok(STORES.clients.valid(all));
  for (const key of Object.keys(FILTERS)) assert.ok(all.some((c) => FILTERS[key].test(c, day)), `${key} ${month}`);
}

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
// wrong types are thrown away instead of reaching the screen
const [one] = clients;
for (const bad of [{ origin: {} }, { email: 5 }, { level: "constructor" }, { events: [{ type: {}, date: "2026-07-07" }] }, { events: [{ type: "visited", date: "x" }] }])
  assert.ok(!STORES.clients.valid([{ ...one, ...bad }]), JSON.stringify(bad));
const mountain = STORES.mountain.seed(today);
assert.ok(!STORES.mountain.valid({ ...mountain, slopes: mountain.slopes.map((s) => ({ ...s, work: "x" })) }));
assert.ok(!STORES.mountain.valid({ ...mountain, hazards: [{ type: {} }] }));
// a big registry is answered quickly
const many = Array.from({ length: 5000 }, (_, i) => ({ ...one, id: `n${i}`, name: `N ${i}`, email: `n${i}@example.com`, phone: "" }));
let started = Date.now();
assert.equal(findDuplicates(many).length, 0);
assert.equal(findDuplicates(many.map((c) => ({ ...c, name: "Same" }))).length, 200);
assert.ok(Date.now() - started < 5000, "duplicates too slow");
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
