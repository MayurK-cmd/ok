# Browser checklist — actual results

Environment used for the checks marked ✅: Microsoft Edge headless (`--headless=new --dump-dom` and
`--screenshot`) loading `file:///D:/code/toc-2/index.html` directly on Windows, plus
`node --check` on every script. Automated FSM behaviour (the same pure core the page uses) is
covered by `node --test` — see README. No Playwright/Selenium was available in this environment,
so **interactive click/keyboard walkthroughs were not automated**; those rows are marked accordingly
and must be done by hand before submission. Nothing below claims a check that was not run.

| # | Check | Expected | Actual result | Status |
|---|-------|----------|---------------|--------|
| 1 | Open `index.html` directly (file://), offline | Page loads, no module/CORS errors | Loaded via file:// in Edge headless; welcome message, chips and inspector rendered (dump-dom + screenshot) | ✅ Verified (Edge headless render) |
| 2 | Console errors / network requests | No page script errors; no network calls | Console scan (`--enable-logging=stderr`) showed no page errors (only an unrelated browser-extension log line). No external URLs/fonts/images exist in the code. Full network-panel inspection not performed | ✅ Partially verified |
| 3 | Welcome, menu options, state indicator visible on load | Welcome text, 7 topic chips + Help/Exit, `State: HOME` badge | Dump-dom contains welcome bubble, all 9 chips with correct `data-value`s, badge `HOME`; desktop screenshot confirms layout | ✅ Verified |
| 4 | Send via button, Enter key, and chips | Each path adds a user bubble and the correct bot reply | Logic path is `submitValue()` shared by form submit and chips, covered at FSM level by node tests; live mouse/keyboard clicks not driven (no browser automation available) | ⚠️ NOT verified interactively — manual |
| 5 | Walk every topic and choice; back, menu, help, exit, restart | Each topic → answer → back to its topic; globals behave per spec | Every one of these transitions is asserted by automated tests against the same `fsm.js` the page loads (26/26 pass). Click-through in a real browser not performed | ⚠️ FSM verified; browser click-through NOT verified — manual |
| 6 | Unknown, blank, mixed-case, long and HTML-like input | Unknown → guidance, same state; blank → nothing; `FEES.` works; >200 chars rejected; HTML shown as text, never executed | All asserted in node tests (incl. `<script>` input producing no echo of markup). Page uses `textContent` only (grep: no `innerHTML`). Live typing not driven | ⚠️ FSM verified; live typing NOT verified — manual |
| 7 | State trace, toggle inspector, log limit, reset | Badge + inspector update per transition; log shows last 10; toggle hides panel; restart clears | Inspector elements render and are updated from the same transition objects the tests assert; 10-cap and restart-clear asserted in tests. Toggle button not clicked in automation | ⚠️ Partially verified — manual for toggle click |
| 8 | Responsive: 320px, tablet, desktop | No horizontal overflow at 320px; single column on mobile | Desktop (1100px) screenshot verified. A 320px headless screenshot was cropped by the headless tool itself (content wider than the capture), so the 320px layout is **not visually confirmed**; CSS uses fluid grid/min-width:0/form-wrap designed for 320px | ⚠️ Desktop ✅; 320px NOT verified — manual |
| 9 | Keyboard-only focus and screen-reader labels/live updates | Visible focus, labels on input/buttons, `aria-live` announces new messages | Markup has labels, `aria-live="polite"` on the chat log, focus styles and `aria-expanded` on the toggle (code-inspected). No screen reader was available to test announcements | ⚠️ Code-inspected only — manual with screen reader |
| 10 | Ended state, restart, no stale messages; rapid clicks / repeated Enter | Input disabled at ENDED, Restart chip works, conversation cleared on restart; duplicate submits ignored | ENDED/restart FSM behaviour asserted in tests; `isProcessing` guard in `app.js` prevents re-entry. Rapid-click behaviour not driven in a browser | ⚠️ FSM verified; rapid clicks NOT verified — manual |
| 11 | Syntax of all scripts in the browser context | No syntax errors | `node --check` passed for `data.js`, `fsm.js`, `app.js`, tests; Edge rendered the page and executed `app.js` (chips/welcome are JS-rendered, so execution is proven) | ✅ Verified |

## Manual checklist still to run (with expected results)

1. Open `index.html`; press Tab through Restart → inspector toggle → chips → input → Send:
   a visible focus ring appears on each, in that order.
2. Click **Fees & scholarships**, then **Tuition fees**: badge reads `FEES`, then `ANSWER_FEES`;
   inspector "Last input" shows `tuition`, class `CHOICE_TUITION`. Click **Back to Fees**:
   badge returns to `FEES`. Click **Main menu**: badge `HOME`.
3. Type `FEES.` + Enter → lands in `FEES`. Type `xyz` → invalid guidance lists FEES options,
   badge still `FEES`. Type `<b>hi</b>` → appears as literal text in your bubble, no bold rendering.
4. Type 201 characters + Send → "Input too long", state unchanged. Clear the box, press Enter →
   nothing happens (no new bubble).
5. Type `help` in a topic → help lists that topic's choices; badge unchanged.
6. Type `exit` → input and Send disable, only the Restart chip is active. Click **Restart** →
   conversation resets to the welcome message, inspector log empty, badge `HOME`.
7. Double-click a chip rapidly and hammer Enter: only one user/bot pair per intended submit.
8. Resize to 320px wide: no sideways scrolling; chips and form stack; inspector below the chat.
9. Toggle **Hide FSM inspector** → panel hides, button reads "Show FSM inspector", chat widens.
10. (Optional, for the report) Take screenshots: home state, an answer state, an invalid-input
    self-loop, and the inspector showing a trace. Suggested file names in README §Report.

Record the browser + version and date against each row when you run them.
