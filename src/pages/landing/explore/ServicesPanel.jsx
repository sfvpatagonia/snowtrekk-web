import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import getLeadsByDestination from "@/services/getLeadsByDestination";
import BusinessRow from "@/pages/destination/BusinessRow";
import useGroupLabel from "@/pages/destination/useGroupLabel";
import { groupBusinesses, groupPhoto } from "@/pages/destination/groupBusinesses";

const cache = new Map();

export default function ServicesPanel({ id, name, country, panelRef, openKey, onToggle, onOpen, onReady }) {
  const { t } = useTranslation();
  const labelOf = useGroupLabel();
  const storeActivities = useSelector((state) => state.activities.activities);
  const [loaded, setLoaded] = useState({});
  // keyed by destination, so a slow answer can never show under another place
  const businesses = cache.get(id) ?? (loaded.id === id ? loaded.list : null);

  useEffect(() => {
    if (!id || cache.has(id)) return;
    getLeadsByDestination(id).then((result) => {
      if (!result.ok) return;
      cache.set(id, result.body.brands ?? []);
      setLoaded({ id, list: cache.get(id) });
    });
  }, [id]);

  const settled = Boolean(businesses && name);
  useEffect(() => {
    if (settled) onReady();
  }, [settled, onReady]);

  const count = businesses?.length ?? 0;
  const meta = [
    country && t(`countries.${country}`, { defaultValue: country }),
    count > 0 && t("destination.mountainBusinesses", { count }),
  ].filter(Boolean);

  return (
    <div className="x-side" ref={panelRef}>
      <h1 className="st-t">{name}</h1>
      <p className="x-meta">{meta.join(", ")}</p>
      {groupBusinesses(businesses ?? [])
        .slice(0, 4)
        .map((group, index) => {
          const open = openKey === group.key;
          const photo = groupPhoto(group, storeActivities);
          const total = group.businesses.length;
          const names = group.businesses.slice(0, 2).map((b) => b.companyName).join(", ");
          return (
            <div key={group.key} className={index === 3 ? "x-group x-fourth" : "x-group"}>
              <button type="button" className="x-row" aria-expanded={open} onClick={() => onToggle(group.key)}>
                {photo ? <img src={photo} alt="" /> : <span className="x-nothumb" />}
                <span className="x-rowtext">
                  <b>{labelOf(group)}</b>
                  <span>
                    {t("explore.businesses", { count: total, names })}
                    {total > 2 && "…"}
                  </span>
                </span>
                <ExpandMoreIcon className="x-chevron" />
              </button>
              {open && (
                <ul>
                  {group.businesses.map((business) => (
                    <li key={business.id}>
                      <BusinessRow business={business} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      {/* eslint-disable-next-line react/jsx-no-target-blank -- internal page: noopener is enough */}
      <a className="x-cta" href={`/destination/${id}`} target="_blank" rel="noopener" onClick={onOpen} onAuxClick={onOpen}>
        {t("explore.discover", { name })}
        <OpenInNewIcon />
        <span className="x-sr">, {t("explore.newTab")}</span>
      </a>
    </div>
  );
}
