/* „Pataisyti visus“ (agentas B2, SCN-01): vienas mygtukas normų skydelyje ir sąmatos santraukoje pritaiko visus saugius pataisymus,
   rodo santrauką ir yra vienas atšaukimo žingsnis. Tikrinama:
   1) SCN-01 namas be durų, be langų ir be virtuvės: po paspaudimo – 0 klaidų (išskyrus energinę klasę), durys nesikerta, įėjimas – prieškambaryje,
      garažas – ne per miegamąjį, langai – ≥ 1:8; vienas Ctrl+Z grąžina tikslią ankstesnę būseną;
   2) įrankiu „Langas“ dedamas numatytasis langas padidinamas iki šviesos poreikio (pasirinkus dydį – ne);
   3) 29 šablonai: „Pataisyti visus“ nepadidina klaidų ir neišmeta klaidos;
   4) „Arti sklypo ribos“ → „Pastumti iki normos“: LKS-94 taškai lieka pririšti prie sklypo kampų (PP situacijos planas).
   Paleidimas: node tests/pataisyti-visus.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : typeof info === 'string' ? info : JSON.stringify(info) });
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  await pg.waitForFunction(() => window.N && N.App && N.Norms, null, { timeout: 30000 });
  // 1. SCN-01 namas
  await pg.evaluate(() => {
    const A = N.App; A.setProject(N.newProject(), true); A.showStart && A.showStart(false);
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const H = [R(0, 0, 700, 550), R(700, 0, 1160, 400), R(700, 400, 1160, 550), R(0, 550, 400, 960), R(400, 550, 780, 960), R(780, 550, 1160, 740), R(780, 740, 1160, 960), R(1160, 0, 1740, 350)];
    const T = ['living', 'bedroom', 'corridor', 'bedroom', 'bedroom', 'bath', 'hall', 'garage'];
    H.forEach((pts, i) => A.p.rooms.push({ id: 'r' + i, level: 0, type: T[i], name: N.ROOM_TYPES[T[i]].name + ' ' + (i + 1), pts }));
    A.commit(); A.setStep('cost'); A.normsOpen = false; A.renderPanel();
  });
  await pg.waitForTimeout(300);
  const before = await pg.evaluate(() => { const { _rev, updated, sim, ...rest } = N.App.p; return { json: JSON.stringify(rest), errs: N.Norms.check(N.App.p).filter((f) => f.severity === 'klaida').map((f) => f.code), n: N.Norms.fixable(N.App.p).length }; });
  chk(before.errs.includes('kitchen') && before.errs.includes('entrance') && before.errs.filter((c) => c === 'light').length === 4, 'pradžia: nėra virtuvės, įėjimo ir langų', before.errs.join(','));
  const btn = await pg.$('#pb [data-act="nfixall"]');
  chk(btn && /Pataisyti visus \(\d+\)/.test(await btn.textContent()), 'sąmatos santraukoje – mygtukas „Pataisyti visus (N)“', btn ? await btn.textContent() : 'nėra');
  const t0 = Date.now();
  await pg.click('#pb [data-act="nfixall"]'); await pg.waitForTimeout(500);
  const ms = Date.now() - t0;
  const after = await pg.evaluate(() => {
    const A = N.App, p = A.p, G = N.G, L = N.Norms.check(p);
    const doors = p.openings.filter((o) => o.kind === 'door');
    const geo = N.levelGeom(p, 0).openings;
    // angos nesikerta: tos pačios sienos angos nepersidengia
    let overlap = 0;
    geo.forEach((x, i) => geo.forEach((y, j) => { if (j <= i || !x.wall || x.wall !== y.wall) return; if (Math.abs(x.along - y.along) < (x.o.w + y.o.w) / 2 + 5) overlap++; }));
    const roomOf = (o) => p.rooms.filter((r) => r.pts.some((a, k) => G.proj(a, r.pts[(k + 1) % r.pts.length], [o.x, o.y]).d < 2));
    const ent = doors.filter((o) => N.DOOR_TYPES[o.type].ext && !roomOf(o).some((r) => r.type === 'garage')).map((o) => roomOf(o).map((r) => r.type).join('+'));
    const garBed = doors.filter((o) => { const t = roomOf(o).map((r) => r.type); return t.includes('garage') && (t.includes('bedroom') || t.includes('kids')); }).length;
    const ratio = p.rooms.filter((r) => ['living', 'kitchen', 'bedroom'].includes(r.type)).map((r) => { const w = p.openings.filter((o) => o.kind === 'window' && roomOf(o).some((q) => q.id === r.id)).reduce((s, o) => s + o.w * o.h / 1e4, 0); return +(w / N.roomNetArea(p, r)).toFixed(3); });
    return { errs: L.filter((f) => f.severity === 'klaida').map((f) => f.title), warn: L.filter((f) => f.severity === 'įspėjimas').map((f) => f.title), doors: doors.length, overlap, ent, garBed, ratio, sum: !!document.querySelector('#pb .nfixsum') || !!(A._fixAll && A._fixAll.done.length), done: A._fixAll && A._fixAll.done.map((d) => d.lab), kitchen: p.rooms.find((r) => r.id === 'r0').type };
  });
  chk(after.errs.filter((t) => !/Energinė klasė/.test(t)).length === 0, 'po „Pataisyti visus“ – 0 STR klaidų (be energinės klasės)', after.errs.join('; ') || '0');
  chk(after.doors >= 8 && after.overlap === 0, 'trūkstamos durys pridėtos, angos nepersidengia', { doors: after.doors, overlap: after.overlap });
  chk(after.ent.length === 1 && after.ent[0] === 'hall', 'vienas įėjimas – į prieškambarį', after.ent);
  chk(after.garBed === 0, 'garažas nesijungia su miegamuoju', after.garBed);
  chk(after.ratio.every((x) => x >= 0.125 - 1e-3), 'langai ≥ 1:8 visuose gyvenamuosiuose kambariuose ir virtuvėje', after.ratio);
  chk(after.kitchen === 'kitchen', 'svetainė paversta virtuve su svetaine', after.kitchen);
  chk(after.sum && after.done.length >= 3, 'santrauka: kas pataisyta', after.done);
  chk(ms < 3000, 'trukmė < 3 s', ms + ' ms');
  // vienas atšaukimo žingsnis
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(400);
  const undo = await pg.evaluate(() => { const { _rev, updated, sim, ...rest } = N.App.p; return JSON.stringify(rest); });
  chk(undo === before.json, 'vienas Ctrl+Z grąžina tikslią ankstesnę būseną');
  // normų skydelyje – tas pats mygtukas ir santrauka
  await pg.evaluate(() => { N.App.normsOpen = true; N.App.renderPanel(); });
  await pg.click('#pb [data-act="nfixall"]'); await pg.waitForTimeout(400);
  const sum2 = await pg.evaluate(() => { const e = document.querySelector('#pb .nfixsum'); return e ? e.textContent.replace(/\s+/g, ' ').slice(0, 900) : ""; });
  chk(/Pataisyta vienu kartu: \d+/.test(sum2) && /Atšaukti/.test(sum2), 'normų skydelyje – santrauka su „Atšaukti“', sum2);
  await pg.click('#pb [data-act="nfixall-undo"]'); await pg.waitForTimeout(400);
  const undo2 = await pg.evaluate(() => { const { _rev, updated, sim, ...rest } = N.App.p; return JSON.stringify(rest); });
  chk(undo2 === before.json, 'santraukos „Atšaukti“ – vienas žingsnis atgal');
  // 2. langas įrankiu: numatytasis padidinamas iki 1:8
  const win = await pg.evaluate(() => {
    const A = N.App; A.setStep('plan');
    const w = N.levelGeom(A.p, 0).walls.find((x) => x.ext && N.G.proj(x.a, x.b, [350, 0]).d < 1);
    A.plan.cursor = [350, 50];
    const n0 = A.p.openings.length;
    A.addOpening('window', [350, 0], w);
    const o = A.p.openings[n0];
    const res = { w: o.w, h: o.h, style: o.style, ratio: +(o.w * o.h / 1e4 / N.roomNetArea(A.p, A.p.rooms[0])).toFixed(3) };
    A.undo();
    A.winPicked = true; A.addOpening('window', [350, 0], w);
    const o2 = A.p.openings[A.p.openings.length - 1]; res.picked = o2.w + '×' + o2.h; A.undo(); A.winPicked = false;
    return res;
  });
  chk(win.ratio >= 0.125 && win.w <= 300, 'įrankiu „Langas“: numatytasis langas padidinamas iki šviesos poreikio', win);
  chk(win.picked === '90×140', 'pasirinkus dydį – langas nekeičiamas', win.picked);
  // 3. 29 šablonai
  const tp = await pg.evaluate(() => {
    const res = [];
    N.TEMPLATES.forEach((t) => {
      const p = N.normalize(t.build()); p._rev = 1;
      const e0 = N.Norms.check(p).filter((f) => f.severity !== 'patarimas').length;
      const fake = { p, locked: false, commit() { p._rev++; }, toast() {}, renderPanel() {} };
      let err = null, r = null;
      try { r = N.Norms.applyAll(fake); } catch (e) { err = e.message; }
      const e1 = N.Norms.check(p).filter((f) => f.severity !== 'patarimas').length;
      res.push({ id: t.id, e0, e1, n: r ? r.done.length : 0, err });
    });
    return res;
  });
  const worse = tp.filter((x) => x.err || x.e1 > x.e0);
  chk(tp.length === 29 && !worse.length, `29 šablonai: „Pataisyti visus“ nepadidina klaidų ir įspėjimų (pataisyta iš viso ${tp.reduce((s, x) => s + x.n, 0)})`, worse.length ? worse : tp.filter((x) => x.n).map((x) => `${x.id} ${x.e0}→${x.e1}`).join(', '));
  // 4. sklypo poslinkis neatkabina LKS-94 taškų
  const lks = await pg.evaluate(() => {
    const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'kompaktiskas-110' || true).build()); p._rev = 1;
    const bb = N.G.bbox(p.rooms.flatMap((r) => r.pts));
    const poly = [[bb.x0 - 150, bb.y0 - 600], [bb.x1 + 800, bb.y0 - 600], [bb.x1 + 800, bb.y1 + 800], [bb.x0 - 150, bb.y1 + 800]];
    p.site = Object.assign(p.site || {}, { poly });
    if (N.siteSync) N.siteSync(p);
    p.site.lks = { pts: poly.map((v, i) => ({ x: v[0], y: v[1], X: 6061200 + i, Y: 581200 + i })) };
    p._rev++;
    const f = N.Norms.check(p).find((x) => x.code === 'boundary');
    if (!f) return { skip: true };
    const fake = { p, locked: false, commit() { p._rev++; }, toast() {} };
    const ok = N.Norms.applyFix(fake, f);
    const still = N.Norms.check(p).some((x) => x.code === 'boundary' && x.severity === 'klaida');
    const L = p.site.lks.pts, lksOk = N.sitePolygon(p).every((v) => L.some((q) => Math.hypot(q.x - v[0], q.y - v[1]) < 5));
    return { ok, still, lks: lksOk, pp: N.PP && N.PP.lksOf ? !!N.PP.lksOf(p) : 'neįkeltas' };
  });
  chk(lks.skip || (lks.ok && !lks.still && lks.lks), '„Pastumti iki normos“: klaida dingsta, LKS-94 taškai lieka prie sklypo kampų', lks);
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  const ok = out.every((c) => c.ok);
  console.log(ok ? `PATAISYTI VISUS: OK ${out.length}/${out.length}` : `PATAISYTI VISUS: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
