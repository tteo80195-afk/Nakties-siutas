// Kritika 31, skyrius „Nuo nulio ir durni dizainai“ (P): kiekvienas punktas – su atkartojimu iš dokumento.
//  L2  namas nekybo ore: ištrynus 1 aukšto kambarį (deleteSel) – klausiama „Ištrinti abu“; ištrynus kitaip (p.rooms + commit) –
//      trynimas grąžinamas su klausimu; 2 aukšto kambarys 5 m nuo namo perkeliamas virš 1 aukšto; mažinant apatinį kambarį –
//      sustabdoma; vidurinio aukšto ištrinti negalima. Po kiekvieno žingsnio – nė vieno kambario be atramos.
//  L3  laiptai pievoje nepadedami; laiptai name, bet viršuje ne patalpa – ne jungtis (normos: „… nepasiekiamas – nėra laiptų“).
//  L4  0,05 × 0,05 m kambarys nesukuriamas (addRoom, įrašytas dydis, p.rooms + commit) – su paaiškinimu.
//  L5  „40x1“ už sklypo – kambarys sklype ir ne ilgesnis kaip 20 m (koridorius).
//  L6  keturi 8 × 6 m kambariai vienas ant kito – nė vienas nepersidengia.
//  L7  nuovaža 40 m nuo namo ir už sklypo – nepadedama (įrankis ir N.Nuovaza.make + commit).
//  L8  garažas −2 aukšte – aukštų sąraše plotas, ne „tuščia“.
//  L10 slaptas kambarys be kaimynų – neleidžiama, su paaiškinimu.
//  A6  nepasiekiamas aukštas – kainos juostelėje ir sąmatoje eilutė „nepasiekiamas aukštas – trūksta laiptų“.
//  N6  įrašius sklypo plotį kortelė nedingsta, kol žymeklis sklypo laukuose.
//  N7  tuščiame lape matoma visa sklypo riba; 2 aukšte – blanki punktyrinė riba.
//  N8  pakeitus kambario tipą, naujas 2 × 3,5 m kambarys spėjamas pagal dydį (ne „Virtuvė 3“).
//  N9  spustelėjus lentynos ženklą plane pažymimos durys (atsidaro durų skydelis).
//  Fuzz: 5 m durys 3 m sienoje – sumažinamos; 0,4 m aukštas – paaiškinimas.
// Paleidimas: node tests/p-durni.js  (paskutinė eilutė „DURNI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.App.plan, null, { timeout: 120000 }); await pg.waitForTimeout(800);
  const wait = (ms) => pg.waitForTimeout(ms);
  const toast = () => pg.evaluate(() => { const t = document.querySelector('#toast'); return { on: t.classList.contains('on'), txt: t.textContent, btn: (t.querySelector('button') || {}).textContent || '' }; });
  const hide = () => pg.evaluate(() => document.querySelector('#toast').classList.remove('on'));
  // tuščias projektas, 1 aukštas: svetainė 8 × 6 ir virtuvė 4 × 6 m; 2 aukštas: miegamasis virš svetainės
  const blank = () => pg.evaluate(() => {
    const A = N.App; A.setProject(N.newProject(), true); A.showStart(false); A.setLevel(0);
    const add = (x, y, w, h, t, li) => { A.setLevel(li || 0); A.roomType = t; A.addRoom(N.G.rectPts(x, y, w, h)); A.roomType = 'auto'; return A.p.rooms[A.p.rooms.length - 1].id; };
    window.__add = add;
    return { liv: add(0, 0, 800, 600, 'living'), kit: add(800, 0, 400, 600, 'kitchen') };
  });
  const floaters = () => pg.evaluate(() => N.App.p.rooms.filter((r) => N.Apsaugos.floats(N.App.p, r)).map((r) => r.name));

  // ---------- L2 ----------
  let ids = await blank();
  await pg.evaluate(() => { N.App.p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(N.App.p); N.App.commit(); });
  ids.bed = await pg.evaluate(() => window.__add(0, 0, 800, 600, 'bedroom', 1));
  chk(!(await floaters()).length, 'L2: 2 aukšto miegamasis virš svetainės – atramą turi');
  // trynimas per UI (deleteSel) – klausimas
  await pg.evaluate((id) => { N.App.setLevel(0); N.App.select({ kind: 'room', id }); N.App.deleteSel(); }, ids.liv); await wait(200);
  const d1 = await pg.evaluate(() => ({ open: document.querySelector('#dlg').open, txt: document.querySelector('#dlg').textContent, n: N.App.p.rooms.length }));
  chk(d1.open && /Ištrinti abu/.test(d1.txt) && d1.n === 3, 'L2: trinant apatinį – klausiama „Ištrinti ir viršutinį?“ (dar nieko neištrinta)', JSON.stringify(d1));
  await pg.evaluate(() => { const d = document.querySelector('#dlg'); d.close('no'); }); await wait(150);
  chk((await pg.evaluate(() => N.App.p.rooms.length)) === 3 && !(await floaters()).length, 'L2: „Atšaukti“ – abu kambariai lieka, niekas nekybo');
  // trynimas kitu keliu (p.rooms + commit) – grąžinama, klausiama
  await hide();
  await pg.evaluate((id) => { N.App.p.rooms = N.App.p.rooms.filter((r) => r.id !== id); N.App.commit(); }, ids.liv); await wait(200);
  let t = await toast();
  chk((await pg.evaluate((id) => N.App.p.rooms.some((r) => r.id === id), ids.liv)) && !(await floaters()).length && /Ištrinti ir jį/.test(t.txt) && t.btn === 'Ištrinti abu', 'L2: ištrynus apatinį kitu keliu – trynimas grąžintas, klausiama „Ištrinti abu“', JSON.stringify(t));
  await pg.evaluate(() => document.querySelector('#toast button').click()); await wait(200);
  chk(await pg.evaluate((ids) => !N.App.p.rooms.some((r) => r.id === ids.liv || r.id === ids.bed), ids) && !(await floaters()).length, 'L2: „Ištrinti abu“ – ištrinti abu, niekas nekybo');
  // 2 aukšto kambarys 5 m nuo namo
  ids = await blank();
  await pg.evaluate(() => { N.App.p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(N.App.p); N.App.commit(); });
  await hide();
  const far = await pg.evaluate(() => window.__add(1700, 0, 400, 400, 'bedroom', 1)); await wait(150);
  t = await toast();
  const fr = await pg.evaluate((id) => { const r = N.App.p.rooms.find((x) => x.id === id); return r ? N.G.bbox(r.pts) : null; }, far);
  chk(fr && fr.x1 <= 1200 + 150 && !(await floaters()).length && /be atramos|kabėtų ore/.test(t.txt), 'L2: 2 aukšto kambarys 5 m nuo namo – perkeltas virš 1 aukšto, paaiškinta', JSON.stringify({ fr, t: t.txt }));
  // apatinio kambario mažinimas po viršutiniu – sustabdoma
  await hide();
  await pg.evaluate((id) => { const r = N.App.p.rooms.find((x) => x.id === id); r.pts = N.G.rectPts(800, 0, 50, 600); N.App.commit(); }, ids.kit); await wait(150); // virš virtuvės – perkeltas miegamasis
  t = await toast();
  chk(!(await floaters()).length && /sustabdytas|be atramos/.test(t.txt), 'L2: sumažinus apatinį kambarį po viršutiniu – sustabdyta, niekas nekybo', JSON.stringify(t));
  // pirmo aukšto kambarys be 1 aukšto – 2 aukšte kambarys „ore“ (1 aukštas tuščias)
  await pg.evaluate(() => { N.App.p.levels.push({ idx: 2, height: 270, slab: 30 }); N.sortLevels(N.App.p); N.App.commit(); });
  await hide();
  const air = await pg.evaluate(() => window.__add(3000, 3000, 400, 400, 'bedroom', 2)); await wait(150);
  chk(!(await floaters()).length, 'L2: 3 aukšte kambarys virš nieko – nesukurtas arba perkeltas (niekas nekybo)', JSON.stringify(await toast()));
  await pg.evaluate(() => { N.App.setLevel(0); N.App.deleteLevel(1); }); await wait(150);
  chk(await pg.evaluate(() => N.App.p.levels.some((l) => l.idx === 1)) && /Pirma ištrinkite/.test((await toast()).txt), 'L2: vidurinio aukšto ištrinti negalima (viršutinis liktų ore)');

  // ---------- L3 ----------
  ids = await blank();
  await pg.evaluate(() => { N.App.p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(N.App.p); N.App.commit(); window.__add(0, 0, 800, 600, 'bedroom', 1); N.App.setLevel(0); });
  await hide();
  await pg.evaluate(() => { N.App.p.items.push({ id: 'st-pieva', level: 0, cat: 'stairs-straight', x: 2000, y: 1500, rot: 0, w: 100, d: 360 }); N.App.commit(); }); await wait(150);
  t = await toast();
  const l3 = await pg.evaluate(() => ({ has: N.App.p.items.some((i) => i.id === 'st-pieva'), n: N.Norms.check(N.App.p).filter((x) => x.code === 'stairs').map((x) => x.title) }));
  chk(!l3.has && /tik name/.test(t.txt), 'L3: laiptai pievoje nepadedami, paaiškinta', JSON.stringify({ l3, t: t.txt }));
  chk(l3.n.some((x) => /nepasiekiamas – nėra laiptų/.test(x)), 'L3: normų patikra – „2 aukštas nepasiekiamas – nėra laiptų“', JSON.stringify(l3.n));
  // senas projektas su laiptais pievoje (įkeltas) – ne jungtis
  const l3b = await pg.evaluate(() => { const p = JSON.parse(JSON.stringify(N.App.p)); p.items.push({ id: 'st2', level: 0, cat: 'stairs-straight', x: 2000, y: 1500, rot: 0, w: 100, d: 360 }); return { link: N.stairLinks(p, p.items[p.items.length - 1]), n: N.Norms.check(p).filter((x) => x.code === 'stairs').length }; });
  chk(!l3b.link && l3b.n > 0, 'L3: įkeltame projekte laiptai pievoje – ne jungtis, patikra rodo klaidą', JSON.stringify(l3b));
  const l3c = await pg.evaluate(() => { const p = N.App.p, it = N.autoStair(p, 0); if (it) { p.items.push(it); N.App.commit(); } return { it: !!it, link: it && N.stairLinks(p, it), n: N.Norms.check(p).filter((x) => x.code === 'stairs').length }; });
  chk(l3c.it && l3c.link && !l3c.n, 'L3: laiptai name po 2 aukšto patalpa – jungtis, patikra be klaidos', JSON.stringify(l3c));

  // ---------- L4 ----------
  ids = await blank(); await hide();
  const n4 = await pg.evaluate(() => N.App.p.rooms.length);
  await pg.evaluate(() => N.App.addRoom(N.G.rectPts(2000, 0, 5, 5))); await wait(100);
  t = await toast();
  chk((await pg.evaluate(() => N.App.p.rooms.length)) === n4 && /per mažas/.test(t.txt), 'L4: 0,05 × 0,05 m kambarys (addRoom) nesukurtas, paaiškinta', t.txt);
  await hide();
  await pg.evaluate(() => { const P = N.App.plan; N.App.setTool('room'); P.cursor = [2000, 0]; P.typed = '0,05×0,05'; P.applyTyped(); }); await wait(100);
  chk((await pg.evaluate(() => N.App.p.rooms.length)) === n4 && /per mažas/.test((await toast()).txt), 'L4: įrašius „0,05x0,05“ – kambario nėra, paaiškinta');
  await hide();
  await pg.evaluate(() => { N.App.p.rooms.push({ id: 'tiny', level: 0, type: 'wc', name: 'WC', pts: N.G.rectPts(1200, 0, 40, 50) }); N.App.commit(); }); await wait(100); // 0,2 m² (Aruodas 31–36, savininkas: WC / sandėliukas / techninė – nuo 0,25 m²; buvo 0,9 m² < 1 m²)
  chk(!(await pg.evaluate(() => N.App.p.rooms.some((r) => r.id === 'tiny'))) && /per mažas/.test((await toast()).txt), 'L4: 0,2 m² kambarys kitu keliu – pašalintas su paaiškinimu');

  // ---------- L5 ----------
  await hide();
  await pg.evaluate(() => { const P = N.App.plan, S = N.App.p.site; N.App.setTool('room'); P.cursor = [S.x + S.w + 500, S.y + 200]; P.typed = '40×1'; P.applyTyped(); N.App.setTool('select'); }); await wait(150);
  const l5 = await pg.evaluate(() => { const p = N.App.p, r = p.rooms[p.rooms.length - 1], bb = N.G.bbox(r.pts); return { bb, type: r.type, inS: N.Apsaugos.inSite(p, r.pts), n: p.rooms.length }; });
  chk(l5.inS && Math.max(l5.bb.w, l5.bb.h) <= 3000, 'L5: „40x1“ už sklypo – kambarys sklype ir ne ilgesnis kaip 30 m (Aruodas 31–36: buvo 20 m)', JSON.stringify(l5));

  // ---------- L6 ----------
  ids = await blank();
  await pg.evaluate(() => { for (let k = 0; k < 4; k++) window.__add(0, 700, 800, 600, 'bedroom'); }); await wait(150);
  const l6 = await pg.evaluate(() => ({ ov: N.Apsaugos.check(N.App.p).filter((i) => i.code === 'overlap').length, n: N.App.p.rooms.length, naud: N.Core.areas(N.App.p).naud }));
  chk(l6.ov === 0 && l6.n === 6, 'L6: 4 kambariai 8 × 6 m vienas ant kito – nė vienas nepersidengia (perstumti šalia)', JSON.stringify(l6));

  // ---------- L7 ----------
  ids = await blank(); await hide();
  const l7 = await pg.evaluate(() => {
    const A = N.App, p = A.p, NZ = N.Nuovaza, n0 = (p.ramps || []).length;
    A.setTool('ramp'); NZ.opt.inside = false; NZ.opt.type = 'zigzag'; NZ.opt.fromLevel = -2;
    N.PlanExt.tools.ramp.down(A.plan, [4800, 3500]); // ~40 m nuo namo
    const t1 = document.querySelector('#toast').textContent, n1 = (p.ramps || []).length;
    A.setTool('select');
    const r = NZ.make(p, { type: 'straight', fromLevel: -1, x: 1200, y: 300, dir: 0, width: 300 }); r.len = 9000; r.pts = NZ.regen(r).pts; (p.ramps = p.ramps || []).push(r); A.commit();
    return { n0, n1, t1, n2: (p.ramps || []).length, t2: document.querySelector('#toast').textContent, lv: p.levels.map((l) => l.idx) };
  });
  chk(l7.n1 === l7.n0 && /tik prie namo/.test(l7.t1) && !l7.lv.includes(-2), 'L7: nuovaža 40 m nuo namo – nepadedama (ir rūsys nesukuriamas)', JSON.stringify(l7));
  chk(l7.n2 === l7.n0 && /už sklypo/.test(l7.t2), 'L7: 90 m nuovaža už sklypo – nepadedama, paaiškinta', JSON.stringify(l7));

  // ---------- L8 ----------
  ids = await blank();
  const l8 = await pg.evaluate(() => {
    const A = N.App, p = A.p; p.levels.push({ idx: -1, height: 260, slab: 30 }, { idx: -2, height: 260, slab: 30 }); N.sortLevels(p);
    p.rooms.push({ id: 'g2', level: -2, type: 'garage', name: 'Garažas', pts: N.G.rectPts(0, 0, 600, 600) }); A.commit();
    const b = document.querySelector('#flist [data-lv="-2"]'); return b ? b.textContent : null;
  });
  chk(l8 && /m²/.test(l8) && !/tuščia/.test(l8), 'L8: garažas −2 aukšte – aukštų sąraše plotas (ne „tuščia“)', l8);

  // ---------- A6 ----------
  ids = await blank();
  await pg.evaluate(() => { N.App.p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(N.App.p); N.App.commit(); window.__add(0, 0, 800, 600, 'bedroom', 1); N.App.setLevel(0); }); // 2 aukštas be laiptų
  await wait(400);
  const a6 = await pg.evaluate(async () => {
    const A = N.App; A.select(null); A.setStep('cost'); await new Promise((r) => setTimeout(r, 600));
    const w = document.querySelector('#pstrip #pwarn'), n = document.querySelector('#pb [data-unreach]');
    return { w: w && (w.title || w.textContent), /* trumpas tekstas juostelėje, visas – title (Aruodo testas: kaina nebenukerpama) */ n: n && n.textContent, total: +document.querySelector('#pstrip').dataset.total };
  });
  chk(a6.w && /nepasiekiamas aukštas – trūksta laiptų/.test(a6.w) && a6.total > 0, 'A6: kainos juostelėje – „nepasiekiamas aukštas – trūksta laiptų“ (kaina lieka)', JSON.stringify(a6));
  chk(a6.n && /nepasiekiamas aukštas – trūksta laiptų/.test(a6.n), 'A6: sąmatoje – eilutė apie nepasiekiamą aukštą', JSON.stringify(a6));
  await pg.evaluate(() => N.App.setStep('plan'));

  // ---------- L10 ----------
  ids = await blank();
  const l10 = await pg.evaluate(() => { const A = N.App, p = A.p; p.rooms.push({ id: 'solo', level: 0, type: 'storage', name: 'Sandėlis', pts: N.G.rectPts(2000, 1000, 300, 300) }); A.commit(); const res = N.Slaptas.apply(p, 'solo', 'bookcase'); const r = p.rooms.find((x) => x.id === 'solo'); return { ok: res.ok, msg: res.msgs.join(' '), secret: !!(r && r.secret) }; });
  chk(!l10.ok && !l10.secret && /bent vieno paprasto kambario/.test(l10.msg), 'L10: slaptas kambarys be kaimynų – neleidžiama, paaiškinta', JSON.stringify(l10));

  // ---------- N6 ----------
  const n6 = await pg.evaluate(async () => {
    const A = N.App; A.setProject(N.newProject(), true); A.showStart(false); A.setStep('ext'); A.select(null); A.renderPanel();
    await new Promise((r) => setTimeout(r, 300));
    const card0 = !!document.querySelector('#pb .zempty[data-zempty="site"]'), w = document.querySelector('#f-sw');
    if (!w) return { card0, w: false };
    const y0 = w.getBoundingClientRect().top;
    w.focus(); w.value = '41'; document.querySelector('#f-sd').focus(); w.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 300));
    const card1 = !!document.querySelector('#pb .zempty[data-zempty="site"]'), d = document.querySelector('#f-sd');
    return { card0, card1, dy: Math.round(d.getBoundingClientRect().top - y0), focus: document.activeElement && document.activeElement.id, sw: A.p.site.w };
  });
  chk(n6.card0 && n6.card1 && n6.focus === 'f-sd' && n6.sw === 4100 && Math.abs(n6.dy) < 5, 'N6: įrašius sklypo plotį kortelė lieka, laukai nepašoka, gylis įrašomas toliau', JSON.stringify(n6));
  await pg.evaluate(() => N.App.setStep('plan'));

  // ---------- N7 ----------
  const n7 = await pg.evaluate(async () => {
    const A = N.App; A.setProject(N.newProject(), true); A.showStart(false); A.setStep('plan'); A.setLevel(0); A.plan.fit();
    await new Promise((r) => setTimeout(r, 200));
    const el = document.querySelector('#svg .site'), sv = A.plan.svg.getBoundingClientRect(), bb = el && el.getBoundingClientRect();
    const inView = bb && bb.left >= sv.left - 1 && bb.top >= sv.top - 1 && bb.right <= sv.right + 1 && bb.bottom <= sv.bottom + 1;
    A.p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(A.p); A.commit(); A.setLevel(1); A.plan.render();
    const up = document.querySelector('#svg .site-up');
    A.setLevel(0);
    return { el: !!el, inView, up: !!up };
  });
  chk(n7.el && n7.inView, 'N7: tuščiame lape visa sklypo riba matoma plane', JSON.stringify(n7));
  chk(n7.up, 'N7: 2 aukšte – blanki punktyrinė sklypo riba', JSON.stringify(n7));

  // ---------- N8 ----------
  ids = await blank();
  const n8 = await pg.evaluate(() => {
    const A = N.App; A.setTool('room'); A.select({ kind: 'room', id: A.p.rooms[1].id });
    const b = document.createElement('button'); b.dataset.settype = 'kitchen'; document.querySelector('#pb').appendChild(b); b.click(); b.remove();
    A.roomType = A.roomType || 'auto';
    A.addRoom(N.G.rectPts(0, 600, 200, 350));
    const r = A.p.rooms[A.p.rooms.length - 1]; A.setTool('select');
    return { type: r.type, name: r.name, rt: A.roomType };
  });
  chk(n8.type !== 'kitchen' && !/Virtuvė/.test(n8.name), 'N8: pakeitus tipą, naujas 2 × 3,5 m kambarys – spėjamas pagal dydį (ne „Virtuvė 3“)', JSON.stringify(n8));

  // ---------- N9 ----------
  ids = await blank();
  await pg.evaluate(() => { const A = N.App; window.__add(0, 600, 300, 300, 'storage'); A.setTool('select'); A.plan.fit(); });
  const n9r = await pg.evaluate(() => { const p = N.App.p, r = p.rooms[p.rooms.length - 1], res = N.Slaptas.apply(p, r.id, 'bookcase'); N.App.commit(); return { ok: res.ok, door: res.door }; });
  await wait(300);
  const pt = await pg.evaluate((id) => { const el = document.querySelector(`#svg .slp-door[data-id="${id}"] polygon`); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, n9r.door);
  if (pt) { await pg.mouse.click(pt.x, pt.y); await wait(400); }
  const n9 = await pg.evaluate(() => ({ sel: N.App.sel && N.App.sel.kind + ':' + N.App.sel.id, head: (document.querySelector('#pb h2, #pb h3') || {}).textContent }));
  chk(n9r.ok && pt && n9.sel === 'opening:' + n9r.door, 'N9: spustelėjus lentynos ženklą – pažymimos durys (durų skydelis)', JSON.stringify({ n9r, pt, n9 }));

  // ---------- fuzz: durys 5 m, aukštas 0,4 m ----------
  ids = await blank(); await hide();
  const fz = await pg.evaluate(() => {
    const A = N.App, p = A.p, g = N.levelGeom(p, 0), w = g.walls.find((x) => Math.abs(N.G.dist(x.a, x.b) - 600) < 5);
    const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    p.openings.push({ id: 'd5', level: 0, kind: 'door', type: 'single', x: Math.round(m[0]), y: Math.round(m[1]), w: 800, h: 210, sill: 0, hinge: 'l' }); A.commit();
    const o = p.openings.find((x) => x.id === 'd5'), t1 = document.querySelector('#toast').textContent;
    N.getLevel(p, 0).height = 40; A.commit();
    return { w: o && o.w, L: N.G.dist(w.a, w.b), t1, h: N.getLevel(p, 0).height, t2: document.querySelector('#toast').textContent };
  });
  chk((fz.w == null || fz.w <= fz.L - 20) && /per plati|nepadėtos/.test(fz.t1), 'Fuzz: 8 m durys 6 m sienoje – sumažintos, paaiškinta', JSON.stringify(fz));
  chk(fz.h >= 100 && /aukštis 0,4 m negalimas/.test(fz.t2), 'Fuzz: 0,4 m aukštas – grąžintas, paaiškinta', JSON.stringify(fz));

  chk(!errs.length, 'Konsolėje klaidų nėra', errs.slice(0, 3).join(' | '));
  console.log(`DURNI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.log('DURNI: KLAIDA – testas lūžo: ' + e.message); process.exit(1); });
