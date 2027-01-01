// Offline checks of the trip data: npm run check:trips
import { readFileSync } from "node:fs";
import { SUPPORTED_LANGUAGES } from "../src/i18n/languages.js";
import entries from "../src/trips/entries.js";
import { route } from "../src/utils/tripRoute.js";

const data = JSON.parse(readFileSync(new URL("../src/trips/europe.json", import.meta.url), "utf8"));
const { cities, legs } = data;
const errors = [];
const warnings = [];
const soon = new Date(Date.now() + 45 * 86400000).toLocaleDateString("en-CA");

(function walk(value, at) {
  if (!value || typeof value !== "object") return;
  if (SUPPORTED_LANGUAGES.some((lang) => lang in value))
    for (const lang of SUPPORTED_LANGUAGES) if (!value[lang]?.trim?.()) errors.push(`${at}: no text in ${lang}`);
  if ("url" in value && value.url !== null && !String(value.url).startsWith("https://")) errors.push(`${at}.url: not https`);
  if (value.validUntil && value.validUntil <= soon) warnings.push(`${at}: expires ${value.validUntil}`);
  for (const [key, child] of Object.entries(value)) walk(child, `${at}.${key}`);
})(data, "europe");

const pairs = new Set();
for (const leg of legs) {
  const name = `leg ${leg.from}-${leg.to}`;
  for (const end of [leg.from, leg.to]) if (!Object.hasOwn(cities, end)) errors.push(`${name}: unknown city ${end}`);
  const pair = [leg.from, leg.to].sort().join("-");
  if (leg.from === leg.to || pairs.has(pair)) errors.push(`${name}: repeated pair`);
  pairs.add(pair);
  if (!(leg.minutes > 0 && leg.minutesBack > 0)) errors.push(`${name}: minutes must be over zero`);
}
for (const [id, city] of Object.entries(cities))
  if (!(city.x >= 0 && city.x <= 100 && city.y >= 0 && city.y <= 100)) errors.push(`${id}: outside the map`);

if (!errors.length)
  for (const a of Object.keys(cities))
    for (const b of Object.keys(cities))
      if (a !== b && !route(data, a, b)) errors.push(`no way from ${a} to ${b}`);

const destinations = Object.values(cities).flatMap((city) => city.destinationId ?? []);
if (destinations.sort().join() !== [...entries].sort().join())
  errors.push("src/trips/entries.js differs from the destinationId values of europe.json");

for (const warning of warnings) console.warn(`warning: ${warning}`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`trips ok: ${Object.keys(cities).length} cities, ${legs.length} legs`);
