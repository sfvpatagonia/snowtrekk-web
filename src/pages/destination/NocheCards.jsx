import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import BusinessRow from "./BusinessRow";
import ClientLeadCard from "@/components/ClientLeadCard";
import MoreList from "./MoreList";
import { businessLink, layoutGroups } from "./groupBusinesses";
import useGroupLabel from "./useGroupLabel";

function Card({ group, large, even }) {
  const { t } = useTranslation();
  const labelOf = useGroupLabel();
  const [open, setOpen] = useState(false);
  const listId = useId();
  const { businesses } = group;
  const count = businesses.length;
  const [only] = businesses;
  const link = count === 1 && businessLink(only);
  const names = businesses.slice(0, 3).map((b) => b.companyName).join(", ");

  return (
    <article className={large ? "st-card st-card-lg" : "st-card"}>
      {group.photo && <img className={even ? "st-even" : undefined} src={group.photo} alt="" loading="lazy" />}
      <h3>
        {labelOf(group)}
        <span>{count}</span>
      </h3>
      {!open && (
        <p className="st-names">
          {names}
          {count > 3 && ` ${t("destination.andMore")}`}
        </p>
      )}
      {count > 1 ? (
        <>
          {open && (
            <ul id={listId}>
              {businesses.map((business) => (
                <li key={business.id}>
                  <BusinessRow business={business} />
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="st-more-link" aria-expanded={open} aria-controls={open ? listId : undefined} onClick={() => setOpen(!open)}>
            {open ? t("destination.hide") : t("destination.seeAll", { count })}
          </button>
        </>
      ) : only.isClient ? (
        <ClientLeadCard client={only} />
      ) : (
        link && (
          <a className="st-more-link" href={link.href} target="_blank" rel="noopener noreferrer">
            {link.type === "website" ? t("destination.seeWebsite") : t("destination.seeOn", { network: link.type })}
          </a>
        )
      )}
    </article>
  );
}

export default function NocheCards({ businesses, storeActivities }) {
  const { groups, more } = layoutGroups(businesses, storeActivities, { schoolsFirst: true });
  const twoLeft = groups.length === 4;

  return (
    <>
      <div className="st-cards">
        {groups.map((group, index) => (
          <Card key={group.key} group={group} large={index < 2 || twoLeft} even={more.length > 0} />
        ))}
      </div>
      <MoreList groups={more} />
    </>
  );
}
