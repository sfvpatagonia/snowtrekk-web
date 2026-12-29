import { useTranslation } from "react-i18next";
import { translate } from "@/i18n";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { TextField } from "@mui/material";
import BasicModal from "@/components/basicModal/BasicModal";
import PasswordField from "@/components/PasswordField/PasswordField";
import { addUser } from "@/redux/userSlice";
import userService from "@/services/user";

const initialForm = { name: "", lastName: "", country: "", password: "" };

function TrekkerVerificationModal({ open, setOpen, onSuccess }) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.lastName || !formData.country || !formData.password) {
      setError("trekker.errFields");
      return;
    }

    setLoading(true);
    try {
      const response = await userService.completeVerification(formData);
      if (!response.ok) {
        setError(response.message || "trekker.errVerify");
        return;
      }

      dispatch(addUser(response.body.updatedUser));
      setFormData(initialForm);
      setOpen(false);
      onSuccess();
    } catch (err) {
      console.error(err);
      setError("auth.errGeneric");
    } finally {
      setLoading(false);
    }
  };

  return (
    <BasicModal open={open} setOpen={setOpen}>
      <div className="flex flex-col items-center shadow-lg w-[95%] max-w-[420px] bg-main-100 dark:bg-main-900 rounded-lg p-8 gap-4">
        <h2 className="font-bold text-lg text-center text-main-0 dark:text-main-1000">
          {t("trekker.title")}
        </h2>
        <p className="text-sm text-center text-main-0 dark:text-main-1000">
          {t("trekker.text")}
        </p>

        <form className="flex flex-col gap-2 w-full" onSubmit={handleSubmit}>
          <TextField
            label={t("trekker.name")}
            name="name"
            value={formData.name}
            onChange={handleChange}
            disabled={loading}
          />
          <TextField
            label={t("trekker.lastName")}
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            disabled={loading}
          />
          <TextField
            label={t("trekker.country")}
            name="country"
            value={formData.country}
            onChange={handleChange}
            disabled={loading}
          />
          <PasswordField
            label={t("auth.password")}
            name="password"
            value={formData.password}
            onChange={handleChange}
            disabled={loading}
            helperText={t("reset.passwordRule")}
          />
          {error && <p className="text-red-600 dark:text-red-400 text-sm">{translate(error)}</p>}
          <button className="button" type="submit" disabled={loading}>
            {t(loading ? "reset.saving" : "trekker.confirm")}
          </button>
        </form>
      </div>
    </BasicModal>
  );
}

export default TrekkerVerificationModal;
