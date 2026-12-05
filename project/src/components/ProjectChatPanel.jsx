import { useEffect, useRef, useState } from "react";
import { Loader2, MessageSquare, Send, Users } from "lucide-react";
import useProjectHub from "../hooks/useProjectHub";
import { useAuth } from "../context/AuthContext";

const MAX_MESSAGE_LENGTH = 1000;

export default function ProjectChatPanel({ projectId }) {
  const { userName } = useAuth();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);
  const currentUserNameRef = useRef(userName);
  currentUserNameRef.current = userName;

  const { connected, sendMessage } = useProjectHub(projectId, {
    onUserJoined(user) {
      setMessages((prev) => [
        ...prev,
        {
          id: `joined-${Date.now()}-${prev.length}`,
          type: "system",
          text: `${user} joined the room`,
        },
      ]);
    },
    onReceiveMessage(msg) {
      setMessages((prev) => [
        ...prev,
        {
          id: msg.id ?? `msg-${Date.now()}-${prev.length}`,
          type: "chat",
          senderUserName: msg.senderUserName,
          text: msg.message,
          sentAt: msg.sentAt,
          own: msg.senderUserName === currentUserNameRef.current,
        },
      ]);
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleDraftChange(value) {
    if (value.length <= MAX_MESSAGE_LENGTH) {
      setDraft(value);
    }
  }

  async function handleSend(event) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      await sendMessage(trimmed);
      setDraft("");
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          type: "error",
          text: "Message could not be sent. Check your connection.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex h-[600px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">Project chat</h2>
        </div>
        <span
          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
            connected
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-50 text-slate-500"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              connected ? "bg-emerald-500" : "bg-slate-400"
            }`}
            aria-hidden="true"
          />
          {connected ? "Live" : "Connecting..."}
        </span>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Users className="h-8 w-8 text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-sm text-slate-500">
              No messages in this session yet.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Chat history is live-only — messages appear as teammates send them.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          if (msg.type === "system") {
            return (
              <p
                key={msg.id}
                className="text-center text-xs italic text-slate-400"
              >
                {msg.text}
              </p>
            );
          }
          if (msg.type === "error") {
            return (
              <p
                key={msg.id}
                className="rounded-lg bg-red-50 px-3 py-2 text-center text-xs text-red-600"
              >
                {msg.text}
              </p>
            );
          }
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.own ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                  msg.own
                    ? "rounded-br-sm bg-blue-600 text-white"
                    : "rounded-bl-sm bg-slate-100 text-slate-800"
                }`}
              >
                {!msg.own && (
                  <p className="mb-0.5 text-xs font-semibold text-blue-600">
                    {msg.senderUserName}
                  </p>
                )}
                <p className="whitespace-pre-wrap break-words">{msg.text}</p>
              </div>
              {msg.sentAt && (
                <p className="mt-1 text-[11px] text-slate-400">
                  {new Date(msg.sentAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-slate-200 px-5 py-4"
      >
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <textarea
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              maxLength={MAX_MESSAGE_LENGTH}
              rows={1}
              placeholder={
                connected ? "Type a message..." : "Waiting for connection..."
              }
              disabled={!connected}
              className="block w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
            />
            <p className="mt-1 text-right text-[11px] text-slate-400">
              {draft.length}/{MAX_MESSAGE_LENGTH}
            </p>
          </div>
          <button
            type="submit"
            disabled={!connected || sending || draft.trim().length === 0}
            aria-label="Send message"
            className="mb-6 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
