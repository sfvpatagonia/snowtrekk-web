import { cancelJob, isBusy, removeJob, retryJob } from "./uploads";

const STATE = {
  waiting: "En espera",
  downloading: "Descargando",
  preparing: "Preparando",
  uploading: "Subiendo",
  done: "Listo",
  error: "Error",
};

// One file on its way up.
export default function JobLine({ job }) {
  const { state, progress, prepared, name, error } = job;
  const bytes = job.bytes ?? prepared?.file.size;
  const long = (job.duration ?? prepared?.duration) > 20 || bytes > 10 * 1024 * 1024;
  const percent = (state === "preparing" || state === "uploading") && progress != null;

  return (
    <li className="flex flex-col gap-1 rounded border border-main-200 p-2 text-sm dark:border-main-800" data-job={state}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 break-all">{name}</span>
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
              Quitar
            </button>
          )}
        </span>
      </div>
      {percent && <progress className="h-1.5 w-full accent-green-600" max="100" value={progress} />}
      {long && <p className="text-xs text-amber-700 dark:text-amber-300">Es largo o pesado: puede tardar en arrancar.</p>}
      {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </li>
  );
}
