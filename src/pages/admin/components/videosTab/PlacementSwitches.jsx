import { FormControlLabel, Switch } from "@mui/material";

const PLACES = [
  ["inCarousel", "Carrusel"],
  ["onPage", "Página del lugar"],
];

// Where a video is shown. With both off it is hidden.
export default function PlacementSwitches({ value, onChange, disabled }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4">
      {PLACES.map(([name, label]) => (
        <FormControlLabel
          key={name}
          label={label}
          disabled={disabled}
          control={<Switch size="small" color="success" checked={value[name]} onChange={(e) => onChange(name, e.target.checked)} />}
          sx={{ "& .MuiFormControlLabel-label": { fontSize: 14 }, "& .Mui-disabled": { color: "inherit !important" } }}
        />
      ))}
      {!value.inCarousel && !value.onPage && (
        <span className="rounded bg-main-200 px-2 py-0.5 text-xs font-bold dark:bg-main-800">Oculto</span>
      )}
    </div>
  );
}
