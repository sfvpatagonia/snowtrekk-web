// node src/pages/landing/explore/playlist.check.mjs
import assert from "node:assert/strict";
import { buildPlaylist, step } from "./playlist.js";
import { isVertical, pageVideo } from "../../destination/pageVideo.js";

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

// where each video is shown
const shown = (id, videoOrder, inCarousel, onPage) => ({ id, idDestination: "d", destinationOrder: 1, videoOrder, inCarousel, onPage, url: id });
const carouselOnly = shown("carousel", 1, true, false);
const pageOnly = shown("page", 2, false, true);
const both = shown("both", 3, true, true);
const hidden = shown("hidden", 0, false, false);
const all = [hidden, both, pageOnly, carouselOnly];
assert.deepEqual(buildPlaylist(all, []).playlist.map((x) => x.id), ["carousel", "both"]);
assert.equal(pageVideo(all), pageOnly);
assert.equal(pageVideo([carouselOnly, hidden]), carouselOnly);
assert.equal(pageVideo([hidden]), null);
assert.equal(pageVideo(undefined), null);
// a server that does not send the fields yet
assert.equal(pageVideo([{ videoOrder: 2, url: "b" }, { videoOrder: 1, url: "a" }]).url, "a");
assert.equal(isVertical({ width: 720, height: 1280 }), true);
assert.equal(isVertical({ width: 1280, height: 720 }), false);
assert.equal(isVertical({ width: 640, height: 640 }), false);
assert.equal(isVertical({}), true);
console.log("ok");
