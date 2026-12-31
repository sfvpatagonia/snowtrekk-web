// Upkeep list of the curated transport: npm run check:transport. Reads the data, changes nothing.
import { readFileSync } from "node:fs";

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
