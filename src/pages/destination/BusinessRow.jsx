import { useTranslation } from "react-i18next";
import ClientLeadCard from "@/components/ClientLeadCard";
import { businessLink } from "./groupBusinesses";

// `note` replaces the link type on the right (used by the "more to do" list).
export default function BusinessRow({ business, note }) {
  const { t } = useTranslation();
  const link = businessLink(business);

  // keeps today's "Ver más" action and dialog
  if (business.isClient) return <ClientLeadCard client={business} />;

  const content = (
    <>
      <span>{business.companyName}</span>
      {(note || link) && (
        <small>{note ?? (link.type === "website" ? t("destination.website") : link.type)}</small>
      )}
    </>
  );

  return link ? (
    <a className="st-row" href={link.href} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  ) : (
    <div className="st-row">{content}</div>
  );
}
