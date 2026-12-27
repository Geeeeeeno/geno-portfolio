window.__ASSETS={"data/text-01.json":"a/data/text-01.0f3152b395.json","data/cards.json":"a/data/cards.8c7234b86c.json","data/text-00.json":"a/data/text-00.05223de7f3.json","data/text-02.json":"a/data/text-02.57ccb033cf.json","data/text-03.json":"a/data/text-03.5f5bc0ad39.json"};
/* engine.js */
/* config.js */
/* サイトの公開URL（build.py が書き換える） */
(function () {
  const O = (window.Orica = window.Orica || {});
  O.config = {
    hashtag: 'オリカメーカー',
    sites: {
      maker: { title: 'オリカメーカー', short: 'オリカを作る', url: 'https://orica-maker.pages.dev/' },
      pack: { title: 'パック開封（本物カード版）', short: 'パックを開ける', url: 'https://orica-pack.pages.dev/' },
      nine: { title: '私を構成する9枚（オリカ版）', short: '構成する9枚', url: 'https://orica-9.pages.dev/' },
      real9: { title: '私を構成する9枚（本物カード版）', short: '本物カードで9枚', url: 'https://orica-real9.pages.dev/' },
    },
    rarities: 'https://orica-maker.pages.dev/rarities.html',
  };
  // 公開用のファイル名（build.py が中身のハッシュ入りの名前にする。window.__ASSETS が無い開発中はそのまま）
  O.asset = (p) => (window.__ASSETS && window.__ASSETS[p]) || p;
})();

/* audio.js */
/* 効果音と BGM。外部の音源は使わず、すべて Web Audio API でその場で合成する */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const LS = window.localStorage;
  const store = {
    get(k, d) { try { const v = LS.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { LS.setItem(k, v); } catch (e) { /* 保存できなくても動く */ } },
  };
  let ctx = null, master = null, sfxBus = null, bgmBus = null, noiseBuf = null;
  let volume = +store.get('orica-vol', 0.6), muted = store.get('orica-mute', '0') === '1';
  let wantBgm = false, bgmTimer = 0, bgmStep = 0, bgmNext = 0, bgmLevel = 0.5;
  const listeners = [];

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0.32 * bgmLevel; bgmBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  // ブラウザの決まりで、最初のタップまでは音を出せない
  function unlock() {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    if (wantBgm && !bgmTimer) startLoop();
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

  const now = () => ctx.currentTime;
  function env(g, t, a, peak, dec, sus, rel, len) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + dec);
    g.gain.setValueAtTime(Math.max(0.0001, peak * sus), t + len);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel);
  }
  function tone(freq, t, len, opt) {
    opt = opt || {};
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + len);
    if (opt.detune) o.detune.value = opt.detune;
    env(g, t, opt.a || 0.005, opt.vol || 0.3, opt.d || 0.08, opt.s == null ? 0.4 : opt.s, opt.r || 0.15, len);
    let node = g;
    if (opt.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; g.connect(f); node = f; }
    o.connect(g); node.connect(opt.bus || sfxBus);
    o.start(t); o.stop(t + len + (opt.r || 0.15) + 0.05);
  }
  function noise(t, len, opt) {
    opt = opt || {};
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = opt.ftype || 'bandpass';
    f.frequency.setValueAtTime(opt.f0 || 1200, t);
    if (opt.f1) f.frequency.exponentialRampToValueAtTime(opt.f1, t + len);
    f.Q.value = opt.q || 1;
    const g = ctx.createGain();
    env(g, t, opt.a || 0.004, opt.vol || 0.3, opt.d || 0.05, opt.s == null ? 0.6 : opt.s, opt.r || 0.08, len);
    s.connect(f); f.connect(g); g.connect(opt.bus || sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + len + (opt.r || 0.08) + 0.05);
  }

  const SFX = {
    tap(t) { tone(880, t, 0.03, { vol: 0.08, type: 'triangle', r: 0.05 }); },
    pop(t) { tone(520, t, 0.06, { to: 980, vol: 0.14, type: 'triangle', r: 0.08 }); },
    whoosh(t) { noise(t, 0.28, { f0: 400, f1: 2400, q: 0.8, vol: 0.16, a: 0.06 }); },
    deal(t) { noise(t, 0.12, { f0: 2500, f1: 900, q: 1.2, vol: 0.14 }); tone(300, t, 0.05, { vol: 0.05, type: 'triangle' }); },
    flip(t) { noise(t, 0.09, { f0: 1800, f1: 4200, q: 1.5, vol: 0.2 }); tone(660, t + 0.06, 0.04, { vol: 0.07, type: 'triangle', r: 0.06 }); },
    tear(t) {
      // ビリビリッ：細かい破裂を並べて、最後に開く音
      for (let i = 0; i < 9; i++) noise(t + i * 0.035 + Math.random() * 0.01, 0.03, { f0: 2500 + Math.random() * 2500, q: 3, vol: 0.22, s: 0.2, r: 0.02 });
      noise(t + 0.3, 0.25, { f0: 3000, f1: 700, q: 0.7, vol: 0.22, a: 0.01 });
    },
    swipe(t) { noise(t, 0.06, { f0: 3000, f1: 5000, q: 2, vol: 0.05 }); },
    // 袋を破る音（オリジナルの合成音）：アルミの袋のパリパリ→裂ける音→口が開く低いポン
    bagtear(t) {
      for (let i = 0; i < 16; i++) { const d = i * 0.022 + Math.random() * 0.014; noise(t + d, 0.012 + Math.random() * 0.02, { ftype: 'highpass', f0: 3500 + Math.random() * 4500, q: 0.9, vol: 0.12 + Math.random() * 0.14, s: 0.15, r: 0.015 }); }
      noise(t + 0.06, 0.32, { f0: 5200, f1: 1400, q: 1.6, vol: 0.2, a: 0.01, s: 0.7, r: 0.06 });
      noise(t + 0.12, 0.22, { f0: 2400, f1: 800, q: 4, vol: 0.12, a: 0.02, s: 0.5 });
      for (let i = 0; i < 6; i++) noise(t + 0.36 + i * 0.03 + Math.random() * 0.02, 0.02, { ftype: 'highpass', f0: 6000, q: 0.7, vol: 0.08, s: 0.2, r: 0.02 });
      tone(150, t + 0.38, 0.08, { to: 90, vol: 0.12, type: 'sine', r: 0.12 });
    },
    // カードが1枚すべる音（紙がこすれる短いシュッ＋小さなコツ）
    slide(t) {
      noise(t, 0.11, { f0: 4200, f1: 1600, q: 0.8, vol: 0.09, a: 0.012, s: 0.5, r: 0.05 });
      noise(t + 0.02, 0.07, { ftype: 'lowpass', f0: 900, q: 0.5, vol: 0.05, s: 0.4 });
      tone(1400 + Math.random() * 300, t + 0.1, 0.012, { vol: 0.03, type: 'triangle', r: 0.03 });
    },
    omen(t) { // 裏面が光るときの予兆
      tone(220, t, 0.9, { to: 440, vol: 0.12, type: 'sawtooth', lp: 900, a: 0.3, s: 0.8, r: 0.4 });
      noise(t, 0.9, { f0: 600, f1: 5000, q: 1, vol: 0.06, a: 0.4 });
    },
    rare(t) { // キラーン
      [2093, 2637, 3136, 4186].forEach((f, i) => tone(f, t + i * 0.055, 0.08, { vol: 0.13, r: 0.5, s: 0.5 }));
      tone(5274, t + 0.24, 0.3, { vol: 0.05, r: 0.9, detune: 8 });
    },
    fanfare(t) { // 最高レア用のファンファーレ
      const seq = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]];
      seq.forEach(([f, d]) => { tone(f, t + d, 0.1, { type: 'sawtooth', vol: 0.12, lp: 2600, s: 0.6 }); tone(f / 2, t + d, 0.1, { type: 'square', vol: 0.04, lp: 1200 }); });
      [523, 659, 784, 1047].forEach((f) => tone(f, t + 0.52, 0.9, { type: 'sawtooth', vol: 0.09, lp: 3000, a: 0.02, s: 0.7, r: 0.6, detune: Math.random() * 8 - 4 }));
      SFX.rare(t + 0.55);
    },
  };
  function play(name, delay) {
    if (!ctx || muted || ctx.state !== 'running') { if (!ctx) ensure(); if (!ctx || ctx.state !== 'running' || muted) return; }
    const f = SFX[name];
    if (f) try { f(now() + (delay || 0)); } catch (e) { /* 失敗しても止めない */ }
  }

  // ---- BGM：明るいループ（8小節、約100BPM） ----
  const BPM = 100, STEP = 60 / BPM / 2; // 8分音符
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const MEL = [76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 72, 69, 67, 69];
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function bgmTick() {
    if (!ctx) return;
    while (bgmNext < ctx.currentTime + 0.25) {
      const s = bgmStep % 64, bar = Math.floor(s / 8) % 4, ch = CHORDS[bar];
      const t = bgmNext;
      if (s % 8 === 0) ch.forEach((n) => tone(midi(n), t, STEP * 7.5, { type: 'triangle', vol: 0.07, a: 0.08, s: 0.6, r: 0.3, lp: 1600, bus: bgmBus }));
      if (s % 2 === 0) tone(midi(ch[0] - 12), t, STEP * 0.9, { type: 'sine', vol: 0.12, s: 0.5, r: 0.08, bus: bgmBus });
      const arp = ch[(s >> 0) % 3] + 12;
      tone(midi(arp), t, STEP * 0.4, { type: 'square', vol: 0.025, lp: 2200, s: 0.3, r: 0.1, bus: bgmBus });
      if (s >= 32 && s % 2 === 0) tone(midi(MEL[(s - 32) / 2]), t, STEP * 1.6, { type: 'triangle', vol: 0.05, a: 0.02, s: 0.6, r: 0.2, bus: bgmBus });
      if (s % 4 === 2) noise(t, 0.03, { ftype: 'highpass', f0: 7000, vol: 0.04, s: 0.2, r: 0.03, bus: bgmBus });
      bgmStep++;
      bgmNext += STEP;
    }
  }
  function startLoop() {
    if (!ctx || bgmTimer || ctx.state !== 'running') return;
    bgmNext = ctx.currentTime + 0.1;
    bgmTimer = setInterval(bgmTick, 80);
    bgmTick();
  }
  function startBgm() { wantBgm = true; if (ctx && ctx.state === 'running') startLoop(); }
  function stopBgm() { wantBgm = false; clearInterval(bgmTimer); bgmTimer = 0; }

  function setVolume(v) { volume = Math.max(0, Math.min(1, v)); store.set('orica-vol', String(volume)); apply(); }
  function setMuted(m) { muted = !!m; store.set('orica-mute', muted ? '1' : '0'); apply(); }
  function apply() {
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.03);
    listeners.forEach((f) => f({ volume, muted }));
  }
  function onChange(f) { listeners.push(f); }

  O.audio = {
    play, startBgm, stopBgm, setVolume, setMuted, onChange, unlock,
    get volume() { return volume; }, get muted() { return muted; },
    get running() { return !!ctx && ctx.state === 'running'; }, get bgmPlaying() { return !!bgmTimer; },
  };
})();

/* share.js */
/* 画像の保存・X への投稿・端末の共有シート */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  // X の投稿画面。text に URL とハッシュタグも入れる（文字数の数え方がずれないよう1本の文字列にする）
  function intentUrl(text, url, tags) {
    const t = text + (tags && tags.length ? '\n' + tags.map((h) => '#' + h).join(' ') : '') + (url ? '\n' + url : '');
    return 'https://x.com/intent/post?text=' + encodeURIComponent(t);
  }
  function openX(text, url, tags) {
    const u = intentUrl(text, url, tags);
    const w = window.open(u, '_blank', 'noopener,noreferrer');
    if (!w) location.href = u;
    return u;
  }
  const canShareFiles = () => {
    try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'a.png', { type: 'image/png' })] })); }
    catch (e) { return false; }
  };
  const isMobile = () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  // 端末の共有シート（画像つき）。使えなければ false
  async function shareImage(blob, filename, text, url) {
    if (!blob || !canShareFiles()) return false;
    const file = new File([blob], filename, { type: 'image/png' });
    if (!navigator.canShare({ files: [file] })) return false;
    try { await navigator.share({ files: [file], text: text + (url ? '\n' + url : ''), title: document.title }); return true; }
    catch (e) { return e && e.name === 'AbortError'; }
  }
  O.share = { intentUrl, openX, shareImage, canShareFiles, isMobile };
})();

/* ui.js */
/* 共通の見た目：ヘッダーのナビ、音量、動く背景、レア演出、トースト */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  const still = params.get('still') === '1';

  function nav(current) {
    const S = O.config.sites;
    const links = ['maker', 'pack', 'nine', 'real9'].map((k) =>
      '<a href="' + S[k].url + '"' + (k === current ? ' aria-current="page" class="on"' : '') + '>' + esc(S[k].short) + '</a>').join('');
    return links + '<a href="' + O.config.rarities + '"' + (current === 'rarities' ? ' aria-current="page" class="on"' : '') + '>レアリティ一覧</a>';
  }
  // 音量アイコン（オリジナルのインラインSVG。0＝消音、1＝小、2＝大）
  const SND_SPK = '<path d="M3 9.2h3.6L11 5.4v13.2l-4.4-3.8H3z" fill="currentColor"/>';
  const SND_SVG = (inner) => '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' + SND_SPK + inner + '</svg>';
  const SND_ICON = [
    SND_SVG('<path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>'),
    SND_SVG('<path d="M14.6 9.4a3.6 3.6 0 0 1 0 5.2"/>'),
    SND_SVG('<path d="M14.6 9.4a3.6 3.6 0 0 1 0 5.2"/><path d="M17.4 6.6a7.6 7.6 0 0 1 0 10.8"/>')
  ];
  function soundControls() {
    const wrap = document.createElement('div');
    wrap.className = 'sound';
    wrap.innerHTML = '<button type="button" class="snd-btn" aria-label="音を消す"></button><input type="range" min="0" max="100" step="5" aria-label="音量">';
    const btn = wrap.querySelector('button'), range = wrap.querySelector('input');
    const sync = () => {
      const a = O.audio;
      const lvl = a.muted || a.volume === 0 ? 0 : a.volume < 0.4 ? 1 : 2;
      if (btn.dataset.lvl !== String(lvl)) { btn.dataset.lvl = String(lvl); btn.innerHTML = SND_ICON[lvl]; }
      btn.setAttribute('aria-label', a.muted ? '音を出す' : '音を消す');
      btn.setAttribute('aria-pressed', a.muted ? 'true' : 'false');
      range.value = Math.round(a.volume * 100);
    };
    btn.addEventListener('click', () => { O.audio.unlock(); O.audio.setMuted(!O.audio.muted); });
    range.addEventListener('input', () => { O.audio.unlock(); O.audio.setVolume(range.value / 100); if (O.audio.muted && range.value > 0) O.audio.setMuted(false); });
    O.audio.onChange(sync); sync();
    return wrap;
  }
  // ヘッダーとナビを差し込む
  function mountChrome(current) {
    const h = document.querySelector('.app-header');
    if (h) {
      const n = document.createElement('nav'); n.className = 'site-nav'; n.setAttribute('aria-label', 'サイト一覧'); n.innerHTML = nav(current);
      h.insertBefore(n, h.firstChild);
      if (O.audio) h.appendChild(soundControls());
    }
    const f = document.querySelector('.site-links');
    if (f) f.innerHTML = nav(current);
    if (!still && !reduced) background();
    else document.documentElement.classList.add('still-mode');
  }

  // ---- 動く背景（光の粒と、ゆっくり流れる光の帯） ----
  function background() {
    const c = document.createElement('canvas');
    c.className = 'bg-canvas'; c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    const ctx = c.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const pts = [];
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = c.width = Math.round(innerWidth * dpr); H = c.height = Math.round(innerHeight * dpr);
      c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
    };
    resize(); addEventListener('resize', resize);
    const N = Math.min(90, Math.round(innerWidth * innerHeight / 14000));
    for (let i = 0; i < N; i++) pts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.4, v: Math.random() * 0.02 + 0.005, p: Math.random() * 6.28, h: [45, 270, 320, 190][i % 4] });
    let mx = 0.5, my = 0.5;
    addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }, { passive: true });
    let last = performance.now(), run = true;
    document.addEventListener('visibilitychange', () => { run = !document.hidden; if (run) { last = performance.now(); requestAnimationFrame(frame); } });
    function frame(t) {
      if (!run) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      const s = t / 1000;
      [[0.2 + Math.sin(s * 0.13) * 0.15, 0.25 + Math.cos(s * 0.1) * 0.1, '#6a3fd055'], [0.8 + Math.cos(s * 0.11) * 0.12, 0.7 + Math.sin(s * 0.09) * 0.12, '#ff5fa244'], [mx, my, '#ffcc4d22']].forEach(([x, y, col]) => {
        const g = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, Math.max(W, H) * 0.45);
        g.addColorStop(0, col); g.addColorStop(1, '#00000000');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
      ctx.globalCompositeOperation = 'lighter';
      pts.forEach((p) => {
        p.y -= p.v * dt; p.x += Math.sin(s * 0.5 + p.p) * 0.0006;
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        const a = 0.35 + 0.35 * Math.sin(s * 2 + p.p);
        ctx.fillStyle = 'hsla(' + p.h + ',100%,80%,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * dpr, 0, 6.283); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---- レア演出 ----
  let celeTimer = 0;
  function celebrate(rarity, shakeEl) {
    const tier = O.gen.celebrationTier(rarity);
    if (!tier || still) return tier;
    let c = document.getElementById('celebrate');
    if (!c) { c = document.createElement('div'); c.id = 'celebrate'; document.body.appendChild(c); }
    c.innerHTML = '';
    c.className = 'celebrate t' + tier;
    c.hidden = false;
    const flash = document.createElement('div'); flash.className = 'flash'; c.appendChild(flash);
    if (tier >= 2) {
      const rays = document.createElement('div'); rays.className = 'rays'; c.appendChild(rays);
    }
    const banner = document.createElement('div'); banner.className = 'banner';
    banner.innerHTML = '<small>' + (tier === 3 ? '超々激レア' : tier === 2 ? '超激レア' : 'キラカード') + '</small>' + esc(rarity.name) + '！';
    c.appendChild(banner);
    const n = tier === 3 ? 110 : tier === 2 ? 70 : 28;
    const colors = ['#ff6b8b', '#ffd36b', '#8bff9b', '#6be4ff', '#b78bff', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'); b.className = 'bit';
      const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * (tier >= 2 ? 380 : 220);
      b.style.setProperty('--dx', Math.cos(a) * d + 'px'); b.style.setProperty('--dy', Math.sin(a) * d + 'px');
      b.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      b.style.background = colors[i % colors.length]; b.style.animationDelay = Math.random() * 0.15 + 's';
      c.appendChild(b);
    }
    if (O.audio) O.audio.play(tier >= 2 ? 'fanfare' : 'rare');
    if (tier >= 2 && shakeEl) { shakeEl.classList.remove('shake'); void shakeEl.offsetWidth; shakeEl.classList.add('shake'); }
    clearTimeout(celeTimer);
    celeTimer = setTimeout(() => { c.hidden = true; c.innerHTML = ''; if (shakeEl) shakeEl.classList.remove('shake'); }, tier >= 2 ? 2600 : 1600);
    return tier;
  }

  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
  }
  async function busy(btn, label, fn) {
    const old = btn.innerHTML; btn.disabled = true; btn.textContent = label;
    try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = old; }
  }
  function tiltButton(btn, tilt) {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (!btn) return;
    if (tilt.needsPermission && coarse) {
      btn.hidden = false;
      btn.addEventListener('click', () => tilt.enableOrientation().then((ok) => { btn.textContent = ok ? '傾きオン' : '傾きは使えません'; btn.disabled = true; }));
    } else if (coarse) tilt.enableOrientation();
  }

  O.ui = { mountChrome, celebrate, toast, busy, esc, still, params, reduced, tiltButton };
})();

;
/* drag9.js */
/* 9マスのドラッグ＆ドロップ（私を構成する9枚・本物カードで9枚で共通。sites/real9/drag9.js と sites/nine/drag9.js は同じ中身）
   HTML5 の drag API は使わず、Pointer Events で動かす（スマホの指でも同じ動き）。
   ・マウス：押して 6px 動かしたらドラッグ開始。動かさずに離せば、今までどおりのタップ（クリック）
   ・タッチ：スクロールしない向き（touch-action が pan-x なら縦、pan-y なら横）へスワイプすると、すぐドラッグ開始。
     スクロールする向きへ動かしたときはスクロール。0.2秒押したままにしても始まる。ドラッグ中はページをスクロールさせない
   ・マスへ向けて素早くはじいて離すと、opt.flickTo() のマスへ飛んでいく
   ・カードが指について動き、落とせるマスが光る。離すとマスへ吸いつき、外へ落とせば元の場所へ戻る（removable のときは外す） */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = 200, SLOP = 6;

  function attach(opt) {
    // opt: { board, cellSel, sources:[{root, sel, kind}], idOf(el), canDrag(el, kind), drop({kind, from, id, to, el}), removable }
    let s = null, armed = null, blockClick = false;
    const cells = () => [...opt.board.querySelectorAll(opt.cellSel)];
    // スクロールに使われない向き。'x'＝横、'y'＝縦、'xy'＝両方、''＝なし（長押しだけ）
    const freeAxis = (el) => { const t = getComputedStyle(el).touchAction || ''; return t === 'none' ? 'xy' : t === 'pan-x' ? 'y' : t === 'pan-y' ? 'x' : ''; };

    function down(e, kind) {
      if (s || armed || (e.button && e.button > 0)) return;
      const el = e.target.closest(kind === 'slot' ? opt.cellSel : opt.poolSel);
      if (!el || e.target.closest('.tools, .reroll, .no-drag') || !opt.canDrag(el, kind)) return;
      armed = { el, kind, id: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType, free: freeAxis(el), t: 0 };
      if (e.pointerType !== 'mouse') {
        armed.t = setTimeout(() => { if (armed) { start(armed, armed.x, armed.y); if (navigator.vibrate) try { navigator.vibrate(8); } catch (err) { /* なくてよい */ } } }, HOLD);
      }
    }
    function move(e) {
      if (armed && e.pointerId === armed.id && !s) {
        const d = Math.hypot(e.clientX - armed.x, e.clientY - armed.y);
        if (armed.type === 'mouse') { if (d > SLOP) start(armed, e.clientX, e.clientY); }
        else if (d > 8) {
          const axis = Math.abs(e.clientX - armed.x) > Math.abs(e.clientY - armed.y) ? 'x' : 'y';
          if (armed.free.includes(axis)) start(armed, e.clientX, e.clientY);
          else { clearTimeout(armed.t); armed = null; } // スクロールの向き
        }
      }
      if (!s || e.pointerId !== s.id) return;
      e.preventDefault();
      follow(e.clientX, e.clientY);
    }
    function start(a, x, y) {
      clearTimeout(a.t); armed = null;
      if (opt.onStart) opt.onStart(a.kind);
      const vis = a.el.querySelector(opt.visualSel || 'img, .fb, .card-stage, .thumb') || a.el;
      const vr = vis.getBoundingClientRect();
      const g = document.createElement('div'); g.className = 'drag-ghost';
      const inner = vis.cloneNode(true);
      inner.querySelectorAll('canvas').forEach((c, k) => { const src = vis.querySelectorAll('canvas')[k]; if (src) { c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); } });
      g.appendChild(inner);
      Object.assign(g.style, { width: vr.width + 'px', height: vr.height + 'px', left: '0px', top: '0px' });
      document.body.appendChild(g);
      s = { el: a.el, kind: a.kind, id: a.id, ox: x - vr.left, oy: y - vr.top, w: vr.width, h: vr.height, x, y, lx: x, vx: 0, trail: [], ghost: g, hot: null, from: a.kind === 'slot' ? cells().indexOf(a.el) : -1, vis };
      a.el.classList.add('drag-src'); opt.board.classList.add('dragging'); document.documentElement.classList.add('is-dragging');
      if (O.audio) O.audio.play('pop');
      follow(x, y);
      requestAnimationFrame(() => g.classList.add('lift'));
    }
    function follow(x, y) {
      s.vx = s.vx * 0.7 + (x - s.lx) * 0.3; s.lx = x; s.x = x; s.y = y;
      const now = performance.now(); s.trail.push([now, x, y]); while (s.trail.length > 2 && now - s.trail[0][0] > 90) s.trail.shift();
      const rot = Math.max(-14, Math.min(14, s.vx * 1.2));
      s.ghost.style.transform = 'translate(' + (x - s.ox) + 'px,' + (y - s.oy) + 'px) rotate(' + rot.toFixed(1) + 'deg)';
      s.ghost.style.visibility = 'hidden';
      const under = document.elementFromPoint(x, y);
      s.ghost.style.visibility = '';
      const cell = under && under.closest ? under.closest(opt.cellSel) : null;
      const hot = cell && opt.board.contains(cell) ? cell : nearCell(x, y);
      if (hot !== s.hot) {
        if (s.hot) s.hot.classList.remove('drop-hot');
        s.hot = hot;
        if (hot && hot !== s.el) { hot.classList.add('drop-hot'); if (O.audio) O.audio.play('tap'); }
      }
      const out = !hot && s.kind === 'slot';
      s.ghost.classList.toggle('will-remove', out && !!opt.removable);
      s.ghost.classList.toggle('will-return', out && !opt.removable);
    }
    // マスのすき間や、盤のすぐ外で離しても、いちばん近いマスに入れる
    function nearCell(x, y) {
      const b = opt.board.getBoundingClientRect(), m = 12;
      if (x < b.left - m || x > b.right + m || y < b.top - m || y > b.bottom + m) return null;
      let best = null, bd = Infinity;
      cells().forEach((c) => { const r = c.getBoundingClientRect(), d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2); if (d < bd) { bd = d; best = c; } });
      return best;
    }
    // 盤のほうへ素早くはじいたか
    function flicked(st) {
      const a = st.trail[0], z = st.trail[st.trail.length - 1], dt = performance.now() - a[0];
      const vx = (z[1] - a[1]) / Math.max(16, dt), vy = (z[2] - a[2]) / Math.max(16, dt), v = Math.hypot(vx, vy);
      const b = opt.board.getBoundingClientRect(), dx = (b.left + b.right) / 2 - st.x, dy = (b.top + b.bottom) / 2 - st.y;
      return v > 0.3 && (vx * dx + vy * dy) / (v * (Math.hypot(dx, dy) || 1)) > 0.7;
    }
    function fly(rect, cls, done) {
      const g = s.ghost;
      g.classList.add('settle'); if (cls) g.classList.add(cls);
      if (rect) g.style.transform = 'translate(' + rect.left + 'px,' + rect.top + 'px) scale(' + (rect.width / s.w).toFixed(3) + ',' + (rect.height / s.h).toFixed(3) + ')';
      setTimeout(() => { g.remove(); done && done(); }, reduced ? 0 : 260);
    }
    function up(e) {
      if (armed && e.pointerId === armed.id) { clearTimeout(armed.t); armed = null; }
      if (!s || e.pointerId !== s.id) return;
      e.preventDefault();
      const st = s; s = null; blockClick = true; setTimeout(() => (blockClick = false), 50);
      document.documentElement.classList.remove('is-dragging'); opt.board.classList.remove('dragging');
      if (st.hot) st.hot.classList.remove('drop-hot');
      const fin = () => st.el.classList.remove('drag-src');
      let to = st.hot ? cells().indexOf(st.hot) : -1;
      if (to < 0 && st.kind === 'pool' && opt.flickTo && e.type !== 'pointercancel' && flicked(st)) { to = opt.flickTo(); if (to >= 0) st.hot = cells()[to]; }
      s = st;
      if (e.type === 'pointercancel') { fly(st.vis.getBoundingClientRect(), 'back', () => { fin(); }); s = null; return; }
      if (to >= 0 && to !== st.from) {
        const vis = st.hot.querySelector(opt.visualSel || 'img, .fb, .card-stage, .plus') || st.hot;
        const tr = st.hot.getBoundingClientRect(), vr = vis.getBoundingClientRect();
        fly(vr.width ? vr : tr, 'snap', () => { fin(); opt.drop({ kind: st.kind, from: st.from, id: opt.idOf(st.el), to, el: st.el }); const c = cells()[to]; if (c) { c.classList.remove('snapped'); void c.offsetWidth; c.classList.add('snapped'); setTimeout(() => c.classList.remove('snapped'), 600); } });
      } else if (to < 0 && st.kind === 'slot' && opt.removable) {
        const r = { left: st.x - st.ox, top: st.y - st.oy + 40, width: st.w * 0.5, height: st.h * 0.5 };
        fly(r, 'gone', () => { fin(); opt.drop({ kind: 'slot', from: st.from, id: opt.idOf(st.el), to: -1, el: st.el }); });
      } else {
        fly(st.vis.getBoundingClientRect(), 'back', () => { fin(); if (O.audio) O.audio.play('whoosh'); });
      }
      s = null;
    }
    const tm = (e) => { if (s) e.preventDefault(); };
    opt.board.addEventListener('pointerdown', (e) => down(e, 'slot'));
    (opt.pools || []).forEach((p) => p.addEventListener('pointerdown', (e) => down(e, 'pool')));
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up, { passive: false });
    window.addEventListener('pointercancel', (e) => { if (armed && e.pointerId === armed.id) { clearTimeout(armed.t); armed = null; } if (s && e.pointerId === s.id) up(e); });
    window.addEventListener('touchmove', tm, { passive: false });
    // ドラッグのあとのクリック（タップ扱い）は無視する。長押しのメニューも出さない
    document.addEventListener('click', (e) => { if (blockClick) { e.stopPropagation(); e.preventDefault(); blockClick = false; } }, true);
    document.addEventListener('contextmenu', (e) => { if (s || armed) e.preventDefault(); });
    return { get active() { return !!s; } };
  }
  O.drag9 = { attach };
})();

;
/* real9.js */
/* 私を構成する9枚（本物カード版）：カード検索と 3×3 のマス */
(function () {
  'use strict';
  const O = window.Orica;
  const $ = (id) => document.getElementById(id);
  const esc = O.ui.esc;
  const SITE = O.config.sites.real9;
  O.ui.mountChrome('real9');
  const params = O.ui.params;

  const ATTR_JA = ['光', '闇', '炎', '水', '地', '風', '神'];
  const ATTR_COL = ['#d9a400', '#6a2c9c', '#d0361a', '#1f6fc0', '#7a5230', '#2b9a5a', '#b8860b'];
  const RACE_JA = ['魔法使い族', 'ドラゴン族', 'アンデット族', '戦士族', '獣戦士族', '獣族', '鳥獣族', '悪魔族', '天使族', '昆虫族', '恐竜族', '爬虫類族', '魚族', '海竜族', '水族', '炎族', '雷族', '岩石族', '植物族', '機械族', 'サイキック族', '幻神獣族', '創造神族', '幻竜族', 'サイバース族', '幻想魔族'];
  const MT_JA = ['通常', '効果', '融合', '儀式', 'シンクロ', 'エクシーズ', 'ペンデュラム', 'リンク', 'チューナー', 'リバース', 'トゥーン', 'スピリット', 'ユニオン', 'デュアル', '特殊召喚'];
  const ST_JA = ['通常', '速攻', '永続', '装備', 'フィールド', '儀式', 'カウンター'];
  const CAT_JA = { m: 'モンスター', s: '魔法', t: '罠' };
  const ARROW_CH = ['↖', '↑', '↗', '→', '↘', '↓', '↙', '←'];
  const ARROW_POS = [0, 1, 2, 5, 8, 7, 6, 3]; // 3×3 の何番目に置くか
  const PAGE = 60;

  const els = {
    name: $('in-name'), title: $('board-title'), board: $('board'), save: $('btn-save'), share: $('btn-share'), sheet: $('btn-sheet'), clear: $('btn-clear'),
    q: $('q'), sort: $('sort'), reset: $('btn-reset'), count: $('count'), results: $('results'), more: $('btn-more'), sentinel: $('sentinel'),
    detail: $('detail'), detailBody: $('detail-body'), put: $('btn-put'), hand: $('hand'), handText: $('hand-text'), handInfo: $('hand-info'), handCancel: $('hand-cancel'), filter: $('btn-filter'), filters: $('more'),
  };
  const state = { cards: [], byId: new Map(), meta: null, slots: Array(9).fill(0), target: 0, aimed: false, picked: -1, hand: 0, list: [], shown: 0, detailId: 0, texts: {}, textReady: false };
  // せまい画面では、検索結果を横に流れる1列にして、9マスと同じ画面に収める（real9.css と同じ幅）
  const tray = window.matchMedia('(max-width: 900px)');
  const touch = window.matchMedia('(pointer: coarse)');
  // 「おすすめ」で最初に並べる、おなじみのカード
  const STARTERS = [46986414, 89631139, 74677422, 38033121, 40640057, 33396948, 83764718, 55144522, 44095762, 10000020, 10000000, 10000010, 70781052, 5405694, 89943723, 57116033, 70095154, 44508094, 70902743, 73580471, 60800381, 84013237, 93717133, 16178681, 1861629, 5043010, 14558127, 23434538, 26077387, 2347656, 52687916, 82301904, 77585513, 6368038, 91152256, 71625222, 64631466, 15259703, 53129443, 12580477, 4206964, 72302403, 79571449, 23995346, 38517737, 88241506, 31833038, 41232647, 86120751, 32274490, 27288416];
  if (O.share.canShareFiles() && O.share.isMobile()) els.sheet.hidden = false;

  // ---- 文字のゆらぎを吸収（ひらがな/カタカナ、全角/半角、大文字/小文字、記号） ----
  const SYM = /[\s・･\-－‐―ー〜~「」『』"'.,，、。:：!！?？&＆/／=＝()（）[\]【】]/g;
  function norm(s) {
    s = String(s || '').normalize('NFKC').toLowerCase();
    let out = '';
    for (const ch of s) { const c = ch.charCodeAt(0); out += c >= 0x30a1 && c <= 0x30f6 ? String.fromCharCode(c - 0x60) : ch; }
    return out.replace(SYM, '');
  }

  // ---- 画像（同じオリジンの中継を通す。同時に取りに行くのは4枚まで） ----
  // 日本語版（百鸽）→ 無ければ英語版（YGOPRODeck）。一覧は縮小版、拡大表示と書き出しは原寸。v=2 は画像の出どころを変えたときにブラウザのキャッシュを切り替えるため
  const imgUrl = (id, full) => '/api/img?v=2&id=' + id + '&s=' + (full ? 'full' : 'thumb');
  const queue = []; let active = 0;
  let pumpT = 0;
  function loadImg(img, src) { queue.push([img, src]); if (!pumpT) pumpT = setTimeout(() => { pumpT = 0; pump(); }, 0); }
  // 一覧の画像は、画面に近づいたものだけ読む（1枚ごとにサーバーへのリクエストになるため）
  let thumbIO = null;
  function watchThumbs() {
    if (thumbIO) thumbIO.disconnect();
    // 横に流すときは、流れる箱を基準にしないと先読みの余白が効かない
    thumbIO = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => ents.forEach((e) => {
      if (!e.isIntersecting) return; thumbIO.unobserve(e.target); loadImg(e.target, e.target.dataset.src);
    }), tray.matches ? { root: els.results, rootMargin: '0px 300px' } : { rootMargin: '300px 0px' }) : null;
  }
  watchThumbs();
  const lazyImg = (img, src) => { if (thumbIO) { img.dataset.src = src; thumbIO.observe(img); } else loadImg(img, src); };
  function pump() {
    while (active < 4 && queue.length) {
      const [img, src] = queue.shift();
      if (!img.isConnected) continue;
      active++;
      const done = () => { active--; pump(); };
      img.onload = () => { img.classList.add('ok'); done(); };
      img.onerror = () => { const c = state.byId.get(+img.dataset.id); if (c) img.replaceWith(fallbackEl(c)); done(); };
      img.src = src;
    }
  }

  // ---- 画像が無いカードの代わり ----
  function frameColors(c) {
    if (c.c === 's') return ['#2fb59a', '#13735f'];
    if (c.c === 't') return ['#c25a9a', '#7d2763'];
    const t = c.t || 0, has = (k) => t & (1 << MT_JA.indexOf(k));
    if (has('リンク')) return ['#3b7be0', '#123a8a'];
    if (has('エクシーズ')) return ['#3c3c46', '#121216'];
    if (has('シンクロ')) return ['#fbfbfd', '#c3c5cd'];
    if (has('融合')) return ['#a77bc6', '#6a3a88'];
    if (has('儀式')) return ['#7ba6e6', '#3a5f9f'];
    if (has('通常')) return ['#e6c97f', '#b8913a'];
    return ['#dc8d4c', '#ad4f1b'];
  }
  function fallbackEl(c) {
    const d = document.createElement('div'); d.className = 'fb';
    const [a, b] = frameColors(c); d.style.setProperty('--fa', a); d.style.setProperty('--fb', b);
    d.innerHTML = '<div class="fb-name">' + esc(nameOf(c)) + '</div><div class="fb-art">' + esc(kindLine(c)) + '<br>（画像なし）</div><div class="fb-text">' + esc(statLine(c)) + '</div>';
    return d;
  }

  const nameOf = (c) => c.j; // 画面に出す名前は日本語名だけ（日本語名の無いカードはデータに入れていない）
  function kindLine(c) {
    if (c.c !== 'm') return ST_JA[c.p || 0] + (c.c === 's' ? '魔法' : '罠');
    const t = c.t || 0;
    return [c.ra >= 0 ? RACE_JA[c.ra] : null].concat(MT_JA.filter((_, i) => t & (1 << i) && i !== 14)).filter(Boolean).join('／');
  }
  function statLine(c) {
    if (c.c !== 'm') return '【' + (c.c === 's' ? '魔法' : '罠') + 'カード】';
    const lv = c.lk != null ? 'LINK-' + c.lk : c.rk != null ? 'ランク' + c.rk : c.lv != null ? 'レベル' + c.lv : '';
    return [c.a >= 0 ? ATTR_JA[c.a] + '属性' : '', lv, 'ATK/' + (c.atk == null ? '?' : c.atk) + (c.lk == null ? ' DEF/' + (c.def == null ? '?' : c.def) : '')].filter(Boolean).join(' ');
  }

  // ---- 検索フォーム ----
  const sel = { cat: new Set(), attr: new Set(), race: new Set(), mt: new Set(), st: new Set(), arrows: new Set() };
  function chips(key, labels, deco) {
    const box = document.querySelector('.chips[data-key="' + key + '"]');
    labels.forEach((lab, i) => {
      const v = key === 'cat' ? lab[0] : i;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.setAttribute('aria-pressed', 'false');
      b.innerHTML = (deco ? deco(i) : '') + esc(key === 'cat' ? lab[1] : lab);
      b.addEventListener('click', () => { const on = !sel[key].has(v); on ? sel[key].add(v) : sel[key].delete(v); b.setAttribute('aria-pressed', String(on)); O.audio.play('tap'); onChange(); });
      box.appendChild(b);
    });
  }
  chips('cat', Object.entries(CAT_JA));
  chips('attr', ATTR_JA, (i) => '<span class="dot" style="background:' + ATTR_COL[i] + '">' + ATTR_JA[i] + '</span>');
  chips('race', RACE_JA);
  chips('mt', MT_JA);
  chips('st', ST_JA);
  const arrowsBox = $('arrows');
  for (let p = 0; p < 9; p++) {
    const dir = ARROW_POS.indexOf(p);
    if (dir < 0) { const m = document.createElement('span'); m.className = 'mid'; arrowsBox.appendChild(m); continue; }
    const b = document.createElement('button'); b.type = 'button'; b.textContent = ARROW_CH[dir]; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'マーカー ' + ARROW_CH[dir]);
    b.addEventListener('click', () => { const on = !sel.arrows.has(dir); on ? sel.arrows.add(dir) : sel.arrows.delete(dir); b.setAttribute('aria-pressed', String(on)); O.audio.play('tap'); onChange(); });
    arrowsBox.appendChild(b);
  }
  function fillSelect(id, from, to, anyLabel) {
    const s = $(id); s.innerHTML = '<option value="">' + anyLabel + '</option>';
    for (let v = from; v <= to; v++) s.insertAdjacentHTML('beforeend', '<option value="' + v + '">' + v + '</option>');
    s.addEventListener('change', onChange);
  }
  fillSelect('lv-min', 0, 13, '下限なし'); fillSelect('lv-max', 0, 13, '上限なし');
  fillSelect('lk-min', 1, 6, '下限なし'); fillSelect('lk-max', 1, 6, '上限なし');
  fillSelect('sc-min', 0, 13, '下限なし'); fillSelect('sc-max', 0, 13, '上限なし');
  ['atk-min', 'atk-max', 'def-min', 'def-max'].forEach((id) => $(id).addEventListener('input', onChange));
  els.q.addEventListener('input', onChange);
  document.querySelectorAll('input[name=scope], input[name=mtmode]').forEach((r) => r.addEventListener('change', onChange));
  els.sort.addEventListener('change', onChange);
  els.reset.addEventListener('click', () => {
    Object.values(sel).forEach((s) => s.clear());
    document.querySelectorAll('.chip[aria-pressed=true], .arrows button[aria-pressed=true]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    document.querySelectorAll('#search select').forEach((s) => (s.value = s.id === 'sort' ? 'pick' : ''));
    document.querySelectorAll('#search input[type=number]').forEach((i) => (i.value = ''));
    els.q.value = ''; document.querySelector('input[name=scope][value=name]').checked = true; document.querySelector('input[name=mtmode][value=and]').checked = true;
    onChange();
  });

  els.filter.addEventListener('click', () => { const open = els.filters.hidden; els.filters.hidden = !open; els.filter.setAttribute('aria-expanded', String(open)); O.audio.play('tap'); });
  // スマホ：入力中はキーボードの上に検索結果が見えるように、確定したら9マスが見えるように動かす
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.top >= -20 && r.top < innerHeight * 0.6; };
  const showBoard = (smooth) => { if (!inView(els.board)) $('board-panel').scrollIntoView({ block: 'start', behavior: smooth && !O.ui.reduced ? 'smooth' : 'auto' }); };
  els.q.addEventListener('focus', () => { if (tray.matches && touch.matches) setTimeout(() => $('search-panel').scrollIntoView({ block: 'start', behavior: 'smooth' }), 250); });
  els.q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { els.q.blur(); if (tray.matches) showBoard(true); } });

  let timer = 0;
  function onChange() { clearTimeout(timer); timer = setTimeout(runSearch, 160); }
  const num = (id) => { const v = $(id).value; return v === '' ? null : +v; };

  async function ensureTexts() {
    if (state.textReady) return;
    els.count.textContent = '効果テキストを読み込み中…';
    const n = state.meta.shards;
    const parts = await Promise.all(Array.from({ length: n }, (_, i) => fetch(O.asset('data/text-' + String(i).padStart(2, '0') + '.json')).then((r) => r.json())));
    parts.forEach((p) => Object.assign(state.texts, p));
    state.cards.forEach((c) => { const t = state.texts[c.i]; c._t = t ? norm(t.join(' ')) : ''; });
    state.textReady = true;
  }
  async function textOf(id) {
    if (state.texts[id]) return state.texts[id];
    const s = id % state.meta.shards;
    const p = await fetch(O.asset('data/text-' + String(s).padStart(2, '0') + '.json')).then((r) => r.json());
    Object.assign(state.texts, p);
    return state.texts[id] || [''];
  }

  async function runSearch() {
    if (!state.cards.length) return;
    const words = els.q.value.split(/[\s　]+/).map(norm).filter(Boolean);
    const scope = document.querySelector('input[name=scope]:checked').value;
    if (words.length && scope === 'text') await ensureTexts();
    const mtAnd = document.querySelector('input[name=mtmode]:checked').value === 'and';
    let mtMask = 0; sel.mt.forEach((i) => (mtMask |= 1 << i));
    let arMask = 0; sel.arrows.forEach((i) => (arMask |= 1 << i));
    const lvMin = num('lv-min'), lvMax = num('lv-max'), lkMin = num('lk-min'), lkMax = num('lk-max'), scMin = num('sc-min'), scMax = num('sc-max');
    const atkMin = num('atk-min'), atkMax = num('atk-max'), defMin = num('def-min'), defMax = num('def-max');
    const monsterOnly = sel.attr.size || sel.race.size || mtMask || lvMin != null || lvMax != null || lkMin != null || lkMax != null || arMask || scMin != null || scMax != null || atkMin != null || atkMax != null || defMin != null || defMax != null;
    const stOnly = sel.st.size > 0;
    const inRange = (v, a, b) => v != null && (a == null || v >= a) && (b == null || v <= b);
    const out = state.cards.filter((c) => {
      if (sel.cat.size && !sel.cat.has(c.c)) return false;
      if (c.c === 'm') {
        if (stOnly && !monsterOnly) return false;
        if (sel.attr.size && !sel.attr.has(c.a)) return false;
        if (sel.race.size && !sel.race.has(c.ra)) return false;
        if (mtMask) { const t = c.t || 0; if (mtAnd ? (t & mtMask) !== mtMask : !(t & mtMask)) return false; }
        if ((lvMin != null || lvMax != null) && !inRange(c.lv != null ? c.lv : c.rk, lvMin, lvMax)) return false;
        if ((lkMin != null || lkMax != null) && !inRange(c.lk, lkMin, lkMax)) return false;
        if (arMask && ((c.mk || 0) & arMask) !== arMask) return false;
        if ((scMin != null || scMax != null) && !inRange(c.sc, scMin, scMax)) return false;
        if ((atkMin != null || atkMax != null) && !inRange(c.atk, atkMin, atkMax)) return false;
        if ((defMin != null || defMax != null) && !inRange(c.def, defMin, defMax)) return false;
      } else {
        if (monsterOnly && !stOnly) return false;
        if (sel.st.size) {
          // 魔法：通常/速攻/永続/装備/フィールド/儀式、罠：通常/永続/カウンター
          if (!sel.st.has(c.p || 0)) return false;
        }
      }
      for (const w of words) { if (!c._n.includes(w) && !(scope === 'text' && c._t && c._t.includes(w))) return false; }
      return true;
    });
    sortList(out, els.sort.value);
    // 名前順のときは、キーワードにぴったり合う名前・前方一致を先に出す
    if (words.length && (els.sort.value === 'kana' || els.sort.value === 'pick')) {
      const w0 = words.join('');
      const rank = (c) => { const ks = [norm(c.j), norm(c.e), c.r || '']; return ks.includes(w0) ? 0 : ks.some((k) => k && k.startsWith(w0)) ? 1 : ks.some((k) => k.includes(w0)) ? 2 : 3; };
      out.forEach((c, k) => { c._rk = rank(c); c._ix = k; });
      out.sort((a, b) => a._rk - b._rk || a._ix - b._ix);
    }
    state.list = out; state.shown = 0;
    els.results.innerHTML = ''; els.results.scrollLeft = 0;
    els.count.textContent = out.length ? '' : '見つかりませんでした。別の言葉や条件でためしてください。';
    showMore();
  }
  const kanaCmp = new Intl.Collator('ja').compare;
  function sortList(a, key) {
    const v = (c, k) => (k === 'lv' ? (c.lv != null ? c.lv : c.rk != null ? c.rk : c.lk) : c[k]);
    const by = (k, dir) => (x, y) => {
      const a1 = v(x, k), b1 = v(y, k);
      if (a1 == null && b1 == null) return kanaCmp(x._k, y._k);
      if (a1 == null) return 1; if (b1 == null) return -1;
      return (a1 - b1) * dir || kanaCmp(x._k, y._k);
    };
    const pick = (c) => { const k = STARTERS.indexOf(c.i); return k < 0 ? STARTERS.length : k; };
    const f = {
      pick: (x, y) => pick(x) - pick(y) || kanaCmp(x._k, y._k),
      kana: (x, y) => kanaCmp(x._k, y._k), 'kana-d': (x, y) => kanaCmp(y._k, x._k),
      lv: by('lv', 1), 'lv-d': by('lv', -1), atk: by('atk', 1), 'atk-d': by('atk', -1), def: by('def', 1), 'def-d': by('def', -1), id: (x, y) => x.i - y.i,
    }[key] || ((x, y) => kanaCmp(x._k, y._k));
    a.sort(f);
  }
  function thumb(c) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'res'; b.dataset.id = c.i;
    b.innerHTML = '<div class="thumb"></div><div class="nm">' + esc(nameOf(c)) + '</div>';
    const th = b.firstChild;
    if (c.img) { const img = new Image(); img.alt = nameOf(c); img.decoding = 'async'; img.dataset.id = c.i; th.appendChild(img); lazyImg(img, imgUrl(c.i)); }
    else th.appendChild(fallbackEl(c));
    b.addEventListener('click', () => onCard(c.i));
    mark(b);
    return b;
  }
  function mark(b) { const id = +b.dataset.id, on = state.slots.includes(id); b.classList.toggle('in', on); b.classList.toggle('held', id === state.hand); b.setAttribute('aria-pressed', String(id === state.hand)); }
  function showMore() {
    const frag = document.createDocumentFragment();
    const end = Math.min(state.list.length, state.shown + PAGE);
    for (let k = state.shown; k < end; k++) frag.appendChild(thumb(state.list[k]));
    els.results.appendChild(frag);
    state.shown = end;
    els.more.hidden = state.shown >= state.list.length;
  }
  els.more.addEventListener('click', showMore);
  els.results.addEventListener('scroll', () => { const r = els.results; if (tray.matches && state.shown < state.list.length && r.scrollLeft + r.clientWidth > r.scrollWidth - 500) showMore(); }, { passive: true });
  tray.addEventListener('change', () => { watchThumbs(); runSearch(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((ents) => { if (!tray.matches && ents.some((e) => e.isIntersecting) && state.shown < state.list.length && queue.length < 20) showMore(); }, { rootMargin: '400px' }).observe(els.sentinel);
  }

  // ---- 詳細 ----
  async function openDetail(id) {
    const c = state.byId.get(id); if (!c) return;
    state.detailId = id;
    O.audio.play('pop');
    const big = c.img ? '<img alt="' + esc(nameOf(c)) + '" src="' + imgUrl(c.i, true) + '">' : '';
    const tags = [CAT_JA[c.c]];
    if (c.c === 'm') {
      if (c.a >= 0) tags.push(ATTR_JA[c.a] + '属性');
      tags.push(kindLine(c));
      if (c.lk != null) tags.push('LINK-' + c.lk + ' ' + ARROW_CH.filter((_, i) => (c.mk || 0) & (1 << i)).join(''));
      else if (c.rk != null) tags.push('ランク' + c.rk); else if (c.lv != null) tags.push('レベル' + c.lv);
      if (c.sc != null) tags.push('スケール' + c.sc);
      tags.push('ATK/' + (c.atk == null ? '?' : c.atk) + (c.lk == null ? '　DEF/' + (c.def == null ? '?' : c.def) : ''));
    } else tags.push(ST_JA[c.p || 0] + (c.c === 's' ? '魔法' : '罠'));
    els.detailBody.innerHTML = '<div class="big">' + big + '</div><div><h3>' + esc(nameOf(c)) + '</h3><p class="en">パスワード ' + String(c.i).padStart(8, '0') + '</p>' +
      '<div class="tags">' + tags.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div><div class="txt">読み込み中…</div></div>';
    if (!c.img) els.detailBody.querySelector('.big').appendChild(fallbackEl(c));
    const imgEl = els.detailBody.querySelector('.big img');
    if (imgEl) imgEl.onerror = () => imgEl.replaceWith(fallbackEl(c));
    els.put.textContent = state.slots.indexOf(id) >= 0 ? 'もう入っています（' + (state.slots.indexOf(id) + 1) + '枚目）' : (state.target + 1) + '枚目のマスに入れる';
    if (!els.detail.open) { if (els.detail.showModal) els.detail.showModal(); else els.detail.setAttribute('open', ''); }
    const t = await textOf(id);
    if (state.detailId !== id) return;
    const box = els.detailBody.querySelector('.txt');
    box.innerHTML = (t[1] ? '<b>【ペンデュラム効果】</b>\n' + esc(t[1]) + '\n\n<b>【モンスター効果】</b>\n' : '') + esc(t[0] || '');
  }
  els.put.addEventListener('click', () => {
    const id = state.detailId;
    const at = state.slots.indexOf(id);
    if (at >= 0) { els.detail.close(); return; }
    put(state.target, id);
    els.detail.close();
  });
  els.detail.addEventListener('click', (e) => { if (e.target === els.detail) els.detail.close(); });

  // ---- 9マス ----
  // カードをタップ：先に空きマスを選んであればそこへ入れる。なければ「手に持つ」→ 次にタップしたマスへ入る
  function onCard(id) {
    if (state.aimed && !state.slots.includes(id)) { put(state.target, id); return; }
    state.aimed = false; state.picked = -1; state.hand = state.hand === id ? 0 : id;
    O.audio.play('tap'); renderBoard();
    if (state.hand && tray.matches) showBoard(true);
  }
  // どのマスへでも入れる。もう入っているカードなら、場所を入れ替える
  function place(i, id) {
    const at = state.slots.indexOf(id);
    if (at >= 0 && at !== i) state.slots[at] = state.slots[i];
    put(i, id);
  }
  function renderHand() {
    const c = state.hand && state.byId.get(state.hand), n = state.slots.filter(Boolean).length;
    els.hand.classList.toggle('on', !!c); els.board.classList.toggle('placing', !!c);
    els.handInfo.hidden = els.handCancel.hidden = !c;
    els.handText.textContent = c ? '「' + nameOf(c) + '」を入れるマスをタップ'
      : state.picked >= 0 ? '入れ替えたいマスをタップ'
      : state.aimed ? (state.target + 1) + '枚目に入れるカードをタップ'
      : n === 9 ? '9枚そろいました！ 画像にして残そう'
      : tray.matches ? 'カードを上へスワイプしてマスへ。タップで選んでもOK' : 'カードをつかんで、好きなマスへドラッグ';
    els.results.querySelectorAll('.res').forEach(mark);
  }
  els.handInfo.addEventListener('click', () => { if (state.hand) openDetail(state.hand); });
  els.handCancel.addEventListener('click', () => { state.hand = 0; renderBoard(); });
  function nextEmpty(from) { for (let k = 1; k <= 9; k++) { const j = (from + k) % 9; if (!state.slots[j]) return j; } return from; }
  function put(i, id) {
    state.slots[i] = id; state.picked = -1; state.hand = 0; state.aimed = false;
    O.audio.play('flip');
    renderBoard(i);
    state.target = nextEmpty(i); renderBoard();
    syncUrl();
  }
  function swap(a, b) { const t = state.slots[a]; state.slots[a] = state.slots[b]; state.slots[b] = t; O.audio.play('deal'); syncUrl(); }
  function renderBoard(popAt) {
    if (els.board.children.length !== 9) {
      els.board.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div'); cell.className = 'cell'; cell.tabIndex = 0; cell.dataset.i = i;
        cell.addEventListener('click', (e) => onCell(i, e));
        cell.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCell(i, e); } });
        els.board.appendChild(cell);
      }
    }
    for (let i = 0; i < 9; i++) {
      const cell = els.board.children[i], id = state.slots[i], c = id && state.byId.get(id);
      cell.classList.toggle('target', i === state.target && !c);
      cell.classList.toggle('picked', i === state.picked);
      cell.classList.toggle('filled', !!c);
      if (cell.dataset.id !== String(id || 0)) {
        cell.dataset.id = String(id || 0);
        cell.innerHTML = '';
        if (c) {
          if (c.img) { const img = new Image(); img.alt = nameOf(c); img.src = imgUrl(c.i, true); img.onerror = () => img.replaceWith(fallbackEl(c)); cell.appendChild(img); }
          else cell.appendChild(fallbackEl(c));
          const tools = document.createElement('div'); tools.className = 'tools';
          tools.innerHTML = '<button type="button" data-a="i" aria-label="詳細">i</button><button type="button" class="del" data-a="d" aria-label="外す">✕</button>';
          tools.addEventListener('click', (e) => {
            const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
            const a = b.dataset.a;
            if (a === 'd') { state.slots[i] = 0; state.picked = -1; state.target = i; O.audio.play('whoosh'); syncUrl(); }
            else if (a === 'i') { openDetail(c.i); return; }
            renderBoard();
          });
          cell.appendChild(tools);
          cell.setAttribute('aria-label', (i + 1) + '枚目：' + nameOf(c));
          if (popAt === i) { cell.classList.remove('pop'); void cell.offsetWidth; cell.classList.add('pop'); }
        } else {
          cell.innerHTML = '<div class="plus">＋<small>' + (i + 1) + '枚目</small></div>';
          cell.setAttribute('aria-label', (i + 1) + '枚目：空き');
        }
      }
    }
    renderHand();
  }
  function onCell(i, e) {
    if (e.target.closest && e.target.closest('.tools')) return;
    O.audio.play('tap');
    if (state.hand) { place(i, state.hand); return; }
    if (state.picked >= 0 && state.picked !== i) { swap(state.picked, i); state.picked = -1; renderBoard(); return; }
    if (state.slots[i]) { state.aimed = false; state.picked = state.picked === i ? -1 : i; renderBoard(); return; }
    state.picked = -1; state.aimed = !(state.aimed && state.target === i); state.target = i; renderBoard();
  }
  // ---- ドラッグ＆ドロップ：検索結果からマスへ／マスどうしで入れ替え／マスの外へ出して外す。タップでの操作もそのまま使える ----
  if (O.drag9) O.drag9.attach({
    board: els.board, cellSel: '.cell', pools: [els.results], poolSel: '.res', removable: true,
    visualSel: 'img, .fb, .thumb',
    idOf: (el) => +el.dataset.id || 0,
    canDrag: (el, kind) => (kind === 'slot' ? !!state.slots[+el.dataset.i] : true),
    onStart: () => { state.hand = 0; state.picked = -1; state.aimed = false; renderBoard(); if (tray.matches) { els.q.blur(); showBoard(false); } },
    flickTo: () => (state.slots[state.target] ? -1 : state.target),
    drop: (d) => {
      state.picked = -1;
      if (d.kind === 'pool') { place(d.to, d.id); return; }
      if (d.to < 0) { state.slots[d.from] = 0; state.target = d.from; O.audio.play('whoosh'); syncUrl(); renderBoard(); O.ui.toast((d.from + 1) + '枚目を外しました'); return; }
      swap(d.from, d.to); renderBoard(d.to);
    },
  });
  els.clear.addEventListener('click', () => { if (!state.slots.some(Boolean)) return; if (!confirm('9マスのカードをぜんぶ外しますか？')) return; state.slots = Array(9).fill(0); state.target = 0; state.picked = -1; state.hand = 0; state.aimed = false; renderBoard(); syncUrl(); });

  const who = () => els.name.value.trim() || '私';
  function updateTitle() { els.title.textContent = who() + 'を構成する9枚'; }
  els.name.addEventListener('input', () => { updateTitle(); syncUrl(); });
  function query() { const q = new URLSearchParams(); if (els.name.value.trim()) q.set('name', els.name.value.trim()); q.set('c', state.slots.join('.')); return q.toString(); }
  function syncUrl() { history.replaceState(null, '', '?' + query()); }

  // ---- 画像の書き出し ----
  function loadImage(src) { return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }
  function wrap(ctx, text, maxW) { const out = []; let line = ''; for (const ch of String(text)) { if (ch === '\n' || ctx.measureText(line + ch).width > maxW) { out.push(line); line = ch === '\n' ? '' : ch; } else line += ch; } out.push(line); return out; }
  function drawFallback(ctx, c, x, y, w, h) {
    const [a, b] = frameColors(c);
    const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h); g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.textAlign = 'left';
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffffffcc'; ctx.fillRect(x + w * 0.06, y + h * 0.04, w * 0.88, h * 0.09);
    ctx.fillStyle = '#111'; ctx.font = '900 ' + Math.round(w * 0.07) + 'px "Noto Serif CJK JP", serif'; ctx.textBaseline = 'middle';
    ctx.fillText(nameOf(c), x + w * 0.09, y + h * 0.085, w * 0.82);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + w * 0.1, y + h * 0.17, w * 0.8, h * 0.5);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '700 ' + Math.round(w * 0.06) + 'px "Noto Sans CJK JP", sans-serif';
    ctx.fillText(kindLine(c), x + w / 2, y + h * 0.4, w * 0.76); ctx.fillText('（画像なし）', x + w / 2, y + h * 0.48);
    ctx.textAlign = 'left'; ctx.fillStyle = '#f5eedb'; ctx.fillRect(x + w * 0.06, y + h * 0.71, w * 0.88, h * 0.24);
    ctx.fillStyle = '#111'; ctx.font = '400 ' + Math.round(w * 0.05) + 'px "Noto Sans CJK JP", sans-serif';
    ctx.fillText(statLine(c), x + w * 0.09, y + h * 0.76, w * 0.82);
  }
  async function makeCanvas() {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const cw = 421, ch = 614, gap = 22, pad = 48, titleH = 120, foot = 92;
    const W = pad * 2 + cw * 3 + gap * 2, H = pad + titleH + ch * 3 + gap * 2 + foot;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#1b1036'); bg.addColorStop(0.5, '#2a1450'); bg.addColorStop(1, '#0d0a1f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (let k = 0; k < 140; k++) { ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.35 + 0.05) + ')'; ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.8 + 0.4, 0, 6.283); ctx.fill(); }
    const title = who() + 'を構成する9枚';
    let size = 64; ctx.font = '900 ' + size + 'px "Noto Serif CJK JP", serif';
    while (ctx.measureText(title).width > W - pad * 2 && size > 20) { size -= 2; ctx.font = '900 ' + size + 'px "Noto Serif CJK JP", serif'; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(title, W / 2, pad + titleH * 0.45 + 4);
    const tg = ctx.createLinearGradient(W * 0.2, 0, W * 0.8, 0); ['#ffe08a', '#ffffff', '#c9a6ff', '#ffe08a'].forEach((c, k) => tg.addColorStop(k / 3, c));
    ctx.fillStyle = tg; ctx.fillText(title, W / 2, pad + titleH * 0.45);
    const imgs = await Promise.all(state.slots.map((id) => { const c = id && state.byId.get(id); return c && c.img ? loadImage(imgUrl(id, true)) : Promise.resolve(null); }));
    state.slots.forEach((id, i) => {
      const x = pad + (i % 3) * (cw + gap), y = pad + titleH + Math.floor(i / 3) * (ch + gap);
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      const c = id && state.byId.get(id);
      if (imgs[i]) ctx.drawImage(imgs[i], x, y, cw, ch);
      else if (c) drawFallback(ctx, c, x, y, cw, ch);
      else { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(x, y, cw, ch); ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, cw - 4, ch - 4); }
      ctx.restore();
    });
    ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.font = '400 19px "Noto Sans CJK JP", sans-serif';
    ctx.fillText('非公式のファンメイドです。', W / 2, H - foot + 34, W - pad * 2);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '400 16px "Noto Sans CJK JP", sans-serif';
    ctx.fillText('画像：百鸽（ygocdb.com）・YGOPRODeck ／ 日本語データ：YAML Yugi ／ ' + SITE.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, H - foot + 62, W - pad * 2);
    return cv;
  }
  const toBlob = (cv) => new Promise((r) => cv.toBlob(r, 'image/png'));
  const fileName = () => 'kousei9_' + who().replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 20) + '.png';
  els.save.addEventListener('click', () => O.ui.busy(els.save, '書き出し中…', async () => {
    if (!state.slots.some(Boolean)) { O.ui.toast('先にカードを入れてください'); return; }
    try {
      const blob = await toBlob(await makeCanvas());
      const a = document.createElement('a'); a.download = fileName(); a.href = URL.createObjectURL(blob); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      O.audio.play('pop'); O.ui.toast('画像を保存しました');
    } catch (err) { console.warn(err); O.ui.toast('画像の書き出しに失敗しました'); }
  }));
  const shareUrl = () => SITE.url + '?' + query();
  function shareText() {
    const names = state.slots.filter(Boolean).map((id) => nameOf(state.byId.get(id)));
    let t = '【' + who() + 'を構成する9枚】';
    const list = names.map((n) => '・' + n).join('\n');
    return t + '\n' + (list.length > 90 ? names.slice(0, 4).map((n) => '・' + n).join('\n') + '\n…ほか' + (names.length - 4) + '枚' : list);
  }
  els.share.addEventListener('click', () => { if (!state.slots.some(Boolean)) { O.ui.toast('先にカードを入れてください'); return; } O.share.openX(shareText(), shareUrl(), ['私を構成する9枚']); });
  els.sheet.addEventListener('click', () => O.ui.busy(els.sheet, '準備中…', async () => {
    if (!state.slots.some(Boolean)) { O.ui.toast('先にカードを入れてください'); return; }
    const blob = await toBlob(await makeCanvas());
    const ok = await O.share.shareImage(blob, fileName(), shareText() + '\n#私を構成する9枚', shareUrl());
    if (!ok) O.share.openX(shareText(), shareUrl(), ['私を構成する9枚']);
  }));

  // ---- データの読み込み ----
  async function init() {
    if (params.get('name')) els.name.value = params.get('name').slice(0, 30);
    updateTitle();
    renderBoard();
    try {
      const d = await fetch(O.asset('data/cards.json')).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
      state.meta = d.meta; state.cards = d.cards;
      d.cards.forEach((c) => {
        state.byId.set(c.i, c);
        c._n = norm(c.j) + '\u0001' + norm(c.e) + '\u0001' + (c.r || '');
        c._k = c.r || norm(c.j || c.e);
      });
      const c = (params.get('c') || '').split('.').map((x) => parseInt(x, 10) || 0).slice(0, 9);
      c.forEach((id, i) => { if (state.byId.has(id)) state.slots[i] = id; });
      state.target = state.slots.indexOf(0) >= 0 ? state.slots.indexOf(0) : 0;
      renderBoard();
      if (params.get('q')) els.q.value = params.get('q');
      runSearch();
    } catch (e) {
      console.error(e);
      els.count.textContent = 'カードデータを読み込めませんでした。時間をおいて再読み込みしてください。';
    }
  }
  init();
  O.app = { state, runSearch, openDetail, put, swap, makeCanvas, shareText, shareUrl, norm, sel };
})();
