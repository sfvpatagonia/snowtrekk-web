// The logic of a trip. A trip is only { when, stops: [{ c, n }], fixed }.

const AIRPORTS_MIN = 180; // added to a flight only to compare routes, never shown
export const MIN_NIGHTS = 1;
export const MAX_NIGHTS = 14;

export const newTrip = (when = "winter") => ({ when, stops: [], fixed: false });
const clamp = (n) => Math.min(MAX_NIGHTS, Math.max(MIN_NIGHTS, n));
export const changeNights = (n, delta) => clamp(n + delta);

// a text with validUntil is shown up to that day (yyyy-mm-dd), included
export const isCurrent = (item, today) => Boolean(item) && (!item.validUntil || today <= item.validUntil);

const stepsFrom = (legs, city) =>
  legs.flatMap((leg) =>
    leg.from === city
      ? [{ ...leg, to: leg.to, min: leg.minutes }]
      : leg.to === city
        ? [{ ...leg, to: leg.from, min: leg.minutesBack }]
        : [],
  );
const weight = (step) => step.min + (step.mode === "plane" ? AIRPORTS_MIN : 0);

// The direct leg if there is one; if not, the shortest path, never through a snow city.
export function route({ cities, legs }, from, to) {
  const direct = stepsFrom(legs, from).find((step) => step.to === to);
  let path = direct && [direct];
  if (!path) {
    const best = { [from]: [0, []] };
    const queue = new Set([from]);
    while (queue.size) {
      const city = [...queue].sort((a, b) => best[a][0] - best[b][0])[0];
      queue.delete(city);
      if (city === to) break;
      for (const step of stepsFrom(legs, city)) {
        const cost = best[city][0] + weight(step);
        if ((step.to === to || !cities[step.to].snow) && !(best[step.to]?.[0] <= cost)) {
          best[step.to] = [cost, [...best[city][1], step]];
          queue.add(step.to);
        }
      }
    }
    path = best[to]?.[1];
  }
  if (!path) return undefined;
  return {
    steps: path,
    minutes: path.reduce((sum, step) => sum + step.min, 0),
    weight: path.reduce((sum, step) => sum + weight(step), 0),
    via: path.slice(0, -1).map((step) => step.to),
  };
}

// what was saved on the device: anything odd starts an empty trip
export function readSaved(text, cities) {
  try {
    const { when, stops, fixed } = JSON.parse(text);
    const seen = new Set();
    const ok =
      ["winter", "summer"].includes(when) &&
      typeof fixed === "boolean" &&
      stops.every(
        ({ c, n }) =>
          Object.hasOwn(cities, c) && !seen.has(c) && seen.add(c) && Number.isInteger(n) && n >= MIN_NIGHTS && n <= MAX_NIGHTS,
      );
    if (ok) return { when, stops: stops.map(({ c, n }) => ({ c, n })), fixed: fixed && stops.length > 0 };
  } catch {
    // not ours
  }
  return newTrip();
}

// "madrid-2.barcelona-3", the trip inside a shared address
export const shareParam = (stops) => stops.map(({ c, n }) => `${c}-${n}`).join(".");

export function readShare(value, cities) {
  const stops = [];
  for (const part of (value ?? "").split(".")) {
    const [, c, n] = /^([a-z]+)(?:-(\d+))?$/.exec(part) ?? [];
    if (!c || !Object.hasOwn(cities, c) || stops.some((stop) => stop.c === c)) continue;
    stops.push({ c, n: n === undefined ? cities[c].nights : clamp(Number(n)) });
  }
  return stops;
}
