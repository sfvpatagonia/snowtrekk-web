import { useState } from "react";
import { Link } from "react-router-dom";
import { HAZARDS, MACHINES, WORK, newId, setWork } from "./logic";
import useDemo from "./useDemo";
import Warnings from "./Warnings";

// Operator's view, for the cab: night theme, large buttons. Spanish only.
function Choice({ label, options, value, onChange }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="lld-pad">
        {options.map(([key, text]) => (
          <button key={key} type="button" className="lld-btn" aria-pressed={value === key} onClick={() => onChange(key)}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function Cab() {
  const [mountain, update] = useDemo("mountain");
  const [machine, setMachine] = useState(MACHINES[0]);
  const [slopeId, setSlopeId] = useState(mountain.slopes[0].id);
  const [asking, setAsking] = useState("");
  const [hazard, setHazard] = useState(HAZARDS[0]);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState("");
  const slope = mountain.slopes.find((s) => s.id === slopeId) ?? mountain.slopes[0];

  const pick = (work) => {
    if (work === slope.work) return setAsking("");
    // putting the winch on a slope, or taking it off, needs a second tap
    if ((work === "winch" || slope.work === "winch") && asking !== work) return setAsking(work);
    update((m) => setWork(m, slope.id, work, machine, Date.now()));
    setAsking("");
  };

  const report = (e) => {
    e.preventDefault();
    const entry = { id: newId(), slopeId: slope.id, type: hazard, note: note.trim(), machine, at: Date.now(), solved: false };
    update((m) => ({ ...m, hazards: [...m.hazards, entry] }));
    setSent(`Peligro avisado en ${slope.name}: ${hazard}.`);
    setNote("");
  };

  return (
    <div className="st-w lld-cab">
      <h1 className="st-t">Cabina</h1>
      <Warnings />
      <Choice label="Máquina" options={MACHINES.map((m) => [m, m])} value={machine} onChange={setMachine} />
      <Choice
        label="Pista"
        options={mountain.slopes.map((s) => [s.id, s.name])}
        value={slope.id}
        onChange={(id) => {
          setSlopeId(id);
          setAsking("");
          setSent("");
        }}
      />
      <fieldset>
        <legend>Estado de {slope.name}: {WORK[slope.work]}</legend>
        <div className="lld-pad">
          {Object.entries(WORK).map(([key, text]) => (
            <button key={key} type="button" className={`lld-btn${asking === key ? " lld-asking" : ""}`} aria-pressed={slope.work === key} onClick={() => pick(key)}>
              {asking === key ? `${text}: tocá otra vez para confirmar` : text}
            </button>
          ))}
        </div>
        <p role="status" className="lld-note">{asking && "Falta el segundo toque."}</p>
      </fieldset>
      <form className="lld-form" onSubmit={report}>
        <Choice label={`Peligro en ${slope.name}`} options={HAZARDS.map((h) => [h, h])} value={hazard} onChange={setHazard} />
        <label>
          Nota corta
          <input value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="submit" className="st-btn">Avisar peligro</button>
        <p role="status">{sent}</p>
      </form>
      <p className="lld-row">
        <Link className="st-more-link" to="/laslenas">← Volver a Las Leñas</Link>
        <Link className="st-more-link" to="/laslenas/pistas">Ver el parte</Link>
      </p>
    </div>
  );
}
