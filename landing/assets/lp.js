/* Texas Ranchers ad landing pages: the one script every page shares (build/src/lp.js -> ranchers/assets/lp.js).
   The page is complete without it (links go to the default variant); this adds: UTM forwarding on every store link,
   piece / colour / size picking with the matching Shopify ?variant=, the gallery counter and the lazy 360, the sticky
   add-to-cart bar, and the offer switch-off at its end time. No third-party code. */
(() => {
  'use strict';
  const doc = document, html = doc.documentElement;
  const node = doc.getElementById('lp-data');
  if (!node) return;
  const D = JSON.parse(node.textContent);
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => [...r.querySelectorAll(s)];
  const money = (v) => '$' + (Number.isInteger(v) ? v : v.toFixed(2));
  const behavior = () => (RM.matches ? 'auto' : 'smooth');

  /* ---- store links carry the visitor's ad parameters (or a label for visits without any) */
  let q;
  try { q = new URLSearchParams(location.search); } catch (e) { q = new URLSearchParams(); }
  const fwd = [];
  for (const k of D.forward) { const v = q.get(k); if (v) fwd.push([k, v]); }
  const has = (k) => fwd.some((p) => p[0] === k);
  if (!has('utm_source')) for (const k of Object.keys(D.fallback)) if (!has(k)) fwd.push([k, D.fallback[k]]);
  if (!has('utm_campaign')) fwd.push(['utm_campaign', D.campaign]);
  if (!has('utm_content')) fwd.push(['utm_content', html.dataset.hook === 'b' ? 'hook_b' : 'hook_a']);
  const storeURL = (path) => {
    const u = new URL(path, D.store);
    for (const [k, v] of fwd) u.searchParams.set(k, v);
    return u.href;
  };
  $$('a[data-store]').forEach((a) => { a.href = storeURL(a.dataset.store); });

  /* ---- the offer turns itself off at its end time (the head script already hid it if the page opened later) */
  const ends = Date.parse(D.offerEnds);
  const left = ends - Date.now();
  if (left > 0 && left < 864e5) setTimeout(() => html.setAttribute('data-offer', 'off'), left + 500);

  /* ---- pieces, colours, sizes */
  const P = D.pieces;
  const st = {};
  for (const p of P) st[p.id] = { c: p.def, s: null };
  let cur = P[0];
  const ttl = $('[data-ttl]'), price = $('[data-price]'), pcol = $('[data-pcol]');
  const ctas = $$('[data-cta]');
  const live = $('[data-live]');
  const say = (t) => { if (live) { live.textContent = ''; requestAnimationFrame(() => { live.textContent = t; }); } };
  const colourOf = (p, n) => p.colours.find((c) => c.n === n) || p.colours[0];
  const variant = (p, c, s) => p.v[c + '|' + (s || '')];
  let asking = 0;

  function update() {
    const p = cur, s = st[p.id], col = colourOf(p, s.c);
    const sized = p.sizes.length > 0;
    let path = '/products/' + p.handle, label = 'Add to cart · ' + money(p.price), need = false, out = false;
    if (sized && !s.s) {
      const first = p.sizes.map((z) => variant(p, s.c, z)).find((x) => x && x[1]);
      if (first) path += '?variant=' + first[0];
      need = true;
      if (asking) label = 'Choose your size';
    } else {
      const v = variant(p, s.c, sized ? s.s : '');
      if (v && v[1]) path += '?variant=' + v[0];
      else { out = true; label = 'Sold out'; }
    }
    const href = storeURL(path);
    for (const a of ctas) {
      a.href = href;
      const t = a.querySelector('[data-cta-t]');
      if (t) t.textContent = a.dataset.short ? (out ? 'Sold out' : need && asking ? 'Choose size' : 'Add to cart') : label;
      a.dataset.need = need ? '1' : '';
      if (out) a.setAttribute('aria-disabled', 'true'); else a.removeAttribute('aria-disabled');
    }
    if (ttl) ttl.textContent = p.title;
    if (price) price.textContent = money(p.price);
    if (pcol) pcol.textContent = p.colours.length === 1 && p.showColour ? '· ' + col.n : '';
    $$('[data-sum-t]').forEach((n) => { n.textContent = p.title; });
    $$('[data-sum-c]').forEach((n) => { n.textContent = [col.n, sized && s.s ? 'Size ' + s.s : ''].filter(Boolean).join(' · '); });
    $$('[data-sum-p]').forEach((n) => { n.textContent = money(p.price); });
    const sti = $('[data-st-img]');
    if (sti && sti.getAttribute('src') !== col.thumb) sti.src = col.thumb;
  }

  function paintOptions(p) {
    const box = $(`.opts[data-piece="${p.id}"]`);
    if (!box) return;
    const s = st[p.id];
    $$('.sw', box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === s.c)));
    $$('.sz', box).forEach((b) => {
      const v = variant(p, s.c, b.dataset.s);
      const ok = !!(v && v[1]);
      b.disabled = !ok;
      b.setAttribute('aria-label', b.dataset.s + (ok ? '' : ', sold out in ' + s.c));
      b.setAttribute('aria-pressed', String(ok && b.dataset.s === s.s));
    });
    if (s.s) {
      const v = variant(p, s.c, s.s);
      if (!v || !v[1]) { s.s = null; say(`Size sold out in ${s.c}. Choose another size.`); }
    }
  }

  /* ---- the gallery: five angles (one strip per colourway) and a 360 that loads and plays only when shown */
  const gal = $('[data-gal]');
  const track = gal && $('.track', gal);
  const slides = track ? $$('.slide', track) : [];
  const strips = track ? $$('.strip', track) : [];
  const vs = track && $('.s360', track);
  const video = vs && $('video', vs);
  const poster = vs && $('img', vs);
  const count = gal && $('[data-count]', gal);
  let shown = 0, vsrc = '', vReady = false;
  const warm = {};
  function warmStrip(col) {
    if (warm[col.strip.m]) return warm[col.strip.m];
    const im = new Image();
    im.sizes = D.stripSizes;
    im.srcset = `${col.strip.m} 3600w, ${col.strip.l} 5400w`;
    im.src = col.strip.m;
    warm[col.strip.m] = im.decode ? im.decode().catch(() => {}) : Promise.resolve();
    return warm[col.strip.m];
  }
  async function showColour(p, name) {
    const col = colourOf(p, name);
    await warmStrip(col);
    if (cur !== p || st[p.id].c !== name) return;
    strips.forEach((im, i) => {
      im.srcset = `${col.strip.m} 3600w, ${col.strip.l} 5400w`;
      im.src = col.strip.m;
      im.alt = `${p.title} in ${col.n}, ${D.angles[i]}`;
    });
    if (vs) {
      vs.dataset.poster = col.poster;
      vs.dataset.video = col.video;
      vs.setAttribute('aria-label', `${p.title} in ${col.n}, 360 view`);
      if (poster && poster.getAttribute('src')) poster.src = col.poster;
      if (vsrc) { loadVideo(); if (shown === slides.length - 1) playVideo(); }
    }
  }
  function armPoster() { if (poster && !poster.getAttribute('src')) poster.src = vs.dataset.poster; }
  function loadVideo() {
    if (!video) return;
    if (vsrc === vs.dataset.video && vReady) return;
    vsrc = vs.dataset.video;
    vReady = true;
    vs.classList.remove('live');
    video.src = vsrc;
    video.load();
  }
  function playVideo() {
    if (!video) return;
    if (RM.matches && !vs.dataset.go) { vs.classList.add('idle'); return; }
    loadVideo();
    const go = video.play();
    if (go && go.catch) go.catch(() => vs.classList.add('idle'));
  }
  function pauseVideo() { if (video && !video.paused) video.pause(); }
  if (video) {
    video.addEventListener('playing', () => { vs.classList.add('live'); vs.classList.remove('idle'); });
    video.addEventListener('ended', () => vs.classList.add('idle'));
    const pb = $('.play', vs);
    if (pb) pb.addEventListener('click', () => { vs.dataset.go = '1'; vs.classList.remove('idle'); if (video.ended) video.currentTime = 0; playVideo(); });
  }
  if (track && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => {
      for (const en of ents) {
        const i = slides.indexOf(en.target);
        if (en.isIntersecting && en.intersectionRatio >= 0.6) {
          shown = i;
          if (count) count.textContent = String(i + 1);
        }
        if (en.target === vs) {
          if (en.intersectionRatio > 0) armPoster();
          if (en.intersectionRatio >= 0.6) playVideo(); else pauseVideo();
        }
      }
    }, { root: track, threshold: [0, 0.6, 1] });
    slides.forEach((s) => io.observe(s));
  }
  const go = (i) => track && track.scrollTo({ left: i * track.clientWidth, behavior: behavior() });
  $$('[data-go360]').forEach((b) => b.addEventListener('click', () => go(slides.length - 1)));
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const n = Math.max(0, Math.min(slides.length - 1, shown + Number(b.dataset.step)));
    go(n);
  }));
  if (track) track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(Math.max(0, Math.min(slides.length - 1, shown + (e.key === 'ArrowRight' ? 1 : -1)))); }
  });

  /* ---- choosing: pieces (tabs or thumbs), colours, sizes. Warm the next strip on pointer-down, act on click */
  function setPiece(id) {
    const p = P.find((x) => x.id === id);
    if (!p || p === cur) return;
    cur = p;
    asking = 0;
    $$('[data-piece-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pieceBtn === id)));
    $$('.opts[data-piece]').forEach((b) => { b.hidden = b.dataset.piece !== id; });
    $$('.det-p[data-piece]').forEach((b) => { b.hidden = b.dataset.piece !== id; });
    $$('[data-pline]').forEach((n) => { n.textContent = p.line || ''; });
    paintOptions(p);
    if (track) track.scrollTo({ left: 0, behavior: 'auto' });
    showColour(p, st[p.id].c);
    update();
    say(`${p.title}, ${money(p.price)}`);
  }
  doc.addEventListener('pointerdown', (e) => {
    const sw = e.target.closest('.sw');
    if (sw) { const p = P.find((x) => x.id === sw.closest('.opts').dataset.piece); if (p) warmStrip(colourOf(p, sw.dataset.c)); return; }
    const pb = e.target.closest('[data-piece-btn]');
    if (pb) { const p = P.find((x) => x.id === pb.dataset.pieceBtn); if (p) warmStrip(colourOf(p, st[p.id].c)); }
  }, { passive: true });
  doc.addEventListener('click', (e) => {
    const pb = e.target.closest('[data-piece-btn]');
    if (pb) { setPiece(pb.dataset.pieceBtn); return; }
    const sw = e.target.closest('.sw');
    if (sw) {
      const p = P.find((x) => x.id === sw.closest('.opts').dataset.piece);
      if (!p || st[p.id].c === sw.dataset.c) return;
      st[p.id].c = sw.dataset.c;
      paintOptions(p);
      showColour(p, sw.dataset.c);
      update();
      say(sw.dataset.c);
      return;
    }
    const sz = e.target.closest('.sz');
    if (sz && !sz.disabled) {
      const p = P.find((x) => x.id === sz.closest('.opts').dataset.piece);
      if (!p) return;
      st[p.id].s = sz.dataset.s;
      asking = 0;
      sz.closest('.szs').classList.remove('ask');
      paintOptions(p);
      update();
      say('Size ' + sz.dataset.s);
      return;
    }
    const a = e.target.closest('[data-cta]');
    if (a) {
      if (a.dataset.need === '1') { e.preventDefault(); askSize(); }
      else if (a.hasAttribute('aria-disabled')) e.preventDefault();
    }
  });
  function askSize() {
    const box = $(`.opts[data-piece="${cur.id}"] .szs`);
    if (!box) return;
    asking = 1;
    box.classList.add('ask');
    update();
    say('Choose your size first');
    const r = box.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 100) box.scrollIntoView({ block: 'center', behavior: behavior() });
    const b = box.querySelector('.sz:not(:disabled)');
    if (b) b.focus({ preventScroll: true });
  }

  /* ---- the sticky bar: in once the buy box's button scrolls away, out while the closing button is on screen */
  const sticky = $('[data-sticky]');
  const heroCta = $('.buy [data-cta]');
  const closeCta = $('.close [data-cta]');
  if (sticky && heroCta && 'IntersectionObserver' in window) {
    let past = false, closeIn = false;
    const set = () => {
      const on = past && !closeIn;
      sticky.classList.toggle('on', on);
      if (on) sticky.removeAttribute('inert'); else sticky.setAttribute('inert', '');
      sticky.setAttribute('aria-hidden', String(!on));
    };
    new IntersectionObserver(([en]) => { past = !en.isIntersecting && en.boundingClientRect.top < 0; set(); }).observe(heroCta);
    if (closeCta) new IntersectionObserver(([en]) => { closeIn = en.isIntersecting; set(); }).observe(closeCta);
    set();
  }

  for (const p of P) paintOptions(p);
  update();
  html.classList.add('ready');
})();
