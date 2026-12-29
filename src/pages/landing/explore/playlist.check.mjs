// node src/pages/landing/explore/playlist.check.mjs
import assert from "node:assert/strict";
import { buildPlaylist, step } from "./playlist.js";

const v = (idDestination, destinationOrder, videoOrder) => ({ idDestination, destinationOrder, videoOrder });
const list = buildPlaylist(
  [v("b", 2, 1), v("c", 2, 1), v("a", 0, 2), v("b", 2, 2), v("a", 0, 1), v("hidden", 0, 0)],
  [{ id: "none" }, { id: "c" }, { id: "a" }, { id: "b" }],
);
assert.deepEqual(list.playlist.map((x) => x.idDestination + x.videoOrder), ["a1", "a2", "b1", "b2", "c1"]);
assert.deepEqual(list.destinations.map((d) => d.id), ["a", "b", "c", "none"]);
assert.deepEqual(buildPlaylist(undefined, undefined).playlist, []);
const [a, b, c] = ["a", "b", "c"];
assert.equal(step([a, b, c], a, 1), b);
assert.equal(step([a, b, c], b, -1), a);
assert.equal(step([a, b, c], c, 1), a);
assert.equal(step([a, b, c], a, -1), c);
assert.equal(step([a], a, 1), a);
assert.equal(step([a], a, -1), a);
assert.equal(step([a, b, c], undefined, 1), a);
assert.equal(step([a, b, c], undefined, -1), c);
assert.equal(step([], undefined, 1), null);
console.log("ok");
