// The one place that knows the route provider; transfer.note names it to the visitor.
// No travelmode: the provider then offers car and public transport. Nothing about the visitor.
export const transferRouteUrl = ({ airport, lat, lng, language }) =>
  `https://www.google.com/maps/dir/?api=1&origin=${airport}%20airport&destination=${lat},${lng}&hl=${language}`;
