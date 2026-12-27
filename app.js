/* app.js — DOM layer only. All conversation logic lives in fsm.js.
   User text is always inserted with textContent (never innerHTML). */
(function () {
  "use strict";

  var data = window.ADMISSIONS_DATA;
  var fsm = window.FSM.createFSM(data);
  var isProcessing = false;

  var chatLog = document.getElementById("chatLog");
  var chipBar = document.getElementById("chipBar");
  var form = document.getElementById("chatForm");
  var input = document.getElementById("userInput");
  var sendBtn = document.getElementById("sendBtn");
  var currentStateBadge = document.getElementById("currentState");
  var traceState = document.getElementById("traceState");
  var traceInput = document.getElementById("traceInput");
  var traceClass = document.getElementById("traceClass");
  var traceNext = document.getElementById("traceNext");
  var traceKind = document.getElementById("traceKind");
  var transitionLogEl = document.getElementById("transitionLog");
  var inspector = document.getElementById("inspector");
  var toggleBtn = document.getElementById("toggleInspectorBtn");
  var restartBtn = document.getElementById("restartBtn");

  document.getElementById("demoBanner").textContent = data.demoLabel;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderBot(output) {
    if (!output) return;
    var wrap = el("div", "msg msg-bot");
    wrap.appendChild(el("span", "who", "Helpdesk"));
    wrap.appendChild(el("p", null, output.title));
    output.lines.forEach(function (line) {
      var isListItem = line.indexOf("- ") === 0;
      if (isListItem) {
        var ul = wrap.querySelector("ul.batches");
        if (!ul) {
          ul = el("ul", "batches");
          wrap.appendChild(ul);
        }
        ul.appendChild(el("li", null, line.slice(2)));
      } else if (/^\d+\.\s/.test(line)) {
        wrap.appendChild(el("p", null, line));
      } else {
        wrap.appendChild(el("p", null, line));
      }
    });
    if (output.note) wrap.appendChild(el("p", "note", output.note));
    chatLog.appendChild(wrap);
  }

  function renderUser(text) {
    var wrap = el("div", "msg msg-user");
    wrap.appendChild(el("span", "who", "You"));
    wrap.appendChild(el("p", null, text));
    chatLog.appendChild(wrap);
  }

  function renderChips() {
    while (chipBar.firstChild) chipBar.removeChild(chipBar.firstChild);
    var ended = fsm.getState() === window.FSM.TERMINAL_STATE;
    window.FSM.getOptions(data, fsm.getState()).forEach(function (opt) {
      var b = el("button", "chip", opt.label);
      b.type = "button";
      b.disabled = ended && opt.kind !== "restart";
      b.setAttribute("data-value", opt.value);
      b.addEventListener("click", function () { submitValue(opt.value, opt.label); });
      chipBar.appendChild(b);
    });
    input.disabled = ended;
    sendBtn.disabled = ended;
    input.placeholder = ended
      ? "Session ended — type restart or press Restart"
      : "Type a choice, number, or command (help / back / menu / exit)…";
  }

  function renderInspector(last) {
    var state = fsm.getState();
    currentStateBadge.textContent = state;
    traceState.textContent = state;
    if (last) {
      traceInput.textContent = last.input || "(empty)";
      traceClass.textContent = last.inputClass;
      traceNext.textContent = last.nextState;
      traceKind.textContent = last.kind + (last.fromState === last.nextState ? " (self-loop)" : "");
    }
    while (transitionLogEl.firstChild) transitionLogEl.removeChild(transitionLogEl.firstChild);
    var log = fsm.getLog();
    if (log.length === 0) {
      transitionLogEl.appendChild(el("li", "muted", "No transitions yet. Restart clears this log."));
      return;
    }
    log.slice().reverse().forEach(function (r) {
      var txt = r.fromState + " --[" + r.inputClass + ": \"" + (r.input || "") + "\"]--> " + r.nextState + " (" + r.kind + ")";
      transitionLogEl.appendChild(el("li", null, txt));
    });
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function clearConversation() {
    while (chatLog.firstChild) chatLog.removeChild(chatLog.firstChild);
  }

  function submitValue(value, displayLabel) {
    if (isProcessing) return; // guards rapid clicks / repeated Enter
    var raw = String(value);
    if (raw.trim() === "") return; // empty input ignored: no bubble, no log entry
    isProcessing = true;
    try {
      renderUser(displayLabel || raw);
      var r = fsm.step(raw);
      if (r.kind === "restart") {
        clearConversation();
        renderUser(displayLabel || raw);
      }
      if (r.output) renderBot(r.output);
      renderChips();
      renderInspector(r);
      chatLog.scrollTop = chatLog.scrollHeight;
      if (fsm.getState() !== window.FSM.TERMINAL_STATE) input.focus();
    } finally {
      isProcessing = false;
    }
  }

  function restartSession(announce) {
    if (isProcessing) return;
    isProcessing = true;
    try {
      fsm.reset();
      clearConversation();
      renderBot(data.globals.welcome);
      renderChips();
      traceInput.textContent = "—"; traceClass.textContent = "—";
      traceNext.textContent = "—"; traceKind.textContent = announce ? "restart" : "—";
      renderInspector(null);
      currentStateBadge.textContent = fsm.getState();
      traceState.textContent = fsm.getState();
      input.value = "";
      input.focus();
      chatLog.scrollTop = chatLog.scrollHeight;
    } finally {
      isProcessing = false;
    }
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var v = input.value;
    input.value = "";
    submitValue(v);
  });

  restartBtn.addEventListener("click", function () { restartSession(true); });

  toggleBtn.addEventListener("click", function () {
    var layout = document.querySelector(".layout");
    var hidden = layout.classList.toggle("inspector-hidden");
    inspector.hidden = hidden;
    toggleBtn.textContent = hidden ? "Show FSM inspector" : "Hide FSM inspector";
    toggleBtn.setAttribute("aria-expanded", hidden ? "false" : "true");
  });

  renderBot(data.globals.welcome);
  renderChips();
  renderInspector(null);
  input.focus();
})();
