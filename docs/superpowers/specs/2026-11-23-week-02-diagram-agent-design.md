# Week 02 — Excalidraw Diagram Agent Design

**Date:** 2026-11-23
**Status:** Approved

## Purpose

A browser app: an Excalidraw canvas on the left, a chat on the right.
The model draws and edits diagrams by calling tools that act on the
canvas. The real deliverable is the **eval suite** around it (golden
dataset, at least 4 scorers, at least 2 measured improvements). The
step-by-step route is in `week-02/LEARNING_GUIDE.md`.

## Why a framework this week (Vercel AI SDK)

Week 01 hand-rolled the tool loop, prompt assembly, and memory, so
those mechanics are already understood. Week 02 is about **evals**, and
it adds a problem Week 01 never had: the tools run in the browser (only
the browser has the canvas), while the model call runs on the server.

The AI SDK provides exactly the two pieces needed for that split:

- `streamText` on the server: streams tokens and tool calls to the
  client and runs the multi-step tool loop (`stopWhen`).
- `useChat` in the browser: holds chat state, renders the stream, and
  lets the client execute a tool call (`onToolCall`) and send its
  result back for the next model step.

Hand-rolling this streaming protocol would teach nothing new for this
week's focus and would eat the time the evals need.

## Stack

- `ai` + `@ai-sdk/openai` pointed at OpenRouter (`OPENROUTER_BASE_URL`,
  `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`). The provider's default
  model call is the Responses API, which matches `AGENTS.md`.
- `@ai-sdk/react` (`useChat`), React 19, `@excalidraw/excalidraw`.
- `Bun.serve` serves both `POST /api/chat` and `index.html` (Bun's
  HTML import bundles the `.tsx`). No Vite, no separate bundler.
- The API key stays on the server; the browser only talks to
  `/api/chat`.

## Layout

`week-02/server.ts` is the entry point (`bun run dev week-02`). UI code
lives in `week-02/src/`, evals in `week-02/eval/`. Each file is
introduced in the guide step that first needs it, not before.
