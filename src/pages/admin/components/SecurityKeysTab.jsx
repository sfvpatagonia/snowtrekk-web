import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { startRegistration } from "@simplewebauthn/browser";
import webauthnService from "@/services/webauthn";

const MFA_MESSAGE =
  "To add another key, log out and log in again using one of your keys.";
const MFA_DELETE_MESSAGE =
  "To delete a key, log out and log in again using one of your keys.";

const fmt = (d) => (d ? dayjs(d).format("YYYY-MM-DD HH:mm") : "—");

export default function SecurityKeysTab({ onKeysChange }) {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type, text }

  const load = useCallback(async () => {
    const res = await webauthnService.getCredentials();
    if (res.ok) {
      setKeys(res.credentials || []);
      onKeysChange?.((res.credentials || []).length);
    } else {
      setFeedback({ type: "error", text: res.message || "Could not load security keys" });
    }
    setLoading(false);
  }, [onKeysChange]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (busy) return;
    if (trimmed.length < 1 || trimmed.length > 64) {
      setFeedback({ type: "error", text: "Nickname is required (1-64 characters)." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const opts = await webauthnService.getRegisterOptions();
      if (!opts.ok) {
        setFeedback({
          type: "error",
          text: opts.mfaRequired ? MFA_MESSAGE : opts.message || "Could not start registration",
        });
        return;
      }

      let attestation;
      try {
        attestation = await startRegistration({ optionsJSON: opts.options });
      } catch (error) {
        if (error?.name === "InvalidStateError") {
          setFeedback({ type: "error", text: "This key is already registered." });
        } else if (error?.name === "NotAllowedError" || error?.name === "AbortError") {
          setFeedback({ type: "error", text: "Cancelled or timed out. Try again." });
        } else {
          setFeedback({ type: "error", text: "Security key registration failed." });
        }
        return;
      }

      const res = await webauthnService.verifyRegistration(attestation, trimmed);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.mfaRequired
            ? MFA_MESSAGE
            : res.status === 409
              ? "This key is already registered."
              : res.message || "Security key registration failed.",
        });
        return;
      }
      setNickname("");
      setFeedback({ type: "ok", text: "Security key added." });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (key) => {
    if (busy) return;
    if (!window.confirm(`Delete the security key "${key.nickname}"?`)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await webauthnService.deleteCredential(key.id);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.mfaRequired
            ? MFA_DELETE_MESSAGE
            : res.status === 409
              ? "You can't delete your last key."
              : res.message || "Could not delete the key.",
        });
        return;
      }
      setFeedback({ type: "ok", text: "Security key deleted." });
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 py-8 text-main-0 dark:text-main-1000 max-w-2xl">
      <h2 className="text-xl font-semibold">Security keys</h2>

      {loading ? (
        <p>Loading…</p>
      ) : keys.length === 0 ? (
        <p className="opacity-70">No security keys registered.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {keys.map((k) => (
            <li
              key={k.id}
              className="flex items-center justify-between gap-4 bg-main-50 dark:bg-main-950 p-3 rounded-md"
            >
              <div className="text-sm">
                <p className="font-semibold">{k.nickname}</p>
                <p className="opacity-70">
                  Created {fmt(k.createdAt)} · Last used {fmt(k.lastUsedAt)}
                </p>
              </div>
              <button
                className="button"
                type="button"
                disabled={busy}
                onClick={() => handleDelete(k)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="flex flex-col gap-2">
        <h3 className="font-semibold">Add security key</h3>
        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="e.g. sergio-S1"
          maxLength={64}
          disabled={busy}
          className="w-full rounded-md p-2 bg-main-50 dark:bg-main-950 text-main-0 dark:text-main-1000"
        />
        <p className="text-xs opacity-70">
          When the browser asks, choose &quot;Security key&quot; (USB/NFC). Do not save a
          passkey on this device.
        </p>
        <button className="button self-start" type="submit" disabled={busy}>
          {busy ? "Waiting…" : "Add security key"}
        </button>
      </form>

      {feedback && (
        <p
          role="alert"
          className={feedback.type === "ok" ? "text-green-600" : "text-red-600"}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
}
