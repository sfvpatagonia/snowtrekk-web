import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { iso, newId } from "./logic";
import useDemo from "./useDemo";

const EMPTY = { name: "", contact: "", lang: "", level: "principiante", from: "", to: "", consent: false, promo: false };

export default function Signup() {
  const { t, i18n } = useTranslation();
  const s = (key) => t(`demoLasLenas.form.${key}`);
  const [, update] = useDemo("clients");
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  // the form offers three languages; a visitor in another one starts on English
  const lang = form.lang || (["es", "pt"].includes(i18n.resolvedLanguage) ? i18n.resolvedLanguage : "en");
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value });

  const submit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const contact = form.contact.trim();
    const isEmail = /^\S+@\S+\.\S+$/.test(contact);
    const isPhone = /^\+?[\d\s()-]{6,}$/.test(contact);
    if (!name) return setError("errName");
    if (!isEmail && !isPhone) return setError("errContact");
    if (form.to && (!form.from || form.to < form.from)) return setError("errDates");
    if (!form.consent) return setError("errConsent");
    const events = [{ type: "signup", date: iso(new Date()) }];
    if (form.from) events.push({ type: "planned", date: form.from, end: form.to || form.from });
    update((clients) => [
      ...clients,
      {
        id: newId(),
        name,
        email: isEmail ? contact : "",
        phone: isEmail ? "" : contact,
        lang,
        level: form.level,
        origin: "Snowtrekk",
        promo: form.promo,
        events,
      },
    ]);
    setError("");
    setDone(true);
  };

  if (done)
    return (
      <div className="st-w lld-narrow" role="status">
        <h1 className="st-t">{s("doneTitle")}</h1>
        <p>{s("doneText")}</p>
        <Link className="st-btn" to="/laslenas">{s("back")}</Link>
      </div>
    );

  const field = (key, label, props) => (
    <label>
      {label}
      <input value={form[key]} onChange={set(key)} {...props} />
    </label>
  );
  const select = (key, value, options) => (
    <label>
      {s(key)}
      <select value={value} onChange={set(key)}>
        {options.map((option) => (
          <option key={option} value={option}>{s(option)}</option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="st-w lld-narrow">
      <h1 className="st-t">{s("title")}</h1>
      <p>{s("intro")}</p>
      <form className="lld-form" onSubmit={submit} noValidate>
        {field("name", s("name"), { autoComplete: "name", maxLength: 80, required: true })}
        {field("contact", s("contact"), { autoComplete: "email", maxLength: 80, required: true })}
        {select("lang", lang, ["es", "en", "pt"])}
        {select("level", form.level, ["principiante", "intermedio", "avanzado"])}
        <fieldset>
          <legend>{s("dates")}</legend>
          {field("from", s("from"), { type: "date" })}
          {field("to", s("to"), { type: "date", min: form.from })}
        </fieldset>
        <p className="lld-note">{s("minors")}</p>
        <fieldset>
          <legend>{s("legal")}</legend>
          <label className="lld-check">
            <input type="checkbox" checked={form.consent} onChange={set("consent")} required />
            <span>{s("consent")}</span>
          </label>
          <label className="lld-check">
            <input type="checkbox" checked={form.promo} onChange={set("promo")} />
            <span>{s("promo")}</span>
          </label>
        </fieldset>
        <p className="lld-note">{s("track")}</p>
        {error && <p className="lld-error" role="alert">{s(error)}</p>}
        <button type="submit" className="st-btn">{s("send")}</button>
      </form>
    </div>
  );
}
