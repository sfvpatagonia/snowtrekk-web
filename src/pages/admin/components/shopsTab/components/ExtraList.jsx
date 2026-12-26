// One "add / remove one by one" list. The input is passed as children.
export default function ExtraList({ title, help, items, onAdd, onRemove, error, disabled, children }) {
  return (
    <fieldset className="flex flex-col gap-2 text-left text-black dark:text-white">
      <legend className="font-bold">{title}</legend>
      <p className="text-sm text-gray-700 dark:text-gray-200">{help}</p>
      {items.length === 0 && <p className="text-sm italic text-gray-700 dark:text-gray-200">No hay ninguno cargado.</p>}
      <ul className="flex flex-col gap-1">
        {items.map((item, index) => (
          <li key={`${item}-${index}`} className="flex items-center justify-between gap-2">
            <span className="break-all">{item}</span>
            <button
              type="button"
              className="button"
              aria-label={`Quitar ${item}`}
              disabled={disabled}
              onClick={() => onRemove(index)}
            >
              Quitar
            </button>
          </li>
        ))}
      </ul>
      <div
        className="flex items-center gap-2"
        onKeyDown={(e) => {
          // Enter adds the item instead of saving the whole shop. An open
          // country dropdown already handled it (defaultPrevented).
          if (e.key !== "Enter" || e.defaultPrevented) return;
          e.preventDefault();
          onAdd();
        }}
      >
        <div className="flex-1">{children}</div>
        <button type="button" className="button" disabled={disabled} onClick={onAdd}>
          Agregar
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-200">
          {error}
        </p>
      )}
    </fieldset>
  );
}
