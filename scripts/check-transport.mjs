// Upkeep list of the curated transport: npm run check:transport. Reads the data, changes nothing.
// It also asks the public guide API (network) that each place is exactly one destination.
import { readFileSync } from "node:fs";
import { fetchGuide, matches } from "./match-destination.mjs";

const data = JSON.parse(readFileSync(new URL("../src/transferOptions.json", import.meta.url), "utf8"));
const day = 86400000;
const now = Date.now();
let marked = 0;

for (const { name, options = [], moving } of Object.values(data)) {
  console.log(`\n${name}`);
  const rows = [...options.map((o) => [o, undefined]), ...(moving?.items ?? []).map((o) => [o, moving.validUntil])];
  for (const [item, validUntil] of rows) {
    const flags = [];
    const left = validUntil && Math.floor((Date.parse(`${validUntil}T23:59:59`) - now) / day);
    if (left < 0) flags.push(`EXPIRED ${validUntil}`);
    else if (left <= 45) flags.push(`EXPIRES ${validUntil}`);
    if (now - Date.parse(item.checkedOn) > 180 * day) flags.push("CHECKED OVER 180 DAYS AGO");
    if (flags.length) marked++;
    console.log(`  ${item.id}  ${item.url ?? item.email}  checked ${item.checkedOn}${validUntil ? `, valid until ${validUntil}` : ""}${flags.length ? `  <-- ${flags.join(", ")}` : ""}`);
  }
}
console.log(`\n${marked} item(s) to review`);

try {
  const guide = await fetchGuide();
  const wrong = Object.entries(data).filter(([id, entry]) => {
    const found = matches(guide, entry);
    return found.length !== 1 || found[0].id !== id;
  });
  for (const [, e] of wrong) console.error(`${e.country}, ${e.area}, ${e.name}: ${matches(guide, e).length} destinations match`);
  if (wrong.length) process.exitCode = 1;
  else console.log(`places ok: ${Object.keys(data).length} match one destination of the guide`);
} catch (error) {
  console.log(`places NOT CHECKED: the guide API did not answer (${error.message})`);
}
