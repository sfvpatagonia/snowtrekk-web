import { useEffect, useState } from "react";

// Airports of a destination, in the order to show; undefined while the data (its own chunk) loads.
export default function useAirports(destination) {
  const [data, setData] = useState();
  useEffect(() => {
    import("../../flightAirports.json").then(
      (module) => setData(module.default),
      () => setData(null), // the page comes without the block
    );
  }, []);
  if (data === undefined) return undefined;
  return (data?.destinations[destination] ?? []).map((code) => ({ code, names: data.airports[code] }));
}
