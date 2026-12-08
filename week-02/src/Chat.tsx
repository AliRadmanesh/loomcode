import { useChat } from "@ai-sdk/react";
import { useState } from "react";

export function Chat() {
  // With no transport given, useChat POSTs the full message history to /api/chat.
  const { messages, sendMessage, status, error, regenerate, stop } = useChat();
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || busy) return;
    sendMessage({ text: input });
    setInput("");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: 12, boxSizing: "border-box" }}>
      <div style={{ flex: 1, overflowY: "auto" }}>
        {messages.map((m) => (
          <div key={m.id} style={{ margin: "8px 0", whiteSpace: "pre-wrap" }}>
            <strong>{m.role === "user" ? "You" : "Agent"}: </strong>
            {m.parts.map((part, i) => (part.type === "text" ? <span key={i}>{part.text}</span> : null))}
          </div>
        ))}
        {status === "submitted" && <div style={{ color: "#888" }}>Thinking…</div>}
        {error && (
          <div style={{ color: "crimson", margin: "8px 0" }}>
            Error: {error.message}{" "}
            <button type="button" onClick={() => regenerate()}>Retry</button>
          </div>
        )}
      </div>

      <form onSubmit={submit} style={{ display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe a diagram…"
          style={{ flex: 1, minWidth: 0, padding: 8 }}
          autoFocus
        />
        {busy ? (
          <button type="button" onClick={() => stop()}>Stop</button>
        ) : (
          <button type="submit">Send</button>
        )}
      </form>
    </div>
  );
}
