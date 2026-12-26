const GROUPS = [
  ["rental", "Ski Rental", ["Ski Rental", "Snowboard Rental", "Nordic Rental", "Rental Gear", "Ski Clothing Rental", "Clothing Rental", "Snow Shop", "Sports Shop", "Shop Sports", "Mountain Shop", "Snowboard Shop", "Clothing Shop", "Ski Snow Store"]],
  ["school", "Ski School", ["Ski-Snowboard Schools", "Ski School", "Snowboard School", "Nordic Ski School", "Snow Sports School", "Ski Instructor", "Ski-Snowboard Instructor", "Ski-Snowboard Academy"]],
  ["guide", "Mountain Guide", ["Mountain Guide", "Mountain Guide Service", "Ski Guides", "Freeride Guides", "Private Guiding"]],
  ["hut", "Alpine Hut", ["Alpine Hut", "Mountain Hut", "Mountain Refuge", "Ski Hut"]],
  ["dog", "Dog Sledding", ["Dog Sledding"]],
];

const groupOf = (activity) => {
  if (!activity) return { key: "other", labelKey: "other" };
  const known = GROUPS.find(([, , names]) => names.includes(activity));
  return known
    ? { key: known[0], labelKey: known[0], photoFrom: known[1] }
    : { key: `activity:${activity}`, name: activity, photoFrom: activity };
};

// Every business lands in exactly one group (its first activity); largest group first.
export function groupBusinesses(businesses) {
  const groups = new Map();
  for (const business of businesses) {
    const group = groupOf(business.clientActivities?.[0]?.name);
    if (!groups.has(group.key)) groups.set(group.key, { ...group, businesses: [] });
    groups.get(group.key).businesses.push(business);
  }
  return [...groups.values()].sort((a, b) => b.businesses.length - a.businesses.length);
}

// The data has stray spaces, "ttps://", bare domains, and values that are not URLs at all.
const toHref = (raw) => {
  const url = (raw ?? "").trim().replace(/^ttp/i, "http");
  if (/^https?:\/\//i.test(url)) return url;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(url) ? `https://${url}` : null;
};

export function businessLink(business) {
  for (const [field, type] of [["instagram", "Instagram"], ["facebook", "Facebook"], ["website", "website"]]) {
    const href = toHref(business[field]);
    if (href) return { href, type };
  }
  return null;
}

// First sentence, only when it is clearly one and short enough to be set large.
export function splitLead(description) {
  const text = description.trim();
  const match = text.match(/^[^\n]{39,219}?[.!?](?=$|\s+[A-ZÁÉÍÓÚÑ¿¡])/);
  return match ? [match[0], text.slice(match[0].length).trim()] : [null, text];
}
