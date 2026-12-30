// The API keeps no order in `Images` and the first one is the cover, so the order is fixed here:
// oldest upload first, unless `chosen` (a file name from coverPhotos.json) goes before the rest.

const fileOf = (image) => image.url?.split("/").pop() ?? "";
// the file name starts with the upload time in milliseconds
const timeOf = (image) => Number(/^\d{13}/.exec(fileOf(image))?.[0] ?? Date.parse(image.createdAt)) || 0;

export function orderPhotos(images, chosen) {
  const sorted = [...images].sort((a, b) => timeOf(a) - timeOf(b) || String(a.id).localeCompare(String(b.id)));
  const cover = chosen && sorted.find((image) => fileOf(image) === chosen);
  return cover ? [cover, ...sorted.filter((image) => image !== cover)] : sorted;
}
