import type { UIMessage } from "ai";
import index from "./index.html";
import { runTurn } from "./src/loop";

// Serving only: routes in, responses out. All agent logic lives in src/.
const server = Bun.serve({
  routes: {
    "/": index,
    "/api/chat": {
      POST: async (req) => {
        const { messages } = (await req.json()) as { messages: UIMessage[] };
        return runTurn(messages);
      },
    },
  },
  development: true,
});

console.log(`week-02 running at ${server.url}`);
