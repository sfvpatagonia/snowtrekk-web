import { useTranslation } from "react-i18next";
import ClientLeadCard from "@/components/ClientLeadCard";
import { businessLink, groupBusinesses } from "./groupBusinesses";

export default function BusinessGroups({ businesses, storeActivities }) {
  const { t } = useTranslation();
  // groups without a photo go last, so the grid has no holes
  const groups = groupBusinesses(businesses)
    .map((group) => ({
      ...group,
      photo: storeActivities.find((a) => a.name === group.photoFrom)?.Images?.[0]?.url,
    }))
    .sort((a, b) => Boolean(b.photo) - Boolean(a.photo));

  const renderGroup = (group) => {
    const label = group.labelKey
      ? t(`destination.groups.${group.labelKey}`)
      : t(`activities.${group.name}`, { defaultValue: group.name });

    return (
      <div key={group.key}>
        {group.photo && <img src={group.photo} alt="" loading="lazy" />}
        <h3>{label}</h3>
        <ul>
          {group.businesses.map((business) => {
            const link = businessLink(business);
            return (
              <li key={business.id}>
                {business.isClient ? (
                  // keeps today's "Ver más" action and dialog
                  <ClientLeadCard client={business} />
                ) : link ? (
                  <a className="st-row" href={link.href} target="_blank" rel="noopener noreferrer">
                    <span>{business.companyName}</span>
                    <small>{link.type === "website" ? t("destination.website") : link.type}</small>
                  </a>
                ) : (
                  <div className="st-row">{business.companyName}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <>
      <div className="st-groups st-big">{groups.slice(0, 2).map(renderGroup)}</div>
      {groups.length > 2 && <div className="st-groups st-small">{groups.slice(2).map(renderGroup)}</div>}
    </>
  );
}
