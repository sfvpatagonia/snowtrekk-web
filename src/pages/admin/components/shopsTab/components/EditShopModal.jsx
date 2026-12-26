import { useState, useEffect } from "react";
import { Modal, TextField, CircularProgress, Box } from "@mui/material";
import { useSelector } from "react-redux";
import admin from "../../../../../services/admin";
import PhoneInput from "../../../../../components/PhoneInput";
import ExtraList from "./ExtraList";
import { checkAlias, checkPhone, toList, MAX_ALIAS_LENGTH } from "@/utils/shopExtras";

const NO_EXTRAS = { aliases: null, otherPhones: null }; // null = untouched
const NO_DRAFTS = { aliases: "", otherPhones: "" };

const SERVER_ERRORS = {
  "Other names must be a list of texts": "No se pudieron guardar los otros nombres.",
  "Other phones must be a list of texts": "No se pudieron guardar los otros teléfonos.",
  "Invalid phone number — include the country code, e.g. +54 9 294 412 3456":
    "El teléfono o celular principal no es válido. Incluí el código de país.",
};

export default function EditShopModal({
  open,
  setOpen,
  shopData,
  setMessage,
  setError,
  setShops,
}) {
  const [shop, setShop] = useState({ ...shopData });
  const [loading, setLoading] = useState(false);
  const user = useSelector((state) => state.user);
  const [extras, setExtras] = useState(NO_EXTRAS);
  const [drafts, setDrafts] = useState(NO_DRAFTS);
  const [extraErrors, setExtraErrors] = useState(NO_DRAFTS);

  useEffect(() => {
    if (shopData) {
      setShop({ ...shopData });
    }
  }, [shopData]);

  // Reopening the form drops list changes that were never saved.
  useEffect(() => {
    setExtras(NO_EXTRAS);
    setDrafts(NO_DRAFTS);
    setExtraErrors(NO_DRAFTS);
  }, [shopData, open]);

  const listOf = (field) => extras[field] ?? toList(shopData?.[field]);

  const setDraft = (field, value) => {
    setDrafts((prev) => ({ ...prev, [field]: value }));
    setExtraErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const addExtra = (field) => {
    const list = listOf(field);
    const { value, error } =
      field === "aliases"
        ? checkAlias(drafts[field], list, shop.name)
        : checkPhone(drafts[field], list, shop.phone);
    if (error) return setExtraErrors((prev) => ({ ...prev, [field]: error }));
    setExtras((prev) => ({ ...prev, [field]: [...list, value] }));
    setDraft(field, "");
  };

  const removeExtra = (field, index) => {
    setExtras((prev) => ({ ...prev, [field]: listOf(field).filter((_, i) => i !== index) }));
    setExtraErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setShop((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!shop.name) {
      return setError("Shop name is required");
    }

    if (!shop.description) {
      return setError("Shop description is required");
    }

    if (!shop.email) {
      return setError("Shop email is required");
    }

    if (drafts.aliases.trim() || drafts.otherPhones) {
      return setError(
        "Hay un nombre o teléfono escrito sin agregar. Tocá «Agregar» o borralo antes de guardar.",
      );
    }

    setLoading(true);

    // An untouched list is not sent, so the server leaves it as it is.
    const { aliases: _aliases, otherPhones: _otherPhones, ...payload } = shop;
    if (extras.aliases) payload.aliases = extras.aliases;
    if (extras.otherPhones) payload.otherPhones = extras.otherPhones;

    admin
      .updateBasicInfoShop(payload, user.token)
      .then((data) => {
        if (!data.ok) {
          return setError(SERVER_ERRORS[data.message] || data.message);
        }

        const updatedShop = data.body?.updatedShop || shop;

        setMessage("Shop updated successfully");
        setOpen(false);
        if (setShops) {
          setShops((prev) =>
            prev.map((s) => (s.id === shop.id ? { ...s, ...updatedShop } : s)),
          );
        }
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onClose = () => {
    setOpen(false);
  };

  return (
    <Modal open={open} onClose={onClose}>
      <div className="bg-main-100 dark:bg-main-900 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 rounded-lg shadow-lg text-main-black dark:text-main-white flex flex-col gap-4">
        <h2 className="text-2xl font-bold text-black dark:text-white">
          Edit Shop
        </h2>

        <form className="flex flex-col gap-4">
          <div className="flex gap-4">
            <TextField
              label="Shop Name"
              name="name"
              value={shop.name}
              onChange={handleChange}
              fullWidth
            />
            <TextField
              label="Legal Name"
              name="legalName"
              value={shop.legalName}
              onChange={handleChange}
              fullWidth
            />
          </div>

          <TextField
            label="Description"
            name="description"
            value={shop.description || ""}
            onChange={handleChange}
            multiline
            rows={4}
            fullWidth
          />

          <TextField
            label="Email"
            name="email"
            value={shop.email || ""}
            onChange={handleChange}
            fullWidth
          />

          <Box display="flex" alignItems="center" gap={2}>
            <PhoneInput
              label="Phone number"
              value={shop.phone}
              disabled={loading}
              onChange={(newValue) =>
                setShop((prev) => ({ ...prev, phone: newValue }))
              }
            />
            <PhoneInput
              label="Mobile number"
              value={shop.mobile}
              disabled={loading}
              onChange={(newValue) =>
                setShop((prev) => ({ ...prev, mobile: newValue }))
              }
            />
          </Box>

          <TextField
            label="Website"
            name="website"
            value={shop.website || ""}
            onChange={handleChange}
            fullWidth
          />

          <ExtraList
            title="Otros nombres"
            help="Otras formas en que la gente llama a este negocio. Ejemplo: «lo de Mallmann»."
            items={listOf("aliases")}
            error={extraErrors.aliases}
            disabled={loading}
            onAdd={() => addExtra("aliases")}
            onRemove={(index) => removeExtra("aliases", index)}
          >
            <TextField
              label="Nuevo nombre"
              value={drafts.aliases}
              disabled={loading}
              onChange={(e) => setDraft("aliases", e.target.value)}
              inputProps={{ maxLength: MAX_ALIAS_LENGTH }}
              fullWidth
            />
          </ExtraList>

          <ExtraList
            title="Otros teléfonos"
            help="Números además del teléfono principal. Elegí el país y escribí el número."
            items={listOf("otherPhones")}
            error={extraErrors.otherPhones}
            disabled={loading}
            onAdd={() => addExtra("otherPhones")}
            onRemove={(index) => removeExtra("otherPhones", index)}
          >
            <PhoneInput
              label="Nuevo teléfono"
              value={drafts.otherPhones}
              disabled={loading}
              onChange={(value) => setDraft("otherPhones", value)}
            />
          </ExtraList>

          <button className="button" onClick={handleSubmit} disabled={loading}>
            {loading ? <CircularProgress size={24} /> : "Update Shop"}
          </button>
        </form>
      </div>
    </Modal>
  );
}
