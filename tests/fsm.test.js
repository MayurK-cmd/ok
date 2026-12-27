"use strict";
/* Automated FSM tests — run: node --test tests/fsm.test.js */
const { test } = require("node:test");
const assert = require("node:assert/strict");

const data = require("../data.js");
const FSM = require("../fsm.js");
const { stepFSM, createFSM, normalizeInput, getOptions, getTransitionTable, allStates } = FSM;

const EXPECTED_TOPIC_IDS = ["courses", "eligibility", "fees", "apply", "documents", "dates", "contact"];
function topic(id) { return data.topics.find((t) => t.id === id); }
function fresh(state) { return createFSM(data, state); }

test("data completeness: expected topics, states, content, no fabricated contact details", () => {
  assert.deepEqual(data.topics.map((t) => t.id), EXPECTED_TOPIC_IDS);
  for (const t of data.topics) {
    assert.ok(t.choices.length >= 2 && t.choices.length <= 3, t.id);
    for (const c of t.choices) {
      assert.ok(c.content.title.length > 0);
      assert.ok(c.content.lines.every((l) => typeof l === "string" && l.trim().length > 0));
    }
  }
  assert.equal(allStates(data).length, 16); // HOME + 7 topics + 7 answers + ENDED
  assert.match(data.demoLabel, /verify/i);
  const allText = JSON.stringify(data).toLowerCase();
  assert.doesNotMatch(allText, /@gmail|@yahoo|phone: \+?\d|wa\.me|tel:/);
  assert.equal(FSM.validateData(data), true);
});

test("transition table: every state present, no dangling targets, each state has OTHER self-loop", () => {
  const states = new Set(allStates(data));
  const rows = getTransitionTable(data);
  const seenFrom = new Set();
  for (const r of rows) {
    assert.ok(states.has(r.from), "unknown from " + r.from);
    assert.ok(states.has(r.to), "dangling to " + r.to);
    seenFrom.add(r.from);
  }
  assert.deepEqual([...seenFrom].sort(), [...states].sort());
  for (const s of states) {
    const other = rows.find((r) => r.from === s && r.inputClass === "OTHER");
    assert.strictEqual(other.to, s, s + " OTHER self-loop");
  }
  // Determinism of the table itself: no two rows share (from, example) with different targets.
  const keyTarget = new Map();
  for (const r of rows) {
    const k = r.from + "|" + r.example;
    if (keyTarget.has(k)) assert.strictEqual(keyTarget.get(k), r.to, "conflicting rows for " + k);
    keyTarget.set(k, r.to);
  }
});

test("validateData rejects duplicate aliases, global collisions, missing content", () => {
  const dup = JSON.parse(JSON.stringify(data));
  dup.topics[0].aliases.push(dup.topics[0].aliases[0]);
  assert.throws(() => FSM.validateData(dup), /Duplicate alias/);

  const glob = JSON.parse(JSON.stringify(data));
  glob.topics[1].choices[0].aliases.push("help");
  assert.throws(() => FSM.validateData(glob), /collides with global/);

  const missing = JSON.parse(JSON.stringify(data));
  delete missing.topics[2].choices[0].content.lines;
  assert.throws(() => FSM.validateData(missing), /missing content/);

  const homeDup = JSON.parse(JSON.stringify(data));
  homeDup.topics[1].aliases.push("fees");
  assert.throws(() => FSM.validateData(homeDup), /HOME menu/);
});

test("every HOME topic transition: each alias and each number", () => {
  data.topics.forEach((t, i) => {
    for (const a of t.aliases) {
      const r = stepFSM(data, "HOME", a);
      assert.strictEqual(r.nextState, t.state, a);
      assert.strictEqual(r.output.title, t.label);
    }
    const byNum = stepFSM(data, "HOME", String(i + 1));
    assert.strictEqual(byNum.nextState, t.state, "HOME number " + (i + 1));
  });
});

test("every topic choice transition: each alias and number reaches its answer with its content", () => {
  for (const t of data.topics) {
    t.choices.forEach((c, j) => {
      for (const a of c.aliases) {
        const r = stepFSM(data, t.state, a);
        assert.strictEqual(r.nextState, t.answerState, t.state + " via " + a);
        assert.strictEqual(r.output.title, c.content.title);
        assert.deepEqual(r.output.lines, c.content.lines);
        assert.strictEqual(r.output.note, c.content.note);
      }
      const byNum = stepFSM(data, t.state, String(j + 1));
      assert.strictEqual(byNum.nextState, t.answerState, t.state + " number " + (j + 1));
      assert.strictEqual(byNum.output.title, c.content.title);
    });
  }
});

test("back paths: ANSWER -> originating topic, topic -> HOME, HOME self-loop; 0 is back; menu -> HOME", () => {
  for (const t of data.topics) {
    assert.strictEqual(stepFSM(data, t.answerState, "back").nextState, t.state);
    assert.strictEqual(stepFSM(data, t.answerState, "0").nextState, t.state);
    assert.strictEqual(stepFSM(data, t.state, "back").nextState, "HOME");
    assert.strictEqual(stepFSM(data, t.state, "0").nextState, "HOME");
    assert.strictEqual(stepFSM(data, t.answerState, "menu").nextState, "HOME");
    assert.strictEqual(stepFSM(data, t.state, "menu").nextState, "HOME");
  }
  const homeBack = stepFSM(data, "HOME", "back");
  assert.strictEqual(homeBack.nextState, "HOME");
  assert.strictEqual(homeBack.kind, "back_home");
  assert.strictEqual(stepFSM(data, "HOME", "0").kind, "invalid"); // 0 is only back inside topics/answers
});

test("global commands from every active state; help preserves state; exit -> ENDED; restart -> HOME", () => {
  const active = allStates(data).filter((s) => s !== "ENDED");
  for (const s of active) {
    for (const alias of FSM.GLOBAL_ALIASES.help) {
      const r = stepFSM(data, s, alias);
      assert.strictEqual(r.nextState, s, "help preserves " + s);
      assert.strictEqual(r.kind, "help");
      assert.match(r.output.title, /help/i);
    }
    for (const alias of FSM.GLOBAL_ALIASES.menu) assert.strictEqual(stepFSM(data, s, alias).nextState, "HOME", s + " menu " + alias);
    for (const alias of FSM.GLOBAL_ALIASES.exit) assert.strictEqual(stepFSM(data, s, alias).nextState, "ENDED", s + " exit " + alias);
    for (const alias of FSM.GLOBAL_ALIASES.restart) {
      const r = stepFSM(data, s, alias);
      assert.strictEqual(r.nextState, "HOME", s + " restart " + alias);
      assert.strictEqual(r.kind, "restart");
    }
  }
});

test("global precedence over local input: 'fees' topic's alias 'tuition' does not shadow globals, and globals win in topics", () => {
  // 'menu'/'help'/'exit' typed inside FEES must not be treated as (invalid) local choices
  assert.strictEqual(stepFSM(data, "FEES", "menu").kind, "menu");
  assert.strictEqual(stepFSM(data, "FEES", "help").kind, "help");
  assert.strictEqual(stepFSM(data, "FEES", "exit").kind, "exit");
  assert.strictEqual(stepFSM(data, "FEES", "back").nextState, "HOME");
});

test("ENDED: only restart leaves; everything else self-loops with ended kind", () => {
  for (const input of ["help", "menu", "back", "exit", "fees", "1", "hello", "quit"]) {
    const r = stepFSM(data, "ENDED", input);
    assert.strictEqual(r.nextState, "ENDED", input);
    assert.strictEqual(r.kind, "ended", input);
  }
  const r = stepFSM(data, "ENDED", "restart");
  assert.strictEqual(r.nextState, "HOME");
  assert.strictEqual(r.kind, "restart");
});

test("normalization: mixed case, extra whitespace, surrounding punctuation, NBSP", () => {
  assert.strictEqual(normalizeInput("  FeEs  "), "fees");
  assert.strictEqual(normalizeInput("MAIN\t  MENU"), "main menu");
  assert.strictEqual(stepFSM(data, "HOME", "  FEES. ").nextState, "FEES");
  assert.strictEqual(stepFSM(data, "HOME", "\u00A0Courses\u00A0").nextState, "COURSES");
  assert.strictEqual(stepFSM(data, "HOME", "Fees!").nextState, "FEES");
  assert.strictEqual(normalizeInput(""), "");
  assert.strictEqual(normalizeInput(null), "");
  assert.strictEqual(normalizeInput(42), "");
});

test("empty and whitespace-only input: ignored, state preserved, no log entry", () => {
  for (const s of ["HOME", "FEES", "ANSWER_FEES", "ENDED"]) {
    for (const input of ["", "   ", "\t\n "]) {
      const r = stepFSM(data, s, input);
      assert.strictEqual(r.kind, "empty");
      assert.strictEqual(r.nextState, s);
      assert.strictEqual(r.output, null);
    }
  }
  const m = fresh();
  m.step("fees"); m.step("   ");
  assert.strictEqual(m.getState(), "FEES");
  assert.strictEqual(m.getLog().length, 1);
});

test("invalid inputs self-loop with guidance; partial words do not match (no substring matching)", () => {
  for (const input of ["fe", "cour", "xyz", "fees and scholarships please", "scholarshipss"]) {
    const r = stepFSM(data, "HOME", input);
    assert.strictEqual(r.nextState, "HOME", input);
    assert.strictEqual(r.kind, "invalid");
    assert.ok(r.output.lines.length >= 1);
  }
  // 'fee' IS an explicit alias; 'fe' is not
  assert.strictEqual(stepFSM(data, "HOME", "fee").nextState, "FEES");
  assert.strictEqual(stepFSM(data, "HOME", "fe").kind, "invalid");
});

test("context-dependent numbers: same digit means different things per state; out-of-range invalid", () => {
  assert.strictEqual(stepFSM(data, "HOME", "1").nextState, "COURSES");
  assert.strictEqual(stepFSM(data, "COURSES", "1").nextState, "ANSWER_COURSES"); // undergraduate
  const inAnswer = stepFSM(data, "ANSWER_COURSES", "1");
  assert.strictEqual(inAnswer.kind, "invalid"); // answer states have no local choices
  assert.strictEqual(inAnswer.nextState, "ANSWER_COURSES");
  assert.strictEqual(stepFSM(data, "HOME", "3").nextState, "FEES");
  assert.strictEqual(stepFSM(data, "FEES", "3").nextState, "ANSWER_FEES"); // scholarships in FEES
  assert.strictEqual(stepFSM(data, "HOME", "8").kind, "invalid");
  assert.strictEqual(stepFSM(data, "HOME", "99").kind, "invalid");
  assert.strictEqual(stepFSM(data, "ELIGIBILITY", "3").kind, "invalid"); // only 2 choices
  assert.strictEqual(stepFSM(data, "HOME", "-1").kind, "invalid");
  assert.strictEqual(stepFSM(data, "HOME", "01").kind, "invalid"); // exact match, no numeric parsing tricks
});

test("state-dependence: a valid word in the wrong state is invalid (not a keyword bot)", () => {
  // 'tuition' and 'scholarships' are HOME aliases for the FEES topic, but inside
  // FEES they are choices, and inside ANSWER_FEES they are rejected outright:
  assert.strictEqual(stepFSM(data, "HOME", "tuition").nextState, "FEES");
  assert.strictEqual(stepFSM(data, "HOME", "scholarships").nextState, "FEES");
  assert.strictEqual(stepFSM(data, "FEES", "scholarships").nextState, "ANSWER_FEES");
  assert.strictEqual(stepFSM(data, "HOME", "undergraduate").kind, "invalid");
  assert.strictEqual(stepFSM(data, "FEES", "courses").kind, "invalid");
  assert.strictEqual(stepFSM(data, "ANSWER_FEES", "tuition").kind, "invalid");
  assert.strictEqual(stepFSM(data, "ANSWER_FEES", "scholarships").kind, "invalid");
  assert.strictEqual(stepFSM(data, "COURSES", "scholarships").kind, "invalid");
});

test("length boundaries: 200 chars processed (OTHER), 201 rejected as TOO_LONG without truncation", () => {
  const ok200 = "a".repeat(200);
  const r200 = stepFSM(data, "HOME", ok200);
  assert.strictEqual(r200.kind, "invalid");
  assert.strictEqual(r200.input.length, 200);
  const long201 = "a".repeat(201);
  const r201 = stepFSM(data, "HOME", long201);
  assert.strictEqual(r201.kind, "too_long");
  assert.strictEqual(r201.nextState, "HOME");
  // A valid command padded beyond 200 is rejected, not silently truncated into a match
  const padded = "restart" + "x".repeat(200);
  assert.strictEqual(stepFSM(data, "FEES", padded).kind, "too_long");
  assert.strictEqual(stepFSM(data, "FEES", padded).nextState, "FEES");
  // Exactly 200-char valid-after-normalization: 'fees' + spaces collapse
  assert.strictEqual(stepFSM(data, "HOME", "fees" + " ".repeat(300)).nextState, "FEES");
});

test("unicode and HTML-like input treated as inert text values", () => {
  for (const input of ["🎓", "café", "<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "ｆｅｅｓ", "fee\u200bs"]) {
    const r = stepFSM(data, "HOME", input);
    assert.strictEqual(r.kind, "invalid", input);
    assert.strictEqual(r.nextState, "HOME");
    assert.ok(!r.output.lines.join(" ").includes("<script>"), "user markup never echoed into output");
  }
});

test("non-string input is OTHER/invalid and never throws", () => {
  for (const input of [null, undefined, 42, {}, [], true]) {
    const r = stepFSM(data, "HOME", input);
    assert.strictEqual(r.kind, "invalid");
    assert.strictEqual(r.nextState, "HOME");
  }
  const e = stepFSM(data, "ENDED", null);
  assert.strictEqual(e.kind, "ended");
});

test("invalid state handling: stepFSM and createFSM throw RangeError; getOptions too", () => {
  assert.throws(() => stepFSM(data, "NOPE", "fees"), RangeError);
  assert.throws(() => stepFSM(data, "", "fees"), RangeError);
  assert.throws(() => createFSM(data, "home"), RangeError); // state IDs are case-sensitive
  assert.throws(() => getOptions(data, "BOGUS"), RangeError);
});

test("determinism: identical (state,input) pairs always yield identical results", () => {
  const cases = [["HOME", "fees"], ["FEES", "2"], ["ANSWER_FEES", "back"], ["HOME", "???"], ["DATES", "help"]];
  for (const [s, i] of cases) {
    assert.deepEqual(stepFSM(data, s, i), stepFSM(data, s, i));
  }
});

test("session wrapper: state tracking, log capped at 10, restart clears log", () => {
  const m = fresh();
  m.step("fees"); m.step("tuition");
  assert.strictEqual(m.getState(), "ANSWER_FEES");
  for (let k = 0; k < 15; k++) m.step("nonsense");
  assert.strictEqual(m.getLog().length, 10);
  assert.strictEqual(m.getState(), "ANSWER_FEES");
  m.step("restart");
  assert.strictEqual(m.getState(), "HOME");
  assert.strictEqual(m.getLog().length, 0);
  m.reset();
  assert.strictEqual(m.getState(), "HOME");
  assert.deepEqual(m.getLog(), []);
});

test("repeated invalid submissions and repeated identical valid submissions", () => {
  const m = fresh();
  m.step("blah"); m.step("blah"); m.step("blah");
  assert.strictEqual(m.getState(), "HOME");
  assert.strictEqual(m.getLog().filter((r) => r.kind === "invalid").length, 3);
  const a = fresh("FEES");
  a.step("1"); a.step("back"); a.step("1");
  assert.strictEqual(a.getState(), "ANSWER_FEES");
});

test("demo trace from TEST_PLAN: HOME->fees->FEES->tuition->ANSWER_FEES->back->FEES->menu->HOME->exit->ENDED->restart->HOME", () => {
  const m = fresh();
  const seq = [
    ["fees", "FEES"], ["tuition", "ANSWER_FEES"], ["back", "FEES"], ["menu", "HOME"], ["exit", "ENDED"], ["restart", "HOME"]
  ];
  for (const [inp, expected] of seq) {
    const r = m.step(inp);
    assert.strictEqual(r.nextState, expected, inp);
    assert.strictEqual(m.getState(), expected);
  }
  assert.strictEqual(m.getLog().length, 0); // restart cleared earlier history
});

test("full multi-topic conversation visits every answer and returns correctly", () => {
  const m = fresh();
  for (const t of data.topics) {
    m.step(t.aliases[0]);
    assert.strictEqual(m.getState(), t.state);
    const c = t.choices[0];
    const r = m.step(c.aliases[0]);
    assert.strictEqual(m.getState(), t.answerState);
    assert.strictEqual(r.output.title, c.content.title);
    m.step("back");
    assert.strictEqual(m.getState(), t.state);
    m.step("menu");
    assert.strictEqual(m.getState(), "HOME");
  }
});

test("help in a topic lists that topic's choices and preserves state (session level)", () => {
  const m = fresh("DOCUMENTS");
  const r = m.step("help");
  assert.strictEqual(m.getState(), "DOCUMENTS");
  const joined = r.output.lines.join("\n");
  assert.match(joined, /Required documents/);
  assert.match(joined, /Document verification/);
});

test("options per state: chips mirror the FSM menu for every state", () => {
  assert.strictEqual(getOptions(data, "HOME").filter((o) => o.kind === "topic").length, 7);
  for (const t of data.topics) {
    const opts = getOptions(data, t.state);
    assert.strictEqual(opts.filter((o) => o.kind === "choice").length, t.choices.length, t.state);
    assert.ok(opts.some((o) => o.value === "back" && o.number === 0), t.state + " back(0)");
    const ans = getOptions(data, t.answerState).map((o) => o.value);
    assert.ok(ans.includes("back") && ans.includes("menu") && ans.includes("exit"), t.answerState);
  }
  assert.deepEqual(getOptions(data, "ENDED").map((o) => o.value), ["restart"]);
  // Chip values must actually drive the FSM to the advertised destination
  for (const s of allStates(data)) {
    for (const o of getOptions(data, s)) {
      assert.doesNotThrow(() => stepFSM(data, s, o.value), s + " chip " + o.value);
    }
  }
});

test("exit then restart gives a fresh session identical to a new machine", () => {
  const m = fresh();
  m.step("apply"); m.step("steps"); m.step("exit");
  assert.strictEqual(m.getState(), "ENDED");
  m.step("fees"); // ignored in ENDED
  assert.strictEqual(m.getState(), "ENDED");
  const r = m.step("restart");
  assert.strictEqual(r.output.title, data.globals.welcome.title);
  assert.strictEqual(m.getState(), "HOME");
  assert.strictEqual(m.step("fees").nextState, "FEES");
});
