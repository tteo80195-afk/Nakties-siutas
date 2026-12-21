/* E5: bendra šablonų įrankių dalis (tools/sablonai-import.js, tools/sablonai-gen.js).
   calibrate(descs): naršyklėje (playwright) kiekvienam aprašui parenka mastelį k, kad naudingasis plotas atitiktų tikslą,
   patikrina normas (N.Norms.check – 0 klaidų), kambarių dydžio ribas (≤ 150 m², garažas ≤ 250 m², ≥ 2 m²) ir įrašo
   filtrui reikalingus duomenis d.meta = { fl, bas, bed, area, garage } (iš sugeneruoto projekto). Netinkami – meta.bad.
   writeData(file, varName, descs, header): įrašo app/js/p-sablonai-*.js. */
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

function server() {
  const root = path.join(ROOT, 'app');
  return http.createServer((q, s) => {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
  }).listen(0);
}

async function openApp() {
  const { chromium } = require('playwright');
  const srv = server();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload();
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.Gen, null, { timeout: 90000 });
  return { b, pg, srv, errs, port: srv.address().port };
}

/** Naršyklėje: vieno aprašo kalibravimas. */
function calibrateOne(d) {
  const T = d.area;
  const errsOf = (p) => N.Norms.check(p).filter((x) => x.severity === 'klaida');
  const roomBad = (p) => p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => { const a = N.G.area(r.pts) / 1e4; return (r.type === 'garage' ? a > 250 : a > 150) || a < 2 ? r.name + ' ' + a.toFixed(1) + ' m²' : null; }).filter(Boolean);
  let k = 1, p = null, A = 0, kp = 1, sp;
  // mastelis k (kaip generatoriuje); jei net mažiausias per didelis – patalpos siaurinamos (d.s, N.TplPlus shrink)
  for (const s of [1, 0.88, 0.78, 0.7]) {
    if (s < 1) { d.s = s; k = 0.62; } else delete d.s;
    for (let i = 0; i < 7; i++) {
      d.k = +k.toFixed(4);
      p = N.TplPlus.build(d); kp = d.k; sp = d.s;
      A = N.Norms.areas(p).naud;
      if (Math.abs(A - T) / T < 0.025) break;
      const k2 = N.clamp(k * Math.pow(T / A, i < 2 ? 0.75 : 0.9), 0.62, 1.7);
      if (Math.abs(k2 - k) < 0.003) break;
      k = k2;
    }
    if (A <= T * 1.08) break;
  }
  k = kp; d.k = kp; if (sp) d.s = sp; else delete d.s; // mastelis, kuriuo sukurtas p
  // vis dar per didelis – kompaktiškas mažo namo išdėstymas (N.TplPlus compact: be drabužinės, skalbyklos, techninės; siauras koridorius)
  if (A > T * 1.08 && !['T', 'U', 'atrium'].includes(d.form)) {
    let g = 1, best = null;
    for (let i = 0; i < 7; i++) {
      d.compact = +g.toFixed(4); d.k = 0.62; delete d.s;
      const p2 = N.TplPlus.build(d), A2 = N.Norms.areas(p2).naud;
      if (!best || Math.abs(A2 - T) < Math.abs(best.A - T)) best = { p: p2, A: A2, g: d.compact };
      if (Math.abs(A2 - T) / T < 0.025) break;
      const g2 = N.clamp(g * Math.pow(T / A2, 0.85), 0.85, 1.6);
      if (Math.abs(g2 - g) < 0.003) break;
      g = g2;
    }
    if (best.A < A) { p = best.p; A = best.A; d.compact = best.g; k = 0.62; d.k = 0.62; } else { delete d.compact; d.k = kp; if (sp) d.s = sp; }
  }
  // vis dar per didelis vienos miegamosios mansardinis namas (vasarnamis ~40 m²) – labai mažas išdėstymas (d.tiny: sraigtiniai laiptai)
  if (A > T * 1.08 && d.fl === '1.5' && d.bed === 1 && !d.bas && !['T', 'U', 'atrium'].includes(d.form)) {
    const keep = { compact: d.compact, k: d.k, s: d.s, knee: d.knee };
    let g = 1, best = null;
    d.tiny = 1; delete d.s; d.k = 0.62; d.knee = 160; // aukštesnė pusaukštė sienelė – mažoje mansardoje 2,3 m aukščio pakanka miegamajam
    for (let i = 0; i < 7; i++) {
      d.compact = +g.toFixed(4);
      const p2 = N.TplPlus.build(d), A2 = N.Norms.areas(p2).naud;
      if (!best || Math.abs(A2 - T) < Math.abs(best.A - T)) best = { p: p2, A: A2, g: d.compact };
      if (Math.abs(A2 - T) / T < 0.025) break;
      const g2 = N.clamp(g * Math.pow(T / A2, 0.85), 0.85, 1.6);
      if (Math.abs(g2 - g) < 0.003) break;
      g = g2;
    }
    if (best.A < A) { p = best.p; A = best.A; d.compact = best.g; k = 0.62; }
    else { delete d.tiny; Object.keys(keep).forEach((x) => { if (keep[x] == null) delete d[x]; else d[x] = keep[x]; }); }
  }
  let errs = errsOf(p), rb = roomBad(p);
  const k0 = k;
  for (let i = 0; i < 4 && errs.some((x) => x.code === 'attic') && d.fl === '1.5'; i++) {
    d.knee = Math.min(160, (d.knee || 100) + 20);
    const p2 = N.TplPlus.build(d), e2 = errsOf(p2);
    if (e2.length <= errs.length) { p = p2; errs = e2; rb = roomBad(p2); } else { d.knee -= 20; break; }
  }
  for (let i = 0; i < 6 && (errs.length || rb.length); i++) {
    const kk = N.clamp(k0 * [1.03, 0.97, 1.06, 0.94, 1.1, 0.9][i], 0.62, 1.7);
    d.k = +kk.toFixed(4);
    const p2 = N.TplPlus.build(d), e2 = errsOf(p2), r2 = roomBad(p2);
    if (e2.length + r2.length < errs.length + rb.length) { p = p2; errs = e2; rb = r2; k = kk; }
    else d.k = +k.toFixed(4);
  }
  d.k = +k.toFixed(4);
  const m = N.TplPlus.metaOfProject(p);
  const bad = [];
  if (errs.length) bad.push('normos: ' + errs.map((x) => x.code).join(','));
  if (rb.length) bad.push('kambarys: ' + rb.join(', '));
  if (m.bed !== d.bed) bad.push('miegamieji ' + m.bed + ' ≠ ' + d.bed);
  if (m.fl !== d.fl) bad.push('aukštai ' + m.fl + ' ≠ ' + d.fl);
  if (m.bas !== (d.bas || 0)) bad.push('rūsiai ' + m.bas + ' ≠ ' + d.bas);
  if (d.tol && Math.abs(m.area - T) / T > d.tol) bad.push('plotas ' + m.area + ' vs ' + T);
  if (bad.length) m.bad = bad.join('; ');
  d.meta = m;
  return d;
}

/** K3: naršyklėje – sukalibruoto aprašo pataisos d.fix, kad šablonas atsidarytų be normų ir konstrukcijų įspėjimų
 *  (N.Norms.check: klaida ir įspėjimas). Pataisos apskaičiuojamos čia ir įrašomos į aprašą (build() jas tik pritaiko):
 *  1) didelės angos laikančiose sienose → ≤ 2,4 m (N.TplPlus.capOpenings); 2) energinė klasė A++ (kaip generatoriaus energize:
 *  N.Norms.improveCands, pirmenybė stogo, grindų, sienų šiltinimui ir langams) – skirtumai ex/ut/frame; 3) gegnių tarpatramis –
 *  mažesnis gegnių žingsnis (roof.rafterStep 60); 4) perdangų tarpatramis ir 2 aukšto sienos be atramos – N.Core.Structure.auto
 *  (laikanti siena, sija, sija su kolona) – bear (naujos laikančios sienos atkarpomis) ir sup (p.supports). Grąžina likusius įspėjimus. */
function polishOne(d) {
  // šablonų atramos: kolonos tik ties sienomis / pertvaromis (be atsarginio tolygaus išdėstymo kambario viduryje)
  N.Core.Structure.strictCols.on = true;
  try { return polishOne0(d); } finally { N.Core.Structure.strictCols.on = false; }
  function polishOne0(d) {
  // d.base – bazinis šablonas (N.TEMPLATES, pataisos N.TPL_BASE_FIX[id]); kitaip – papildomo šablono aprašas (N.TplPlus.build)
  const B = (d) => {
    if (!d.base) return N.TplPlus.build(d);
    const t = N.TEMPLATES.find((x) => x.id === d.base), f0 = N.TPL_BASE_FIX;
    N.TPL_BASE_FIX = Object.assign({}, f0 || {}); if (d.fix) N.TPL_BASE_FIX[d.base] = d.fix; else delete N.TPL_BASE_FIX[d.base];
    try { return N.normalize(t.build()); } finally { N.TPL_BASE_FIX = f0; }
  };
  const warn = (p) => N.Norms.check(p).filter((x) => x.severity !== 'patarimas');
  const fix = {};
  delete d.fix;
  let p = B(d);
  if (N.Core.Structure.bigOpenings(p).length) { fix.open = 240; d.fix = fix; p = B(d); }
  // energinė klasė (generatoriaus energize tvarka)
  const PREF = ['roof', 'floor', 'wall', 'win', 'recup', 'pv', 'found', 'struct', 'heat', 'geo'];
  const ex0 = JSON.stringify(p.exterior || {}), ut0 = Object.assign({}, p.utilities || {});
  let frame = null;
  const energize = () => {
    for (let i = 0; i < 5; i++) {
      const e0 = N.Norms.energy(p);
      if (!e0 || e0.passA) break;
      const tries = N.Norms.improveCands(p).map(([key, name, fn]) => { const c = N.clone(p); fn(c); c._rev = (c._rev || 0) + 1; const e = N.Norms.energy(c); return { key, fn, pass: e.passA, gain: e0.C1 - e.C1, pref: PREF.indexOf(key) < 0 ? 99 : PREF.indexOf(key) }; });
      const ok = tries.filter((t) => t.pass).sort((a, b) => a.pref - b.pref)[0];
      const pick = ok || tries.sort((a, b) => b.gain - a.gain)[0];
      if (!pick || pick.gain <= 0) break;
      pick.fn(p); p._rev = (p._rev || 0) + 1;
      if (pick.key === 'win') frame = 'pvcA';
    }
    if (JSON.stringify(p.exterior || {}) !== ex0) { const a = JSON.parse(ex0), ex = {}; Object.keys(p.exterior).forEach((k) => { if (JSON.stringify(p.exterior[k]) !== JSON.stringify(a[k])) ex[k] = p.exterior[k]; }); fix.ex = ex; }
    const ut = {}; Object.keys(p.utilities || {}).forEach((k) => { if (JSON.stringify(p.utilities[k]) !== JSON.stringify(ut0[k])) ut[k] = p.utilities[k]; });
    if (Object.keys(ut).length) fix.ut = ut;
    if (frame) fix.frame = frame;
  };
  energize();
  // gegnių tarpatramis: mažesnis žingsnis
  if (warn(p).some((x) => x.code === 'str-rafter')) {
    for (const r of [{ rafterStep: 60 }, { purlins: 1 }, { purlins: 1, rafterStep: 60 }, { purlins: 2 }]) {
      const c = N.clone(p); Object.assign(c.roof, r); c._rev = (c._rev || 0) + 1;
      if (!warn(c).some((x) => x.code === 'str-rafter')) { fix.roof = r; break; }
    }
  }
  d.fix = fix; p = B(d);
  // langai: evakuacinis langas, šviesa, stoglangiai (N.Norms pataisos) – įrašomi kaip angų pakeitimai pagal vietą
  const snap = new Map(p.openings.map((o) => [o.id, JSON.parse(JSON.stringify(o))]));
  const app = { p, commit() { p._rev = (p._rev || 0) + 1; }, renderAll() {}, render() {}, renderPanel() {}, toast() {}, setLevel() {} };
  const tried = new Set();
  for (let i = 0; i < 16; i++) {
    const f = warn(p).find((x) => ['escape', 'light'].includes(x.code) && x.fx && !tried.has(x.code + x.roomId + JSON.stringify(x.fx)));
    if (!f) break;
    tried.add(f.code + f.roomId + JSON.stringify(f.fx));
    try { N.Norms.applyFix(app, f); } catch (e) { /* nepavyko – kitas radinys */ }
    p._rev = (p._rev || 0) + 1;
  }
  // vis dar per mažai šviesos (didinti nebėra kur – angos ≤ 2,4 m) – papildomas langas (N.Norms.winPlan, kaip „Pridėti langą“)
  for (let i = 0; i < 4; i++) {
    const f = warn(p).find((x) => x.code === 'light' && x.roomId);
    if (!f) break;
    let o = null;
    try { o = N.Norms.winPlan(p, f.roomId); } catch (e) { o = null; }
    if (!o) break;
    p.openings.push(o); p._rev = (p._rev || 0) + 1;
  }
  // Kokybė: laiptai užtveria duris – durys patraukiamos toje pačioje sienoje (tarp tų pačių patalpų), kad prieš jas abiejose pusėse
  // būtų laisva ≥ 90 × 90 cm nuo laiptų (N.TplPlus.doorBlock); įrašoma kaip angų pakeitimas pagal vietą (fix.ops)
  for (let pass = 0; pass < 6; pass++) {
    const B0 = N.TplPlus.doorBlock(p);
    if (!B0.length) break;
    let moved = false;
    for (const bk of B0) {
      const x = bk.x, w = x.wall, o = x.o, L = N.G.dist(w.a, w.b) || 1, u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], nrm = [-u[1], u[0]], t = (w.t || 12) / 2;
      const parts = p.items.filter((it) => (N.ITEMS[it.cat] || {}).stairs && (it.level === bk.li || it.level === bk.li - 1)).flatMap((it) => N.stairHoleParts(it, 0));
      const others = N.levelGeom(p, bk.li).openings.filter((y) => y.wall === w && y.o !== o);
      const side0 = N.TplPlus.doorSides(p, bk.li, x);
      const at = (s2) => [w.a[0] + u[0] * s2, w.a[1] + u[1] * s2];
      let best = null;
      for (let k = 10; k <= 400 && !best; k += 10) for (const sg of [1, -1]) {
        const s2 = x.along + sg * k;
        if (s2 - o.w / 2 < 15 || s2 + o.w / 2 > L - 15) continue;
        if (others.some((y) => Math.abs(y.along - s2) < (y.o.w + o.w) / 2 + 10)) continue;
        const c = at(s2);
        const side = N.TplPlus.doorSides(p, bk.li, x, s2); // tos pačios patalpos abiejose pusėse
        if (side[0] !== side0[0] || side[1] !== side0[1]) continue;
        const Z = N.TplPlus.doorZones(Object.assign({}, x, { along: s2 }));
        if (Z.some((zz) => parts.some((pp) => N.TplPlus._hit(zz, pp)))) continue;
        best = c; break;
      }
      if (best) { o.x = Math.round(best[0] * 10) / 10; o.y = Math.round(best[1] * 10) / 10; p._rev = (p._rev || 0) + 1; moved = true; break; }
    }
    if (!moved) break;
  }
  // durų patraukti nepavyko – laiptai patraukiami išilgai (ar apsukami) tame pačiame kambaryje, kad nė vienų durų neužstotų ir
  // neatsirastų naujų įspėjimų; įrašoma fix.stairs (pagal vietą, taikoma prieš baldų patikrą)
  {
    const stOps = [];
    const blk = () => N.TplPlus.doorBlock(p);
    const nw = () => warn(p).length;
    for (let pass = 0; pass < 4; pass++) {
      const B1 = blk();
      if (!B1.length) break;
      const it = B1[0].it, x0 = it.x, y0 = it.y, r0 = it.rot || 0, n0 = B1.length, w0 = nw();
      const room = p.rooms.find((r) => r.level === it.level && !N.isOutdoor(r) && N.G.inPoly([x0, y0], r.pts));
      const a = (r0 * Math.PI) / 180, ax = [-Math.sin(a), Math.cos(a)]; // laiptų ilgio kryptis (itemPts: d – y ašis)
      let best = null;
      const tryAt = (dx, dy, rot) => {
        Object.assign(it, { x: Math.round(x0 + dx), y: Math.round(y0 + dy), rot }); p._rev = (p._rev || 0) + 1;
        const dm = N.itemDims(it);
        if (room && !N.G.itemPts(it, dm.w, dm.d).every((q) => N.G.inPoly(q, room.pts))) return false;
        const n1 = blk().filter((q) => q.it === it).length;
        return n1 === 0 && blk().length < n0 && nw() <= w0 && !N.TplPlus.stairWallHit(p).some((q) => q.it === it);
      };
      for (let k = 10; k <= 400 && !best; k += 10) for (const sg of [1, -1]) for (const rot of [r0, (r0 + 180) % 360]) {
        if (tryAt(ax[0] * sg * k, ax[1] * sg * k, rot)) { best = { x: it.x, y: it.y, rot }; break; }
      }
      if (!best) { Object.assign(it, { x: x0, y: y0, rot: r0 }); p._rev = (p._rev || 0) + 1; break; }
      stOps.push([it.level, x0, y0, it.cat, best]);
    }
    if (stOps.length) fix.stairs = stOps;
  }
  // vis dar užstota: durys perkeliamos į kitą tos patalpos sieną – į gretimą patalpą be laiptų (holas, koridorius, svetainė, skalbykla…),
  // jei ten laisva ≥ 90 × 90 cm abiejose pusėse ir neatsiranda naujų įspėjimų (pasiekiamumas – normų „reach“); fix.ops (add / del)
  for (let pass = 0; pass < 8; pass++) {
    const B2 = N.TplPlus.doorBlock(p);
    if (!B2.length) break;
    let done = false;
    for (const bk of B2) {
      const x = bk.x, sides = N.TplPlus.doorSides(p, bk.li, x);
      const stIn = (r) => r && p.items.some((it) => (N.ITEMS[it.cat] || {}).stairs && (it.level === bk.li || it.level === bk.li - 1) && N.G.inPoly([it.x, it.y], r.pts));
      const A = sides.find((r) => r && !stIn(r));
      if (!A) continue;
      const w0 = warn(p).length;
      const geo = N.levelGeom(p, bk.li);
      const cands = [];
      geo.walls.forEach((w) => {
        if (w.kind === 'fence' || w.kind === 'rail' || w === x.wall) return; // ir siena į garažą (išorinė, bet abipus – patalpos)
        const L = N.G.dist(w.a, w.b); if (L < 110) return;
        for (let s2 = 55; s2 <= L - 55; s2 += 10) {
          const fake = { wall: w, along: s2, o: { w: 80 } }, sd = N.TplPlus.doorSides(p, bk.li, fake);
          if (!sd.includes(A)) continue;
          const B = sd.find((r) => r && r !== A);
          if (!B || stIn(B) || N.isOutdoor(B) || ['sauna'].includes(B.type)) continue;
          const aux = ['bath', 'wc', 'wardrobe', 'storage', 'laundry', 'tech'].includes(A.type);
          if (['bath', 'wc'].includes(B.type) || (['bedroom', 'kids'].includes(B.type) && !aux) || (B.type === 'garage' && !['laundry', 'tech', 'storage'].includes(A.type))) continue;
          if (geo.openings.some((y) => y.wall === w && Math.abs(y.along - s2) < (y.o.w + 80) / 2 + 10)) continue;
          cands.push({ w, s2, B });
        }
      });
      const pref = (r) => (['hall', 'corridor'].includes(r.type) ? 0 : ['living', 'kitchen', 'dining'].includes(r.type) ? 1 : ['laundry', 'tech', 'storage', 'wardrobe'].includes(r.type) ? 2 : ['bedroom', 'kids', 'office'].includes(r.type) ? 3 : 4);
      cands.sort((a, b) => pref(a.B) - pref(b.B));
      for (const c of cands) {
        const Lw = N.G.dist(c.w.a, c.w.b), u = [(c.w.b[0] - c.w.a[0]) / Lw, (c.w.b[1] - c.w.a[1]) / Lw];
        const nd = Object.assign({}, x.o, { id: N.uid('o'), x: Math.round((c.w.a[0] + u[0] * c.s2) * 10) / 10, y: Math.round((c.w.a[1] + u[1] * c.s2) * 10) / 10, w: 80 }, c.B.type === 'garage' && N.DOOR_TYPES['int-fire'] ? { type: 'int-fire' } : {});
        const i0 = p.openings.indexOf(x.o);
        p.openings.splice(i0, 1, nd); p._rev = (p._rev || 0) + 1;
        const still = N.TplPlus.doorBlock(p).some((q) => q.x.o === nd);
        if (!still && warn(p).length <= w0 && N.TplPlus.doorBlock(p).length < B2.length) { done = true; break; }
        p.openings.splice(i0, 1, x.o); p._rev = (p._rev || 0) + 1;
      }
      if (done) break;
    }
    if (!done) break;
  }
  // mansardos miegamasis be evakuacinio lango (stoglangio apačia per aukštai – aukšta pusaukštė sienelė): stoglangis → frontonėlis
  // (kukulė, palangė ~0,9 m; N.ROOF_WIN dormer-gable)
  const rw0 = JSON.stringify((p.roof || {}).windows || null);
  warn(p).filter((x) => x.code === 'escape' && !x.fx && x.roomId).forEach((x) => {
    const r = p.rooms.find((q) => q.id === x.roomId), W = (p.roof && p.roof.windows) || [];
    const w = r && W.find((q) => q.kind !== 'dormer' && N.G.inPoly([q.x, q.y], r.pts));
    if (!w || !N.ROOF_WIN || !N.ROOF_WIN['dormer-gable']) return;
    const c = N.clone(p), cw = c.roof.windows.find((q) => q.id === w.id);
    Object.assign(cw, { preset: 'dormer-gable', kind: 'dormer', w: N.ROOF_WIN['dormer-gable'].w || 200 });
    c._rev = (c._rev || 0) + 1;
    if (!warn(c).some((y) => y.code === 'escape' && y.roomId === x.roomId)) { Object.assign(w, cw); p._rev = (p._rev || 0) + 1; }
  });
  if (JSON.stringify((p.roof || {}).windows || null) !== rw0) fix.rwin = JSON.parse(JSON.stringify(p.roof.windows));
  const ops = [];
  const ids = new Set(p.openings.map((o) => o.id));
  snap.forEach((o0, id) => { if (!ids.has(id)) ops.push(['del', o0.level, o0.x, o0.y]); });
  p.openings.forEach((o) => {
    const o0 = snap.get(o.id);
    if (!o0) { const c = JSON.parse(JSON.stringify(o)); delete c.id; ops.push(['add', c]); return; }
    const ch = {};
    Object.keys(o).forEach((k) => { if (JSON.stringify(o[k]) !== JSON.stringify(o0[k])) ch[k] = o[k]; });
    Object.keys(o0).forEach((k) => { if (!(k in o)) ch[k] = null; });
    if (Object.keys(ch).length) ops.push(['set', o0.level, o0.x, o0.y, ch]);
  });
  if (ops.length || fix.rwin) { if (ops.length) fix.ops = ops; d.fix = fix; p = B(d); energize(); d.fix = fix; p = B(d); } // frontonėliai ir langai keičia šilumos nuostolius
  // perdangų tarpatramis, 2 aukšto sienos be atramos
  if (warn(p).some((x) => /^str-(span|offset)$/.test(x.code))) {
    const lv = p.levels.map((l) => l.idx);
    const bearSet = () => { const o = new Set(); lv.forEach((li) => N.levelGeom(p, li).walls.forEach((w) => { if (!w.ext && w.kind !== 'fence' && N.isBearingWall(w)) o.add(li + ':' + w.a.join(',') + ':' + w.b.join(',')); })); return o; };
    const b0 = bearSet();
    N.Core.Structure.auto(p, 12);
    const bear = [];
    lv.forEach((li) => N.levelGeom(p, li).walls.forEach((w) => { if (!w.ext && w.kind !== 'fence' && N.isBearingWall(w) && !b0.has(li + ':' + w.a.join(',') + ':' + w.b.join(','))) bear.push([li, w.a[0], w.a[1], w.b[0], w.b[1]]); }));
    if (bear.length) fix.bear = bear;
    if ((p.supports || []).length) fix.sup = p.supports;
  }
  if (!Object.keys(fix).length) delete d.fix; else d.fix = fix;
  p = B(d);
  if (!fix.open && warn(p).some((x) => x.code === 'str-bigopen')) { fix.open = 240; d.fix = fix; p = B(d); }
  // kritikas 31 B2: mansardos baldai virš nuožulnių lubų – patraukti į aukštesnę vietą (tame pačiame kambaryje, neužlipant ant kitų
  // daiktų), kitaip – žemesnis (spinta, lentyna – pakraigės baldas ≥ 60 cm), kitaip – pašalinti. Įrašoma fix.items pagal vietą.
  const itemOps = [];
  const c = N.clone(p); // baldai – po N.furnCheckFix (kaip newFromTemplate), pataisos taikomos po jo (N.TplPlus.afterFurn)
  if (N.furnCheckFix) N.furnCheckFix(c, { any: true });
  c._rev = (c._rev || 0) + 1;
  {
    const box = (o) => { const dm = N.itemDims(o), P = N.G.itemPts(o, dm.w, dm.d); const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const ovl = (a, b) => a[0] < b[2] - 1 && a[2] > b[0] + 1 && a[1] < b[3] - 1 && a[3] > b[1] + 1;
    const SOFT = /rug|carpet|light|lamp|plant|towel/i;
    // Kokybė: baldai apeina kolonas (p.supports kind 'column', SHS 100 mm) – kertantys patraukiami, kitaip pašalinami
    const colBox = (k) => { const h = ((N.Core.Structure.colRow(k, c) || {}).bMm || 100) / 20 + 2; return [k.x - h, k.y - h, k.x + h, k.y + h]; }; // tikras profilis (pagal apkrovą) + 2 cm
    const COLS = (c.supports || []).filter((k) => k.kind === 'column');
    const hitCol = (o) => COLS.some((k) => k.level === o.level && ovl(box(o), colBox(k)));
    const AI = N.Attic && N.Attic.info ? N.Attic.info(c) : null;
    const list = N.TplPlus.roofClash(c).map((x) => x.it);
    c.items.forEach((it) => { if (!list.includes(it) && !SOFT.test(it.cat) && !(N.ITEMS[it.cat] || {}).ceiling && !(N.ITEMS[it.cat] || {}).stairs && !/curtain|blind|smoke|socket|switch|chandelier|pendant/i.test(it.cat) && hitCol(it)) list.push(it); });
    list.forEach((it) => {
      const x0 = it.x, y0 = it.y, room = c.rooms.find((r) => r.level === it.level && !N.isOutdoor(r) && N.G.inPoly([x0, y0], r.pts));
      const dm = N.itemDims(it), D = N.ITEMS[it.cat] || {}, z = it.z != null ? it.z : D.z || 0;
      const fits = () => {
        const P = N.G.itemPts(it, dm.w, dm.d);
        if (room && !P.every((q) => N.G.inPoly(q, room.pts))) return false;
        if (AI && it.level === AI.li && P.concat([[it.x, it.y]]).some((q) => N.Attic.ceilAt(c, q[0], q[1]) < z + (it.h || dm.h) - 1)) return false;
        if (hitCol(it)) return false;
        const b = box(it);
        return !c.items.some((o) => o !== it && o.level === it.level && !SOFT.test(o.cat) && !(N.ITEMS[o.cat] || {}).ceiling && ovl(b, box(o)));
      };
      let best = null;
      for (let k = 10; k <= 300 && !best; k += 10) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { it.x = x0 + dx * k; it.y = y0 + dy * k; if (fits()) { best = [it.x, it.y]; break; } }
      it.x = x0; it.y = y0;
      if (best) { itemOps.push(['iset', it.level, x0, y0, it.cat, { x: best[0], y: best[1] }]); Object.assign(it, { x: best[0], y: best[1] }); return; }
      const ceil = AI && it.level === AI.li ? Math.min(...N.G.itemPts(it, dm.w, dm.d).concat([[x0, y0]]).map((q) => N.Attic.ceilAt(c, q[0], q[1]))) : -1;
      if (!hitCol(it) && /wardrobe|shelf|cabinet|dresser|kids-set/i.test(it.cat) && ceil - z - 5 >= 60) { const h = Math.floor((ceil - z - 5) / 5) * 5; itemOps.push(['iset', it.level, x0, y0, it.cat, { h }]); it.h = h; return; }
      itemOps.push(['idel', it.level, x0, y0, it.cat]); c.items.splice(c.items.indexOf(it), 1);
    });
    if (itemOps.length) fix.items = itemOps;
    c._rev = (c._rev || 0) + 1;
  }
  if (!Object.keys(fix).length) delete d.fix; else d.fix = fix;
  // filtro duomenys – iš galutinio projekto (laikančios sienos mūrinės, storesnės – plotas šiek tiek keičiasi)
  if (!d.base && d.meta) { const m = N.TplPlus.metaOfProject(B(d)); ['fl', 'bas', 'bed', 'area', 'garage'].forEach((k) => { if (k in m) d.meta[k] = m[k]; }); }
  // likę – kaip atidarius (newFromTemplate: po N.furnCheckFix ir baldų pataisų)
  const aps = N.Apsaugos && N.Apsaugos.check ? N.Apsaugos.check(c).map((x) => 'apsauga: ' + (x.code || '') + ' ' + String(x.msg || x.text || x.title || '').slice(0, 80)) : [];
  const swh = N.TplPlus.stairWallHit(c).map((x) => 'laiptai-siena: ' + x.why);
  return { d, blocked: N.TplPlus.doorBlock(c).length, left: warn(c).map((x) => x.code + ': ' + x.title).concat(aps, swh).concat(N.TplPlus.roofClash(c).map((x) => 'roof-item: ' + x.it.cat + ' ' + Math.round(x.top) + ' > ' + Math.round(x.ceil))) };
  }
}

/** K3: naršyklėje – patalpų, kurios siauresnės ar mažesnės už normą (norms width / area), tipai ir jų ašinis plotis. */
function roomNeeds(d) {
  const p = N.TplPlus.build(d), out = {};
  N.Norms.check(p).filter((x) => (x.code === 'width' || x.code === 'area') && x.roomId).forEach((x) => {
    const r = p.rooms.find((q) => q.id === x.roomId);
    if (!r) return;
    // sekli juosta (kompaktiško namo Hb ~2,3 m): siaura kryptis – y ir < 3 m → juostų gylis (depth), kitaip – tipo plotis
    const xs = r.pts.map((v) => v[0]), ys = r.pts.map((v) => v[1]);
    const wx = Math.max(...xs) - Math.min(...xs), wy = Math.max(...ys) - Math.min(...ys);
    const k = r.type !== 'living' && wy < wx - 5 && wy < 300 ? 'depth' : r.type;
    out[k] = (out[k] || 0) + 1;
  });
  return out;
}
/** Kalibravimas + K3 pataisos: jei liko per siaurų ar per mažų patalpų – didinamas tų tipų mažiausias plotis (d.mw) ir
 *  kalibruojama iš naujo (mastelis k, kad plotas liktų artimas tikslui); tada polishOne (angos, energija, konstrukcijos, langai). */
async function fitOnce(pg, d0) {
  const BASE = { living: 370, bedroom: 300, kids: 300, office: 300, bath: 200, wc: 120, hall: 160, corridor: 120, kitchen: 220, depth: 300 };
  let mw = Object.assign({}, d0.mw || {}), r = null;
  let prev = null;
  for (let pass = 0; pass < 8; pass++) {
    const x = JSON.parse(JSON.stringify(d0)); if (Object.keys(mw).length) x.mw = Object.assign({}, mw);
    ['compact', 's', 'k', 'tiny', 'knee', 'meta', 'fix'].forEach((k) => delete x[k]); // kalibravimo rezultatai – ne įvestis (kitaip compact lieka p, bet ištrinamas iš aprašo)
    let need;
    try {
      r = await pg.evaluate(`(${calibrateOne.toString()})(${JSON.stringify(x)})`);
      need = await pg.evaluate(`(${roomNeeds.toString()})(${JSON.stringify(r)})`);
    } catch (e) { // per platus kambarys nebetelpa išdėstyme – lieka ankstesnis
      if (!prev) throw e;
      r = prev; break;
    }
    if (!Object.keys(need).length || (r.meta && r.meta.bad && prev)) { if (r.meta && r.meta.bad && prev) r = prev; break; }
    prev = r;
    Object.keys(need).forEach((t) => { mw[t] = mw[t] ? mw[t] + 20 : BASE[t] || 300; });
  }
  const q = await pg.evaluate(`(${polishOne.toString()})(${JSON.stringify(r)})`);
  return { d: q.d, left: q.left, blocked: q.blocked || 0 };
}
/** Kalibravimas + pataisos; jei lieka įspėjimų – kiti to paties aprašo variantai (rūsio variantas, veidrodinis, žemesnis 1 aukštas
 *  sraigtiniams laiptams; mažiausiems realiems namams – ploto nuokrypis iki ±20 % nuo CSV, meta.tol). B3: daliai daugiaaukščių –
 *  U formos laiptai (d.stairs), jei su jais šablonas lieka be įspėjimų (bent ~20 % laiptų – ne tiesūs). */
async function fitOne(pg, d0) {
  if (d0.src && d0.tol == null) d0 = Object.assign({}, d0, { tol: 0.15 }); // realus namas – plotas ±15 % nuo CSV (ir atsarginiai variantai)
  const ok = (x) => x && !x.d.meta.bad && !x.left.length;
  let best = await fitOnce(pg, d0);
  if (!ok(best)) {
    const alts = [];
    // sraigtiniai: didesnis skersmuo (pakopos gylis ≥ 25 cm), žemesnis 1 aukštas (pakopa ≤ 20 cm), platesnis holas (anga nekerta sienų)
    const spir = [{ h0: 250, spiralD: 230, cw: 260 }, { h0: 250, spiralD: 240, cw: 280 }];
    if (best.left.some((l) => /^(stairspiral|laiptai-siena)/.test(l))) alts.push(...spir, ...(d0.tol ? spir.map((a) => Object.assign({ tol: 0.3 }, a)) : []));
    if (best.left.some((l) => /^stairspiral/.test(l))) alts.push({ h0: 250, spiralD: 210 }, { h0: 260, spiralD: 220 }, { h0: 250, spiralD: 220 }, { h0: 270 }, { h0: 260 }, { stairs: 'stairs-straight' });
    if (best.left.some((l) => /^stairspiral/.test(l)) && d0.tol) alts.push({ h0: 250, spiralD: 210, tol: 0.3 }, { h0: 250, spiralD: 220, tol: 0.3 });
    // laiptai kerta sieną (tiesiems neužtenka koridoriaus ilgio): U / L / sraigtiniai arba ilgesnis koridorius
    if (best.left.some((l) => /^laiptai-siena/.test(l))) {
      alts.push({ stairs: 'stairs-u' }, { stairs: 'stairs-l' }, { wx: 100 }, { wx: 200 }, { wx: 300 }, { stairs: 'stairs-spiral', h0: 270 }, { stairs: 'stairs-u', wx: 150 });
      if (d0.tol) alts.push({ stairs: 'stairs-u', tol: 0.3 }, { wx: 100, tol: 0.3 }, { wx: 200, tol: 0.3 }, { stairs: 'stairs-spiral', h0: 270, tol: 0.3 }, { stairs: 'stairs-u', wx: 150, tol: 0.3 }, { stairs: 'stairs-spiral', h0: 260, tol: 0.3 });
    }
    if (d0.tol && best.left.some((l) => /^(area|width)/.test(l))) alts.push({ tol: 0.2 }, { tol: 0.2, cw: 200 }, { tol: 0.2, cw: 200, mirror: !d0.mirror });
    if (d0.bas) alts.push({ v: ((d0.v || 0) + 1) % 3 }, { v: ((d0.v || 0) + 2) % 3 });
    alts.push({ mirror: !d0.mirror });
    if (d0.tol) alts.push({ tol: 0.2, mirror: !d0.mirror });
    // paskutinė galimybė (P: paslėpti ≠ pataisyti) – mažiausiems realiems namams iki ±30 % nuo CSV (meta.tol = 0,3, ataskaitoje)
    if (d0.tol && best.left.some((l) => /^(area|width)/.test(l))) alts.push({ tol: 0.3 }, { tol: 0.3, cw: 200 }, { tol: 0.3, mirror: !d0.mirror });
    for (const a of alts) {
      let x;
      try { x = await fitOnce(pg, Object.assign(JSON.parse(JSON.stringify(d0)), a)); } catch (e) { continue; }
      if (x.d.meta.bad) continue;
      if (!best || best.d.meta.bad || x.left.length < best.left.length) best = x;
      if (ok(best)) break;
    }
  }
  // B3 + Kokybė (laiptai neužstoja durų): kiti laiptų tipai (U, L, sraigtiniai su žemesniu 1 aukštu) – imamas be įspėjimų ir su
  // mažiausiai užstotų durų; esant lygybei daliai daugiaaukščių (kas antram – pagal id) – ne tiesūs (įvairovė)
  const hash = [...d0.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  if (ok(best) && d0.fl !== '1' && !best.d.tiny && !d0.stairs) {
    const cur = best.d.stairs || 'stairs-straight';
    const order = hash % 4 === 1 ? [{ stairs: 'stairs-l' }, { stairs: 'stairs-u' }] : [{ stairs: 'stairs-u' }, { stairs: 'stairs-l' }]; // L laiptai – daliai šablonų pirmiausia
    for (const a of order.concat([{ stairs: 'stairs-straight' }, { stairs: 'stairs-spiral', h0: 270 }])) {
      if (a.stairs === cur || (!best.blocked && hash % 2 !== 0)) continue;
      if (!best.blocked && a.stairs === 'stairs-straight') continue;
      try {
        const x = await fitOnce(pg, Object.assign(JSON.parse(JSON.stringify(best.d)), a, { meta: undefined, fix: undefined }));
        if (!ok(x) || x.d.meta.bed !== best.d.meta.bed || x.d.meta.fl !== best.d.meta.fl) continue;
        if (x.blocked < best.blocked || (x.blocked === best.blocked && (best.d.stairs || 'stairs-straight') === 'stairs-straight' && hash % 2 === 0)) best = x;
        if (!best.blocked && (best.d.stairs || 'stairs-straight') !== 'stairs-straight') break;
      } catch (e) { /* kitas tipas */ }
    }
  }
  // laiptai vis dar užstoja duris – ilgesnis koridorius (namas platesnis, '*' patalpos – erdvesnės)
  if (ok(best) && best.blocked) {
    for (const wx of [100, 160, 220, 300]) {
      try {
        const x = await fitOnce(pg, Object.assign(JSON.parse(JSON.stringify(best.d)), { wx, meta: undefined, fix: undefined }));
        if (!ok(x) || x.d.meta.bed !== best.d.meta.bed || x.d.meta.fl !== best.d.meta.fl) continue;
        if (x.blocked < best.blocked) best = x;
        if (!best.blocked) break;
      } catch (e) { /* kitas */ }
    }
  }
  const d = best.d;
  if (d.tol === 0.2 || d.tol === 0.3) d.meta.tol = d.tol;
  if (best.left.length && !d.meta.bad) d.meta.warn = best.left.join(' | ');
  return d;
}

async function calibrate(descs, log = console.log) {
  const { b, pg, srv, errs } = await openApp();
  const out = [];
  const t0 = Date.now();
  for (let i = 0; i < descs.length; i++) {
    const d = descs[i];
    let r;
    try { r = await fitOne(pg, d); } catch (e) { r = Object.assign({}, d, { meta: { bad: 'išimtis: ' + e.message.slice(0, 200) } }); }
    out.push(r);
    if (r.meta.bad) log('  ✗ ' + d.id + ': ' + r.meta.bad);
    else if (r.meta.warn) log('  ! ' + d.id + ': ' + r.meta.warn);
    // K3 (P sprendimas, kritikas B1 „šablonas su įspėjimu į galeriją nepatenka“): likę įspėjimai – šablonas paslepiamas su priežastimi
    // (meta.bad + meta.hide; N.TplPlus.all() jo negrąžina – nerodomas galerijoje ir vedlyje)
    if (r.meta.warn && !r.meta.bad) { r.meta.bad = 'paslėptas – lieka normų įspėjimai: ' + r.meta.warn; r.meta.hide = true; }
    delete r.meta.warn;
    if ((i + 1) % 20 === 0) log(`  … ${i + 1}/${descs.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  if (errs.length) log('PAGEERROR: ' + errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  return out;
}

function writeData(file, varName, descs, header) {
  const lines = descs.map((d) => '  ' + JSON.stringify(d) + ',');
  const txt = `/* ${header}\n   Sugeneruota ${path.basename(process.argv[1])} – ranka nekeisti. */\nwindow.N = window.N || {};\nN.${varName} = [\n${lines.join('\n')}\n];\n`;
  fs.writeFileSync(path.join(ROOT, file), txt);
}

module.exports = { ROOT, server, openApp, calibrate, calibrateOne, polishOne, fitOne, roomNeeds, writeData };
