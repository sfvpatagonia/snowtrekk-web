import { useEffect, useRef, useState } from "react";
import dayjs from "dayjs";
import BasicModal from "@/components/basicModal/BasicModal";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import messageReplies from "@/services/messageReplies";

const MAX_BODY = 5000;

const TYPE_LABELS = {
  footer_contact: "Contact us",
  suggestion_tab: "Suggestion",
};

const AdminMessageModal = ({ open, onClose, message, sourceType }) => {
  const [copied, setCopied] = useState(false);
  const [replies, setReplies] = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: "error", text }
  const sendingRef = useRef(false);

  const messageId = message?.id;
  const defaultSubject = `Re: Snowtrekk - ${
    message?.type ? TYPE_LABELS[message.type] || message.type : "Message"
  }`;

  useEffect(() => {
    setSubject("");
    setBody("");
    setFeedback(null);
    setReplies([]);
    sendingRef.current = false;
    setSending(false);
    if (!open || !messageId || !sourceType) return;

    let cancelled = false;
    setLoadingReplies(true);
    messageReplies.getReplies(sourceType, messageId).then((res) => {
      if (cancelled) return;
      if (res?.ok) setReplies(res.replies || []);
      else setFeedback({ type: "error", text: res?.message || "Could not load replies" });
      setLoadingReplies(false);
    });
    return () => {
      cancelled = true;
    };
  }, [open, messageId, sourceType]);

  const handleSend = async () => {
    const trimmed = body.trim();
    if (!trimmed || sendingRef.current || !messageId) return;
    if (!window.confirm(`Send this reply to ${message?.email || "the sender"} from info@snowtrekk.com?`)) return;

    sendingRef.current = true;
    setSending(true);
    setFeedback(null);
    const sentFor = messageId;
    const res = await messageReplies.sendReply(sourceType, messageId, {
      body: trimmed,
      subject: subject.trim() || undefined,
    });
    sendingRef.current = false;
    setSending(false);
    if (sentFor !== messageId) return;

    if (res?.reply) setReplies((prev) => [...prev, res.reply]);
    if (res?.ok) {
      setBody("");
      setSubject("");
    } else if (res?.reply?.status === "failed") {
      setFeedback({ type: "error", text: "Not sent — saved as failed" });
    } else {
      setFeedback({ type: "error", text: res?.message || "Could not send reply" });
    }
  };

  const fullText =
    message?.message ?? message?.suggestion ?? message?.description ?? "";
  const dateValue = message?.updatedAt ?? message?.createdAt ?? null;
  const formattedDate = dateValue
    ? dayjs(dateValue).format("YYYY-MM-DD HH:mm")
    : null;
  const typeLabel = message?.type
    ? TYPE_LABELS[message.type] || message.type
    : null;

  const handleCopyEmail = () => {
    if (!message?.email || !navigator.clipboard) return;

    navigator.clipboard
      .writeText(message.email)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <BasicModal open={open} setOpen={onClose}>
      <div className="flex flex-col gap-3 bg-main-100 dark:bg-main-900 p-8 rounded-lg max-w-xl w-full">
        <div className="flex items-center gap-2">
          <MailOutlineIcon color="info" />
          <h3 className="text-main-0 dark:text-main-1000 text-lg font-semibold">
            {typeLabel || "Message"}
          </h3>
        </div>

        {message?.name && (
          <p className="text-main-0 dark:text-main-1000">
            <strong>Name:</strong> {message.name}
          </p>
        )}

        {message?.email && (
          <p className="text-main-0 dark:text-main-1000">
            <strong>Email:</strong> {message.email}
          </p>
        )}

        {formattedDate && (
          <p className="text-main-0 dark:text-main-1000">
            <strong>Date:</strong> {formattedDate}
          </p>
        )}

        <div
          className="text-main-0 dark:text-main-1000 bg-main-50 dark:bg-main-950 p-4 rounded-md"
          style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
        >
          {fullText}
        </div>

        <div className="flex flex-col gap-2">
          <h4 className="text-main-0 dark:text-main-1000 font-semibold">Replies</h4>
          {loadingReplies && (
            <p className="text-main-0 dark:text-main-1000 text-sm">Loading…</p>
          )}
          {!loadingReplies && replies.length === 0 && (
            <p className="text-main-0 dark:text-main-1000 text-sm opacity-70">No replies yet.</p>
          )}
          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {replies.map((r) => (
              <div
                key={r.id}
                className="text-main-0 dark:text-main-1000 bg-main-50 dark:bg-main-950 p-3 rounded-md text-sm"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span>
                    {dayjs(r.createdAt).format("YYYY-MM-DD HH:mm")} ·{" "}
                    {[r.author?.name, r.author?.lastName].filter(Boolean).join(" ") || "Admin"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs text-white ${
                      r.status === "sent" ? "bg-green-600" : "bg-red-600"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{r.body}</div>
              </div>
            ))}
          </div>
        </div>

        {message?.email && (
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={defaultSubject}
              maxLength={200}
              disabled={sending}
              className="w-full rounded-md p-2 bg-main-50 dark:bg-main-950 text-main-0 dark:text-main-1000"
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, MAX_BODY))}
              maxLength={MAX_BODY}
              rows={5}
              disabled={sending}
              placeholder="Write your reply…"
              className="w-full rounded-md p-2 bg-main-50 dark:bg-main-950 text-main-0 dark:text-main-1000"
            />
            <div className="flex justify-between text-xs text-main-0 dark:text-main-1000 opacity-70">
              <span>Reply is sent from info@snowtrekk.com and saved here.</span>
              <span>
                {body.length}/{MAX_BODY}
              </span>
            </div>
            {feedback && (
              <p className="text-red-600 text-sm" role="alert">
                {feedback.text}
              </p>
            )}
            <button
              className="button"
              type="button"
              onClick={handleSend}
              disabled={sending || !body.trim()}
            >
              {sending ? "Sending…" : "Send from info@snowtrekk.com"}
            </button>
          </div>
        )}

        <div className="flex gap-4 justify-end">
          {message?.email && (
            <>
              <button className="button" type="button" onClick={handleCopyEmail}>
                {copied ? "Copied" : "Copy email"}
              </button>
            </>
          )}
          <button className="button" type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </BasicModal>
  );
};

export default AdminMessageModal;
