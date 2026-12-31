/* =========================================================
   Amplang Sejati — website toko
   Animasi (GSAP + ScrollTrigger + Lenis) · katalog · keranjang
   checkout transfer manual · cek pesanan · ulasan
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rupiah = n => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sign = () => (Math.random() < 0.5 ? -1 : 1);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)');
  gsap.registerPlugin(ScrollTrigger);

  let CAT = { toko: {}, products: [], zones: [] };   // diisi dari backend
  // ---- Pre-Order: stok siap kirim kurang → boleh pesan bila produk membuka PO ----
  const poOpen = p => !!(p && p.preorder && (p.po_sisa == null || p.po_sisa > 0));
  const maxQty = p => !p ? 0 : Math.min(99, Math.max(p.stok, poOpen(p) ? (p.po_sisa == null ? 99 : p.po_sisa) : 0));
  const isPO = (p, q) => !!p && q > p.stok && poOpen(p);
  const WA_IC = '<img class="wa-ic" src="assets/img/whatsapp.webp" alt="" width="22" height="22">';
  const waUrl = (num, text) => `https://wa.me/${num || CAT.toko.wa || ''}${text ? '?text=' + encodeURIComponent(text) : ''}`;

  /* ---------------- mode demo ---------------- */
  if (API.demo) {
    const bar = $('#demoBar'); bar.hidden = false;
    document.body.classList.add('has-demo');
    const setH = () => document.documentElement.style.setProperty('--demo-h', bar.offsetHeight + 'px');
    setH(); addEventListener('resize', setH);
  }

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (!REDUCE && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const navH = () => $('#nav').offsetHeight;
  function scrollToTarget(id) {
    const target = id === '#beranda' ? 0 : $(id);
    if (target === null) return;
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -navH() + 1, duration: 1.4 });
    else if (target === 0) scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1) { e.preventDefault(); closeMenu(); closeDrawer(); scrollToTarget(a.getAttribute('href')); return; }
    const o = e.target.closest('[data-open]');
    if (o) { closeMenu(); closeDrawer(); if (o.dataset.open === 'track') openTrack(); if (o.dataset.open === 'review') openReview(); }
  });

  /* ---------------- navigasi ---------------- */
  const nav = $('#nav'), navLinks = $('#navLinks'), menuBtn = $('#menuBtn');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  menuBtn.addEventListener('click', () => { const o = navLinks.classList.toggle('is-open'); menuBtn.setAttribute('aria-expanded', String(o)); });
  function closeMenu() { navLinks.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  $$('a', navLinks).forEach(a => {
    const sec = $(a.getAttribute('href'));
    if (sec) ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onToggle: s => a.classList.toggle('is-active', s.isActive) });
  });
  ScrollTrigger.create({ trigger: '#tentang', start: () => 'top ' + navH(), end: () => 'bottom ' + navH(), onToggle: s => nav.classList.toggle('is-dark', s.isActive) });

  /* ---------------- hero: kemasan + partikel amplang (seperti GIF) ---------------- */
  const hero = $('.hero'), heroImg = $('#heroPack img');
  const ATLAS = {"k1b0":[0,0,248,86],"k1b1":[250,0,260,98],"k1b2":[512,0,278,116],"k1b3":[0,118,308,146],"k2b0":[310,118,248,97],"k2b1":[560,118,260,109],"k2b2":[0,266,278,127],"k2b3":[280,266,308,157],"k3b0":[590,266,248,95],"k3b1":[0,425,260,107],"k3b2":[262,425,278,125],"k3b3":[542,425,308,155],"k4b0":[0,582,248,84],"k4b1":[250,582,260,96],"k4b2":[512,582,278,114],"k4b3":[0,698,308,144],"k5b0":[310,698,248,103],"k5b1":[560,698,260,115],"k5b2":[0,844,278,133],"k5b3":[280,844,308,163],"k6b0":[590,844,248,112],"k6b1":[0,1009,260,124],"k6b2":[262,1009,278,142],"k6b3":[542,1009,308,172],"c1b0":[852,1009,49,54],"c1b1":[903,1009,63,68],"c2b0":[968,1009,53,54],"c2b1":[0,1183,67,68],"c3b0":[69,1183,54,40],"c3b1":[125,1183,68,54],"c4b0":[195,1183,53,54],"c4b1":[250,1183,67,68],"c5b0":[319,1183,49,54],"c5b1":[370,1183,63,68],"c6b0":[435,1183,50,54],"c6b1":[487,1183,64,68],"c7b0":[553,1183,52,54],"c7b1":[607,1183,66,68],"c8b0":[675,1183,54,46],"c8b1":[731,1183,68,60],"c9b0":[801,1183,54,53],"c9b1":[857,1183,68,67],"c10b0":[927,1183,54,53],"c10b1":[0,1253,68,67],"c11b0":[70,1253,54,50],"c11b1":[126,1253,68,64],"c12b0":[196,1253,41,54],"c12b1":[239,1253,55,68],"c13b0":[296,1253,49,54],"c13b1":[347,1253,63,68],"c14b0":[412,1253,47,54],"c14b1":[461,1253,61,68]};
  const sheet = new Image(); sheet.decoding = 'async'; sheet.src = 'assets/img/partikel.webp';
  const cvs = { back: $('#fxBack'), front: $('#fxFront') };
  const ctx = { back: cvs.back.getContext('2d'), front: cvs.front.getContext('2d') };
  const dim = { back: { w: 0, h: 0 }, front: { w: 0, h: 0 } };
  const parts = [], mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let dpr = 1, heroOn = true, clock = 0, nextBurst = 0.9, lastBurst = -99;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  function sizeFx() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ['back', 'front'].forEach(k => {
      const c = cvs[k], w = c.clientWidth, h = c.clientHeight;
      dim[k].w = w; dim[k].h = h;
      c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
    });
    if (REDUCE) staticFrame();
  }
  // posisi kemasan di dalam tiap kanvas (kanvas bergerak beda kecepatan saat scroll → efek kedalaman)
  function bagIn(k) {
    const b = heroImg.getBoundingClientRect(), r = cvs[k].getBoundingClientRect();
    return { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
  }
  function spawn(type, layer, B, power) {
    const ang = rand(0, Math.PI * 2), ex = Math.cos(ang), ey = Math.sin(ang);
    const front = layer === 'front', stick = type === 'k', k = B.w / 340;
    const r0 = front ? rand(0.42, 0.56) : rand(0.2, 0.45);
    const sp = (stick ? rand(150, 430) : rand(110, 520)) * k * power;
    parts.push({
      layer, t: type, id: stick ? 1 + (Math.random() * 6 | 0) : 1 + (Math.random() * 14 | 0),
      s: stick ? rand(0.78, 1.12) * B.w / 860 : rand(0.55, 1.4) * B.w / 1000,
      x: B.x + B.w / 2 + ex * B.w * r0, y: B.y + B.h * 0.48 + ey * B.h * r0 * 0.88,
      vx: ex * sp, vy: ey * sp * 0.85 - rand(20, 110) * k,
      z: front ? rand(0.85, 1.05) : rand(0.72, 0.95), vz: front ? rand(0.2, 1.35) * power : rand(-0.2, 0.02),
      rot: rand(0, Math.PI * 2), vr: rand(-2.6, 2.6), age: 0, life: rand(1.6, 2.8), k
    });
  }
  function addFloaters() {
    const sm = innerWidth < 600;
    const spots = [[-0.78, -0.42, 'k', 'front', 0.95], [0.82, -0.3, 'k', 'front', 1], [-0.86, 0.22, 'k', 'back', 0.75], [0.9, 0.32, 'k', 'front', 0.9],
      [-0.66, -0.7, 'c', 'front', 1], [0.7, -0.66, 'c', 'back', 0.8], [0.74, 0.62, 'c', 'front', 1], [-0.95, 0.55, 'k', 'front', 1.75], [0.6, 0.05, 'c', 'front', 1.1]];
    spots.slice(0, sm ? 6 : 9).forEach(([rx, ry, t, layer, z], i) => parts.push({
      float: true, layer, t, id: t === 'k' ? 1 + (i % 6) : 1 + (i * 3 % 14), rx, ry, z,
      s: t === 'k' ? rand(0.75, 0.95) / 860 : rand(0.9, 1.3) / 1000, amp: rand(0.025, 0.05), f: rand(0.45, 0.8), ph: rand(0, 6.28),
      rot: rand(-1.2, 1.2), age: 0, life: Infinity, k: 1
    }));
  }
  function burst(power) {
    const Bb = bagIn('back'), Bf = bagIn('front'), sm = innerWidth < 600;
    for (let i = 0; i < (sm ? 8 : 13); i++) spawn('k', 'front', Bf, power);
    for (let i = 0; i < (sm ? 5 : 8); i++) spawn('k', 'back', Bb, power);
    for (let i = 0; i < (sm ? 14 : 24); i++) spawn('c', 'front', Bf, power);
    for (let i = 0; i < (sm ? 9 : 14); i++) spawn('c', 'back', Bb, power);
    // beberapa amplang melesat ke arah kamera: makin besar & makin blur (seperti GIF)
    for (let i = 0; i < (sm ? 2 : 4); i++) {
      spawn('k', 'front', Bf, power);
      const p = parts[parts.length - 1];
      p.vz = rand(1.5, 2.4) * power; p.life = rand(1.3, 1.9); p.vy += rand(40, 120) * p.k;
    }
    if (!REDUCE) gsap.timeline().to('#heroJig', { scaleX: 1.03, scaleY: 0.97, duration: 0.09, ease: 'power2.out' })
      .to('#heroJig', { scaleX: 0.985, scaleY: 1.025, duration: 0.12, ease: 'power2.out' })
      .to('#heroJig', { scaleX: 1, scaleY: 1, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
  }
  function step(dt) {
    const drag = Math.pow(0.5, dt);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.float) continue;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      p.vx *= drag; p.vy = p.vy * drag + 95 * p.k * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.z = Math.min(3.3, Math.max(0.45, p.z + p.vz * dt));
      p.rot += p.vr * dt;
    }
  }
  function draw(layer) {
    const c = ctx[layer], W = dim[layer].w, H = dim[layer].h;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (!sheet.complete || !W) return;
    const B = bagIn(layer), cx = B.x + B.w / 2, cy = B.y + B.h / 2;
    const mL = W * (innerWidth < 861 ? 0.1 : 0.32), mE = Math.min(W, H) * 0.1;
    const list = parts.filter(p => p.layer === layer).sort((a, b) => a.z - b.z);
    for (const p of list) {
      const d = Math.abs(p.z - 1);
      const lv = p.t === 'k' ? (d < 0.18 ? 0 : d < 0.5 ? 1 : d < 1.1 ? 2 : 3) : (d < 0.6 ? 0 : 1);
      const tile = ATLAS[p.t + p.id + 'b' + lv]; if (!tile) continue;
      const scl = p.float ? p.s * B.w : p.s, sc = scl * p.z, w = tile[2] * sc, h = tile[3] * sc;
      let px, py, rot = p.rot;
      if (p.float) {
        px = cx + p.rx * B.w + Math.sin(clock * p.f + p.ph) * p.amp * B.w + mouse.x * 22 * (p.z - 0.7);
        py = cy + p.ry * B.h + Math.cos(clock * p.f * 0.8 + p.ph) * p.amp * B.h + mouse.y * 14 * (p.z - 0.7);
        rot = p.rot + Math.sin(clock * p.f * 0.6 + p.ph) * 0.3;
      } else {
        const spread = (p.z - 1) * 0.35;
        px = p.x + (p.x - cx) * spread + mouse.x * 22 * (p.z - 0.7);
        py = p.y + (p.y - cy) * spread + mouse.y * 14 * (p.z - 0.7);
      }
      const half = Math.max(w, h) / 2;
      const edge = Math.min((px - half) / mL, (W - px - half) / mE, (py - half) / mE, (H - py - half) / mE);
      const life = p.float ? smooth(p.age / 1.2) : smooth(p.age / 0.14) * smooth((p.life - p.age) / (p.life * 0.4));
      const a = life * smooth(edge) * (layer === 'back' ? 0.92 : 1);
      if (a <= 0.01) continue;
      const co = Math.cos(rot) * dpr, si = Math.sin(rot) * dpr;
      c.globalAlpha = a;
      c.setTransform(co, si, -si, co, px * dpr, py * dpr);
      c.drawImage(sheet, tile[0], tile[1], tile[2], tile[3], -w / 2, -h / 2, w, h);
    }
    c.globalAlpha = 1;
  }
  function tick(time, deltaMs) {
    if (!heroOn || document.hidden) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    clock += dt;
    // ledakan hanya sesekali (tiap ±9 dtk), sisanya amplang melayang tenang
    if (clock >= nextBurst) { burst(1); lastBurst = clock; nextBurst = clock + 9; }
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 4); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 4);
    step(dt); draw('back'); draw('front');
  }
  function staticFrame() {     // pengguna "kurangi gerakan": satu bingkai diam
    if (!sheet.complete) { sheet.onload = staticFrame; return; }
    parts.length = 0; addFloaters(); burst(1);
    for (let i = 0; i < 40; i++) step(0.018);
    draw('back'); draw('front');
  }
  sizeFx();
  if ('ResizeObserver' in window) new ResizeObserver(sizeFx).observe($('#heroProduct')); else addEventListener('resize', sizeFx);
  if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => {
    const was = heroOn; heroOn = en.isIntersecting; hero.classList.toggle('is-paused', !heroOn);
    if (heroOn && !was && clock - lastBurst > 4) nextBurst = clock + 0.5;     // kembali ke hero → satu ledakan sambutan
  }).observe(hero);
  if (!REDUCE) {
    addFloaters();
    const poke = power => { if (clock - lastBurst > 2.2) { burst(power); lastBurst = clock; nextBurst = clock + 9; } };
    heroImg.addEventListener('pointerenter', () => poke(0.8));
    heroImg.addEventListener('click', () => poke(1));
  }

  if (!REDUCE) {
    gsap.ticker.add(tick);
    gsap.timeline({ delay: 0.1 })
      .from('.hero__title .ln>span', { yPercent: 115, duration: 1.5, ease: 'expo.out', stagger: 0.09 })
      .from('[data-hero]', { y: 28, autoAlpha: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1 }, 0.3)
      .from(['.hero__float img', '.hero__sheen'], { y: 90, scale: 0.88, autoAlpha: 0, duration: 1.8, ease: 'expo.out' }, 0.05)
      .from('.hero__spot', { scale: 0.5, autoAlpha: 0, duration: 2.2, ease: 'expo.out' }, 0);
    const hs = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('#heroCopy', { y: -150, autoAlpha: 0, ease: 'none', scrollTrigger: { ...hs, end: '75% top' } });
    gsap.to('#heroPack', { y: () => innerHeight * 0.2, scale: 1.06, ease: 'none', scrollTrigger: hs });
    gsap.to('#fxBack', { y: () => innerHeight * 0.3, ease: 'none', scrollTrigger: hs });     // lapisan jauh: lebih lambat
    gsap.to('#fxFront', { y: () => innerHeight * 0.05, ease: 'none', scrollTrigger: hs });   // lapisan dekat: lebih cepat
    gsap.to(['#fxBack', '#fxFront', '#heroPack'], { autoAlpha: 0, ease: 'none', scrollTrigger: { ...hs, start: () => (innerWidth < 861 ? '52% top' : '18% top'), end: () => (innerWidth < 861 ? '96% top' : '78% top'), invalidateOnRefresh: true } });
    gsap.to('.hero__spot', { y: () => innerHeight * 0.2, scale: 1.25, ease: 'none', scrollTrigger: hs });
    gsap.to('.hero__light', { y: () => innerHeight * 0.4, ease: 'none', scrollTrigger: hs });
    if (FINE.matches) {
      const tilt = $('#heroTilt');
      const qx = gsap.quickTo(tilt, 'x', { duration: 1.2, ease: 'power3' }), qy = gsap.quickTo(tilt, 'y', { duration: 1.2, ease: 'power3' }), qr = gsap.quickTo(tilt, 'rotation', { duration: 1.2, ease: 'power3' });
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        qx(nx * 22); qy(ny * 14); qr(nx * 3); mouse.tx = nx; mouse.ty = ny;
      });
      hero.addEventListener('pointerleave', () => { qx(0); qy(0); qr(0); mouse.tx = 0; mouse.ty = 0; });
    }
  }

  /* ---------------- reveal ---------------- */
  function splitWords(el) {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.textContent = part; w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
  }
  /* =========================================================
     REVEAL PREMIUM — IntersectionObserver + GSAP
     • elemen masuk saat terlihat, keluar (disembunyikan) saat lewat layar
     • berjalan lagi setiap kali discroll naik maupun turun
     • arah sadar-scroll: dari bawah saat turun, dari atas saat naik
     • hanya transform & opacity → ringan, tidak mengubah layout
     ========================================================= */
  const Reveal = (() => {
    const REC = new Map(), K = () => (innerWidth < 861 ? 0.6 : 1);
    const list = t => { const r = typeof t === 'function' ? t() : t; return (typeof r === 'string' ? $$(r) : r instanceof Element ? [r] : Array.from(r || [])).filter(Boolean); };
    const fromVars = (f, dir) => {
      const o = { ...f }, k = K();
      if (o.y != null) o.y = o.y * k * (dir < 0 ? -0.6 : 1);
      if (o.x != null) o.x = o.x * k;
      if (o.yPercent != null && dir < 0) o.yPercent = -o.yPercent;
      return o;
    };
    const toVars = f => { const o = {}; Object.keys(f).forEach(k => (o[k] = k === 'autoAlpha' || k === 'opacity' || k === 'scale' ? 1 : 0)); return o; };
    function hide(rec, dir) { rec.tl && rec.tl.kill(); rec.steps.forEach(st => { const t = list(st.t); if (t.length) gsap.set(t, fromVars(st.from, dir)); }); }
    function play(rec, dir) {
      rec.tl && rec.tl.kill();
      const tl = gsap.timeline(); rec.tl = tl;
      rec.steps.forEach(st => {
        const t = list(st.t); if (!t.length) return;
        tl.fromTo(t, fromVars(st.from, dir), { ...toVars(st.from), duration: st.dur || 1, ease: st.ease || 'power3.out', stagger: st.stagger || 0, overwrite: 'auto' }, st.at || 0);
      });
    }
    const dirOf = en => (en.boundingClientRect.top < (en.rootBounds ? en.rootBounds.top : 0) ? -1 : 1);
    const ioIn = new IntersectionObserver(es => es.forEach(en => {
      const rec = REC.get(en.target); if (rec && en.isIntersecting && !rec.on) { rec.on = true; play(rec, dirOf(en)); }
    }), { rootMargin: '0px 0px -8% 0px' });
    const ioOut = new IntersectionObserver(es => es.forEach(en => {
      const rec = REC.get(en.target); if (rec && !en.isIntersecting && rec.on) { rec.on = false; hide(rec, dirOf(en)); }
    }), { rootMargin: '40px 0px' });
    return {
      add(el, steps) {
        if (!el || REDUCE) return;
        const old = REC.get(el); if (old) { old.tl && old.tl.kill(); ioIn.unobserve(el); ioOut.unobserve(el); }
        const rec = { steps, on: false }; REC.set(el, rec); hide(rec, 1);
        ioIn.observe(el); ioOut.observe(el);
      }
    };
  })();
  const words = h => () => $$('.w>span', h);

  if (!REDUCE) {
    $$('.split').forEach(splitWords);
    // 1. Judul & teks: fade in + slide up bertahap (judul per kata, lalu paragraf)
    $$('.head').forEach(h => {
      let at = 0;
      Reveal.add(h, [...h.children].map(c => {
        const step = c.classList.contains('split')
          ? { t: words(c), from: { yPercent: 110 }, dur: 1.15, ease: 'expo.out', stagger: 0.05, at }
          : { t: c, from: { autoAlpha: 0, y: 26 }, dur: 0.95, at };
        at += c.classList.contains('split') ? 0.22 : 0.12;
        return step;
      }));
    });
    // 2. Kartu produk: kartu naik pelan, kemasan zoom perlahan (proporsi tetap)
    Reveal.add($('.sc'), [
      { t: '.sc', from: { autoAlpha: 0, y: 60 }, dur: 1.1, ease: 'power3.out' },
      { t: '#product', from: { autoAlpha: 0, scale: 0.86 }, dur: 1.5, ease: 'expo.out', at: 0.18 },
      { t: '#luRow', from: { autoAlpha: 0 }, dur: 1.2, ease: 'power2.out', at: 0.5 }
    ]);
    // 4. Tentang kami: gambar dari kiri, judul & deskripsi dari kanan, keunggulan satu per satu
    const copy = $('.story__copy'), sh = $('h2', copy);
    Reveal.add($('#storyMedia'), [{ t: '#storyMedia', from: { autoAlpha: 0, x: -90, scale: 0.96 }, dur: 1.4, ease: 'expo.out' }]);
    Reveal.add(copy, [
      { t: $('.eyebrow', copy), from: { autoAlpha: 0, x: 60 }, dur: 1 },
      { t: sh, from: { autoAlpha: 0, x: 60 }, dur: 1.1, ease: 'expo.out', at: 0.08 },
      { t: words(sh), from: { yPercent: 110 }, dur: 1.15, ease: 'expo.out', stagger: 0.05, at: 0.08 },
      { t: () => $$(':scope > p', copy), from: { autoAlpha: 0, x: 60 }, dur: 1, stagger: 0.14, at: 0.3 }
    ]);
    Reveal.add($('.story__pts'), [{ t: () => $$('.story__pts > li'), from: { autoAlpha: 0, x: 50, y: 14 }, dur: 0.9, stagger: 0.14 }]);
    // 3. Kartu: stagger reveal ±130 ms, opacity + translateY, tanpa memantul
    Reveal.add($('.flow__list'), [{ t: () => $$('.fstep'), from: { autoAlpha: 0, y: 46 }, dur: 1, stagger: 0.13 }]);
    Reveal.add($('.flow__cta'), [{ t: () => $$('.flow__cta > *'), from: { autoAlpha: 0, y: 24 }, dur: 0.9, stagger: 0.12 }]);
    Reveal.add($('.testi__cta'), [{ t: '.testi__cta > *', from: { autoAlpha: 0, y: 24 }, dur: 0.9 }]);
    // footer
    const fc = $('.foot__cta');
    Reveal.add(fc, [
      { t: words($('h2', fc)), from: { yPercent: 110 }, dur: 1.15, ease: 'expo.out', stagger: 0.05 },
      { t: $('.btn', fc), from: { autoAlpha: 0, scale: 0.9 }, dur: 0.9, at: 0.25 }   // tombol magnetik: tanpa geser-y agar tidak bentrok
    ]);
    Reveal.add($('.foot__grid'), [{ t: () => $$('.foot__grid > div'), from: { autoAlpha: 0, y: 30 }, dur: 0.95, stagger: 0.12 }]);

    const PX = () => (innerWidth < 861 ? 0.5 : 1);
    $$('[data-speed]').forEach(el => {
      const sp = +el.dataset.speed, d = () => (sp - 1) * 260 * PX();
      gsap.fromTo(el, { y: () => d() }, { y: () => -d(), ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true } });
    });
    const mm = gsap.matchMedia();
    // Parallax "Cara pesan" & "Tanya jawab" (memakai yPercent / anak elemen agar tidak bentrok dengan animasi reveal yang memakai y)
    const scrubIn = (trigger) => ({ trigger, start: 'top bottom', end: 'bottom top', scrub: 0.7, invalidateOnRefresh: true });
    mm.add('(min-width: 1025px)', () => {
      // kartu ganjil & genap bergerak beda kecepatan → kesan berlapis
      $$('.fstep').forEach((el, i) => gsap.fromTo(el, { yPercent: i % 2 ? 9 : 2 }, { yPercent: i % 2 ? -9 : -2, ease: 'none', scrollTrigger: scrubIn('#flow') }));
      // isi ilustrasi tiap kartu: lapisan depan bergerak lebih jauh dari lapisan belakang
      $$('.mock').forEach(m => [...m.children].filter(c => !c.classList.contains('mock__tap')).forEach((c, k) => {
        const a = 8 + k * 5;
        gsap.fromTo(c, { y: a }, { y: -a, ease: 'none', scrollTrigger: scrubIn(m) });
      }));
    });
    mm.add('(max-width: 1024px)', () => {
      gsap.fromTo('#flow', { yPercent: 4 }, { yPercent: -4, ease: 'none', scrollTrigger: scrubIn('#flow') });
    });
    // tanya jawab: tiap baris sedikit lebih cepat dari baris di atasnya (jarak antarbaris "bernapas" saat digulir)
    $$('.faq__item').forEach((el, i) => {
      const a = i * 7 * PX();
      gsap.fromTo(el, { y: a }, { y: -a, ease: 'none', scrollTrigger: scrubIn('.faq__list') });
    });
    Reveal.add($('.faq__list'), [{ t: () => $$('.faq__item'), from: { autoAlpha: 0 }, dur: 0.9, stagger: 0.1 }]);
    gsap.fromTo('#storyMedia img', { scale: 1.06 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#storyMedia', start: 'top bottom', end: 'center center', scrub: 0.6 } });
    const fsteps = $$('.fstep');
    mm.add('(min-width: 1025px)', () => {
      gsap.timeline({ scrollTrigger: { trigger: '#flow', start: 'top 72%', end: 'bottom 62%', scrub: 0.8,
        onUpdate: st => fsteps.forEach((el, i) => el.classList.toggle('is-on', st.progress >= i / 4 + 0.02)) } })
        .fromTo('#flowFill', { scaleX: 0 }, { scaleX: 1, ease: 'none' }, 0)
        .fromTo('#flowDot', { left: '0%' }, { left: '100%', ease: 'none' }, 0);
      return () => fsteps.forEach(el => el.classList.remove('is-on'));
    });
    mm.add('(max-width: 1024px)', () => { fsteps.forEach(el => ScrollTrigger.create({ trigger: el, start: 'top 72%', onEnter: () => el.classList.add('is-on') })); });
    if (FINE.matches) $$('.magnetic').forEach(btn => {
      const qx = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3' }), qy = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3' });
      btn.addEventListener('pointermove', e => { const r = btn.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.35); });
      btn.addEventListener('pointerleave', () => { qx(0); qy(0); });
    });
  } else { $$('.fstep').forEach(el => el.classList.add('is-on')); gsap.set('#flowFill', { scaleX: 1 }); gsap.set('#flowDot', { left: '100%' }); }

  /* =========================================================
     PRODUK — kemasan interaktif (segel terbuka, gerak fisika)
     ========================================================= */
  const stage = $('#stage'), product = $('#product'), pack = $('#pack'), packSize = $('#packSize');
  const packClosed = $('#packImg'), flapL = $('#flapL'), flapR = $('#flapR'), backFilm = $('#packBack');
  const mouth = $('#packMouth'), crinkle = $('#packCrinkle'), shadowWrap = $('#packShadow');
  const layerBack = $('#layerBack'), layerFront = $('#layerFront'), ambient = $('#ambient'), resetBtn = $('#resetBtn');
  const KUE = [1, 2, 3, 4, 5, 6].map(i => `assets/kue/kue-${i}.webp`);
  const MOBILE = matchMedia('(max-width: 700px)').matches || !FINE.matches;

  // Garis segel atas (% tinggi foto). Segel robek bergerigi halus lalu terbelah di tengah → dua sayap plastik.
  const SEAL = 12.5;
  const tearY = i => (SEAL + (Math.sin(i * 2.3) * 0.45 + Math.sin(i * 5.1) * 0.3)).toFixed(2);
  const TEAR = Array.from({ length: 25 }, (_, i) => `${(i * 100 / 24).toFixed(2)}% ${tearY(i)}%`);
  const SEAM = [`50% 0%`, `49.3% ${(SEAL * 0.35).toFixed(2)}%`, `50.5% ${(SEAL * 0.7).toFixed(2)}%`];   // sobekan tengah
  // sisi kiri/kanan/bawah dilebarkan agar bayangan kemasan tidak ikut terpotong
  const BODY_CLIP = `polygon(-40% ${SEAL}%, ${TEAR.join(', ')}, 140% ${SEAL}%, 140% 140%, -40% 140%)`;
  const FLAP_L = `polygon(0% 0%, ${SEAM.join(', ')}, ${TEAR.slice(0, 13).reverse().join(', ')})`;
  const FLAP_R = `polygon(${SEAM.join(', ')}, ${TEAR.slice(12).join(', ')}, 100% 0%)`;
  const BACK_CLIP = `polygon(0% 0%, 100% 0%, 100% ${SEAL + 1.5}%, 0% ${SEAL + 1.5}%)`;
  const clip = (el, c) => { el.style.clipPath = c; el.style.webkitClipPath = c; };
  clip(flapL, FLAP_L); clip(flapR, FLAP_R); clip(backFilm, BACK_CLIP);
  gsap.set(flapL, { transformOrigin: `0% ${SEAL}%`, transformPerspective: 700 });
  gsap.set(flapR, { transformOrigin: `100% ${SEAL}%`, transformPerspective: 700 });
  gsap.set(backFilm, { transformOrigin: `50% ${SEAL}%` });
  gsap.set(shadowWrap, { transformOrigin: '50% 100%' });

  let state = 'idle', tl = null, idleAmb = [], sticks = [], ambs = [], piecesReady = false, idleTweens = [];
  const small = () => stage.clientWidth < 520;
  const SHADOW = 'drop-shadow(0 5px 4px rgba(80,45,15,.22))';
  const counts = () => (small() ? { sticks: 7 } : { sticks: 10 });

  function geom() {
    const s = stage.getBoundingClientRect(), p = pack.getBoundingClientRect();
    // koordinat tanpa geseran parallax (lapisan amplang ikut bergeser bersama kemasan)
    const pw = p.width, ph = p.height, left = p.left - s.left, top = p.top - s.top - (gsap.getProperty(product, 'y') || 0);
    return { W: s.width, H: s.height, pw, ph, left, top, cx: left + pw / 2, bottom: top + ph, mouthY: top + ph * SEAL / 100, floorY: top + ph - pw * 0.03, u: ph / 460 };
  }

  function buildAmbient() { ambient.innerHTML = ''; idleAmb.forEach(t => t.kill()); idleAmb = []; ambs = []; }
  function buildPieces() {
    if (piecesReady) return; piecesReady = true;
    for (let i = 0; i < 10; i++) {
      const img = new Image(); img.decoding = 'async'; img.alt = ''; img.src = KUE[i % KUE.length]; img.className = 'piece'; const p = { el: img }; sticks.push(p);
      gsap.set(img, { xPercent: -50, yPercent: -50, autoAlpha: 0 });
      p.setX = gsap.quickSetter(img, 'x', 'px'); p.setY = gsap.quickSetter(img, 'y', 'px'); p.setR = gsap.quickSetter(img, 'rotation', 'deg'); p.setS = gsap.quickSetter(img, 'scale');
    }
  }
  const attach = (p, front) => { const t = front ? layerFront : layerBack; if (p.el.parentNode !== t) t.appendChild(p.el); };

  /* ---- posisi melayang akhir: busur di sekitar mulut kemasan, berlapis kedalaman ---- */
  function planSticks(g, n) {
    // panjang amplang tumpah ≈ amplang di dalam kemasan (±17% lebar kemasan); yang di depan sedikit lebih besar karena lebih dekat
    const base = g.pw * 0.18, half = g.pw / 2, reach = Math.min(g.W / 2 - base * 0.85, g.pw * 0.95), roomSide = reach - half * 1.02;
    return Array.from({ length: n }, (_, i) => {
      const side = i % 2 ? 1 : -1, z = (i + rand(0.1, 0.9)) / n;      // 0 = jauh (belakang) … 1 = dekat (depan)
      let front = z > 0.42, tx;
      if (!front && roomSide > base * 0.45) tx = g.cx + side * (half * 1.02 + Math.pow(Math.random(), 1.4) * roomSide);
      else { front = true; tx = g.cx + side * (half * 0.1 + Math.pow(Math.random(), 1.2) * (reach - half * 0.1)); }
      const sc = 0.9 + z * 0.25, m = base * sc * 0.5;
      tx = clamp(tx, m, g.W - m);
      const ty = g.floorY + (z - 0.45) * 46 * g.u;                     // lantai: belakang sedikit lebih tinggi, depan lebih rendah
      return { tx, ty, z, front, sc, base, tilt: rand(-18, 18), blur: 0 };
    });
  }

  /* ---- simulasi fisika ringan: gravitasi → pegas lembut ke posisi melayang ---- */
  const sim = { on: false, items: [], t0: 0, last: 0, G: 2400 };
  function simStart() { if (sim.on) return; sim.on = true; sim.last = performance.now(); gsap.ticker.add(simTick); }
  function simStop() { sim.on = false; gsap.ticker.remove(simTick); }
  const nearestFlat = r => Math.round(r / 180) * 180;
  function simTick() {
    const now = performance.now();
    if (stage.classList.contains('st-paused')) { sim.last = now; return; }
    const dt = Math.min(0.033, (now - sim.last) / 1000), t = (now - sim.t0) / 1000, G = sim.G;
    sim.last = now;
    let moving = 0;
    for (const p of sim.items) {
      if (p.off) continue;
      if (t < p.delay) { moving++; continue; }
      const age = t - p.delay;
      if (!p.live) { p.live = true; gsap.set(p.el, { autoAlpha: 1 }); }
      if (!p.rest) {
        moving++;
        if (!p.ground) {
          p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
          if (p.y >= p.ty && p.vy > 0) {                                // menyentuh lantai
            p.y = p.ty;
            if (p.vy > 260 * p.u) { p.vy *= -0.3; p.vx *= 0.45; p.vr = p.vr * 0.45 + (nearestFlat(p.r) + p.tilt - p.r) * 2.2; }
            else { p.vy = 0; p.vx *= 0.5; p.ground = true; p.rT = nearestFlat(p.r) + p.tilt; }
          }
        } else {                                                        // meluncur, berguling pelan lalu rebah
          p.vx *= Math.max(0, 1 - 5.5 * dt); p.x += p.vx * dt;
          p.vr += (14 * (p.rT - p.r) - 7 * p.vr) * dt; p.r += p.vr * dt;
          if (Math.abs(p.vx) < 4 && Math.abs(p.rT - p.r) < 0.6 && Math.abs(p.vr) < 4) { p.rest = true; p.r = p.rT; }
        }
        if (p.front && !p.swapped && p.y < p.swapY) { p.swapped = true; attach(p, true); }
        if (p.front && !p.swapped && p.ground) { p.swapped = true; attach(p, true); }
        p.x = clamp(p.x, p.m, sim.W - p.m);
        const grow = Math.min(1, age / 0.35), s = p.sc * (0.72 + 0.28 * (1 - (1 - grow) * (1 - grow)));
        p.setX(p.x); p.setY(p.y); p.setR(p.r); p.setS(s);
        if (!MOBILE) {
          const v = Math.hypot(p.vx, p.vy), mb = v > 1200 * p.u ? 1.3 : v > 650 * p.u ? 0.6 : 0;
          if (mb !== p.fNow) { p.fNow = mb; p.el.style.filter = (mb ? `blur(${mb}px) ` : '') + SHADOW; }
        }
      }
    }
    if (!moving && sim.items.length) simStop();
  }

  /* ---- getaran + kilau kerutan plastik ---- */
  const setPX = gsap.quickSetter(pack, 'x', 'px'), setPR = gsap.quickSetter(pack, 'rotation', 'deg');
  function shake(T, at, dur, amp) {
    const o = { k: 0 };
    T.to(o, { k: 1, duration: dur, ease: 'none', onUpdate: () => {
      const k = o.k, env = amp * (0.3 + 0.7 * k) * Math.min(1, (1 - k) * 6 + 0.35), ph = k * dur * Math.PI * 2 * 12;
      setPX(env * Math.sin(ph)); setPR(env * 0.32 * Math.sin(ph * 1.27 + 1));
    } }, at);
    T.fromTo(crinkle, { autoAlpha: 0, backgroundPosition: '130% 0%' }, { autoAlpha: 0.9, backgroundPosition: '40% 0%', duration: dur * 0.5, ease: 'sine.inOut' }, at)
     .to(crinkle, { autoAlpha: 0, backgroundPosition: '-30% 0%', duration: dur * 0.5, ease: 'sine.inOut' }, at + dur * 0.5)
     .to(pack, { x: 0, rotation: 0, duration: 0.12, ease: 'power2.out' }, at + dur);
  }
  function tease() {
    if (state !== 'idle' || REDUCE || switching) return;
    const T = gsap.timeline(); shake(T, 0, 0.5, 1.6); T.to(shadowWrap, { scaleX: 0.97, duration: 0.25, yoyo: true, repeat: 1 }, 0);
  }

  function resetScene() {
    if (tl) { tl.kill(); tl = null; }
    simStop(); sim.items = [];
    idleTweens.forEach(t => t.kill()); idleTweens = [];
    const all = sticks.map(p => p.el);
    gsap.killTweensOf([pack, packClosed, flapL, flapR, backFilm, mouth, crinkle, resetBtn, ...all]);
    gsap.set(all, { autoAlpha: 0, filter: 'none' }); all.forEach(el => el.style.filter = 'none');
    gsap.set(pack, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 });
    clip(packClosed, ''); gsap.set([flapL, flapR], { autoAlpha: 0, rotation: 0, rotationY: 0, x: 0, y: 0, clearProps: 'filter' });
    gsap.set(backFilm, { autoAlpha: 0, scaleY: 1, y: 0 }); gsap.set([mouth, crinkle, resetBtn], { autoAlpha: 0 });
    stage.classList.remove('is-busy', 'is-done');
  }
  const FLAP_OPEN = g => [{ rotation: -17, rotationY: -34, x: -g.pw * 0.01, y: 0 }, { rotation: 17, rotationY: 34, x: g.pw * 0.01, y: 0 }];
  function openStatic(g) {
    clip(packClosed, BODY_CLIP);
    const [L, R] = FLAP_OPEN(g);
    gsap.set(flapL, { autoAlpha: 1, ...L, filter: 'brightness(.95) drop-shadow(0 6px 6px rgba(80,45,15,.16))' }); gsap.set(flapR, { autoAlpha: 1, ...R, filter: 'brightness(.95) drop-shadow(0 6px 6px rgba(80,45,15,.16))' });
    gsap.set(backFilm, { autoAlpha: 0.78, scaleY: 1.12, y: -g.ph * 0.008 }); gsap.set(mouth, { autoAlpha: 1 });
  }
  function makeItems(g, settled) {
    const n = counts(), plans = planSticks(g, n.sticks), items = [];
    sim.W = g.W;
    plans.forEach((pl, i) => {
      const s = sticks[i]; attach(s, settled ? pl.front : false);
      s.el.style.width = pl.base + 'px'; s.el.style.zIndex = Math.round(pl.z * 100); s.el.style.filter = SHADOW;
      const x0 = g.cx + rand(-0.14, 0.14) * g.pw, y0 = g.mouthY + rand(16, 36) * g.u;
      const h = rand(70, 190) * g.u, vy = -Math.sqrt(2 * sim.G * h), tUp = -vy / sim.G, tDn = Math.sqrt(2 * Math.max(10, pl.ty - (y0 - h)) / sim.G);
      const it = Object.assign(s, pl, { x: x0, y: y0, vx: (pl.tx - x0) / (tUp + tDn), vy, r: rand(-50, 50), vr: sign() * rand(220, 620), u: g.u,
        m: pl.base * pl.sc * 0.5, delay: i === 0 ? 0 : rand(0.04, 0.5) * (0.4 + i / n.sticks), swapY: g.top + g.ph * 0.02,
        ground: false, rest: false, live: false, off: false, swapped: false, fNow: -1 });
      if (settled) { const r = sign() > 0 ? pl.tilt : 180 + pl.tilt; Object.assign(it, { x: pl.tx, y: pl.ty, vx: 0, vy: 0, r, vr: 0, ground: true, rest: true, rT: r, delay: 0, swapped: true }); }
      items.push(it);
    });
    return items;
  }
  function buildTimeline() {
    const g = geom(), T = gsap.timeline({ onComplete: onOpened });
    sim.G = 2400 * g.u;
    // 1. getaran halus & plastik berkerut
    shake(T, 0, 0.62, 2.2);
    T.to(pack, { scaleX: 0.985, scaleY: 1.012, duration: 0.62, ease: 'sine.in', transformOrigin: '50% 100%' }, 0);
    T.addLabel('open', 0.66); const o = T.labels.open;
    // 2. segel terbelah lalu melipat keluar ke kiri & kanan
    const [L, R] = FLAP_OPEN(g);
    T.add(() => { clip(packClosed, BODY_CLIP); gsap.set([flapL, flapR], { autoAlpha: 1 }); }, o)
     .to(flapL, { rotation: 2.5, y: -g.ph * 0.006, duration: 0.16, ease: 'power1.inOut' }, o)
     .to(flapR, { rotation: -2.5, y: -g.ph * 0.006, duration: 0.16, ease: 'power1.inOut' }, o)
     .to(flapL, { ...L, duration: 1.05, ease: 'back.out(1.25)' }, o + 0.16)
     .to(flapR, { ...R, duration: 1.1, ease: 'back.out(1.2)' }, o + 0.19)
     .to([flapL, flapR], { filter: 'brightness(.95) drop-shadow(0 6px 6px rgba(80,45,15,.16))', duration: 0.8, ease: 'power1.out' }, o + 0.16)
     .fromTo(backFilm, { autoAlpha: 0, scaleY: 1, y: 0 }, { autoAlpha: 0.78, scaleY: 1.12, y: -g.ph * 0.008, duration: 0.9, ease: 'power3.out' }, o + 0.14)
     .fromTo(mouth, { autoAlpha: 0, scaleX: 0.5 }, { autoAlpha: 1, scaleX: 1, duration: 0.7, ease: 'power2.out' }, o + 0.18)
     // plastik mengembang sedikit saat segel lepas, lalu tenang
     .to(pack, { scaleX: 1.03, scaleY: 0.985, duration: 0.16, ease: 'power2.out' }, o + 0.1)
     .to(pack, { scaleX: 1, scaleY: 1, duration: 1.1, ease: 'elastic.out(1, 0.5)' }, o + 0.26)
     .to(shadowWrap, { scaleX: 1.04, duration: 0.16 }, o + 0.1).to(shadowWrap, { scaleX: 1, duration: 0.9, ease: 'power2.out' }, o + 0.26);
    // 3. amplang keluar dengan gravitasi (disimulasikan per kepingan)
    T.add(() => { sim.items = makeItems(g, false); sim.t0 = performance.now(); simStart(); }, o + 0.24);
    T.fromTo(resetBtn, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, o + 2.1);
    T.to({}, { duration: 0.01 }, o + 2.5);
    return T;
  }
  function onOpened() { state = 'done'; stage.classList.remove('is-busy'); stage.classList.add('is-done'); product.setAttribute('aria-label', 'Kemasan terbuka. Klik untuk mengemas ulang.'); }
  function runReduced() {
    const g = geom(); openStatic(g);
    sim.items = makeItems(g, true);
    sim.items.forEach(p => { p.setX(p.x); p.setY(p.y); p.setR(p.r); p.setS(p.sc); gsap.set(p.el, { autoAlpha: 1 }); });
    gsap.to(resetBtn, { autoAlpha: 1, duration: 0.3, onComplete: onOpened });
  }
  function explode() { buildPieces(); resetScene(); state = 'busy'; stage.classList.add('is-busy'); if (REDUCE) { runReduced(); return; } tl = buildTimeline(); }
  function closePack(cb, fast) {
    if (state === 'idle') { cb && cb(); return; }
    state = 'busy'; if (tl) { tl.kill(); tl = null; }
    const g = geom(), k = fast ? 0.6 : 1;
    simStop();
    sim.items.forEach((p, i) => {
      attach(p, false);   // kembali masuk ke dalam kemasan
      gsap.to(p.el, { x: g.cx + rand(-0.12, 0.12) * g.pw, y: g.mouthY + 26 * g.u, rotation: '+=' + rand(-40, 40), scale: p.sc * 0.6, duration: 0.5 * k, delay: i * 0.025 * k, ease: 'power2.in' });
      gsap.to(p.el, { autoAlpha: 0, duration: 0.18 * k, delay: (0.36 + i * 0.025) * k });
    });
    gsap.to(resetBtn, { autoAlpha: 0, duration: 0.2 });
    gsap.to([flapL, flapR], { rotation: 0, rotationY: 0, x: 0, y: 0, filter: 'brightness(1) drop-shadow(0 6px 6px rgba(80,45,15,.16))', duration: 0.55 * k, delay: 0.3 * k, ease: 'power3.inOut' });
    gsap.to(backFilm, { scaleY: 1, y: 0, duration: 0.5 * k, delay: 0.3 * k, ease: 'power2.inOut' });
    gsap.to(mouth, { autoAlpha: 0, scaleX: 0.5, duration: 0.4 * k, delay: 0.35 * k });
    gsap.to(pack, { scaleX: 0.99, scaleY: 1.01, duration: fast ? 0.01 : 0.2, delay: 0.85 * k, yoyo: !fast, repeat: fast ? 0 : 1, ease: 'sine.inOut', onComplete: () => {
      resetScene(); state = 'idle'; product.setAttribute('aria-label', 'Kemasan Amplang Sejati. Klik untuk membuka.');
      cb && cb();
    } });
  }
  function activate() { if (state === 'busy' || switching) return; if (state === 'done') { closePack(); return; } explode(); }
  // animasi buka kemasan dinonaktifkan (tampilan dibuat lebih tenang); kode tetap ada bila ingin diaktifkan lagi
  const OPEN_ENABLED = false;
  if (OPEN_ENABLED) {
    product.addEventListener('click', activate);
    product.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
    product.addEventListener('pointerenter', buildPieces, { once: true });
    resetBtn && resetBtn.addEventListener('click', () => closePack());
  }

  /* ---- interaksi mouse (parallax kedalaman) & scroll ---- */
  if (!REDUCE) {
    if (FINE.matches) {
      const qf = [gsap.quickTo(layerFront, 'x', { duration: 0.9, ease: 'power3' }), gsap.quickTo(layerFront, 'yPercent', { duration: 0.9, ease: 'power3' })];
      const qb = [gsap.quickTo(layerBack, 'x', { duration: 1.1, ease: 'power3' }), gsap.quickTo(layerBack, 'yPercent', { duration: 1.1, ease: 'power3' })];
      const qt = [gsap.quickTo(product, 'rotationY', { duration: 1, ease: 'power3' }), gsap.quickTo(product, 'rotationX', { duration: 1, ease: 'power3' })];
      gsap.set(product, { transformPerspective: 1000, transformOrigin: '50% 100%' });
      stage.addEventListener('pointermove', e => {
        const r = stage.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width - 0.5, my = (e.clientY - r.top) / r.height - 0.5;
        qf[0](mx * 26); qf[1](my * 2.4); qb[0](-mx * 8); qb[1](-my * 0.75);
        if (!switching) { qt[0](mx * 7); qt[1](-my * 4); }
      });
      stage.addEventListener('pointerleave', () => { [qf, qb].forEach(q => { q[0](0); q[1](0); }); qt[0](0); qt[1](0); });
      let lastPoke = 0;
      product.addEventListener('pointerenter', () => {   // plastik "berkerisik" saat disentuh kursor
        if (!OPEN_ENABLED || state !== 'idle' || switching || performance.now() - lastPoke < 1600) return; lastPoke = performance.now();
        gsap.fromTo(crinkle, { autoAlpha: 0, backgroundPosition: '130% 0%' }, { autoAlpha: 0.7, backgroundPosition: '-30% 0%', duration: 0.9, ease: 'sine.inOut', onComplete: () => gsap.to(crinkle, { autoAlpha: 0, duration: 0.3 }) });
      });
    }
    // parallax ringan: kemasan & amplangnya bergerak bersama sedikit lebih lambat dari kartu (amplang depan sedikit lebih jauh)
    const pd = () => stage.clientHeight * (innerWidth < 861 ? 0.02 : 0.035);
    const pst = { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true };
    gsap.fromTo(layerBack, { y: () => pd() }, { y: () => -pd(), ease: 'none', scrollTrigger: pst });
    gsap.fromTo(layerFront, { y: () => pd() * 1.25 }, { y: () => -pd() * 1.25, ease: 'none', scrollTrigger: { ...pst } });
  }

  /* ---------------- pilihan ukuran & detail ---------------- */
  const sizes = $('#sizes'), qtyOut = $('#qtyOut');
  let cur = 0, qty = 1, shownPrice = 0, switching = false;
  const P = () => CAT.products;
  // skala tinggi kemasan sebanding beratnya (kemasan terbesar = 1) — dipakai kemasan aktif & jajaran perbandingan
  const packScale = p => { const max = Math.max(...P().map(x => x.berat_gram || 1)); return 0.66 + 0.34 * ((p.berat_gram || max) / max); };
  // foto kemasan per ukuran (dipilih dari berat produk)
  const PACK_IMG = { 250: ['assets/kemasan-250.webp', 579 / 1000], 500: ['assets/kemasan-500.webp', 726 / 1000], 1000: ['assets/kemasan-1000.webp', 713 / 1000] };
  Object.keys(PACK_IMG).forEach(k => { const im = new Image(); im.src = PACK_IMG[k][0]; });
  function packFor(p) { const g = (p && p.berat_gram) || 500; return PACK_IMG[[250, 500, 1000].reduce((a, b) => (Math.abs(b - g) < Math.abs(a - g) ? b : a))]; }
  function setPackImage(p) {
    const [src, ar] = packFor(p);
    [packClosed, flapL, flapR, backFilm].forEach(im => (im.src = src));
    pack.style.setProperty('--ar', ar); pack.style.setProperty('--pack-src', `url("${new URL(src, location.href).href}")`);
    packClosed.alt = 'Amplang bandeng khas Kalimantan Amplang Sejati ' + (p ? p.ukuran : '');
    pack.dataset.size = p ? (p.berat_gram >= 1000 ? 'l' : p.berat_gram <= 250 ? 's' : 'm') : 'm';
  }
  // debu halus saat kemasan baru mendarat
  function splash() {
    gsap.fromTo('#stageDust', { autoAlpha: 0, scaleX: 0.5, scaleY: 0.5 }, { autoAlpha: 0.7, scaleX: 1, scaleY: 1, duration: 0.3, ease: 'power2.out', onComplete: () => gsap.to('#stageDust', { autoAlpha: 0, duration: 0.9, ease: 'power1.out' }) });
  }
  /* ---- jajaran perbandingan ukuran (karosel): aktif di tengah, ukuran lain mengintip di samping ---- */
  const lineup = $('#lineup'), luRow = $('#luRow'), arch = $('.stage__arch'), podium = $('.podium');
  // foto panggung (lengkung + daun + podium). podY = garis berdiri kemasan di permukaan podium, podW = lebar podium (px foto)
  const STAGE_BG = {
    sq: { src: 'assets/img/panggung.webp',       w: 1254, h: 1254, podY: 996,  podW: 860, face: 42 },
    pt: { src: 'assets/img/panggung-hp.webp',    w: 1086, h: 1448, podY: 1100, podW: 855, face: 44 },
    wd: { src: 'assets/img/panggung-lebar.webp', w: 2000, h: 1254, podY: 996,  podW: 860, face: 42 }
  };
  function fitStage() {
    const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
    const ar = W / H, key = ar < 0.86 ? 'pt' : ar > 1.3 ? 'wd' : 'sq', b = STAGE_BG[key];
    if (stage.dataset.bg !== key) { stage.dataset.bg = key; stage.style.backgroundImage = `url("${b.src}")`; }
    const sc = Math.max(W / b.w, H / b.h);                     // background-size: cover, rata bawah
    const floor = (b.h - b.podY) * sc, podW = b.podW * sc;
    const big = Math.max(...P().map(x => packFor(x)[1]), 0.72);
    const packH = Math.min(podW * 0.62 / big, (H - floor) * 0.84);
    stage.style.setProperty('--floor', floor.toFixed(1) + 'px');
    stage.style.setProperty('--pod-w', podW.toFixed(1) + 'px');
    stage.style.setProperty('--pod-d', (b.face * sc).toFixed(1) + 'px');
    stage.style.setProperty('--pack-hs', packH.toFixed(1) + 'px');
    [product, lineup].forEach(el => el.style.setProperty('--pack-h', packH.toFixed(1) + 'px'));
  }
  if ('ResizeObserver' in window) new ResizeObserver(() => { try { fitStage(); } catch (e) {} }).observe(stage);
  let LU = [];
  function buildLineup() {
    luRow.innerHTML = '';
    LU = P().map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lu'; b.dataset.i = i;
      b.setAttribute('aria-label', `Pilih ukuran ${p.ukuran}, ${rupiah(p.harga)}`);
      b.innerHTML = `<img src="${packFor(p)[0]}" alt="" loading="lazy" decoding="async"><span class="lu__lbl">${esc(p.ukuran)}${p.stok <= 0 && poOpen(p) ? '<em>PO</em>' : ''}</span>`;
      luRow.appendChild(b);
      return { el: b, img: $('img', b), p };
    });
    layoutLineup();
  }
  const rowX = i => stage.clientWidth / 2 - LU[i].c;
  // bingkai lengkung & panggung mengikuti ukuran kemasan aktif → ukuran lain selalu di luar bingkai
  const archSize = i => ({ width: LU[i].w * (small() ? 1.26 : 1.36), height: Math.min(lineup.offsetTop + lineup.offsetHeight - 18, LU[i].h * 1.2 + 24) });
  const podSize = i => ({ width: LU[i].w * 1.6 });
  function layoutLineup() {
    fitStage();
    if (!LU.length) return;
    const H = lineup.clientHeight, gap = H * (small() ? 0.09 : 0.13);
    let x = 0;
    LU.forEach(o => {
      o.h = H * packScale(o.p); o.w = o.h * packFor(o.p)[1]; o.c = x + o.w / 2; x += o.w + gap;
      Object.assign(o.el.style, { height: o.h + 'px', width: o.w + 'px', left: o.c - o.w / 2 + 'px' });
    });
    gsap.set(luRow, { x: rowX(cur) });
    gsap.set(arch, archSize(cur)); gsap.set(podium, podSize(cur));
    LU.forEach((o, k) => { o.el.classList.toggle('is-active', k === cur); gsap.set(o.el, { autoAlpha: k === cur ? 0 : 1 }); gsap.set(o.img, { opacity: k === cur ? 1 : 0.5 }); o.el.tabIndex = k === cur ? -1 : 0; });
  }
  luRow.addEventListener('click', e => { const b = e.target.closest('.lu'); if (b) switchTo(+b.dataset.i); });
  // geser kiri/kanan di HP untuk ganti ukuran
  let tx0 = null, ty0 = 0;
  stage.addEventListener('touchstart', e => { if (state !== 'idle' || switching) return; tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (tx0 == null) return; const t = e.changedTouches[0], dx = t.clientX - tx0, dy = t.clientY - ty0; tx0 = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) switchTo(clamp(cur + (dx < 0 ? 1 : -1), 0, P().length - 1));
  }, { passive: true });

  function movePill() {
    const b = $$('.size', sizes)[cur], pill = $('#pill');
    if (!b || !pill) return;
    pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft - 6}px)`;
  }
  function setPrice(to, animate) {
    const el = $('#pPrice');
    if (!animate || REDUCE) { el.textContent = rupiah(to); shownPrice = to; return; }
    const o = { v: shownPrice };
    gsap.to(o, { v: to, duration: 0.9, ease: 'power3.out', onUpdate: () => (el.textContent = rupiah(Math.round(o.v / 100) * 100)), onComplete: () => (el.textContent = rupiah(to)) });
    shownPrice = to;
  }
  function fillPanel(animate) {
    const p = P()[cur]; if (!p) return;
    $('#pTag').textContent = p.label || '';
    $('#pName').textContent = p.nama;
    $('#pWeight').textContent = p.ukuran;
    const st = $('#pStock');
    const po = p.stok <= 0 && poOpen(p);
    st.className = po ? 'stock-po' : p.stok <= 0 ? 'stock-out' : p.stok <= 5 ? 'stock-low' : 'stock-ok';
    st.textContent = po ? 'Pre-Order' : p.stok <= 0 ? (p.preorder ? 'Kuota pre-order penuh' : 'Stok habis') : p.stok <= 5 ? 'Segera habis' : 'Siap kirim';
    $('#stagePo').hidden = !po;
    renderStock(p, po);
    $('#pDesc').textContent = p.deskripsi || '';
    qty = 1; qtyOut.textContent = '1';
    $('#addBtn').disabled = maxQty(p) <= 0;
    updatePo();
    setPrice(p.harga, animate);
  }
  // ukuran dengan harga per gram termurah → lencana "Paling Hemat" (dihitung, bukan ditebak)
  function bestDeal() {
    let k = -1, best = Infinity;
    P().forEach((x, i) => { const g = x.berat_gram > 0 ? x.harga / x.berat_gram : Infinity; if (g < best - 1e-9) { best = g; k = i; } });
    return k;
  }
  // indikator sisa stok untuk pembeli (bar relatif terhadap stok terbesar, min. 50)
  function renderStock(p, po) {
    const box = $('#pStockBar'), fill = $('#pStockFill');
    const ref = Math.max(50, ...P().map(x => x.stok || 0));
    let lbl, val, k, mode;
    if (p.stok > 0) { lbl = 'Sisa stok siap kirim'; val = `${p.stok} kemasan`; k = p.stok / ref; mode = p.stok <= 5 ? 'low' : 'ok'; }
    else if (po) { lbl = p.po_kuota ? `Kuota PO: ${p.po_kuota} kemasan` : 'Stok siap kirim habis'; val = p.po_sisa != null ? `Tersisa ${p.po_sisa}` : 'Pre-Order dibuka'; k = p.po_sisa != null && p.po_kuota ? p.po_sisa / p.po_kuota : 1; mode = 'po'; }
    else { lbl = 'Stok'; val = 'Habis'; k = 0; mode = 'out'; }
    box.hidden = false; box.dataset.mode = mode;
    $('#pStockLbl').textContent = lbl; $('#pStockN').textContent = val;
    gsap.to(fill, { scaleX: clamp(k, 0.03, 1), duration: REDUCE ? 0 : 0.9, ease: 'power3.out' });
  }
  // catatan Pre-Order + label tombol mengikuti jumlah yang dipilih
  function updatePo() {
    const p = P()[cur], box = $('#pPo'); if (!p) return;
    const po = isPO(p, qty);
    $('#addLbl').textContent = po ? 'Pesan Pre-Order' : 'Tambah ke Keranjang';
    $('#addBtn').classList.toggle('is-po', po);
    // kartu info pengiriman: estimasi untuk pre-order, "siap dikirim" untuk stok yang ada
    const est = String(p.po_estimasi || 'Dikirim setelah selesai diproduksi').replace(/^dikirim\s+/i, '');
    const CAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M12 14h2M8 17h2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
    const BOX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z M3.5 7.5L12 11.5l8.5-4M12 11.5v9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
    box.hidden = maxQty(p) <= 0 && !po;
    box.classList.toggle('is-ready', !po);
    box.innerHTML = po
      ? `<i class="po-note__ic">${CAL}</i><div><b>Estimasi Pengiriman</b><span>${esc(est.charAt(0).toUpperCase() + est.slice(1))}${p.stok > 0 ? ` · ${p.stok} kemasan siap kirim, sisanya pre-order` : ''}</span></div>`
      : `<i class="po-note__ic">${BOX}</i><div><b>Siap Dikirim</b><span>Dikemas setelah pembayaran dikonfirmasi</span></div>`;
  }
  function renderSizes() {
    sizes.style.setProperty('--n', P().length);
    const deal = P().length > 1 ? bestDeal() : -1;
    const CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-2 10H5L3 8z" fill="currentColor"/></svg>';
    sizes.classList.toggle('has-deal', deal >= 0);
    sizes.innerHTML = '<span class="sizes__pill" id="pill" aria-hidden="true"></span>' + P().map((p, i) =>
      `<button class="size${i === deal ? ' has-deal' : ''}" type="button" role="tab" data-i="${i}" aria-selected="${i === cur}">${i === deal ? `<span class="size__deal">${CROWN}Paling Hemat</span>` : ''}<b>${esc(p.ukuran)}${p.stok <= 0 && poOpen(p) ? '<em class="size__po">PO</em>' : ''}</b><small>${rupiah(p.harga)}</small><i class="size__ok" aria-hidden="true"></i></button>`).join('');
    requestAnimationFrame(movePill);
  }
  function switchTo(i) {
    if (i === cur || switching || !P()[i]) return;
    const from = cur;
    const go = () => {
      switching = true; cur = i;
      $$('.size', sizes).forEach((b, k) => b.setAttribute('aria-selected', String(k === cur)));
      movePill();
      if (REDUCE) { fillPanel(false); setPackImage(P()[cur]); gsap.set(packSize, { scale: packScale(P()[cur]) }); layoutLineup(); switching = false; return; }
      const fields = $$('[data-f]', $('#panelBody')), A = LU[from], B = LU[cur];
      if (A && B) {
        const s0 = packScale(P()[from]), s1 = packScale(P()[cur]);
        gsap.timeline({ onComplete: () => { switching = false; layoutLineup(); } })
          .to(fields, { y: -10, autoAlpha: 0, duration: 0.26, stagger: 0.02, ease: 'power2.in' }, 0)
          .to([pack, shadowWrap], { autoAlpha: 0, duration: 0.22, ease: 'power2.in' }, 0)
          .to(packSize, { scale: s0 * 0.94, duration: 0.22, ease: 'power2.in' }, 0)
          .add(() => { fillPanel(true); setPackImage(P()[cur]); }, 0.24)
          .fromTo(packSize, { scale: s1 * 0.9 }, { scale: s1, duration: 0.7, ease: 'expo.out' }, 0.26)
          .to([pack, shadowWrap], { autoAlpha: 1, duration: 0.4, ease: 'power1.out' }, 0.26)
          .fromTo(fields, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.045, ease: 'expo.out' }, 0.32);
        return;
      }
      if (!A || !B) { fillPanel(true); setPackImage(P()[cur]); gsap.set(packSize, { scale: packScale(P()[cur]) }); layoutLineup(); switching = false; return; }
      gsap.timeline({ onComplete: () => { switching = false; layoutLineup(); } })
        .to(fields, { y: -10, autoAlpha: 0, duration: 0.26, stagger: 0.02, ease: 'power2.in' }, 0)
        // 1. kemasan aktif "turun panggung": diganti kembarannya di jajaran agar bisa ikut bergeser
        .add(() => { A.el.classList.remove('is-active'); gsap.set(A.el, { autoAlpha: 1 }); gsap.set(A.img, { opacity: 1 }); }, 0)
        .to([pack, shadowWrap], { autoAlpha: 0, duration: 0.16, ease: 'power1.out' }, 0)
        // 2. jajaran bergeser sampai ukuran baru di tengah; yang lama meredup, yang baru menyala
        .to(luRow, { x: rowX(cur), duration: 0.8, ease: 'power3.inOut' }, 0.04)
        .to(arch, { ...archSize(cur), duration: 0.8, ease: 'power3.inOut' }, 0.04)
        .to(podium, { ...podSize(cur), duration: 0.8, ease: 'power3.inOut' }, 0.04)
        .to(A.img, { opacity: 0.5, duration: 0.6, ease: 'power2.inOut' }, 0.1)
        .to(B.img, { opacity: 1, duration: 0.6, ease: 'power2.inOut' }, 0.1)
        .add(() => B.el.classList.add('is-active'), 0.3)
        .add(() => { fillPanel(true); setPackImage(P()[cur]); gsap.set(packSize, { scale: packScale(P()[cur]) }); }, 0.5)
        // 3. kemasan interaktif muncul tepat di posisi kembarannya
        .fromTo([pack, shadowWrap], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, ease: 'power1.out' }, 0.84)
        .to(B.el, { autoAlpha: 0, duration: 0.25, ease: 'power1.out' }, 0.84)
        .fromTo(fields, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.045, ease: 'expo.out' }, 0.55);
    };
    state === 'idle' ? go() : closePack(go, true);
  }
  sizes.addEventListener('click', e => { const b = e.target.closest('.size'); if (b) switchTo(+b.dataset.i); });
  sizes.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = (cur + (e.key === 'ArrowRight' ? 1 : -1) + P().length) % P().length; switchTo(n); $$('.size', sizes)[n].focus();
  });
  $('#qty').addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b) return;
    const p = P()[cur]; qty = clamp(qty + +b.dataset.step, 1, Math.max(1, maxQty(p))); qtyOut.textContent = qty; updatePo();
  });
  $('#addBtn').addEventListener('click', () => addToCart(P()[cur].id, qty));

  let rzT = 0, lastW = stage.clientWidth;
  addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      movePill(); if (!switching) layoutLineup();
      if (Math.abs(stage.clientWidth - lastW) < 30) return;
      lastW = stage.clientWidth; buildAmbient();
      if (state === 'done') { resetScene(); state = 'busy'; runReduced(); }
    }, 250);
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { stage.classList.toggle('st-paused', !en.isIntersecting); idleAmb.forEach(t => { if (!t.scrollTrigger) en.isIntersecting ? t.resume() : t.pause(); }); }).observe(stage);
  buildAmbient();
  addEventListener('load', () => { ScrollTrigger.refresh(); });

  /* =========================================================
     KERANJANG
     ========================================================= */
  let cart = store.get('as-cart', {});
  const byId = id => P().find(p => p.id === id);
  const saveCart = () => store.set('as-cart', cart);
  function cartLines() {
    return Object.keys(cart).map(id => ({ p: byId(id), qty: cart[id] })).filter(l => l.p && l.qty > 0);
  }
  function addToCart(id, n, silent) {
    const p = byId(id); if (!p) return;
    const next = Math.min((cart[id] || 0) + n, maxQty(p));
    if (next <= (cart[id] || 0)) { toast(p.preorder ? 'Kuota pre-order tidak mencukupi.' : 'Stok tidak mencukupi.'); return; }
    cart[id] = next; saveCart(); renderCart();
    const b = $('#cartCount'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    if (!silent) toast(isPO(p, next) ? `${n}× ${p.ukuran} (Pre-Order) masuk keranjang` : `${n}× ${p.ukuran} masuk keranjang`);
  }
  function renderCart() {
    Object.keys(cart).forEach(id => { const p = byId(id); if (P().length && (!p || maxQty(p) <= 0)) delete cart[id]; else if (p && cart[id] > maxQty(p)) cart[id] = maxQty(p); });
    const lines = cartLines(), count = lines.reduce((a, l) => a + l.qty, 0), total = lines.reduce((a, l) => a + l.qty * l.p.harga, 0);
    const badge = $('#cartCount'); badge.textContent = count; badge.hidden = !count;
    $('#cartTotal').textContent = rupiah(total);
    $('#checkoutBtn').disabled = !count;
    $('#cartItems').innerHTML = lines.length ? lines.map(l => `
      <div class="citem">
        <img src="${packFor(l.p)[0]}" alt="" loading="lazy">
        <div><h4>${esc(l.p.nama)}${isPO(l.p, l.qty) ? ' <span class="po-chip">Pre-Order</span>' : ''}</h4><small>${esc(l.p.ukuran)} · ${rupiah(l.p.harga)}</small>${isPO(l.p, l.qty) ? `<small class="po-est">${esc(l.p.po_estimasi || 'Dikirim setelah diproduksi')}</small>` : ''}
          <div class="qty" data-cart="${esc(l.p.id)}"><button type="button" data-c="-1" aria-label="Kurangi">−</button><output>${l.qty}</output><button type="button" data-c="1" aria-label="Tambah">+</button></div></div>
        <div class="citem__p">${rupiah(l.p.harga * l.qty)}</div>
      </div>`).join('') : '<p class="drawer__empty">Keranjang masih kosong.<br>Pilih kemasan favorit Anda dulu.</p>';
  }
  $('#cartItems').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const id = b.parentNode.dataset.cart, p = byId(id);
    cart[id] = clamp((cart[id] || 0) + +b.dataset.c, 0, maxQty(p));
    if (!cart[id]) delete cart[id];
    saveCart(); renderCart();
  });
  const drawer = $('#drawer');
  let drReturn = null;
  function openDrawer() { drReturn = document.activeElement; renderCart(); drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false'); lenis && lenis.stop(); setTimeout(() => $('.icon-btn[data-close]', drawer).focus(), 60); }
  function closeDrawer() { if (!drawer.classList.contains('is-open')) return; drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); if (!modal.classList.contains('is-open')) lenis && lenis.start(); drReturn && drReturn.focus(); }
  $('#cartBtn').addEventListener('click', openDrawer);
  drawer.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeDrawer(); });
  $('#checkoutBtn').addEventListener('click', () => { closeDrawer(); openCheckout(); });

  /* =========================================================
     MODAL
     ========================================================= */
  const modal = $('#modal'), mBody = $('#modalBody');
  let mReturn = null;
  function openModal(html, smallSize) {
    if (!modal.classList.contains('is-open')) mReturn = document.activeElement;
    mBody.innerHTML = html;
    modal.classList.toggle('modal--sm', !!smallSize);
    modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false');
    lenis && lenis.stop();
    $('.modal__panel', modal).scrollTop = 0;
    setTimeout(() => { const f = $('input:not([type=hidden]):not(.hp input),select,textarea,button.btn', mBody); f && f.focus({ preventScroll: true }); }, 80);
  }
  function closeModal() {
    modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true');
    lenis && lenis.start(); mReturn && mReturn.focus && mReturn.focus();
    if (/[?&]pesanan=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
  }
  modal.addEventListener('click', e => { if (e.target.closest('[data-mclose]')) closeModal(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (modal.classList.contains('is-open')) closeModal(); else if (drawer.classList.contains('is-open')) closeDrawer(); else closeMenu(); } });
  const btnLoading = (btn, on, label) => { btn.disabled = on; if (on) { btn.dataset.l = btn.innerHTML; btn.innerHTML = `<span class="spin"></span><span>${label || 'Memproses…'}</span>`; } else if (btn.dataset.l) btn.innerHTML = btn.dataset.l; };
  const showErr = (el, msg) => { el.textContent = msg; el.hidden = !msg; };

  /* ---------------- checkout ---------------- */
  function openCheckout() {
    const lines = cartLines();
    if (!lines.length) { toast('Keranjang masih kosong.'); return; }
    const me = store.get('as-pembeli', {});
    const zoneOpts = CAT.zones.map(z => `<option value="${esc(z.id)}"${me.zona_id === z.id ? ' selected' : ''}>${esc(z.nama)} — ${z.tarif_per_kg ? rupiah(z.tarif_per_kg) + '/kg' : 'gratis'} · ${esc(z.estimasi)}</option>`).join('');
    openModal(`
      <div class="m-wrap">
        <div class="m-head"><h3>Checkout</h3><p>Isi data pengiriman. Pembayaran lewat transfer bank.</p></div>
        <div class="co">
          <form class="form" id="coForm" novalidate>
            <div class="row2">
              <div class="fld"><label for="coNama">Nama penerima</label><input id="coNama" name="nama" autocomplete="name" required maxlength="80" value="${esc(me.nama || '')}"></div>
              <div class="fld"><label for="coWa">Nomor WhatsApp</label><input id="coWa" name="wa" type="tel" inputmode="tel" autocomplete="tel" placeholder="08…" required maxlength="20" value="${esc(me.wa || '')}"></div>
            </div>
            <div class="fld"><label for="coAlamat">Alamat lengkap</label><textarea id="coAlamat" name="alamat" autocomplete="street-address" required maxlength="400" placeholder="Jalan, nomor rumah, RT/RW, kelurahan, kecamatan, kota, kode pos">${esc(me.alamat || '')}</textarea></div>
            <div class="fld"><label for="coZona">Wilayah pengiriman</label><select id="coZona" name="zona_id" required><option value="">Pilih wilayah…</option>${zoneOpts}</select><small>Ongkir = tarif wilayah × berat (dibulatkan ke atas per kg).</small></div>
            <div class="fld"><label for="coCat">Catatan <span style="font-weight:400;color:var(--ink-3)">(opsional)</span></label><input id="coCat" name="catatan" maxlength="300" placeholder="Mis. titip di pos satpam"></div>
            <p class="form__err" id="coErr" hidden></p>
            <button class="btn btn--primary btn--block" type="submit"><span>Buat Pesanan</span></button>
          </form>
          <aside class="co__sum" id="coSum"></aside>
        </div>
      </div>`);
    const form = $('#coForm', mBody);
    const sum = () => {
      const ls = cartLines(), sub = ls.reduce((a, l) => a + l.qty * l.p.harga, 0), berat = ls.reduce((a, l) => a + l.qty * l.p.berat_gram, 0);
      const z = CAT.zones.find(x => x.id === form.zona_id.value), kg = Math.max(1, Math.ceil(berat / 1000)), ong = z ? kg * z.tarif_per_kg : 0;
      $('#coSum', mBody).innerHTML = `
        <h4>Ringkasan pesanan</h4>
        ${ls.map(l => `<div class="line"><span>${esc(l.p.ukuran)} × ${l.qty}${isPO(l.p, l.qty) ? ' <span class="po-chip">PO</span>' : ''}</span><span>${rupiah(l.p.harga * l.qty)}</span></div>`).join('')}
        <div class="line line--muted"><span>Subtotal</span><span>${rupiah(sub)}</span></div>
        <div class="line line--muted"><span>Ongkir ${z ? `(${kg} kg)` : ''}</span><span>${z ? rupiah(ong) : '—'}</span></div>
        <div class="line line--total"><span>Total</span><span>${rupiah(sub + ong)}</span></div>
        ${CAT.toko.kode_unik ? '<p class="co__note">Total akhir ditambah 3 digit kode unik agar transfer Anda mudah kami cocokkan.</p>' : ''}
        <p class="co__note">Batas pembayaran ${CAT.toko.batas_bayar_jam || 24} jam setelah pesanan dibuat.</p>
        ${ls.some(l => isPO(l.p, l.qty)) ? `<div class="po-note"><b><i></i>Berisi Pre-Order</b><span>${[...new Set(ls.filter(l => isPO(l.p, l.qty)).map(l => `${l.p.ukuran}: ${l.p.po_estimasi || 'dikirim setelah diproduksi'}`))].map(esc).join('<br>')}. Pesanan dikirim sekaligus saat semua produk siap.</span></div>` : ''}`;
    };
    sum();
    form.zona_id.addEventListener('change', sum);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#coErr', mBody), btn = $('button[type=submit]', form);
      const d = { nama: form.nama.value.trim(), wa: form.wa.value.trim(), alamat: form.alamat.value.trim(), zona_id: form.zona_id.value, catatan: form.catatan.value.trim() };
      if (d.nama.length < 2) return showErr(err, 'Nama penerima wajib diisi.');
      if (d.wa.replace(/\D/g, '').length < 9) return showErr(err, 'Nomor WhatsApp tidak valid.');
      if (d.alamat.length < 10) return showErr(err, 'Alamat lengkap wajib diisi.');
      if (!d.zona_id) return showErr(err, 'Pilih wilayah pengiriman.');
      showErr(err, ''); btnLoading(btn, true, 'Membuat pesanan…');
      store.set('as-pembeli', { nama: d.nama, wa: d.wa, alamat: d.alamat, zona_id: d.zona_id });
      const r = await API.call('order.create', { ...d, items: cartLines().map(l => ({ id: l.p.id, qty: l.qty })) });
      btnLoading(btn, false);
      if (!r.success) { showErr(err, r.message); loadCatalog(); return; }
      cart = {}; saveCart(); renderCart();
      const wa4 = d.wa.replace(/\D/g, '').slice(-4);
      store.set('as-pesanan', { kode: r.data.order.kode, wa4 });
      renderOrder(r.data, wa4, true);
      loadCatalog();
    });
  }

  /* ---------------- status pesanan ---------------- */
  const STATUS_TXT = { MENUNGGU: 'Menunggu pembayaran', BERHASIL: 'Pembayaran berhasil', GAGAL: 'Pembayaran gagal', KEDALUWARSA: 'Kedaluwarsa',
    BARU: 'Pesanan baru', DIPROSES: 'Sedang disiapkan', DIKIRIM: 'Dalam pengiriman', SELESAI: 'Selesai', DIBATALKAN: 'Dibatalkan' };
  const fmtTime = s => { const d = String(s || ''); return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) + ' pukul ' + d.slice(11, 16) : '-'; };
  function renderOrder(data, wa4, fresh) {
    const o = data.order, bayar = data.bayar || {}, wait = o.status_bayar === 'MENUNGGU';
    const step = o.status_kirim === 'SELESAI' ? 4 : o.status_kirim === 'DIKIRIM' ? 3 : o.status_bayar === 'BERHASIL' ? 2 : 1;
    const dead = o.status_bayar === 'GAGAL' || o.status_bayar === 'KEDALUWARSA';
    const waConf = waUrl(bayar.wa_toko, `Halo ${CAT.toko.nama || 'Amplang Sejati'}, saya sudah transfer untuk pesanan ${o.kode} sebesar ${rupiah(o.total)}.`);
    openModal(`
      <div class="m-wrap ostat">
        <div class="m-head"><h3>${fresh ? 'Pesanan dibuat' : 'Status pesanan'}</h3><p>${fresh ? 'Simpan nomor pesanan ini. Kami juga akan menghubungi Anda lewat WhatsApp.' : 'Atas nama ' + esc(o.nama) + ' · ' + fmtTime(o.waktu)}</p></div>
        <div class="ostat__top">
          <div class="ostat__code"><small>Nomor pesanan</small><b>${esc(o.kode)}</b></div>
          <div class="acts">${o.jenis === 'PO' ? '<span class="chip chip--PO">Pre-Order</span>' : ''}<span class="chip chip--${esc(o.status_bayar)}">${STATUS_TXT[o.status_bayar] || esc(o.status_bayar)}</span>${!wait && !dead ? `<span class="chip chip--${esc(o.status_kirim)}">${STATUS_TXT[o.status_kirim] || esc(o.status_kirim)}</span>` : ''}</div>
        </div>
        ${o.jenis === 'PO' && !dead && o.status_kirim !== 'DIKIRIM' && o.status_kirim !== 'SELESAI' ? `<div class="po-note"><b><i></i>Pesanan Pre-Order</b><span>${esc(o.estimasi_po || 'Dikirim setelah selesai diproduksi')}. Kami kabari lewat WhatsApp saat pesanan dikirim.</span></div>` : ''}
        ${dead ? '' : `<div class="track">${['Dipesan', 'Dibayar', 'Dikirim', 'Selesai'].map((t, i) => `<div class="track__s${i < step ? ' on' : ''}"><i></i>${t}</div>`).join('')}</div>`}
        ${wait ? `
          <div class="pay">
            <div class="pay__amt"><span>Total transfer</span><b>${rupiah(o.total)}</b></div>
            ${o.kode_unik ? `<p class="pay__unik">Mohon transfer <b>tepat ${rupiah(o.total)}</b> — angka unik ${String(o.kode_unik).padStart(3, '0')} di bagian akhir membantu kami mencocokkan transfer Anda.</p>` : ''}
            <div class="rek">${(bayar.rekening || []).map(r => `<div class="rek__it"><div><small>${esc(r.bank)} · a.n. ${esc(r.nama)}</small><b>${esc(r.nomor)}</b></div><button type="button" class="copy" data-copy="${esc(r.nomor)}">Salin</button></div>`).join('')}</div>
            <p class="deadline">Bayar sebelum <b>${fmtTime(o.batas_bayar)}</b>. Lewat dari itu, pesanan batal otomatis.</p>
            ${o.bukti ? `<div class="okbox">Bukti transfer sudah kami terima (${fmtTime(o.bukti_waktu)}). Kami sedang memverifikasi pembayaran Anda.</div>` : `
            <label class="upl" id="upl"><input type="file" accept="image/jpeg,image/png,image/webp" id="uplIn">
              <b>Unggah bukti transfer</b><span style="font-size:.86rem;color:var(--ink-2)">Ketuk untuk memilih foto struk / tangkapan layar</span></label>
            <p class="form__err" id="uplErr" hidden></p>`}
            <div class="acts"><a class="btn btn--wa" href="${esc(waConf)}" target="_blank" rel="noopener">${WA_IC}<span>Konfirmasi via WhatsApp</span></a></div>
          </div>` : ''}
        ${o.status_bayar === 'BERHASIL' ? `<div class="okbox">${o.status_kirim === 'DIKIRIM' || o.status_kirim === 'SELESAI' ? `Pesanan dikirim via <b>${esc(o.kurir || '-')}</b>${o.resi ? ` · No. resi <b>${esc(o.resi)}</b> <button type="button" class="copy" data-copy="${esc(o.resi)}">Salin</button>` : ''}` : o.jenis === 'PO' ? 'Pembayaran diterima. Pre-order Anda masuk antrean produksi.' : 'Pembayaran diterima. Pesanan Anda sedang kami siapkan.'}</div>` : ''}
        ${dead ? `<div class="form__err">${o.status_bayar === 'KEDALUWARSA' ? 'Batas pembayaran sudah lewat sehingga pesanan dibatalkan otomatis.' : 'Pembayaran tidak dapat kami verifikasi. Hubungi kami lewat WhatsApp bila ada pertanyaan.'}</div>
          <div class="acts"><button type="button" class="btn btn--primary" data-mclose data-go="produk"><span>Pesan lagi</span></button></div>` : ''}
        <div class="pay">
          <div class="items-mini">${o.items.map(i => `<div><span>${esc(i.nama)} ${esc(i.ukuran)} × ${i.qty}${i.po ? ' <span class="po-chip">PO</span>' : ''}</span><span>${rupiah(i.harga * i.qty)}</span></div>`).join('')}
            <div style="color:var(--ink-2)"><span>Ongkir · ${esc(o.zona)}</span><span>${rupiah(o.ongkir)}</span></div>
            ${o.kode_unik ? `<div style="color:var(--ink-2)"><span>Kode unik</span><span>${rupiah(o.kode_unik)}</span></div>` : ''}
            <div style="font-weight:700;border-top:1px solid var(--line);padding-top:8px;margin-top:4px"><span>Total</span><span>${rupiah(o.total)}</span></div></div>
          <p style="font-size:.88rem;color:var(--ink-2)"><b style="color:var(--ink)">Dikirim ke:</b> ${esc(o.alamat)}</p>
        </div>
        ${o.status_bayar === 'BERHASIL' ? `<div class="acts"><button type="button" class="btn btn--line" data-review-order="${esc(o.kode)}"><span>Tulis ulasan</span><i class="btn__ic"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></i></button></div>` : ''}
      </div>`);
    const inp = $('#uplIn', mBody);
    if (inp) inp.addEventListener('change', async () => {
      const f = inp.files[0]; if (!f) return;
      const err = $('#uplErr', mBody), box = $('#upl', mBody);
      if (!/^image\//.test(f.type)) return showErr(err, 'Pilih file foto (JPG/PNG).');
      box.innerHTML = '<span class="spin" style="margin:auto"></span><span>Mengunggah bukti…</span>';
      try {
        const b64 = await compressImage(f);
        const r = await API.call('order.uploadProof', { kode: o.kode, wa4, file: { type: 'image/jpeg', base64: b64 } });
        if (!r.success) throw new Error(r.message);
        toast(r.message);
        renderOrder({ order: r.data.order, bayar }, wa4, false);
      } catch (e) { showErr(err, e.message || 'Gagal mengunggah. Coba lagi.'); box.innerHTML = '<b>Coba unggah lagi</b>'; box.appendChild(inp); }
    });
    $$('[data-review-order]', mBody).forEach(b => b.addEventListener('click', () => openReview({ kode: o.kode, wa4 })));
    $$('[data-go]', mBody).forEach(b => b.addEventListener('click', () => setTimeout(() => scrollToTarget('#produk'), 200)));
  }
  mBody.addEventListener('click', async e => {
    const c = e.target.closest('[data-copy]'); if (!c) return;
    try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = 'Tersalin'; setTimeout(() => (c.textContent = 'Salin'), 1500); }
    catch (x) { toast('Salin manual: ' + c.dataset.copy); }
  });
  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1400, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.8).split(',')[1]);
      };
      img.onerror = () => reject(new Error('Foto tidak bisa dibaca. Coba foto lain.'));
      img.src = url;
    });
  }

  function openTrack(prefill) {
    const last = store.get('as-pesanan', {}), kode = (prefill && prefill.kode) || last.kode || '';
    const wa4 = (prefill && prefill.wa4) || (last.kode === kode ? last.wa4 : '') || '';
    openModal(`
      <div class="m-wrap">
        <div class="m-head"><h3>Cek pesanan</h3><p>Lihat status pembayaran & pengiriman, atau unggah bukti transfer.</p></div>
        <form class="form" id="trForm" novalidate>
          <div class="fld"><label for="trKode">Nomor pesanan</label><input id="trKode" name="kode" placeholder="AS…" autocapitalize="characters" required value="${esc(kode)}"></div>
          <div class="fld"><label for="trWa">4 digit terakhir nomor WhatsApp</label><input id="trWa" name="wa4" inputmode="numeric" maxlength="4" pattern="\\d{4}" required value="${esc(wa4)}"></div>
          <p class="form__err" id="trErr" hidden></p>
          <button class="btn btn--primary btn--block" type="submit"><span>Cek status</span></button>
        </form>
      </div>`, true);
    const form = $('#trForm', mBody);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#trErr', mBody), btn = $('button[type=submit]', form), k = form.kode.value.trim(), w = form.wa4.value.trim();
      if (!k || !/^\d{4}$/.test(w)) return showErr(err, 'Isi nomor pesanan dan 4 digit terakhir WhatsApp.');
      btnLoading(btn, true, 'Mencari…');
      const r = await API.call('order.get', { kode: k, wa4: w });
      btnLoading(btn, false);
      if (!r.success) return showErr(err, r.message);
      store.set('as-pesanan', { kode: r.data.order.kode, wa4: w });
      renderOrder(r.data, w, false);
    });
    if (prefill && prefill.auto && kode && wa4) form.requestSubmit();
  }

  /* ---------------- ulasan ---------------- */
  async function loadReviews() {
    const r = await API.call('review.list', {});
    const list = $('#testiList'), sum = $('#ratingSum');
    if (!r.success) { list.innerHTML = ''; return; }
    const d = r.data;
    if (d.jumlah) {
      sum.hidden = false;
      sum.innerHTML = `<b>${d.rata.toFixed(1)}</b><span class="stars">${stars(Math.round(d.rata))}</span><span>dari ${d.jumlah} ulasan</span>`;
    }
    list.innerHTML = d.items.length ? d.items.map(t => `
      <figure class="tcard">
        <span class="stars" aria-label="${t.rating} dari 5 bintang">${stars(t.rating)}</span>
        <blockquote>“${esc(t.pesan)}”</blockquote>
        ${t.terverifikasi ? '<span class="tcard__ver">✓ Pembeli terverifikasi</span>' : ''}
        ${t.balasan ? `<div class="tcard__reply"><b>Balasan Amplang Sejati:</b> ${esc(t.balasan)}</div>` : ''}
        <footer><span class="tcard__av">${esc((t.nama || '?').charAt(0).toUpperCase())}</span><span><b>${esc(t.nama)}</b><small>${esc(t.kota || '')}${t.kota ? ' · ' : ''}${esc(t.waktu)}</small></span></footer>
      </figure>`).join('') : '<p class="testi__empty">Belum ada ulasan. Jadilah yang pertama berbagi pengalaman Anda!</p>';
    Reveal.add(list, [{ t: () => list.children, from: { autoAlpha: 0, y: 40 }, dur: 1, stagger: 0.12 }]);
  }
  const stars = n => '★'.repeat(n) + `<i>${'★'.repeat(5 - n)}</i>`;
  function openReview(pre) {
    pre = pre || {};
    const last = store.get('as-pesanan', {});
    const kode = pre.kode || '', wa4 = pre.wa4 || '';
    openModal(`
      <div class="m-wrap">
        <div class="m-head"><h3>Tulis ulasan</h3><p>Ceritakan pengalaman Anda. Ulasan tampil setelah kami tinjau.</p></div>
        <form class="form" id="rvForm" novalidate>
          <div class="fld"><label>Rating</label>
            <div class="star-in" role="radiogroup" aria-label="Rating">
              ${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="rating" id="rv${n}" value="${n}"${n === 5 ? ' checked' : ''}><label for="rv${n}" title="${n} bintang">★</label>`).join('')}
            </div></div>
          <div class="row2">
            <div class="fld"><label for="rvNama">Nama</label><input id="rvNama" name="nama" maxlength="60" required value="${esc((store.get('as-pembeli', {}).nama) || '')}"></div>
            <div class="fld"><label for="rvKota">Kota <span style="font-weight:400;color:var(--ink-3)">(opsional)</span></label><input id="rvKota" name="kota" maxlength="60"></div>
          </div>
          <div class="fld"><label for="rvPesan">Ulasan</label><textarea id="rvPesan" name="pesan" maxlength="600" required placeholder="Bagaimana rasa, kerenyahan, dan pengirimannya?"></textarea></div>
          <details ${kode ? 'open' : ''}><summary style="cursor:pointer;font-size:.88rem;font-weight:600;color:var(--brand)">Sudah membeli? Tambahkan nomor pesanan untuk lencana “Pembeli terverifikasi”</summary>
            <div class="row2" style="margin-top:12px">
              <div class="fld"><label for="rvKode">Nomor pesanan</label><input id="rvKode" name="kode" value="${esc(kode || last.kode || '')}"></div>
              <div class="fld"><label for="rvWa4">4 digit terakhir WA</label><input id="rvWa4" name="wa4" inputmode="numeric" maxlength="4" value="${esc(wa4 || (last.kode && !kode ? last.wa4 : '') || '')}"></div>
            </div></details>
          <div class="hp" aria-hidden="true"><label>Website <input name="web" tabindex="-1" autocomplete="off"></label></div>
          <p class="form__err" id="rvErr" hidden></p>
          <button class="btn btn--primary btn--block" type="submit"><span>Kirim ulasan</span></button>
        </form>
      </div>`, true);
    const form = $('#rvForm', mBody);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const err = $('#rvErr', mBody), btn = $('button[type=submit]', form);
      const d = { nama: form.nama.value.trim(), kota: form.kota.value.trim(), pesan: form.pesan.value.trim(), rating: +(form.rating.value || 0), kode: form.kode.value.trim(), wa4: form.wa4.value.trim(), web: form.web.value };
      if (d.nama.length < 2) return showErr(err, 'Nama wajib diisi.');
      if (d.pesan.length < 10) return showErr(err, 'Ulasan minimal 10 karakter.');
      btnLoading(btn, true, 'Mengirim…');
      const r = await API.call('review.submit', d);
      btnLoading(btn, false);
      if (!r.success) return showErr(err, r.message);
      openModal(`<div class="m-wrap"><div class="m-head"><h3>Terima kasih!</h3><p>${esc(r.message)}</p></div>
        ${r.data && r.data.terverifikasi ? '<div class="okbox">Ulasan Anda akan tampil dengan lencana Pembeli terverifikasi.</div>' : ''}
        <div class="acts" style="margin-top:20px"><button type="button" class="btn btn--soft" data-mclose>Tutup</button></div></div>`, true);
    });
  }

  /* =========================================================
     TOAST & MUAT DATA
     ========================================================= */
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }

  async function loadCatalog() {
    const r = await API.call('catalog', {});
    if (!r.success) { sizes.innerHTML = `<span class="sizes__load">${esc(r.message)}</span>`; return; }
    const first = !CAT.products.length;
    CAT = r.data;
    if (!P().length) { sizes.innerHTML = '<span class="sizes__load">Produk belum tersedia.</span>'; return; }
    if (first) { const b = P().findIndex(p => p.terlaris); cur = b > -1 ? b : 0; gsap.set(packSize, { scale: packScale(P()[cur]) }); setPackImage(P()[cur]); }
    cur = Math.min(cur, P().length - 1);
    renderSizes(); fillPanel(false); renderCart(); buildLineup();
    $$('[data-wa]').forEach(a => (a.href = waUrl(CAT.toko.wa, '')));
    const waTxt = String(CAT.toko.wa || '').replace(/^62(\d{3})(\d{4})(\d+)$/, '+62 $1-$2-$3');
    $$('[data-wa-label]').forEach(el => (el.textContent = waTxt.startsWith('+') ? waTxt : '+' + waTxt));
    $$('[data-address]').forEach(el => (el.textContent = CAT.toko.alamat || ''));
    writeProductLd();
    const fp = $('[data-faq-prices]');
    if (fp) { const t = P().map(p => `${p.ukuran} (${rupiah(p.harga)})`); fp.textContent = t.length > 1 ? t.slice(0, -1).join(', ') + ' dan ' + t[t.length - 1] : t.join(''); }
    writeFaqLd();
  }
  // data terstruktur FAQ dari isi bagian tanya jawab
  function writeFaqLd() {
    const items = $$('.faq__item'); if (!items.length) return;
    let el = $('#ldFaq'); if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'ldFaq'; document.head.appendChild(el); }
    el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(d => ({
      '@type': 'Question', name: d.querySelector('summary').textContent.trim(), acceptedAnswer: { '@type': 'Answer', text: d.querySelector('.faq__a').textContent.trim() } })) });
  }
  // data terstruktur Product untuk Google: harga, ketersediaan & pre-order diambil dari katalog terkini
  function writeProductLd() {
    const el = $('#ldProduct'); if (!el || !P().length) return;
    const base = 'https://amplangsejati.vercel.app/', abs = u => new URL(u, base).href;
    const offers = P().map(p => ({
      '@type': 'Offer', sku: p.id, name: `${p.nama} ${p.ukuran}`, price: String(p.harga), priceCurrency: 'IDR', url: base + '#produk',
      availability: 'https://schema.org/' + (p.stok > 0 ? 'InStock' : poOpen(p) ? 'PreOrder' : 'OutOfStock'),
      itemCondition: 'https://schema.org/NewCondition', seller: { '@id': base + '#toko' }
    }));
    const prices = P().map(p => Number(p.harga) || 0);
    const d = {
      '@context': 'https://schema.org', '@type': 'Product', name: P()[0].nama || 'Amplang Bandeng', brand: { '@type': 'Brand', name: (CAT.toko && CAT.toko.nama) || 'Amplang Sejati' },
      description: 'Amplang bandeng khas Kalimantan: camilan gurih dan renyah dari ikan bandeng pilihan. Tersedia kemasan ' + P().map(p => p.ukuran).join(', ') + '.',
      image: [abs('assets/img/og-image.jpg'), ...P().map(p => abs(packFor(p)[0]))],
      offers: { '@type': 'AggregateOffer', priceCurrency: 'IDR', lowPrice: String(Math.min(...prices)), highPrice: String(Math.max(...prices)), offerCount: String(offers.length), offers }
    };
    el.textContent = JSON.stringify(d);
  }
  $('#year').textContent = new Date().getFullYear();
  renderCart();
  loadCatalog().then(() => {
    const q = new URLSearchParams(location.search).get('pesanan');
    if (q) { const last = store.get('as-pesanan', {}); openTrack({ kode: q, wa4: last.kode === q ? last.wa4 : '', auto: true }); }
  });
  loadReviews();
})();
