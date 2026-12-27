/* fsm.js — Pure deterministic finite-state machine. No DOM access.
   Loaded as a classic script in the browser (uses global ADMISSIONS_DATA)
   and via require() in Node tests. See docs/TOC.md for the formal model. */
(function (global) {
  "use strict";

  var MAX_INPUT_LENGTH = 200;
  var INITIAL_STATE = "HOME";
  var TERMINAL_STATE = "ENDED";

  var GLOBAL_ALIASES = {
    restart: ["restart", "reset", "start over", "begin again"],
    exit: ["exit", "quit", "end", "bye"],
    help: ["help", "?", "instructions", "commands"],
    menu: ["menu", "main menu", "main-menu", "main", "home", "start"],
    back: ["back", "return", "go back"]
  };
  // Global precedence (highest first): restart > exit > help > menu > back > local.
  var GLOBAL_ORDER = ["restart", "exit", "help", "menu", "back"];

  function loadDefaultData() {
    if (global.ADMISSIONS_DATA) return global.ADMISSIONS_DATA;
    if (typeof module !== "undefined" && module.exports) {
      try { return require("./data.js"); } catch (e) { return null; }
    }
    return null;
  }

  function normalizeInput(raw) {
    if (typeof raw !== "string") return "";
    var collapsed = raw.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
    if (collapsed === "?") return "?"; // shipped help alias; punctuation stripping would erase it
    return collapsed.replace(/^[.!?,;:\s]+|[.!?,;:\s]+$/g, "");
  }

  function cloneOutput(out) {
    return { title: out.title, lines: out.lines.slice(), note: out.note || null };
  }

  function topicByState(data, state) {
    for (var i = 0; i < data.topics.length; i++) {
      if (data.topics[i].state === state || data.topics[i].answerState === state) return data.topics[i];
    }
    return null;
  }

  function allStates(data) {
    var states = [INITIAL_STATE];
    data.topics.forEach(function (t) { states.push(t.state, t.answerState); });
    states.push(TERMINAL_STATE);
    return states;
  }

  function validateData(data) {
    if (!data || !data.globals || !Array.isArray(data.topics) || data.topics.length === 0) {
      throw new Error("Invalid data: topics and globals are required");
    }
    ["welcome", "alreadyHome", "invalid", "tooLong", "exited", "endedHint"].forEach(function (k) {
      if (!data.globals[k] || !data.globals[k].title || !Array.isArray(data.globals[k].lines) || data.globals[k].lines.length === 0) {
        throw new Error("Invalid data: missing global text '" + k + "'");
      }
    });
    var globalSet = {};
    GLOBAL_ORDER.forEach(function (g) {
      GLOBAL_ALIASES[g].forEach(function (a) {
        if (globalSet[a]) throw new Error("Duplicate global alias: " + a);
        globalSet[a] = g;
      });
    });

    function checkAliases(owner, aliases) {
      if (!Array.isArray(aliases) || aliases.length === 0) throw new Error("Invalid data: " + owner + " needs aliases");
      var seen = {};
      aliases.forEach(function (a) {
        var n = normalizeInput(a);
        if (!n) throw new Error("Invalid data: empty alias in " + owner);
        if (seen[n]) throw new Error("Duplicate alias '" + n + "' in " + owner);
        if (globalSet[n]) throw new Error("Alias '" + n + "' in " + owner + " collides with global command " + globalSet[n]);
        if (/^\d+$/.test(n)) throw new Error("Alias '" + n + "' in " + owner + " collides with numeric menu choices");
        seen[n] = true;
      });
      return seen;
    }

    var homeSeen = {};
    data.topics.forEach(function (t) {
      if (!t.id || !t.state || !t.answerState || !t.label) throw new Error("Invalid data: topic missing id/state/answerState/label");
      if (!Array.isArray(t.choices) || t.choices.length < 2 || t.choices.length > 3) {
        throw new Error("Invalid data: topic " + t.id + " must have 2-3 choices");
      }
      var seen = checkAliases("topic " + t.id, t.aliases);
      Object.keys(seen).forEach(function (a) {
        if (homeSeen[a]) throw new Error("Duplicate alias '" + a + "' in HOME menu");
        homeSeen[a] = true;
      });
      t.choices.forEach(function (c) {
        if (!c.id || !c.label || !c.content || !c.content.title || !Array.isArray(c.content.lines) || c.content.lines.length === 0) {
          throw new Error("Invalid data: choice " + (c.id || "?") + " in topic " + t.id + " missing content");
        }
        checkAliases("choice " + c.id + " of " + t.id, c.aliases);
      });
    });
    var states = allStates(data);
    if (new Set(states).size !== states.length) throw new Error("Invalid data: duplicate state IDs");
    return true;
  }

  function getOptions(data, state) {
    validateState(data, state);
    var topic = topicByState(data, state);
    var opts = [];
    if (state === INITIAL_STATE) {
      data.topics.forEach(function (t, i) {
        opts.push({ label: t.label, value: t.aliases[0], number: i + 1, kind: "topic" });
      });
    } else if (topic && topic.state === state) {
      topic.choices.forEach(function (c, i) {
        opts.push({ label: c.label, value: c.aliases[0], number: i + 1, kind: "choice" });
      });
      opts.push({ label: "Back", value: "back", number: 0, kind: "back" });
      opts.push({ label: "Main menu", value: "menu", number: null, kind: "menu" });
    } else if (topic && topic.answerState === state) {
      opts.push({ label: "Back to " + topic.label, value: "back", number: 0, kind: "back" });
      opts.push({ label: "Main menu", value: "menu", number: null, kind: "menu" });
      opts.push({ label: "Exit", value: "exit", number: null, kind: "exit" });
    }
    if (state !== TERMINAL_STATE) {
      opts.push({ label: "Help", value: "help", number: null, kind: "help" });
    }
    if (state === INITIAL_STATE) opts.push({ label: "Exit", value: "exit", number: null, kind: "exit" });
    if (state === TERMINAL_STATE) opts = [{ label: "Restart", value: "restart", number: null, kind: "restart" }];
    return opts;
  }

  function validateState(data, state) {
    if (allStates(data).indexOf(state) === -1) throw new RangeError("Unknown state: " + state);
  }

  function result(from, normalized, inputClass, next, kind, output) {
    return {
      fromState: from,
      input: normalized,
      inputClass: inputClass,
      nextState: next,
      kind: kind,
      output: output ? cloneOutput(output) : null,
      accepted: kind !== "invalid" && kind !== "empty" && kind !== "too_long" && kind !== "ended"
    };
  }

  function helpOutput(data, state) {
    var lines = [data.globals.helpIntro];
    getOptions(data, state).forEach(function (o) {
      lines.push("- " + o.label + (o.number !== null && o.number !== undefined ? " (type " + o.number + ")" : "") + ": type \"" + o.value + "\"");
    });
    lines.push("Global commands: \"back\", \"menu\", \"help\", \"exit\", \"restart\".");
    return { title: "Help", lines: lines, note: null };
  }

  function invalidOutput(data, state) {
    var out = cloneOutput(data.globals.invalid);
    var labels = getOptions(data, state).map(function (o) { return o.label; });
    if (labels.length) out.lines.push("Valid now: " + labels.join(", ") + ".");
    return out;
  }

  function matchGlobal(normalized) {
    for (var i = 0; i < GLOBAL_ORDER.length; i++) {
      if (GLOBAL_ALIASES[GLOBAL_ORDER[i]].indexOf(normalized) !== -1) return GLOBAL_ORDER[i];
    }
    return null;
  }

  function stepFSM(data, state, rawInput) {
    validateState(data, state);
    var normalized = normalizeInput(rawInput);

    if (typeof rawInput === "string" && normalized === "") {
      return { fromState: state, input: "", inputClass: "EMPTY", nextState: state, kind: "empty", output: null, accepted: false };
    }
    if (typeof rawInput === "string" && normalized.length > MAX_INPUT_LENGTH) {
      return result(state, normalized, "TOO_LONG", state, "too_long", data.globals.tooLong);
    }
    if (typeof rawInput !== "string") {
      var nc = state === TERMINAL_STATE ? data.globals.endedHint : invalidOutput(data, state);
      return result(state, "", "OTHER", state, state === TERMINAL_STATE ? "ended" : "invalid", nc);
    }

    // Terminal state: only RESTART leaves ENDED.
    if (state === TERMINAL_STATE) {
      if (matchGlobal(normalized) === "restart") {
        return result(state, normalized, "RESTART", INITIAL_STATE, "restart", data.globals.welcome);
      }
      return result(state, normalized, "OTHER", TERMINAL_STATE, "ended", data.globals.endedHint);
    }

    // Global commands take precedence over every local choice.
    var g = matchGlobal(normalized);
    if (g === "restart") return result(state, normalized, "RESTART", INITIAL_STATE, "restart", data.globals.welcome);
    if (g === "exit") return result(state, normalized, "EXIT", TERMINAL_STATE, "exit", data.globals.exited);
    if (g === "help") return result(state, normalized, "HELP", state, "help", helpOutput(data, state));
    if (g === "menu") {
      return result(state, normalized, "MENU", INITIAL_STATE, state === INITIAL_STATE ? "menu_home" : "menu", data.globals.welcome);
    }
    if (g === "back") {
      var topicB = topicByState(data, state);
      if (state === INITIAL_STATE) return result(state, normalized, "BACK", INITIAL_STATE, "back_home", data.globals.alreadyHome);
      if (topicB && topicB.answerState === state) return result(state, normalized, "BACK", topicB.state, "back", topicB ? { title: topicB.label, lines: [topicPrompt(data, topicB)] } : data.globals.welcome);
      return result(state, normalized, "BACK", INITIAL_STATE, "back", data.globals.welcome);
    }

    // Local, state-dependent choices only.
    if (state === INITIAL_STATE) {
      for (var i = 0; i < data.topics.length; i++) {
        var t = data.topics[i];
        if (t.aliases.indexOf(normalized) !== -1 || normalized === String(i + 1)) {
          return result(state, normalized, "TOPIC_" + t.id.toUpperCase(), t.state, "topic", { title: t.label, lines: [topicPrompt(data, t)] });
        }
      }
    } else {
      var topic = topicByState(data, state);
      if (topic && topic.state === state) {
        for (var j = 0; j < topic.choices.length; j++) {
          var c = topic.choices[j];
          if (c.aliases.indexOf(normalized) !== -1 || normalized === String(j + 1)) {
            return result(state, normalized, "CHOICE_" + c.id.toUpperCase(), topic.answerState, "answer", c.content);
          }
        }
        if (normalized === "0") return result(state, normalized, "BACK", INITIAL_STATE, "back", data.globals.welcome);
      } else if (topic && topic.answerState === state) {
        if (normalized === "0") return result(state, normalized, "BACK", topic.state, "back", { title: topic.label, lines: [topicPrompt(data, topic)] });
      }
    }

    // OTHER: self-loop, guidance preserves the current state.
    return result(state, normalized, "OTHER", state, "invalid", invalidOutput(data, state));
  }

  function topicPrompt(data, topic) {
    var parts = topic.choices.map(function (c, i) { return (i + 1) + " = " + c.label; });
    return "Choose an option: " + parts.join("; ") + ". Type 0 or \"back\" for the previous step, \"menu\" for the main menu, or \"help\".";
  }

  function getTransitionTable(data) {
    var rows = [];
    function add(from, cls, example, to, kind) { rows.push({ from: from, inputClass: cls, example: example, to: to, kind: kind }); }
    allStates(data).forEach(function (s) {
      var topic = topicByState(data, s);
      if (s === TERMINAL_STATE) {
        add(s, "RESTART", "restart", INITIAL_STATE, "restart");
        add(s, "OTHER", "(anything else)", TERMINAL_STATE, "ended");
      } else {
        add(s, "RESTART", "restart", INITIAL_STATE, "restart");
        add(s, "EXIT", "exit", TERMINAL_STATE, "exit");
        add(s, "HELP", "help", s, "help");
        add(s, "MENU", "menu", INITIAL_STATE, s === INITIAL_STATE ? "menu_home" : "menu");
        var backTo = s === INITIAL_STATE ? INITIAL_STATE
          : (topic && topic.answerState === s ? topic.state : INITIAL_STATE);
        add(s, "BACK", "back", backTo, s === INITIAL_STATE ? "back_home" : "back");
        if (s === INITIAL_STATE) {
          data.topics.forEach(function (t, i) { add(s, "TOPIC_" + t.id.toUpperCase(), t.aliases[0] + " / " + (i + 1), t.state, "topic"); });
        } else if (topic && topic.state === s) {
          topic.choices.forEach(function (c, i) { add(s, "CHOICE_" + c.id.toUpperCase(), c.aliases[0] + " / " + (i + 1), topic.answerState, "answer"); });
          add(s, "BACK(0)", "0", INITIAL_STATE, "back");
        } else if (topic && topic.answerState === s) {
          add(s, "BACK(0)", "0", topic.state, "back");
        }
        add(s, "OTHER", "(unrecognised)", s, "invalid");
      }
      add(s, "EMPTY", "(empty)", s, "empty");
      add(s, "TOO_LONG", "(>200 chars)", s, "too_long");
    });
    return rows;
  }

  function createFSM(data, initialState) {
    var d = data || loadDefaultData();
    if (!d) throw new Error("createFSM: no data supplied and no global ADMISSIONS_DATA");
    validateData(d);
    var start = initialState === undefined ? INITIAL_STATE : initialState;
    validateState(d, start);
    var state = start;
    var log = [];
    return {
      getState: function () { return state; },
      getData: function () { return d; },
      getLog: function () { return log.slice(); },
      reset: function () { state = INITIAL_STATE; log = []; },
      step: function (rawInput) {
        var r = stepFSM(d, state, rawInput);
        state = r.nextState;
        if (r.kind === "restart") {
          log = [];
        } else if (r.kind !== "empty") {
          log.push(r);
          if (log.length > 10) log = log.slice(log.length - 10);
        }
        return r;
      }
    };
  }

  var api = {
    MAX_INPUT_LENGTH: MAX_INPUT_LENGTH,
    INITIAL_STATE: INITIAL_STATE,
    TERMINAL_STATE: TERMINAL_STATE,
    GLOBAL_ALIASES: GLOBAL_ALIASES,
    GLOBAL_ORDER: GLOBAL_ORDER,
    normalizeInput: normalizeInput,
    validateData: validateData,
    allStates: allStates,
    getOptions: getOptions,
    getTransitionTable: getTransitionTable,
    stepFSM: stepFSM,
    createFSM: createFSM
  };

  global.FSM = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
