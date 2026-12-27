import { useState } from "react";
import LandscapeIcon from "@mui/icons-material/Landscape";

// A photo that is missing or fails: a plain block with a mountain.
export default function Photo({ src, className = "", ...rest }) {
  const [failed, setFailed] = useState(null);
  if (!src || failed === src)
    return (
      <span className={`st-noph ${className}`} aria-hidden="true">
        <LandscapeIcon />
      </span>
    );
  return <img className={className || undefined} src={src} alt="" loading="lazy" onError={() => setFailed(src)} {...rest} />;
}
