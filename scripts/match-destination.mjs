// A destination of the data files is named by country, area and name; the guide API says which one it is.
export const GUIDE_URL = "https://snowtrekk.com/api/destination/guide/";

export const matches = (guide, { country, area, name }) =>
  guide.filter((d) => {
    const areas = [...(d.cityDestination ?? []).map((city) => city.Area), d.Area].filter(Boolean);
    const countries = [...areas.map((a) => a.Country?.name), d.Region?.Country?.name];
    return d.name.trim() === name && countries.includes(country) && [...areas.map((a) => a.name), d.Region?.name].includes(area);
  });

export const fetchGuide = async () => {
  const response = await fetch(GUIDE_URL, { signal: AbortSignal.timeout(30000) });
  return (await response.json()).body.destinations;
};
