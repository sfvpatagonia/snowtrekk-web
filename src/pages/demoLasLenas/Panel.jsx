import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EVENTS, FIELDS, FILTERS, LANGS, LEVELS, ORIGINS, dmy, findDuplicates, followUp, iso, merge, newId, normalizeName, toCsv } from "./logic";
import useDemo from "./useDemo";

// Panel for the ski area's staff. Spanish only.
const OPTIONS = { lang: LANGS, level: LEVELS, origin: Object.fromEntries(ORIGINS.map((o) => [o, o])) };
const show = (client, field) =>
  field === "promo" ? (client.promo ? "Sí" : "No") : (OPTIONS[field]?.[client[field]] ?? client[field]) || "—";
const contact = (c) => c.email || c.phone || "sin contacto";

function Select({ label, value, onChange, options, all }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {all && <option value="">{all}</option>}
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>{text}</option>
        ))}
      </select>
    </label>
  );
}

function Edit({ client, onSave, onCancel }) {
  const [form, setForm] = useState(client);
  const [error, setError] = useState("");
  const set = (key, value) => setForm({ ...form, [key]: value });
  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Falta el nombre.");
    if (!form.email.trim() && !form.phone.trim()) return setError("Cargá un correo o un teléfono.");
    onSave({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
  };
  return (
    <form className="lld-form lld-narrow" onSubmit={submit} noValidate>
      <h2 className="st-t st-h2" tabIndex={-1}>{client.id ? "Editar cliente" : "Nuevo cliente"}</h2>
      {["name", "email", "phone"].map((key) => (
        <label key={key}>
          {FIELDS[key]}
          <input value={form[key]} maxLength={80} onChange={(e) => set(key, e.target.value)} />
        </label>
      ))}
      {Object.keys(OPTIONS).map((key) => (
        <Select key={key} label={FIELDS[key]} value={form[key]} onChange={(v) => set(key, v)} options={OPTIONS[key]} />
      ))}
      <label className="lld-check">
        <input type="checkbox" checked={form.promo} onChange={(e) => set("promo", e.target.checked)} />
        <span>{FIELDS.promo}</span>
      </label>
      {error && <p className="lld-error" role="alert">{error}</p>}
      <div className="lld-row">
        <button type="submit" className="st-btn">Guardar</button>
        <button type="button" className="lld-btn" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

function File({ client, onEvent, onEdit, onDelete, onBack }) {
  const [form, setForm] = useState({ type: "contacted", date: iso(new Date()), note: "" });
  const submit = (e) => {
    e.preventDefault();
    if (!form.date) return;
    onEvent({ ...form, note: form.note.trim() });
    setForm({ ...form, note: "" });
  };
  return (
    <div>
      <button type="button" className="st-more-link" onClick={onBack}>← Volver a la lista</button>
      <h2 className="st-t st-h2 lld-break" tabIndex={-1}>{client.name}</h2>
      <h3>Seguimiento</h3>
      <ol className="lld-timeline">
        {[...client.events].sort((a, b) => a.date.localeCompare(b.date)).map((event, i) => (
          <li key={i}>
            <time dateTime={event.date}>
              {dmy(event.date)}
              {event.end && event.end !== event.date && ` al ${dmy(event.end)}`}
            </time>
            <b>{EVENTS[event.type] ?? event.type}</b>
            {event.note && <span>{event.note}</span>}
          </li>
        ))}
      </ol>
      <form className="lld-form lld-narrow" onSubmit={submit}>
        <Select label="Qué pasó" value={form.type} onChange={(type) => setForm({ ...form, type })} options={EVENTS} />
        <label>
          Fecha
          <input type="date" value={form.date} required onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </label>
        <label>
          Nota corta
          <input value={form.note} maxLength={140} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </label>
        <button type="submit" className="st-btn">Agregar al seguimiento</button>
      </form>
      <h3>Datos</h3>
      <dl className="lld-data">
        {Object.entries(FIELDS).filter(([key]) => key !== "name").map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{show(client, key)}</dd>
          </div>
        ))}
      </dl>
      <p className="lld-note">La ubicación solo se ve si la persona la comparte con Track. No forma parte de esta demostración.</p>
      <div className="lld-row">
        <button type="button" className="lld-btn" onClick={onEdit}>Editar</button>
        <button type="button" className="lld-btn" onClick={onDelete}>Borrar</button>
      </div>
    </div>
  );
}

function Duplicate({ pair, onMerge }) {
  const [pick, setPick] = useState({});
  const { a, b } = pair;
  const differ = Object.keys(FIELDS).filter((key) => a[key] !== b[key]);
  return (
    <li className="lld-card">
      <p className="lld-break">
        <b>{a.name}</b> y <b>{b.name}</b>: {pair.why.join(", ")}.
      </p>
      {differ.map((key) => (
        <fieldset key={key}>
          <legend>{FIELDS[key]}</legend>
          {["a", "b"].map((side) => (
            <label key={side} className="lld-check">
              <input
                type="radio"
                name={`${a.id}-${b.id}-${key}`}
                checked={(pick[key] ?? "a") === side}
                onChange={() => setPick({ ...pick, [key]: side })}
              />
              <span className="lld-break">{show(side === "a" ? a : b, key)}</span>
            </label>
          ))}
        </fieldset>
      ))}
      <button type="button" className="lld-btn" onClick={() => onMerge(merge(a, b, pick), b.id)}>Unir en una sola ficha</button>
    </li>
  );
}

const SORTS = { name: "Nombre", recent: "Actividad más reciente", level: "Nivel" };
const last = (c) => c.events.reduce((max, e) => (e.date > max ? e.date : max), "");
const NEW = { name: "", email: "", phone: "", lang: "es", level: "principiante", origin: "Boletería", promo: false };

export default function Panel() {
  const [clients, update] = useDemo("clients");
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [lang, setLang] = useState("");
  const [sort, setSort] = useState("name");
  const [quick, setQuick] = useState("");
  const [view, setView] = useState({ name: "list" });
  const [deleted, setDeleted] = useState(null);
  const today = new Date();

  const needle = normalizeName(query);
  const shown = clients
    .filter((c) => !needle || normalizeName(`${c.name} ${c.email} ${c.phone}`).includes(needle))
    .filter((c) => (!level || c.level === level) && (!lang || c.lang === lang) && (!quick || FILTERS[quick].test(c, today)))
    .sort((a, b) =>
      sort === "recent" ? last(b).localeCompare(last(a))
      : sort === "level" ? Object.keys(LEVELS).indexOf(a.level) - Object.keys(LEVELS).indexOf(b.level) || a.name.localeCompare(b.name)
      : a.name.localeCompare(b.name),
    );
  const pairs = useMemo(() => findDuplicates(clients), [clients]);

  // every change of view starts at its heading; back on the list, at the client that was open
  const root = useRef(null);
  const shownView = useRef("list:");
  const openId = useRef(null);
  useEffect(() => {
    const key = `${view.name}:${view.id ?? ""}`;
    if (key === shownView.current) return;
    shownView.current = key;
    if (view.id) openId.current = view.id;
    let target;
    if (view.name === "list") {
      target = openId.current && root.current.querySelector(`[data-id="${CSS.escape(openId.current)}"]`);
      openId.current = null;
    }
    if (target) target.scrollIntoView({ block: "center", behavior: "instant" });
    else {
      window.scrollTo({ top: 0, behavior: "instant" });
      target = root.current.querySelector(view.name === "list" ? "h1" : "h2");
    }
    target?.focus({ preventScroll: true });
  }, [view]);
  const client = clients.find((c) => c.id === view.id);
  const list = () => setView({ name: "list" });
  const change = (id, fn) => update((all) => all.map((c) => (c.id === id ? fn(c) : c)));

  const save = (data) => {
    if (data.id) change(data.id, () => data);
    else {
      data = { ...data, id: newId(), events: [{ type: "signup", date: iso(new Date()) }] };
      update((all) => [...all, data]);
    }
    setView({ name: "file", id: data.id });
  };
  const exportCsv = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["﻿" + toCsv(shown)], { type: "text/csv;charset=utf-8" }));
    link.download = "clientes-demostracion.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };
  // promotions: only people who accepted them; nothing is sent
  const accepted = shown.filter((c) => c.promo);
  const markContacted = () => {
    const ids = new Set(accepted.map((c) => c.id));
    const event = { type: "contacted", date: iso(new Date()), note: "Promoción (demostración, no se envió nada)" };
    update((all) => all.map((c) => (ids.has(c.id) && c.promo ? { ...c, events: [...c.events, event] } : c)));
    setView({ name: "promo", done: ids.size });
  };
  const count = (field, value) => clients.filter((c) => c[field] === value).length;

  let body;
  if (view.name === "edit")
    body = <Edit client={client ?? NEW} onSave={save} onCancel={() => (client ? setView({ name: "file", id: client.id }) : list())} />;
  else if (view.name === "file" && client)
    body = (
      <File
        key={client.id}
        client={client}
        onBack={list}
        onEdit={() => setView({ name: "edit", id: client.id })}
        onEvent={(event) => change(client.id, (c) => ({ ...c, events: [...c.events, event] }))}
        onDelete={() => {
          setDeleted(client);
          update((all) => all.filter((c) => c.id !== client.id));
          list();
        }}
      />
    );
  else if (view.name === "duplicates")
    body = (
      <div>
        <button type="button" className="st-more-link" onClick={list}>← Volver a la lista</button>
        <h2 className="st-t st-h2" tabIndex={-1}>Posibles repetidos</h2>
        {pairs.length === 0 && <p>No quedan repetidos.</p>}
        <ul className="lld-cards">
          {pairs.map((pair) => (
            <Duplicate
              key={`${pair.a.id}-${pair.b.id}`}
              pair={pair}
              onMerge={(merged, gone) => update((all) => all.filter((c) => c.id !== gone).map((c) => (c.id === merged.id ? merged : c)))}
            />
          ))}
        </ul>
      </div>
    );
  else if (view.name === "promo")
    body = (
      <div>
        <button type="button" className="st-more-link" onClick={list}>← Volver a la lista</button>
        <h2 className="st-t st-h2" tabIndex={-1}>Contactar por una promoción</h2>
        {view.done !== undefined && <p role="status">Se anotó el contacto en {view.done} fichas. No se envió nada.</p>}
        <p>
          De los {shown.length} clientes de la lista, {accepted.length} aceptaron promociones. Los demás no aparecen.
        </p>
        <ul className="lld-list">
          {accepted.map((c) => (
            <li key={c.id}>
              <span className="lld-break">{c.name}</span>
              <span className="lld-break">{contact(c)}</span>
            </li>
          ))}
        </ul>
        <button type="button" className="st-btn" onClick={markContacted} disabled={!accepted.length}>Marcar como contactados</button>
      </div>
    );
  else
    body = (
      <>
        <div className="lld-row">
          <button type="button" className="st-btn" onClick={() => setView({ name: "edit" })}>Agregar cliente</button>
          <button type="button" className="lld-btn" onClick={() => setView({ name: "duplicates" })}>Repetidos ({pairs.length})</button>
          <button type="button" className="lld-btn" onClick={() => setView({ name: "promo" })}>Promociones</button>
          <button type="button" className="lld-btn" onClick={exportCsv}>Exportar CSV</button>
          <Link className="st-more-link" to="/laslenas/registro">Abrir el formulario de registro</Link>
        </div>

        <div className="lld-filters">
          <label>
            Buscar
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <Select label="Nivel" value={level} onChange={setLevel} options={LEVELS} all="Todos" />
          <Select label="Idioma" value={lang} onChange={setLang} options={LANGS} all="Todos" />
          <Select label="Ordenar por" value={sort} onChange={setSort} options={SORTS} />
        </div>
        <div className="lld-row" role="group" aria-label="Filtros rápidos">
          {Object.entries(FILTERS).map(([key, { label }]) => (
            <button key={key} type="button" className="lld-btn" aria-pressed={quick === key} onClick={() => setQuick(quick === key ? "" : key)}>
              {label}
            </button>
          ))}
        </div>

        <p role="status">{shown.length} de {clients.length} clientes</p>
        <ul className="lld-list">
          {shown.map((c) => (
            <li key={c.id}>
              <button type="button" data-id={c.id} onClick={() => setView({ name: "file", id: c.id })}>
                <b className="lld-break">{c.name}</b>
                <span className="lld-break">{contact(c)}</span>
                <span>{LEVELS[c.level]} · {LANGS[c.lang]} · {c.origin}</span>
                <span className="lld-next">{followUp(c, today)}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );

  return (
    <div className="st-w lld-panel" ref={root}>
      <h1 className="st-t" tabIndex={-1}>Clientes</h1>
      {deleted && (
        <p className="lld-undo" role="status">
          <span className="lld-break">Se borró a {deleted.name}.</span>
          <button
            type="button"
            className="lld-btn"
            onClick={() => {
              update((all) => [...all, deleted]);
              setDeleted(null);
            }}
          >
            Deshacer
          </button>
        </p>
      )}
      {body}
      {view.name === "list" && (
        <section aria-labelledby="lld-totals">
          <h2 id="lld-totals" className="st-t st-h2">Totales</h2>
          <p>{clients.length} clientes. {clients.filter((c) => c.promo).length} aceptaron promociones.</p>
          <div className="lld-cols">
            {[["origin", "Por origen"], ["level", "Por nivel"], ["lang", "Por idioma"]].map(([field, title]) => (
              <div key={field}>
                <h3>{title}</h3>
                <dl className="lld-data">
                  {Object.entries(OPTIONS[field]).map(([key, label]) => (
                    <div key={key}>
                      <dt>{label}</dt>
                      <dd>{count(field, key)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
