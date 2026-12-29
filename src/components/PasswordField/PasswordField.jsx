import { useTranslation } from "react-i18next";
import { useState } from "react";
import { IconButton, InputAdornment, TextField } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";

// Drop-in replacement for <TextField type="password" ... /> with a
// show/hide toggle. Forwards every other prop straight through.
function PasswordField(props) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      InputProps={{
        endAdornment: (
          <InputAdornment position="end">
            <IconButton
              onClick={() => setVisible((current) => !current)}
              edge="end"
              tabIndex={-1}
              aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
            >
              {visible ? <VisibilityOffIcon /> : <VisibilityIcon />}
            </IconButton>
          </InputAdornment>
        ),
      }}
    />
  );
}

export default PasswordField;
