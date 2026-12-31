import assert from "node:assert/strict";
import { transferRouteUrl } from "./transferRouteUrl.js";

const url = (airport, direction = "from", mode = "transit") =>
  new URL(transferRouteUrl({ airport, lat: -35.15, lng: -70.08, language: "es", mode, direction })).searchParams;
assert.equal(url("AFA").get("origin"), "AFA airport");
assert.equal(url("AFA").get("destination"), "-35.15,-70.08");
assert.equal(url("AFA").get("travelmode"), "transit");
assert.equal(url("AFA", "from", "driving").get("travelmode"), "driving");
assert.equal(url("AFA", "to").get("origin"), "-35.15,-70.08");
assert.equal(url("AFA", "to").get("destination"), "AFA airport");
assert.equal(url("TUC").get("origin"), "-26.837397,-65.104195");
assert.equal(url("TUC", "to").get("destination"), "-26.837397,-65.104195");
console.log("transferRouteUrl ok");
