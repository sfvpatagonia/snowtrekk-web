import useChunk from "./useChunk";

export const STAY22_AID = import.meta.env.VITE_STAY22_AID;
// without an AID there is no form, and nothing to load
const load = STAY22_AID ? () => import("../../stayPlaces.json") : null;

// Where to search lodging for a destination: null if it has no form, undefined while the data loads.
export default function useStayPlace(destination) {
  const data = useChunk(load);
  return data === undefined ? undefined : (data?.[destination] ?? null);
}
