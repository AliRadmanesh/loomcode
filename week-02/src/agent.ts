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

export const SYSTEM_PROMPT =
  "You are a helpful assistant that helps users design diagrams.";
