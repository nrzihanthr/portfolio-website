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

// ===== Ribbons: clone tracks so the marquee loops without gaps =====
document.querySelectorAll(".ribbon").forEach((r) => {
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

// ===== Custom cursor =====
if (finePointer && !reduceMotion) {
  const cur = document.querySelector(".cursor");
  const label = cur.querySelector("span");
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
  addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; cur.classList.add("on"); });
  document.addEventListener("pointerleave", () => cur.classList.remove("on"));
  const loop = () => {
    cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
    cur.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(loop);
  };
  loop();
  document.querySelectorAll("[data-cursor]").forEach((el) => {
    el.addEventListener("pointerenter", () => { label.textContent = el.dataset.cursor; cur.classList.add("big"); });
    el.addEventListener("pointerleave", () => cur.classList.remove("big"));
  });

  // Sparkle burst on click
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

  // Magnetic buttons
  document.querySelectorAll(".magnetic").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; });
  });

  // 3D tilt + glare on project media
  document.querySelectorAll(".case__media").forEach((m) => {
    m.addEventListener("pointermove", (e) => {
      const r = m.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      m.style.setProperty("--ry", (px - 0.5) * 10 + "deg");
      m.style.setProperty("--rx", (0.5 - py) * 8 + "deg");
      m.style.setProperty("--gx", px * 100 + "%");
      m.style.setProperty("--gy", py * 100 + "%");
    });
    m.addEventListener("pointerleave", () => { m.style.setProperty("--rx", "0deg"); m.style.setProperty("--ry", "0deg"); });
  });
}

// ===== Draggable stickers =====
document.querySelectorAll(".sticker").forEach((s) => {
  let sx, sy, ox = 0, oy = 0;
  s.addEventListener("pointerdown", (e) => {
    s.setPointerCapture(e.pointerId);
    s.classList.add("dragging");
    sx = e.clientX - ox; sy = e.clientY - oy;
  });
  s.addEventListener("pointermove", (e) => {
    if (!s.classList.contains("dragging")) return;
    ox = e.clientX - sx; oy = e.clientY - sy;
    s.style.setProperty("--tx", ox + "px");
    s.style.setProperty("--ty", oy + "px");
  });
  const end = () => s.classList.remove("dragging");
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

// ===== Hero sensor mesh: drifting nodes, links and data packets =====
const canvas = document.getElementById("mesh");
if (canvas && !reduceMotion) {
  const ctx = canvas.getContext("2d");
  let w, h, nodes = [], packets = [], mouse = { x: -999, y: -999 }, running = true;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nodes = Array.from({ length: Math.round((w * h) / 9000) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: 1.5 + Math.random() * 2.5,
    }));
  };
  resize();
  addEventListener("resize", resize);
  canvas.parentElement.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
  running = false;
  new IntersectionObserver(([e]) => {
    const was = running;
    running = e.isIntersecting;
    if (running && !was) draw();
  }).observe(canvas);

  const LINK = 110;
  function draw() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) {
      const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
      if (d < 140) { n.vx += dx / d * 0.02; n.vy += dy / d * 0.02; }
      n.vx *= 0.99; n.vy *= 0.99;
      if (Math.hypot(n.vx, n.vy) < 0.15) { n.vx += (Math.random() - 0.5) * 0.1; n.vy += (Math.random() - 0.5) * 0.1; }
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) {
          ctx.strokeStyle = `rgba(226, 51, 122, ${0.35 * (1 - d / LINK)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (Math.random() < 0.0015 && packets.length < 14) packets.push({ a, b, t: 0 });
        }
      }
    }
    for (const n of nodes) {
      ctx.fillStyle = "rgba(226, 51, 122, .75)";
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
    }
    packets = packets.filter((p) => (p.t += 0.02) < 1);
    for (const p of packets) {
      const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
      ctx.fillStyle = "#ff5c9d";
      ctx.shadowColor = "#ff5c9d"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    requestAnimationFrame(draw);
  }
}
