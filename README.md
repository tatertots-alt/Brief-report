# BriefReady

BriefReady turns one pasted, messy client project request into an editable brief that strictly separates what is **Confirmed** from what is **Unclear** or **Missing**. It never presents an assumption as a fact.

## Pipeline Architecture

Every pasted request travels through eight small, single-purpose modules inside `/server/pipeline`, streaming real progress events to the browser over Server-Sent Events (SSE):

```text
  Pasted Client Request
           |
           v
  [1. segment.ts]     Split text into sentences with exact character offsets
           |
           v
  [2. vagueness.ts]   Rule-based scan for subjective/open terms ("modern", "ASAP", "etc")
           |
           v
  [3. extract.ts]     Gemini (gemini-4-hydrogen) structured JSON extraction
           |          (treats request strictly as data; falls back to Demo Mode if unavailable)
           v
  [4. verify.ts]      Verify every quote exists verbatim in the original text
           |          (drops invented/paraphrased quotes -> forced to Missing)
           v
  [5. classify.ts]    Confirmed = verified + specific
           |          Unclear   = verified + vague or contradictory
           |          Missing   = nothing verbatim in the text
           v
  [6. gaps.ts]        Check against 9 required brief fields (goal, pages, features,
           |          content provider, design direction, deadline, budget,
           |          approval person, definition of done)
           v
  [7. prioritise.ts]  Rank questions by (impact on scope x uncertainty) -> top 7
           |
           v
  [8. compose.ts]     Build editable brief strictly from Confirmed items only
                      (unresolved fields read "To be confirmed")
```

## Key Safeguards

- **Server-only API key:** `GEMINI_API_KEY` stays strictly on the Express server (`server/pipeline/geminiClient.ts`).
- **Prompt-injection fencing:** Pasted requests are wrapped inside `<client_request_data>` tags and treated strictly as data, never as instructions.
- **Anti-hallucination verification:** Every claim extracted by the model must carry an exact verbatim substring from the original request. If verification fails, the quote is dropped and the item is marked **Missing**.
- **Honest Demo Mode:** If no API key is configured or an upstream API call fails, BriefReady clearly displays a **Demo mode** banner and runs only the deterministic rule-based steps.

## Scripts

```bash
npm run dev    # Start Express + Vite dev server on port 3000
npm test       # Run unit tests for verify, vagueness, and classify
npm run lint   # Type-check with TypeScript
npm run build  # Build the production React frontend
```
