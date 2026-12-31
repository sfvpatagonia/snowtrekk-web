// The one place that knows the route provider; transfer.note names it to the visitor.
// Nothing about the visitor goes in the address.

// Codes whose "{IATA} airport" can open another place, sent as the point of OurAirports.
// TUC: a search for it opened Tucson (31/12/2026).
const BY_POINT = { TUC: "-26.837397,-65.104195" };

// mode: "driving" or "transit". direction: "from" the airport, or "to" it.
export const transferRouteUrl = ({ airport, lat, lng, language, mode, direction }) => {
  const ends = [BY_POINT[airport] ?? `${airport}%20airport`, `${lat},${lng}`];
  const [origin, destination] = direction === "to" ? ends.reverse() : ends;
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=${mode}&hl=${language}`;
};
