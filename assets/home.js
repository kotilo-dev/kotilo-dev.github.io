// Home page: the engraved wall of the shell and the latest Desktop version number. Plain JS, no
// dependencies. (The mission control demo on the Desktop page lives in demo.js.)
(() => {
  "use strict";
  const $ = (sel, root = document) => root.querySelector(sel);


  /* ---- The shell ----
     Each product is the quarter disc of its square (clip-path in style.css), so the products
     together form the shell. This engraves the shell wall around them, as one band from the eye
     to the aperture: fine lines that follow the spiral, crossed now and then by a growth line.
     The band widens with every quarter turn and bridges the gaps between chambers, as a real
     shell's wall runs past its septa. It redraws whenever the shell changes size. */
  const body = $(".shell-body");
  const art = body && $(".shell-art", body);
  if (art) {
    const NS = "http://www.w3.org/2000/svg";
    const ORDER = ["more", "shells", "newtab", "deck", "kit", "desktop"]; // eye → aperture
    const GROWTH = 1.42; // band width multiplies by this every quarter turn
    const APERTURE = 0.034; // band width at the aperture, as a share of the largest chamber
    const CORDS = [0, 0.12, 0.27, 0.45, 0.68, 1]; // the lines along the band, inner edge to rim
    const SWEEP_AT = 150, SWEEP_MS = 1000; // the wall's growth; style.css opens the chambers to match
    const r1 = (n) => Math.round(n * 10) / 10;
    const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;
    const noise = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
    const node = (name, attrs, parent) => {
      const n = document.createElementNS(NS, name);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      return parent.appendChild(n);
    };
    // The first chamber's opening animation: the wall runs on its clock.
    const lead = document.documentElement.hasAttribute("data-grow")
      ? $(".ch-more", body).getAnimations().find((a) => a.animationName === "bloom")
      : null;
    const growing = () => lead && (lead.startTime === null || document.timeline.currentTime < lead.startTime + SWEEP_AT + SWEEP_MS);
    const reveal = (el, keyframes, delay, duration) => {
      const a = el.animate(keyframes, { delay, duration, fill: "backwards" });
      lead.ready.then(() => { a.startTime = lead.startTime; });
    };

    const draw = () => {
      const base = art.getBoundingClientRect();
      if (!base.width) return;
      // Each disc is centred on its hinge corner; its arc runs between the two neighbouring corners.
      const rooms = ORDER.map((id) => {
        const ch = $(".ch-" + id, body);
        const b = ch.getBoundingClientRect();
        const [hx, hy] = getComputedStyle(ch).getPropertyValue("--hinge").trim().split(/\s+/).map((v) => parseFloat(v) > 50);
        const x0 = b.left - base.left, y0 = b.top - base.top, x1 = x0 + b.width, y1 = y0 + b.height;
        const c = [hx ? x1 : x0, hy ? y1 : y0];
        return { id, c, r: b.width, ends: [[hx ? x0 : x1, c[1]], [c[0], hy ? y0 : y1]] };
      });
      // Chain the arcs: an arc's outer end is the corner nearest the next chamber's arc.
      for (let k = 0; k < rooms.length - 1; k++) {
        let best = Infinity;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          const [p, q] = [rooms[k].ends[i], rooms[k + 1].ends[j]];
          const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
          if (d < best) { best = d; rooms[k].out = i; rooms[k + 1].in = j; }
        }
      }
      rooms[0].in = 1 - rooms[0].out;
      rooms[rooms.length - 1].out = 1 - rooms[rooms.length - 1].in;

      art.setAttribute("viewBox", `0 0 ${r1(base.width)} ${r1(base.height)}`);
      art.textContent = "";
      const animate = growing();
      const defs = animate ? node("defs", {}, art) : null;
      const w0 = APERTURE * rooms[rooms.length - 1].r / GROWTH ** rooms.length;
      const total = rooms.reduce((sum, room) => sum + room.r, 0);
      let before = 0, prev = null; // prev: where the last arc's lines ended, to bridge the septum
      rooms.forEach((room, k) => {
        const [cx, cy] = room.c;
        const angle = (p) => Math.atan2(p[1] - cy, p[0] - cx);
        const a0 = angle(room.ends[room.in]);
        let da = angle(room.ends[room.out]) - a0;
        if (da > Math.PI) da -= 2 * Math.PI;
        if (da < -Math.PI) da += 2 * Math.PI;
        const width = (t) => w0 * GROWTH ** (k + t);
        const at = (t, f) => {
          const rad = room.r + f * width(t), th = a0 + da * t;
          return [cx + rad * Math.cos(th), cy + rad * Math.sin(th)];
        };
        const steps = Math.max(12, Math.round(room.r / 10));
        const ts = Array.from({ length: steps + 1 }, (_, s) => s / steps);

        const g = node("g", { class: "wall w-" + room.id }, art);
        // The band's body: a faint tone between the disc's edge and the rim.
        node("path", { class: "body", d: "M" + ts.map((t) => pt(at(t, 0))).join("L") + "L" + ts.slice().reverse().map((t) => pt(at(t, 1))).join("L") + "Z" }, g);
        // The lines along the band; each starts where the previous arc's line ended.
        const cords = CORDS.map((f, i) => {
          const pts = ts.map((t) => at(t, f));
          const d = (prev ? "M" + pt(prev[i]) + "L" : "M") + pts.map(pt).join("L");
          node("path", { class: i === 0 ? "edge" : i === CORDS.length - 1 ? "rim" : "cord", d }, g);
          return pts[pts.length - 1];
        });
        // Growth lines: every so often and unevenly, as the shell paused and grew on. Each one
        // sweeps back towards the eye as it crosses the band; some only cross its outer half.
        let checks = "";
        const len = room.r * Math.abs(da);
        for (let t = noise(k + 7) * width(0) / len, i = 0; t < 1; i++) {
          const back = 0.9 * width(t) / len, from = noise(k * 59 + i) < 0.35 ? 0.4 : 0;
          checks += "M" + pt(at(t, from)) + "Q" + pt(at(t - 0.2 * back, 0.55)) + " " + pt(at(t - back, 1));
          t += width(t) * (1.4 + 1.5 * noise(k * 131 + i)) / len;
        }
        if (k === rooms.length - 1) checks += "M" + pt(at(1, 0)) + "L" + pt(at(1, 1)); // the aperture's lip
        node("path", { class: "check", d: checks }, g);

        if (defs) {
          // The opening reveal travels along the band's middle, starting at the bridge.
          const mid = (prev ? "M" + pt(prev[Math.floor(CORDS.length / 2)]) + "L" : "M") + ts.map((t) => pt(at(t, 0.5))).join("L");
          const mask = node("mask", { id: "grow-" + room.id, maskUnits: "userSpaceOnUse", x: -200, y: -200, width: r1(base.width + 400), height: r1(base.height + 400) }, defs);
          const sweep = node("path", { d: mid, fill: "none", stroke: "#fff", "stroke-width": r1(width(1) * 1.5 + 8), pathLength: 1, "stroke-dasharray": 1 }, mask);
          g.setAttribute("mask", `url(#grow-${room.id})`);
          reveal(sweep, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], SWEEP_AT + SWEEP_MS * before / total, SWEEP_MS * room.r / total);
        }
        prev = cords;
        before += room.r;
      });
      // The eye, where the shell began.
      const e = rooms[0].ends[rooms[0].in];
      const eye = node("circle", { class: "eye", cx: r1(e[0]), cy: r1(e[1]), r: r1(Math.max(2.4, w0)) }, art);
      if (animate) reveal(eye, [{ opacity: 0 }, { opacity: 1 }], 60, 300);
    };

    let queued = false;
    new ResizeObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; draw(); });
    }).observe(body);
  }

  /* ---- Latest Desktop version, from the GitHub API ---- */
  const versions = document.querySelectorAll("[data-version]");
  if (versions.length) {
    fetch("https://api.github.com/repos/kotilo-dev/kotilo/releases/latest")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((rel) => { for (const v of versions) v.textContent = rel.tag_name; })
      .catch(() => {});
  }
})();
