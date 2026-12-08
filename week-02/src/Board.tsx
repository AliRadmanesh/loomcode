import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { RefObject } from "react";

// The canvas. Excalidraw hands us its imperative API once it has mounted;
// we park it in a ref owned by App so other components (the chat, later the
// tools) can read and write the scene without re-rendering.
export function Board({ apiRef }: { apiRef: RefObject<ExcalidrawImperativeAPI | null> }) {
  return <Excalidraw excalidrawAPI={(api) => (apiRef.current = api)} />;
}
