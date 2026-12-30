import { cancelJob, isBusy, removeJob, retryJob } from "./uploads";

const STATE = {
  waiting: "En espera",
  downloading: "Descargando",
  preparing: "Preparando el video",
  uploading: "Subiendo",
  error: "No se subió",
};

// One file on its way up.
export default function JobLine({ job }) {
  const { state, progress, prepared, name, error } = job;
  const title = job.repair ? `Reparando: ${name}` : name;
  const bytes = prepared?.file.size;
  const heavy = bytes > 10 * 1024 * 1024;
  const long = state !== "error" && (heavy || prepared?.duration > 20);
  const percent = (state === "preparing" || state === "uploading") && progress != null;

  return (
    <li className="flex flex-col gap-1 rounded bg-main-50 p-2 text-sm dark:bg-main-950" data-job={state}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 flex-1 basis-48 truncate" title={title}>{title}</span>
        <span className="flex items-center gap-2">
          <strong aria-live="polite">
            {STATE[state]}
            {percent ? ` ${progress}%` : ""}
          </strong>
          {state === "error" && (
            <button type="button" className="button text-xs" onClick={() => retryJob(job.key)}>
              Reintentar
            </button>
          )}
          {isBusy(job) ? (
            <button type="button" className="button text-xs" onClick={() => cancelJob(job.key)}>
              Cancelar
            </button>
          ) : (
            <button type="button" className="button text-xs" onClick={() => removeJob(job.key)}>
              Descartar
            </button>
          )}
        </span>
      </div>
      {percent && <progress className="h-1.5 w-full accent-green-600" max="100" value={progress} />}
      {long && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          {heavy ? `Pesa ${Math.round(bytes / 1024 / 1024)} MB` : `Dura ${Math.round(prepared.duration)} segundos`}: en la web
          puede tardar en arrancar.
        </p>
      )}
      {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </li>
  );
}
