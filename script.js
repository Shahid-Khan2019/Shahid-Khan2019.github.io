/* Shahid Ullah — portfolio interactions */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const C = { blue: "#2f5e9e", orange: "#d9711a", berry: "#c2366b", yellow: "#ffd84d", ink: "#172338" };

  /* ---------- shared tooltip ---------- */
  const tip = $("#tip");
  const showTip = (text, x, y) => { tip.textContent = text; tip.hidden = false; tip.style.left = x + "px"; tip.style.top = y + "px"; };
  const hideTip = () => (tip.hidden = true);

  /* =====================================================
     HERO — the name, plotted as data points
     ===================================================== */
  const frame = $(".chart-frame");
  const canvas = $("#field");
  const ctx = canvas.getContext("2d");
  const nameEl = $("#heroName");
  const legend = $("#legend");
  const SERIES = [
    { color: C.blue, label: "Machine learning" },
    { color: C.berry, label: "NLP" },
    { color: C.orange, label: "Data & analytics" },
  ];
  let W = 0, H = 0, pts = [], centers = [], clustered = false, inView = true, visible = true;
  const mouse = { x: -1e4, y: -1e4, on: false };
  if (coarse) $("#hintText").textContent = "drag across my name!";

  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  function build() {
    const fr = canvas.getBoundingClientRect();
    W = fr.width; H = fr.height;
    if (!W || !H) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Rasterise each word exactly where the real <h1> sits, so the dots line up with it.
    const off = document.createElement("canvas");
    off.width = Math.ceil(W); off.height = Math.ceil(H);
    const o = off.getContext("2d");
    const cs = getComputedStyle(nameEl);
    const fs = parseFloat(cs.fontSize);
    o.font = `800 ${fs}px ${cs.fontFamily}`;
    if ("letterSpacing" in o) o.letterSpacing = cs.letterSpacing;
    o.fillStyle = "#000"; o.textBaseline = "alphabetic";
    let minY = 1e9, maxY = 0;
    $$("span", nameEl).forEach((sp) => {
      const r = sp.getBoundingClientRect();
      const text = sp.textContent;
      const m = o.measureText(text);
      const A = m.fontBoundingBoxAscent ?? fs * 0.9, D = m.fontBoundingBoxDescent ?? fs * 0.25;
      const base = r.top - fr.top + (r.height - (A + D)) / 2 + A;
      const sx = m.width ? r.width / m.width : 1;
      o.save(); o.translate(r.left - fr.left, base); o.scale(sx, 1); o.fillText(text, 0, 0); o.restore();
      minY = Math.min(minY, r.top - fr.top); maxY = Math.max(maxY, r.bottom - fr.top);
    });
    const data = o.getImageData(0, 0, off.width, off.height).data;
    const gap = Math.max(4, Math.round(fs / 30));
    const homes = [];
    for (let y = 0; y < off.height; y += gap)
      for (let x = 0; x < off.width; x += gap)
        if (data[(y * off.width + x) * 4 + 3] > 140) homes.push([x + (Math.random() - .5), y + (Math.random() - .5)]);

    // k-means style cluster targets
    const mid = (minY + maxY) / 2, narrow = W < 640;
    centers = narrow
      ? [[W * .3, mid - H * .16], [W * .72, mid - H * .02], [W * .38, mid + H * .2]]
      : [[W * .2, mid + H * .04], [W * .5, mid - H * .1], [W * .8, mid + H * .06]];
    const sig = Math.min(H * .1, W * .06);
    legend.innerHTML = "";
    centers.forEach(([x, y], i) => {
      const s = document.createElement("span");
      s.style.left = x + "px"; s.style.top = (y - sig * 2.4) + "px";
      s.innerHTML = `<i style="display:inline-block;width:12px;height:12px;border-radius:50%;border:2px solid ${C.ink};background:${SERIES[i].color};margin-right:6px"></i>${SERIES[i].label}`;
      legend.appendChild(s);
    });

    const prev = pts;
    pts = homes.map(([hx, hy], i) => {
      const c = (Math.random() * 3) | 0, p = prev[i];
      return {
        x: p ? p.x : W / 2 + gauss() * W * .3, y: p ? p.y : H + 40 + Math.random() * 80,
        vx: 0, vy: 0, hx, hy, c,
        cx: centers[c][0] + gauss() * sig, cy: centers[c][1] + gauss() * sig * .8,
        r: Math.random() < .12 ? 3 : 2.1,
      };
    });
    if (reduce) pts.forEach((p) => { p.x = clustered ? p.cx : p.hx; p.y = clustered ? p.cy : p.hy; });
    document.body.classList.add("js-on");
  }

  function step() {
    const R = Math.max(70, W * .075), R2 = R * R;
    for (const p of pts) {
      const tx = clustered ? p.cx : p.hx, ty = clustered ? p.cy : p.hy;
      p.vx += (tx - p.x) * .05; p.vy += (ty - p.y) * .05;
      if (mouse.on) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > .01) { const f = (1 - d2 / R2) * 7 / Math.sqrt(d2); p.vx += dx * f; p.vy += dy * f; }
      }
      p.vx *= .8; p.vy *= .8; p.x += p.vx; p.y += p.vy;
    }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (clustered) {
      ctx.setLineDash([5, 6]); ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(23,35,56,.35)";
      centers.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, Math.min(H * .2, W * .13), 0, 7); ctx.stroke(); });
      ctx.setLineDash([]); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink;
      centers.forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7); ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7); ctx.stroke(); });
    }
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = SERIES[c].color; ctx.beginPath();
      for (const p of pts) if (p.c === c) { ctx.moveTo(p.x + p.r, p.y); ctx.arc(p.x, p.y, p.r, 0, 6.2832); }
      ctx.fill();
    }
  }
  function loop() { if (inView && visible) { if (!reduce) step(); draw(); } requestAnimationFrame(loop); }

  const setMouse = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = !reduce;
    $(".note-hover").classList.add("gone");
  };
  frame.addEventListener("pointermove", setMouse);
  frame.addEventListener("pointerdown", setMouse);
  frame.addEventListener("pointerleave", () => (mouse.on = false));
  frame.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") mouse.on = false; });

  const clusterBtn = $("#clusterBtn");
  clusterBtn.addEventListener("click", () => {
    clustered = !clustered;
    clusterBtn.setAttribute("aria-pressed", clustered);
    clusterBtn.textContent = clustered ? "Put my name back" : "Run k-means on my name";
    legend.classList.toggle("show", clustered);
    $(".note-hover").classList.add("gone");
    if (reduce) pts.forEach((p) => { p.x = clustered ? p.cx : p.hx; p.y = clustered ? p.cy : p.hy; });
  });

  new IntersectionObserver(([e]) => (inView = e.isIntersecting)).observe(frame);
  document.addEventListener("visibilitychange", () => (visible = !document.hidden));
  let rt, lastW = innerWidth;
  addEventListener("resize", () => { if (Math.abs(innerWidth - lastW) < 2) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(build, 200); });
  const fontReady = document.fonts ? document.fonts.load('800 100px "Bricolage Grotesque"').catch(() => {}) : Promise.resolve();
  Promise.race([fontReady, new Promise((r) => setTimeout(r, 1800))]).then(() => {
    try { build(); loop(); } catch (err) { document.body.classList.remove("js-on"); } // the real h1 stays visible
  });
  if (document.fonts) document.fonts.addEventListener?.("loadingdone", () => build());

  /* =====================================================
     Click anywhere: a little burst of data points
     ===================================================== */
  if (!reduce) {
    const cols = [C.blue, C.berry, C.orange, C.yellow];
    document.addEventListener("pointerdown", (e) => {
      if (e.target.closest("input, textarea, .chart-frame, dialog")) return;
      for (let i = 0; i < 7; i++) {
        const d = document.createElement("span");
        d.className = "burst"; d.style.background = cols[i % 4];
        d.style.left = e.clientX - 4.5 + "px"; d.style.top = e.clientY - 4.5 + "px";
        document.body.appendChild(d);
        const a = (Math.PI * 2 * i) / 7 + Math.random() * .6, dist = 26 + Math.random() * 30;
        d.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist}px) scale(.2)`, opacity: 0 }],
          { duration: 550 + Math.random() * 200, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => d.remove();
      }
    }, { passive: true });
  }

  /* =====================================================
     Nav, progress, active section
     ===================================================== */
  const nav = $(".nav"), bar = $(".progress span");
  const onScroll = () => {
    nav.classList.toggle("solid", scrollY > 30);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const links = $$(".nav nav a");
  const so = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["work", "teaching", "toolkit", "background", "contact"].forEach((id) => so.observe(document.getElementById(id)));

  /* Sticky notes wiggle when clicked */
  $$(".sticky").forEach((s) => s.addEventListener("click", () => {
    s.classList.remove("wiggle"); void s.offsetWidth; s.classList.add("wiggle");
  }));

  /* =====================================================
     Project folders
     ===================================================== */
  const tabs = $$('[role="tab"]');
  const panelInit = {};
  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab, p = document.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; p.hidden = !on;
      p.classList.remove("enter"); if (on) { void p.offsetWidth; p.classList.add("enter"); }
    });
    if (focus) tab.focus();
    const list = tab.parentElement;
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tab.offsetLeft - 16, behavior: reduce ? "auto" : "smooth" });
    const k = tab.id.slice(4); panelInit[k] && panelInit[k]();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t));
    t.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
      if (e.key === "Home") { e.preventDefault(); selectTab(tabs[0], true); }
      if (e.key === "End") { e.preventDefault(); selectTab(tabs.at(-1), true); }
    });
  });


  /* ---------- Qanoon AI: pipeline + search modes ---------- */
  (() => {
    const steps = $$("#lawFlow li"), info = $("#lawInfo");
    let i = 0, auto = !reduce;
    const light = (n) => { steps.forEach((s, j) => s.classList.toggle("lit", j === n)); info.textContent = $("button", steps[n]).dataset.info; };
    light(0);
    setInterval(() => { if (!auto || $("#panel-law").hidden) return; i = (i + 1) % steps.length; light(i); }, 4200);
    steps.forEach((s, j) => $("button", s).addEventListener("click", () => { auto = false; i = j; light(j); }));

    const out = {
      vec:  ["Can rank passages about similar topics above the exact section you asked for.", "Finds passages about the same idea, even when they use different words.", true, false],
      bm:   ["Matches the section number exactly.", "Misses passages that use different words from the question.", false, true],
      both: ["Keyword search catches the exact section, meaning search fills in around it.", "Meaning search finds the idea, keyword search adds exact terms. The best 10 are kept.", false, false],
    };
    const a = $("#modeA"), b = $("#modeB"), btns = $$(".mode");
    const set = (m) => {
      btns.forEach((x) => { const on = x.dataset.m === m; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
      const [ta, tb, pa, pb] = out[m];
      a.textContent = ta; b.textContent = tb; a.classList.toggle("part", pa); b.classList.toggle("part", pb);
    };
    btns.forEach((x) => x.addEventListener("click", () => set(x.dataset.m)));
    set("vec");
  })();

  /* ---------- FYP ---------- */
  (() => {
    const steps = $$("#fypFlow li");
    let i = 0, auto = !reduce;
    const light = (n) => steps.forEach((s, j) => s.classList.toggle("lit", j === n));
    light(0);
    setInterval(() => { if (!auto || $("#panel-fyp").hidden) return; i = (i + 1) % steps.length; light(i); }, 1400);
    steps.forEach((s, j) => $("button", s).addEventListener("click", () => { auto = false; i = j; light(j); }));

    const sliders = $$(".iv-sliders input"), arc = $("#ivArc"), stamp = $("#ivStamp");
    let last = "";
    const update = () => {
      let s = 0;
      sliders.forEach((r) => { r.nextElementSibling.value = r.value; s += r.value * r.dataset.w; });
      s = Math.round(s);
      $("#ivScore").textContent = s;
      arc.style.strokeDashoffset = 157.1 * (1 - s / 100);
      const [label, cls, col] = s >= 70 ? ["Shortlisted", "", "#3aa58f"] : s >= 50 ? ["Second round", "maybe", C.orange] : ["Not this time", "no", "#d23b33"];
      arc.style.stroke = col;
      if (label !== last) {
        stamp.textContent = label; stamp.className = "stamp " + cls;
        if (last) { void stamp.offsetWidth; stamp.classList.add("pop"); }
        last = label;
      }
    };
    sliders.forEach((r) => r.addEventListener("input", update)); update();
  })();

  /* ---------- HR dashboard (data read from Shahid's Tableau dashboard) ---------- */
  (() => {
    const roles = [["Packaging Associate", 22], ["Production Operator", 20], ["Sales Representative", 18], ["Quality Control", 17], ["Chocolatier", 17],
      ["Research Analyst", 16], ["Product Manager", 16], ["Research Scientist", 15], ["Marketing Specialist", 10], ["Marketing Manager", 10]];
    const total = 161, female = 88, male = 73;
    const years = [2017, 2018, 2019, 2020, 2021, 2022, 2023];
    const fem = [null, 10, 28, 46, 61, 72, 88], mal = [8, 23, 34, 45, 57, 69, 73];

    // Bars
    const host = $("#rolesBars"), max = 22;
    roles.forEach(([n, v]) => {
      const row = document.createElement("div");
      row.className = "bar-row"; row.tabIndex = 0;
      row.setAttribute("aria-label", `${n}: ${v} people, ${(v / total * 100).toFixed(1)}% of staff`);
      row.innerHTML = `<span></span><div class="bar-track"><div class="bar-fill" data-s="${v / max}"></div></div><b>${v}</b>`;
      row.firstChild.textContent = n;
      const tipIt = (x, y) => showTip(`${v} people · ${(v / total * 100).toFixed(1)}% of staff`, x, y);
      row.addEventListener("pointermove", (e) => tipIt(e.clientX, e.clientY));
      row.addEventListener("pointerleave", hideTip);
      row.addEventListener("focus", () => { const r = row.getBoundingClientRect(); tipIt(r.left + r.width / 2, r.top); });
      row.addEventListener("blur", hideTip);
      host.appendChild(row);
    });

    // Gender split
    const split = $("#genderSplit");
    split.innerHTML = `<div style="flex:1">Female ${female} · ${Math.round(female / total * 100)}%</div><div style="flex:1">Male ${male} · ${Math.round(male / total * 100)}%</div>`;

    // Growth line chart
    const w = 360, h = 170, pl = 28, pr = 70, pt = 10, pb = 24;
    const xs = (i) => pl + (i / (years.length - 1)) * (w - pl - pr);
    const ys = (v) => pt + (1 - v / 100) * (h - pt - pb);
    const path = (arr) => arr.map((v, i) => v == null ? null : `${xs(i)},${ys(v)}`).filter(Boolean).map((p, i) => (i ? "L" : "M") + p).join(" ");
    const g = $("#growth");
    g.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Cumulative staff by year joined. By 2023, 88 female and 73 male.">
      ${[0, 50, 100].map((v) => `<line class="gridl" x1="${pl}" x2="${w - pr}" y1="${ys(v)}" y2="${ys(v)}"/><text class="axl" x="${pl - 6}" y="${ys(v) + 4}" text-anchor="end">${v}</text>`).join("")}
      ${years.map((y, i) => `<text class="axl" x="${xs(i)}" y="${h - 6}" text-anchor="middle">${String(y).slice(2) === "17" || i % 2 === 0 ? y : ""}</text>`).join("")}
      <path class="ln" id="lnM" d="${path(mal)}" stroke="${C.orange}"/>
      <path class="ln" id="lnF" d="${path(fem)}" stroke="${C.blue}"/>
      <text class="endlab" x="${xs(6) + 8}" y="${ys(88) + 4}">Female 88</text>
      <text class="endlab" x="${xs(6) + 8}" y="${ys(73) + 4}">Male 73</text>
      <g id="hov" style="display:none"><line class="xhair" y1="${pt}" y2="${h - pb}"/><circle r="5" fill="${C.blue}" stroke="#fff" stroke-width="2"/><circle r="5" fill="${C.orange}" stroke="#fff" stroke-width="2"/></g>
      <rect x="${pl - 10}" y="0" width="${w - pl - pr + 20}" height="${h}" fill="transparent" id="hit"/>
    </svg>`;
    const svg = $("svg", g), hov = $("#hov", g), [cf, cm] = $$("circle", hov), xl = $("line", hov);
    $("#hit", g).addEventListener("pointermove", (e) => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * w;
      const i = Math.max(0, Math.min(6, Math.round((x - pl) / ((w - pl - pr) / 6))));
      hov.style.display = ""; xl.setAttribute("x1", xs(i)); xl.setAttribute("x2", xs(i));
      cm.setAttribute("cx", xs(i)); cm.setAttribute("cy", ys(mal[i]));
      cf.style.display = fem[i] == null ? "none" : ""; if (fem[i] != null) { cf.setAttribute("cx", xs(i)); cf.setAttribute("cy", ys(fem[i])); }
      showTip(`${years[i]}: female ${fem[i] ?? "–"}, male ${mal[i]}`, r.left + xs(i) / w * r.width, r.top + ys(Math.max(mal[i], fem[i] || 0)) / h * r.height);
    });
    $("#hit", g).addEventListener("pointerleave", () => { hov.style.display = "none"; hideTip(); });

    // Tables
    $("#numTables").innerHTML =
      `<table><caption class="sr-cap"></caption><tr><th>Job title</th><th>Staff</th></tr>${roles.map(([n, v]) => `<tr><td>${n}</td><td>${v}</td></tr>`).join("")}</table>` +
      `<table><tr><th>Year</th><th>Female</th><th>Male</th></tr>${years.map((y, i) => `<tr><td>${y}</td><td>${fem[i] ?? "–"}</td><td>${mal[i]}</td></tr>`).join("")}<tr><td>Total</td><td>${female}</td><td>${male}</td></tr></table>`;

    let drawn = false;
    panelInit.hr = () => {
      if (drawn) return; drawn = true;
      requestAnimationFrame(() => {
        $$(".bar-fill", host).forEach((b, i) => { b.style.transitionDelay = i * 40 + "ms"; b.style.transform = `scaleX(${b.dataset.s})`; });
        const [a, b] = $$("div", split); a.style.flex = female; b.style.flex = male;
        if (!reduce) ["#lnF", "#lnM"].forEach((id) => {
          const p = $(id, g), L = p.getTotalLength();
          p.animate([{ strokeDasharray: L, strokeDashoffset: L }, { strokeDasharray: L, strokeDashoffset: 0 }], { duration: 1200, easing: "ease-out" });
        });
      });
    };

    // Lightbox
    const box = $("#shotBox");
    $("#openShot").addEventListener("click", () => box.showModal());
    box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  })();

  /* ---------- Legal: attention lines ---------- */
  (() => {
    const A = "The Supplier shall indemnify the Buyer against all losses arising from defects".split(" ");
    const B = "The Vendor must compensate the Purchaser for any damages caused by faulty goods".split(" ");
    const att = { 0: [[0, .6], [4, .4]], 1: [[1, .95], [5, .2]], 2: [[2, .85]], 3: [[3, .95], [8, .3]], 4: [[4, .6], [0, .3]], 5: [[5, .95], [1, .2]],
      6: [[6, .5], [3, .3]], 7: [[7, .9]], 8: [[8, .95], [3, .25]], 9: [[9, .8], [10, .5]], 10: [[10, .6], [9, .3]], 11: [[11, .8], [12, .7]] };
    const ca = $("#clauseA"), cb = $("#clauseB"), lines = $("#attnLines");
    A.forEach((w, i) => { const s = document.createElement("span"); s.textContent = w; s.tabIndex = 0; s.dataset.i = i; ca.appendChild(s); });
    B.forEach((w) => { const s = document.createElement("span"); s.textContent = w; cb.appendChild(s); });
    const as = $$("span", ca), bs = $$("span", cb);
    let cur = 3;
    const show = (i) => {
      cur = i;
      as.forEach((s) => s.classList.toggle("on", +s.dataset.i === i));
      bs.forEach((s) => { s.style.background = ""; s.style.color = ""; s.style.borderColor = ""; });
      const lr = lines.getBoundingClientRect(), ar = as[i].getBoundingClientRect();
      const x1 = ar.left + ar.width / 2 - lr.left, y1 = ar.bottom - lr.top;
      lines.innerHTML = "";
      (att[i] || []).forEach(([j, w]) => {
        const br = bs[j].getBoundingClientRect(), x2 = br.left + br.width / 2 - lr.left, y2 = br.top - lr.top;
        bs[j].style.background = `rgba(194,54,107,${w * .9})`; bs[j].style.borderColor = C.berry;
        if (w > .45) bs[j].style.color = "#fff";
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`);
        p.setAttribute("stroke-width", 1 + w * 4); p.setAttribute("opacity", .35 + w * .6);
        lines.appendChild(p);
        if (!reduce) { const L = p.getTotalLength(); p.animate([{ strokeDasharray: L, strokeDashoffset: L }, { strokeDasharray: L, strokeDashoffset: 0 }], { duration: 350, easing: "ease-out" }); }
      });
    };
    ca.addEventListener("pointerover", (e) => e.target.dataset.i && show(+e.target.dataset.i));
    ca.addEventListener("focusin", (e) => e.target.dataset.i && show(+e.target.dataset.i));
    ca.addEventListener("click", (e) => e.target.dataset.i && show(+e.target.dataset.i));
    addEventListener("resize", () => !$("#panel-legal").hidden && show(cur));
    let done = false;
    panelInit.legal = () => {
      requestAnimationFrame(() => show(cur));
      if (done) return; done = true;
      requestAnimationFrame(() => ($("#accRing").style.strokeDashoffset = 314.16 * (1 - .9825)));
      const t0 = performance.now(), dur = reduce ? 1 : 1600;
      const run = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); $("#accNum").textContent = (98.25 * e).toFixed(2) + "%"; if (k < 1) requestAnimationFrame(run); };
      requestAnimationFrame(run);
    };
  })();

  /* ---------- Facial affect: plane + drawn face ---------- */
  (() => {
    const svg = $("#vaPlane"), dot = $("#vaDot"), NS = "http://www.w3.org/2000/svg";
    const emos = [["Happy", .8, .45], ["Excited", .55, .8], ["Surprised", .08, .9], ["Afraid", -.42, .78], ["Angry", -.75, .52], ["Disgusted", -.82, .12],
      ["Sad", -.75, -.45], ["Bored", -.35, -.8], ["Calm", .35, -.8], ["Relaxed", .78, -.42], ["Neutral", 0, 0]];
    const labels = emos.map(([n, v, a]) => {
      const t = document.createElementNS(NS, "text");
      t.setAttribute("x", 150 + v * 116); t.setAttribute("y", 150 - a * 116 + 4); t.setAttribute("class", "va-emo-pt"); t.textContent = n;
      $("#vaEmos").appendChild(t); return t;
    });
    let v = .46, a = .42;
    const render = () => {
      dot.setAttribute("cx", 150 + v * 130); dot.setAttribute("cy", 150 - a * 130);
      let best = 0, bd = 1e9;
      emos.forEach(([, ev, ea], i) => { const d = (ev - v) ** 2 + (ea - a) ** 2; if (d < bd) { bd = d; best = i; } });
      labels.forEach((l, i) => l.classList.toggle("on", i === best));
      $("#vaEmo").textContent = emos[best][0];
      $("#vaVo").value = v.toFixed(2); $("#vaAo").value = a.toFixed(2);
      // the face
      const y0 = 136 - v * 4, curve = 136 + v * 30, open = Math.max(0, a - .2) * 22;
      $("#mouth").setAttribute("d", `M64 ${y0} Q100 ${curve} 136 ${y0}` + (open > 1 ? ` Q100 ${curve + open} 64 ${y0}` : ""));
      const ry = Math.max(2.5, 9 + a * 5);
      $("#eyeL").setAttribute("ry", ry); $("#eyeR").setAttribute("ry", ry);
      const by = 66 - a * 8, inner = (a > 0 ? 1 : -1) * Math.max(0, -v) * 12;
      $("#browL").setAttribute("d", `M56 ${by} L84 ${by + inner}`);
      $("#browR").setAttribute("d", `M116 ${by + inner} L144 ${by}`);
    };
    const clamp = () => { const m = Math.hypot(v, a); if (m > 1) { v /= m; a /= m; } };
    const from = (e) => {
      const r = svg.getBoundingClientRect();
      v = ((e.clientX - r.left) / r.width * 328 - 164) / 130;
      a = -((e.clientY - r.top) / r.height * 332 - 166) / 130;
      clamp(); render();
    };
    svg.addEventListener("pointermove", from); svg.addEventListener("pointerdown", from);
    svg.addEventListener("keydown", (e) => {
      const d = .08, k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[e.key];
      if (k) { e.preventDefault(); v += k[0]; a += k[1]; clamp(); render(); }
    });
    render();
  })();

  /* ---------- Data warehouse: packets + clickable nodes ---------- */
  (() => {
    const g = $("#dwPackets"), NS = "http://www.w3.org/2000/svg";
    const mk = (d) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); return p; };
    const main = mk("M130 130 L456 130"), disk = mk("M130 225 C170 225 180 190 230 190 L285 160");
    const ml = main.getTotalLength(), dl = disk.getTotalLength();
    const packets = Array.from({ length: 7 }, (_, i) => {
      const c = document.createElementNS(NS, "circle"); c.setAttribute("r", 5.5); c.setAttribute("stroke", C.ink); c.setAttribute("stroke-width", 1.5); g.appendChild(c);
      const isDisk = i >= 5; return { el: c, p: isDisk ? disk : main, len: isDisk ? dl : ml, t: isDisk ? (i - 5) / 2 : i / 5, sp: isDisk ? .004 : .0032, isDisk };
    });
    const tick = () => {
      if (!$("#panel-dw").hidden) packets.forEach((k) => {
        if (!reduce) k.t = (k.t + k.sp) % 1;
        const pt = k.p.getPointAtLength(k.t * k.len);
        k.el.setAttribute("cx", pt.x); k.el.setAttribute("cy", pt.y);
        k.el.setAttribute("fill", k.isDisk ? C.yellow : pt.x > 300 ? "#3aa58f" : C.berry);
        k.el.setAttribute("opacity", (k.isDisk && k.t > .9) || (!k.isDisk && pt.x > 205 && pt.x < 368) ? 0 : 1);
      });
      requestAnimationFrame(tick);
    };
    tick();
    const nodes = $$(".dw-node"), info = $("#dwInfo");
    const pick = (n) => { nodes.forEach((x) => x.classList.toggle("sel", x === n)); info.textContent = n.dataset.info; info.animate?.([{ opacity: .3 }, { opacity: 1 }], { duration: 250 }); };
    nodes.forEach((n) => {
      n.addEventListener("click", () => pick(n));
      n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(n); } });
    });
    pick($(".dw-node.hot"));
  })();

  /* =====================================================
     Teaching clothesline: drag to scroll, cards swing
     ===================================================== */
  (() => {
    const sc = $(".line-scroll");
    let down = false, sx = 0, sl = 0, moved = 0;
    sc.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = 0; sx = e.clientX; sl = sc.scrollLeft; });
    addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); if (moved > 4) sc.classList.add("dragging"); sc.scrollLeft = sl - dx; });
    addEventListener("pointerup", () => { down = false; sc.classList.remove("dragging"); });
    $$(".cards li").forEach((li) => li.addEventListener("click", () => {
      if (moved > 4) return;
      li.classList.remove("swing"); void li.offsetWidth; li.classList.add("swing");
    }));
    sc.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 290, ArrowLeft: -290 }[e.key];
      if (d) { e.preventDefault(); sc.scrollBy({ left: d, behavior: reduce ? "auto" : "smooth" }); }
    });
  })();

  /* =====================================================
     Toolkit keyboard
     ===================================================== */
  (() => {
    const keys = $$(".key"), tags = $$(".used span[data-k]"), label = $("#usedLabel");
    keys.forEach((k) => k.addEventListener("click", () => {
      const was = k.classList.contains("down");
      keys.forEach((x) => { x.classList.remove("down"); x.setAttribute("aria-pressed", "false"); });
      if (was) { tags.forEach((t) => t.classList.remove("on")); label.textContent = "Used in:"; return; }
      k.classList.add("down"); k.setAttribute("aria-pressed", "true");
      const ps = (k.dataset.p || "").split(" ").filter(Boolean);
      tags.forEach((t) => t.classList.toggle("on", ps.includes(t.dataset.k)));
      label.textContent = k.dataset.note ? k.dataset.note : ps.length ? `${k.textContent} was used in:` : `${k.textContent}: used in coursework`;
    }));
    keys.forEach((k) => k.setAttribute("aria-pressed", "false"));
  })();

  /* =====================================================
     Contact
     ===================================================== */
  const emailBtn = $("#copyEmail"), state = $("#copyState");
  emailBtn.addEventListener("click", async () => {
    const email = emailBtn.dataset.email;
    try { await navigator.clipboard.writeText(email); }
    catch { const t = document.createElement("textarea"); t.value = email; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
    state.textContent = "Copied!";
    setTimeout(() => (state.textContent = "Click to copy"), 2000);
  });
  $("#yr").textContent = new Date().getFullYear();

  /* =====================================================
     Quick navigation (press /)
     ===================================================== */
  const pal = $("#palette"), input = $("#palInput"), list = $("#palList");
  const goTab = (id) => () => { $("#work").scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); selectTab(document.getElementById("tab-" + id)); };
  const go = (id) => () => document.getElementById(id).scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  const open = (u) => () => window.open(u, "_blank", "noopener");
  const items = [
    ["About me", "Section", go("about")],
    ["Qanoon AI law chatbot", "Project", goTab("law")],
    ["AI recruitment system (FYP)", "Project", goTab("fyp")],
    ["HR dashboard (Tableau)", "Project", goTab("hr")],
    ["Legal clause similarity", "Project", goTab("legal")],
    ["Facial affect recognition", "Project", goTab("face")],
    ["Real-time data warehouse", "Project", goTab("dw")],
    ["Teaching timeline", "Section", go("teaching")],
    ["Toolkit", "Section", go("toolkit")],
    ["Education & honours", "Section", go("background")],
    ["Contact", "Section", go("contact")],
    ["GitHub profile", "Link", open("https://github.com/Shahid-Khan2019")],
    ["LinkedIn profile", "Link", open("https://www.linkedin.com/in/shahid-ullah-b263b42b1/")],
    ["Certificates", "Link", open("https://shahid-khan2019.github.io/certificates/")],
    ["Download CV", "File", () => { const a = document.createElement("a"); a.href = "Shahid_Ullah_CV.pdf"; a.download = ""; a.click(); }],
    ["Copy email address", "Action", () => emailBtn.click()],
    ["Run k-means on my name", "Action", () => { scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); if (!clustered) clusterBtn.click(); }],
  ];
  let filtered = items, sel = 0, lastFocus = null;
  function renderList() {
    const q = input.value.trim().toLowerCase();
    filtered = items.filter(([n, k]) => (n + " " + k).toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(0, filtered.length - 1));
    list.innerHTML = "";
    if (!filtered.length) { list.innerHTML = '<li aria-disabled="true">Nothing matches. Try “project” or “GitHub”.</li>'; return; }
    filtered.forEach(([n, k], i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option"); li.id = "pal-" + i; li.setAttribute("aria-selected", i === sel);
      li.innerHTML = `<span></span><small>${k}</small>`; li.firstChild.textContent = n;
      li.addEventListener("click", () => run(i));
      li.addEventListener("pointermove", () => { if (sel !== i) { sel = i; renderList(); } });
      list.appendChild(li);
    });
    input.setAttribute("aria-activedescendant", "pal-" + sel);
    list.children[sel]?.scrollIntoView({ block: "nearest" });
  }
  const openPal = () => { lastFocus = document.activeElement; pal.hidden = false; input.value = ""; sel = 0; renderList(); input.focus(); };
  const closePal = () => { pal.hidden = true; lastFocus?.focus?.(); };
  const run = (i) => { const it = filtered[i]; if (!it) return; closePal(); it[2](); };
  $("#openPalette").addEventListener("click", openPal);
  pal.addEventListener("click", (e) => { if (e.target === pal) closePal(); });
  input.addEventListener("input", () => { sel = 0; renderList(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % filtered.length; renderList(); }
    if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + filtered.length) % filtered.length; renderList(); }
    if (e.key === "Enter") { e.preventDefault(); run(sel); }
    if (e.key === "Escape") closePal();
    if (e.key === "Tab") e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); pal.hidden ? openPal() : closePal(); }
  });
})();
