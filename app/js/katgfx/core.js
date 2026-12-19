/* KatGfx – procedūrinė prekių grafika kataloge (be nuotraukų kopijavimo).
   Vaizdas kiekvienai prekei kuriamas iš jos parametrų: kategorija, subkategorija, matmenys mm, spalva (HEX arba NCS), medžiaga/paviršius.
   Branduolys: eilučių normalizavimas (CSV/JSON), deterministinis atsitiktinumas pagal ID, spalvų įrankiai, LRU talpykla,
   tingus miniatiūrų generavimas eilėje (LOD: 'thumb' – 2D miniatiūra, 'detail' – didesnis vaizdas / 3D).
   Kategorijų generatoriai registruojami: N.KatGfx.register(raktas, { thumb(ctx, item, size, R), detail?(host, item, R), label? }).
   ctx – CanvasRenderingContext2D (size × size), R – pagalbinių funkcijų rinkinys (rng, spalvos, piešimas).
   Veikia ir be DOM (Node testams su node-canvas nėra – testai Playwright). */
(function () {
  const N = (window.N = window.N || {});
  const K = (N.KatGfx = N.KatGfx || {});
  K.version = 1;

  /* ---------- Kategorijos ---------- */
  // raktas – vidinis; aliasai – kaip gali būti parašyta duomenyse (lt / en)
  K.CATS = {
    tiles: { name: 'Plytelės', alias: ['plytelės', 'plyteles', 'plytelė', 'tiles', 'tile'] },
    paint: { name: 'Dažai', alias: ['dažai', 'dazai', 'paint', 'tinkas', 'glaistas'] },
    lights: { name: 'Šviestuvai', alias: ['šviestuvai', 'sviestuvai', 'šviestuvas', 'lights', 'lighting'] },
    art: { name: 'Paveikslai', alias: ['paveikslai', 'paveikslas', 'art', 'posters', 'plakatai'] },
    sanitary: { name: 'Santechnika', alias: ['santechnika', 'sanitary', 'bathroom'] },
    floor: { name: 'Grindys', alias: ['grindys', 'grindų danga', 'floor', 'flooring', 'parketas', 'laminatas'] },
    doors: { name: 'Durys', alias: ['durys', 'doors', 'door'] },
    furniture: { name: 'Baldai', alias: ['baldai', 'furniture', 'baldas'] },
    textile: { name: 'Tekstilė', alias: ['tekstilė', 'tekstile', 'textile', 'kilimai', 'užuolaidos'] },
    decor: { name: 'Dekoras', alias: ['dekoras', 'decor', 'dekoracijos'] },
    garden: { name: 'Sodas', alias: ['sodas', 'garden', 'lauko baldai', 'aplinka'] },
    windows: { name: 'Langai', alias: ['langai', 'langas', 'windows', 'window', 'stogo langai', 'stoglangiai'] },
    stairs: { name: 'Laiptai', alias: ['laiptai', 'stairs', 'staircase'] },
    railings: { name: 'Turėklai', alias: ['turėklai', 'tureklai', 'railings', 'railing'] },
    roofing: { name: 'Stogų dangos', alias: ['stogų dangos', 'stogo danga', 'stogai', 'čerpės', 'roofing', 'roof'] },
  };
  const ALIAS = {};
  Object.entries(K.CATS).forEach(([k, c]) => { ALIAS[k] = k; c.alias.forEach((a) => (ALIAS[a.toLowerCase()] = k)); });
  K.catKey = (s) => ALIAS[String(s || '').trim().toLowerCase()] || 'decor';

  /* ---------- Deterministinis atsitiktinumas ---------- */
  K.hash = (s) => { let h = 2166136261 >>> 0; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  K.rng = (seed) => { let a = typeof seed === 'number' ? seed >>> 0 : K.hash(seed); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  /* ---------- Spalvos ---------- */
  const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));
  K.hexToRgb = (h) => { h = String(h || '').replace('#', '').trim(); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return isFinite(n) && h.length === 6 ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : null; };
  K.rgbToHex = (r) => '#' + r.map((v) => clamp(Math.round(v)).toString(16).padStart(2, '0')).join('');
  K.mix = (a, b, t) => { const A = K.hexToRgb(a) || [128, 128, 128], B = K.hexToRgb(b) || [128, 128, 128]; return K.rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); };
  K.shade = (h, k) => (k >= 0 ? K.mix(h, '#ffffff', k) : K.mix(h, '#000000', -k));
  K.lum = (h) => { const c = K.hexToRgb(h) || [128, 128, 128]; return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
  /** NCS (pvz. „S 2030-Y90R“, „S 0500-N“) → apytikslis HEX (aproksimacija peržiūrai, ne spalvų matavimas). */
  K.ncsToHex = (s) => {
    const m = String(s || '').toUpperCase().replace(/\s+/g, ' ').match(/S?\s*(\d{2})(\d{2})-(N|([RGBY])(\d{2})?([RGBY])?)/);
    if (!m) return null;
    const black = +m[1] / 100, chroma = +m[2] / 100;
    const HUE = { Y: 60, R: 0, B: 240, G: 120 };
    let hue = 0;
    if (m[3] !== 'N') { const a = HUE[m[4]], pct = m[5] ? +m[5] / 100 : 0, b = m[6] ? HUE[m[6]] : a; let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360; hue = (a + d * pct + 360) % 360; }
    // HSL aproksimacija: šviesumas mažėja su juodumu, sodrumas – su chromatiškumu
    const l = (1 - black) * (1 - chroma * 0.5), sat = m[3] === 'N' ? 0 : Math.min(1, chroma * 1.6);
    const C = (1 - Math.abs(2 * l - 1)) * sat, X = C * (1 - Math.abs(((hue / 60) % 2) - 1)), M = l - C / 2;
    const [r, g, b] = hue < 60 ? [C, X, 0] : hue < 120 ? [X, C, 0] : hue < 180 ? [0, C, X] : hue < 240 ? [0, X, C] : hue < 300 ? [X, 0, C] : [C, 0, X];
    return K.rgbToHex([(r + M) * 255, (g + M) * 255, (b + M) * 255]);
  };
  const NAMED = { balta: '#f4f4f1', white: '#f4f4f1', juoda: '#1d1d1f', black: '#1d1d1f', pilka: '#8d9096', grey: '#8d9096', gray: '#8d9096', smėlio: '#d8c7a6', beige: '#d8c7a6',
    ruda: '#7a5537', brown: '#7a5537', ąžuolas: '#b8925c', oak: '#b8925c', riešutas: '#6b4a32', walnut: '#6b4a32', mėlyna: '#3c5f8f', blue: '#3c5f8f', žalia: '#5f7f5a', green: '#5f7f5a',
    raudona: '#a8403a', red: '#a8403a', geltona: '#e0c050', yellow: '#e0c050', auksas: '#c8a24a', gold: '#c8a24a', chromas: '#c9ccd1', chrome: '#c9ccd1', žalvaris: '#b5924c', brass: '#b5924c' };
  /** Prekės spalva: HEX → NCS → spalvos pavadinimas → stabilus spalvos parinkimas pagal ID. */
  K.colorOf = (it) => {
    const raw = String(it.color || '').trim();
    const hex = raw.match(/#?[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i);
    if (hex && K.hexToRgb(hex[0])) return K.rgbToHex(K.hexToRgb(hex[0]));
    const ncs = K.ncsToHex(raw); if (ncs) return ncs;
    const low = raw.toLowerCase(); for (const [k, v] of Object.entries(NAMED)) if (low.includes(k)) return v;
    const r = K.rng('c' + it.id); return K.rgbToHex([90 + r() * 140, 90 + r() * 140, 90 + r() * 140]);
  };

  /* ---------- Eilučių normalizavimas ---------- */
  // Stulpeliai: ID | kategorija | subkategorija | pavadinimas | gamintojas | parduotuvė | kaina € | vnt. | matmenys mm | spalva HEX/NCS | medžiaga/paviršius | nuoroda | data
  const COLS = ['id', 'cat', 'sub', 'name', 'maker', 'shop', 'price', 'unit', 'dims', 'color', 'material', 'url', 'date'];
  /** „600×600×10“, „600x1200“, „Ø300×150“, „W 800 H 2000“ → { w, h, d, round } mm. */
  K.parseDims = (s) => {
    const t = String(s || '').replace(/,/g, '.').toLowerCase();
    const round = /ø|⌀|d=|skersm/.test(t);
    const nums = (t.match(/\d+(\.\d+)?/g) || []).map(Number).filter((v) => v > 0);
    return { w: nums[0] || 0, h: nums[1] || nums[0] || 0, d: nums[2] || 0, round };
  };
  K.normalize = (row) => {
    const o = Array.isArray(row) ? Object.fromEntries(COLS.map((k, i) => [k, row[i]])) : Object.assign({}, row);
    const it = {
      id: String(o.id || o.ID || '').trim(), catRaw: o.cat || o.kategorija || '', sub: String(o.sub || o.subkategorija || '').trim().toLowerCase(),
      name: String(o.name || o.pavadinimas || '').trim(), maker: o.maker || o.gamintojas || '', shop: o.shop || o.parduotuvė || o.parduotuve || '',
      price: +String(o.price != null ? o.price : o.kaina || '').replace(',', '.') || 0, unit: o.unit || o.vnt || 'vnt.',
      dimsRaw: o.dims || o.matmenys || '', color: o.color || o.spalva || '', material: String(o.material || o.medžiaga || o.medziaga || '').trim().toLowerCase(),
      url: o.url || o.nuoroda || '', date: o.date || o.data || '',
    };
    it.cat = K.catKey(it.catRaw);
    it.dims = K.parseDims(it.dimsRaw);
    it.hex = K.colorOf(it);
    return it;
  };
  /** CSV (kabliataškis, kablelis arba tab; kabutės) → normalizuotos prekės. Pirmoji eilutė – antraštė, jei joje nėra skaičių kainos stulpelyje. */
  K.parseCSV = (text) => {
    const lines = String(text || '').replace(/\r/g, '').split('\n').filter((l) => l.trim());
    if (!lines.length) return [];
    const sep = [';', '\t', ','].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
    const split = (l) => { const out = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (ch === sep && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()); };
    const head = split(lines[0]);
    const isHead = /id/i.test(head[0]) && !/^\d/.test(head[6] || '');
    return lines.slice(isHead ? 1 : 0).map(split).map(K.normalize).filter((it) => it.id);
  };

  /* ---------- Talpykla (LRU) ---------- */
  K.LRU = class { constructor(max) { this.max = max; this.m = new Map(); this.hits = 0; this.miss = 0; }
    get(k) { const v = this.m.get(k); if (v === undefined) { this.miss++; return undefined; } this.hits++; this.m.delete(k); this.m.set(k, v); return v; }
    set(k, v) { if (this.m.has(k)) this.m.delete(k); this.m.set(k, v); while (this.m.size > this.max) { const f = this.m.keys().next().value; const old = this.m.get(f); this.m.delete(f); if (old && old.close) try { old.close(); } catch (e) { /* ImageBitmap jau atlaisvintas */ } } }
    get size() { return this.m.size; } clear() { this.m.clear(); } };
  K.cache = new K.LRU(2000); // ~2000 miniatiūrų × 128² × 4 B ≈ 130 MB viršutinė riba; naršyklė dažnai suspaudžia

  /* ---------- Generatorių registras ---------- */
  K.R = {}; // bendri piešimo įrankiai (pildo draw.js)
  const REG = {};
  K.register = (cat, gen) => { REG[cat] = gen; };
  K.generator = (it) => REG[it.cat] || REG.fallback;
  K.registered = () => Object.keys(REG);
  /* ---------- 3D generatoriai (parametriniai modeliai detaliai peržiūrai) ----------
     K.register3d(raktas, { label, params(it) → {...} (išparsuoti parametrai, testams), build(it, THREE) → THREE.Object3D })
     Vienetai – metrai, y aukštyn, pagrindas ant y = 0, centras x = z = 0. Miniatiūros tinklelyje lieka 2D (thumb) – 3D tik detalėje. */
  const REG3 = {};
  K.register3d = (cat, gen) => { REG3[cat] = gen; };
  K.gen3d = (it) => REG3[it.cat] || null;
  K.registered3d = () => Object.keys(REG3);

  /** Sinchroniškai nupiešia miniatiūrą į canvas (size × size). Grąžina canvas. */
  K.drawThumb = (it, size = 128, canvas) => {
    const c = canvas || (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size }));
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    const R = Object.assign({ rng: K.rng(it.id), size, hex: it.hex }, K.R);
    ctx.save();
    try { (K.generator(it) || REG.fallback).thumb(ctx, it, size, R); }
    catch (e) { (N.reportError || console.error)('katgfx.thumb ' + it.cat, e); ctx.restore(); ctx.save(); REG.fallback.thumb(ctx, it, size, R); }
    ctx.restore();
    return c;
  };
  /** Miniatiūra su talpykla: ImageBitmap (jei palaikoma) arba canvas. */
  K.thumb = (it, size = 128) => {
    const key = it.id + '|' + size + '|' + it.hex + '|' + it.dimsRaw + '|' + it.material + '|' + it.sub;
    const hit = K.cache.get(key);
    if (hit) return hit;
    const c = K.drawThumb(it, size);
    const v = c.transferToImageBitmap ? c.transferToImageBitmap() : c;
    K.cache.set(key, v);
    return v;
  };
  /** Tinginė eilė: miniatiūros kuriamos porcijomis per laisvą laiką (≤ budget ms kadre). cb(it, bitmap). */
  K.queue = (() => {
    let q = [], running = false;
    const idle = typeof requestIdleCallback === 'function' ? requestIdleCallback : (f) => setTimeout(() => f({ timeRemaining: () => 8 }), 0);
    const pump = (dl) => { const t0 = performance.now(); while (q.length && (dl.timeRemaining() > 2 || performance.now() - t0 < 6)) { const j = q.shift(); if (j.cancelled) continue; j.cb(j.it, K.thumb(j.it, j.size)); } if (q.length) idle(pump); else running = false; };
    return { push(it, size, cb) { const j = { it, size, cb, cancelled: false }; q.push(j); if (!running) { running = true; idle(pump); } return () => (j.cancelled = true); }, clear() { q = []; }, get length() { return q.length; } };
  })();

  /* ---------- Asinchroninės miniatiūros (Web Worker telkinys) ---------- */
  // K.thumbAsync(it, size, { signal }) → Promise<ImageBitmap|canvas> su .cancel(). Ta pati LRU talpykla ir tas pats raktas kaip K.thumb.
  // Worker'iai (hardwareConcurrency − 1, ≤ 4) piešia tais pačiais generatoriais į OffscreenCanvas → vaizdas identiškas sinchroniniam.
  // Eilė pagrindinėje gijoje: kiekvienam worker'iui ≤ 2 užklausos vykdomos; atšaukta dar neišsiųsta užklausa tiesiog išmetama.
  // Be Worker / OffscreenCanvas (arba K.workers.enabled = false) – per esamą K.queue.
  const thumbKey = (it, size) => it.id + '|' + size + '|' + it.hex + '|' + it.dimsRaw + '|' + it.material + '|' + it.sub;
  const SRC = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
  const W = (K.workers = { enabled: true, pool: [], url: SRC ? SRC.replace(/core\.js(\?.*)?$/, 'worker.js') : '', broken: false, cats: null, mainOnly: new Set(),
    stats: { requested: 0, hits: 0, posted: 0, received: 0, drawn: 0, cancelledQueued: 0, cancelledInFlight: 0, skippedInWorker: 0, fallback: 0, failed: 0 } });
  const AW = W.stats;
  W.supported = () => W.enabled && !W.broken && !!W.url && typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function';
  let pend = [], jobs = new Map(), seq = 0, pumpQ = false;
  const PER = 2;
  const plain = (it) => { const o = {}; for (const k in it) if (k[0] !== '_' && typeof it[k] !== 'function') o[k] = it[k]; return o; };
  const settle = (job, ok, v) => { jobs.delete(job.key); for (const r of job.refs) if (!r.done) { r.done = true; ok ? r.res(v) : r.rej(v); } job.refs = []; };
  const toMain = (job) => { // atsarginis kelias – sinchroninė eilė pagrindinėje gijoje
    AW.fallback++;
    job.state = 'main';
    job.mainCancel = K.queue.push(job.it, job.size, (it, bmp) => settle(job, true, bmp));
  };
  const spawn = () => {
    const n = Math.max(1, Math.min(4, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2) - 1));
    for (let i = 0; i < n; i++) {
      let w; try { w = new Worker(W.url); } catch (e) { W.broken = true; break; }
      const slot = { w, busy: new Map(), ready: false };
      w.onmessage = (e) => onMsg(slot, e.data);
      w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); breakAll(); };
      W.pool.push(slot);
    }
    if (W.broken && !W.pool.length) breakAll();
  };
  const breakAll = () => { // worker'io įkelti nepavyko (pvz. file://) – visa eilė į pagrindinę giją
    W.broken = true;
    const left = pend.concat(...W.pool.map((s) => [...s.busy.values()])); pend = [];
    W.pool.forEach((s) => { try { s.w.terminate(); } catch (e) { /* jau baigtas */ } }); W.pool = [];
    left.forEach((job) => { if (job.refs.some((r) => !r.done)) toMain(job); });
  };
  const onMsg = (slot, m) => {
    if (m.ready !== undefined) { slot.ready = !!m.ready; if (!m.ready) return breakAll(); W.cats = new Set(m.cats); return schedule(); }
    const job = slot.busy.get(m.id); slot.busy.delete(m.id);
    AW.received++; if (m.drawn) slot.drawn = m.drawn; AW.drawn = W.pool.reduce((a, s) => a + (s.drawn || 0), 0);
    if (job) {
      if (m.skipped) { AW.skippedInWorker++; }
      else if (m.fail) { AW.failed++; W.mainOnly.add(job.it.cat); if (job.refs.some((r) => !r.done)) toMain(job); else jobs.delete(job.key); }
      else if (m.bmp) { K.cache.set(job.key, m.bmp); settle(job, true, m.bmp); } // ir atšaukus vykdomą – rezultatas lieka talpykloje
    } else if (m.bmp) m.bmp.close();
    schedule();
  };
  const schedule = () => { if (!pumpQ) { pumpQ = true; queueMicrotask(pump); } };
  const pump = () => {
    pumpQ = false;
    if (!pend.length) return;
    for (const slot of W.pool) {
      if (!slot.ready) continue;
      while (slot.busy.size < PER && pend.length) {
        const job = pend.shift();
        if (job.state !== 'queued') continue;
        const cat = job.it.cat; // worker'yje nėra šios kategorijos generatoriaus arba jis ten lūžta – piešiame pagrindinėje gijoje
        if (W.mainOnly.has(cat) || (W.cats && !W.cats.has(cat) && K.registered().includes(cat))) { toMain(job); continue; }
        job.state = 'posted'; job.slot = slot; job.id = ++seq; slot.busy.set(job.id, job); AW.posted++;
        slot.w.postMessage({ id: job.id, item: plain(job.it), size: job.size });
      }
    }
  };
  const cancelRef = (job, r) => {
    if (r.done) return; r.done = true; r.rej(Object.assign(new Error('atšaukta'), { name: 'AbortError' }));
    if (job.refs.some((x) => !x.done)) return; // kiti dar laukia to paties vaizdo
    if (job.state === 'queued') { job.state = 'cancelled'; AW.cancelledQueued++; jobs.delete(job.key); }
    else if (job.state === 'posted') { AW.cancelledInFlight++; job.slot.w.postMessage({ cancel: job.id }); jobs.delete(job.key); job.refs = []; }
    else if (job.state === 'main') { if (job.mainCancel) job.mainCancel(); AW.cancelledQueued++; jobs.delete(job.key); }
  };
  K.thumbAsync = (it, size = 128, opts = {}) => {
    AW.requested++;
    const key = thumbKey(it, size), hit = K.cache.get(key);
    let r = {}; const p = new Promise((res, rej) => { r.res = res; r.rej = rej; });
    p.cancel = () => {}; p.catch(() => { /* atšaukta miniatiūra – atmetimas tyčinis, nereikia „unhandled rejection“ */ });
    if (hit) { AW.hits++; r.res(hit); return p; }
    let job = jobs.get(key);
    if (!job) {
      job = { key, it, size, refs: [], state: 'queued' }; jobs.set(key, job);
      if (W.supported()) { if (!W.pool.length) spawn(); }
      if (W.supported() && W.pool.length) { pend.push(job); schedule(); } else toMain(job);
    }
    job.refs.push(r);
    p.cancel = () => cancelRef(job, r);
    if (opts.signal) { if (opts.signal.aborted) p.cancel(); else opts.signal.addEventListener('abort', p.cancel, { once: true }); }
    return p;
  };
  K.thumbAsync.pending = () => pend.filter((j) => j.state === 'queued').length + W.pool.reduce((a, s) => a + s.busy.size, 0);
  /** Atšaukia visas laukiančias (dar neišsiųstas) užklausas. */
  K.thumbAsync.clear = () => { for (const job of pend) if (job.state === 'queued') { job.state = 'cancelled'; AW.cancelledQueued++; jobs.delete(job.key); for (const r of job.refs) if (!r.done) { r.done = true; r.rej(Object.assign(new Error('atšaukta'), { name: 'AbortError' })); } } pend = []; };

  /* ---------- Atsarginis generatorius ---------- */
  K.register('fallback', { label: 'Bendras', thumb(ctx, it, s, R) {
    ctx.fillStyle = '#f3f2ef'; ctx.fillRect(0, 0, s, s);
    const w = it.dims.w || 1, h = it.dims.h || w, k = (s * 0.7) / Math.max(w, h);
    const bw = Math.max(8, w * k), bh = Math.max(8, h * k);
    ctx.fillStyle = it.hex; ctx.fillRect((s - bw) / 2, (s - bh) / 2, bw, bh);
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.strokeRect((s - bw) / 2 + 0.5, (s - bh) / 2 + 0.5, bw - 1, bh - 1);
  } });
})();
