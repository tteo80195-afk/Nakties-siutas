/* KatGfx peržiūros puslapis (app/katalogas-grafika.html): virtualizuotas miniatiūrų tinklelis, filtrai, detali kortelė.
   - DOM'e tik matomos eilutės + buferis; langeliai (su canvas) pernaudojami: indeksas i → pool[i % pool.length].
   - Miniatiūros tingiai per N.KatGfx.queue; LOD: ritinant greitai – tik spalvų blokai, sustojus – pilnos miniatiūros.
   - 100 000 bandomųjų prekių kuriama iš įkelto rinkinio variacijų (deterministiškai pagal eilės numerį).
   API testams: N.KatGfx.grid = { items, view, load(items), generate(n), apply(), set(filtrai), open(it), close(), stats(), timing }. */
(function () {
  const N = window.N, K = N.KatGfx;
  const $ = (s) => document.querySelector(s);
  const THUMB = 128, CELL_W = 164, CELL_H = 212, GAP = 12, BUF_ROWS = 2, FAST = 1.6; // FAST – px/ms, nuo kurio rodomi tik spalvų blokai
  const fmtEur = (v) => (Math.round(v * 100) / 100).toLocaleString('lt-LT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const G = (K.grid = { items: [], view: [], timing: {}, base: [] });
  const F = (G.filters = { cat: '', sub: '', pmin: null, pmax: null, q: '', colorOn: false, color: '#b8925c', dist: 60, sort: '' });

  /* ---------- Duomenys ---------- */
  const prep = (it) => { it._s = fold(it.name + ' ' + it.maker); const c = K.hexToRgb(it.hex) || [128, 128, 128]; it._r = c[0]; it._g = c[1]; it._b = c[2]; return it; };
  G.load = (items, opts = {}) => {
    G.items = items.map((it) => (it._s ? it : prep(it)));
    if (!opts.synthetic) G.base = G.items.slice();
    G.subs = {};
    for (const it of G.items) (G.subs[it.cat] = G.subs[it.cat] || new Set()).add(it.sub);
    fillCats(); fillSubs();
    G.apply();
  };
  const SERIES = ['Aura', 'Linea', 'Nordic', 'Terra', 'Lumo', 'Vėjas', 'Rasa', 'Kopa', 'Giria', 'Smilga', 'Ūkas', 'Gintaras', 'Žaros', 'Vilnis', 'Šerkšnas', 'Pušis'];
  /** n sintetinių prekių iš įkelto rinkinio (G.base): spalvos poslinkis, kaina ±, serijos pavadinimas. Deterministiška. */
  G.generate = (n = 100000) => {
    const t0 = performance.now();
    const base = G.base.length ? G.base : G.items, out = new Array(n), L = base.length;
    if (!L) return [];
    const r = K.rng('sintetika-v1');
    for (let i = 0; i < n; i++) {
      const b = base[i % L], k = (i / L) | 0, ser = SERIES[(i + k) % SERIES.length];
      const dr = ((r() - 0.5) * 70) | 0, dg = ((r() - 0.5) * 70) | 0, db = ((r() - 0.5) * 70) | 0;
      const cr = Math.max(0, Math.min(255, b._r + dr)), cg = Math.max(0, Math.min(255, b._g + dg)), cb = Math.max(0, Math.min(255, b._b + db));
      const hex = '#' + ((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1);
      const id = 'T' + String(i + 1).padStart(6, '0');
      out[i] = { id, cat: b.cat, catRaw: b.catRaw, sub: b.sub, name: b.name + ' · ' + ser + ' ' + (k + 1), maker: b.maker, shop: b.shop,
        price: Math.round(b.price * (0.6 + r() * 0.9) * 100) / 100, unit: b.unit, dims: b.dims, dimsRaw: b.dimsRaw, color: hex, hex, material: b.material,
        url: b.url, date: b.date, synthetic: true, _s: b._s + ' ' + fold(ser) + ' ' + (k + 1), _r: cr, _g: cg, _b: cb };
    }
    G.timing.generate = performance.now() - t0;
    G.load(out, { synthetic: true });
    status(`Sugeneruota ${n.toLocaleString('lt-LT')} bandomųjų prekių per ${G.timing.generate.toFixed(0)} ms (filtravimas ${G.timing.filter.toFixed(0)} ms).`);
    return out;
  };

  /* ---------- Filtrai ---------- */
  G.set = (o) => { Object.assign(F, o); syncInputs(); return G.apply(); };
  G.apply = () => {
    const t0 = performance.now();
    const q = fold(F.q).trim().split(/\s+/).filter(Boolean);
    const pmin = F.pmin == null || F.pmin === '' ? -Infinity : +F.pmin, pmax = F.pmax == null || F.pmax === '' ? Infinity : +F.pmax;
    const col = F.colorOn ? K.hexToRgb(F.color) : null, d2 = F.dist * F.dist;
    const out = [], A = G.items;
    for (let i = 0; i < A.length; i++) {
      const it = A[i];
      if (F.cat && it.cat !== F.cat) continue;
      if (F.sub && it.sub !== F.sub) continue;
      if (it.price < pmin || it.price > pmax) continue;
      if (col) { // „redmean“ RGB atstumas – artimas suvokiamam, pigus
        const rm = (it._r + col[0]) / 2, dr = it._r - col[0], dg = it._g - col[1], db = it._b - col[2];
        if ((((512 + rm) * dr * dr) >> 8) + 4 * dg * dg + (((767 - rm) * db * db) >> 8) > d2 * 3) continue;
      }
      if (q.length) { let ok = true; for (const w of q) if (it._s.indexOf(w) < 0) { ok = false; break; } if (!ok) continue; }
      out.push(it);
    }
    if (F.sort === 'price-asc') out.sort((a, b) => a.price - b.price);
    else if (F.sort === 'price-desc') out.sort((a, b) => b.price - a.price);
    else if (F.sort === 'name') out.sort((a, b) => (a._s < b._s ? -1 : a._s > b._s ? 1 : 0));
    G.view = out;
    G.timing.filter = performance.now() - t0;
    $('#kg-count').textContent = `Rodoma ${out.length.toLocaleString('lt-LT')} iš ${A.length.toLocaleString('lt-LT')}`;
    layout(true);
    return out.length;
  };

  /* ---------- Virtualus tinklelis ---------- */
  const scroller = () => $('#kg-scroll'), sizer = () => $('#kg-sizer');
  let pool = [], cols = 1, offX = 12, lastTop = 0, lastT = 0, fast = false, idleTimer = 0;
  const geom = () => { const s = scroller(); cols = Math.max(1, Math.floor((s.clientWidth - GAP) / (CELL_W + GAP))); offX = Math.max(GAP, Math.floor((s.clientWidth - cols * (CELL_W + GAP) + GAP) / 2)); return { rowsVis: Math.ceil(s.clientHeight / (CELL_H + GAP)) + 1 }; };
  const makeCell = () => {
    const el = document.createElement('div'); el.className = 'kg-cell'; el.tabIndex = 0;
    el.innerHTML = '<canvas width="' + THUMB + '" height="' + THUMB + '"></canvas><div class="kg-n"></div><div class="kg-p"></div>';
    const c = { el, cv: el.firstChild, ctx: el.firstChild.getContext('2d'), n: el.children[1], p: el.children[2], idx: -1, it: null, lod: '', cancel: null };
    el.addEventListener('click', () => c.it && G.open(c.it));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && c.it) G.open(c.it); });
    return c;
  };
  function layout(reset) {
    const s = scroller(); if (!s) return;
    const { rowsVis } = geom();
    const rows = Math.ceil(G.view.length / cols);
    sizer().style.height = Math.max(0, rows * (CELL_H + GAP) + GAP) + 'px';
    const need = cols * (rowsVis + BUF_ROWS * 2);
    if (need !== pool.length) {
      pool.forEach((c) => { if (c.cancel) c.cancel(); c.el.remove(); });
      pool = []; for (let i = 0; i < need; i++) { const c = makeCell(); pool.push(c); sizer().appendChild(c.el); }
    }
    if (reset) pool.forEach((c) => { c.idx = -1; });
    render();
  }
  const keyOf = (it) => it.id + '|' + THUMB + '|' + it.hex + '|' + it.dimsRaw + '|' + it.material + '|' + it.sub;
  const block = (c, it) => { // LOD 0: spalvų blokas (be generatoriaus)
    const x = c.ctx; x.fillStyle = '#efeee9'; x.fillRect(0, 0, THUMB, THUMB); x.fillStyle = it.hex; x.fillRect(14, 14, THUMB - 28, THUMB - 28); c.lod = 'block'; c.el.dataset.lod = 'block'; };
  const full = (c, it, bmp) => { if (c.it !== it) return; c.ctx.clearRect(0, 0, THUMB, THUMB); c.ctx.drawImage(bmp, 0, 0, THUMB, THUMB); c.lod = 'full'; c.el.dataset.lod = 'full'; c.cancel = null; };
  const want = (c) => {
    const it = c.it; if (!it || c.lod === 'full' || c.cancel) return;
    if (K.cache.m.has(keyOf(it))) return full(c, it, K.thumb(it, THUMB)); // jau talpykloje – iškart
    if (K.thumbAsync) { // worker'ių telkinys (arba ta pati eilė, jei nepalaikoma); nuritus langelį – užklausa atšaukiama
      const p = K.thumbAsync(it, THUMB); c.cancel = p.cancel;
      p.then((bmp) => { if (c.it === it) c.cancel = null; full(c, it, bmp); }, () => {});
    } else c.cancel = K.queue.push(it, THUMB, (j, bmp) => full(c, j, bmp));
  };
  function render() {
    const s = scroller(); if (!s || !pool.length) return;
    const top = s.scrollTop, row0 = Math.max(0, Math.floor(top / (CELL_H + GAP)) - BUF_ROWS);
    const i0 = row0 * cols, i1 = Math.min(G.view.length, i0 + pool.length);
    const vis0 = Math.floor(top / (CELL_H + GAP)) * cols, vis1 = Math.ceil((top + s.clientHeight) / (CELL_H + GAP)) * cols;
    const used = new Set();
    for (let i = i0; i < i1; i++) {
      const c = pool[i % pool.length]; used.add(c);
      if (c.idx !== i || c.it !== G.view[i]) {
        if (c.cancel) { c.cancel(); c.cancel = null; }
        const it = G.view[i]; c.idx = i; c.it = it; c.lod = '';
        const r = (i / cols) | 0, col = i % cols;
        c.el.style.transform = `translate(${offX + col * (CELL_W + GAP)}px,${GAP + r * (CELL_H + GAP)}px)`;
        c.el.style.display = ''; c.el.dataset.id = it.id; c.el.dataset.i = i;
        c.n.textContent = it.name; c.n.title = it.name; c.p.textContent = fmtEur(it.price) + (it.unit ? ' / ' + it.unit : '');
        block(c, it);
      }
      // matomi – pirmiausia (eilė FIFO), buferis – po jų
      if (!fast && i >= vis0 && i < vis1) want(c);
    }
    if (!fast) for (let i = i0; i < i1; i++) if (i < vis0 || i >= vis1) want(pool[i % pool.length]);
    pool.forEach((c) => { if (!used.has(c)) { if (c.cancel) { c.cancel(); c.cancel = null; } c.it = null; c.idx = -1; c.el.style.display = 'none'; c.el.dataset.lod = ''; } });
  }
  const onScroll = () => {
    const s = scroller(), now = performance.now(), dt = Math.max(1, now - lastT), v = Math.abs(s.scrollTop - lastTop) / dt;
    lastTop = s.scrollTop; lastT = now;
    const wasFast = fast; fast = v > FAST && dt < 200;
    if (fast && !wasFast) pool.forEach((c) => { if (c.cancel) c.cancel(); c.cancel = null; if (c.lod !== 'full') c.lod = ''; }), K.queue.clear();
    render();
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { fast = false; render(); }, 120);
  };

  /* ---------- Detali kortelė ---------- */
  let detailHandle = null;
  G.open = (it) => {
    G.close();
    const box = $('#kg-detail'), host = $('#kg-dview');
    host.innerHTML = '';
    const gen = K.generator(it), R = Object.assign({ rng: K.rng(it.id), size: 512, hex: it.hex }, K.R);
    let done = false;
    if (gen && typeof gen.detail === 'function') {
      try { detailHandle = gen.detail(host, it, R) || null; done = true; } catch (e) { (N.reportError || console.error)('katgfx.detail ' + it.cat, e); host.innerHTML = ''; }
    }
    if (!done) { const c = K.drawThumb(it, 384, Object.assign(document.createElement('canvas'), { width: 384, height: 384 })); c.className = 'kg-big'; host.appendChild(c); }
    const cat = (K.CATS[it.cat] || {}).name || it.cat;
    const rows = [['ID', it.id], ['Kategorija', cat], ['Subkategorija', it.sub], ['Gamintojas', it.maker], ['Parduotuvė', it.shop], ['Kaina', fmtEur(it.price) + (it.unit ? ' / ' + it.unit : '')],
      ['Matmenys', it.dimsRaw ? it.dimsRaw + ' mm' : '–'], ['Spalva', `<span class="kg-sw" style="background:${esc(it.hex)}"></span>${esc(it.color || '')} <span class="mu">(${esc(it.hex)})</span>`, true],
      ['Medžiaga / paviršius', it.material], ['Generatorius', (gen && gen.label) || 'Bendras'], ['Data', it.date]];
    $('#kg-dtitle').textContent = it.name;
    $('#kg-dparams').innerHTML = rows.map(([k, v, raw]) => `<tr><th>${k}</th><td>${raw ? v : esc(v || '–')}</td></tr>`).join('');
    const a = $('#kg-dlink');
    if (/^https?:\/\//.test(it.url || '')) { a.href = it.url; a.hidden = false; } else a.hidden = true;
    box.hidden = false; box.dataset.id = it.id; $('#kg-dclose').focus();
  };
  G.close = () => { if (detailHandle && detailHandle.dispose) try { detailHandle.dispose(); } catch (e) { (N.reportError || console.error)('katgfx.dispose', e); } detailHandle = null; const b = $('#kg-detail'); if (b) { b.hidden = true; $('#kg-dview').innerHTML = ''; } };

  /* ---------- Statistika ---------- */
  G.stats = () => ({ hits: K.cache.hits, miss: K.cache.miss, size: K.cache.size, max: K.cache.max, queue: K.queue.length + (K.thumbAsync ? K.thumbAsync.pending() : 0), workers: K.workers ? K.workers.pool.length : 0, cells: document.querySelectorAll('.kg-cell').length });
  const showStats = () => { const s = G.stats(), tot = s.hits + s.miss;
    $('#kg-stats').textContent = `Talpykla: ${s.size} / ${s.max} · pataikymai ${s.hits.toLocaleString('lt-LT')} · nepataikymai ${s.miss.toLocaleString('lt-LT')}${tot ? ' (' + Math.round((100 * s.hits) / tot) + ' %)' : ''} · eilėje ${s.queue} · langelių DOM'e ${s.cells}`; };

  /* ---------- Valdikliai ---------- */
  const status = (t) => { const e = $('#kg-status'); if (e) e.textContent = t; };
  G.status = status;
  function fillCats() {
    const cnt = {}; G.items.forEach((it) => (cnt[it.cat] = (cnt[it.cat] || 0) + 1));
    $('#f-cat').innerHTML = '<option value="">Visos kategorijos</option>' + Object.entries(K.CATS).map(([k, c]) => `<option value="${k}"${cnt[k] ? '' : ' disabled'}>${c.name} (${(cnt[k] || 0).toLocaleString('lt-LT')})</option>`).join('');
    $('#f-cat').value = F.cat;
  }
  function fillSubs() {
    const set = F.cat ? G.subs[F.cat] || new Set() : new Set([].concat(...Object.values(G.subs || {}).map((s) => [...s])));
    const subs = [...set].filter(Boolean).sort((a, b) => a.localeCompare(b, 'lt'));
    if (F.sub && !set.has(F.sub)) F.sub = '';
    $('#f-sub').innerHTML = '<option value="">Visos subkategorijos</option>' + subs.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
    $('#f-sub').value = F.sub;
  }
  function syncInputs() {
    $('#f-cat').value = F.cat; fillSubs();
    $('#f-pmin').value = F.pmin == null ? '' : F.pmin; $('#f-pmax').value = F.pmax == null ? '' : F.pmax;
    $('#f-q').value = F.q; $('#f-con').checked = F.colorOn; $('#f-col').value = F.color; $('#f-dist').value = F.dist; $('#f-distv').textContent = F.dist; $('#f-sort').value = F.sort;
  }
  let qTimer = 0;
  function bind() {
    $('#f-cat').addEventListener('change', (e) => { F.cat = e.target.value; fillSubs(); G.apply(); });
    $('#f-sub').addEventListener('change', (e) => { F.sub = e.target.value; G.apply(); });
    const num = (v) => (v === '' ? null : +String(v).replace(',', '.'));
    $('#f-pmin').addEventListener('input', (e) => { F.pmin = num(e.target.value); G.apply(); });
    $('#f-pmax').addEventListener('input', (e) => { F.pmax = num(e.target.value); G.apply(); });
    $('#f-q').addEventListener('input', (e) => { F.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(G.apply, G.items.length > 20000 ? 120 : 0); });
    $('#f-con').addEventListener('change', (e) => { F.colorOn = e.target.checked; G.apply(); });
    $('#f-col').addEventListener('input', (e) => { F.color = e.target.value; F.colorOn = true; $('#f-con').checked = true; G.apply(); });
    $('#f-dist').addEventListener('input', (e) => { F.dist = +e.target.value; $('#f-distv').textContent = F.dist; if (F.colorOn) G.apply(); });
    $('#f-sort').addEventListener('change', (e) => { F.sort = e.target.value; G.apply(); });
    $('#f-reset').addEventListener('click', () => G.set({ cat: '', sub: '', pmin: null, pmax: null, q: '', colorOn: false, sort: '' }));
    $('#b-file').addEventListener('click', () => $('#in-file').click());
    $('#in-file').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const items = K.parseCSV(await f.text()); e.target.value = '';
      if (!items.length) return status('Faile neradau prekių – patikrinkite stulpelius ir skirtuką (;).');
      G.load(items); status(`Įkelta ${items.length} prekių iš „${f.name}“.`);
    });
    $('#b-gen').addEventListener('click', () => { status('Generuojama…'); setTimeout(() => G.generate(100000), 20); });
    $('#b-sample').addEventListener('click', () => G.loadSample());
    $('#kg-dclose').addEventListener('click', G.close);
    $('#kg-detail').addEventListener('click', (e) => { if (e.target.id === 'kg-detail') G.close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') G.close(); });
    scroller().addEventListener('scroll', onScroll, { passive: true });
    let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => layout(true), 80); });
    setInterval(showStats, 400);
  }
  /** Numatytasis rinkinys: data/katalogas/pavyzdys.csv (puslapis app/ aplanke → ../data/…). */
  G.loadSample = async () => {
    for (const u of ['../data/katalogas/pavyzdys.csv', 'data/katalogas/pavyzdys.csv']) {
      try { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) continue; const items = K.parseCSV(await r.text()); if (!items.length) continue;
        G.load(items); status(`Įkeltas pavyzdinis rinkinys: ${items.length} prekių.`); return items.length; } catch (e) { /* bandome kitą kelią */ }
    }
    status('Pavyzdinio rinkinio įkelti nepavyko – pasirinkite CSV failą mygtuku „Įkelti CSV“.');
    G.load([]); return 0;
  };
  G.init = async () => { bind(); syncInputs(); await G.loadSample(); G.ready = true; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', G.init); else G.init();
})();
