/* Testuotojo radiniai T13, T14, T16, T20 (agentas C).
   T13 – pasirinktos patalpos matmenų užrašai nesidengia tarpusavyje ir su bendrais matmenimis, matmenų linijos nekerta kaimyninių patalpų;
   T14 – nauja patalpa pavadinama pagal dydį ir vietą (ne visada „Svetainė“);
   T16 – importavus LKS-94 ribas pasiūloma perkelti ar pašalinti už ribų likusius medžius, įvažiavimą; gatvė piešiama prie naujos ribos;
   T20 – „Išorė ir aplinka“ skydelis suskirstytas į skirtukus Sklypas, Reljefas, Stogas, Fasadas, Inžinerija.
   Paleidimas: node tests/radiniai-c.js  (OUT=… – ekrano nuotraukų priešdėlis) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || '/tmp/radiniai-c';
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForTimeout(1500);
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const load = (id) => pg.evaluate((id) => { const A = N.App; const t = N.TEMPLATES.find((x) => x.id === id); A.setProject(N.normalize(t.build()), true); A.showStart(false); A.setStep('plan'); A.plan.fit(); }, id);

  /* ---------- T13: matmenys ---------- */
  console.log('— T13 matmenų užrašai');
  const T13IDS = ['kompaktiskas-110', 'seimos-100', 'su-garazu-120', 'erdvus-120'];
  let rooms13 = 0, over = [], cross = [];
  for (const id of T13IDS) {
    if (!(await pg.evaluate((id) => !!N.TEMPLATES.find((x) => x.id === id), id))) continue;
    await load(id);
    const ids = await pg.evaluate(() => N.App.p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).map((r) => r.id));
    for (const rid of ids) {
      const r = await pg.evaluate((rid) => {
        const A = N.App, G = N.G;
        A.select({ kind: 'room', id: rid }); A.plan.render();
        const svg = A.plan.svg;
        const tx = [...svg.querySelectorAll('text.dm')].map((t) => { const q = t.getBoundingClientRect(); return { t: t.textContent, x0: q.left, x1: q.right, y0: q.top, y1: q.bottom }; }).filter((q) => q.x1 > q.x0);
        const ov = [];
        for (let i = 0; i < tx.length; i++) for (let j = i + 1; j < tx.length; j++) {
          const a = tx[i], c = tx[j], sh = 1; // 1 px leidžiamas susilietimas
          if (a.x0 + sh < c.x1 && c.x0 + sh < a.x1 && a.y0 + sh < c.y1 && c.y0 + sh < a.y1) ov.push(a.t + ' × ' + c.t);
        }
        const room = A.p.rooms.find((q) => q.id === rid);
        const others = A.p.rooms.filter((q) => q.level === 0 && q.id !== rid);
        const cr = [];
        svg.querySelectorAll('line.dla').forEach((l) => {
          const a = [+l.getAttribute('x1'), +l.getAttribute('y1')], c = [+l.getAttribute('x2'), +l.getAttribute('y2')];
          if (G.dist(a, c) * A.plan.view.s < 14) return; // 10 px brūkšneliai galuose
          for (let k = 1; k <= 5; k++) { const q = [a[0] + (c[0] - a[0]) * k / 6, a[1] + (c[1] - a[1]) * k / 6]; const o = others.find((x) => G.inPoly(q, x.pts) && !G.inPoly(q, room.pts)); if (o) { cr.push(o.name || o.type); break; } }
        });
        return { name: room.name, n: tx.length, ov, cr };
      }, rid);
      rooms13++;
      if (r.ov.length) over.push(`${id}/${r.name}: ${r.ov.join(', ')}`);
      if (r.cr.length) cross.push(`${id}/${r.name} → ${r.cr.join(', ')}`);
    }
  }
  ok(over.length === 0, `užrašai nesidengia (${rooms13} pasirinktų patalpų)${over.length ? ': ' + over.slice(0, 4).join('; ') : ''}`);
  ok(cross.length === 0, `matmenų linijos nekerta kaimyninių patalpų${cross.length ? ': ' + cross.slice(0, 4).join('; ') : ''}`);
  await load('seimos-100');
  await pg.evaluate(() => { const A = N.App; const r = A.p.rooms.find((q) => q.type === 'wc' || q.type === 'bath'); A.select({ kind: 'room', id: r.id }); A.plan.render(); });
  await pg.screenshot({ path: OUT + '-t13.png' });

  /* ---------- T14: naujų patalpų pavadinimai ---------- */
  console.log('— T14 naujų patalpų pavadinimai');
  const t14 = await pg.evaluate(() => {
    const A = N.App;
    A.setProject(N.newProject(), true); A.showStart(false); A.setStep('plan');
    const mode = A.roomType;
    const R = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
    const add = (pts) => { A.addRoom(pts); const r = A.p.rooms[A.p.rooms.length - 1]; return { type: r.type, name: r.name }; };
    return {
      mode,
      out: [add(R(0, 0, 600, 500)), add(R(600, 0, 400, 350)), add(R(600, 350, 400, 150)), add(R(0, 500, 140, 600)), add(R(140, 500, 200, 180)), add(R(140, 680, 250, 260)), add(R(390, 500, 150, 120))],
    };
  });
  const types = t14.out.map((r) => r.type);
  console.log('     ' + t14.out.map((r) => r.name).join(' · '));
  ok(t14.mode === 'auto', 'numatytasis patalpos tipas – „Pagal dydį“');
  ok(types.filter((t) => t === 'living').length === 1, 'tik viena svetainė (pirmoji didelė patalpa)');
  ok(types[0] === 'living' && types[1] === 'bedroom' && types[3] === 'corridor' && types[6] === 'storage', 'didelė → svetainė, 14 m² → miegamasis, 1,4×6 m → koridorius, 1,8 m² → sandėliukas');
  ok(types.includes('bath') && types.includes('wc'), 'mažos patalpos → vonia, WC');
  // T14 papildymas (agentas D): virtuvė atspėjama – jos dar nėra, ~7–13,5 m², prie svetainės arba su išorine siena
  const t14k = await pg.evaluate(() => {
    const A = N.App;
    const R = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
    const fresh = () => { A.setProject(N.newProject(), true); A.showStart(false); A.setStep('plan'); A.setLevel(0); };
    const add = (pts) => { A.addRoom(pts); return A.p.rooms[A.p.rooms.length - 1].type; };
    const c = {};
    fresh(); add(R(0, 0, 520, 420)); c.adj = add(R(520, 0, 340, 300)); c.second = add(R(520, 300, 340, 300)); // 10,2 m² prie svetainės → virtuvė; dar viena 10,2 m² → ne virtuvė
    fresh(); add(R(0, 0, 520, 420)); c.small = add(R(520, 0, 300, 250)); // 7,5 m² prie svetainės → virtuvė
    fresh(); add(R(0, 0, 520, 420)); c.smallFar = add(R(900, 0, 300, 250)); // 7,5 m² atskirai → vonia
    fresh(); add(R(0, 0, 520, 420)); c.big = add(R(520, 0, 400, 350)); // 14 m² → miegamasis (kaip T14)
    fresh(); add(R(0, 0, 600, 500)); A.p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(A.p); A.setLevel(1); c.upper = add(R(0, 0, 340, 300)); // 2 aukšte be svetainės → ne virtuvė
    fresh(); c.first = add(R(0, 0, 340, 300)); // pirma patalpa 10,2 m², išorinės sienos → virtuvė
    return c;
  });
  console.log('     virtuvė: ' + JSON.stringify(t14k));
  ok(t14k.adj === 'kitchen' && t14k.small === 'kitchen' && t14k.first === 'kitchen', 'T14: 7–13,5 m² prie svetainės ar su išorine siena → virtuvė (10,2 m², 7,5 m², pirma patalpa)');
  ok(t14k.second !== 'kitchen' && t14k.smallFar === 'bath' && t14k.big === 'bedroom' && t14k.upper !== 'kitchen', `T14: antra virtuvė neatspėjama (${t14k.second}), 7,5 m² atskirai → vonia, 14 m² → miegamasis, 2 aukšte be svetainės → ${t14k.upper}`);

  /* ---------- T20: skirtukai ---------- */
  console.log('— T20 „Išorė ir aplinka“ skirtukai');
  await load('seimos-100');
  await pg.click('#steps li[data-step="ext"]');
  await pg.waitForTimeout(500);
  const tabs = await pg.$$eval('#pb .extnav [data-extab]', (bs) => bs.map((x) => x.textContent.trim()));
  ok(['Sklypas', 'Reljefas', 'Stogas', 'Fasadas', 'Inžinerija'].every((t) => tabs.includes(t)), 'skirtukai: ' + tabs.join(', '));
  const vis = () => pg.evaluate(() => [...document.querySelectorAll('#pb > *')].filter((e) => !e.hidden && e.offsetHeight > 0 && !e.classList.contains('extnav')).map((e) => { const h = e.querySelector('h2'); return h ? h.textContent.trim() : (e.className || e.tagName); }));
  const H = {};
  for (const t of tabs) {
    await pg.click(`#pb .extnav button:has-text("${t}")`);
    await pg.waitForTimeout(250);
    H[t] = { h: await vis(), sh: await pg.$eval('#pb', (e) => e.scrollHeight) };
    console.log(`     ${t}: ${H[t].h.join(' | ')} (${H[t].sh} px)`);
  }
  ok(H.Stogas && H.Stogas.h.some((x) => /^Stogas/.test(x)) && !H.Stogas.h.some((x) => /^Fasadas|^Reljefas/.test(x)), 'skirtukas „Stogas“ rodo tik stogo blokus');
  ok(H.Inžinerija && H.Inžinerija.h.some((x) => /Inžinerija/.test(x)) && H.Inžinerija.h.some((x) => /Šildymas/.test(x)), 'skirtukas „Inžinerija“ – inžinerija, šiltinimas, šildymas');
  ok(Math.max(...Object.values(H).map((x) => x.sh)) < 5200, 'ilgiausias skirtukas trumpesnis nei 5200 px (buvo ~9250 px)');
  await pg.click('#pb .extnav button:has-text("Fasadas")');
  await pg.waitForTimeout(200);
  await pg.screenshot({ path: OUT + '-t20.png' });
  await pg.click('#pb .extnav button:has-text("Sklypas")');
  await pg.waitForTimeout(200);
  await pg.evaluate(() => N.UIStart.setVersion('builder')); await pg.waitForTimeout(200); // L: „Ribų taškai LKS-94“ – tik Statybininkams versijoje (T16 jį spaudžia)
  ok(await pg.$eval('[data-lks="1"]', (e) => e.offsetHeight > 0), 'Statybininkams versijoje skirtuke „Sklypas“ matomas mygtukas „Ribų taškai LKS-94“');

  /* ---------- T16: elementai už naujų ribų ---------- */
  console.log('— T16 aplinka už naujų sklypo ribų');
  const tid = await pg.evaluate(() => {
    for (const t of N.TEMPLATES) {
      const p = N.normalize(t.build());
      if (p.items.some((it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].outdoor) && p.rooms.some((r) => N.isOutdoor(r))) return t.id;
    }
    return null;
  });
  ok(!!tid, 'šablonas su medžiais ir lauko zonomis: ' + tid);
  await load(tid);
  await pg.click('#steps li[data-step="ext"]');
  await pg.waitForTimeout(400);
  const bb0 = await pg.evaluate(() => { const g = N.G.bbox(N.App.p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).flatMap((r) => r.pts)); return { w: g.w, h: g.h }; });
  // siauras sklypas: namas telpa, bet medžiai ir įvažiavimas lieka už ribų
  const W = Math.ceil(bb0.w / 100) + 6, D = Math.ceil(bb0.h / 100) + 8;
  const coords = `1 6061200.00 581200.00\n2 6061200.00 ${(581200 + W).toFixed(2)}\n3 ${(6061200 - D).toFixed(2)} ${(581200 + W).toFixed(2)}\n4 ${(6061200 - D).toFixed(2)} 581200.00`;
  await pg.click('[data-lks="1"]'); await pg.waitForTimeout(200);
  await pg.fill('#lks-t', coords);
  await pg.click('#dlg button[value="ok"]'); await pg.waitForTimeout(400);
  await pg.click('#dlg button[value="ok"]'); await pg.waitForTimeout(600);
  const before = await pg.evaluate(() => { const o = N.Survey.outside(N.App.p); return { items: o.items.length, zones: o.zones.length, area: +(N.siteArea(N.App.p) / 100).toFixed(1) }; });
  const dlg = await pg.$eval('#dlg', (d) => (d.open ? d.innerText : '')).catch(() => '');
  console.log(`     sklypas ${before.area} a; už ribų: ${before.items} daiktų, ${before.zones} zonų`);
  ok(before.items + before.zones > 0, 'po importo yra elementų už ribų (bandymo sąlyga)');
  ok(/Perkelti į sklypą/.test(dlg) && /Pašalinti/.test(dlg), 'pasiūlyta „Perkelti į sklypą“ / „Pašalinti“');
  await pg.screenshot({ path: OUT + '-t16-dlg.png' });
  await pg.click('#dlg button:has-text("Perkelti į sklypą")').catch(() => {});
  await pg.waitForTimeout(500);
  const after = await pg.evaluate(() => { const p = N.App.p, o = N.Survey.outside(p); return { items: o.items.length, zones: o.zones.length, nItems: p.items.filter((it) => N.ITEMS[it.cat] && N.ITEMS[it.cat].outdoor).length }; });
  ok(after.items === 0 && after.zones === 0, `perkėlus už ribų neliko nieko (daiktų ${after.items}, zonų ${after.zones}; lauko daiktų liko ${after.nItems})`);
  // gatvė – prie poligono krašto, ne prie seno stačiakampio
  const st = await pg.evaluate(() => {
    const p = N.App.p, P = N.sitePolygon(p), svg = N.App.plan.svg;
    const lab = [...svg.querySelectorAll('text')].find((t) => /^Gatvė/.test(t.textContent));
    if (!lab) return { none: true };
    const x = +lab.getAttribute('x'), y = +lab.getAttribute('y');
    let d = Infinity; for (let i = 0; i < P.length; i++) d = Math.min(d, N.G.proj(P[i], P[(i + 1) % P.length], [x, y]).d);
    return { d: Math.round(d) };
  });
  ok(st.none || st.d < 1500, `gatvės užrašas prie naujos ribos (${st.none ? 'gatvė nepiešiama' : st.d + ' cm nuo ribos'})`);
  await pg.evaluate(() => { N.App.setStep('plan'); N.App.plan.fit(); });
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: OUT + '-t16.png' });
  // „Pašalinti“ – kitas kelias
  await pg.evaluate((tid) => { const A = N.App; const t = N.TEMPLATES.find((x) => x.id === tid); const p = N.normalize(t.build()); p.site.poly = N.sitePolygon(A.p).map((q) => q.slice()); N.siteSync(p); A.setProject(p, true); N.Survey.fixOutside(A.p, 'remove'); A.commit(); }, tid);
  const rm = await pg.evaluate(() => { const o = N.Survey.outside(N.App.p); return o.items.length + o.zones.length; });
  ok(rm === 0, '„Pašalinti“ – už ribų neliko nieko');

  ok(errs.length === 0, 'konsolės klaidų: ' + errs.length + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? `RADINIAI C: ${fails.length} KLAIDOS` : 'RADINIAI C (T13, T14, T16, T20): OK');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
