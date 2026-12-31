// The one place that knows the lodging provider. Nothing about the visitor goes in the address.
const slug = (name) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);

export function stayUrl({ aid, name, place, country, language, adults, checkin, checkout }) {
  const params = new URLSearchParams({
    aid,
    lat: place.lat,
    lng: place.lng,
    address: [place.baseTown ?? name, country].filter(Boolean).join(", "),
    adults,
    campaign: `destination_${slug(name)}`,
    lang: language,
    ...(checkin && checkout && { checkin, checkout }),
  });
  return `https://www.stay22.com/allez/booking?${params}`;
}
