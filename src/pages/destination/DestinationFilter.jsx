import { useEffect } from "react";
import { MenuItem, Select } from "@mui/material";
import { useTranslation } from "react-i18next";

export default function DestinationFilter({
  activities,
  storeActivities,
  selectedActivities,
  handleActivitySelection,
  initialActivityId,
}) {
  const { t } = useTranslation();

  // Same preselection behavior as the shared ActivitiesFilter.
  useEffect(() => {
    if (initialActivityId) handleActivitySelection(initialActivityId);
    // handleActivitySelection toggles and is redefined every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialActivityId]);

  // MUI returns the whole new selection; the parent toggles one id at a time.
  const handleChange = ({ target: { value } }) => {
    [...value, ...selectedActivities]
      .filter((id) => !value.includes(id) || !selectedActivities.includes(id))
      .forEach(handleActivitySelection);
  };

  const label = (name) => t(`activities.${name}`, { defaultValue: name });
  const nameOf = (id) => {
    const found = activities.find((a) => a.id === id) ?? storeActivities.find((a) => a.id === id);
    return found && label(found.name);
  };

  return (
    <div className="st-filter">
      <label id="st-filter-label">{t("destination.filterLabel")}</label>
      <Select
        multiple
        displayEmpty
        fullWidth
        labelId="st-filter-label"
        value={selectedActivities}
        onChange={handleChange}
        renderValue={(selected) =>
          selected.length ? selected.map(nameOf).filter(Boolean).join(", ") : t("destination.allActivities")
        }
      >
        {activities.map((activity) => (
          <MenuItem key={activity.id} value={activity.id} sx={{ justifyContent: "space-between", gap: 2 }}>
            <span>{label(activity.name)}</span>
            <span>{activity.count}</span>
          </MenuItem>
        ))}
      </Select>
    </div>
  );
}
