
/* ================= ĖJIMAS 33: žingsnių ir durų garsai – procedūrinis WebAudio (be failų, be licencijų) =================
 * Dangos: parketas (medis, laminatas, vinilas, lauko terasa), plytelės (plytelės, betonas), epoksidas, mikrocementas, kamštis, guma,
 * akmuo (skalūnas, travertinas, marmuras, granitas), žolė (žolė, mulčias, žemė be dangos), žvyras, trinkelės (lauke), laiptai, kilimas.
 * Aidas (ConvolverNode, sugeneruotas 1,1 s atsakas): garaže – stiprus, dideliame tuščiame kambaryje – vidutinis, baldai slopina, lauke – nėra. Kiekvienai – 4 garso variantai, sugeneruojami vieną kartą
 * (triukšmas + filtrai + slopimas JS'e), grojami su atsitiktiniu aukščiu ±6 % ir garsumu pagal greitį.
 * Durys: atsidarant – skląstis + girgždesys, užsidarant – smūgis + skląstis (apgaubia e-view.js _doorsTick).
 * Garsumo jungiklis: mygtukas 3D vaizde (tik vaikštant), klavišas M; numatytai įjungta tyliai (0,25); localStorage 'nk-ejimas-garsas'.
 * AudioContext kuriamas tik po naudotojo veiksmo (naršyklės taisyklė). N.EjimasGarsai – API (surface, step, door, toggle, set). */
(function () {
  const N = (window.N = window.N || {});
  const T = window.THREE;
  if (!T || !N.View3D) return;
  const P = N.View3D.prototype;
  const LSK = 'nk-ejimas-garsas';
  let cfg = { on: true, vol: 0.25 };
  try { const s = JSON.parse(localStorage.getItem(LSK) || 'null'); if (s && typeof s.on === 'boolean') cfg = { on: s.on, vol: typeof s.vol === 'number' ? Math.max(0, Math.min(1, s.vol)) : 0.25 }; } catch (e) { /* numatyta */ }
  const save = () => { try { localStorage.setItem(LSK, JSON.stringify(cfg)); } catch (e) { /* pilna saugykla – nesvarbu */ } };

  /* ---------- Dangos klasifikacija ---------- */
  const SURF = ['parketas', 'plyteles', 'zole', 'laiptai', 'kilimas', 'epoksidas', 'mikrocementas', 'kamstis', 'guma', 'akmuo', 'zvyras', 'trinkeles', 'sniegas'];
  const SURF_NAMES = { parketas: 'Parketas', plyteles: 'Plytelės', zole: 'Žolė', laiptai: 'Laiptai', kilimas: 'Kilimas', epoksidas: 'Epoksidas', mikrocementas: 'Mikrocementas', kamstis: 'Kamštis', guma: 'Guma', akmuo: 'Akmuo', zvyras: 'Žvyras', trinkeles: 'Trinkelės', sniegas: 'Sniegas' };
  /** Dangos id → garso klasė. */
  function classOf(id) {
    id = String(id || '');
    if (/carpet|kilim|rug/.test(id)) return 'kilimas';
    if (/grass|bark|zol|soil|lawn|water/.test(id)) return 'zole';
    if (/gravel|zvyr/.test(id)) return 'zvyras';
    if (/cork|kamst/.test(id)) return 'kamstis';
    if (/rubber|gum/.test(id)) return 'guma';
    if (/deck|oak|wood|pine|walnut|ash|herring|chevron|lam-|vinyl|parq|board|larch|thermo/.test(id) && !/tile-wood/.test(id)) return 'parketas';
    if (/epox/.test(id)) return 'epoksidas';
    if (/micro/.test(id)) return 'mikrocementas';
    if (/out-(paving|slabs)|trinkel/.test(id)) return 'trinkeles';
    if (/slate|travertin|marble|granite|stone|akmen/.test(id)) return 'akmuo';
    return 'plyteles'; // plytelės, betonas
  }
  function inPoly(x, y, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c;
    }
    return c;
  }
  /** Danga plano taške (cm) aukšte level: laiptai → 'laiptai'; kambario / lauko zonos danga; žemė be zonos → 'zole'. */
  function surface(v, x, y, level, onStairs) {
    if (onStairs) return 'laiptai';
    const p = v && v.p;
    if (!p || !p.rooms) return 'parketas';
    let best = null;
    for (const r of p.rooms) {
      if ((r.level || 0) !== level || !r.pts || r.pts.length < 3) continue;
      if (!inPoly(x, y, r.pts)) continue;
      const out = N.isOutdoor ? N.isOutdoor(r) : false;
      // vidaus kambarys svarbesnis už lauko zoną (terasa po stogu ir pan.)
      if (!best || (best.out && !out)) best = { r, out };
    }
    if (!best) return level === 0 ? 'zole' : 'parketas';
    const r = best.r, rt = (N.ROOM_TYPES && N.ROOM_TYPES[r.type]) || {};
    const id = r.floor || rt.floor || (best.out ? 'out-paving' : 'fl-oak-natural');
    return classOf(id);
  }

  /* ---------- Aidas pagal kambarį ---------- */
  const REV = new WeakMap();
  function reverbAt(v, x, y, level) {
    const p = v && v.p;
    if (!p || !p.rooms) return 0;
    const r = p.rooms.find((q) => (q.level || 0) === level && q.pts && q.pts.length >= 3 && inPoly(x, y, q.pts));
    if (!r || (N.isOutdoor && N.isOutdoor(r))) return 0;
    let m = REV.get(p);
    if (!m || m.rev !== p._rev) { m = { rev: p._rev, by: new Map() }; REV.set(p, m); }
    if (m.by.has(r.id)) return m.by.get(r.id);
    let A = 0; for (let i = 0, j = r.pts.length - 1; i < r.pts.length; j = i++) A += (r.pts[j][0] + r.pts[i][0]) * (r.pts[j][1] - r.pts[i][1]);
    A = Math.abs(A) / 2 / 1e4;
    const items = p.items.filter((it) => (it.level || 0) === level && N.ITEMS[it.cat] && !N.ITEMS[it.cat].stairs && inPoly(it.x, it.y, r.pts)).length;
    let rv = /garage|garaz/.test(r.type || '') ? 0.55 : Math.min(0.5, Math.max(0, (A - 14) / 40) + (items === 0 && A > 10 ? 0.25 : 0));
    rv *= items <= 1 ? 1 : items <= 4 ? 0.6 : items <= 8 ? 0.35 : 0.15;
    if (/garage|garaz/.test(r.type || '')) rv = Math.max(rv, 0.45);
    rv = Math.round(rv * 100) / 100;
    m.by.set(r.id, rv);
    return rv;
  }

  /* ---------- Sintezė ---------- */
  const ambNodes = {};
  let ac = null, master = null, bufs = null, doorBufs = null, splashBufs = null, breathBufs = null, seed = 12345, wet = null, wetOut = null;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  /** Biquad juostinis / žemų / aukštų filtras (RBJ), taikomas masyvui vietoje. */
  function biquad(a, sr, type, f0, Q) {
    const w0 = (2 * Math.PI * f0) / sr, cs = Math.cos(w0), al = Math.sin(w0) / (2 * Q);
    let b0, b1, b2;
    if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < a.length; i++) {
      const x = a[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] = y;
    }
    return a;
  }
  function norm(a, peak) { let m = 1e-9; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); const k = peak / m; for (let i = 0; i < a.length; i++) a[i] *= k; return a; }
  /** Vienas žingsnio garsas (Float32Array): dangos s, variantas k. */
  function synthStep(s, sr, k) {
    const j = 1 + (k - 1.5) * 0.06; // variantų skirtumai
    const dur = s === 'zole' || s === 'zvyras' || s === 'sniegas' ? 0.2 : s === 'kilimas' || s === 'kamstis' || s === 'guma' ? 0.12 : s === 'laiptai' ? 0.2 : 0.14;
    const n = Math.round(dur * sr), a = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = rnd() * 2 - 1;
    if (s === 'parketas') {
      biquad(a, sr, 'bp', 700 * j, 1.4); biquad(a, sr, 'lp', 2500, 0.7);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * Math.exp(-t / 0.025) + 0.9 * Math.sin(2 * Math.PI * 115 * j * t) * Math.exp(-t / 0.03) + 0.25 * Math.sin(2 * Math.PI * 340 * j * t) * Math.exp(-t / 0.02); }
    } else if (s === 'plyteles') {
      const c = new Float32Array(a); biquad(a, sr, 'hp', 1800 * j, 0.8); biquad(c, sr, 'bp', 1300 * j, 3);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * Math.exp(-t / 0.008) * 1.2 + c[i] * Math.exp(-t / 0.03) * 0.8 + 0.35 * Math.sin(2 * Math.PI * 160 * t) * Math.exp(-t / 0.015); }
    } else if (s === 'zole') {
      biquad(a, sr, 'bp', 3800 * j, 0.6); biquad(a, sr, 'lp', 7000, 0.7);
      for (let i = 0; i < n; i++) { const t = i / sr, env = (1 - Math.exp(-t / 0.02)) * Math.exp(-t / 0.06), cr = 0.6 + 0.4 * Math.sin(2 * Math.PI * (40 + 20 * k) * t); b[i] = a[i] * env * cr + 0.2 * Math.sin(2 * Math.PI * 80 * t) * Math.exp(-t / 0.03); }
    } else if (s === 'laiptai') {
      biquad(a, sr, 'bp', 420 * j, 2.2);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * Math.exp(-t / 0.04) + 1.0 * Math.sin(2 * Math.PI * 90 * j * t) * Math.exp(-t / 0.06) + 0.4 * Math.sin(2 * Math.PI * 210 * j * t) * Math.exp(-t / 0.05); }
    } else if (s === 'epoksidas') { // lygus kietas – šlept su aukštu rezonansu
      const c = new Float32Array(a); biquad(a, sr, 'bp', 2200 * j, 4); biquad(c, sr, 'hp', 3000, 0.7);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * Math.exp(-t / 0.018) * 1.1 + c[i] * Math.exp(-t / 0.006) * 0.8 + 0.3 * Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t / 0.014); }
    } else if (s === 'mikrocementas') { // kaip betonas, su smėlėtu šiugždesiu
      const c = new Float32Array(a); biquad(a, sr, 'hp', 2500 * j, 0.7); biquad(c, sr, 'bp', 1100 * j, 2);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * Math.exp(-t / 0.045) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 70 * t)) + c[i] * Math.exp(-t / 0.02) * 0.7 + 0.35 * Math.sin(2 * Math.PI * 140 * t) * Math.exp(-t / 0.015); }
    } else if (s === 'kamstis') { // minkštas, duslus
      biquad(a, sr, 'lp', 650 * j, 0.8);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * Math.exp(-t / 0.04) + 0.5 * Math.sin(2 * Math.PI * 105 * j * t) * Math.exp(-t / 0.03); }
    } else if (s === 'guma') { // duslus su trumpu cyptelėjimu
      biquad(a, sr, 'lp', 420 * j, 0.7);
      let ph = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, f = 1900 - 2500 * t; ph += f / sr; b[i] = a[i] * Math.exp(-t / 0.035) + 0.4 * Math.sin(2 * Math.PI * 90 * t) * Math.exp(-t / 0.03) + 0.12 * Math.sin(2 * Math.PI * ph) * Math.exp(-Math.abs(t - 0.03) / 0.012); }
    } else if (s === 'akmuo') { // kietas, gilesnis spragtelėjimas
      const c = new Float32Array(a); biquad(a, sr, 'bp', 900 * j, 3); biquad(c, sr, 'hp', 3200, 0.7);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * Math.exp(-t / 0.03) + c[i] * Math.exp(-t / 0.005) + 0.45 * Math.sin(2 * Math.PI * 120 * t) * Math.exp(-t / 0.02); }
    } else if (s === 'sniegas') { // girgždantis sniegas: tankūs smulkūs grūdeliai + trumpas „cypt“ (suspaustas sniegas šaltyje)
      const gr = new Float32Array(n);
      biquad(a, sr, 'bp', 2100 * j, 1.4);
      for (let g = 0; g < 40; g++) { const t0 = Math.floor((rnd() * 0.17 + 0.005) * sr), amp = 0.3 + rnd() * 0.7, L = Math.floor(0.003 * sr); for (let i = 0; i < L && t0 + i < n; i++) gr[t0 + i] += amp * Math.exp(-i / (0.0009 * sr)); }
      let ph = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, f = (1250 + 300 * k) * (1 + 0.25 * Math.sin(2 * Math.PI * 9 * t)); ph += f / sr; b[i] = a[i] * gr[i] * 1.8 + 0.16 * Math.sin(2 * Math.PI * ph) * Math.exp(-Math.abs(t - 0.06) / 0.03) + a[i] * Math.exp(-t / 0.05) * 0.25; }
    } else if (s === 'zvyras' || s === 'trinkeles') { // traškesys: atsitiktiniai grūdeliai (žvyras – daug, ilgai; trinkelės – keli, trumpai)
      const zv = s === 'zvyras', gr = new Float32Array(n);
      biquad(a, sr, 'bp', (zv ? 2600 : 1600) * j, zv ? 1 : 2);
      const ng = zv ? 26 : 6, span = zv ? 0.16 : 0.05;
      for (let g = 0; g < ng; g++) { const t0 = Math.floor((rnd() * span + 0.004) * sr), amp = 0.4 + rnd() * 0.6, L = Math.floor(0.004 * sr); for (let i = 0; i < L && t0 + i < n; i++) gr[t0 + i] += amp * Math.exp(-i / (0.0012 * sr)); }
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * gr[i] * 1.6 + a[i] * Math.exp(-t / 0.02) * (zv ? 0.2 : 0.6) + (zv ? 0.15 : 0.35) * Math.sin(2 * Math.PI * 110 * t) * Math.exp(-t / 0.02); }
    } else { // kilimas
      biquad(a, sr, 'lp', 320 * j, 0.7);
      for (let i = 0; i < n; i++) { const t = i / sr; b[i] = a[i] * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 0.035) + 0.3 * Math.sin(2 * Math.PI * 70 * t) * Math.exp(-t / 0.025); }
    }
    const peak = { parketas: 0.7, plyteles: 0.6, zole: 0.45, laiptai: 0.85, kilimas: 0.35, epoksidas: 0.6, mikrocementas: 0.6, kamstis: 0.45, guma: 0.42, akmuo: 0.7, zvyras: 0.5, trinkeles: 0.6, sniegas: 0.5 }[s] || 0.6;
    // trumpi galai be spragtelėjimų
    const fade = Math.min(n, Math.round(0.004 * sr));
    for (let i = 0; i < fade; i++) b[n - 1 - i] *= i / fade;
    return norm(b, peak);
  }
  function synthDoor(open, sr) {
    const dur = open ? 0.75 : 0.35, n = Math.round(dur * sr), a = new Float32Array(n);
    // skląstis
    const cl = new Float32Array(Math.round(0.03 * sr));
    for (let i = 0; i < cl.length; i++) cl[i] = rnd() * 2 - 1;
    biquad(cl, sr, 'bp', 2600, 2.5);
    const at = open ? 0 : Math.round(0.07 * sr);
    for (let i = 0; i < cl.length && at + i < n; i++) a[at + i] += cl[i] * Math.exp(-i / sr / 0.006) * 0.9;
    if (open) { // girgždesys: pjūklas su lėtai kintančiu aukščiu per juostinį filtrą
      const c = new Float32Array(n); let ph = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, f = 180 + 70 * Math.sin(2 * Math.PI * 1.3 * t) + 30 * Math.sin(2 * Math.PI * 7 * t); ph += f / sr; c[i] = (ph % 1) * 2 - 1; }
      biquad(c, sr, 'bp', 1100, 4);
      for (let i = 0; i < n; i++) { const t = i / sr, env = Math.min(1, Math.max(0, (t - 0.06) / 0.08)) * Math.exp(-Math.max(0, t - 0.15) / 0.3); a[i] += c[i] * env * 0.35; }
    } else { // smūgis
      for (let i = 0; i < n; i++) { const t = i / sr; a[i] += (Math.sin(2 * Math.PI * 75 * t) * 0.9 + (rnd() * 2 - 1) * 0.15) * Math.exp(-t / 0.07); }
    }
    return norm(a, open ? 0.5 : 0.75);
  }
  /** Pliūkštelėjimas (vanduo): triukšmo pliūpsnis su krentančiu žemų dažnių filtru + keli burbuliukai (sinusai su kylančiu tonu). */
  function synthSplash(sr, k) {
    const dur = 0.55, n = Math.round(dur * sr), a = new Float32Array(n);
    let lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, x = rnd() * 2 - 1, f = 0.05 + 0.45 * Math.exp(-t / 0.08);
      lp += (x - lp) * f; lp2 += (lp - lp2) * 0.5;
      a[i] = (x - lp2) * 0.35 * Math.exp(-t / 0.06) + lp * 0.9 * Math.exp(-t / 0.16) * (1 - Math.exp(-t / 0.004));
    }
    for (let bI = 0; bI < 5; bI++) {
      const t0 = 0.05 + rnd() * 0.3, f0 = 500 + rnd() * 700 + k * 40, L = Math.round(0.05 * sr), i0 = Math.round(t0 * sr);
      for (let i = 0; i < L && i0 + i < n; i++) { const t = i / sr; a[i0 + i] += 0.15 * Math.sin(2 * Math.PI * (f0 + 2500 * t) * t) * Math.exp(-t / 0.015); }
    }
    return norm(a, 0.6);
  }
  /** Kvėpavimas: įkvėpimas (aukštesnis, trumpesnis) / iškvėpimas – triukšmas per juostinį filtrą su švelniu gaubtu. */
  function synthBreath(sr, inhale) {
    const dur = inhale ? 0.32 : 0.42, n = Math.round(dur * sr), a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = rnd() * 2 - 1;
    biquad(a, sr, 'bp', inhale ? 1500 : 900, 0.9); biquad(a, sr, 'lp', inhale ? 3500 : 2400, 0.7);
    for (let i = 0; i < n; i++) { const t = i / dur / sr, env = Math.sin(Math.PI * Math.min(1, t)) ** (inhale ? 1.5 : 1.2); a[i] *= env; }
    return norm(a, 0.4);
  }
  function ensure() {
    if (ac) return ac.state !== 'closed';
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    try { ac = new C(); } catch (e) { ac = null; return false; }
    master = ac.createGain(); master.gain.value = cfg.on ? cfg.vol : 0; master.connect(ac.destination);
    const sr = ac.sampleRate;
    // aidas: konvoliucija su sugeneruotu atsaku (1,1 s, slopstantis triukšmas, aukšti dažniai slopsta greičiau)
    try {
      const L = Math.round(1.1 * sr), ir = ac.createBuffer(2, L, sr);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < L; i++) { const t = i / sr; lp += ((rnd() * 2 - 1) - lp) * (0.5 - 0.35 * Math.min(1, t / 1.1)); d[i] = lp * Math.exp(-t / 0.32) * (i < sr * 0.012 ? 0 : 1); } }
      wet = ac.createConvolver(); wet.buffer = ir; wetOut = ac.createGain(); wetOut.gain.value = 0.9; wet.connect(wetOut); wetOut.connect(master);
    } catch (e) { wet = null; }
    bufs = {};
    for (const s of SURF) { bufs[s] = []; for (let k = 0; k < 4; k++) { const d = synthStep(s, sr, k), b = ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); bufs[s].push(b); } }
    breathBufs = [true, false].map((inh) => { const d = synthBreath(sr, inh), b = ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; });
    splashBufs = [];
    for (let k = 0; k < 3; k++) { const d = synthSplash(sr, k), b = ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); splashBufs.push(b); }
    doorBufs = {};
    for (const o of [true, false]) { const d = synthDoor(o, sr), b = ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); doorBufs[o ? 'open' : 'close'] = b; }
    return true;
  }
  let gestured = false;
  const G = {
    SURF, SURF_NAMES, classOf, surface, synthStep, synthDoor,
    played: [], // paskutiniai 30 garsų [rūšis, laikas] – testams
    get on() { return cfg.on; },
    get vol() { return cfg.vol; },
    /** Po naudotojo veiksmo (klavišas, paspaudimas) – sukurti / pažadinti garso kontekstą. */
    wake() { gestured = true; if (ac && cfg.on && ac.state === 'suspended') ac.resume().catch(() => {}); }, // kontekstas kuriamas tik pirmam garsui (lipni naudotojo aktyvacija)
    set(on, vol) { cfg.on = !!on; if (typeof vol === 'number') cfg.vol = Math.max(0, Math.min(1, vol)); save(); if (master) master.gain.value = cfg.on ? cfg.vol : 0; if (cfg.on) this.wake(); syncBtns(); return cfg.on; },
    toggle() { return this.set(!cfg.on); },
    _log(k) { this.played.push([k, Math.round(performance.now())]); if (this.played.length > 30) this.played.shift(); },
    _play(buf, gain, pan, rate, rev) {
      if (!cfg.on || !gestured || !ensure()) return false;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate || 1;
      const g = ac.createGain(); g.gain.value = gain;
      let last = g;
      if (ac.createStereoPanner) { const pn = ac.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(pn); last = pn; }
      src.connect(g); last.connect(master);
      if (wet && rev > 0.01) { const sg = ac.createGain(); sg.gain.value = Math.min(1, rev); last.connect(sg); sg.connect(wet); }
      src.start();
      return true;
    },
    /** Žingsnis: danga s, stiprumas k (0,2–1,25), stereo pan. */
    step(s, k, pan, rev) {
      this._log('step:' + s + (rev > 0.05 ? ':aidas' : ''));
      if (!cfg.on || !gestured || !ensure()) return false;
      const a = bufs[s] || bufs.parketas;
      return this._play(a[Math.floor(rnd() * a.length) % a.length], Math.max(0.05, Math.min(1.3, k)), pan, 0.94 + rnd() * 0.12, rev);
    },
    /** Aido stiprumas 0…0,6 taške (cm): garažas – stiprus; didelis kambarys be baldų – vidutinis; baldai slopina; lauke – 0. */
    reverbAt(v, x, y, level) { return reverbAt(v, x, y, level); },
    /** Pliūkštelėjimas (įlipant į vandenį, irkluojant, brendant): k – stiprumas 0,1–1. */
    splash(k) {
      this._log('splash');
      if (!cfg.on || !gestured || !ensure() || !splashBufs) return false;
      return this._play(splashBufs[Math.floor(rnd() * splashBufs.length) % splashBufs.length], Math.max(0.05, Math.min(1, k || 0.5)), 0, 0.9 + rnd() * 0.2);
    },
    synthSplash, synthBreath,
    /** Ciklinis fonas (lietus): name, gain 0…1 (0 – išjungti), lp – žemų dažnių filtras (Hz; viduje – prislopinta). Sklandūs pokyčiai. */
    ambient(name, gain, lp) {
      const A = this._amb || (this._amb = {});
      A[name] = { gain: gain || 0, lp: lp || 8000 };
      this.ambState = A;
      if (!cfg.on || !gestured || !(gain > 0 || (ambNodes[name] && ambNodes[name].g.gain.value > 0.001)) || !ensure()) return false;
      let nd = ambNodes[name];
      if (!nd && gain > 0) {
        const sr = ac.sampleRate, L = Math.round(4 * sr), buf = ac.createBuffer(2, L, sr);
        for (let ch = 0; ch < 2; ch++) {
          const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0;
          for (let i = 0; i < L; i++) { const wn = rnd() * 2 - 1; b0 = 0.99765 * b0 + wn * 0.099046; b1 = 0.963 * b1 + wn * 0.2965164; b2 = 0.57 * b2 + wn * 1.0526913; d[i] = (b0 + b1 + b2 + wn * 0.1848) * 0.11; }
          for (let k = 0; k < 260; k++) { const i0 = Math.floor(rnd() * (L - 400)), amp = 0.15 + rnd() * 0.35; for (let i = 0; i < 300; i++) d[i0 + i] += amp * (rnd() * 2 - 1) * Math.exp(-i / 40); } // lašai
          const fade = Math.round(0.05 * sr); for (let i = 0; i < fade; i++) { const t = i / fade; d[i] = d[i] * t + d[L - fade + i] * (1 - t); } // be spragtelėjimo cikle
        }
        const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 8000;
        const g = ac.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(master); src.start();
        nd = ambNodes[name] = { src, f, g };
      }
      if (nd) { const t = ac.currentTime; nd.g.gain.setTargetAtTime(gain || 0, t, 0.6); nd.f.frequency.setTargetAtTime(lp || 8000, t, 0.4); }
      return true;
    },
    /** Kvėpavimas bėgant / po bėgimo: k – stiprumas, inhale – įkvėpimas. */
    breath(k, inhale) {
      this._log(inhale ? 'breath:in' : 'breath:out');
      if (!cfg.on || !gestured || !ensure() || !breathBufs) return false;
      return this._play(breathBufs[inhale ? 0 : 1], Math.max(0.05, Math.min(0.8, k)), 0, 0.92 + rnd() * 0.16);
    },
    /** Durys: open – atsidaro / užsidaro, k – garsumas pagal atstumą. */
    door(open, k, pan, rev) {
      this._log(open ? 'door:open' : 'door:close');
      if (!cfg.on || !gestured || !ensure()) return false;
      return this._play(doorBufs[open ? 'open' : 'close'], Math.max(0.05, Math.min(1, k)), pan, 0.95 + rnd() * 0.1, rev);
    },
  };
  N.EjimasGarsai = G;

  /* ---------- Durų garsai: apgaubiamas _doorsTick ---------- */
  const _dt = P._doorsTick;
  if (_dt) P._doorsTick = function (dt) {
    const ctx = this.ctx, ds = ctx && ctx._doors;
    let pre = null;
    if (ds && ds.length && this.mode === 'walk') { pre = this._ejDoorPre || (this._ejDoorPre = []); pre.length = ds.length; for (let i = 0; i < ds.length; i++) pre[i] = ds[i].cur; }
    const r = _dt.call(this, dt);
    if (pre && ctx._doors === ds) {
      const w = this.walk;
      for (let i = 0; i < ds.length; i++) {
        const d = ds[i], a = pre[i], b = d.cur;
        const op = a <= 0.001 && b > 0.001, cl = a > 0.02 && b <= 0.02 && b < a;
        if (!op && !cl) continue;
        const dist = Math.hypot(d.p.x * 100 - w.x, d.p.z * 100 - w.y) / 100;
        const ang = Math.atan2(d.p.z * 100 - w.y, d.p.x * 100 - w.x) - (w.yaw || 0);
        G.door(op, 0.9 / (1 + dist * 0.6), Math.sin(ang) * 0.6, reverbAt(this, w.x, w.y, w.level));
      }
    }
    return r;
  };

  /* ---------- Jungiklis 3D vaizde (tik vaikštant) ---------- */
  const btns = new Set();
  const EN = () => N.LANG === 'en';
  function syncBtns() {
    for (const b of btns) {
      b.textContent = EN() ? (cfg.on ? '♪ Sound: on' : '♪ Sound: off') : cfg.on ? '♪ Garsas: įj.' : '♪ Garsas: išj.';
      b.setAttribute('aria-pressed', cfg.on ? 'true' : 'false');
      b.title = EN() ? 'Footstep and door sounds (M)' : 'Žingsnių ir durų garsai (M)';
    }
  }
  P._ejSndBtn = function () {
    const el = this.renderer && this.renderer.domElement, host = el && el.parentElement;
    if (!host) return null;
    if (this._ejBtn && this._ejBtn.parentElement === host) return this._ejBtn;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ej-garsas';
    b.style.cssText = 'position:absolute;left:12px;bottom:46px;z-index:6;font:12px/1.2 system-ui,sans-serif;padding:5px 9px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:rgba(20,22,28,.55);color:#fff;cursor:pointer;display:none';
    b.addEventListener('click', (e) => { e.stopPropagation(); G.wake(); G.toggle(); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(b);
    btns.add(b);
    this._ejBtn = b;
    syncBtns();
    return b;
  };
  const _ws = P._walkStep;
  if (_ws) P._walkStep = function (dt) {
    const w = this.walk, x0 = w.x, y0 = w.y;
    const r = _ws.call(this, dt);
    if (!this._ejBtnOn) { this._ejBtnOn = true; const b = this._ejSndBtn(); if (b) b.style.display = ''; }
    // pirmu asmeniu figūra nepiešiama (jos žingsnių įvykių nėra) – žingsniai pagal nueitą atstumą
    if (!this._figOn && this.mode === 'walk') {
      const d = Math.hypot(w.x - x0, w.y - y0), spd = dt > 0 ? d / dt : 0;
      if (spd > 20) {
        const stride = Math.max(45, Math.min(110, 40 + 0.16 * spd)); // cm vienam žingsniui
        w.ejDist = (w.ejDist || 0) + d;
        if (w.ejDist >= stride) {
          w.ejDist -= stride; w.ejSide = !w.ejSide;
          const st = this._figStair ? !!this._figStair(w.x, w.y, w.level) : false;
          let sf = surface(this, w.x, w.y, w.level, st);
          if (N.Ejimas && N.Ejimas.stepFx) sf = N.Ejimas.stepFx(this, w.x, w.y, w.level, w.body != null ? w.body : w.yaw, sf, spd) || sf; // orai (e4-ejimas-orai.js)
          G.step(sf, Math.max(0.2, Math.min(1.25, 0.25 + spd / 420)), w.ejSide ? 0.15 : -0.15, reverbAt(this, w.x, w.y, w.level));
        }
      } else w.ejDist = Math.min(w.ejDist || 0, 20);
    }
    return r;
  };
  // išėjus iš ėjimo režimo – mygtukas paslepiamas (tikrinama retai, iš įprasto kadro)
  const _tick = P._tick;
  if (_tick) P._tick = function () {
    if (this._ejBtnOn && this.mode !== 'walk') { this._ejBtnOn = false; if (this._ejBtn) this._ejBtn.style.display = 'none'; }
    return _tick.apply(this, arguments);
  };
  // pirmas naudotojo veiksmas (klavišas / paspaudimas) – garso kontekstas leidžiamas
  const first = () => { G.wake(); };
  window.addEventListener('pointerdown', first, { capture: true, passive: true });
  window.addEventListener('keydown', first, { capture: true });
  const _dispose = P.dispose;
  if (_dispose) P.dispose = function () { if (this._ejBtn) { btns.delete(this._ejBtn); this._ejBtn.remove(); this._ejBtn = null; } return _dispose.apply(this, arguments); };
})();
