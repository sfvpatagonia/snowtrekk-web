import { useEffect, useState } from "react";

// A data file loaded as its own chunk: undefined while loading, null if it cannot be fetched.
// `load` is a constant function: () => import("...json").
export default function useChunk(load) {
  const [data, setData] = useState(load ? undefined : null);
  useEffect(() => {
    load?.().then(
      (module) => setData(module.default),
      () => setData(null),
    );
  }, [load]);
  return data;
}
