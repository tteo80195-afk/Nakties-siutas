// Kritikas K1, K2, P2, P3, P5 (P): sienos už sklypo ribos – jokiu būdu; atstumai iki kiekvienos sklypo ribos atskirai; tikros dydžio ribos;
// atmesto / apkirpto dydžio priežastis prie paties lauko. Tikrinama (šablonas „barn-15“, 1 aukšto „Holas“):
//  K1 laukas: „Plotis, m“ = 45 → plotis apkerpamas ties sklypo riba, prie lauko „…toliau – sklypo riba“, kambarys sklype, kaina nešoka;
//  K1 tempimas pele (siena per plan2d): siena sustoja ties riba, plane užrašas „Toliau – sklypo riba“, po paleidimo – sklype;
//  K1 pridėjimas (N.App.addRoom) už sklypo – kambarys perkeliamas į sklypą (plotas nepakinta); visi šablonai – sklype;
//  K2: išstūmus tik rytinį šoną – neigiamas tik rytinis atstumas (kiti trys – kaip buvo);
//  P2: „Plotis, m“ = 60 dideliame sklype – riba pagal 150 m² / kraštinių santykį, tekstas sako tikrą ribą; roomSizeErr – „150 m²“;
//  P3: po apkirpimo „Ilgis, m“ = 20 – paaiškinimas prie lauko matomas ir po 8 s, uždaromas ✕;
//  P5: tipas „hall“ rodomas kaip „Prieškambaris / holas“;
//  A1: braižant nuo nulio kambarys ant esamų – plotas nešoka, pranešimas tik apie naująjį, „Pataisyti“ judina tik jį;
//  A3: langas ant lango – perstumiamas į laisvą vietą, o kai vietos nėra – nepadedamas (su paaiškinimu);
//  A6: pridėtas aukštas be laiptų – „… nepasiekiamas – nėra laiptų“ ir „Pridėti laiptus“ (laiptai be susikirtimų);
//  A7: laiptai vieno aukšto name – „Laiptai veda į niekur“ ir „Pridėti aukštą“; 0 klaidų konsolėje.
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
  chk(p2.hw <= 2500 && /iki 25 m ilgio/.test(p2.n2), 'P2: holas 45 × 2,4 m neleidžiamas – ilgis iki 25 m (savininkas 2026-12-23: buvo 20 m), paaiškinta', JSON.stringify(p2));
  chk(/iki 50 m/.test(p2.err) && /150 m² – tik įspėjimas/.test(p2.err), 'P2: nerealaus dydžio pranešimas sako tikrą ribą (kraštinė 50 m; virš 150 m² – tik įspėjimas)', p2.err);
  chk(/holas/i.test(p2.ty), 'P5: tipas „hall“ – „Prieškambaris / holas“', p2.ty);

  // A1: braižant nuo nulio – 6-as kambarys ant esamų: plotas nešoka, „Pataisyti“ judina tik naująjį
  const a1 = await pg.evaluate(() => {
    N.App.setProject(N.newProject(), true); N.App.showStart(false); N.App.setLevel(0);
    const add = (x, y, w, h, t) => { N.App.roomType = t; N.App.addRoom(N.G.rectPts(x, y, w, h)); N.App.roomType = 'auto'; return N.App.p.rooms[N.App.p.rooms.length - 1].id; };
    add(0, 0, 500, 400, 'living'); add(500, 0, 300, 400, 'kitchen'); add(0, 400, 400, 350, 'bedroom'); add(400, 400, 400, 350, 'bedroom'); add(800, 0, 300, 750, 'bath');
    const naud = () => +N.Core.areas(N.App.p).naud.toFixed(1), n0 = naud(), old = JSON.stringify(N.App.p.rooms.map((r) => r.pts));
    const id6 = add(200, 200, 500, 400, 'office');
    const n1 = naud(), iss = N.Apsaugos.check(N.App.p).filter((i) => i.code === 'overlap').map((i) => i.id), t = document.querySelector('#toast').textContent;
    const b = document.querySelector('#toast button'); if (b) b.click();
    const same = JSON.stringify(N.App.p.rooms.slice(0, 5).map((r) => r.pts)) === old, left = N.Apsaugos.check(N.App.p).filter((i) => i.code === 'overlap').length;
    const r6 = N.App.p.rooms.find((r) => r.id === id6), moved = !!r6 && !iss.length && Math.abs(N.G.absArea(r6.pts) / 1e4 - 20) < 0.1; // kritika 31 L6: naujas perstumiamas šalia iškart
    return { n0, n1, iss, id6, t, same, left, n2: naud(), moved };
  });
  chk(a1.moved ? a1.n1 - a1.n0 > 15 && a1.n1 - a1.n0 <= 20 : Math.abs(a1.n1 - a1.n0) < 0.2, 'A1: kambarys ant esamų – persidengianti dalis neįskaičiuojama į plotą (L6: perstumtas šalia – naudingasis plotas + ≤ 20 m²)', JSON.stringify(a1));
  chk(((a1.iss.length === 1 && a1.iss[0] === a1.id6) || a1.moved) && /negali persidengti/.test(a1.t), 'A1: pranešimas tik apie naująjį kambarį', JSON.stringify(a1));
  chk(a1.same && !a1.left && a1.n2 > a1.n0, 'A1: „Pataisyti“ perstūmė tik naująjį, senieji nejudėjo', JSON.stringify(a1));

  // A3: langas ant lango – perstumiamas, kai vietos nėra – nepadedamas
  const a3 = await pg.evaluate(() => {
    N.App.setProject(N.newProject(), true); N.App.showStart(false); N.App.setLevel(0);
    N.App.roomType = 'living'; N.App.addRoom(N.G.rectPts(0, 0, 500, 400)); N.App.roomType = 'auto';
    const w = N.levelGeom(N.App.p, 0).walls.find((q) => q.ext && Math.abs(q.a[1] - q.b[1]) < 1 && q.a[1] < 10);
    const put = (x) => { N.App.addOpening('window', [x, w.a[1]], w); return { n: N.App.p.openings.length, t: document.querySelector('#toast').textContent }; };
    const r = [put(250), put(260), put(250), put(250)];
    const g = N.levelGeom(N.App.p, 0).openings.filter((x) => x.wall && x.wall.a[1] < 10).map((x) => [x.along, x.o.w]).sort((a, b) => a[0] - b[0]);
    const clash = g.some((x, i) => i && x[0] - g[i - 1][0] < (x[1] + g[i - 1][1]) / 2);
    return { r, g, clash };
  });
  chk(/perstumtas/.test(a3.r[1].t) && !a3.clash, 'A3: langas ant lango – perstumtas į laisvą vietą, angos nepersidengia', JSON.stringify(a3));
  chk(a3.r[3].n === a3.r[2].n && /nepadėtas/.test(a3.r[3].t), 'A3: vietos sienoje nėra – langas nepadėtas, paaiškinta', JSON.stringify(a3.r));

  // A6: aukštas be laiptų – iškart „Pridėti laiptus“; A7: laiptai į niekur – „Pridėti aukštą“
  await pg.evaluate(() => {
    N.App.setProject(N.newProject(), true); N.App.showStart(false); N.App.setLevel(0);
    const add = (x, y, w, h, t) => { N.App.roomType = t; N.App.addRoom(N.G.rectPts(x, y, w, h)); N.App.roomType = 'auto'; };
    add(0, 0, 600, 500, 'living'); add(600, 0, 300, 500, 'hall'); add(0, 500, 900, 400, 'bedroom');
    document.querySelector('#toast').classList.remove('on');
    N.App.addLevel(true);
  });
  await wait(300);
  await pg.click('#dlg button[value="copy"]');
  await pg.waitForFunction(() => N.App.p.rooms.some((r) => r.level === 1) && /nepasiekiamas/.test(document.querySelector('#toast').textContent), null, { timeout: 15000 }).catch(() => {});
  const a6 = await pg.evaluate(() => ({ dbg: [N.App.p.levels.map((l) => l.idx).join(","), N.App.p.rooms.map((r) => r.level + r.type).join(","), document.querySelector("#dlg").open, document.querySelector("#busy") && !document.querySelector("#busy").hidden], t: document.querySelector('#toast').textContent, btn: (document.querySelector('#toast button') || {}).textContent, n: N.Norms.check(N.App.p).filter((x) => x.code === 'stairs').map((x) => x.title) }));
  chk(/nepasiekiamas – nėra laiptų/.test(a6.t) && a6.btn === 'Pridėti laiptus' && a6.n.length, 'A6: pridėtas aukštas be laiptų – įspėjimas ir „Pridėti laiptus“', JSON.stringify(a6));
  await pg.evaluate(() => document.querySelector('#toast button').click()); await wait(300);
  const a6b = await pg.evaluate(() => ({ st: N.App.p.items.filter((i) => (N.ITEMS[i.cat] || {}).stairs).map((i) => ({ li: i.level, bad: N.stairClash(N.App.p, i).bad })), n: N.Norms.check(N.App.p).filter((x) => x.code === 'stairs').length }));
  chk(a6b.st.length === 1 && a6b.st[0].li === 0 && !a6b.st[0].bad && !a6b.n, 'A6: „Pridėti laiptus“ – laiptai 1 aukšte be susikirtimų, aukštas pasiekiamas', JSON.stringify(a6b));
  await pg.evaluate(() => {
    N.App.setProject(N.newProject(), true); N.App.showStart(false); N.App.setLevel(0);
    N.App.roomType = 'living'; N.App.addRoom(N.G.rectPts(0, 0, 700, 500)); N.App.roomType = 'auto';
    N.App.p.items.push({ id: 'stx', level: 0, cat: 'stairs-straight', x: 300, y: 250, rot: 0, w: 100, d: 300 }); N.App.commit();
  });
  const a7 = await pg.evaluate(() => ({ t: document.querySelector('#toast').textContent, btn: (document.querySelector('#toast button') || {}).textContent }));
  chk(/Laiptai veda į niekur|vestų į niekur/.test(a7.t) && /Pridėti aukštą/.test(a7.btn), 'A7: vieno aukšto name laiptai į niekur – įspėjimas su „Pridėti aukštą“', JSON.stringify(a7));
  await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) d.close(); });

  // P3b (kokybe-ribos VISI): l-150 svetainė 7,1 m pločio, „Ilgis“ = 200 – apatinė siena sutampa su terasos kraštu; anksčiau commit
  // atšaukdavo pakeitimą (terasa užlįstų ant namo), žymėjimas dingdavo ir laukas be paaiškinimo. Dabar – sustoja prieš terasą, priežastis prie lauko.
  const p3b = await pg.evaluate(async () => {
    N.App.newFromTemplate('l-150'); N.App.showStart(false); N.App.setLevel(0);
    const r = N.App.p.rooms.filter((x) => x.level === 0 && !N.isOutdoor(x) && x.pts.length === 4).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0];
    const set = async (q, v) => { N.App.select({ kind: 'room', id: r.id }); N.App.renderPanel(); const el = document.querySelector(q); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((f) => setTimeout(f, 250)); };
    await set('#f-rw', '7,1');
    const h0 = N.G.bbox(r.pts).h, Z = () => (N.Terrain && N.Terrain.zoneConflicts ? N.Terrain.zoneConflicts(N.App.p).reduce((s, z) => s + z.area, 0) : 0), z0 = Z();
    await set('#f-rh', '200');
    const rm = N.App.p.rooms.find((x) => x.id === r.id), n = document.querySelector('.fnote');
    return { h0, h: rm && N.G.bbox(rm.pts).h, sel: !!(N.App.sel && N.App.sel.id === r.id), rh: (document.querySelector('#f-rh') || {}).value, note: n ? n.textContent : '', z0, z1: Z() };
  });
  chk(p3b.sel && p3b.rh && /Ilgis apribotas iki/.test(p3b.note) && p3b.z1 <= p3b.z0 + 0.05, 'P3b: „Ilgis“ ties terasa – sustoja prieš lauko zoną, žymėjimas lieka, priežastis prie lauko', JSON.stringify(p3b));

  chk(!errs.length, '0 klaidų konsolėje', errs.slice(0, 5).join(' | '));
  console.log(`RIBOS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
