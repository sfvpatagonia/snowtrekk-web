import { parsePhoneNumberFromString } from "libphonenumber-js";

// "Otros nombres" / "Otros teléfonos" (Shop.aliases / Shop.otherPhones).
// Same rules as the server (snowtrekk-server libs/shopAliases.js), which drops
// bad entries silently: we check here so the operator gets told why.
export const MAX_EXTRAS = 20;
export const MAX_ALIAS_LENGTH = 255;

// The DB may hand a JSON column back as a string.
export function toList(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const nameKey = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const phoneKey = (raw) => {
  const parsed = parsePhoneNumberFromString(String(raw || "").trim());
  return parsed?.isValid() ? parsed.number : String(raw || "").replace(/\D/g, "");
};

const FULL = `Se pueden cargar hasta ${MAX_EXTRAS}. Quitá uno para agregar otro.`;

// Both return { value } to append, or { error } to show.
export function checkAlias(draft, list, mainName) {
  const value = draft.replace(/\s+/g, " ").trim();
  const key = nameKey(value);
  if (!value) return { error: "Escribí un nombre antes de tocar Agregar." };
  if (!key) return { error: "El nombre tiene que tener letras o números." };
  if (list.length >= MAX_EXTRAS) return { error: FULL };
  if (key === nameKey(mainName)) return { error: "Ese ya es el nombre principal del negocio." };
  if (list.some((item) => nameKey(item) === key)) return { error: "Ese nombre ya está en la lista." };
  return { value };
}

export function checkPhone(draft, list, mainPhone) {
  const parsed = parsePhoneNumberFromString(String(draft || "").trim());
  if (!parsed?.isValid()) {
    return { error: "El teléfono no es válido. Elegí el país y escribí el número completo." };
  }
  const value = parsed.number;
  if (list.length >= MAX_EXTRAS) return { error: FULL };
  if (value === phoneKey(mainPhone)) return { error: "Ese ya es el teléfono principal." };
  if (list.some((item) => phoneKey(item) === value)) return { error: "Ese teléfono ya está en la lista." };
  return { value };
}
