import useChunk from "./useChunk";

const load = () =>
  Promise.all([import("../../stayPlaces.json"), import("../../transferOptions.json")]).then(([places, transfers]) => ({
    default: { places: places.default, transfers: transfers.default },
  }));

// The point of a destination and its curated transfers; null without a point, undefined while loading.
export default function useTransfer(destination) {
  const data = useChunk(load);
  if (data === undefined) return undefined;
  const place = data?.places[destination];
  return place ? { place, extra: data.transfers[destination] } : null;
}
