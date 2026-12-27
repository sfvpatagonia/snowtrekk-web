// node src/components/search/search.check.mjs [guide.json]  -> "ok"
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildIndex, distance, search } from "./search.js";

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
