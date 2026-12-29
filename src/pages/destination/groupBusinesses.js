import { withSource } from "./guideData";

const GROUPS = [
  ["rental", "Ski Rental", ["Ski Rental", "Snowboard Rental", "Nordic Rental", "Rental Gear", "Ski Clothing Rental", "Clothing Rental", "Snow Shop", "Sports Shop", "Shop Sports", "Mountain Shop", "Snowboard Shop", "Clothing Shop", "Ski Snow Store"]],
  ["school", "Ski School", ["Ski-Snowboard Schools", "Ski School", "Snowboard School", "Nordic Ski School", "Snow Sports School", "Ski Instructor", "Ski-Snowboard Instructor", "Ski-Snowboard Academy"]],
  ["guide", "Mountain Guide", ["Mountain Guide", "Mountain Guide Service", "Ski Guides", "Freeride Guides", "Private Guiding"]],
  ["hut", "Alpine Hut", ["Alpine Hut", "Mountain Hut", "Mountain Refuge", "Ski Hut"]],
  ["dog", "Dog Sledding", ["Dog Sledding"]],
];

// activities with the same Spanish name count as one
const SAME = { "Mountain Expedition": "Expeditions" };

export function joinActivities(businesses, activities) {
  const ids = new Map();
  for (const activity of activities) {
    const target = activities.find((a) => a.name === SAME[activity.name]);
    if (target) ids.set(activity.id, target.id);
  }
  if (!ids.size) return { businesses, activities: [...activities], ids };
  const byId = new Map(activities.map((a) => [a.id, a]));
  const joined = businesses.map((business) => {
    const own = (business.clientActivities ?? []).map((a) => byId.get(ids.get(a.id)) ?? a);
    return { ...business, clientActivities: [...new Map(own.map((a) => [a.id, a])).values()] };
  });
  const targets = new Set(ids.values());
  const countOf = (id) => joined.filter((b) => b.clientActivities.some((a) => a.id === id)).length;
  return {
    businesses: joined,
    activities: activities
      .filter((a) => !ids.has(a.id))
      .map((a) => (targets.has(a.id) ? { ...a, count: countOf(a.id) } : a)),
    ids,
  };
}

const groupOf = (name) => {
  const activity = SAME[name] ?? name;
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
    if (href) return { href: withSource(href), type };
  }
  return null;
}

// First sentence, only when it is clearly one and short enough to be set large.
export function splitLead(description) {
  const text = description.trim();
  const match = text.match(/^[^\n]{39,219}?[.!?](?=$|\s+[A-ZÁÉÍÓÚÑ¿¡])/);
  return match ? [match[0], text.slice(match[0].length).trim()] : [null, text];
}

export const groupPhoto = (group, storeActivities) =>
  storeActivities.find((a) => a.name === group.photoFrom)?.Images?.[0]?.url;

export const countryOf = (destination) =>
  destination?.cityDestination?.find((city) => city.Area?.Country?.name)?.Area.Country.name ??
  destination?.Area?.Country?.name ??
  destination?.Region?.Country?.name;

// Groups ready to draw, shared by both layouts. Groups without a photo go last.
// With more than three one-business groups, those move to the `more` list.
export function layoutGroups(businesses, storeActivities, { schoolsFirst = false } = {}) {
  const first = (group) => Number(schoolsFirst && group.key === "school");
  const groups = groupBusinesses(businesses)
    .map((group) => ({ ...group, photo: groupPhoto(group, storeActivities) }))
    .sort((a, b) => first(b) - first(a) || Boolean(b.photo) - Boolean(a.photo));
  const singles = groups.filter((group) => group.businesses.length === 1);
  return singles.length > 3
    ? { groups: groups.filter((group) => group.businesses.length > 1), more: singles }
    : { groups, more: [] };
}

export const staysLine = (t, stays, businesses) =>
  t("destination.staysAndBusinesses", {
    stays: t("destination.placesToStay", { count: stays }),
    businesses: t("destination.businessCount", { count: businesses }),
  });
