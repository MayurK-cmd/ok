# End-to-end acceptance and testing
## Automated
Use node --test tests/*.test.js with built-in node:test and assert. Test pure FSM independently of DOM. Enumerate every state and every defined transition, including all aliases and numeric choices. Check expected next state, response and available options. Check every topic answer and back path, global commands from all active states, exit and restart, and ended-state behavior. Assert no unknown state IDs or dangling transitions, no duplicate aliases within a menu, and no missing content. Test normalized case/whitespace, empty and whitespace-only input, unknown input, partial words, numbers out of range, punctuation, Unicode, 200 and 201 characters, HTML/script-like input treated as text, repeated invalid input, and state-dependent choice numbers. Test full multi-topic conversation, help preserving state, back from answer to correct topic, menu from answer, exit then restart, and fresh session. Test invalid state handling if public API accepts it. Include deterministic test fixtures and meaningful assertions; do not merely assert truthiness.
## Browser checklist
- Open index.html directly offline; no console errors or network requests.
- Welcome, all menu options and state indicator visible; send via button, Enter and chips.
- Walk each topic and choice; back, menu, help, exit, restart; repeat after reset.
- Unknown, blank, mixed case, long and HTML-like input; no HTML execution or layout break.
- Check state trace, toggle panel, log limit, reset and correct state after navigation.
- Verify at 320px, tablet and desktop; keyboard-only focus and screen reader labels/live updates.
- Check ended state, restart and no stale messages; test rapid clicks and repeated Enter.
- Record actual results, browser and any untested items in README or test-results.md. If browser automation is available, run it; otherwise provide manual checklist without claiming it was executed.
## Demo trace
HOME -> fees -> FEES -> tuition -> ANSWER_FEES -> back -> FEES -> menu -> HOME -> exit -> ENDED -> restart -> HOME. Also demonstrate invalid input at HOME and help in a topic. Capture actual screenshots of home, answer, invalid input and FSM trace for the report.
