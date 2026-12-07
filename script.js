const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// Year
document.getElementById("year").textContent = new Date().getFullYear();

// ===== Nav: scrolled state + mobile menu =====
const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav__toggle");
const links = document.getElementById("nav-links");
const setMenu = (open) => {
  links.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};
toggle.addEventListener("click", () => setMenu(!links.classList.contains("is-open")));
links.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

// ===== Scroll: progress bar, nav, timeline fill =====
const progress = document.querySelector(".progress");
const timeline = document.querySelector(".timeline");
const fill = document.querySelector(".timeline__fill");
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  nav.classList.toggle("is-scrolled", scrollY > 8);
  if (timeline) {
    const r = timeline.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
    fill.style.setProperty("--p", p);
  }
};
onScroll();
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);

// ===== Ticker: clone tracks so the marquee loops without gaps =====
document.querySelectorAll(".ticker__view").forEach((r) => {
  const t = r.querySelector(".track");
  for (let i = 0; i < 2; i++) r.appendChild(t.cloneNode(true));
});

// ===== Reveal on scroll =====
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("is-visible"));
}

// ===== Count-up numbers =====
document.querySelectorAll("[data-count]").forEach((el) => {
  const end = +el.dataset.count;
  if (reduceMotion) { el.textContent = end; return; }
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).observe(el);
});

// ===== Click sparks =====
if (finePointer && !reduceMotion) {
  const glyphs = ["✦", "✿", "♡", "✧"];
  addEventListener("pointerdown", (e) => {
    if (e.target.closest(".sticker")) return;
    for (let i = 0; i < 7; i++) {
      const s = document.createElement("span");
      s.className = "spark";
      s.textContent = glyphs[i % glyphs.length];
      const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.5;
      const d = 30 + Math.random() * 30;
      s.style.left = e.clientX - 6 + "px";
      s.style.top = e.clientY - 10 + "px";
      s.style.setProperty("--x", Math.cos(a) * d + "px");
      s.style.setProperty("--y", Math.sin(a) * d + "px");
      document.body.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }
  });
}

// ===== Draggable chips: glowing wire to the device, sparkle trail, swing, ripple + message on drop =====
const stage = document.querySelector(".stage");
const device = document.querySelector(".device");
const wires = document.querySelector(".wires");
const NS = "http://www.w3.org/2000/svg";
const trailGlyphs = ["✦", "♡", "✧", "·"];

const center = (el) => {
  const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  return { x: r.left + r.width / 2 - sr.left, y: r.top + r.height / 2 - sr.top };
};
const spawn = (cls, x, y, text) => {
  const n = document.createElement("span");
  n.className = cls;
  if (text) n.textContent = text;
  n.style.left = x + "px";
  n.style.top = y + "px";
  stage.appendChild(n);
  n.addEventListener("animationend", () => n.remove());
  return n;
};

document.querySelectorAll(".sticker").forEach((s) => {
  let sx, sy, ox = 0, oy = 0, lastX = 0, lastT = 0, lastTrail = 0, path, dot;

  const drawWire = () => {
    const a = center(s), b = center(device);
    const mx = (a.x + b.x) / 2;
    path.setAttribute("d", `M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`);
    dot.setAttribute("cx", a.x);
    dot.setAttribute("cy", a.y);
  };

  s.addEventListener("pointerdown", (e) => {
    try { s.setPointerCapture(e.pointerId); } catch {}
    s.classList.remove("dropped");
    s.classList.add("dragging");
    sx = e.clientX - ox; sy = e.clientY - oy;
    lastX = e.clientX; lastT = performance.now();
    if (!reduceMotion) {
      path = document.createElementNS(NS, "path");
      dot = document.createElementNS(NS, "circle");
      dot.setAttribute("r", 5);
      wires.append(path, dot);
      drawWire();
    }
  });

  s.addEventListener("pointermove", (e) => {
    if (!s.classList.contains("dragging")) return;
    ox = e.clientX - sx; oy = e.clientY - sy;
    s.style.setProperty("--tx", ox + "px");
    s.style.setProperty("--ty", oy + "px");
    if (reduceMotion) return;
    const now = performance.now();
    const vx = (e.clientX - lastX) / Math.max(now - lastT, 1);
    s.style.setProperty("--sw", Math.max(-25, Math.min(25, vx * 18)) + "deg");
    lastX = e.clientX; lastT = now;
    drawWire();
    if (now - lastTrail > 45) {
      lastTrail = now;
      const c = center(s);
      const t = spawn("trail", c.x, c.y, trailGlyphs[Math.floor(Math.random() * trailGlyphs.length)]);
      t.style.setProperty("--x", (Math.random() - 0.5) * 50 + "px");
      t.style.setProperty("--y", 10 + Math.random() * 30 + "px");
    }
  });

  const end = () => {
    if (!s.classList.contains("dragging")) return;
    s.classList.remove("dragging");
    s.style.setProperty("--sw", "0deg");
    if (reduceMotion) return;
    path?.remove(); dot?.remove();
    const c = center(s);
    spawn("ripple", c.x, c.y);
    const r = s.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    spawn("bubble", c.x - 10, r.top - sr.top - 30, s.dataset.msg || "hi!");
    s.classList.add("dropped");
    device.classList.remove("is-hit");
    void device.offsetWidth;
    device.classList.add("is-hit");
  };
  s.addEventListener("pointerup", end);
  s.addEventListener("pointercancel", end);
});

// ===== Videos: play only while visible =====
document.querySelectorAll(".case video").forEach((v) => {
  if (reduceMotion) { v.controls = true; return; }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
  }, { threshold: 0.3 }).observe(v);
});

// ===== Lightbox =====
const box = document.getElementById("lightbox");
const boxImg = box.querySelector("img");
document.querySelectorAll("[data-zoom]").forEach((el) => {
  el.addEventListener("click", () => {
    boxImg.src = el.dataset.zoom;
    boxImg.alt = el.dataset.zoomAlt || "";
    box.showModal();
  });
});
box.querySelector(".lightbox__close").addEventListener("click", () => box.close());
box.addEventListener("click", (e) => { if (e.target === box) box.close(); });

// ===== Copy email =====
document.querySelectorAll("[data-copy]").forEach((b) => {
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = "Copied! ♡";
    } catch { b.textContent = "Press Ctrl+C"; }
    setTimeout(() => { b.textContent = "Copy email"; }, 1800);
  });
});

// ===== Hero background: PCB traces with travelling signals =====
const canvas = document.getElementById("mesh");
if (canvas && !reduceMotion) {
  const ctx = canvas.getContext("2d");
  const G = 26;
  let w, h, traces = [], pulses = [], running = false;
  const makeTrace = () => {
    let x = Math.floor(Math.random() * (w / G)) * G, y = Math.floor(Math.random() * (h / G)) * G;
    const pts = [[x, y]];
    let horiz = Math.random() < 0.5;
    for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) {
      const len = (2 + Math.floor(Math.random() * 5)) * G * (Math.random() < 0.5 ? -1 : 1);
      if (horiz) x = Math.max(0, Math.min(w, x + len)); else y = Math.max(0, Math.min(h, y + len));
      pts.push([x, y]);
      horiz = !horiz;
    }
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
    return { pts, total };
  };
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    traces = Array.from({ length: 16 }, makeTrace).filter((t) => t.total > 0);
  };
  const pointAt = (t, d) => {
    for (let i = 1; i < t.pts.length; i++) {
      const [ax, ay] = t.pts[i - 1], [bx, by] = t.pts[i];
      const seg = Math.abs(bx - ax) + Math.abs(by - ay);
      if (d <= seg) { const k = seg ? d / seg : 0; return [ax + (bx - ax) * k, ay + (by - ay) * k]; }
      d -= seg;
    }
    return t.pts[t.pts.length - 1];
  };
  resize();
  addEventListener("resize", resize);
  new IntersectionObserver(([e]) => {
    const was = running;
    running = e.isIntersecting;
    if (running && !was) draw();
  }).observe(canvas);

  function draw() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 2; ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(226, 51, 122, .22)";
    for (const t of traces) {
      ctx.beginPath();
      t.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      for (const [x, y] of [t.pts[0], t.pts[t.pts.length - 1]]) {
        ctx.fillStyle = "rgba(226, 51, 122, .35)";
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffe4ee";
        ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (Math.random() < 0.05 && pulses.length < 8) pulses.push({ t: traces[Math.floor(Math.random() * traces.length)], d: 0 });
    pulses = pulses.filter((p) => (p.d += 3) < p.t.total);
    for (const p of pulses) {
      const [x, y] = pointAt(p.t, p.d);
      ctx.fillStyle = "#ff5c9d";
      ctx.shadowColor = "#ff5c9d"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(draw);
  }
}
