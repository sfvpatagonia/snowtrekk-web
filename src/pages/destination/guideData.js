import data from "../../guiaDestino.json";

// Reads guiaDestino.json; layout lives in the components. A missing or empty section comes out undefined.

const hasContent = {
  zones: (block) => block.zones?.length,
  journey: (block) => block.stops?.length || block.facts?.length,
  timeline: (block) => block.items?.length,
  places: (block) => block.items?.length,
  itinerary: (block) => block.options?.length,
};

// A plain `stay.items` is one group without a heading.
function readStay({ stay, outbound }) {
  const groups = stay?.groups ?? [{ id: "all", booking: stay?.booking, items: stay?.items ?? [] }];
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);
  // the campaign also marks a booking engine, whose host is not the place's own
  return count ? { ...stay, groups, count, campaign: [outbound].flat()[0]?.campaign } : undefined;
}

export function readGuide(id) {
  const guide = data.destinations[id];
  if (!guide) return { extras: [], actions: [] };
  const stay = readStay(guide);
  const evening = guide.evening?.items?.length ? guide.evening : undefined;
  const extras = (guide.extras ?? []).filter((block) => hasContent[block.type]?.(block));
  const sections = [stay && "dormir", evening && "noche", ...extras.map((block) => block.id), "providers"];
  return {
    stay,
    evening,
    extras,
    actions: (guide.actions ?? []).filter((action) => sections.includes(action.to)),
    extrasFirst: guide.extrasFirst,
    caption: guide.coverCaption,
    coverPosition: guide.coverPosition,
    descriptionEs: guide.descriptionEs,
  };
}

// Every partner site that gets a source mark, whatever page links to it.
const OUTBOUND = Object.values(data.destinations).flatMap((guide) => guide.outbound ?? []);

// Marks links to a partner so it can see in its statistics that the visit came from Snowtrekk.
// `campaign` marks one link on a host that is not listed.
export function withSource(href, campaign) {
  if (!URL.canParse(href)) return href;
  const url = new URL(href);
  const partner = OUTBOUND.find((o) => o.host === url.hostname.replace(/^www\./, ""));
  campaign ??= partner?.campaign;
  if (!campaign) return href;
  url.searchParams.set("utm_source", "snowtrekk");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", campaign);
  return url.href;
}
