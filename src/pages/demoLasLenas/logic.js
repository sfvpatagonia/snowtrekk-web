// Pure data and rules of the Las Leñas demo. No network, no app imports.
export const PREFIX = "st-demo-laslenas:";
export const DESTINATION = "/destination/32b885ba-d707-4d04-85bc-ed99ada336d7";

export const ORIGINS = ["Snowtrekk", "Boletería", "Hotel", "Rental"];
export const LEVELS = { principiante: "Principiante", intermedio: "Intermedio", avanzado: "Avanzado" };
export const LANGS = { es: "Español", en: "Inglés", pt: "Portugués" };
export const EVENTS = { signup: "Se registró", planned: "Visita prevista", visited: "Vino", contacted: "Contactado", returned: "Volvió" };

export const iso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// A season runs from June to October.
export const lastFinishedSeason = (today) => (today.getMonth() > 9 ? today.getFullYear() : today.getFullYear() - 1);

const visits = (client, today) =>
  client.events.filter((e) => (e.type === "visited" || e.type === "returned") && e.date <= iso(today));

export const FILTERS = {
  upcoming: {
    label: "Vienen en los próximos 7 días",
    test: (c, today) => c.events.some((e) => e.type === "planned" && e.date > iso(today) && e.date <= iso(addDays(today, 7))),
  },
  now: {
    label: "Están ahora",
    test: (c, today) =>
      c.events.some((e) => (e.type === "planned" || e.type === "visited") && e.date <= iso(today) && (e.end || e.date) >= iso(today)),
  },
  returned: {
    label: "Volvieron",
    test: (c, today) => new Set(visits(c, today).map((e) => e.date.slice(0, 4))).size >= 2,
  },
  lapsed: {
    label: "No volvieron desde la última temporada",
    test: (c, today) => {
      const season = lastFinishedSeason(today);
      const all = visits(c, today);
      const earlier = all.some((e) => {
        const [year, month] = e.date.split("-").map(Number);
        return year < season && month >= 6 && month <= 10;
      });
      return earlier && !all.some((e) => e.date >= `${season}-06-01`) && !FILTERS.now.test(c, today);
    },
  },
};

export const normalizeName = (name) =>
  (name ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
const email = (c) => (c.email ?? "").trim().toLowerCase();
const phone = (c) => (c.phone ?? "").replace(/\D/g, "");

export function findDuplicates(clients, limit = 200) {
  const keys = clients.map((c) => [email(c), phone(c), normalizeName(c.name)]);
  const pairs = [];
  // ponytail: compares every pair and stops at `limit`; group by key if a registry ever gets much bigger
  for (let i = 0; i < clients.length && pairs.length < limit; i++)
    for (let j = i + 1; j < clients.length && pairs.length < limit; j++) {
      const [mail, tel, name] = keys[i];
      const [mail2, tel2, name2] = keys[j];
      const sameMail = mail !== "" && mail === mail2;
      const sameTel = tel.length >= 6 && tel === tel2;
      if (!sameMail && !sameTel && name !== name2) continue;
      const why = [sameMail && "mismo correo", sameTel && "mismo teléfono", name === name2 && "mismo nombre"].filter(Boolean);
      pairs.push({ a: clients[i], b: clients[j], why });
    }
  return pairs;
}

export const dmy = (value) => value.split("-").reverse().join("/");

// What the list shows for a client: the next planned visit or, without one, the latest thing that happened.
export function followUp({ events }, today) {
  const now = iso(today);
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const next = sorted.find((e) => e.type === "planned" && e.date > now);
  if (next) return `Próxima visita: ${dmy(next.date)}`;
  const here = sorted.findLast((e) => e.type === "planned" && e.date <= now && (e.end || e.date) >= now);
  if (here) return `Está ahora, hasta el ${dmy(here.end || here.date)}`;
  // a plan whose dates passed is not something that happened
  const last = sorted.findLast((e) => e.type !== "planned" && e.date <= now);
  return last ? `${EVENTS[last.type]}: ${dmy(last.date)}` : "";
}

export const FIELDS = { name: "Nombre", email: "Correo", phone: "Teléfono", lang: "Idioma", level: "Nivel", origin: "Origen", promo: "Acepta promociones" };

// `pick[field]` says whose value to keep: "a" (default) or "b". The events of both stay.
export function merge(a, b, pick = {}) {
  const out = { ...a, events: [...a.events, ...b.events].sort((x, y) => x.date.localeCompare(y.date)) };
  for (const field of Object.keys(FIELDS)) if (pick[field] === "b") out[field] = b[field];
  return out;
}

export function toCsv(clients) {
  // a cell that starts like a formula gets an apostrophe, so a spreadsheet shows it as text
  const cell = (value) => {
    const text = String(value ?? "");
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
  };
  const rows = clients.map((c) => [c.name, c.email, c.phone, LANGS[c.lang], LEVELS[c.level], c.origin, c.promo ? "Sí" : "No"]);
  return [Object.values(FIELDS), ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

// 40 invented people, dated around `today` so that no filter is ever empty.
export function seedClients(today) {
  const first = ["Ana", "Bruno", "Carla", "Diego", "Elena", "Fabio", "Gala", "Hugo", "Inés", "Julián"];
  const last = ["Ejemplo", "Prueba", "Demo", "Ficticio", "Muestra", "Inventado"];
  const season = lastFinishedSeason(today);
  const day = (n) => iso(addDays(today, n));
  const clients = Array.from({ length: 37 }, (_, i) => {
    const name = `${first[i % 10]} ${last[(i + Math.floor(i / 10)) % 6]}`;
    const events = [{ type: "signup", date: `${season - 2}-05-${String((i % 27) + 1).padStart(2, "0")}` }];
    const july = (year) => ({ type: "visited", date: `${year}-07-${String((i % 20) + 5).padStart(2, "0")}` });
    if (i % 5 === 0) events.push({ type: "planned", date: day((i % 6) + 1), end: day((i % 6) + 5) });
    if (i % 5 === 1) events.push({ type: "planned", date: day(-1 - (i % 3)), end: day(2 + (i % 3)) });
    if (i % 5 === 2) events.push(july(season - 1), { ...july(season), type: "returned" });
    if (i % 5 === 3) events.push(july(season - 1), { type: "contacted", date: `${season}-04-10`, note: "Aviso de apertura" });
    if (i % 5 === 4) events.push(july(season));
    // six clients with a full story, so the follow-up can be seen
    if (i % 5 === 0 && i < 30) {
      const next = events.pop();
      events[0].note = "Dejó sus datos para recibir novedades";
      events.push(
        { ...july(season - 1), type: "planned", note: "Pidió fechas para julio" },
        { ...july(season - 1), note: "Primera semana en el centro" },
        { type: "contacted", date: `${season}-04-10`, note: "Aviso de apertura de temporada" },
        { ...july(season), type: "returned", note: "Volvió con su familia" },
        { ...next, note: "Confirmó las fechas por correo" },
      );
    }
    return {
      id: `seed-${i + 1}`,
      name,
      email: `${normalizeName(name).replace(" ", ".")}.${i + 1}@example.com`,
      phone: i % 4 === 0 ? `+00 000 000 ${String(i).padStart(4, "0")}` : "",
      lang: ["es", "es", "es", "en", "pt"][(i + Math.floor(i / 7)) % 5],
      level: Object.keys(LEVELS)[i % 3],
      origin: ORIGINS[(i * 3) % 4],
      promo: i % 3 !== 0,
      events,
    };
  });
  // three duplicate pairs: by email, by phone and by name
  const twin = (of, id, changes) => ({
    ...clients[of],
    ...changes,
    id,
    events: [{ type: "contacted", date: `${season}-08-02`, note: "Consulta en el mostrador" }],
  });
  clients.push(
    twin(2, "seed-38", { name: "Carla D.", origin: "Hotel" }),
    twin(8, "seed-39", { name: "Inés (rental)", email: "rental.39@example.com", origin: "Rental" }),
    twin(11, "seed-40", { name: clients[11].name.toUpperCase(), email: "boleteria.40@example.com", origin: "Boletería" }),
  );
  return clients;
}

export const SLOPE_NAMES = ["Venus I", "Eros I", "Neptuno I", "Minerva I", "Apolo"];

export function seedMountain(today) {
  const at = (hour, minute) => Math.min(today.getTime(), new Date(today.getFullYear(), today.getMonth(), today.getDate(), hour, minute).getTime());
  const slopes = [
    ["venus", true, "done", "Máquina 1", at(7, 10)],
    ["eros", true, "done", "Máquina 2", at(6, 45)],
    ["neptuno", false, "working", "Máquina 3", at(7, 32)],
    ["minerva", false, "pending", "", at(5, 50)],
    ["apolo", false, "pending", "", at(5, 50)],
  ].map(([id, open, work, machine, changedAt], i) => ({ id, name: SLOPE_NAMES[i], open, work, machine, changedAt }));
  const log = slopes
    .filter((s) => s.work !== "pending")
    .map((s) => ({ at: s.changedAt, slopeId: s.id, machine: s.machine, what: s.work }));
  return { slopes, hazards: [], log };
}

// Stored data can be edited by hand: anything with an unexpected shape is replaced by the sample data.
const isObject = (value) => Boolean(value) && typeof value === "object";
const strings = (object, keys) => keys.every((k) => typeof object[k] === "string");
const oneOf = (object, value) => typeof value === "string" && Object.hasOwn(object, value);
const optional = (value) => value === undefined || typeof value === "string";
const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

const validEvent = (e) => isObject(e) && oneOf(EVENTS, e.type) && isDate(e.date) && (e.end === undefined || e.end === "" || isDate(e.end)) && optional(e.note);
const validClient = (c) =>
  isObject(c) && strings(c, ["id", "name", "email", "phone", "origin"]) && oneOf(LANGS, c.lang) && oneOf(LEVELS, c.level) &&
  typeof c.promo === "boolean" && Array.isArray(c.events) && c.events.every(validEvent);

export const STORES = {
  clients: {
    seed: seedClients,
    valid: (data) => Array.isArray(data) && data.every(validClient),
  },
  mountain: {
    seed: seedMountain,
    valid: (data) =>
      isObject(data) && ["slopes", "hazards", "log"].every((k) => Array.isArray(data[k]) && data[k].every(isObject)) &&
      data.slopes.length === SLOPE_NAMES.length &&
      data.slopes.every((s) => strings(s, ["id", "name", "machine"]) && typeof s.open === "boolean" && oneOf(WORK, s.work) && Number.isFinite(s.changedAt)) &&
      data.hazards.every((h) => strings(h, ["id", "slopeId", "type", "note", "machine"]) && Number.isFinite(h.at)) &&
      data.log.every((e) => strings(e, ["slopeId", "machine", "what"]) && (oneOf(WORK, e.what) || e.what === "open" || e.what === "closed") && Number.isFinite(e.at)),
  },
};

// Snow groomer simulation. The operator reports work; only the slope manager opens or closes.
export const WORK = { pending: "Pendiente", working: "En trabajo", winch: "Malacate puesto", done: "Terminada" };
export const MACHINES = ["Máquina 1", "Máquina 2", "Máquina 3"];
export const HAZARDS = ["Piedra", "Poca nieve", "Hielo", "Otro"];
export const isBlocked = (slope) => slope.work === "working" || slope.work === "winch";

const changeSlope = (mountain, slopeId, changes, entry) => ({
  ...mountain,
  slopes: mountain.slopes.map((s) => (s.id === slopeId ? { ...s, ...changes } : s)),
  log: [...mountain.log, { ...entry, slopeId }],
});

export function setWork(mountain, slopeId, work, machine, now) {
  const slope = mountain.slopes.find((s) => s.id === slopeId);
  if (!slope || !WORK[work] || slope.work === work) return mountain;
  // a slope with work or the winch on it closes by itself
  const open = isBlocked({ work }) ? false : slope.open;
  return changeSlope(mountain, slopeId, { work, machine, open, changedAt: now }, { at: now, machine, what: work });
}

export function setOpen(mountain, slopeId, open, now) {
  const slope = mountain.slopes.find((s) => s.id === slopeId);
  if (!slope || slope.open === open || (open && isBlocked(slope))) return mountain;
  return changeSlope(mountain, slopeId, { open, changedAt: now }, { at: now, machine: "", what: open ? "open" : "closed" });
}
