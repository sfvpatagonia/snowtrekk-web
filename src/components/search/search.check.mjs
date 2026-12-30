// node src/components/search/search.check.mjs [guide.json]  -> "ok"
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildIndex, distance, search, townRuns } from "./search.js";

const area = (name, country, regions = []) => ({ name, Country: { id: country, name: country }, regions: regions.map((r) => ({ name: r })) });
const dest = (id, name, a, extra) => ({ id, name, isVisible: true, cityDestination: [{ name, Area: a }], ...extra });
const colorado = area("Colorado", "United States", ["Rocky Mountains"]);
const guide = [
  dest("v", "Vail", colorado),
  dest("b", "Breckenridge", colorado),
  dest("a", "Aspen", colorado),
  dest("f", "Frisco", colorado),
  dest("e", "El Colorado", area("Metropolitana", "Chile")),
  dest("c", "Chamonix", area("Haute-Savoie", "France")),
  dest("s", "San Carlos de Bariloche", area("Río Negro", "Argentina", ["Patagonia, Argentina"])),
  dest("h", "El Chaltén", area("Santa Cruz", "Argentina", ["Patagonia, Argentina"])),
  dest("x", "Hidden", colorado, { isVisible: false }),
];
const passes = {
  season: "2026/27",
  passes: { epic: { name: "Epic Pass" }, ikon: { name: "Ikon Pass" } },
  destinations: [{ id: "v", pass: "epic" }, { id: "b", pass: "epic" }, { id: "a", pass: "ikon", maxDays: 7 }],
};
const index = buildIndex(guide, passes, { "United States": ["United States", "Estados Unidos"], France: ["France", "Francia"] });
const run = (q) => search(index, passes, q);
const names = (q) => run(q).blocks.map((b) => b.items.map((i) => i.name));

assert.equal(run("a"), null);
assert.deepEqual(names("colorado"), [["Breckenridge", "Vail"], ["Aspen"], ["Frisco"], ["El Colorado"]]);
assert.equal(run("colorado").title.count, 4);
assert.deepEqual(names("colorado usa"), names("colorado").slice(0, 3));
assert.deepEqual(names("Estados Unidos"), [["Aspen", "Breckenridge", "Frisco", "Vail"]]);
assert.equal(run("united states").title.count, 4);
assert.equal(run("brackenridge").single.name, "Breckenridge");
assert.equal(run("breckenridge colorado").single.name, "Breckenridge");
assert.equal(run("chamonix francia").single.name, "Chamonix");
assert.equal(run("barloche").single.name, "San Carlos de Bariloche");
assert.equal(run("chalten").single.name, "El Chaltén");
assert.equal(run("patagonia").title.name, "Patagonia");
assert.deepEqual(names("epic pass"), [["Breckenridge", "Vail"]]);
assert.deepEqual(names("epic colorado"), [["Breckenridge", "Vail"]]);
assert.equal(run("zzzz").total, 0);
assert.equal(distance("chamoni", "chamonix"), 1);
assert.equal(distance("vial", "vail"), 1);

// grouped by area, and each area by town
const many = [];
const place = (n, city, a, photo) => many.push(dest(`m${n}`, n, area(a, "Argentina"), { cityDestination: [{ name: city, Area: area(a, "Argentina") }], Images: photo ? [{ url: n }] : [] }));
for (const n of ["Bariloche", "Otto", "Tronador", "Catedral"]) place(n, "Bariloche", "Río Negro", n !== "Catedral");
for (const n of ["Bayo", "Angostura"]) place(n, "Angostura", "Neuquén", true);
place("Neuquen", "Neuquen Capital", "Neuquén", true);
for (let i = 0; i < 7; i++) place(`Solo ${i}`, `Solo ${i}`, `Zona ${i}`);
const big = buildIndex(many, passes, { Argentina: ["Argentina"] });
const all = search(big, passes, "argentina");
assert.equal(all.grouped, true);
assert.equal(all.title.areas, 9);
assert.deepEqual(all.blocks.map((b) => [b.heading.name ?? b.heading.key, b.count]), [["Río Negro", 4], ["Neuquén", 3], ["elsewhere", 7]]);
assert.equal(all.blocks.flatMap((b) => b.items).length, many.length);
const [bariloche] = townRuns(all.blocks[0].items);
assert.equal(bariloche.big, true);
assert.deepEqual(bariloche.cells.map((c) => c.item.name), ["Bariloche", "Otto", "Tronador", "Catedral"]);
assert.deepEqual(townRuns(all.blocks[1].items)[0].cells.map((c) => [c.item.name, c.town?.name]), [["Angostura", undefined], ["Bayo", "Angostura"], ["Neuquen", undefined]]);
const neuquen = search(big, passes, "neuquén");
assert.equal(neuquen.blocks[0].towns, true);
assert.equal(neuquen.title, undefined);
assert.equal(search(index, passes, "colorado").grouped, false);

// ski pass groups win over the areas, even in a long region of several states
const rocky = [];
for (let i = 0; i < 14; i++) rocky.push(dest(`r${i}`, `Peak ${i}`, area(i % 2 ? "Utah" : "Colorado", "United States", ["Rocky Mountains"])));
const rockyPasses = { ...passes, destinations: rocky.slice(0, 8).map((d) => ({ id: d.id, pass: "epic" })) };
const rockies = search(buildIndex(rocky, rockyPasses, {}), rockyPasses, "rocky mountains");
assert.equal(rockies.grouped, false);
assert.deepEqual(rockies.blocks.map((b) => b.heading.key), ["with", "also"]);

// joined areas, a country filled in, and the original names still found
const joined = buildIndex(
  [dest("l", "Bormio", area("Lombardy", "Italy")), dest("p", "Aprica", area("Lombardia", "Italy")), dest("k", "Alone", { name: "Salzburger" })],
  passes,
  {},
  { areaDisplay: { Lombardy: "Lombardia" }, countryFix: { Alone: "Austria" } },
);
assert.deepEqual(joined.map((i) => [i.name, i.area, i.country]), [["Alone", "Salzburger", "Austria"], ["Aprica", "Lombardia", "Italy"], ["Bormio", "Lombardia", "Italy"]]);
assert.equal(search(joined, passes, "lombardy").single.name, "Bormio");
assert.equal(search(joined, passes, "lombardia").total, 2);

// a long area never cuts a town in two
const cells = (runs) => runs.reduce((n, r) => n + r.cells.length, 0);
assert.equal(cells(townRuns(all.blocks[0].items, 2, true)), 4);
assert.equal(cells(townRuns(all.blocks[0].items, 2)), 2);

// the labels in Spanish and English are the ones of the data file
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
for (const lang of ["es", "en"]) {
  const kinds = read("../../placeKinds.json").labels;
  assert.deepEqual(read(`../../i18n/locales/${lang}.json`).search.kind, Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v[lang]])));
}

// optional: the real guide, printed to compare by eye
if (process.argv[2]) {
  const json = (p) => JSON.parse(readFileSync(p, "utf8"));
  const here = new URL("../../", import.meta.url);
  const es = json(new URL("i18n/locales/es.json", here)).countries;
  const real = buildIndex(json(process.argv[2]).body.destinations, json(new URL("skiPasses.json", here)), Object.fromEntries(Object.entries(es).map(([en, x]) => [en, [en, x]])));
  const skiPasses = json(new URL("skiPasses.json", here));
  for (const q of ["andorra", "Italia", "Italy", "suiza", "bariloche", "chalten", "las le", "brackenridge", "breckenridge colorado", "chamoni", "zermat", "colorado", "colorado usa", "epic pass", "ikon pass", "epic colorado", "encamp", "mendoza", "patagonia", "alpes", "le", "qqqqqq"]) {
    const r = search(real, skiPasses, q);
    const items = r.blocks.map((b) => `${b.heading ? `[${b.heading.key} ${b.heading.name ?? b.heading.pass ?? ""}] ` : ""}${b.items.slice(0, 12).map((i) => i.name).join(", ")}${b.items.length > 12 ? "…" : ""}`);
    console.log(`${q} → ${r.total}${r.title ? ` «${r.title.name ?? r.title.country ?? r.title.names} ${r.title.count ?? ""}»` : ""}${r.single ? ` single ${r.single.name}` : ""} ${items.join(" | ")}`);
  }
}
console.log("ok");
