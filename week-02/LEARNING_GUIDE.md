# Week 2 — Excalidraw Diagram Agent: Step-by-Step Guide

Route map for **you** to implement. Not a spec. Each step has: goal,
what you build, **how it breaks**, **which eval/grader catches it**, the
fix, and an acceptance check. Skeletons give types/signatures only —
write bodies yourself.

**The loop you repeat every step:**

```
build the simplest thing → add golden cases that expose its weakness
→ run evals, record baseline → see the score fail
→ make ONE change → re-run → write down before/after numbers
```

Breaking things on purpose is the assignment. A step where nothing
fails is a step where you picked cases that were too easy.

**Sources:** `AI-Engineering-Week2-Homework.pdf` (graded bar: golden
dataset, ≥4 scorers, ≥2 measured improvements),
`AI-Engineering-Week2.pdf` (handout), and
`https://github.com/pjsofts/ai-engineering2/blob/main/week2-diagram-workshop/BUILD.md`
(complete reference build — consult *after* you attempt each step).

---

## Setup (once)

- TypeScript + **Bun**, **Vercel AI SDK** (`ai`, `@ai-sdk/openai`,
  `@ai-sdk/react`), model via **OpenRouter** (`OPENROUTER_API_KEY`,
  `OPENROUTER_BASE_URL`, `OPENROUTER_MODEL` — same `.env` as week-01).
- Frontend: React + `@excalidraw/excalidraw`, served by Bun itself
  (`Bun.serve` with an HTML import — no separate bundler, no Vite).
- Per `AGENTS.md`: record in the design doc *why* the AI SDK is used
  (its `streamText` tool loop + `useChat` hook).
- Week dirs never import each other. Copy anything needed from week-01.

Suggested layout:

```
week-02/
  server.ts            # Bun.serve: POST /api/chat (streamText) + serves index.html
  index.html
  src/
    main.tsx           # React entry
    App.tsx            # layout: canvas | chat
    Chat.tsx           # useChat UI
    Board.tsx          # <Excalidraw/> wrapper + the API ref
    tools.ts           # tool schemas (shared by server, browser, evals)
    canvas.ts          # pure functions over an element array (the headless canvas)
    serialize.ts       # canvas → compact text for the model
    prompt.ts          # system prompt builder
  eval/
    golden.json
    sim-canvas.ts      # Excalidraw-free canvas for headless runs
    scorers.ts
    judge.ts           # LLM grader (later step)
    run.ts             # driver → results/<timestamp>.json
    report.ts          # scorer × category table
  results/             # saved raw runs (re-score later without re-running)
  NOTES.md  EVAL.md
```

---

## Part A — Build the UI (no evals yet; just get it working)

### Step 1 — Chat UI that works, alone

**Goal:** a full-page chat. Type, get a streamed reply. No tools, no canvas.

**Build:** `POST /api/chat` calling `streamText` with the OpenRouter
model, returning the UI-message stream response; `Chat.tsx` using
`useChat`.

**Done when:** tokens stream in live, history persists across turns in
the page, errors show a message instead of a blank screen.

**Pitfall:** the API key lives only on the server. The browser never
sees it.

### Step 2 — Move chat to the right, Excalidraw on the left

**Goal:** two panels. Left ~65%: `<Excalidraw />` you can draw on by
hand. Right ~35%: the chat from Step 1.

**Build:** `App.tsx` flex layout; `Board.tsx` captures the
`excalidrawAPI` (via the `excalidrawAPI` prop) into a ref/context so
other code can read/write the scene.

**Done when:** you can hand-draw a box on the left and chat on the
right at the same time; resizing doesn't break the canvas (Excalidraw
needs a parent with explicit height).

**Pitfall:** import `@excalidraw/excalidraw/index.css` or the canvas
renders unstyled.

### Step 3 — First tool: `addElements`, running in the browser

**Goal:** model calls a tool; a shape appears on the real canvas.

**Why client-side:** the canvas only exists in the browser. The server
streams the tool call; the browser executes it against
`excalidrawAPI`, then sends the result back (`onToolCall` /
`addToolResult` in `useChat`). Server-side tools can't touch the scene.

**Build:** one tool, `addElements`, with a **compact** schema (type,
x, y, width, height, label) — not raw Excalidraw JSON. Expand with
`convertToExcalidrawElements`, then `updateScene`.

```ts
type Spec = { id: string; type: "rectangle"|"ellipse"|"diamond"|"text"|"arrow";
              x: number; y: number; width?: number; height?: number; label?: string };
// tool result returned to the model:
type AddResult = { added: string[]; error?: string };
```

**Done when:** "draw a box labeled Start" puts a labeled rectangle on
the canvas and the model replies about it.

**Pitfalls:** add a step cap (`stopWhen: stepCountIs(10)`) so a
confused model can't loop forever. Keep `canvas.ts` pure (array in,
array out) — Step 4 reuses it headlessly.

---

## Part B — Evals: break it, measure it, fix it

### Step 4 — Headless harness + golden v1 + first scorer

**Goal:** run the same prompts and same tools **without a browser**, so
you can run 20 cases in a minute.

**Build:**
- `sim-canvas.ts`: an array-backed canvas implementing the same
  `addElements` behavior (mimic what `convertToExcalidrawElements`
  produces: ids, default sizes, label → bound text).
- `golden.json` v1, ~8 cases, category `create`:
  "draw a box labeled Start", "Start → Process → End flowchart",
  "three boxes in a row". Each case has `expectedCharacteristics`
  (properties, never one exact output).
- `run.ts`: per case, fresh private canvas, identical tool code path,
  catch errors per case, save `results/<timestamp>.json` (reply, final
  canvas, duration, error).
- **Scorer 1 — Schema** (deterministic): every element has valid type,
  numeric x/y, required fields. Returns `0..1`, or `null` if not
  applicable.

```ts
type Case = { id: string; category: "create"|"modify"|"domain"|"edge";
              prompt: string; seed?: unknown; expectedCharacteristics: string[] };
type Scorer = (c: Case, out: { elements: Element[]; text: string }) => number | null;
```

**Done when:** `bun run eval week-02` prints one row: Schema average.
Scoring is a separate step from running — raw results are saved so you
can re-score after improving a scorer.

**Pitfall:** score the **final canvas**, not the model's chat text.
Diagrams are structured data; that is why they're checkable in code.

### Step 5 — Connect things: arrows (start → middle → end)

**Break it:** the model draws three boxes and three arrows, but arrows
sit at guessed coordinates, point at nothing, or aren't *bound* to the
shapes. Looks fine at a glance; drag a box and the arrow stays behind.

**Add:**
- Cases: "Start → Process → End", "decision with Yes/No branches",
  "4-step linear flow".
- **Scorer 2 — Structure:** parse counts from expectations ("3
  rectangles", "2 arrows"), compare to actual, partial credit.
- **Scorer 3 — Connectivity:** every arrow has both a start and end
  binding to existing element ids; no dangling arrows.

**Fix candidates (try one at a time, measure each):**
1. Tool schema: arrows take `fromId` / `toId` instead of coordinates;
   you compute endpoints and bindings.
2. Few-shot example inside the tool *description*.

**Gotcha:** bindings only resolve **within one batch** of
`convertToExcalidrawElements`. An arrow added in a *later* call to
shapes from an *earlier* call needs a manual two-sided patch (arrow
→ shape and shape's `boundElements` → arrow). Your sim canvas must
mimic this or the eval lies.

**Done when:** Connectivity goes from low to ~1.0 on the linear
cases. Record before/after.

### Step 6 — The model must know what's on the board

**Break it:** user draws/gets a diagram, then says "make the login box
red" or "add a Cache after the API." The model has never seen the
canvas, so it redraws everything (duplicates, lost ids) or invents ids.

**Add:**
- Category `modify` with a `seed`: a fabricated prior conversation
  (user prompt + tool call + tool result) plus starting canvas, so the
  request is meaningful. Build it in a `buildSeed(case)` helper.
- **Scorer 4 — Preservation:** on `modify` cases, did the seed's
  element ids survive untouched (except the intended change)?
  Embarrassingly low is expected.

**Fix, two techniques (this is your improvement #1):**
1. `queryCanvas()` tool — returns current state on demand.
2. **Context engineering:** each turn, rebuild the system prompt with a
   **compact serialized canvas** — one line per element
   (`id | type | "label" | x,y wxh | →targetId`), ~300 chars for five
   elements vs. thousands of tokens of raw JSON. Rebuild fresh every
   turn; never let a stale copy accumulate.

```ts
function serializeCanvas(c: Element[]): string;
function buildSystemPrompt(base: string, c: Element[]): string;
```

Also give `updateElements` (batch, by id) here so "make it red" has a
tool that isn't "regenerate."

**Done when:** Preservation rises sharply (roughly doubles or better).
If it doesn't move, something is wired wrong — debug before moving on.

### Step 7 — Don't collide

**Break it:** "add a Cache and a Queue" — new boxes land on top of
existing ones, arrows run through shapes, labels overflow.

**Add:**
- Cases: add-to-existing-diagram (3–4 seeded shapes), "add 3 more
  services", dense grid of 8 boxes.
- **Scorer 5 — Overlap:** pairwise bounding-box intersection among
  non-text shapes; score = 1 − overlapping pairs / total pairs (or
  stricter: any overlap → 0). Optionally penalize arrows crossing
  unrelated shapes.

**Fix (pair "evidence after" with "advice before"):**
1. **After:** `addElements` result includes `overlaps: [idA, idB]`; the
   prompt tells the model to resolve them next call.
2. **Before:** a fixed layout grid in the prompt (origin, box size,
   horizontal/vertical stride, "place new elements at the next free
   cell") — or have the tool compute the next free slot.

**Done when:** Overlap ≈ 1.0 on seeded-add cases. Note which of the
two fixes moved the number more — that's a good EVAL.md finding.

### Step 8 — Full CRUD

**Break it:** user says "remove the cache" or "swap A and B" — model
rewrites the whole diagram or leaves orphan arrows.

**Add:** `removeElements` (explicit — the only way to lose something;
must also drop/repair arrows bound to removed shapes), cases for
remove/rename/reconnect. Put a worked example call in each tool's
description.

**Scorers:** extend Preservation to allow *intended* removals; add
**NoOrphans** (no arrow referencing a missing id).

**Done when:** Preservation ≈ 100% on modify cases, NoOrphans 1.0.

### Step 9 — System-design diagrams

**Break it:** "draw an OAuth PKCE flow" / "microservices behind an API
gateway with a queue and DB" → generic "Server 1", wrong topology,
unreadable layout.

**Add:**
- Category `domain`, 5–6 cases: OAuth PKCE, 3-tier web app, event-driven
  pipeline, CI/CD, K8s ingress → service → pod, a hand-made case of
  *your own* project.
- **Scorer 6 — Keywords:** expected domain terms appear in
  labels/text (case-insensitive, synonyms allowed).
- **Scorer 7 — LLM judge** (graded rubric, at most one LLM judge in the
  suite): "does the topology match: client → gateway → services →
  DB? are arrows directional and sensibly labeled?" Return 0..1 with a
  one-line reason. Keep it a separate `judge.ts`; deterministic scorers
  stay model-free. Spot-check the judge against your own opinion on 5
  cases before trusting it.

**Fix candidates:**
1. Layout planning: a separate model call first outputs a layers/rows
   plan (e.g. "row 1: client; row 2: gateway; row 3: services"), then
   tools draw it.
2. Reflection: after drawing, show the model its serialized canvas and
   ask for concrete problems; allow one repair turn.
3. *(Optional)* private-knowledge RAG (`searchKnowledge`) — check
   OpenRouter embeddings support first; keyword/TF-IDF over a few
   markdown docs is an acceptable fallback.

**Done when:** Keywords + Judge improve on domain cases; Overlap and
Connectivity haven't regressed (rerun the **whole** suite each time).

---

## Part C — Close it out

### Step 10 — Edge cases, regressions, write-up

- Category `edge`: empty prompt, "draw something" (vague), 25 boxes,
  non-English labels, labels with `<` `&`, a request with no diagram
  ("what is a queue?" → no canvas change expected), and one
  "drawing is wrong" case where the user complains and the model must
  fix its earlier output.
- Keep a **regression table**: one row per change, columns = every
  scorer. A change that raises one number and drops another is a
  finding, not a failure.
- `EVAL.md` (half a page): techniques applied, before/after digits from
  saved results files, and **one technique that didn't move its
  number plus your honest theory why** — a reported dud scores full
  marks.
- Capture a 5–8 turn transcript or screen recording: create, connect,
  modify safely, add without collision, one system-design diagram.

### The flywheel (optional)

Every time you manually undo or reject the agent's drawing in the UI,
that's a labeled mistake. Log (canvas, request, what went wrong) and
turn it into a new golden case. Dataset grows where the agent is
actually weak.

---

## Scorecard you are building toward

| Scorer | Type | Introduced | Targets |
|---|---|---|---|
| Schema | deterministic | Step 4 | valid elements |
| Structure | deterministic | Step 5 | right counts/types |
| Connectivity | deterministic | Step 5 | arrows bound both ends |
| Preservation | deterministic | Step 6 | modify doesn't destroy |
| Overlap | deterministic | Step 7 | no collisions |
| NoOrphans | deterministic | Step 8 | removal leaves no dangling arrows |
| Keywords | deterministic | Step 9 | domain vocabulary |
| Topology judge | LLM | Step 9 | system-design correctness |

Golden dataset growth: ~8 cases (Step 4) → +6 connect (5) → +6 modify
(6) → +4 collision (7) → +4 remove (8) → +6 domain (9) → +6 edge (10)
≈ 40 cases. Never delete a case that passes; it's your regression net.

## What's next

Week 3 takes this evals-first discipline into multi-agent systems and
production: tracing, cost budgets, CI-gated eval runs.
