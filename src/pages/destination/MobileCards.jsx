import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import BusinessRow from "./BusinessRow";
import MoreList from "./MoreList";
import Photo from "@/components/Photo";
import { layoutGroups } from "./groupBusinesses";
import useGroupLabel from "./useGroupLabel";

// Two cards per row; the open list sits across both columns, right below its row.
export default function MobileCards({ businesses, storeActivities }) {
  const { t } = useTranslation();
  const labelOf = useGroupLabel();
  const [openKey, setOpenKey] = useState(null);
  const listId = useId();
  const { groups, more } = layoutGroups(businesses, storeActivities, { schoolsFirst: true });
  const openIndex = groups.findIndex((group) => group.key === openKey);
  const listAfter = openIndex < 0 ? -1 : Math.min(openIndex | 1, groups.length - 1);

  return (
    <>
      <div className="stm-cards">
        {groups.map((group, index) => (
          <div key={group.key} className="stm-cell">
            <h3 className="stm-card">
              <button
                type="button"
                aria-expanded={group.key === openKey}
                aria-controls={group.key === openKey ? listId : undefined}
                onClick={() => setOpenKey(group.key === openKey ? null : group.key)}
              >
                <Photo src={group.photo} />
                <span className="stm-name">{labelOf(group)}</span>
                <span className="stm-count">{t("destination.businessCount", { count: group.businesses.length })}</span>
              </button>
            </h3>
            {index === listAfter && (
              <ul id={listId} className="stm-list">
                {groups[openIndex].businesses.map((business) => (
                  <li key={business.id}>
                    <BusinessRow business={business} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <MoreList groups={more} />
    </>
  );
}
