import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import type { Spec } from "./tools";

// Pure functions only: values in, values out. No React, no Excalidraw runtime,
// no browser globals, so the headless eval harness (Step 4) can reuse them.

// Return a problem description, or null if the specs are safe to add.
export function checkSpecs(existingIds: ReadonlySet<string>, specs: readonly Spec[]): string | null {
  const seen = new Set<string>();
  for (const s of specs) {
    if (existingIds.has(s.id)) return `id "${s.id}" already exists on the canvas; choose a different id`;
    if (seen.has(s.id)) return `id "${s.id}" is used more than once in this call`;
    seen.add(s.id);
    if (s.type === "text" && !s.label) return `element "${s.id}" has type "text" but no label`;
  }
  return null;
}

// Expand our compact Spec into Excalidraw's "skeleton" format, which
// convertToExcalidrawElements then turns into full elements.
export function toSkeletons(specs: readonly Spec[]): ExcalidrawElementSkeleton[] {
  return specs.map((s): ExcalidrawElementSkeleton => {
    if (s.type === "text") {
      return { type: "text", id: s.id, x: s.x, y: s.y, text: s.label! };
    }
    if (s.type === "arrow") {
      return {
        type: "arrow",
        id: s.id,
        x: s.x,
        y: s.y,
        width: s.width,
        height: s.height,
        ...(s.label ? { label: { text: s.label } } : {}),
      };
    }
    return {
      type: s.type,
      id: s.id,
      x: s.x,
      y: s.y,
      width: s.width,
      height: s.height,
      ...(s.label ? { label: { text: s.label } } : {}),
    };
  });
}
