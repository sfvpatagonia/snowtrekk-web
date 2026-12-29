// Checks src/guiaDestino.json (or the file given as argument): npm run check:guide
import { readFileSync } from "node:fs";

const file = process.argv[2] ?? new URL("../src/guiaDestino.json", import.meta.url);
const { destinations } = JSON.parse(readFileSync(file, "utf8"));
const PHOTOS = "https://snowtrek.s3.us-east-2.amazonaws.com/";
const TYPES = ["zones", "journey", "timeline", "places"];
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
  }
  for (const [name, block] of [["stay", guide.stay], ["evening", guide.evening], ...extras.map((e) => [e.id, e])]) {
    if (!block) continue;
    if (!block.checkedOn) errors.push(`${at}.${name}: no checkedOn`);
    if (!block.sources?.length) errors.push(`${at}.${name}: no source`);
  }
  for (const action of guide.actions ?? [])
    if (!sections.some((s) => s.id === action.to)) errors.push(`${at}: action points to "${action.to}", which does not exist`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`guide ok: ${Object.keys(destinations).length} destinations`);
