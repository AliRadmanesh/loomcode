import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { model, SYSTEM_PROMPT } from "./agent";
import { tools } from "./tools";

const MAX_STEPS = 10;

// One turn: the full UI message history in, a streaming HTTP response out.
export async function runTurn(messages: UIMessage[]): Promise<Response> {
  const result = streamText({
    model,
    instructions: SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: stepCountIs(MAX_STEPS),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // By default the SDK hides server errors from the client. This is a
      // local dev app, so show the real message to make failures debuggable.
      onError: (error) => {
        console.error(error);
        return error instanceof Error ? error.message : String(error);
      },
    }),
  });
}
