import BusinessRow from "./BusinessRow";
import MoreList from "./MoreList";
import Photo from "@/components/Photo";
import { layoutGroups } from "./groupBusinesses";
import useGroupLabel from "./useGroupLabel";

export default function BusinessGroups({ businesses, storeActivities }) {
  const labelOf = useGroupLabel();
  const { groups, more } = layoutGroups(businesses, storeActivities);
  const rest = groups.slice(2);
  const tall = more.length ? " st-even" : "";

  const renderGroup = (group) => (
    <div key={group.key}>
      <Photo src={group.photo} />
      <h3>{labelOf(group)}</h3>
      <ul>
        {group.businesses.map((business) => (
          <li key={business.id}>
            <BusinessRow business={business} />
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <>
      <div className={`st-groups st-big${tall}`}>{groups.slice(0, 2).map(renderGroup)}</div>
      {rest.length > 0 && (
        <div className={`st-groups st-small${rest.length === 2 ? " st-two" : ""}${tall}`}>{rest.map(renderGroup)}</div>
      )}
      <MoreList groups={more} />
    </>
  );
}
