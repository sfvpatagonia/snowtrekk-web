// Reads only the box headers of an MP4 or MOV: whether the index (moov) comes before the
// data (mdat) and whether the file is fragmented (mvex or moof), which browsers start slowly.
// `read(offset, length)` resolves to a Uint8Array. Without `whole` it stops at the index.
export async function mp4Layout(read, size, { whole = false } = {}) {
  const box = async (at, end) => {
    const bytes = await read(at, Math.min(16, end - at));
    if (bytes.length < 8) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let length = view.getUint32(0);
    let header = 8;
    if (length === 1 && bytes.length >= 16) {
      length = Number(view.getBigUint64(8));
      header = 16;
    } else if (length === 0) length = end - at;
    return length < header ? null : { type: String.fromCharCode(...bytes.subarray(4, 8)), length, header };
  };
  const inside = async (start, end, type) => {
    for (let at = start; at + 8 <= end; ) {
      const child = await box(at, end);
      if (!child) return false;
      if (child.type === type) return true;
      at += child.length;
    }
    return false;
  };

  let moov = -1;
  let mdat = -1;
  let fragmented = false;
  // ponytail: 5000 boxes is far past any real file; a damaged one cannot loop for ever
  for (let at = 0, count = 0; at + 8 <= size && count < 5000; count++) {
    const found = await box(at, size);
    if (!found) break;
    if (found.type === "moof") fragmented = true;
    if (found.type === "mdat" && mdat < 0) mdat = at;
    if (found.type === "moov") {
      moov = at;
      if (await inside(at + found.header, Math.min(at + found.length, size), "mvex")) fragmented = true;
    }
    if (!whole && (moov >= 0 || fragmented)) break;
    at += found.length;
  }
  return { moovFirst: moov >= 0 && (mdat < 0 || moov < mdat), fragmented };
}
