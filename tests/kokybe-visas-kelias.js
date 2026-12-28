/* KOKYBĖ – „visas kelias“ (etapas 2026-12-28): pradžia → šablonas → planas → vidus → išorė → aplinka → vaikščiojimas → sąmata → statyba → PDF.
   Kiekviename žingsnyje, 390 / 1280 / 1440 / 1920 px, tik tikri paspaudimai:
     (K) konsolėje 0 klaidų ir 0 įspėjimų (atmetamas tik programinio WebGL triukšmas – lib.js NOISE);
     (U) niekas neuždengta: kiekvienas matomas mygtukas / laukas / teksto eilutė yra viršuje (elementsFromPoint, 5 taškai);
     (P) 2D plano kambarių niekas nedengia (tinklelis kambarių viduje);
     (Z) žyma „Viduje / Lauke“: vaikštant – pagal figūrėlės vietą, kitaip – pagal kameros vietą (virš stogo ar už sienų = Lauke);
     (N) po vaikščiojimo „Sąmata“ grąžina viso namo vaizdą (ne vaikščiojimas; ≥ 50 % namo tūrio taškų (3×3×3) ekrane ir niekuo neuždengti);
     (F) PDF atsisiunčiamas.
   Uždengimo matas: elementas „uždengtas“, jei virš jo taško yra NE jo paties ir NE jo protėvio nepermatomas elementas (ir su pointer-events: none).
   Iš slinkties srities išstumti elementai neskaičiuojami (jie ne uždengti, o neprislinkti). Atidarytas modalas (#start, <dialog>) – tikrinamas tik jis.
   Po vartotojo atidarytu skydeliu (Sąmata / telefono lapas – matoma „Uždaryti“) likę elementai ne klaida, o skaičius „under“ ataskaitoje.
   Paleidimas: node tests/kokybe-visas-kelias.js [plotis …]   (numatyta 390 1280 1440 1920); SABLONAS=<id> – kitas šablonas.
   Kadrai ir pilnas sąrašas – $OUT (numatyta /tmp/namas-test-out)/visas-kelias/. */
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./kokybe/lib.js');

const SIZES = { 390: [390, 844], 1280: [1280, 800], 1440: [1440, 900], 1920: [1920, 1080] };
const WIDTHS = process.argv.slice(2).filter((a) => SIZES[a]).map(Number);
const OUT = path.join(process.env.OUT || path.join(os.tmpdir(), 'namas-test-out'), 'visas-kelias');
fs.mkdirSync(OUT, { recursive: true });
const R = L.checker('kokybe-visas-kelias');

/* --- naršyklėje: uždengti elementai ir plano kambariai --- */
const PROBE = () => {
  const st = document.createElement('style'); st.textContent = '*{pointer-events:auto !important}'; document.head.appendChild(st);
  const W = innerWidth, H = innerHeight;
  const shown = (e) => { if (e.checkVisibility && !e.checkVisibility()) return false; /* ir uždaryto <details> turinys */ for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.1) return false; } return true; };
  const clip = (e, r) => {
    let l = Math.max(r.left, 0), t = Math.max(r.top, 0), rr = Math.min(r.right, W), b = Math.min(r.bottom, H);
    let fixed = getComputedStyle(e).position === 'fixed';
    for (let a = e.parentElement; a && a !== document.body && !fixed; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflow !== 'visible' || s.overflowX !== 'visible' || s.overflowY !== 'visible') { const c = a.getBoundingClientRect(); l = Math.max(l, c.left); t = Math.max(t, c.top); rr = Math.min(rr, c.right); b = Math.min(b, c.bottom); }
      if (s.position === 'fixed') fixed = true;
    }
    return rr - l >= 4 && b - t >= 4 ? { l, t, r: rr, b } : null;
  };
  const name = (e) => !e ? '?' : e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : '') + (e.id ? '' : (() => { const p = e.closest('[id]'); return p ? ' (#' + p.id + ')' : ''; })());
  const alpha = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(/[, /]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const textAt = (e, x, y) => [...e.childNodes].some((n) => { if (n.nodeType !== 3 || !n.textContent.trim()) return false; const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()].some((q) => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom); });
  const opaque = (e, x, y) => {
    if (!shown(e)) return false;
    if (/^(IMG|CANVAS|INPUT|SELECT|VIDEO)$/.test(e.tagName)) return true;
    if (e instanceof SVGElement) return e.tagName !== 'svg' && e.tagName !== 'g';
    const s = getComputedStyle(e);
    return alpha(s.backgroundColor) >= 0.5 || s.backgroundImage !== 'none' || textAt(e, x, y);
  };
  /* kas dengia tašką: null – niekas */
  const over = (el, x, y) => {
    for (const e of document.elementsFromPoint(x, y)) {
      if (e === el || el.contains(e) || e.contains(el)) return null;
      if (e.closest && el.closest && e.closest('label') && e.closest('label') === el.closest('label')) return null;
      if (opaque(e, x, y)) return e;
    }
    return null;
  };
  const dlg = document.querySelector('dialog[open]');
  const start = document.querySelector('#start');
  const scope = dlg || (start && !start.hidden && shown(start) ? start : document.body);
  const found = [], seen = new Set();
  /* vartotojo atidarytas skydelis virš turinio (antraštė su „Uždaryti“ matoma) – po juo likę dalykai skaičiuojami atskirai („under“) */
  const x1 = document.querySelector('#dclose'), x2 = document.querySelector('#msclose');
  const drawer = (x1 && shown(x1) && x1.getBoundingClientRect().width > 0) || (x2 && shown(x2) && x2.getBoundingClientRect().width > 0) ? document.querySelector('#panel') : null;
  let under = 0;
  const report = (kind, el, label, pts) => {
    let hit = pts.map(([x, y]) => over(el, x, y)).filter(Boolean);
    if (hit.length && drawer && !drawer.contains(el)) { const rest = hit.filter((h) => !drawer.contains(h)); if (!rest.length) under++; hit = rest; }
    if (!hit.length) return;
    const by = name(hit[0].closest('button,[role=button],input,select,.card,[id]') || hit[0]);
    const key = kind + '|' + name(el) + '|' + label + '|' + by;
    if (seen.has(key)) return; seen.add(key);
    found.push({ kind, el: name(el), label: label.slice(0, 50), by, n: hit.length, of: pts.length });
  };
  const five = (c) => { const w = c.r - c.l, h = c.b - c.t; return [[.5, .5], [.15, .5], [.85, .5], [.5, .2], [.5, .8]].map(([a, b]) => [c.l + w * a, c.t + h * b]); };
  for (const el of scope.querySelectorAll('button,[role=button],a[href],input,select,textarea,li[data-step],summary')) {
    if (!shown(el)) continue;
    const c = clip(el, el.getBoundingClientRect()); if (!c) continue;
    report('mygtukas', el, (el.textContent || el.getAttribute('aria-label') || el.title || '').trim().replace(/\s+/g, ' '), five(c));
  }
  const tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const s = n.textContent.trim(); if (s.length < 2) continue;
    const el = n.parentElement;
    if (!el || el.closest('option,script,style,svg,button,[role=button],a[href]') || !shown(el)) continue;
    const g = document.createRange(); g.selectNodeContents(n);
    for (const q of g.getClientRects()) {
      const c = clip(el, q); if (!c || c.b - c.t < (q.bottom - q.top) * 0.6) continue;
      report('tekstas', el, s.replace(/\s+/g, ' '), [[.5, .5], [.1, .5], [.9, .5]].map(([a, b]) => [c.l + (c.r - c.l) * a, c.t + (c.b - c.t) * b]));
    }
  }
  /* 2D plano kambariai */
  let plan = null;
  const A = N.App, P = A && A.plan, svg = document.querySelector('#svg');
  if (scope === document.body && P && P.view && A.p && svg && shown(svg)) {
    const sr = clip(svg, svg.getBoundingClientRect()), org = svg.getBoundingClientRect();
    if (sr) {
      let tot = 0, cov = 0; const by = {};
      for (const room of A.p.rooms.filter((q) => q.level === A.level && q.pts && q.pts.length >= 3)) {
        const xs = room.pts.map((v) => v[0]), ys = room.pts.map((v) => v[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), dx = (Math.max(...xs) - x0) / 10, dy = (Math.max(...ys) - y0) / 10;
        for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
          const wx = x0 + dx * (i + .5), wy = y0 + dy * (j + .5);
          if (!N.G.inPoly([wx, wy], room.pts)) continue;
          const x = org.left + P.view.x + wx * P.view.s, y = org.top + P.view.y + wy * P.view.s;
          if (x < sr.l || x > sr.r || y < sr.t || y > sr.b) continue;
          tot++;
          const o = over(svg, x, y);
          if (o) { cov++; const k = name(o.closest('button,.card,[id]') || o) + ' → ' + room.name; by[k] = (by[k] || 0) + 1; }
        }
      }
      plan = { tot, cov, by };
    }
  }
  st.remove();
  return { found, plan, under, drawer: !!drawer, scope: scope.id || scope.tagName };
};

/* --- žyma Viduje / Lauke --- */
const WHERE = () => {
  const A = N.App, v = A.v3, el = document.querySelector('#whereIO');
  if (!el || !A.p || !v || !v.cam) return null;
  const inRoom = (x, y, level) => A.p.rooms.some((r) => r.level === level && !N.isOutdoor(r) && r.pts && r.pts.length >= 3 && N.G.inPoly([x, y], r.pts));
  const walking = v.mode === 'walk';
  let want, why;
  if (walking) { const w = v.walk; want = inRoom(w.x, w.y, w.level) ? 'Viduje' : 'Lauke'; why = `figūrėlė x=${Math.round(w.x)} y=${Math.round(w.y)} a=${w.level}`; }
  else {
    const c = v.cam.position, x = c.x * 100, y = c.z * 100, h = c.y * 100;
    const inside = A.p.levels.some((lv) => { const z0 = N.levelZ(A.p, lv.idx); return h >= z0 - 1 && h <= z0 + (lv.height || 280) && inRoom(x, y, lv.idx); });
    want = inside ? 'Viduje' : 'Lauke';
    why = `kamera x=${Math.round(x)} y=${Math.round(y)} aukštis=${Math.round(h)} cm, ${inside ? 'kambaryje' : 'už namo / virš jo'}`;
  }
  return { got: el.textContent.trim(), want, why, mode: v.mode, cam: v.camType };
};

const ready3d = async (pg) => {
  await pg.waitForFunction(() => { const v = window.N && N.App && N.App.v3, l = document.querySelector('#v3load'); return v && v.ctx && !v._busy && !v._compiling && (!l || l.hidden || getComputedStyle(l).display === 'none'); }, null, { timeout: 240000, polling: 200 }).catch(() => {});
  await pg.waitForTimeout(1500);
};

async function run(width) {
  const [w, h] = SIZES[width], phone = width <= 700, tag = String(width);
  const t0 = Date.now();
  const o = await L.open({ viewport: { width: w, height: h } });
  const { pg, log } = o;
  const rep = [];
  let seenE = 0, seenW = 0, n = 0;
  const step = async (id, title, act, opts = {}) => {
    log.ctx = tag + ' ' + id;
    n++;
    try { if (act) await act(); } catch (e) { R.chk(false, `(E) ${tag} ${id}: ${title} – žingsnio nepavyko atlikti`, 'kelias', String(e.message).split('\n').slice(0, 3).join(' ')); return; }
    if (opts.wait3d !== false) await ready3d(pg);
    await pg.waitForTimeout(400);
    const probe = await pg.evaluate(PROBE);
    await pg.screenshot({ path: path.join(OUT, `${tag}-${String(n).padStart(2, '0')}-${id}.png`) });
    const e = log.err.slice(seenE), wn = log.warn.slice(seenW); seenE = log.err.length; seenW = log.warn.length;
    R.chk(!e.length, `(K) ${tag} ${id}: konsolės klaidos ${e.length}`, 'konsolė', e.slice(0, 3).join(' | '));
    R.chk(!wn.length, `(K) ${tag} ${id}: konsolės įspėjimai ${wn.length}`, 'konsolė', [...new Set(wn.map((x) => x.replace(/^\[[^\]]*\] /, '').slice(0, 110)))].slice(0, 4).join(' | '));
    R.chk(!probe.found.length, `(U) ${tag} ${id}: uždengta ${probe.found.length}`, 'uždengta', probe.found.slice(0, 5).map((f) => `${f.kind} „${f.label}“ ← ${f.by}`).join(' ; '));
    if (probe.plan && probe.plan.tot) R.chk(!probe.plan.cov, `(P) ${tag} ${id}: 2D plano kambarių uždengta ${probe.plan.cov}/${probe.plan.tot} taškų`, 'planas', Object.entries(probe.plan.by).slice(0, 5).map(([k, v]) => k + ' ' + v).join(' ; '));
    let wh = null;
    if (opts.where !== false) {
      wh = await pg.evaluate(WHERE);
      if (wh) R.chk(wh.got === wh.want, `(Z) ${tag} ${id}: žyma „${wh.got}“, turi būti „${wh.want}“`, 'žyma', wh.why);
    }
    rep.push({ id, title, probe, where: wh, err: e, warn: wn });
  };
  const visible = async (sel) => pg.isVisible(sel).catch(() => false);
  const goStep = async (s) => {
    const sel = `#steps li[data-step="${s}"]`;
    await pg.click(sel, { timeout: 15000 });
  };
  const closeDrawer = async () => { if (await visible('#dclose')) await pg.click('#dclose'); else if (await visible('#msclose')) await pg.click('#msclose'); };

  await step('pradzia', 'Pradžios ekranas', async () => { await pg.waitForSelector('#start [data-act="templates"]', { state: 'visible', timeout: 120000 }); }, { wait3d: false, where: false });
  await step('sablonai', 'Šablonų sąrašas', async () => { await pg.click('#start [data-act="templates"]'); await pg.waitForSelector('#start .tc', { state: 'visible', timeout: 60000 }); await pg.waitForTimeout(800); }, { wait3d: false, where: false });
  await step('planas', 'Šablonas → Planas', async () => {
    if (process.env.SABLONAS) await pg.evaluate((id) => N.App.newFromTemplate(id), process.env.SABLONAS);
    else await pg.click('#start .tc >> nth=0');
    await pg.waitForFunction(() => N.App.p && document.querySelector('#start').hidden, null, { timeout: 120000 });
  });
  if (phone) await step('planas-2d', 'Telefone: 2D planas', async () => { await pg.click('#mbar [data-ms="plan"]'); await pg.waitForTimeout(800); });
  await step('vidus', 'Vidus', async () => { if (phone) await closeDrawer(); await goStep('finish'); });
  await step('isore', 'Išorė', async () => { await goStep('out'); });
  await step('aplinka', 'Aplinka', async () => { await goStep('ext'); });
  await step('planas-atgal', 'Planas po Aplinkos', async () => { await goStep('plan'); });
  await step('pirmu', 'Vaikščiojimas pirmu asmeniu', async () => { await pg.click('#v3walk'); await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 120000 }); });
  await step('pirmu-eina', 'Einama W', async () => { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1500); await pg.keyboard.up('KeyW'); });
  await step('trecio', 'Trečiu asmeniu', async () => { await pg.click('#v3cam [data-cam="third"]'); });
  await step('lauke', 'Figūrėlė lauke (perkelta 3 m prieš namą)', async () => {
    await pg.evaluate(() => { const A = N.App, pts = A.p.rooms.filter((r) => r.level === 0).flatMap((r) => r.pts); A.v3.walkStart((Math.min(...pts.map((v) => v[0])) + Math.max(...pts.map((v) => v[0]))) / 2, Math.max(...pts.map((v) => v[1])) + 300, 0); A.v3.dirty = true; });
    await pg.keyboard.down('KeyW'); await pg.waitForTimeout(150); await pg.keyboard.up('KeyW'); await pg.waitForTimeout(600);
  });
  await step('samata', 'Sąmata (po vaikščiojimo)', async () => { if (phone) await pg.click('#mbCost'); else await goStep('cost'); await pg.waitForTimeout(1500); });
  log.ctx = tag + ' samata';
  const cam = await pg.evaluate(() => {
    const A = N.App, v = A.v3, c = v.cam.position, rooms = A.p.rooms.filter((r) => !N.isOutdoor(r) && r.level >= 0), pts = rooms.flatMap((r) => r.pts);
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const top = Math.max(...rooms.map((r) => N.levelZ(A.p, r.level) + N.getLevel(A.p, r.level).height));
    const canvas = document.querySelector('#v3c canvas'), r = canvas.getBoundingClientRect();
    v.cam.updateMatrixWorld();
    /* atidarytas 2D langelis / skydelis: programa kadrą piešia su rodinio poslinkiu (e-view.js _fsOn) – projekcijai tas pats */
    const fs_ = v._fsOn && v._fsOn();
    if (fs_) { const d = v.renderer.domElement; v.cam.setViewOffset(d.width, d.height, -fs_.dx * d.width / fs_.W, -fs_.dy * d.height / fs_.H, d.width, d.height); }
    const st = document.createElement('style'); st.textContent = '*{pointer-events:auto !important}'; document.head.appendChild(st);
    let tot = 0, vis = 0;
    for (const fx of [0, .5, 1]) for (const fy of [0, .5, 1]) for (const fz of [0, .5, 1]) {
      tot++;
      const s = new THREE.Vector3((x0 + (x1 - x0) * fx) / 100, top * fz / 100, (y0 + (y1 - y0) * fy) / 100).project(v.cam);
      if (Math.abs(s.x) > 1 || Math.abs(s.y) > 1 || s.z > 1) continue;
      if (document.elementFromPoint(r.left + (s.x + 1) / 2 * r.width, r.top + (1 - s.y) / 2 * r.height) === canvas) vis++;
    }
    st.remove();
    if (fs_) v.cam.clearViewOffset();
    const cx = (x0 + x1) / 200, cy = (y0 + y1) / 200;
    return { mode: v.mode, type: v.camType, dist: Math.round(Math.hypot(c.x - cx, c.z - cy, c.y - 1.5) * 10) / 10, visible: vis, of: tot };
  });
  R.chk(cam.mode !== 'walk' && cam.visible >= cam.of / 2, `(N) ${tag}: po vaikščiojimo „Sąmata“ – matosi namas (${cam.visible}/${cam.of} tūrio taškų)`, 'kamera', JSON.stringify(cam));
  await step('statyba', 'Statyba', async () => { await closeDrawer(); await goStep('build'); await pg.waitForTimeout(2500); });
  await step('dokumentai', 'Dokumentai', async () => { await closeDrawer(); await goStep('docs'); await pg.waitForTimeout(1500); });
  await step('pdf-dialogas', 'PDF dialogas', async () => {
    if (await visible('#pb [data-act="pdf"]')) await pg.click('#pb [data-act="pdf"]');
    else { await closeDrawer(); await pg.click('#mbtn'); await pg.click('#menu [data-m="pdf"]'); }
    await pg.waitForSelector('dialog[open] button[value="ok"]', { timeout: 30000 });
  }, { wait3d: false, where: false });
  await step('pdf-perziura', 'PDF peržiūra', async () => {
    await pg.click('dialog[open] button[value="ok"]');
    await pg.waitForSelector('dialog[open] button[value="dl"]', { state: 'visible', timeout: 480000 });
    await pg.waitForTimeout(3000);
  }, { wait3d: false, where: false });
  await step('pdf', 'PDF atsisiuntimas', async () => {
    const dl = pg.waitForEvent('download', { timeout: 120000 });
    dl.catch(() => {});
    await pg.click('dialog[open] button[value="dl"]');
    const d = await dl; const f = path.join(OUT, tag + '.pdf'); await d.saveAs(f);
    const sz = fs.statSync(f).size;
    R.chk(sz > 20000 && fs.readFileSync(f).slice(0, 4).toString() === '%PDF', `(F) ${tag}: PDF atsisiųstas`, 'pdf', `${sz} baitų`);
    await pg.waitForTimeout(1000);
  }, { wait3d: false, where: false });
  fs.writeFileSync(path.join(OUT, tag + '.json'), JSON.stringify(rep, null, 1));
  console.log(`${tag} px: ${n} žingsnių per ${Math.round((Date.now() - t0) / 1000)} s`);
  await o.close();
}

(async () => {
  for (const w of WIDTHS.length ? WIDTHS : [390, 1280, 1440, 1920]) {
    try { await run(w); } catch (e) { R.chk(false, `(E) ${w}: kelias nutrūko`, 'kelias', String(e.stack || e.message).split('\n').slice(0, 3).join(' ')); }
  }
  R.summary();
  process.exit(process.exitCode || 0);
})();
