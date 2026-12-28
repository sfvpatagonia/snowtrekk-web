import { Link } from "react-router-dom";
import { WORK, isBlocked, setOpen } from "./logic";
import useDemo from "./useDemo";
import Warnings from "./Warnings";

// Slope manager's view. Spanish only.
const clock = (ms) => new Date(ms).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
const WHAT = { ...WORK, open: "Abierta", closed: "Cerrada" };

export default function Slopes() {
  const [{ slopes, hazards, log }, update] = useDemo("mountain");
  const nameOf = (id) => slopes.find((s) => s.id === id)?.name ?? id;
  const openHazards = hazards.filter((h) => !h.solved);
  const groomed = slopes.filter((s) => s.work === "done");
  const pending = slopes.filter((s) => s.work !== "done");
  const groomedAt = (id) => [...log].reverse().find((e) => e.slopeId === id && e.what === "done");

  return (
    <div className="st-w lld-panel">
      <div className="lld-noprint">
        <h1 className="st-t">Jefe de Pistas</h1>
        <Warnings />
        <h2 className="st-t st-h2">Pistas</h2>
        <ul className="lld-cards">
          {slopes.map((slope) => (
            <li key={slope.id} className="lld-card">
              <h3>{slope.name}</h3>
              <p>
                <b>{slope.open ? "Abierta" : "Cerrada"}</b> · {WORK[slope.work]} · {slope.machine || "sin máquina"} · cambió {clock(slope.changedAt)}
              </p>
              <div className="lld-row">
                {[true, false].map((open) => (
                  <button
                    key={String(open)}
                    type="button"
                    className="lld-btn"
                    aria-pressed={slope.open === open}
                    disabled={open && isBlocked(slope)}
                    onClick={() => update((m) => setOpen(m, slope.id, open, Date.now()))}
                  >
                    {open ? "Abierta" : "Cerrada"}
                  </button>
                ))}
              </div>
              {isBlocked(slope) && <p className="lld-warn">No se puede abrir: {WORK[slope.work].toLowerCase()}.</p>}
            </li>
          ))}
        </ul>

        <h2 className="st-t st-h2">Peligros sin resolver</h2>
        {openHazards.length === 0 && <p>No hay peligros avisados.</p>}
        <ul className="lld-cards">
          {openHazards.map((hazard) => (
            <li key={hazard.id} className="lld-card">
              <p className="lld-break">
                <b>{nameOf(hazard.slopeId)}: {hazard.type}</b>
                {hazard.note && `. ${hazard.note}`}
              </p>
              <p>{hazard.machine}, {clock(hazard.at)}</p>
              <button
                type="button"
                className="lld-btn"
                onClick={() => update((m) => ({ ...m, hazards: m.hazards.map((h) => (h.id === hazard.id ? { ...h, solved: true } : h)) }))}
              >
                Marcar como resuelto
              </button>
            </li>
          ))}
        </ul>

        <h2 className="st-t st-h2">Lo que vería el esquiador</h2>
        {!slopes.some(isBlocked) && <p>No hay pistas en trabajo.</p>}
        <ul className="lld-cards">
          {slopes.filter(isBlocked).map((slope) => (
            <li key={slope.id} className="lld-card lld-notice">
              <b>{slope.name}</b>
              <span>Pista en trabajo. No entrar.</span>
            </li>
          ))}
        </ul>
      </div>

      <section className="lld-report" aria-labelledby="lld-report">
        <h2 id="lld-report" className="st-t st-h2">Parte de la noche</h2>
        <p>Las Leñas, {new Date().toLocaleDateString("es-AR")}. Simulación con datos inventados.</p>
        <h3>Pisadas ({groomed.length})</h3>
        <ul>
          {groomed.map((s) => (
            <li key={s.id}>{s.name}: {groomedAt(s.id) ? `terminada ${clock(groomedAt(s.id).at)}, ${groomedAt(s.id).machine}` : "terminada"}</li>
          ))}
          {groomed.length === 0 && <li>Ninguna todavía.</li>}
        </ul>
        <h3>Pendientes ({pending.length})</h3>
        <ul>
          {pending.map((s) => (
            <li key={s.id}>{s.name}: {WORK[s.work].toLowerCase()}</li>
          ))}
          {pending.length === 0 && <li>Nada pendiente.</li>}
        </ul>
        {openHazards.length > 0 && (
          <>
            <h3>Peligros sin resolver ({openHazards.length})</h3>
            <ul>
              {openHazards.map((h) => (
                <li key={h.id} className="lld-break">{nameOf(h.slopeId)}: {h.type}{h.note && `. ${h.note}`}</li>
              ))}
            </ul>
          </>
        )}
        <h3>Cambios registrados</h3>
        <ul>
          {[...log].sort((a, b) => a.at - b.at).map((entry, i) => (
            <li key={i}>{clock(entry.at)} · {nameOf(entry.slopeId)} · {WHAT[entry.what] ?? entry.what}{entry.machine && ` · ${entry.machine}`}</li>
          ))}
        </ul>
        <p className="lld-note">Este sistema solo conoce a quien lleva Track encendido y con señal. Una pista sin avisos puede tener gente. No reemplaza cierres, carteles ni radio.</p>
      </section>

      <p className="lld-row lld-noprint">
        <button type="button" className="st-btn" onClick={() => window.print()}>Imprimir el parte</button>
        <Link className="st-more-link" to="/laslenas/pisanieve">Abrir la cabina</Link>
        <Link className="st-more-link" to="/laslenas">← Volver a Las Leñas</Link>
      </p>
    </div>
  );
}
