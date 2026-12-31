import assert from "node:assert/strict";
import { transferRouteUrl } from "./transferRouteUrl.js";

const url = (airport) => new URL(transferRouteUrl({ airport, lat: -35.15, lng: -70.08, language: "es" })).searchParams;
assert.equal(url("AFA").get("origin"), "AFA airport");
assert.equal(url("AFA").get("destination"), "-35.15,-70.08");
assert.equal(url("TUC").get("origin"), "-26.837397,-65.104195");
assert.equal(url("AFA").get("travelmode"), null);
console.log("transferRouteUrl ok");
