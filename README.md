# BriefReady

BriefReady turns a pasted client project message into an editable brief that separates what is **Confirmed** from what is **Unclear** or **Missing**. It never presents a guess as a fact.

Built by **Tahir Pathan** (team **Larpers**, solo) with assistance from AI coding tools.

## What You Can Do

- **Start in one click:** Try **Clear request** (every detail confirmed → shows **Ready to start**) or **Messy request** (clearly highlights unclear and missing details), or paste your own message (up to 5,000 characters).
- **Read how it works inside the app:** Click the big **How it works** button above the message box for a plain-English guide, or use **Guide me** for a step-by-step spotlight tour.
- **Browse results in 3 tabs:**
  - **Results:** Original message side-by-side with highlighted phrases, clickable cards showing the label, short explanation, and exact quote.
  - **Draft brief:** Editable brief fields (built from **Confirmed** items only; unresolved fields say *"To be confirmed"*) and an editable deliverables checklist with **Copy brief**.
  - **Questions:** Up to 5 full-text client questions ranked by impact and uncertainty, editable with **Copy questions** — or **Ready to start** when nothing is unclear or missing.
- **Browser-only draft saving:** Your draft stays saved inside your own browser with a **Clear** button. No account, no login, and pasted messages are never logged.

## How It Works (8 Steps)

```text
  Pasted Client Request (max 5,000 characters)
           |
           v
  1. segment.ts     Splits text into sentences with exact character positions
           |
           v
  2. vagueness.ts   Flags fuzzy words (modern, simple, ASAP, soon, maybe, isn't huge, will see)
           |
           v
  3. extract.ts     Extracts deliverables, features, constraints, exclusions, dates, and roles
           |        (treats text strictly as data; uses Backup mode if AI is off, missing key, or >12s)
           v
  4. verify.ts      Checks every quote exists word-for-word in the original text
           |        (drops unverified quotes so nothing invented can be Confirmed)
           v
  5. classify.ts    Labels each point CONFIRMED, UNCLEAR, or MISSING
           |
           v
  6. gaps.ts        Checks 8 essentials: pages, features, content, deadline,
           |        definition of done, responsibilities, budget, and hosting
           v
  7. prioritise.ts  Ranks up to 5 client questions (impact x uncertainty; conflicts first)
           |
           v
  8. compose.ts     Builds the draft brief & checklist from CONFIRMED items only
```

## Safeguards

- **Server-only AI key:** `GEMINI_API_KEY` is read only on the server (`server/pipeline/geminiClient.ts`) and never sent to the browser or committed to GitHub.
- **Backup mode:** If the AI is turned off (`DISABLE_AI=true`), has no key, fails, or takes longer than 12 seconds, simple built-in rules take over and display a clear yellow note.
- **Exclusions stay out of deliverables:** Statements like *"We do not need a blog"* or *"Out of scope: no online payment and no mobile app"* are saved as out-of-scope constraints.
- **Input & spam limits:** Max 5,000 characters per check, 20 checks per minute per caller, and pasted text is never logged.

## Hosting & Commands

Works both as a full-stack Node server (`server.ts` with live step progress) and on Vercel (`api/analyse.ts` + `vercel.json`).

```bash
npm run dev    # Start local server on port 3000
npm test       # Run all 19 pipeline unit tests
npm run lint   # Type-check with TypeScript
npm run build  # Build the production frontend
npm start      # Run production server directly with Node.js (node server.ts)
```

## Known Limitations

- The AI call may occasionally exceed 12 seconds, switching automatically to Backup mode. Backup mode works well on common wording and both example buttons, but unusual date, budget, or negation phrasing should always be reviewed by a human.
- Drafts are saved per browser and device only (they do not sync across devices).
- The in-memory rate limit resets when the server restarts.
