// node src/pages/admin/components/videosTab/uploads.check.mjs
import assert from "node:assert/strict";
import videoFailure from "../../../../services/videoFailure.js";
import { uploadErrorText } from "./errorText.js";
import { queued } from "./jobRules.js";

const file = { size: 10, lastModified: 1 };
const pick = (more) => ({ destinationId: "d1", name: "a.mp4", file, fields: { onPage: true }, ...more });

const one = queued([], pick({ key: 1 }));
assert.equal(one.length, 1);
assert.equal(one[0].state, "waiting");
for (const state of ["waiting", "downloading", "preparing", "uploading"]) {
  const jobs = [{ ...one[0], state }];
  assert.equal(queued(jobs, pick({ key: 2 })), jobs, `${state}: nothing happens`);
}
const failed = [{ ...one[0], state: "error", error: "x", prepared: "kept" }];
const again = queued(failed, pick({ key: 2, fields: { onPage: false } }));
assert.equal(again.length, 1);
assert.deepEqual(
  [again[0].key, again[0].state, again[0].error, again[0].prepared, again[0].fields.onPage],
  [1, "waiting", null, "kept", false],
);
for (const other of [
  { destinationId: "d2" }, { videoId: "v" }, { name: "b.mp4" }, { repair: true },
  { file: { size: 11, lastModified: 1 } }, { file: { size: 10, lastModified: 2 } },
]) assert.equal(queued(failed, pick({ key: 2, ...other })).length, 2, JSON.stringify(other));
assert.equal(queued([{ ...one[0], state: "done", file: null }], pick({ key: 2 })).length, 2);

for (const status of [500, 502]) {
  const data = videoFailure({ response: { status, data: "<!DOCTYPE html><pre>Error</pre>" } });
  assert.deepEqual(data, { ok: false, status });
  assert.match(uploadErrorText(data), /^Falló nuestro servidor, no tu archivo/);
}
assert.match(uploadErrorText("<html>a 200 that is not JSON</html>"), /^Falló nuestro servidor/);
assert.match(uploadErrorText(videoFailure({ response: { status: 502, data: { message: "x" } } })), /^Falló nuestro/);
assert.match(uploadErrorText(videoFailure({ response: { status: 401, data: "" } })), /sesión venció/);
assert.match(uploadErrorText(videoFailure({ response: { status: 413, data: "<html>" } })), /tan grande/);
assert.match(uploadErrorText(videoFailure({})), /Revisá la conexión/);
assert.equal(
  uploadErrorText(videoFailure({ response: { status: 400, data: { message: "Video file is required" } } })),
  "No se pudo: Video file is required",
);

console.log("uploads: OK");
