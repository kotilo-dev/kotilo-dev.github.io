// Mission control demo on /desktop/: a ~9 s loop that pauses while the pointer or the keyboard focus
// is on the window, and keeps the taskbar badge and the snail in step. HTML is in the
// page; this only animates it. Plain JS, no dependencies.
(() => {
  "use strict";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);

  const mc = $("#mc");
  if (mc) {
    const OUT = {
      gateway: {
        work: ["• Added migration", "  AddCancellationStatus", "• Needs a database write."],
        perm: ["• Added migration", "  AddCancellationStatus", "• Needs a database write.", "› dotnet ef database…"],
        after: ["• Added migration", "  AddCancellationStatus", "• Applying migration…"],
      },
      orders: { work: ["● Edit approval.ts +12 −3", "● Bash npm test", "  PASS 14 tests", "✻ Running full suite…"] },
      docs: {
        work: ["● Write approval.md", "● Bash npm run build", "✻ Building…"],
        done: ["● Bash npm run build", "  42 pages in 3.1 s", "● Done."],
      },
      web: { idle: ["✦ Moved the date picker", "  into the shared package.", "  3 files changed."] },
    };
    const LABEL = { work: "Working", perm: "Needs permission", done: "Done", idle: "Idle" };
    const BASE = { gateway: 72, orders: 123, docs: 340, web: 1085 }; // seconds already elapsed at the start
    const cards = {};
    for (const el of mc.querySelectorAll("[data-agent]")) cards[el.dataset.agent] = { el, since: 0, base: 0 };
    const sum = $("#mc-sum"), msg = $("#mc-msg"), wait = $("#mc-wait"), badge = $("#mc-badge");
    const win = $(".mc", mc) || mc; // the window; hovering it pauses the demo
    let clock = 0; // demo time in ms; only advances while not paused

    const fmt = (s) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`);
    function set(agent, state, lines) {
      const c = cards[agent];
      c.el.dataset.state = state;
      $(".chip", c.el).textContent = LABEL[state];
      $(".mc-out", c.el).textContent = lines.join("\n");
      c.base = (state === "work" || state === "idle") && c.base ? c.base : 0;
      c.since = clock;
    }
    function summary() {
      const states = Object.values(cards).map((c) => c.el.dataset.state);
      const n = (s) => states.filter((x) => x === s).length;
      const parts = [`${states.length} agents`];
      if (n("perm")) parts.push(`${n("perm")} needs you`);
      if (n("work")) parts.push(`${n("work")} working`);
      if (n("done")) parts.push(`${n("done")} done`);
      if (n("idle")) parts.push(`${n("idle")} idle`);
      sum.textContent = parts.join(" · ");
      // The taskbar button counts what waits for you and unseen finished work: coral while
      // something waits, blue when it is only finished work.
      if (badge) {
        const count = n("perm") + n("done");
        badge.textContent = count ? String(count) : "";
        badge.dataset.tone = n("perm") ? "wait" : count ? "done" : "";
      }
      // The snail shows the combined state: waiting beats working beats done.
      mc.dataset.snail = n("perm") ? "perm" : n("work") ? "work" : "done";
    }
    function tickTimes() {
      for (const [id, c] of Object.entries(cards)) {
        const s = Math.floor((clock - c.since) / 1000) + c.base;
        $(".mc-t", c.el).textContent = fmt(s);
        if (id === "gateway" && c.el.dataset.state === "perm") wait.textContent = fmt(s);
      }
    }

    let resolved = false;
    function reset() {
      clock = 0;
      resolved = false;
      for (const b of mc.querySelectorAll(".mc-perm button")) b.classList.remove("picked");
      mc.dataset.perm = "closed";
      for (const id of Object.keys(cards)) {
        const state = OUT[id].work ? "work" : "idle";
        set(id, state, OUT[id][state]);
        cards[id].base = BASE[id];
      }
      msg.textContent = "3 agents working";
      summary();
    }
    function ask() {
      set("gateway", "perm", OUT.gateway.perm);
      mc.dataset.perm = "open";
      msg.textContent = "gateway needs you: Codex CLI wants to run a command";
      summary();
    }
    function answer(button) {
      if (resolved || mc.dataset.perm !== "open") return;
      resolved = true;
      button.classList.add("picked");
      const done = () => {
        mc.dataset.perm = "closed";
        set("gateway", "work", OUT.gateway.after);
        msg.textContent = `${button.dataset.answer}: gateway is working again`;
        summary();
      };
      still ? done() : setTimeout(done, 400);
    }
    function finish() {
      set("docs", "done", OUT.docs.done);
      msg.textContent = "docs-site is done";
      summary();
    }
    for (const b of mc.querySelectorAll(".mc-perm button")) b.addEventListener("click", () => answer(b));

    reset();
    if (still) {
      // Reduced motion: the permission step as a still frame, with all four states in view (the
      // buttons still answer it). The clock moves on a little so the timers do not all read 0s.
      finish();
      ask();
      clock += 14000;
      tickTimes();
    } else {
      // One agent finishes, then another asks; the answer goes through after a few seconds.
      const STEPS = [
        [1400, finish],
        [3000, ask],
        [6600, () => answer($(".mc-perm .primary", mc))],
        [9400, reset],
      ];
      let next = 0, hover = false, visible = true, last = performance.now();
      win.addEventListener("mouseenter", () => (hover = true));
      win.addEventListener("mouseleave", () => (hover = false));
      win.addEventListener("focusin", () => (hover = true));
      win.addEventListener("focusout", () => (hover = false));
      new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(mc);
      setInterval(() => {
        const now = performance.now();
        const dt = now - last;
        last = now;
        if (hover || !visible || document.hidden) return;
        clock += dt;
        while (next < STEPS.length && clock >= STEPS[next][0]) {
          const [, fn] = STEPS[next];
          next = fn === reset ? 0 : next + 1;
          fn();
        }
        tickTimes();
      }, 250);
    }
  }
})();
