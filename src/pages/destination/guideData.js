import data from "../../guiaDestino.json";

// Reads guiaDestino.json; layout lives in the components. A missing or empty section comes out undefined.

const hasContent = {
  zones: (block) => block.zones?.length,
  journey: (block) => block.stops?.length || block.facts?.length,
  timeline: (block) => block.items?.length,
  places: (block) => block.items?.length,
};

export function readGuide(id) {
  const guide = data.destinations[id];
  if (!guide) return { extras: [], actions: [] };
  const stay = guide.stay?.items?.length ? guide.stay : undefined;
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
export function withSource(href) {
  if (!URL.canParse(href)) return href;
  const url = new URL(href);
  const partner = OUTBOUND.find((o) => o.host === url.hostname.replace(/^www\./, ""));
  if (!partner) return href;
  url.searchParams.set("utm_source", "snowtrekk");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", partner.campaign);
  return url.href;
}
