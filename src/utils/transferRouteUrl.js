// The one place that knows the route provider; transfer.note names it to the visitor.
// No travelmode: the provider then offers car and public transport. Nothing about the visitor.

// Codes whose "{IATA} airport" can open another place, sent as the point of OurAirports.
// TUC: a search for it opened Tucson (31/12/2026).
const BY_POINT = { TUC: "-26.837397,-65.104195" };

export const transferRouteUrl = ({ airport, lat, lng, language }) =>
  `https://www.google.com/maps/dir/?api=1&origin=${BY_POINT[airport] ?? `${airport}%20airport`}&destination=${lat},${lng}&hl=${language}`;
