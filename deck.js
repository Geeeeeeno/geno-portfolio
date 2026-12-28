/* バネの動き: 最初の画面の作品カードと、制作物カードの傾き（ルールは DESIGN.md） */
(() => {
  "use strict";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* 目標値へ向かうバネの集まり。動いているあいだだけ描画する */
  function springs(init, render, k = 240, c = 22) {
    const pos = { ...init }, vel = {}, to = { ...init };
    for (const n in init) vel[n] = 0;
    let raf = 0, last = 0;
    function frame(now) {
      let left = Math.min((now - last) / 1000, 0.05), busy = false;
      last = now;
      while (left > 0) {
        const dt = Math.min(left, 1 / 240);
        for (const n in pos) {
          vel[n] += (k * (to[n] - pos[n]) - c * vel[n]) * dt;
          pos[n] += vel[n] * dt;
        }
        left -= dt;
      }
      for (const n in pos) {
        if (Math.abs(vel[n]) > 0.02 || Math.abs(to[n] - pos[n]) > 0.002) busy = true;
        else { pos[n] = to[n]; vel[n] = 0; }
      }
      render(pos);
      raf = busy ? requestAnimationFrame(frame) : 0;
    }
    return {
      set(next, jump) {
        Object.assign(to, next);
        if (still || jump) { Object.assign(pos, next); for (const n in next) vel[n] = 0; render(pos); }
        else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      },
      push(v) { Object.assign(vel, v); },
    };
  }

  /* ---------- 最初の画面 ---------- */
  const deck = document.getElementById("deck");
  if (deck) {
    const cards = [...deck.children], n = cards.length;
    const stage = deck.parentElement;
    const nav = document.getElementById("deck-nav");
    const dots = [...nav.querySelectorAll(".deck-dot")];
    const play = nav.querySelector(".deck-play");
    let front = 0, paused = still, hover = false, seen = true, moved = false;

    const slot = (i) => (i - front + n) % n;
    const reach = () => (innerWidth < 900 ? 34 : 46);
    function place(s) {
      if (s === 0) return { x: 0, y: 0, r: 0, s: 1 };
      if (s === 1) return { x: reach(), y: 2, r: 8, s: 0.86 };
      if (s === n - 1) return { x: -reach(), y: 2, r: -8, s: 0.86 };
      return { x: 0, y: -9, r: 0, s: 0.76 };
    }
    /* 奥行きも重なり順に合わせる（同じ平面だと、傾いたとき後ろのカードが押されてしまう） */
    const DEPTH = [60, 36, 0, 24];
    const move = cards.map((el, i) => springs({ x: 0, y: 30, r: 0, s: 0.7 }, (p) => {
      el.style.transform = `translateZ(${DEPTH[slot(i)] ?? 0}px) translate(${p.x}%, ${p.y}%) rotate(${p.r}deg) scale(${p.s})`;
    }, 210, 20));

    function layout() {
      cards.forEach((el, i) => {
        const s = slot(i), link = el.firstElementChild;
        el.style.zIndex = s === 0 ? 4 : s === 1 ? 3 : s === n - 1 ? 2 : 1;
        el.classList.toggle("is-front", s === 0);
        link.tabIndex = s === 0 ? 0 : -1;
        if (s === 0) el.removeAttribute("aria-hidden"); else el.setAttribute("aria-hidden", "true");
        move[i].set(place(s));
      });
      dots.forEach((d, i) => (i === front ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")));
    }
    function show(i) { front = (i + n) % n; layout(); }

    /* 自動めくり。触ったら止まり、停止ボタンでも止められる */
    let timer = 0;
    function schedule() {
      clearInterval(timer);
      timer = 0;
      if (!paused && !hover && seen && !document.hidden) timer = setInterval(() => show(front + 1), 3600);
    }
    function setPaused(v) {
      paused = v;
      play.setAttribute("aria-pressed", String(v));
      play.setAttribute("aria-label", v ? "カードの自動めくりを再開" : "カードの自動めくりを止める");
      schedule();
    }
    play.addEventListener("click", () => setPaused(!paused));
    dots.forEach((d, i) => d.addEventListener("click", () => { setPaused(true); show(i); }));
    stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = true; schedule(); } });
    stage.addEventListener("focusin", () => { hover = true; schedule(); });
    stage.addEventListener("focusout", () => { hover = false; schedule(); });
    document.addEventListener("visibilitychange", schedule);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; schedule(); }).observe(deck);

    /* 横に払ってめくる */
    let drag = null;
    deck.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      moved = false;
      drag = { id: e.pointerId, x: e.clientX, at: e.timeStamp, lastX: e.clientX, v: 0 };
    });
    addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 6) { moved = true; deck.classList.add("is-dragging"); setPaused(true); }
      if (!moved) return;
      const dt = Math.max(e.timeStamp - drag.at, 1);
      drag.v = (e.clientX - drag.lastX) / dt;
      drag.lastX = e.clientX; drag.at = e.timeStamp;
      const x = (dx / deck.offsetWidth) * 100;
      move[front].set({ x, y: 0, r: x * 0.09, s: 1 }, true);
    });
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, v = drag.v, w = deck.offsetWidth;
      drag = null;
      deck.classList.remove("is-dragging");
      if (!moved) return;
      move[front].push({ x: (v * 1000 / w) * 100 });
      if (e.type === "pointerup" && (Math.abs(dx) > w * 0.25 || Math.abs(v) > 0.5)) show(front + (dx < 0 ? 1 : -1));
      else layout();
    };
    addEventListener("pointerup", release);
    addEventListener("pointercancel", release);
    deck.addEventListener("dragstart", (e) => e.preventDefault());
    deck.addEventListener("click", (e) => {
      const i = cards.findIndex((c) => c.contains(e.target));
      if (moved) { e.preventDefault(); moved = false; }
      else if (i >= 0 && i !== front) { e.preventDefault(); setPaused(true); show(i); }
    }, true);

    /* ポインタの方を向く */
    if (fine && !still) {
      const lean = springs({ rx: 0, ry: 0 }, (p) => { deck.style.transform = `rotateX(${p.rx}deg) rotateY(${p.ry}deg)`; }, 120, 14);
      stage.addEventListener("pointermove", (e) => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        lean.set({ rx: (0.5 - y) * 14, ry: (x - 0.5) * 20 });
        deck.style.setProperty("--mx", x * 100 + "%");
        deck.style.setProperty("--my", y * 100 + "%");
      });
      stage.addEventListener("pointerleave", () => { hover = false; schedule(); lean.set({ rx: 0, ry: 0 }); });
    }

    addEventListener("resize", layout);
    nav.hidden = false;
    layout();
    setPaused(paused);
  }

  /* ---------- 制作物: 控えめな傾き ---------- */
  if (fine && !still) {
    document.querySelectorAll("#works .featured-card").forEach((card) => {
      const lean = springs({ rx: 0, ry: 0 }, (p) => {
        const rest = !p.rx && !p.ry;
        card.classList.toggle("is-tilting", !rest);
        card.style.transform = rest ? "" : `perspective(1000px) rotateX(${p.rx}deg) rotateY(${p.ry}deg)`;
      }, 160, 18);
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        lean.set({ rx: (0.5 - (e.clientY - r.top) / r.height) * 5, ry: ((e.clientX - r.left) / r.width - 0.5) * 6 });
      });
      card.addEventListener("pointerleave", () => lean.set({ rx: 0, ry: 0 }));
    });
  }
})();
