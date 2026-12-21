// Kritikas K1, K2, P2, P3, P5 (P): sienos už sklypo ribos – jokiu būdu; atstumai iki kiekvienos sklypo ribos atskirai; tikros dydžio ribos;
// atmesto / apkirpto dydžio priežastis prie paties lauko. Tikrinama (šablonas „barn-15“, 1 aukšto „Holas“):
//  K1 laukas: „Plotis, m“ = 45 → plotis apkerpamas ties sklypo riba, prie lauko „…toliau – sklypo riba“, kambarys sklype, kaina nešoka;
//  K1 tempimas pele (siena per plan2d): siena sustoja ties riba, plane užrašas „Toliau – sklypo riba“, po paleidimo – sklype;
//  K1 pridėjimas (N.App.addRoom) už sklypo – kambarys perkeliamas į sklypą (plotas nepakinta); visi šablonai – sklype;
//  K2: išstūmus tik rytinį šoną – neigiamas tik rytinis atstumas (kiti trys – kaip buvo);
//  P2: „Plotis, m“ = 60 dideliame sklype – riba pagal 150 m² / kraštinių santykį, tekstas sako tikrą ribą; roomSizeErr – „150 m²“;
//  P3: po apkirpimo „Ilgis, m“ = 20 – paaiškinimas prie lauko matomas ir po 8 s, uždaromas ✕;
//  P5: tipas „hall“ rodomas kaip „Prieškambaris / holas“; 0 klaidų konsolėje.
// Paleidimas: node tests/p-ribos.js   (paskutinė eilutė „RIBOS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const wait = (ms) => pg.waitForTimeout(ms);
  const open = () => pg.evaluate(() => {
    N.App.newFromTemplate('barn-15'); N.App.showStart(false); N.App.setLevel(0);
    const h = N.App.p.rooms.find((x) => x.level === 0 && /Holas/.test(x.name || ''));
    N.App.select({ kind: 'room', id: h.id });
    return h.id;
  });
  const setF = (q, v) => pg.evaluate(([q, v]) => { const el = document.querySelector(q); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [q, v]);
  const st = (id) => pg.evaluate((id) => {
    const r = N.App.p.rooms.find((x) => x.id === id), bb = N.G.bbox(r.pts), n = document.querySelector('.fnote');
    return { w: bb.w, h: bb.h, x1: bb.x1, site: N.Apsaugos.check(N.App.p).filter((i) => i.code === 'site').length, note: n ? n.textContent : '', noteBy: !!(n && n.closest('div') && n.closest('div').querySelector('#f-rw')), rw: (document.querySelector('#f-rw') || {}).value, sx1: N.G.bbox(N.Apsaugos.sitePoly(N.App.p)).x1 };
  }, id);

  // K1 laukas
  let id = await open(); await wait(300);
  const c0 = await pg.evaluate(() => N.Core.derive(N.App.p).price.total || N.Core.derive(N.App.p).cost.total || 0);
  await setF('#f-rw', '45'); await wait(200);
  let s = await st(id);
  const c1 = await pg.evaluate(() => N.Core.derive(N.App.p).price.total || N.Core.derive(N.App.p).cost.total || 0);
  chk(s.w < 4500 && s.w > 850 && !s.site && s.x1 <= s.sx1 + 5, 'K1 laukas: 45 m plotis apkirptas ties sklypo riba, kambarys sklype', JSON.stringify(s));
  chk(/toliau – sklypo riba/.test(s.note) && s.note.includes(s.rw) && s.noteBy, 'K1 laukas: prie lauko – „Plotis apribotas iki … m: toliau – sklypo riba“', JSON.stringify(s));
  chk(c0 > 0 && c1 < c0 * 1.25, 'K1 laukas: kaina nešoka kaip anksčiau (+45 %)', c0 + ' → ' + c1);
  // P3: kitas laukas – priežastis prie lauko ir po 8 s
  await setF('#f-rh', '20'); await wait(200);
  s = await st(id);
  chk(s.h < 2000 && /Ilgis apribotas iki/.test(s.note), 'P3: „Ilgis, m“ = 20 – paaiškinimas prie lauko (ne grįžimas be žodžio)', JSON.stringify(s));
  await wait(8000);
  s = await st(id);
  chk(/Ilgis apribotas iki/.test(s.note), 'P3: paaiškinimas matomas ir po 8 s (ne dingstantis pranešimas)', s.note);
  await pg.click('.fnote [data-act="fnote-x"]'); await wait(150);
  chk(!(await st(id)).note, 'P3: paaiškinimas uždaromas ✕');

  // K1 tempimas pele
  id = await open(); await wait(500);
  const g = await pg.evaluate((id) => {
    const P = N.App.plan, h = N.App.p.rooms.find((x) => x.id === id), bb = N.G.bbox(h.pts), r = P.svg.getBoundingClientRect(), sb = N.G.bbox(N.Apsaugos.sitePoly(N.App.p));
    const sc = (w) => [w[0] * P.view.s + P.view.x + r.left, w[1] * P.view.s + P.view.y + r.top];
    return { a: sc([bb.x1, bb.y0 + bb.h / 2]), b: sc([sb.x1 + 2000, bb.y0 + bb.h / 2]) };
  }, id);
  await pg.mouse.move(g.a[0], g.a[1]); await pg.mouse.down(); await pg.mouse.up(); await wait(120); await pg.mouse.down(); // antras paspaudimas – judinimo režimas
  for (let i = 1; i <= 10; i++) { await pg.mouse.move(g.a[0] + ((g.b[0] - g.a[0]) * i) / 10, g.a[1]); await wait(30); }
  const mid = await pg.evaluate(() => ({ type: N.App.plan.drag && N.App.plan.drag.type, lbl: (document.querySelector('.sitestop') || {}).textContent || '' }));
  await pg.mouse.up(); await wait(250);
  s = await st(id);
  chk(mid.type === 'movewall' && /Toliau – sklypo riba/.test(mid.lbl), 'K1 tempimas: plane – „Toliau – sklypo riba“', JSON.stringify(mid));
  chk(!s.site && s.w > 850 && s.x1 <= s.sx1 + 5 && s.x1 >= s.sx1 - 60, 'K1 tempimas: siena sustojo ties riba, niekas neišlindo', JSON.stringify(s));

  // K1 pridėjimas, įklijavimas, šablonai
  const add = await pg.evaluate(() => {
    const sb = N.G.bbox(N.Apsaugos.sitePoly(N.App.p));
    N.App.roomType = 'storage'; N.App.addRoom(N.G.rectPts(sb.x1 - 200, sb.y0 + 300, 600, 400)); N.App.roomType = 'auto';
    const r = N.App.p.rooms[N.App.p.rooms.length - 1];
    return { a: N.G.absArea(r.pts) / 1e4, inS: N.Apsaugos.inSite(N.App.p, r.pts), toast: document.querySelector('#toast').textContent };
  });
  chk(add.inS && Math.abs(add.a - 24) < 0.5 && /sklyp/.test(add.toast), 'K1 pridėjimas: kambarys už ribos perkeltas į sklypą (plotas nepakito), pranešimas', JSON.stringify(add));
  const tpl = await pg.evaluate(() => { const bad = []; N.TEMPLATES.forEach((t) => { N.App.newFromTemplate(t.id); if (N.Apsaugos.check(N.App.p).some((i) => i.code === 'site')) bad.push(t.id); }); return bad; });
  chk(!tpl.length, 'K1 šablonai: nė vienas neišeina už sklypo', tpl.join(','));

  // K2: išstumtas tik rytinis šonas
  const k2 = await pg.evaluate(() => {
    N.App.newFromTemplate('barn-15');
    const p = N.App.p, e0 = N.Norms.siteReg(p).edges.map((x) => [x.dir, x.d]);
    const h = p.rooms.find((x) => x.level === 0 && /Holas/.test(x.name || '')), bb = N.G.bbox(h.pts);
    h.pts = h.pts.map((v) => (v[0] === bb.x1 ? [v[0] + 4000, v[1]] : v)); p._rev++;
    if (N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    const e1 = N.Norms.siteReg(p).edges.map((x) => [x.dir, x.d]);
    return { e0, e1 };
  });
  const neg = k2.e1.filter((x) => x[1] < 0), same = k2.e1.filter((x, i) => x[1] >= 0 && Math.abs(x[1] - k2.e0[i][1]) < 0.01);
  chk(neg.length === 1 && neg[0][0] === 'E' && same.length === 3, 'K2: neigiamas tik rytinis atstumas, kiti trys nepakito', JSON.stringify(k2));

  // P2: dideliame sklype – 150 m² ir santykio riba, tikras tekstas
  const p2 = await pg.evaluate(() => {
    N.App.setProject(N.newProject(), true); N.App.showStart(false); Object.assign(N.App.p.site, { x: -1000, y: -1000, w: 15000, d: 15000 }); delete N.App.p.site.poly; N.App.setLevel(0); N.App.commit();
    N.App.roomType = 'living'; N.App.addRoom(N.G.rectPts(0, 0, 500, 400)); N.App.roomType = 'auto';
    const r = N.App.p.rooms[N.App.p.rooms.length - 1]; N.App.select({ kind: 'room', id: r.id });
    const el = document.querySelector('#f-rw'); el.value = '60'; el.dispatchEvent(new Event('change', { bubbles: true }));
    const bb = N.G.bbox(r.pts), n1 = (document.querySelector('.fnote') || {}).textContent || '';
    N.App.roomType = 'hall'; N.App.addRoom(N.G.rectPts(0, 600, 300, 240)); N.App.roomType = 'auto';
    const hl = N.App.p.rooms[N.App.p.rooms.length - 1]; N.App.select({ kind: 'room', id: hl.id });
    const e2 = document.querySelector('#f-rw'); e2.value = '45'; e2.dispatchEvent(new Event('change', { bubbles: true }));
    const hb = N.G.bbox(hl.pts), n2 = (document.querySelector('.fnote') || {}).textContent || '';
    return { w: bb.w, a: N.G.absArea(r.pts) / 1e4, n1, hw: hb.w, n2, err: N.roomSizeErr(N.G.rectPts(0, 0, 6000, 400)), ty: [...document.querySelectorAll('[data-settype="hall"]')].map((b) => b.textContent).join('') };
  });
  chk(p2.a <= 150.01 && p2.w <= 3200 && /apribotas iki .* m: (kraštinių santykis|didžiausias kambarys – 150 m²)/.test(p2.n1), 'P2: 60 m kraštinė – apribota (≤ 150 m², santykis ≤ 8:1), tekstas sako tikrą ribą', JSON.stringify(p2));
  chk(p2.hw <= 2000 && /iki 20 m ilgio/.test(p2.n2), 'P2: holas 45 × 2,4 m neleidžiamas – ilgis iki 20 m, paaiškinta', JSON.stringify(p2));
  chk(/150 m²/.test(p2.err) && !/1 000 m²/.test(p2.err), 'P2: nerealaus dydžio pranešimas sako 150 m² (ne 1 000 m²)', p2.err);
  chk(/holas/i.test(p2.ty), 'P5: tipas „hall“ – „Prieškambaris / holas“', p2.ty);

  chk(!errs.length, '0 klaidų konsolėje', errs.slice(0, 5).join(' | '));
  console.log(`RIBOS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
