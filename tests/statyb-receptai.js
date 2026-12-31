/* STATYB e1230: sluoksniai modelyje (N.Statyb) = sluoksniai recepte (N.BOM_REC) = kiekis medžiagų sąraše (N.BOM).
   1) kiekvienas konstrukcijos tipas: sluoksnio storis × (1 − karkaso dalis) prieš receptą – leidžiama atsarga −2…+20 % (atraižos, tankinimas);
   2) visi sąmatos įkainiai su receptu: vienetas ir normos teigiamos, kodai turi kainą, mazgo (N.Layers) grindų storiai = sluoksnių storiai;
   3) 29 šablonai: grindų ant grunto EPS, betonas, smėlis = plotas × sluoksnis; medžiagų sąrašas = Σ eilučių × norma; etapų verčių suma = sąmata ±0,5 €.
   PILNAI=1 – visi 323 šablonai. listen(0). APP_ROOT – kita programos kopija (įrodymui „prieš“). */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, x) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(x); }); });
let ok = 0, bad = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('  ✗ ' + m); } };
srv.listen(0, async () => {
  const b = await chromium.launch(), errs = [];
  const open = async () => { const pg = await b.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.TplPlus && N.Statyb && N.BOM_REC && N.Layers, null, { timeout: 60000 }); return pg; };
  const pg = await open();
  const A = await pg.evaluate(() => {
    const out = [], S = N.Statyb, mk = (id, ex) => { N.App.newFromTemplate(id); const p = JSON.parse(JSON.stringify(N.App.p)); p.exterior = Object.assign({}, p.exterior, ex); return N.normalize(p); };
    const t = (p, k, m) => S.get(p, k).layers.filter((l) => l.m === m).reduce((s, l) => s + (l.t / 1000) * (1 - (l.frac || 0)), 0);
    const per = (l, re) => { const r = N.BOM_REC(l); return (r.rec || []).filter((x) => re.test(x[0])).reduce((s, x) => s + x[2] * r.scale, 0); };
    const cm = (l, re) => { const x = (N.BOM_REC(l).rec || []).find((y) => re.test(y[0])), q = x && /([\d,]+) ?cm|×(\d+)×/.exec(x[0]); return q ? parseFloat((q[1] || '0').replace(',', '.')) / 100 : 0; };
    const put = (name, layer, rec) => out.push({ name, layer: +layer.toFixed(4), rec: +rec.toFixed(4) });
    const ln = (p, code, f) => N.estimate(p, { extras: false }).lines.filter((l) => l.id === code && (!f || f(l)));
    let p = mk('seimos-100', {}); const g = ln(p, 'GRI-01')[0], sil = ln(p, 'SIL-05')[0];
    put('GRI-01 EPS ant grunto (su SIL-05)', t(p, 'floor', 'eps100'), per(g, /^EPS 100/) + (sil ? per(sil, /^EPS 100/) : 0));
    put('GRI-01 išlyginamasis', t(p, 'floor', 'islyg'), per(g, /^Išlyg/));
    put('PAM-12 betono pagrindas', t(p, 'floor', 'betonas'), ln(p, 'PAM-12').reduce((s, l) => s + per(l, /^Betonas/), 0));
    put('PAM-11 smėlis', t(p, 'floor', 'smelis'), ln(p, 'PAM-11').reduce((s, l) => s + per(l, /^Smėlis/), 0));
    const FL = N.Layers.floor(p), lt = (re) => FL.filter((x) => re.test(x.name || x.n || x.mat || JSON.stringify(x))).reduce((s, x) => s + x.t, 0) / 100;
    put('mazgas: betono pagrindas', t(p, 'floor', 'betonas'), lt(/Betono pagrindas/)); put('mazgas: smėlis', t(p, 'floor', 'smelis'), lt(/Sutankint/)); put('mazgas: išlyginamasis', t(p, 'floor', 'islyg'), lt(/lyginamasis/));
    put('SIE-01 keraminiai blokeliai', t(p, 'wall', 'keram-blok'), cm(ln(p, 'SIE-01')[0], /blokeliai/));
    const bw = ln(p, 'SIE-06')[0], w = N.levelGeom(p, 0).walls.find((x) => !x.ext && N.isBearingWall(x)); put('SIE-06 laikanti siena (plano storis − 2 × 15 mm tinko)', (w.t - 3) / 100, cm(bw, /blokeliai/));
    put('PAM-01 XPS', t(p, 'found', 'xps'), cm(ln(p, 'PAM-01')[0], /XPS/)); put('PAM-01 g/b siena = išorinės sienos storis', t(p, 'found', 'gb'), p.settings.extWall / 100);
    const sv = ln(p, 'STO-01')[0], s4 = ln(p, 'SIL-04')[0]; put('STO-01 stogo vata (su SIL-04)', t(p, 'roof', 'vata-stog'), per(sv, /vata/) + (s4 ? per(s4, /vata/) : 0));
    p = mk('seimos-100', { structure: 'SIE-02' }); put('SIE-02 akytasis betonas', t(p, 'wall', 'akyt-bet'), 0.3 * (/30×20×60/.test(N.BOM_REC(ln(p, 'SIE-02')[0]).rec[0][0]) ? 1 : 0));
    p = mk('seimos-100', { structure: 'SIE-03' }); put('SIE-03 silikatas', t(p, 'wall', 'silikat'), cm(ln(p, 'SIE-03')[0], /blokeliai/));
    p = mk('seimos-100', { structure: 'SIE-04' }); put('SIE-04 vata karkase', t(p, 'wall', 'vata-kark'), per(ln(p, 'SIE-04')[0], /vata/)); 
    p = mk('seimos-100', { foundation: 'PAM-02' }); const q = ln(p, 'PAM-02')[0], s6 = ln(p, 'SIL-06')[0], pr = N.levelGeom(p, 0).walls.filter((x) => x.ext).reduce((s, x) => s + N.G.dist(x.a, x.b), 0) / 100;
    put('PAM-02 betonas = plokštė + sustorintas kraštas 0,20 × 0,40 m', t(p, 'floor', 'gb-plokste') + (pr * 0.2 * 0.4) / q.qty, per(q, /^Betonas/));
    put('PAM-02 EPS (su SIL-06)', t(p, 'floor', 'eps100'), per(q, /^EPS 150/) + (s6 ? per(s6, /^EPS 150/) : 0)); put('PAM-02 pagrindas', t(p, 'floor', 'smelis'), per(q, /Skalda/));
    put('PAM-02: GRI-01 be antro EPS', 0, per(ln(p, 'GRI-01')[0], /EPS/)); put('PAM-02: GRI-01 išlyginamasis', t(p, 'floor', 'islyg'), per(ln(p, 'GRI-01')[0], /^Išlyg/));
    const F2 = N.Layers.floor(p); put('mazgas: šiltinta plokštė', t(p, 'floor', 'gb-plokste'), F2.filter((x) => /plokštė/.test(JSON.stringify(x))).reduce((s, x) => s + x.t, 0) / 100);
    p = mk('atriumas-170', {}); { const a = ln(p, 'STO-04')[0], z = ln(p, 'SIL-05', (l) => l.stage === 'roof')[0]; put('STO-04 plokščio stogo EPS (su SIL-05)', t(p, 'roof', 'eps-stog'), per(a, /^EPS 100/) + (z ? per(z, /^EPS 100/) : 0)); }
    p = mk('su-rusiu', {}); put('PAM-05 rūsio siena', t(p, 'base', 'gb'), per(ln(p, 'PAM-05')[0], /^Betonas/)); put('PAM-06 XPS', t(p, 'base', 'xps'), cm(ln(p, 'PAM-06')[0], /XPS/));
    put('PAM-07 rūsio plokštė', t(p, 'floor', 'gb-plokste'), per(ln(p, 'PAM-07')[0], /^Betonas/)); put('PAM-10 rūsio sienų padas yra', 1, ln(p, 'PAM-10').length);
    for (const [st, id] of [['PER-01', 'kompaktiskas-110'], ['PER-02', 'kompaktiskas-110']]) { p = mk(id, { slabType: st }); const u = ln(p, 'GRI-01', (l) => l.level === 1)[0]; put(st + ' + GRI-01: garso izoliacija', t(p, 'slab', 'garso-izol'), per(u, /Garso/)); put(st + ' + GRI-01: išlyginamasis', t(p, 'slab', 'islyg'), per(u, /^Išlyg/)); put(st + ' + GRI-01: be EPS 100', 0, per(u, /^EPS 100/)); }
    p = mk('kompaktiskas-110', { slabType: 'PER-02' }); put('PER-02 vata', t(p, 'slab', 'vata-kark'), per(ln(p, 'PER-02')[0], /vata/));
    const R = N.RECIPES || {}, codes = Object.keys(R).filter((c) => !/-MONO$/.test(c));
    return { out, codes: codes.length, noPrice: codes.filter((c) => !N.Core.PriceBook.get(c)), badRec: codes.filter((c) => !R[c].every((x) => x[0] && x[1] && x[2] > 0)) };
  });
  A.out.forEach((x) => chk(x.layer === 0 ? x.rec === 0 : x.rec >= x.layer * 0.98 && x.rec <= x.layer * 1.2, `${x.name}: sluoksnis ${x.layer}, receptas ${x.rec}`));
  chk(A.codes > 60 && !A.noPrice.length && !A.badRec.length, `visi ${A.codes} receptai: kaina ir teigiamos normos; be kainos – ${A.noPrice}; blogi – ${A.badRec}`);
  const all = await pg.evaluate(() => ({ b: N.TEMPLATES.map((t) => t.id), p: N.TplPlus.all().map((x) => x.id) })), base = new Set(all.b), queue = process.env.PILNAI ? all.b.concat(all.p.filter((x) => !base.has(x))) : all.b.slice(), homes = queue.length; let mx = 0;
  const pages = [pg, await open(), await open()];
  await Promise.all(pages.map(async (pg) => { while (queue.length) { const id = queue.shift();
    const r = await pg.evaluate((id) => {
      N.App.newFromTemplate(id); const p = N.App.p, S = N.Statyb, est = N.estimate(p), g0 = N.groundLevels(p)[0], X = N.Core.takeoff.ctx(p), I = N.insulOf(p);
      const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3), sh = X.groundShare || ((r) => (r.level === Math.min(...p.levels.map((l) => l.idx)) ? 1 : 0)), a = (f) => rooms.filter(f).reduce((s, r) => s + N.Core.areas.roomNetArea(p, r) * sh(r), 0);
      const A0 = a((r) => r.level === g0), Ag = a(() => true), B = N.BOM(p, est), Q = (re) => B.filter((x) => re.test(x.name)).reduce((s, x) => s + x.raw, 0);
      const lines = {}; N.BOM_LINES(p, est).forEach((l) => N.BOM_LINE_MATS(p, l).forEach((m) => { lines[m.name] = (lines[m.name] || 0) + m.qty; }));
      const sim = N.Schedule.simulate(p, est, N.Core.Price.startOf(p), Object.assign({ events: false }, N.Core.Price.argsOf ? N.Core.Price.argsOf(p) : {})), exact = ((sim.detail || {}).stages || []).reduce((s, x) => s + x.cost, 0), stg = N.Schedule.plan ? N.Schedule.plan(est.stages, new Date(2027, 3, 1)).stages : [];
      const spp = (p.exterior || {}).foundation === 'PAM-02'; // šiltinta plokštė: EPS, betonas ir pagrindas – jos recepte (tikrinta aukščiau)
      return { A0: spp ? 0 : A0, Ag: spp ? Ag - A0 : Ag, eps: Q(/^EPS 100 šiltinimas$/) - est.lines.filter((l) => l.id === 'SIL-05' && l.stage === 'roof').reduce((s, l) => s + l.qty * l.mult * 0.05, 0), conc: Q(/^Betonas C20\/25 \(pagrindas\)$/), sand: Q(/^Smėlis pagrindui/), fl: I.floor / 100, dif: B.filter((x) => lines[x.name] != null && Math.abs(lines[x.name] - x.raw) > 1e-6).map((x) => x.name), stage: sim.stages.reduce((s, x) => s + x.cost, 0) - exact, est: exact - est.total, plan: stg.length ? stg.reduce((s, x) => s + x.cost - (x.extra || 0), 0) - est.stages.reduce((s, x) => s + x.cost, 0) : 0, flat: est.lines.some((l) => l.id === 'STO-04') };
    }, id);
    const eq = (q, w, nm) => chk(Math.abs(q - w) <= Math.max(0.15, w * 0.01), `${id} ${nm}: sąraše ${q.toFixed(2)}, plotas × sluoksnis ${w.toFixed(2)} m³`);
    eq(r.eps, r.Ag * r.fl, 'EPS 100'); eq(r.conc, r.A0 * 0.103, 'betono pagrindas'); eq(r.sand, r.Ag * 0.23, 'smėlis');
    chk(!r.dif.length, `${id} medžiagų sąrašas ≠ eilutės: ${r.dif}`); mx = Math.max(mx, Math.abs(r.stage), Math.abs(r.plan)); chk(Math.abs(r.stage) <= 0.5 && Math.abs(r.plan) <= 0.5, `${id} etapų suma − sąmata: ${r.stage.toFixed(2)} / ${r.plan.toFixed(2)} €`);
  } }));
  chk(!errs.length, 'naršyklės klaidos: ' + errs.slice(0, 2));
  console.log(`${bad ? 'KLAIDA' : 'OK'}: statyb-receptai ${ok}/${ok + bad} (${homes} šablonai; didžiausias etapų sumos skirtumas ${mx.toFixed(2)} €)`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
});
