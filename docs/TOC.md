# TOC — Simple Chatbot Using Finite State Machines (Topic 15)

## 1. Problem statement and objectives

Build a college-admissions helpdesk for prospective students that answers questions about
courses, eligibility, fees and scholarships, the application process, required documents,
admission dates, and contacting the admissions office. The bot is a **deterministic,
menu-driven finite-state machine (FSM)**, not a generative AI and not a keyword matcher:
the *current state* decides which inputs are meaningful, every other input is rejected with
guidance and a self-loop, and the conversation can therefore be diagrammed, tabulated and
tested exhaustively.

Objectives:

1. Model the dialogue as a formal FSM with explicit states, a finite input alphabet of
   input *classes*, a total transition function δ, a Mealy-style output function λ,
   an initial state and a terminal (accepting/halting) state.
2. Keep the FSM **pure and DOM-independent** (`fsm.js`); the page (`app.js`) only renders.
3. Keep all content in one editable file (`data.js`), using clearly labelled illustrative
   demo data — no invented fees, deadlines, eligibility rules or contact details.
4. Support back / main-menu / help / exit / restart navigation everywhere, clickable
   suggestion chips, typed input, a visible current state and a toggleable transition log.
5. Verify the machine with automated `node:test` tests that enumerate every state and
   every defined transition, plus boundary/invalid-input equivalence classes.

## 2. Formal definition (Mealy machine)

M = (Q, Σ, δ, q₀, F, λ) where:

- **Q (states)** — 16 states. One home state, one menu state and one *separate answer
  state* per topic (7 topics), and one terminal state:
  `HOME`,
  `COURSES, ELIGIBILITY, FEES, APPLY, DOCUMENTS, DATES, CONTACT`,
  `ANSWER_COURSES, ANSWER_ELIGIBILITY, ANSWER_FEES, ANSWER_APPLY, ANSWER_DOCUMENTS, ANSWER_DATES, ANSWER_CONTACT`,
  `ENDED`.
  Using a distinct `ANSWER_<TOPIC>` state per topic is what makes "back" deterministic and
  the whole machine finite: from `ANSWER_FEES`, `back` must return to `FEES`, and the state
  itself encodes that origin — no unbounded history stack is part of the machine. (The chat
  transcript and the last-10 transition log are presentation only; they never influence δ.)
- **Σ (input alphabet)** — the finite set of *input classes* below, produced from raw typed
  text by normalization (§4). Raw strings are infinite; the classes are finite.
- **δ : Q × Σ → Q** — a total function: every state has a defined move for every class,
  including self-loops for invalid input. See §5.
- **q₀ = HOME.**
- **F = {ENDED}** — the sole terminal state. Only the RESTART class leaves it (starting a
  fresh session at HOME), and `restart` is also a global self-reset from any active state.
- **λ : Q × Σ → Output** — a Mealy (transition-associated) output: each transition emits the
  bot message for that move (topic prompt, answer content, help text, invalid guidance…).

## 3. Input alphabet Σ (classes, in precedence order)

Raw input is normalized (§4), then classified. Exactly one class applies — the first match
in this order wins (this ordering is what makes δ deterministic even where a word could be
read two ways):

| # | Class | Meaning / surface forms (after normalization) |
|---|-------|------------------------------------------------|
| 1 | `EMPTY` | empty or whitespace-only input |
| 2 | `TOO_LONG` | normalized length > 200 characters |
| 3 | `RESTART` | `restart`, `reset`, `start over`, `begin again` |
| 4 | `EXIT` | `exit`, `quit`, `end`, `bye` |
| 5 | `HELP` | `help`, `?`, `instructions`, `commands` |
| 6 | `MENU` | `menu`, `main menu`, `main-menu`, `main`, `home`, `start` |
| 7 | `BACK` | `back`, `return`, `go back`, and `0` inside topic/answer states |
| 8 | `TOPIC_<T>` | at HOME only: a topic alias (e.g. `fees`, `fee`, `tuition` → FEES) or its menu number `1`–`7` |
| 9 | `CHOICE_<C>` | at topic state `<T>` only: a choice alias (e.g. `tuition` at FEES) or its menu number `1`–`n` |
| 10 | `OTHER` | anything else: unknown words, partial words (`fe`, `cour`), out-of-range numbers (`8` at HOME), non-strings, wrong-state words (`tuition` at HOME is class 8, but `undergraduate` at HOME is OTHER) |

Rules that keep Σ finite and exact:

- **No substring matching.** `fe` does not match `fee`; `fees and scholarships please` is OTHER.
- **Numbers are exact strings, local to the current menu**, assigned `1..7` at HOME,
  `1..n` in each topic, and `0 = back` in topic/answer states (`01` is OTHER — no integer parsing).
- **Globals outrank locals everywhere** (classes 3–7 before 8–9); `validateData()` rejects any
  data whose local alias collides with a global alias, a numeric choice, or another alias in
  the same menu, so precedence can never be ambiguous.
- In `ENDED` every class except RESTART collapses to a self-loop with the "session ended" output.

## 4. Normalization and validation (before classification)

1. Non-string input → treated as OTHER (never throws, never echoes anything).
2. Unicode NFC, lower-case, collapse all whitespace runs (incl. NBSP) to single spaces, trim,
   strip leading/trailing `.!?,;:` punctuation. Special case: a lone `?` is preserved because
   it is the shipped HELP alias and punctuation-stripping would erase it.
3. Empty after normalization → EMPTY (the UI ignores it entirely: no bubble, no log entry).
4. Length > 200 after normalization → TOO_LONG self-loop. Input is *rejected*, never truncated:
   `restart` followed by 200 extra characters is TOO_LONG, not a restart.
5. An unknown *state* ID passed to the public API is a programming error and throws `RangeError`
   (state IDs are case-sensitive) — this is tested.

## 5. Transition function δ and output function λ

Global rows apply in every active (non-ENDED) state; local rows are state-specific.
`→` shows the next state; the output λ for each row is the bot message kind in brackets.

| From | Input class | To | Output kind |
|------|-------------|----|-------------|
| any active | RESTART | HOME | welcome (session log cleared) |
| any active | EXIT | ENDED | exited message |
| any active | HELP | same state | help: options valid *in this state* |
| any active | MENU | HOME | welcome |
| HOME | BACK | HOME | "already at the main menu" |
| topic state | BACK (incl. `0`) | HOME | welcome |
| answer state | BACK (incl. `0`) | originating topic | that topic's prompt |
| HOME | TOPIC_COURSES (`courses`/`1`) | COURSES | topic prompt |
| HOME | TOPIC_ELIGIBILITY (`eligibility`/`2`) | ELIGIBILITY | topic prompt |
| HOME | TOPIC_FEES (`fees`/`fee`/`tuition`/`3`, …) | FEES | topic prompt |
| HOME | TOPIC_APPLY (`apply`/`4`) | APPLY | topic prompt |
| HOME | TOPIC_DOCUMENTS (`documents`/`5`) | DOCUMENTS | topic prompt |
| HOME | TOPIC_DATES (`dates`/`6`) | DATES | topic prompt |
| HOME | TOPIC_CONTACT (`contact`/`7`) | CONTACT | topic prompt |
| COURSES | CHOICE_UNDERGRADUATE (`undergraduate`/`1`) | ANSWER_COURSES | undergraduate answer |
| COURSES | CHOICE_POSTGRADUATE (`postgraduate`/`2`) | ANSWER_COURSES | postgraduate answer |
| COURSES | CHOICE_CERTIFICATES (`certificates`/`3`) | ANSWER_COURSES | certificates answer |
| ELIGIBILITY | CHOICE_UNDERGRADUATE (`undergraduate`/`1`) | ANSWER_ELIGIBILITY | UG eligibility guidance |
| ELIGIBILITY | CHOICE_POSTGRADUATE (`postgraduate`/`2`) | ANSWER_ELIGIBILITY | PG eligibility guidance |
| FEES | CHOICE_TUITION (`tuition`/`1`) | ANSWER_FEES | tuition guidance |
| FEES | CHOICE_OTHER-CHARGES (`other charges`/`2`) | ANSWER_FEES | other-charges guidance |
| FEES | CHOICE_SCHOLARSHIPS (`scholarships`/`3`) | ANSWER_FEES | scholarships guidance |
| APPLY | CHOICE_STEPS (`steps`/`1`) | ANSWER_APPLY | application steps |
| APPLY | CHOICE_STATUS (`status`/`2`) | ANSWER_APPLY | status guidance |
| DOCUMENTS | CHOICE_REQUIRED (`required`/`1`) | ANSWER_DOCUMENTS | required-documents list |
| DOCUMENTS | CHOICE_VERIFICATION (`verification`/`2`) | ANSWER_DOCUMENTS | verification guidance |
| DATES | CHOICE_SCHEDULE (`schedule`/`1`) | ANSWER_DATES | schedule guidance |
| DATES | CHOICE_UPDATES (`updates`/`2`) | ANSWER_DATES | updates guidance |
| CONTACT | CHOICE_OFFICE (`office`/`1`) | ANSWER_CONTACT | admissions-office guidance |
| CONTACT | CHOICE_CHANNELS (`channels`/`2`) | ANSWER_CONTACT | contact-channels guidance |
| any | OTHER (incl. wrong-state words, out-of-range numbers) | same state | invalid guidance listing valid options |
| any | EMPTY | same state | (none — ignored) |
| any | TOO_LONG | same state | too-long guidance |
| ENDED | RESTART | HOME | welcome |
| ENDED | anything else | ENDED | "session ended — type restart" |

`getTransitionTable(data)` in `fsm.js` generates exactly this table programmatically;
the tests assert it has no dangling targets, covers all 16 states, and gives every state an
OTHER self-loop.

### State diagram (Mermaid)

```mermaid
stateDiagram-v2
    [*] --> HOME
    HOME --> COURSES: TOPIC_COURSES
    HOME --> ELIGIBILITY: TOPIC_ELIGIBILITY
    HOME --> FEES: TOPIC_FEES
    HOME --> APPLY: TOPIC_APPLY
    HOME --> DOCUMENTS: TOPIC_DOCUMENTS
    HOME --> DATES: TOPIC_DATES
    HOME --> CONTACT: TOPIC_CONTACT
    COURSES --> ANSWER_COURSES: CHOICE_*
    ELIGIBILITY --> ANSWER_ELIGIBILITY: CHOICE_*
    FEES --> ANSWER_FEES: CHOICE_*
    APPLY --> ANSWER_APPLY: CHOICE_*
    DOCUMENTS --> ANSWER_DOCUMENTS: CHOICE_*
    DATES --> ANSWER_DATES: CHOICE_*
    CONTACT --> ANSWER_CONTACT: CHOICE_*
    ANSWER_COURSES --> COURSES: BACK
    ANSWER_ELIGIBILITY --> ELIGIBILITY: BACK
    ANSWER_FEES --> FEES: BACK
    ANSWER_APPLY --> APPLY: BACK
    ANSWER_DOCUMENTS --> DOCUMENTS: BACK
    ANSWER_DATES --> DATES: BACK
    ANSWER_CONTACT --> CONTACT: BACK
    COURSES --> HOME: BACK / MENU
    ELIGIBILITY --> HOME: BACK / MENU
    FEES --> HOME: BACK / MENU
    APPLY --> HOME: BACK / MENU
    DOCUMENTS --> HOME: BACK / MENU
    DATES --> HOME: BACK / MENU
    CONTACT --> HOME: BACK / MENU
    HOME --> HOME: MENU / BACK / HELP / OTHER
    COURSES --> COURSES: HELP / OTHER
    FEES --> FEES: HELP / OTHER
    ANSWER_FEES --> ANSWER_FEES: HELP / OTHER
    HOME --> ENDED: EXIT
    FEES --> ENDED: EXIT
    ANSWER_FEES --> ENDED: EXIT
    ENDED --> HOME: RESTART
    HOME --> HOME: RESTART
```

(One HELP/OTHER self-loop exists on *every* active state and RESTART→HOME from every state;
the diagram shows representatives. The full, generated table is in `getTransitionTable()`.)

## 6. Algorithm and pseudocode

```
step(state q, rawInput x):
    assert q ∈ Q                                   # else throw RangeError
    if x is not a string:        return (q, OTHER, invalidOutput(q))
    s ← normalize(x)                               # NFC, lower, collapse WS, trim, strip .!?,;:
    if s == "":                  return (q, EMPTY, none)          # ignored, not logged
    if |s| > 200:                return (q, TOO_LONG, tooLong)   # rejected, never truncated
    if q == ENDED:
        if s ∈ RESTART:          return (HOME, RESTART, welcome)
        else:                    return (ENDED, OTHER, endedHint)
    g ← matchGlobal(s) in order RESTART > EXIT > HELP > MENU > BACK
    if g == RESTART:             return (HOME, RESTART, welcome)  # session wrapper clears log
    if g == EXIT:                return (ENDED, EXIT, exited)
    if g == HELP:                return (q, HELP, helpFor(q))     # state unchanged
    if g == MENU:                return (HOME, MENU, welcome)
    if g == BACK:                return (backTarget(q), BACK, prompt(backTarget(q)))
    if q == HOME and s matches a topic alias or number 1..7:
                                 return (topicState, TOPIC_*, topicPrompt)
    if q is a topic state and s matches a choice alias or number 1..n:
                                 return (ANSWER_<topic>, CHOICE_*, choiceContent)
    if q is a topic/answer state and s == "0":  (handled as BACK above)
    return (q, OTHER, invalidOutput(q))            # self-loop with guidance
```

Session wrapper (`createFSM`): holds the current state and the last 10 transitions for the
inspector; a RESTART transition clears that log. The log is a *trace of δ*, not part of the machine.

## 7. Mapping theory → source code (`fsm.js`)

| Theory concept | Code |
|---|---|
| Q (16 states) | `allStates(data)` derives HOME + each topic's `state`/`answerState` + ENDED from `data.js`; validated unique |
| q₀, F | `INITIAL_STATE = "HOME"`, `TERMINAL_STATE = "ENDED"` |
| Σ classes | classification order in `stepFSM()`; class names (`EMPTY`, `TOO_LONG`, `RESTART`, `TOPIC_FEES`, `CHOICE_TUITION`, `OTHER`, …) are returned as `inputClass` |
| δ (total) | `stepFSM(data, state, raw) → {fromState, input, inputClass, nextState, kind, output}`; `getTransitionTable(data)` enumerates δ as data for diagram/table/tests |
| λ (Mealy output) | the `output` object `{title, lines[], note}` attached to each transition, sourced from `data.js` content or built for help/invalid |
| Global precedence | `GLOBAL_ORDER = [restart, exit, help, menu, back]`, checked before any local match; `validateData()` forbids alias collisions that could break determinism |
| Self-loops for invalid input | OTHER / TOO_LONG / HELP / EMPTY rows return `nextState === state` |
| Normalization | `normalizeInput()` (NFC, case-fold, whitespace-collapse, punctuation strip, `?` special case) |
| Finite answer origin | distinct `ANSWER_<TOPIC>` states in `data.js` (`answerState` per topic) — back-target is a function of the state alone |
| Session/log (presentation) | `createFSM()` wrapper: `getState()`, `step()`, `getLog()` (last 10), `reset()`; RESTART clears the log |
| DOM independence | `fsm.js` contains no `document`/`window` DOM calls; in Node it is `require()`d with `data.js`, in the browser it reads the `ADMISSIONS_DATA` global |
| Safe rendering | `app.js` inserts all user and bot text via `textContent`/`createElement` only — no `innerHTML` anywhere |

## 8. Sample conversation traces

### 8.1 Required demo trace

| # | State before | Input | Class | State after | Output kind |
|---|--------------|-------|-------|-------------|-------------|
| 1 | HOME | `fees` | TOPIC_FEES | FEES | topic prompt |
| 2 | FEES | `tuition` | CHOICE_TUITION | ANSWER_FEES | tuition guidance |
| 3 | ANSWER_FEES | `back` | BACK | FEES | topic prompt (origin state) |
| 4 | FEES | `menu` | MENU | HOME | welcome |
| 5 | HOME | `help` | HELP | HOME | help (self-loop) |
| 6 | HOME | `exit` | EXIT | ENDED | exited message |
| 7 | ENDED | `fees` | OTHER (in ENDED) | ENDED | "type restart" |
| 8 | ENDED | `restart` | RESTART | HOME | welcome, log cleared |

### 8.2 Same digit, three meanings (state-dependence)

| # | State before | Input | Class | State after |
|---|--------------|-------|-------|-------------|
| 1 | HOME | `1` | TOPIC_COURSES | COURSES |
| 2 | COURSES | `1` | CHOICE_UNDERGRADUATE | ANSWER_COURSES |
| 3 | ANSWER_COURSES | `1` | OTHER | ANSWER_COURSES (self-loop, invalid guidance) |
| 4 | ANSWER_COURSES | `0` | BACK | COURSES |

### 8.3 Invalid input and help preservation

| # | State before | Input | Class | State after | Note |
|---|--------------|-------|-------|-------------|------|
| 1 | HOME | `fe` | OTHER | HOME | partial word — no substring match |
| 2 | HOME | `  FEES. ` | TOPIC_FEES | FEES | normalization (case/space/punctuation) |
| 3 | FEES | `courses` | OTHER | FEES | valid word, wrong state |
| 4 | FEES | `help` | HELP | FEES | lists FEES options; state unchanged |
| 5 | FEES | `9` | OTHER | FEES | out-of-range number |
| 6 | FEES | `<script>alert(1)</script>` | OTHER | FEES | treated as inert text; never echoed into HTML |

## 9. Why this is not a free-form AI / keyword bot

- A keyword bot answers `tuition` the same way everywhere. Here `tuition` at HOME goes to
  FEES, at FEES it produces the tuition answer, and at ANSWER_FEES it is rejected — meaning
  is a function of (state, input), i.e. δ(q, σ), not of the input alone.
- Every undefined (state, class) pair is an explicit, tested self-loop with guidance, so the
  machine can never "hallucinate" a topic jump, and its behaviour is fully enumerable:
  16 states × finite Σ, all rows in the generated transition table.
- Help is state-dependent too: the options listed are computed from the current state.

## 10. Limitations and future improvements

- Menu-driven only: no free-text questions, no spelling correction beyond the explicit alias
  lists (`fe` is rejected by design), no multi-turn memory beyond the current state.
- Content is illustrative demo data; a real deployment would replace `data.js` strings with
  verified institutional information (the machine itself would not change).
- The 200-character limit and exact-match numbers are deliberately strict for determinism.
- Future work: (a) generate the §5 table/diagram automatically from `getTransitionTable()` in
  the report appendix; (b) add a "jump to topic" via MENU→topic as two explicit steps rather
  than a composite; (c) accessibility audit with a screen reader; (d) optional JFLAP import
  file generated from the same transition table for classroom demonstration (not required and
  not used at runtime).
