import useChunk from "./useChunk";

const load = () => import("../../flightAirports.json");

// Airports of a destination, in the order to show; undefined while the data loads.
export default function useAirports(destination) {
  const data = useChunk(load);
  if (data === undefined) return undefined;
  return (data?.destinations[destination] ?? []).map((code) => ({ code, names: data.airports[code] }));
}
