import { useTranslation } from "react-i18next";
import BusinessRow from "./BusinessRow";
import useGroupLabel from "./useGroupLabel";

export default function MoreList({ groups }) {
  const { t } = useTranslation();
  const labelOf = useGroupLabel();
  if (!groups.length) return null;

  return (
    <div className="st-more">
      <h3>{t("destination.more")}</h3>
      <ul>
        {groups.map((group) => (
          <li key={group.key}>
            <BusinessRow business={group.businesses[0]} note={labelOf(group)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
