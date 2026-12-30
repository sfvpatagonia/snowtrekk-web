import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orderPhotos } from "./orderPhotos.js";

const covers = JSON.parse(readFileSync(new URL("../coverPhotos.json", import.meta.url), "utf8"));

const photo = (file, id = file, createdAt = "2024-01-01 00:00:00") => ({ id, createdAt, url: `https://x/images/${file}` });
const ids = (list) => list.map((image) => image.id);
const [a, b, c] = [photo("1710000000000-a.jpg", "a"), photo("1720000000000-b.jpg", "b"), photo("1730000000000-c.jpg", "c")];

for (const input of [[a, b, c], [c, b, a], [b, c, a], [c, a, b]]) assert.deepEqual(ids(orderPhotos(input)), ["a", "b", "c"]);

const [{ file }] = Object.values(covers);
const chosen = photo(file, "chosen");
assert.deepEqual(ids(orderPhotos([c, chosen, a], file)), ["chosen", "a", "c"]);
assert.deepEqual(ids(orderPhotos([c, a, b], file)), ["a", "b", "c"], "override whose file is missing");

assert.deepEqual(ids(orderPhotos([b], file)), ["b"]);
assert.deepEqual(orderPhotos([], file), []);

const late = photo("late.jpg", "late", "2024-06-01 00:00:00");
const early = photo("early.jpg", "early", "2024-02-01 00:00:00");
assert.deepEqual(ids(orderPhotos([b, late, early])), ["early", "late", "b"], "no 13 digits: by createdAt");

const tie = [photo("1710000000000-w1.jpg", "2"), photo("1710000000000-w2.jpg", "1")];
assert.deepEqual(ids(orderPhotos(tie)), ["1", "2"]);
assert.deepEqual(ids(orderPhotos([...tie].reverse())), ["1", "2"]);

console.log("orderPhotos ok");
