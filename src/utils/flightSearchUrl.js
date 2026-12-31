// The one place that knows the flight search provider; flights.note names it to the visitor.
// No date and no origin (the provider uses the visitor's), and nothing about them or us.
export const flightSearchUrl = ({ airport, language }) =>
  `https://www.google.com/travel/flights?q=Flights%20to%20${airport}&hl=${language === "pt" ? "pt-BR" : language}`;
