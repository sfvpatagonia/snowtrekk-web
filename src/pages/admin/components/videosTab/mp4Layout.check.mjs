// node src/pages/admin/components/videosTab/mp4Layout.check.mjs
import assert from "node:assert/strict";
import { mp4Layout } from "./mp4Layout.js";

const box = (type, ...children) => {
  const body = Buffer.concat(children);
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length + 8);
  head.write(type, 4);
  return Buffer.concat([head, body]);
};
const check = (boxes, whole) => {
  const file = Buffer.concat(boxes);
  return mp4Layout(async (at, length) => new Uint8Array(file.subarray(at, at + length)), file.length, { whole });
};
const ftyp = box("ftyp", Buffer.alloc(8));
const mdat = box("mdat", Buffer.alloc(64));
const moov = box("moov", box("mvhd", Buffer.alloc(12)), box("trak"));

assert.deepEqual(await check([ftyp, moov, mdat], true), { moovFirst: true, fragmented: false });
assert.deepEqual(await check([ftyp, mdat, moov]), { moovFirst: false, fragmented: false });
assert.deepEqual(await check([ftyp, box("moov", box("mvhd"), box("mvex")), box("moof"), mdat]), { moovFirst: true, fragmented: true });
assert.deepEqual(await check([ftyp, moov, mdat, box("moof")], true), { moovFirst: true, fragmented: true });
assert.deepEqual(await check([Buffer.from("not a video at all")]), { moovFirst: false, fragmented: false });
console.log("ok");
