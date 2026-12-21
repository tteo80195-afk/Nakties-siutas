// X / Išorė: P etaloninių namų stogų atvejai (docs/komanda/isore.md) – kiekvienas atvejis: forma pritaikoma, stogas be skylių, sąmata skaičiuojama.
//  keli keturšlaičiai (Igor Polo), mansarda 40° (Trypolis), 30° dvišlaitis (KOGE II), plokščias eksploatuojamas (370005SEN),
//  žalia stogo terasa (Izolda), šlaito namas (44150TD – vienšlaitis + žemesnis priestato stogas), siauras 3 lygių namas (42477DB).
// Naudojimas: node tests/isore-etalonai.js   (serveris listen(0))
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1100, height: 760 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.RoofGeo && N.Isore && N.Isore.roofs, null, { timeout: 90000 });
  await pg.evaluate(() => N.Isore.load());
  const R = await pg.evaluate(() => {
    const pip = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const holes = (p) => {
      let h = 0, n = 0;
      for (const R of N.RoofGeo.model(p).roofs) {
        if (!R.faces || !R.faces.length) continue;
        const wrs = [...new Set(R.faces.map((f) => f.wr && f.wr.join(',')))].filter(Boolean).map((s) => s.split(',').map(Number));
        for (const w of wrs) for (let x = w[0] + 5.37; x < w[2]; x += 10) for (let y = w[1] + 5.91; y < w[3]; y += 10) { n++; if (!R.faces.some((f) => f.P2 && pip(x, y, f.P2))) h++; }
      }
      return { h, n };
    };
    const lines = (p) => { const e = N.estimate(p); return { total: e.total, items: (e.lines || e.items || []) }; };
    const run = (tpl, form, mut) => {
      N.App.newFromTemplate(tpl);
      const p = N.App.p, r = form ? N.Isore.roofs.applyForm(p, form) : { ok: true };
      if (mut) mut(p);
      p._rev = (p._rev || 0) + 1;
      const e = N.estimate(p), m = N.RoofGeo.model(p), hl = holes(p);
      const names = JSON.stringify(e).includes('"STD-08"') ? 1 : 0;
      return { tpl, form, ok: r.ok, why: r.why || '', total: e.total, holes: hl.h, n: hl.n, types: m.roofs.map((q) => q.type + (q.pitched ? '/' + Math.round(q.basePitch) : '')), pitch: (p.roof || {}).pitch, deck: m.roofs.map((q) => q.deck ? { area: q.deck.area, rail: q.deck.railLen } : null).filter(Boolean), dormers: (p.roof.windows || []).filter((w) => /dormer/.test(w.preset || '')).length, deckLine: names };
    };
    const out = {};
    // keli keturšlaičiai: pagrindinis + atskiras keturšlaitis garažui
    out.hips = run('su-garazu-120', 'ISO-STOGAS-KETURSLAITIS', (p) => { p.roofs = (p.roofs || []).map((q) => Object.assign(q, { type: 'hip', pitch: 25, overhang: 40 })); });
    out.hipsBase = run('su-garazu-120', 'ISO-STOGAS-KETURSLAITIS');
    // mansarda 40°: dvišlaitis su kukulėmis; senasis laužtinis su parametru 40
    out.mans40 = run('klasika-mansarda', 'ISO-STOGAS-DVISLAITIS-KUKULES', (p) => { p.roof.pitch = 40; });
    out.mansLegacy = run('mansarda-130', null, (p) => { p.roof.type = 'mansard'; p.roof.pitch = 40; });
    // 30° dvišlaitis
    out.gable30 = run('seimos-100', 'ISO-STOGAS-DVISLAITIS', (p) => { p.roof.pitch = 30; });
    // plokščias eksploatuojamas
    out.flatTerrace = run('kubas-160', 'ISO-STOGAS-PLOKSCIAS-EKSPLOATUOJAMAS');
    // žalia terasa
    out.greenDeck = run('zalias-130', 'ISO-STOGAS-ZALIAS-TERASA');
    out.green = run('zalias-130', 'ISO-STOGAS-ZALIAS');
    // šlaito namas: vienšlaitis + žemesnis atskiras stogas
    out.slope = run('su-garazu-120', 'ISO-STOGAS-VIENSLAITIS');
    // siauras 3 lygių
    out.narrowGable = run('miesto-3', 'ISO-STOGAS-DVISLAITIS');
    out.narrowShed = run('miesto-3', 'ISO-STOGAS-VIENSLAITIS');
    out.narrowFlat = run('miesto-3', 'ISO-STOGAS-PLOKSCIAS-EKSPLOATUOJAMAS');
    // stogas virš viso kontūro: apatinio aukšto priestatas (viršutinis aukštas mažesnis)
    out.lowShed = run('dviaukstis-180', 'ISO-STOGAS-DVISLAITIS', (p) => { N.Isore.roofs.coverLower(p, 'shed'); });
    out.lowHip = run('vila-220', null, (p) => { N.Isore.roofs.coverLower(p, 'hip'); });
    N.App.newFromTemplate('dviaukstis-180'); const lw = N.App.p; const lg = N.Isore.roofs.lowerGroups(lw).length; N.Isore.roofs.coverLower(lw, 'gable');
    out.lowApi = { before: lg, after: N.Isore.roofs.lowerGroups(lw).length, parts: (lw.roofs || []).length, removed: N.Isore.roofs.removeLower(lw), left: (lw.roofs || []).length };
    // keli vienšlaičiai skirtingomis kryptimis
    out.sheds = run('su-kabinetu-garazu', null, (p) => { N.Isore.roofs.splitSheds(p); });
    N.App.newFromTemplate('dviaukstis-180'); const sp = N.App.p; const sr = N.Isore.roofs.splitSheds(sp);
    const dirs = (sp.roofs || []).filter((q) => q.shedAuto).map((q) => q.dir), faces = N.RoofGeo.model(sp).roofs.filter((q) => q.id.startsWith('rf-shed')).map((q) => (q.faces || []).length);
    out.shedApi = { ok: sr.ok, n: sr.n, dirs, faces, removed: N.Isore.roofs.removeSheds(sp), left: (sp.roofs || []).length };
    // balkonas 1 aukšte virš šlaito
    N.App.newFromTemplate('seimos-100'); const bp = N.App.p;
    const b0 = N.Core.facade.attach.add(bp, { kind: 'balcony', level: 0, side: 'S' });          // lygioje vietoje – atmetama
    const b1 = N.Core.facade.attach.add(bp, { kind: 'balcony', level: 0, side: 'S', raised: true }); // aiškiai prašoma – leidžiama
    const bl = N.Core.facade.attach.lines(bp).filter((q) => /šlaito/.test(q.name || ''));
    N.App.newFromTemplate('seimos-100'); const sl = N.App.p; sl.site = sl.site || {}; sl.site.points = [{ x: -2000, y: -2000, z: -45 }, { x: 4000, y: -2000, z: -45 }, { x: -2000, y: 4000, z: -1245 }]; sl._rev++;
    const bs = N.Core.facade.attach.add(sl, { kind: 'balcony', level: 0, side: 'S' });   // šlaite – leidžiama be raised
    out.balcSlope = { ok: bs.ok, raised: !!(bs.attach && bs.attach.raised) };
    out.balc = { r0: b0.ok, why0: b0.why || '', r1: b1.ok, raised: !!(b1.attach && b1.attach.raised), post: bl.length, est: N.estimate(bp).total };
    // aikštelės API: pridėti / pakeisti / pašalinti
    N.App.newFromTemplate('zalias-130'); const q = N.App.p;
    const d0 = N.Isore.roofs.defaultDeck(q, 'main', { share: 0.3, corner: 'nv' }); N.Isore.roofs.setDeck(q, d0, 'main');
    const a1 = N.RoofGeo.model(q).roofs[0].deck && N.RoofGeo.model(q).roofs[0].deck.area;
    N.Isore.roofs.setDeck(q, { x: d0.x, y: d0.y, w: d0.w / 2, h: d0.h }, 'main');
    const a2 = N.RoofGeo.model(q).roofs[0].deck && N.RoofGeo.model(q).roofs[0].deck.area;
    N.Isore.roofs.setDeck(q, null, 'main');
    out.api = { a1, a2, gone: !N.RoofGeo.model(q).roofs[0].deck, clone: !!N.clone };
    return out;
  });
  const API = R.api, LOW = R.lowApi, SH = R.shedApi, BAL = R.balc, BS = R.balcSlope; delete R.balc; delete R.balcSlope; delete R.api; delete R.lowApi; delete R.shedApi;
  const all = Object.entries(R);
  for (const [k, v] of all) chk(v.ok && v.holes === 0 && v.total > 0, `${k}: ${v.tpl} ${v.form || '(šablono stogas)'} – stogai ${v.types.join(' + ')}, skylių ${v.holes}/${v.n}, sąmata ${Math.round(v.total)} €${v.ok ? '' : ' – ' + v.why}`);
  chk(R.hips.types.filter((t) => t.startsWith('hip')).length === 2, 'keli keturšlaičiai: pagrindinis ir garažo stogai abu keturšlaičiai');
  chk(R.mans40.pitch === 40 && R.mans40.dormers >= 1, `mansarda 40°: nuolydis ${R.mans40.pitch}°, kukulių ${R.mans40.dormers}`);
  chk(R.gable30.pitch === 30, 'dvišlaitis 30°');
  chk(R.greenDeck.deck.length === 1 && R.greenDeck.deck[0].area > 20 && R.greenDeck.deckLine === 1, `žalia terasa: aikštelė ${R.greenDeck.deck[0] && R.greenDeck.deck[0].area.toFixed(1)} m², sąmatoje yra terasos danga`);
  chk(R.greenDeck.total > R.green.total, `žalias stogas su terasa brangesnis nei be (${Math.round(R.green.total)} → ${Math.round(R.greenDeck.total)} €)`);
  chk(R.flatTerrace.types.some((t) => t.startsWith('terrace') || t.startsWith('flat')), 'eksploatuojamas plokščias stogas');
  chk(API.a1 > 10 && API.a2 > 0 && API.a2 < API.a1 * 0.6 && API.gone, `aikštelės API: ${API.a1 && API.a1.toFixed(1)} → ${API.a2 && API.a2.toFixed(1)} m² → pašalinta`);
  chk(LOW.before === 1 && LOW.after === 0 && LOW.parts === 1 && LOW.removed === 1 && LOW.left === 0, `stogas virš viso kontūro: ${LOW.before} grupė → ${LOW.after}, pridėta ir pašalinta`);
  chk(R.lowShed.types.some((t) => t.startsWith('shed')) && R.lowHip.types.filter((t) => t.startsWith('hip')).length >= 1, 'apatinio aukšto priestatas: vienšlaitis / keturšlaitis');
  chk(SH.ok && SH.n >= 2 && new Set(SH.dirs).size >= 2 && SH.faces.every((f) => f >= 1) && SH.removed === SH.n && SH.left === 0, `keli vienšlaičiai: ${SH.n} juostos, kryptys ${SH.dirs.join('/')}, šlaitų ${SH.faces.join('/')}`);
  chk(!BAL.r0 && BAL.r1 && BAL.raised && BAL.post === 1 && BAL.est > 0, `balkonas 1 aukšte: lygioje vietoje atmestas (${BAL.why0.slice(0, 40)}…), raised – leidžiamas, stulpų eilutė sąmatoje`);
  chk(BS.ok && BS.raised, 'balkonas 1 aukšte šlaitiniame sklype leidžiamas be papildomo prašymo');
  chk(errs.length === 0, 'puslapio klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(bad ? `\nISORE-ETALONAI: ${bad} KLAIDŲ (${ok} ✓)` : `\nISORE-ETALONAI: OK (${ok} ✓)`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
