// Inžinerija 3D ir kolizijos (agentas E): visi šablonai – po trasų derinimo 0 kolizijų (T11), geometrija, piešimo kvietimai,
// kadro laikas, nepriklausomas vamzdžių × ortakių susikirtimų patikrinimas taškų tinkleliu (derintoje ir nederintoje geometrijoje),
// „nuskristi į koliziją“, medinės perdangos (PER-02) variantas be kolizijų, generatoriaus variantai (tests/generatorius.js programos) be kolizijų, vėdinimo normos (STR 2.09.02 11 priedas, 36.3.2 p.), pastogės ortakiai virš sąvarų lubų, apėjimai plane, PDF puslapis.
// Naudojimas: node tests/mep-3d.js [šablonai]; OUT=katalogas (numatyta /tmp/mep-3d). Ataskaita: docs/reports/mep-3d.md
const OUT = process.env.OUT || '/tmp/mep-3d'; require('fs').mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
const SHOTS = { 'seimos-100': 'overview', 'dviaukstis-180': 'fly', 'mansarda-130': 'overview' };
const GSRC = fs.readFileSync(path.join(__dirname, 'generatorius.js'), 'utf8');
const PROGS = GSRC.slice(GSRC.indexOf('const PROGS = ['), GSRC.indexOf('];', GSRC.indexOf('const PROGS = [')) + 2);
const GBASE = GSRC.match(/const BASE = `([\s\S]*?)`;/)[1];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(2000);
  const ids = process.argv[2] ? process.argv[2].split(',') : await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const rows = [], fails = [];
  for (const id of ids) {
    await pg.evaluate((id) => { const A = N.App; A.newFromTemplate(id); A.p.eng = N.Eng.generate(A.p); A.commit(); if (A.v3) { A.v3.mepSet({ on: false }); A.v3.rebuild(); A.v3.fitView(); } }, id);
    await pg.waitForTimeout(400);
    const r = await pg.evaluate(() => {
      const A = N.App, v = A.v3, p = A.p;
      const gl = v.renderer.getContext();
      v.renderer.info.autoReset = false;
      const frame = (n = 6) => {
        v.renderer.render(v.scene, v.cam); gl.finish();
        let ms = Infinity;
        for (let k = 0; k < 3; k++) { // mažiausias iš 3 serijų – mažiau triukšmo programinėje grafikoje
          const t0 = performance.now();
          for (let i = 0; i < n; i++) v.renderer.render(v.scene, v.cam);
          gl.finish();
          ms = Math.min(ms, (performance.now() - t0) / n);
        }
        v.renderer.info.reset(); v.renderer.render(v.scene, v.cam);
        return { calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles, ms };
      };
      const base = frame();
      const tb = performance.now();
      v.mepSet({ on: true, xray: false });
      const buildMs = performance.now() - tb;
      const mep = frame();
      v.mepSet({ xray: true });
      const xray = frame();
      const S = v.mep, st = S.stats;
      const d = N.Eng.view(p), geo = N.Eng.mep3d(p, d), R = N.Eng.clashes(p, d, geo);
      const geoRaw = N.Eng.mep3d(p, d, { raw: true }), RR = N.Eng.clashes(p, d, geoRaw);
      // nepriklausomas patikrinimas: vamzdžių ir ortakių taškai kas 2 cm 10 cm tinklelyje
      const PIPE = new Set(['cold', 'hot', 'sewer', 'stack']), DUCT = new Set(['sup', 'ext', 'fresh', 'exh', 'nat']);
      const indep = (geo, R) => {
      const grid = new Map(), cell = 10;
      const pts = (s) => { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]), n = Math.max(1, Math.ceil(L / 2)), o = []; for (let i = 0; i <= n; i++) { const t = i / n; o.push([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t, s.a[2] + (s.b[2] - s.a[2]) * t]); } return o; };
      geo.segs.filter((s) => DUCT.has(s.s)).forEach((s) => pts(s).forEach((q) => { const k = q.map((x) => Math.floor(x / cell)).join(','); if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ q, s }); }));
      const found = new Map();
      geo.segs.filter((s) => PIPE.has(s.s)).forEach((s) => pts(s).forEach((q) => {
        const c = q.map((x) => Math.floor(x / cell));
        for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) {
          const arr = grid.get([c[0] + dx, c[1] + dy, c[2] + dz].join(','));
          if (!arr) continue;
          for (const o of arr) {
            const dd = Math.hypot(q[0] - o.q[0], q[1] - o.q[1], q[2] - o.q[2]);
            if (dd < s.r + o.s.r + N.Eng.MEP3D.clear - 1.5) { const k = s.id + '|' + o.s.id; if (!found.has(k)) found.set(k, { q, a: s.id, b: o.s.id }); }
          }
        }
      }));
      const pipeC = R.list.filter((c) => c.k === 'pipe');
      const missed = [...found.values()].filter((f) => !pipeC.some((c) => c.ids.includes(f.a) && c.ids.includes(f.b)));
      // kiekviena pranešta vamzdžio × ortakio kolizija – ar tikrai yra artimas taškas
      const sampled = (a, b) => { let m = Infinity; const A2 = pts(a), B2 = pts(b); A2.forEach((q) => B2.forEach((w) => { const dd = Math.hypot(q[0] - w[0], q[1] - w[1], q[2] - w[2]); if (dd < m) m = dd; })); return m; };
      const falsePos = pipeC.filter((c) => {
        const sa = geo.segs.filter((s) => PIPE.has(s.s) && c.ids.includes(s.id)), sb = geo.segs.filter((s) => DUCT.has(s.s) && c.ids.includes(s.id));
        return !sa.some((a) => sb.some((x) => sampled(a, x) < a.r + x.r + N.Eng.MEP3D.clear + 1.5));
      }).length;
      return { found: found.size, missed: missed.length, falsePos };
      };
      const I = indep(geo, R), IR = indep(geoRaw, RR);
      const bad = R.list.concat(RR.list).filter((c) => !c.at.every(Number.isFinite) || !p.levels.some((l) => l.idx === c.li) || !c.msg).length;
      return { base, mep, xray, buildMs, st, n: R.list.length, list: R.list.map((c) => c.kind + ': ' + c.msg), cnt: N.Eng.clashCount(R.list), geoMs: geo.ms, clashMs: R.ms, found: I.found, missed: I.missed, falsePos: I.falsePos,
        rawN: RR.list.length, rawCnt: N.Eng.clashCount(RR.list), rawFound: IR.found, rawMissed: IR.missed, rawFalsePos: IR.falsePos, bad, route: geo.route, pens: (geo.pens || []).length, first: RR.list[0] || null, segs: geo.segs.length };
    });
    // nuskristi į pirmą koliziją
    let fly = null;
    if (r.first) {
      // derintoje geometrijoje kolizijų nėra – skrydis tikrinamas su nederintos geometrijos kolizija
      await pg.evaluate(() => { const A = N.App, v = A.v3, p = A.p, d = N.Eng.view(p); v.mep.clashes = N.Eng.clashes(p, d, N.Eng.mep3d(p, d, { raw: true })).list; v._mepUI(); v._flyC = v.mep.clashes[0]; N.Eng.focusClash(A, v._flyC); });
      await pg.waitForTimeout(2200);
      fly = await pg.evaluate(() => { const v = N.App.v3, o = v.orbit.target, c = v._flyC; return { d: Math.hypot(o.x - c.at[0] / 100, o.y - c.at[2] / 100, o.z - c.at[1] / 100), hl: !!(v.mep.hl && v.mep.hl.children.length), pop: !!document.querySelector('.v3mep .v3mep-c.on') }; });
    }
    // medinės perdangos (PER-02) variantas: nuotekos po sijomis, stovai tarp sijų (arba anga su pakaitais) – taip pat 0 kolizijų
    const wood = await pg.evaluate((id) => {
      const p = N.normalize(N.TEMPLATES.find((t) => t.id === id).build()); p._rev = 1; p.exterior.slabType = 'PER-02'; p.eng = N.Eng.generate(p);
      const g = N.Eng.mep3d(p, p.eng), R = N.Eng.clashes(p, p.eng, g);
      // nepriklausomai: joks horizontalus Ø110 nuotekų vamzdis neina per sijų zoną
      let thru = 0;
      Object.values(g.LV).filter((L) => L.wood).forEach((L) => { const z0 = L.z0 - 4.2 - N.Eng.MEP3D.joist.h, z1 = L.z0 - 4.2; g.segs.filter((s) => s.s === 'sewer' && s.li === L.li && !s.vert && !s.conn && s.r * 2 > 5 && Math.max(s.a[2], s.b[2]) + s.r > z0 && Math.min(s.a[2], s.b[2]) - s.r < z1).forEach(() => thru++); });
      return { n: R.list.length, cnt: N.Eng.clashCount(R.list), list: R.list.slice(0, 3).map((c) => c.k + ' ' + c.msg), joists: g.boxes.filter((b) => b.s === 'joist').length, trims: (g.trims || []).length, thru };
    }, id);
    // pastogė: ortakiai virš horizontalių (sąvarų) lubų, ne pastogės sienelės aukštyje; difuzoriai – horizontaliose lubose
    const att = await pg.evaluate((id) => {
      const p = N.App.p, AI = N.Attic && N.Attic.info(p);
      if (!AI) return null;
      const d = N.Eng.view(p), g = N.Eng.mep3d(p, d), L = g.LV[AI.li];
      const ducts = g.segs.filter((s) => s.li === AI.li && ['sup', 'ext'].includes(s.s) && !s.vert && !s.conn);
      const low = ducts.filter((s) => Math.min(s.a[2], s.b[2]) - s.r < L.z0 + L.H - 0.5);
      const tg = (d.vent || []).filter((q) => q.level === AI.li && (q.t === 'sup' || q.t === 'ext') && q.k === 'pt');
      const slope = tg.filter((q) => N.Attic.ceilAt(p, q.x, q.y) < L.H - 0.5);
      return { n: ducts.length, low: low.length, lowEx: low.slice(0, 2).map((s) => s.s + ' z ' + Math.round(Math.min(s.a[2], s.b[2]) - L.z0) + ' @' + Math.round(s.a[0]) + ',' + Math.round(s.a[1])), tg: tg.length, slope: slope.length, above: d.sum && d.sum.vent && d.sum.vent.atticAbove === AI.li };
    }, id);
    // planas: ortakiai brėžiami su 3D apėjimais (PDF – routed: true)
    const plan = await pg.evaluate(() => {
      const p = N.App.p, d = N.Eng.view(p), g = N.Eng.mep3d(p, d), m = N.Eng.routedXY(p, d);
      let changed = 0, drawn = 0;
      (d.vent || []).filter((l) => l.k === 'ln').forEach((l) => {
        const rp = m && m.get(l.id);
        if (!rp) return;
        const extra = rp.flat().filter((q) => !l.pts.some((v) => Math.hypot(v[0] - q[0], v[1] - q[1]) < 1));
        if (!extra.length) return;
        changed++;
        const svg = N.Eng.drawSVG(p, l.level, { vent: true }, { scale: 1, data: d, routed: true });
        if (svg.includes(extra[0][0].toFixed(1) + ',' + extra[0][1].toFixed(1))) drawn++;
      });
      return { jogs: g.route.jogs, changed, drawn };
    });
    // vėdinimo normos (STR 2.09.02 11 priedas, B kategorija) ir 36.3.2 p.: paėmimas–išmetimas ≥ 1,5 m; inžinerijos klaidų 0
    const vn = await pg.evaluate(() => {
      const p = N.App.p, d = N.Eng.view(p), VN = N.Eng.VENT_NORM, B = d.sum && d.sum.vent && d.sum.vent.bal, bad = [];
      const ls = (x) => Math.round((x / 3.6) * 100) / 100;
      if (!/STR 2\.09\.02/.test(VN.src) || ls(VN.supM2) !== 0.28 || ls(VN.ext.kitchen) !== 10 || ls(VN.ext.bath) !== 8 || ls(VN.ext.wc) !== 8 || VN.airGap !== 150) bad.push('VENT_NORM ne pagal STR 2.09.02 11 priedą');
      (B ? B.rows : []).forEach((r) => {
        if (r.t === 'sup' && r.desS + 0.5 < VN.supM2 * r.A) bad.push(`${r.name}: tiekiama ${r.desS} < ${Math.round(VN.supM2 * r.A)} m³/h`);
        const k = r.type === 'kitchen' ? 'kitchen' : r.type === 'bath' ? 'bath' : r.type === 'wc' ? 'wc' : r.type === 'laundry' ? 'laundry' : null;
        if (r.t === 'ext' && k && r.desE + 0.5 < VN.ext[k]) bad.push(`${r.name}: šalinama ${r.desE} < ${VN.ext[k]} m³/h`);
      });
      const ain = (d.vent || []).filter((q) => q.t === 'airin'), aout = (d.vent || []).filter((q) => q.t === 'airout');
      const gap = ain.length && aout.length ? Math.min(...ain.map((a) => Math.min(...aout.map((b) => Math.hypot(a.x - b.x, a.y - b.y))))) : null;
      if (gap != null && gap < VN.airGap - 0.5) bad.push('paėmimas–išmetimas ' + Math.round(gap) + ' cm');
      const err = N.Eng.checks(p, d).filter((c) => c.lvl === 'err');
      err.forEach((c) => bad.push('klaida: ' + c.msg));
      return { bad, gap: gap != null ? Math.round(gap) : null };
    });
    const row = Object.assign({ id, fly, wood, att, plan, vn }, r);
    rows.push(row);
    const why = [];
    if (r.n) why.push(r.n + ' kolizijų: ' + r.list.slice(0, 3).join(' | '));
    if (r.found) why.push('derintoje geometrijoje vamzdis liečia ortakį ' + r.found);
    if (r.missed || r.rawMissed) why.push('nepranešti susikirtimai ' + (r.missed + r.rawMissed));
    if (r.falsePos || r.rawFalsePos) why.push('klaidingos kolizijos ' + (r.falsePos + r.rawFalsePos));
    if (r.bad) why.push('netinkami kolizijų duomenys ' + r.bad);
    if (r.first && !(fly && fly.d < 0.02 && fly.hl && fly.pop)) why.push('nuskridimas ' + JSON.stringify(fly));
    if (r.st && r.st.meshes > 40) why.push('per daug piešimo kvietimų ' + r.st.meshes);
    if (att && att.n && (!att.above || att.low || att.slope)) why.push(`pastogė: ${att.low} ortakio ruožų žemiau lubų (${att.lowEx.join(', ')}), ${att.slope} difuzorių po šlaitu${att.above ? '' : ', ortakiai ne virš lubų'}`);
    if (vn.bad.length) why.push('vėdinimas: ' + vn.bad.slice(0, 3).join(' | '));
    if (plan.jogs && (!plan.changed || plan.drawn < plan.changed)) why.push(`plane neparodyti apėjimai (${plan.jogs} apėjimų, pakeistų linijų ${plan.changed}, nubrėžta ${plan.drawn})`);
    if (wood.n) why.push('PER-02 variante ' + wood.n + ' kolizijų: ' + wood.list.join(' | '));
    if (wood.thru) why.push('PER-02: ' + wood.thru + ' nuotekų Ø110 ruožai sijų zonoje');
    if (why.length) fails.push(id + ': ' + why.join('; '));
    console.log(`${id}: ${r.n} kol. (be derinimo ${r.rawN}: ${Object.entries(r.rawCnt).filter(([, v]) => v).map(([k, v]) => k + ' ' + v).join(', ') || '–'}), apvadų ${r.route.dips}, apėjimų ${r.route.jogs}, angų ${r.pens}, segm. ${r.segs}, geometrija ${Math.round(r.geoMs)} ms, +${r.mep.calls - r.base.calls} kvietimų, kadras ${r.base.ms.toFixed(1)}→${r.mep.ms.toFixed(1)} ms, PER-02 ${wood.n} kol. (sijų ${wood.joists}, pakaitų ${wood.trims}), paėmimas–išmetimas ${vn.gap != null ? vn.gap + ' cm' : '–'}, plane su apėjimais ${plan.drawn} ${plan.drawn % 10 === 1 && plan.drawn % 100 !== 11 ? 'linija' : plan.drawn % 10 >= 2 && (plan.drawn % 100 < 10 || plan.drawn % 100 >= 20) ? 'linijos' : 'linijų'}${att ? `, pastogė: ${att.n} ortakio ruožų virš sąvarų lubų, žemiau – ${att.low}, difuzorių po šlaitu ${att.slope}` : ''}`);
    if (SHOTS[id]) {
      const kind = SHOTS[id];
      await pg.evaluate((kind) => {
        const A = N.App, v = A.v3;
        if (!A.big && A.toggleBig) A.toggleBig();
        if (kind === 'overview') { A.cutaway = false; v.setCutaway(false); v.mepSet({ on: true }); v._mepHL(null); v.mep.min = true; v._mepUI(); v.fitView(); }
        if (kind === 'fly') { const c = v.mep.clashes.find((x) => x.k === 'pipe') || v.mep.clashes[0]; if (c) N.Eng.focusClash(A, c); }
      }, kind);
      await pg.waitForTimeout(1500);
      await pg.screenshot({ path: path.join(OUT, `mep-${id}-${kind}.png`) });
      await pg.evaluate(() => { const A = N.App; if (A.big && A.toggleBig) A.toggleBig(); });
    }
  }
  // generatoriaus variantai (tos pačios programos kaip tests/generatorius.js)
  const gen = await pg.evaluate(({ PROGS, GBASE }) => {
    const PR = new Function(PROGS + '; return PROGS;')(), out = [];
    PR.forEach((pr) => N.Gen.variants(pr, eval(GBASE)).forEach((v) => { const p = v.p; p._rev = 1; p.eng = N.Eng.generate(p); const R = N.Eng.clashes(p, p.eng), E = N.Eng.checks(p, p.eng).filter((c) => c.lvl === 'err'); out.push({ name: v.name, n: R.list.length + E.length, first: R.list[0] ? R.list[0].kind + ': ' + R.list[0].msg : E[0] ? 'klaida: ' + E[0].msg : '' }); }));
    return out;
  }, { PROGS, GBASE });
  const genBad = gen.filter((g) => g.n);
  console.log(`generatoriaus variantai: ${gen.length - genBad.length}/${gen.length} be kolizijų ir inžinerijos klaidų`);
  if (genBad.length) fails.push('generatoriaus variantai su kolizijomis: ' + genBad.slice(0, 3).map((g) => g.name + ' (' + g.n + ': ' + g.first + ')').join(' | '));
  // PDF puslapis
  const pdf = await pg.evaluate(async () => {
    if (!window.jspdf) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/jspdf.umd.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
    const titles = [];
    const doc = new jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const orig = doc.text.bind(doc);
    doc.text = (t, ...a) => { if (typeof t === 'string') titles.push(t); return orig(t, ...a); };
    await N.Eng.pdfPages(doc, N.App.p, (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, ''));
    return titles.some((t) => /Inzineriniu sistemu kolizijos/.test(t));
  });
  if (!pdf) fails.push('PDF: nėra puslapio „Inžinerinių sistemų kolizijos“');
  if (errs.length) fails.push('konsolės klaidos: ' + errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'mep-3d.json'), JSON.stringify(rows, null, 1));
  const tot = rows.reduce((s, r) => s + r.n, 0), rawTot = rows.reduce((s, r) => s + r.rawN, 0), maxCalls = Math.max(...rows.map((r) => r.mep.calls - r.base.calls));
  const maxBuild = Math.max(...rows.map((r) => r.buildMs));
  if (!rawTot) fails.push('nederintoje geometrijoje nerasta nė vienos kolizijos – paieška neveikia?');
  console.log(fails.length ? 'MEP 3D KLAIDA: ' + fails.join(' / ') : `MEP 3D OK (${rows.length}/${rows.length}) · ${tot} kolizijų po trasų derinimo (be derinimo – ${rawTot}, visos rastos), generatoriaus variantai ${gen.length}/${gen.length} be kolizijų, medinės perdangos (PER-02) variantas ${rows.filter((r) => r.wood.joists).length} daugiaaukščių šablonų – 0 kolizijų (pakaitų ${rows.reduce((s2, r) => s2 + r.wood.trims, 0)}), pastogėse (${rows.filter((r) => r.att).length}) ortakiai virš sąvarų lubų, vėdinimas pagal STR 2.09.02 11 priedą (B), paėmimas–išmetimas ≥ 1,5 m, 0 inžinerijos klaidų, plane su 3D apėjimais, iki +${maxCalls} piešimo kvietimų, sluoksnis iki ${Math.round(maxBuild)} ms, PDF puslapis yra`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
