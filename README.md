# College Admissions Helpdesk Bot — TOC Assignment 2, Topic 15

A **deterministic finite-state-machine chatbot** for a college admissions helpdesk:
"Simple Chatbot Using Finite State Machines". Pure HTML/CSS/vanilla JavaScript —
no frameworks, no backend, no APIs, no AI service, no JFLAP, no runtime dependencies.
It runs by simply opening `index.html` (no server, no build step, works offline from `file://`).

> All admissions content is **illustrative demo data** in `data.js`. It contains no real
> fees, dates, eligibility rules or contact details for any college — every answer directs
> the reader to verify information on the college's official website/portal.

## Run it

```
open index.html          # double-click it, or:  start index.html   (Windows)
```

That's the whole setup. Scripts are classic (non-module) `<script>` tags loaded in
dependency order — `data.js` → `fsm.js` → `app.js` — so there is no `fetch`/ES-module
loading and `file://` works directly.

## Test it

Node.js is used **only** for automated tests (never at runtime):

```
node --test tests/fsm.test.js
```

**Actual results (this machine, Node v24.11.0):** 26 tests, **26 pass, 0 fail**
(≈130 ms). The first run had 2 failures — the `?` help alias was erased by punctuation
stripping during normalization, and one test expectation contradicted a deliberate HOME
alias (`tuition` → FEES). Both were fixed (special-case `?` in `normalizeInput()`; test
corrected, plus new assertions pinning the state-dependent meaning of `tuition`/
`scholarships`) and the suite was re-run green. No test was deleted or weakened.

Browser verification actually performed: scripts pass `node --check`; Edge headless loaded
the page from `file://` and rendered the welcome message, all suggestion chips, the demo
banner (filled from `data.js`) and the `State: HOME` badge, with no page console errors in
the log scan; a desktop screenshot was inspected. Interactive click/keyboard/screen-reader
checks were **not** automated (no Playwright available) — see `tests/browser-checklist.md`
for what is verified vs. the manual checklist still to run.

## Features

- 7 topics — Courses, Eligibility, Fees & scholarships, Application process, Documents,
  Admission dates, Contact admissions office — each with 2–3 choices leading to answer states.
- Back / main menu / help / exit / restart from every relevant state; `0` = back inside topics.
- Clickable suggestion chips that mirror the current state's valid options, typed input with
  Enter-to-send, empty input ignored, inputs over 200 characters rejected (never truncated).
- Visible current FSM state (header badge + inspector), last input/input class/next state,
  and a toggleable transition log (last 10 transitions; restart clears it).
- Normalization: case/whitespace/punctuation-insensitive exact matching against explicit
  aliases — no substring/keyword guessing. The same word (`1`, `tuition`, `scholarships`)
  means different things in different states, and is rejected where it has no meaning.
- Safe DOM: user text is only ever inserted with `textContent` (no `innerHTML` anywhere).

## File map

| File | Purpose |
|------|---------|
| `index.html` | Page structure: header with state badge, chat panel, suggestion chips, input form, FSM inspector panel. |
| `styles.css` | Restrained navy/ivory/teal styling, responsive layout (single column ≤760px, form wraps ≤360px), visible focus rings. No external fonts/images. |
| `data.js` | **All content**: welcome/help/invalid texts, the 7 topics with aliases and choice answers, all labelled as demo data. Edit this file (only) to adapt content. |
| `fsm.js` | The pure FSM: `normalizeInput`, `validateData`, `stepFSM`, `createFSM` (session + log), `getOptions`, `getTransitionTable`. No DOM access; also `require()`-able in Node. |
| `app.js` | DOM layer only: renders bubbles/chips/inspector from FSM results, wires form/buttons, guards duplicate submissions, disables input at ENDED. |
| `tests/fsm.test.js` | 26 `node:test` tests enumerating every state/transition/alias/number, globals from every active state, invalid/empty/long/unicode/HTML inputs, boundary lengths, and full conversations. |
| `tests/browser-checklist.md` | Manual browser checks with **actual** recorded results and items not yet verified. |
| `docs/TOC.md` | Formal FSM definition, alphabet, δ/λ tables, diagram, pseudocode, theory↔code mapping, sample traces, limitations. |
| `docs/SPEC.md`, `docs/TEST_PLAN.md`, `docs/AGENTS.md` | The original assignment documents this project was built against (unchanged). |

## How the FSM works (30-second version)

16 states: `HOME`, one menu state per topic (`FEES`, …), one answer state per topic
(`ANSWER_FEES`, …), and terminal `ENDED`. Transitions are Mealy-style: each move emits the
bot message for that move. Global commands (`restart > exit > help > menu > back`) take
precedence over menu-local words/numbers; anything unrecognised is a self-loop that shows
the options valid in the current state. Because back-from-answer depends only on which
`ANSWER_<TOPIC>` state you are in, navigation is fully deterministic and finite — see
`docs/TOC.md` for the formal model, transition table and diagram.

## Demo / viva walkthrough

1. **State-dependence:** type `1` (HOME→COURSES), `1` again (COURSES→ANSWER_COURSES),
   `1` a third time — rejected with a self-loop. Then `0` returns to COURSES. Same input,
   three outcomes, decided purely by state. Watch the badge and inspector trace each move.
2. **Required trace:** `fees` → `tuition` → `back` (lands in FEES, not HOME — the
   `ANSWER_FEES` state encodes the origin) → `menu` → `exit` → type `fees` (ignored in
   ENDED) → `restart`.
3. **Help never moves:** type `help` in any topic; the state badge does not change and the
   help lists exactly that state's options.
4. **Invalid input:** type `fe` at HOME (partial word, rejected), `FEES.` (accepted after
   normalization), and a 201-character message (rejected whole, not truncated).
5. **Toggle the inspector off/on**, then restart and show the transition log clearing.

## Report screenshots (suggested)

Take these from the running page for the assignment report (1 = home, 2 = an answer state,
3 = an invalid-input self-loop with the trace visible, 4 = inspector during the
`fees → tuition → back` trace). Do not fake them — capture the real page.

## Limitations

Menu-driven only (no free-text questions); strict exact-alias matching by design
(`fe` is rejected); demo content with no live portal/status access; help/answers direct
users to official channels instead of requesting credentials. See `docs/TOC.md` §10.
