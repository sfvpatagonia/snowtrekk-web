// Checks src/guiaDestino.json (or the file given as argument): npm run check:guide
import { existsSync, readFileSync } from "node:fs";
import { SUPPORTED_LANGUAGES } from "../src/i18n/languages.js";
import { fetchGuide, matches } from "./match-destination.mjs";

const file = process.argv[2] ?? new URL("../src/guiaDestino.json", import.meta.url);
const { destinations } = JSON.parse(readFileSync(file, "utf8"));
const PHOTOS = "https://snowtrek.s3.us-east-2.amazonaws.com/";
const TYPES = ["zones", "journey", "timeline", "places", "itinerary"];
// fields the visitor reads in their language (names of people, places and businesses may be plain strings)
const BILINGUAL = ["label", "subtitle", "note", "offers", "capacity", "title", "value", "organizersTitle", "text", "when", "today", "detail", "driveTime", "coverCaption"];
const errors = [];

function walk(node, path) {
  if (Array.isArray(node)) return node.forEach((item, i) => walk(item, `${path}[${i}]`));
  if (node && typeof node === "object") {
    if ("es" in node || "en" in node)
      for (const lang of ["es", "en"]) if (!node[lang]?.trim?.()) errors.push(`${path}: missing ${lang}`);
    for (const [key, value] of Object.entries(node)) {
      if (BILINGUAL.includes(key) && typeof value === "string") errors.push(`${path}.${key}: needs es and en`);
      if (key === "paragraphs") value.forEach((p, i) => typeof p === "string" && errors.push(`${path}.paragraphs[${i}]: needs es and en`));
      if (key === "photo" && !value.startsWith(PHOTOS)) errors.push(`${path}.photo: not on ${PHOTOS}`);
      if (["url", "bookingSite", "source", "sources", "photo"].includes(key))
        for (const link of [value].flat()) if (!link.startsWith("https://")) errors.push(`${path}.${key}: not https: ${link}`);
      walk(value, `${path}.${key}`);
    }
  }
}

// An itinerary: every text in all the languages, and every id it names exists.
function checkItinerary(block, at) {
  const texts = (node, path) => {
    if (!node || typeof node !== "object") return;
    if ("es" in node || "en" in node)
      for (const lang of SUPPORTED_LANGUAGES) if (!node[lang]?.trim?.()) errors.push(`${path}: missing ${lang}`);
    for (const [key, value] of Object.entries(node)) texts(value, `${path}.${key}`);
  };
  texts(block, at);
  const { map = {}, points = {}, places = {}, lodging = {}, options = [] } = block;
  for (const image of [map.light, map.dark])
    if (!image || !existsSync(new URL(`../public${image}`, import.meta.url))) errors.push(`${at}: image "${image}" is not in public`);
  unique(options, `${at}.options`);
  for (const option of options) {
    const drawn = new Set(option.extraPoints ?? []);
    for (const [i, day] of option.days.entries()) {
      const here = `${at}.${option.id}.days[${i}]`;
      const known = (ids, list, name) => ids.forEach((id) => list[id] || errors.push(`${here}.${name}: unknown id "${id}"`));
      known(day.path, points, "path");
      known([day.badge], points, "badge");
      known(day.stops, places, "stops");
      known(day.sleep ?? [], lodging, "sleep");
      day.path.forEach((id) => drawn.add(id));
      day.path.slice(1).forEach((to, n) => map.legs?.[`${day.path[n]}-${to}`] || errors.push(`${here}: no leg "${day.path[n]}-${to}"`));
    }
    for (const id of drawn) {
      if (!points[id]) errors.push(`${at}.${option.id}: unknown point "${id}"`);
      if (!map.xy?.[id]) errors.push(`${at}.${option.id}: point "${id}" has no xy`);
    }
  }
}

const unique = (list, path) => {
  const ids = list.map((item) => item.id).filter(Boolean);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) errors.push(`${path}: id "${id}" repeated`);
};

for (const [id, guide] of Object.entries(destinations)) {
  const at = guide.name ?? id;
  walk(guide, at);
  if ("descriptionEs" in guide && !guide.descriptionEs?.trim?.()) errors.push(`${at}: descriptionEs must be a non-empty string`);
  const extras = guide.extras ?? [];
  const sections = [guide.stay && { id: "dormir" }, guide.evening && { id: "noche" }, ...extras, { id: "providers" }].filter(Boolean);
  // ids are unique among the sections of the page and inside each list
  unique(sections, `${at} sections`);
  const groups = guide.stay?.groups ?? [{ id: "all", booking: guide.stay?.booking, items: guide.stay?.items ?? [] }];
  unique(groups, `${at}.stay.groups`);
  const places = groups.flatMap((group) => group.items ?? []);
  unique(places, `${at}.stay.items`);
  for (const group of groups) {
    if (guide.stay?.groups && (!group.id || !group.title || !group.note)) errors.push(`${at}.stay: group "${group.id}" needs id, title and note`);
    for (const item of group.items ?? []) {
      const booking = item.booking ?? group.booking;
      const type = booking?.type ?? "email";
      const valid = {
        site: /^https:\/\/\S+$/.test(booking?.url),
        email: /^\S+@\S+\.\S+$/.test(booking?.email),
        whatsapp: /^\d{8,15}$/.test(booking?.phone),
      };
      if (!booking) errors.push(`${at}.stay.${item.id}: no booking`);
      else if (!valid[type]) errors.push(`${at}.stay.${item.id}: booking "${type}" lacks a valid field`);
    }
  }
  unique(guide.evening?.items ?? [], `${at}.evening.items`);
  for (const block of extras) {
    if (!TYPES.includes(block.type)) errors.push(`${at}.${block.id}: unknown type "${block.type}"`);
    unique(block.zones ?? [], `${at}.${block.id}.zones`);
    if (block.type === "itinerary") checkItinerary(block, `${at}.${block.id}`);
  }
  for (const [name, block] of [["stay", guide.stay], ["evening", guide.evening], ...extras.map((e) => [e.id, e])]) {
    if (!block) continue;
    if (!block.checkedOn) errors.push(`${at}.${name}: no checkedOn`);
    if (!block.sources?.length) errors.push(`${at}.${name}: no source`);
  }
  for (const action of guide.actions ?? [])
    if (!sections.some((s) => s.id === action.to)) errors.push(`${at}: action points to "${action.to}", which does not exist`);
}

// Airports by destination (src/flightAirports.json, or the file given as second argument).
const airportsFile = readFileSync(process.argv[3] ?? new URL("../src/flightAirports.json", import.meta.url), "utf8");
const flights = JSON.parse(airportsFile);
for (const [code, names] of Object.entries(flights.airports))
  for (const lang of SUPPORTED_LANGUAGES) if (!names[lang]?.trim?.()) errors.push(`airports.${code}: missing ${lang}`);
for (const [id, codes] of Object.entries(flights.destinations)) {
  if (codes.length < 1 || codes.length > 3 || new Set(codes).size !== codes.length) errors.push(`airports of ${id}: one to three, none repeated`);
  for (const code of codes) if (!flights.airports[code]) errors.push(`airports of ${id}: unknown code "${code}"`);
}
// JSON.parse keeps only the last of two equal keys, so ids are compared as written
const written = airportsFile.match(/"[0-9a-f-]{36}"(?=\s*:)/g) ?? [];
if (written.length !== new Set(written).size) errors.push("airports: a destination id is repeated");

// Places with the lodging search (src/stayPlaces.json, or the file given as third argument).
const stayFile = readFileSync(process.argv[4] ?? new URL("../src/stayPlaces.json", import.meta.url), "utf8");
const stayPlaces = JSON.parse(stayFile);
// rough box of each country: south, north, west, east
const BOXES = {
  Andorra: [42.4, 42.7, 1.4, 1.8],
  Argentina: [-55.2, -21.7, -73.6, -53.6],
  Austria: [46.3, 49.1, 9.5, 17.2],
  Canada: [41.6, 83.2, -141.1, -52.6],
  Chile: [-56.0, -17.4, -75.8, -66.4],
  France: [41.3, 51.2, -5.2, 9.6],
  Italy: [35.4, 47.1, 6.6, 18.6],
  Spain: [35.9, 43.9, -9.4, 4.4],
  Switzerland: [45.8, 47.9, 5.9, 10.5],
  "United States": [18.9, 71.5, -180, -66.9],
};
const stayIds = stayFile.match(/"[0-9a-f-]{36}"(?=\s*:)/g) ?? [];
if (stayIds.length !== new Set(stayIds).size) errors.push("stayPlaces: a destination id is repeated");
for (const [id, { lat, lng, country, baseTown }] of Object.entries(stayPlaces)) {
  const box = BOXES[country];
  if (!box) errors.push(`stayPlaces ${id}: unknown country "${country}"`);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) errors.push(`stayPlaces ${id}: lat and lng are required`);
  else if (box && (lat < box[0] || lat > box[1] || lng < box[2] || lng > box[3])) errors.push(`stayPlaces ${id}: ${lat}, ${lng} is outside ${country}`);
  if (baseTown !== undefined && !baseTown.trim?.()) errors.push(`stayPlaces ${id}: empty baseTown`);
}

// Curated transport by destination (src/transferOptions.json, or the file given as fourth argument).
// Country, area and name must give exactly one destination of the live guide: this part needs network.
const transfers = JSON.parse(readFileSync(process.argv[5] ?? new URL("../src/transferOptions.json", import.meta.url), "utf8"));
const guide = await fetchGuide().catch((error) => {
  errors.push(`transfers: the guide API did not answer (${error.message})`);
});
const today = new Date().toLocaleDateString("en-CA");
for (const [id, entry] of Object.entries(transfers)) {
  const at = `transfers ${entry.name}`;
  const { options = [], note, moving } = entry;
  if (guide) {
    const found = matches(guide, entry);
    if (found.length !== 1 || found[0].id !== id) errors.push(`${at}: ${found.length} destinations match ${entry.country}, ${entry.area}, ${entry.name}`);
  }
  const items = [...options, ...(moving?.items ?? [])];
  unique(options, `${at}.options`);
  unique(moving?.items ?? [], `${at}.moving.items`);
  if (options.length && !stayPlaces[id]) errors.push(`${at}: the destination has no point in stayPlaces`);
  const texts = [...(note ? [["note", note]] : []), ...items.flatMap((o) => ["title", "text", "action"].map((key) => [`${o.id}.${key}`, o[key]]))];
  for (const [path, value] of texts)
    for (const lang of SUPPORTED_LANGUAGES) if (!value?.[lang]?.trim?.()) errors.push(`${at}.${path}: missing ${lang}`);
  for (const item of items) {
    if (!item.id) errors.push(`${at}: an item has no id`);
    for (const key of ["source", "checkedOn"]) if (!item[key]) errors.push(`${at}.${item.id}: missing ${key}`);
    if (!item.email === !item.url) errors.push(`${at}.${item.id}: exactly one of url or email`);
    else if (item.url && !item.url.startsWith("https://")) errors.push(`${at}.${item.id}: not https`);
  }
  for (const option of options)
    if (!option.directions?.length || option.directions.some((d) => d !== "from" && d !== "to")) errors.push(`${at}.${option.id}: directions`);
  if (moving) {
    for (const key of ["season", "checkedOn", "validUntil"]) if (!moving[key]) errors.push(`${at}.moving: missing ${key}`);
    // hidden on the page from then on; it must not stop an unrelated deploy
    if (moving.validUntil < today) console.warn(`warning: ${at}.moving expired on ${moving.validUntil}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`guide ok: ${Object.keys(destinations).length} destinations, ${Object.keys(flights.destinations).length} with airports, ${Object.keys(stayPlaces).length} with lodging search`);
