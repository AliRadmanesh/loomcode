import "dotenv/config";
import { createOpenAI } from "@ai-sdk/openai";

// The agent's identity: which model it runs on and how it is instructed.
// Loaded once at startup, so a missing env var fails fast with a clear message.
const { OPENROUTER_API_KEY, OPENROUTER_BASE_URL, OPENROUTER_MODEL } = process.env;
if (!OPENROUTER_API_KEY || !OPENROUTER_BASE_URL || !OPENROUTER_MODEL) {
  throw new Error("Set OPENROUTER_API_KEY, OPENROUTER_BASE_URL and OPENROUTER_MODEL in .env");
}

const openrouter = createOpenAI({ apiKey: OPENROUTER_API_KEY, baseURL: OPENROUTER_BASE_URL });

export const model = openrouter(OPENROUTER_MODEL);

export const SYSTEM_PROMPT = [
  "You are a diagram assistant. You draw on an Excalidraw canvas by calling the addElements tool.",
  "Coordinates are pixels: x grows to the right, y grows downward. Start drawing near (100, 100).",
  "Shapes are about 160 wide and 80 tall; leave at least 40px between them.",
  "Give every element a short unique id. After drawing, say in one sentence what you drew.",
].join("\n");
