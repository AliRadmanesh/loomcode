import { tool } from "ai";
import { z } from "zod";

// The compact shape the model speaks. Deliberately NOT raw Excalidraw JSON:
// ~7 fields instead of ~30, so the model makes fewer mistakes and spends
// fewer tokens. We expand it into real Excalidraw elements ourselves.
export const specSchema = z.object({
  id: z.string().describe("Unique id you choose for this element, e.g. 'start' or 'api-box'"),
  type: z.enum(["rectangle", "ellipse", "diamond", "text", "arrow"]),
  x: z.number().describe("Left edge in pixels. Grows to the right."),
  y: z.number().describe("Top edge in pixels. Grows downward."),
  width: z.number().optional().describe("Width in pixels. For an arrow: horizontal distance to its tip."),
  height: z.number().optional().describe("Height in pixels. For an arrow: vertical distance to its tip."),
  label: z
    .string()
    .optional()
    .describe("Text drawn inside a shape or arrow. Required for type 'text'."),
});

export const addElementsInput = z.object({
  elements: z.array(specSchema).min(1).describe("Elements to add to the canvas"),
});

export type Spec = z.infer<typeof specSchema>;

// What the browser reports back to the model after running the tool.
export type AddResult = { added: string[]; error?: string };

// No `execute` here on purpose: that makes it a CLIENT-side tool. The server
// only declares the name and schema; the browser, which owns the canvas, runs it.
// Imported by the server now, and by the browser and the evals later.
export const tools = {
  addElements: tool({
    description:
      "Add shapes, text, or arrows to the canvas. Elements are added to whatever " +
      "is already there. Every element needs a unique id.",
    inputSchema: addElementsInput,
  }),
};
