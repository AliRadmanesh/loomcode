import { CaptureUpdateAction, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { z } from "zod";
import { checkSpecs, toSkeletons } from "./canvas";
import { addElementsInput, type AddResult } from "./tools";

// Runs in the browser: the only place that can touch the real canvas.
// `input` is `unknown` on purpose. It came from a model over the network, so
// we validate it instead of trusting the type.
export function addElements(api: ExcalidrawImperativeAPI, input: unknown): AddResult {
  const parsed = addElementsInput.safeParse(input);
  if (!parsed.success) return { added: [], error: z.prettifyError(parsed.error) };
  const specs = parsed.data.elements;

  const existing = api.getSceneElements();
  const problem = checkSpecs(new Set(existing.map((e) => e.id)), specs);
  if (problem) return { added: [], error: problem };

  // regenerateIds defaults to true, which silently replaces the ids the model
  // chose with random ones. We need them kept: the model refers to elements by
  // id (duplicate check, and later arrows and updates).
  const created = convertToExcalidrawElements(toSkeletons(specs), { regenerateIds: false });
  api.updateScene({
    elements: [...existing, ...created],
    // Makes the agent's drawing undoable with Cmd+Z, like a hand-drawn shape.
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
  return { added: specs.map((s) => s.id) };
}
