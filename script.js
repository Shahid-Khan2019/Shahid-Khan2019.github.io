/* Shahid Ullah portfolio: interactions */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  /* ---------- HERO: name as a data-point cloud ---------- */
  const canvas = $("#field");
  const ctx = canvas.getContext("2d");
  const COLORS = [css("--c1"), css("--c2"), css("--c3")];
  const LABELS = ["Machine learning", "NLP", "Data & analytics"];
  let W = 0, H = 0, DPR = 1, pts = [], centers = [];
  let clustered = false, running = true, inView = true;
  const mouse = { x: -9999, y: -9999, active: false };

  function gauss() { // Box-Muller
    let u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function build() {
    const rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    // area available for the name: below nav, above hero copy
    const copy = $(".hero-copy").getBoundingClientRect();
    const heroTop = $(".hero").getBoundingClientRect().top;
    const top = 110, bottom = Math.max(top + 120, copy.top - heroTop - 30);
    const areaH = bottom - top;
    const twoLines = W < 760;
    const lines = twoLines ? ["Shahid", "Ullah"] : ["Shahid Ullah"];

    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d");
    let size = twoLines ? W * 0.27 : W * 0.15;
    o.font = `800 ${size}px Syne, sans-serif`;
    const widest = Math.max(...lines.map((l) => o.measureText(l).width));
    size *= Math.min((W * 0.9) / widest, areaH / (lines.length * 0.95) / size, 1.6);
    size = Math.max(size, 40);
    o.font = `800 ${size}px Syne, sans-serif`;
    o.textAlign = "center"; o.textBaseline = "middle"; o.fillStyle = "#fff";
    const lh = size * 0.95, blockH = lh * lines.length;
    const startY = top + (areaH - blockH) / 2 + lh / 2;
    lines.forEach((l, i) => o.fillText(l, W / 2, startY + i * lh));

    const data = o.getImageData(0, 0, W, H).data;
    const gap = Math.max(4, Math.round(size / 26));
    const homes = [];
    for (let y = 0; y < H; y += gap)
      for (let x = 0; x < W; x += gap)
        if (data[(y * W + x) * 4 + 3] > 128) homes.push([x, y]);

    // cluster centres for "cluster" mode
    const cy = top + areaH * 0.5;
    const spread = Math.min(W, 1100);
    centers = twoLines
      ? [[W * 0.3, cy - areaH * 0.22], [W * 0.7, cy - areaH * 0.05], [W * 0.4, cy + areaH * 0.25]]
      : [[W / 2 - spread * 0.32, cy + 10], [W / 2, cy - areaH * 0.12], [W / 2 + spread * 0.32, cy + 20]];
    const sigma = Math.min(areaH * 0.16, spread * 0.07);

    const old = pts;
    pts = homes.map(([hx, hy], i) => {
      const c = Math.floor(Math.random() * 3);
      const prev = old[i];
      return {
        x: prev ? prev.x : Math.random() * W,
        y: prev ? prev.y : (Math.random() < 0.5 ? -20 : H + 20) + gauss() * 40,
        vx: 0, vy: 0, hx, hy, c,
        cx: centers[c][0] + gauss() * sigma,
        cy: centers[c][1] + gauss() * sigma * 0.8,
        r: Math.random() < 0.1 ? 2.4 : 1.6,
      };
    });
    if (reduce) pts.forEach((p) => { p.x = p.hx; p.y = p.hy; });
  }

  function step() {
    const R = Math.max(70, W * 0.07), R2 = R * R;
    for (const p of pts) {
      const tx = clustered ? p.cx : p.hx, ty = clustered ? p.cy : p.hy;
      p.vx += (tx - p.x) * 0.045;
      p.vy += (ty - p.y) * 0.045;
      if (mouse.active) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          const f = (1 - d2 / R2) * 6 / Math.sqrt(d2);
          p.vx += dx * f; p.vy += dy * f;
        }
      }
      p.vx *= 0.82; p.vy *= 0.82;
      p.x += p.vx; p.y += p.vy;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (clustered) {
      ctx.lineWidth = 1;
      centers.forEach(([x, y], i) => {
        ctx.strokeStyle = COLORS[i] + "55";
        ctx.beginPath(); ctx.arc(x, y, Math.min(H, W) * 0.13, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8);
        ctx.strokeStyle = COLORS[i]; ctx.stroke();
        ctx.fillStyle = COLORS[i];
        ctx.font = "600 14px Figtree, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(LABELS[i], x, y - Math.min(H, W) * 0.13 - 10);
      });
    }
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = COLORS[c];
      ctx.beginPath();
      for (const p of pts) if (p.c === c) { ctx.moveTo(p.x + p.r, p.y); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); }
      ctx.fill();
    }
  }

  function loop() {
    if (running && inView) { if (!reduce) step(); draw(); }
    requestAnimationFrame(loop);
  }

  function setMouse(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = !reduce;
    $(".hero-hint").classList.add("gone");
  }
  if (matchMedia("(pointer: coarse)").matches) $(".hero-hint").textContent = "Drag your finger through my name";
  canvas.addEventListener("pointermove", setMouse);
  canvas.addEventListener("pointerdown", setMouse);
  canvas.addEventListener("pointerleave", () => (mouse.active = false));
  canvas.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") mouse.active = false; });

  const clusterBtn = $("#clusterBtn");
  clusterBtn.addEventListener("click", () => {
    clustered = !clustered;
    clusterBtn.setAttribute("aria-pressed", clustered);
    clusterBtn.textContent = clustered ? "Spell my name again" : "Cluster the points";
    $("#legend").classList.toggle("show", clustered);
    if (reduce) pts.forEach((p) => { p.x = clustered ? p.cx : p.hx; p.y = clustered ? p.cy : p.hy; });
  });

  new IntersectionObserver(([e]) => (inView = e.isIntersecting)).observe($(".hero"));
  document.addEventListener("visibilitychange", () => (running = !document.hidden));
  let rt;
  let lastW = innerWidth;
  addEventListener("resize", () => {
    if (Math.abs(innerWidth - lastW) < 2) return; // ignore mobile URL-bar height changes
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(build, 180);
  });
  const fontReady = document.fonts ? document.fonts.load("800 100px Syne").catch(() => {}) : Promise.resolve();
  Promise.race([fontReady, new Promise((r) => setTimeout(r, 1500))]).then(() => { build(); loop(); });

  /* ---------- NAV: solid bar, progress, active section ---------- */
  const nav = $(".nav"), bar = $(".progress span");
  const onScroll = () => {
    nav.classList.toggle("solid", scrollY > 40);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const links = $$(".nav nav a");
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["work", "teaching", "skills", "background", "contact"].forEach((id) => sectionObs.observe(document.getElementById(id)));

  /* ---------- PROJECT TABS ---------- */
  const tabs = $$('[role="tab"]');
  const panelInit = {};
  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      const p = document.getElementById(t.getAttribute("aria-controls"));
      p.hidden = !on;
      p.classList.toggle("show", on);
    });
    if (focus) tab.focus();
    const list = tab.parentElement;
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tab.offsetLeft - 16, behavior: reduce ? "auto" : "smooth" });
    const key = tab.id.replace("tab-", "");
    panelInit[key] && panelInit[key]();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t));
    t.addEventListener("keydown", (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (e.key in keys) { e.preventDefault(); selectTab(tabs[(i + keys[e.key] + tabs.length) % tabs.length], true); }
      if (e.key === "Home") { e.preventDefault(); selectTab(tabs[0], true); }
      if (e.key === "End") { e.preventDefault(); selectTab(tabs[tabs.length - 1], true); }
    });
  });

  $("#panel-fyp").classList.add("show");

  // FYP: walk the pipeline steps
  const flowItems = $$("#fypFlow li");
  let flowI = 0;
  if (!reduce) setInterval(() => {
    if ($("#panel-fyp").hidden) return;
    flowItems.forEach((li, i) => li.classList.toggle("lit", i === flowI));
    flowI = (flowI + 1) % flowItems.length;
  }, 1300);
  else flowItems.forEach((li) => li.classList.add("lit"));

  const sliders = $$(".interview input");
  const updateScore = () => {
    let s = 0;
    sliders.forEach((r) => { r.nextElementSibling.value = r.value; s += r.value * r.dataset.w; });
    $("#ivScore").textContent = Math.round(s);
  };
  sliders.forEach((r) => r.addEventListener("input", updateScore)); updateScore();

  // DW: packets flowing through the Mesh Join
  (() => {
    const svg = $(".dw-viz"), g = $("#dwPackets"), NS = "http://www.w3.org/2000/svg";
    const mk = (d) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); return p; };
    const main = mk("M130 130 L460 130"), disk = mk("M130 225 C170 225 180 190 230 190 L285 160");
    const mainL = main.getTotalLength(), diskL = disk.getTotalLength();
    const packets = [];
    for (let i = 0; i < 7; i++) {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", 5); g.appendChild(c);
      packets.push({ el: c, path: i < 5 ? main : disk, len: i < 5 ? mainL : diskL, t: i / (i < 5 ? 5 : 2), speed: i < 5 ? 0.0032 : 0.004, disk: i >= 5 });
    }
    function tick() {
      if (!$("#panel-dw").hidden) {
        packets.forEach((p) => {
          if (!reduce) p.t = (p.t + p.speed) % 1;
          const pt = p.path.getPointAtLength(p.t * p.len);
          p.el.setAttribute("cx", pt.x); p.el.setAttribute("cy", pt.y);
          const joined = !p.disk && pt.x > 300;
          p.el.setAttribute("fill", p.disk ? css("--c3") : joined ? css("--c2") : css("--c1"));
          p.el.setAttribute("opacity", p.disk && p.t > 0.92 ? 0 : 1);
        });
      }
      requestAnimationFrame(tick);
    }
    tick();
  })();

  // Legal: attention illustration
  (() => {
    const A = "The Supplier shall indemnify the Buyer against all losses arising from defects".split(" ");
    const B = "The Vendor must compensate the Purchaser for any damages caused by faulty goods".split(" ");
    // A index -> list of [B index, weight]
    const att = {
      0: [[0, .6], [4, .4]], 1: [[1, .95], [5, .2]], 2: [[2, .85]], 3: [[3, .95], [8, .3]],
      4: [[4, .6], [0, .3]], 5: [[5, .95], [1, .2]], 6: [[6, .5], [3, .3]], 7: [[7, .9]],
      8: [[8, .95], [3, .25]], 9: [[9, .8], [10, .5]], 10: [[10, .6], [9, .3]], 11: [[11, .8], [12, .7]],
    };
    const ca = $("#clauseA"), cb = $("#clauseB");
    A.forEach((w, i) => {
      const s = document.createElement("span");
      s.textContent = w; s.tabIndex = 0; s.dataset.i = i;
      ca.appendChild(s);
    });
    B.forEach((w) => { const s = document.createElement("span"); s.textContent = w; cb.appendChild(s); });
    const bSpans = $$("span", cb), aSpans = $$("span", ca);
    const show = (i) => {
      aSpans.forEach((s) => s.classList.toggle("on", +s.dataset.i === i));
      bSpans.forEach((s) => { s.style.background = ""; s.style.color = ""; });
      (att[i] || []).forEach(([j, w]) => {
        bSpans[j].style.background = `rgba(66,226,192,${w})`;
        if (w > 0.5) bSpans[j].style.color = "#15112b";
      });
    };
    ca.addEventListener("pointerover", (e) => e.target.dataset.i && show(+e.target.dataset.i));
    ca.addEventListener("focusin", (e) => e.target.dataset.i && show(+e.target.dataset.i));
    show(3);

    let done = false;
    panelInit.legal = () => {
      if (done) return; done = true;
      const target = 98.25;
      requestAnimationFrame(() => ($("#accRing").style.strokeDashoffset = 314.16 * (1 - target / 100)));
      const t0 = performance.now(), dur = reduce ? 1 : 1400;
      const run = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        $("#accNum").textContent = (target * e).toFixed(2) + "%";
        if (k < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    };
  })();

  // Facial affect: valence/arousal plane
  (() => {
    const svg = $("#vaPlane"), dot = $("#vaDot"), NS = "http://www.w3.org/2000/svg";
    const emos = [
      ["Happy", .8, .45], ["Excited", .55, .8], ["Surprised", .1, .92], ["Afraid", -.4, .8],
      ["Angry", -.75, .55], ["Disgusted", -.8, .15], ["Sad", -.75, -.45], ["Bored", -.35, -.8],
      ["Calm", .35, -.8], ["Relaxed", .78, -.45], ["Neutral", 0, 0],
    ];
    const g = $("#vaEmos");
    const labels = emos.map(([n, v, a]) => {
      const t = document.createElementNS(NS, "text");
      t.setAttribute("x", 150 + v * 118); t.setAttribute("y", 150 - a * 118 + 4);
      t.setAttribute("class", "va-emo-pt"); t.textContent = n; g.appendChild(t);
      return t;
    });
    let v = 0.46, a = 0.42;
    const render = () => {
      dot.setAttribute("cx", 150 + v * 130); dot.setAttribute("cy", 150 - a * 130);
      let best = 0, bd = 1e9;
      emos.forEach(([, ev, ea], i) => { const d = (ev - v) ** 2 + (ea - a) ** 2; if (d < bd) { bd = d; best = i; } });
      labels.forEach((l, i) => l.classList.toggle("on", i === best));
      $("#vaEmo").textContent = emos[best][0];
      const setBar = (el, val) => {
        el.style.left = val >= 0 ? "50%" : `${50 + val * 50}%`;
        el.style.width = `${Math.abs(val) * 50}%`;
      };
      setBar($("#vaV"), v); setBar($("#vaA"), a);
      $("#vaVo").value = v.toFixed(2); $("#vaAo").value = a.toFixed(2);
    };
    const clamp = () => { const m = Math.hypot(v, a); if (m > 1) { v /= m; a /= m; } };
    const fromEvent = (e) => {
      const r = svg.getBoundingClientRect();
      v = ((e.clientX - r.left) / r.width * 320 - 160) / 130;
      a = -((e.clientY - r.top) / r.height * 328 - 164) / 130;
      clamp(); render();
    };
    svg.addEventListener("pointermove", fromEvent);
    svg.addEventListener("pointerdown", fromEvent);
    svg.tabIndex = 0;
    svg.addEventListener("keydown", (e) => {
      const d = 0.08, k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[e.key];
      if (k) { e.preventDefault(); v += k[0]; a += k[1]; clamp(); render(); }
    });
    render();
  })();

  /* ---------- TIMELINE: keyboard + wheel-friendly ---------- */
  const tl = $(".timeline");
  tl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); tl.scrollBy({ left: 300, behavior: reduce ? "auto" : "smooth" }); }
    if (e.key === "ArrowLeft") { e.preventDefault(); tl.scrollBy({ left: -300, behavior: reduce ? "auto" : "smooth" }); }
  });

  /* ---------- SKILLS: link tools to projects ---------- */
  const board = $(".skill-board"), projTags = $$(".skill-projects span");
  $$(".skill-group li").forEach((li) => {
    li.tabIndex = 0;
    const on = () => {
      const ps = (li.dataset.p || "").split(" ").filter(Boolean);
      board.classList.add("dim");
      projTags.forEach((s) => s.classList.toggle("on", ps.includes(s.dataset.k)));
    };
    const off = () => { board.classList.remove("dim"); projTags.forEach((s) => s.classList.remove("on")); };
    li.addEventListener("pointerenter", on); li.addEventListener("focus", on);
    li.addEventListener("pointerleave", off); li.addEventListener("blur", off);
  });

  /* ---------- CONTACT: copy email ---------- */
  const emailBtn = $("#copyEmail"), state = $("#copyState");
  emailBtn.addEventListener("click", async () => {
    const email = emailBtn.dataset.email;
    try { await navigator.clipboard.writeText(email); }
    catch {
      const t = document.createElement("textarea"); t.value = email; document.body.appendChild(t);
      t.select(); document.execCommand("copy"); t.remove();
    }
    emailBtn.classList.add("ok"); state.textContent = "Copied to clipboard";
    setTimeout(() => { emailBtn.classList.remove("ok"); state.textContent = "Click to copy"; }, 2200);
  });

  $("#yr").textContent = new Date().getFullYear();

  /* ---------- COMMAND PALETTE ---------- */
  const pal = $("#palette"), input = $("#palInput"), list = $("#palList");
  const goTab = (id) => () => { location.hash = "#work"; selectTab(document.getElementById("tab-" + id)); };
  const go = (id) => () => document.getElementById(id).scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  const open = (u) => () => window.open(u, "_blank", "noopener");
  const items = [
    ["About me", "Section", go("about")],
    ["Selected work", "Section", go("work")],
    ["AI-powered TA & LD recruitment (FYP)", "Project", goTab("fyp")],
    ["Near real-time data warehouse", "Project", goTab("dw")],
    ["Legal clause similarity", "Project", goTab("legal")],
    ["Facial affect recognition", "Project", goTab("face")],
    ["HR analytics dashboard", "Project", goTab("hr")],
    ["Teaching timeline", "Section", go("teaching")],
    ["Toolkit", "Section", go("skills")],
    ["Education & honours", "Section", go("background")],
    ["Contact", "Section", go("contact")],
    ["GitHub profile", "Link", open("https://github.com/Shahid-Khan2019")],
    ["LinkedIn profile", "Link", open("https://www.linkedin.com/in/shahid-ullah-b263b42b1/")],
    ["Certificates", "Link", open("https://shahid-khan2019.github.io/certificates/")],
    ["Download CV", "File", () => { const a = document.createElement("a"); a.href = "Shahid_Ullah_CV.pdf"; a.download = ""; a.click(); }],
    ["Copy email address", "Action", () => emailBtn.click()],
    ["Cluster the hero points", "Action", () => { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); if (!clustered) clusterBtn.click(); }],
  ];
  let filtered = items, sel = 0, lastFocus = null;
  function renderList() {
    const q = input.value.trim().toLowerCase();
    filtered = items.filter(([n, k]) => (n + " " + k).toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(0, filtered.length - 1));
    list.innerHTML = "";
    if (!filtered.length) { list.innerHTML = '<li aria-disabled="true"><span>No matches. Try “project” or “GitHub”.</span></li>'; return; }
    filtered.forEach(([n, k], i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option"); li.id = "pal-" + i;
      li.setAttribute("aria-selected", i === sel);
      li.innerHTML = `<span></span><small>${k}</small>`; li.firstChild.textContent = n;
      li.addEventListener("click", () => run(i));
      li.addEventListener("pointermove", () => { if (sel !== i) { sel = i; renderList(); } });
      list.appendChild(li);
    });
    input.setAttribute("aria-activedescendant", "pal-" + sel);
    const cur = list.children[sel]; cur && cur.scrollIntoView({ block: "nearest" });
  }
  function openPal() { lastFocus = document.activeElement; pal.hidden = false; input.value = ""; sel = 0; renderList(); input.focus(); }
  function closePal() { pal.hidden = true; lastFocus && lastFocus.focus && lastFocus.focus(); }
  function run(i) { const it = filtered[i]; if (!it) return; closePal(); it[2](); }
  $("#openPalette").addEventListener("click", openPal);
  pal.addEventListener("click", (e) => { if (e.target === pal) closePal(); });
  input.addEventListener("input", () => { sel = 0; renderList(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % filtered.length; renderList(); }
    if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + filtered.length) % filtered.length; renderList(); }
    if (e.key === "Enter") { e.preventDefault(); run(sel); }
    if (e.key === "Escape") closePal();
    if (e.key === "Tab") e.preventDefault(); // keep focus in the dialog
  });
  document.addEventListener("keydown", (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === "/" && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault(); pal.hidden ? openPal() : closePal();
    }
  });
})();
