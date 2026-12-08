import { useChat } from "@ai-sdk/react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { getToolName, isToolUIPart, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import { useState, type RefObject } from "react";
import { addElements } from "./browserTools";

const MAX_TOOL_CALLS = 10;

// The server's step cap can't bound this loop: each client-side tool call ends
// the server's request, and the browser starts a new one. So the browser caps
// itself: stop auto-resubmitting after too many tool calls in one answer.
function shouldResubmit({ messages }: { messages: UIMessage[] }): boolean {
  const last = messages.at(-1);
  const toolCalls = last?.role === "assistant" ? last.parts.filter(isToolUIPart).length : 0;
  return lastAssistantMessageIsCompleteWithToolCalls({ messages }) && toolCalls < MAX_TOOL_CALLS;
}

export function Chat({ apiRef }: { apiRef: RefObject<ExcalidrawImperativeAPI | null> }) {
  // With no transport given, useChat POSTs the full message history to /api/chat.
  const { messages, sendMessage, status, error, regenerate, stop, addToolOutput } = useChat({
    sendAutomaticallyWhen: shouldResubmit,

    // The server streamed a tool call that has no server-side `execute`. We run it here.
    onToolCall({ toolCall }) {
      if (toolCall.dynamic) return;

      if (toolCall.toolName === "addElements") {
        const api = apiRef.current;
        // Report failure to the model instead of throwing, so it can recover.
        const result = api
          ? addElements(api, toolCall.input)
          : { added: [], error: "The canvas is not ready yet" };
        // Not awaited: awaiting inside onToolCall can deadlock (per the SDK docs).
        addToolOutput({ tool: "addElements", toolCallId: toolCall.toolCallId, output: result });
      }
    },
  });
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
            {m.parts.map((part, i) => {
              if (part.type === "text") return <span key={i}>{part.text}</span>;
              if (isToolUIPart(part)) {
                return (
                  <div key={i} style={{ color: "#888", fontSize: 13 }}>
                    ⚙ {getToolName(part)} — {part.state}
                  </div>
                );
              }
              return null;
            })}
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
