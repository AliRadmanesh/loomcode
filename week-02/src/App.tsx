import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useRef } from "react";
import { Board } from "./Board";
import { Chat } from "./Chat";

export function App() {
  // Filled in by <Board/> once Excalidraw mounts. The chat's tools draw through it.
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);

  return (
    <div style={{ display: "flex", height: "100%" }}>
      {/* Excalidraw fills its parent, so the parent needs an explicit height. */}
      <div style={{ flex: "0 0 65%", height: "100%" }}>
        <Board apiRef={apiRef} />
      </div>
      <div style={{ flex: 1, minWidth: 0, height: "100%", borderLeft: "1px solid #ddd" }}>
        <Chat apiRef={apiRef} />
      </div>
    </div>
  );
}
