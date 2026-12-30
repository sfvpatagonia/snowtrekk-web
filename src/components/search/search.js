// Destination search. Pure logic (no React, no imports): `node search.check.mjs` covers it.

export const normalize = (text) =>
  (text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const STOP = new Set(["ski", "en", "de", "in", "the"]);
const PASS_WORDS = new Set(["epic", "ikon"]);
const ALIASES = [
  [/\b(ee uu|eeuu|usa|us)\b/g, "estados unidos"],
  [/\buk\b/g, "reino unido"],
];
const byName = (a, b) => a.name.localeCompare(b.name);
// a city and the destination that is its town do not always share the spelling
const SAME_TOWN = { "neuquen capital": "neuquen", calafate: "el calafate" };
const townKey = (name) => SAME_TOWN[normalize(name)] ?? normalize(name);
const unique = (list) => [...new Set(list.filter(Boolean))];

// countryNames: { "France": ["France", "Francia"] }
// fixes: areaDisplay joins areas that are one place; countryFix fills in a missing country
export function buildIndex(destinations, passes, countryNames = {}, { areaDisplay = {}, countryFix = {} } = {}) {
  // a destination's own area only carries the country id
  const countries = new Map();
  for (const d of destinations)
    for (const city of d.cityDestination ?? [])
      if (city.Area?.Country) countries.set(city.Area.Country.id, city.Area.Country.name);
  const passOf = new Map(passes.destinations.map((p) => [p.id, p]));

  return destinations
    .filter((d) => d.isVisible)
    .map((d) => {
      const cities = d.cityDestination ?? [];
      const areas = [...cities.map((c) => c.Area), d.Area].filter(Boolean);
      const countryOfArea = (a) => a.Country?.name ?? countries.get(a.idCountry);
      const country =
        cities.map((c) => c.Area && countryOfArea(c.Area)).find(Boolean) ??
        (d.Area && countryOfArea(d.Area)) ??
        d.Region?.Country?.name ??
        countryFix[d.name.trim()];
      const area = areas[0]?.name;
      const shownArea = areaDisplay[area?.trim()] ?? area;
      const item = {
        id: d.id,
        name: d.name,
        photo: d.Images?.[0]?.url,
        area: shownArea,
        cityKey: townKey(cities[0]?.name),
        townKey: townKey(d.name),
        country,
        pass: passOf.get(d.id)?.pass,
        maxDays: passOf.get(d.id)?.maxDays ?? null,
        // the original names too, so searching them still works
        areaNames: unique([shownArea, ...areas.map((a) => a.name)]),
        regionNames: unique([d.Region?.name, ...areas.flatMap((a) => (a.regions ?? []).map((r) => r.name))]),
        countries: (country ? countryNames[country] ?? [country] : []).map(normalize),
      };
      item.areas = item.areaNames.map(normalize);
      item.regions = item.regionNames.map(normalize);
      const fields = unique([
        normalize(d.name),
        ...cities.map((c) => normalize(c.name)),
        ...item.areas,
        ...item.regions,
        ...item.countries,
      ]);
      item.key = normalize(d.name);
      item.fields = fields;
      item.words = unique(fields.flatMap((f) => f.split(" ")));
      return item;
    })
    .sort(byName);
}

// Levenshtein with swapped neighbours counted as one (Damerau, optimal alignment).
export function distance(a, b) {
  let before = [];
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      let cost = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, before[j - 2] + 1);
      next.push(cost);
    }
    before = row;
    row = next;
  }
  return row[b.length];
}

const hasWord = (item, word) =>
  item.words.some((w) => w.startsWith(word)) || (word.length >= 3 && item.fields.some((f) => f.includes(word)));

// every word is a list of accepted spellings
const matches = (item, words) => words.every((spellings) => spellings.some((w) => hasWord(item, w)));

function parse(query) {
  let text = normalize(query);
  for (const [from, to] of ALIASES) text = text.replace(from, to);
  const all = text.split(" ").filter(Boolean);
  const meaning = all.filter((w) => !STOP.has(w));
  return { full: text, words: meaning.length ? meaning : all };
}

// closest names for the words that find nothing
function correct(index, words) {
  let changed = false;
  const corrected = words.map((word) => {
    if (word.length < 5 || index.some((item) => hasWord(item, word))) return [word];
    let best = word.length >= 8 ? 2 : 1;
    let found = [];
    for (const candidate of new Set(index.flatMap((item) => item.words))) {
      if (Math.abs(candidate.length - word.length) > best) continue;
      const d = distance(word, candidate);
      if (d < best) [best, found] = [d, [candidate]];
      else if (d === best) found.push(candidate);
    }
    if (!found.length) return [word];
    changed = true;
    return found;
  });
  return changed ? corrected : null;
}

const withoutStops = (name) => name.split(" ").filter((w) => !STOP.has(w)).join(" ");

// The state or region of this item that the text names, with or without its
// country ("colorado usa", "patagonia" for "Patagonia, Argentina").
function namedPlace(item, kind, text) {
  return item[kind].find((original) => {
    const name = normalize(original);
    const bare = item.countries.reduce((n, c) => (n.endsWith(` ${c}`) ? n.slice(0, -c.length - 1) : n), name);
    return [name, bare].some((n) =>
      [n, withoutStops(n)].some((v) => [v, ...item.countries.flatMap((c) => [`${v} ${c}`, `${c} ${v}`])].includes(text)),
    );
  });
}

const block = (items, extra) => ({ items, showCountry: false, ...extra });

// grouped by pass, as inside a state or region
function passBlocks(members, areaName) {
  const groups = ["epic", "ikon"]
    .map((pass) => ({ pass, items: members.filter((i) => i.pass === pass) }))
    .filter((g) => g.items.length)
    .map((g) => block(g.items, { heading: { key: "with", pass: g.pass }, note: g.items.length > 1 ? { key: "same", count: g.items.length } : null, days: true }));
  const rest = members.filter((i) => !i.pass);
  if (rest.length)
    groups.push(block(rest, { heading: { key: "also", name: areaName }, note: { key: "none", count: rest.length } }));
  return groups;
}

function passView(index, passes, words) {
  const wanted = words.filter((w) => PASS_WORDS.has(w));
  const places = words.filter((w) => !PASS_WORDS.has(w) && w !== "pass").map((w) => [w]);
  const items = index.filter((i) => wanted.includes(i.pass) && matches(i, places));
  if (!items.length) return { total: 0, blocks: [] };

  const byArea = new Map();
  for (const item of items) byArea.set(item.area, [...(byArea.get(item.area) ?? []), item]);
  const blocks = [...byArea]
    .filter(([area, list]) => area && list.length >= 3)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([area, list]) => block(list, { heading: { key: "area", name: area, country: list[0].country }, count: list.length, days: true }));
  const grouped = new Set(blocks.flatMap((b) => b.items));
  const rest = items.filter((i) => !grouped.has(i));
  if (rest.length)
    blocks.push(block(rest, { heading: blocks.length ? { key: "elsewhere" } : null, count: blocks.length ? rest.length : null, showCountry: true, days: true }));
  return {
    total: items.length,
    title: { key: "pass", names: wanted.map((p) => passes.passes[p].name), season: passes.season },
    blocks,
  };
}

function singleView(index, item) {
  const near = index.filter((i) => i !== item && item.area && i.area === item.area && i.country === item.country).slice(0, 8);
  return {
    total: 1,
    single: item,
    blocks: near.length ? [block(near, { heading: { key: "also", name: item.area } })] : [],
  };
}

// places of one city together, the bigger towns first; in each, the town and then those with a photo
function byTown(items) {
  const cities = new Map();
  for (const item of items) {
    const key = item.cityKey || item.id;
    cities.set(key, [...(cities.get(key) ?? []), item]);
  }
  return [...cities.values()]
    .map((members) => {
      const town = members.find((i) => i.townKey === i.cityKey);
      const rest = members.filter((i) => i !== town).sort((a, b) => Boolean(b.photo) - Boolean(a.photo) || byName(a, b));
      const places = town ? [town, ...rest] : rest;
      return { town, places, name: places[0].name };
    })
    .sort((a, b) => b.places.length - a.places.length || a.name.localeCompare(b.name));
}

// The first `limit` places of an area, as they are laid out: a town with three or
// more places has its own row ("big"); the others share a grid. With `whole`, a
// town is never cut: whole towns are added until there are at least `limit`.
export function townRuns(items, limit = items.length, whole = false) {
  const runs = [];
  let left = limit;
  for (const { town, places } of byTown(items)) {
    if (left <= 0) break;
    const shown = whole ? places : places.slice(0, left);
    left -= shown.length;
    if (town && shown.length >= 4) runs.push({ big: true, cells: shown.map((item) => ({ item })) });
    else {
      if (!runs.length || runs.at(-1).big) runs.push({ big: false, cells: [] });
      runs.at(-1).cells.push(...shown.map((item) => ({ item, town: item === town ? undefined : town })));
    }
  }
  return runs;
}

const inTownOrder = (items) => byTown(items).flatMap((c) => c.places);

// one section per area, the bigger first; many areas of a single place go together at the end
function areaBlocks(members) {
  const byArea = new Map();
  for (const item of members) byArea.set(item.area ?? "", [...(byArea.get(item.area ?? "") ?? []), item]);
  const areas = [...byArea].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  const singles = areas.filter(([, list]) => list.length === 1);
  const together = singles.length > 6;
  const blocks = areas
    .filter(([, list]) => !together || list.length > 1)
    .map(([name, list]) =>
      block(inTownOrder(list), { heading: name ? { key: "zone", name } : { key: "elsewhere" }, count: list.length, towns: true, area: name }),
    );
  if (together) {
    const items = singles.flatMap(([, list]) => list).sort((a, b) => (a.area ?? "").localeCompare(b.area ?? "") || byName(a, b));
    blocks.push(block(items, { heading: { key: "elsewhere" }, count: items.length, showArea: true }));
  }
  return { blocks, areas: areas.length };
}

const GROUP_OVER = 12;
const isGrouped = (members) => members.length > GROUP_OVER && new Set(members.map((i) => i.area)).size > 1;

// null while there is not enough text
export function search(index, passes, query) {
  const { full, words } = parse(query);
  if (full.length < 2) return null;
  if (words.some((w) => PASS_WORDS.has(w))) return passView(index, passes, words);

  const core = words.join(" ");
  let spellings = words.map((w) => [w]);

  const country = index.filter((i) => i.countries.includes(core));
  if (country.length > 1 && isGrouped(country)) {
    const { blocks, areas } = areaBlocks(country);
    return { total: country.length, grouped: true, title: { key: "place", country: country[0].country, count: country.length, areas }, blocks };
  }
  if (country.length > 1)
    return {
      total: country.length,
      title: { key: "place", country: country[0].country, count: country.length },
      blocks: [block(country, { days: false })],
    };

  let found = index.filter((i) => matches(i, spellings));
  let text = core;
  if (!found.length) {
    spellings = correct(index, words);
    if (!spellings) return { total: 0, blocks: [] };
    found = index.filter((i) => matches(i, spellings));
    text = spellings.map((s) => s[0]).join(" ");
  }
  if (!found.length) return { total: 0, blocks: [] };
  if (found.length === 1) return singleView(index, found[0]);

  // a state or region: the text is its name, with or without its country
  if (!found.some((i) => i.key === text || i.key === full)) {
    for (const kind of ["areaNames", "regionNames"]) {
      const members = found.filter((i) => namedPlace(i, kind, text));
      if (members.length < 2 || new Set(members.map((i) => i.country)).size > 1) continue;
      // "Patagonia, Argentina" is titled "Patagonia": the country follows
      const name = namedPlace(members[0], kind, text).split(",")[0];
      const others = found.filter((i) => !members.includes(i));
      const byPass = members.filter((i) => i.pass).length * 2 >= members.length;
      const title = { key: "place", name, country: members[0].country, count: members.length };
      // the ski pass groups win over the areas
      const byArea = !byPass && isGrouped(members) ? areaBlocks(members) : null;
      if (byArea) title.areas = byArea.areas;
      const oneArea = new Set(members.map((i) => i.area)).size === 1;
      const blocks = byArea?.blocks ?? (byPass ? passBlocks(members, name) : [oneArea ? block(inTownOrder(members), { towns: true }) : block(members)]);
      if (others.length) blocks.push(block(others, { heading: { key: "others" }, showCountry: true }));
      return { total: found.length, grouped: Boolean(byArea), title, blocks };
    }
  }

  // an area that shares its name with one of its places ("neuquén") is still shown by town
  if (new Set(found.map((i) => i.area)).size === 1 && found.every((i) => namedPlace(i, "areaNames", text)))
    return { total: found.length, blocks: [block(inTownOrder(found), { towns: true })] };

  const rank = (i) => (i.key === text || i.key === full ? 0 : i.key.startsWith(text) ? 1 : i.key.includes(text) ? 2 : 3);
  return {
    total: found.length,
    blocks: [block([...found].sort((a, b) => rank(a) - rank(b) || byName(a, b)), { showCountry: new Set(found.map((i) => i.country)).size > 1 })],
  };
}
