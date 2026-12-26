import { useTranslation } from "react-i18next";

export default function useGroupLabel() {
  const { t } = useTranslation();
  return (group) =>
    group.labelKey
      ? t(`destination.groups.${group.labelKey}`)
      : t(`activities.${group.name}`, { defaultValue: group.name });
}
