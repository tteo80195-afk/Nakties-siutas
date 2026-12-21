// Kritiko pakartotinė peržiūra (versija ef0c) – P dalis:
//  (7)  „Vidus“ / „Viduje“ – 3D kamera kambaryje akių lygyje (ne iš viršaus be stogo); „Lauke“ – atgal į vaizdą iš lauko;
//  (9)  tuščioje pradžioje (nėra kambarių) 3D įrankiai paslėpti, nubraižius pirmą kambarį – matomi;
//  (10) dešinė juosta (#pb) niekada neslenka horizontaliai (įvairios būsenos, 1280 ir 1440 px, ilgi žodžiai, lentelės, laukai);
//  (12) iškart po pirmo kambario „Nėra lango“ – švelnus pasiūlymas su „Pataisyti“, galutinėje normų patikroje – klaida;
//  (13) „1 tikrinti“ prie zonos – kiekviena eilutė paaiškinta vienu sakiniu ir turi mygtuką, vedantį ten, kur tai įvedama;
//  (14) versija – tik antraštės jungiklis (meniu „Statybininko režimas“ nebedubliuoja), paaiškinimas prie jungiklio;
//  (16) atvertas 2D langelis – namas likusios 3D dalies centre (ne po langeliu);
//  (6)  sienos skydelis – „Vidinė pusė (kambarys)“ ir „Išorinė pusė (fasadas)“, vidinei sienai – abu kambariai; N.ItemPanel dalys su side;
//  Tereriai – paaiškinimas užuominoje ir pirmą kartą paspaudus.
// Ekrano nuotraukos – docs/reports/e1/. Paleidimas: node tests/p-kritikas2.js (paskutinė eilutė „P KRITIKAS 2: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const REP = path.join(__dirname, '..', 'docs', 'reports', 'e1');
fs.mkdirSync(REP, { recursive: true });
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
const TER = 'Tereriai – statybų žaidimo pinigai: jais apmokate statybų simuliaciją; tikroji kaina – eurais juostelėje.';
const VB = 'Statybininkams: savikaina, antkainis, kaina užsakovui, savi įkainiai, PP, IFC';

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 2).join('')));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|fonts\.g|net::ERR_INTERNET/.test(m.text())) errs.push(m.text()); });
  const url = 'http://localhost:' + srv.address().port + '/';
  const wait = (ms) => pg.waitForTimeout(ms);
  const click = async (sel, ms = 600) => { await pg.click(sel); await wait(ms); };
  const shot = (n) => pg.screenshot({ path: path.join(REP, n + '.png') });
  const ready3d = () => pg.waitForFunction(() => N.App.v3 && !N.App.v3._compiling, null, { timeout: 90000 }).catch(() => {});
  await pg.goto(url);
  await pg.waitForSelector('#start .us-home .us-card', { timeout: 60000 });
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); });
  await pg.reload();
  await pg.waitForSelector('#start .us-home .us-card', { timeout: 60000 });

  /* (9) Tuščia pradžia: 3D įrankiai paslėpti */
  await click('#start [data-act="newblank"]', 1200);
  const TOOLS3D = ['#v3cam', '#v3cut', '#v3paint', '#v3mep', '#v3sun', '#v3photo', '#v3video', '#v3pano', '#v3views'];
  const vis3d = () => pg.evaluate((ids) => {
    const v = (q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    return { cls: document.body.classList.contains('p-norooms'), shown: ids.filter((q) => v(q) === true), present: ids.filter((q) => v(q) !== null), fit: v('#v3fit'), big: v('#v3big') };
  }, TOOLS3D);
  let t9 = await vis3d();
  chk(t9.cls && !t9.shown.length && t9.present.length >= 6 && t9.fit && t9.big, 'tuščia pradžia: Vaikščioti / kameros tipai, Be stogo, Dažyti, Inžinerija, saulė, foto, video paslėpti (lieka „Rodyti visą“ ir 2D langelis)', JSON.stringify(t9));
  await shot('kritikas2-tuscia');

  /* (9) + (12) Pirmas kambarys: įrankiai atsiranda; „Nėra lango“ – pasiūlymas */
  await click('#dock [data-tool="room"]', 300);
  const box = await pg.locator('#svg').boundingBox();
  await pg.mouse.move(box.x + 100, box.y + 120); await pg.mouse.down(); await pg.mouse.move(box.x + 330, box.y + 300, { steps: 8 }); await pg.mouse.up();
  await wait(1500);
  t9 = await vis3d();
  chk(!t9.cls && t9.shown.length === t9.present.length && t9.shown.includes('#v3cam') && t9.shown.includes('#v3cut'), 'nubraižius pirmą kambarį 3D įrankiai matomi', JSON.stringify(t9));
  const r12 = await pg.evaluate(() => {
    const A = N.App, r = A.selObj && A.selObj(), soft = document.querySelector('#pb .nf[data-nsoft]');
    const fin = N.Norms.check(A.p).filter((f) => f.roomId === (r && r.id) && f.code === 'light');
    const ems = [...document.querySelectorAll('#pb .nroom .nf em')].map((e) => e.textContent.trim());
    return { type: r && r.type, soft: !!soft, em: soft ? soft.querySelector('em').textContent.trim() : '', title: soft ? soft.querySelector('b').textContent.trim() : '',
      fix: soft ? !!(soft.nextElementSibling && soft.nextElementSibling.querySelector('.nfix')) : false, ems, finalSev: fin.map((f) => f.severity),
      redLive: !!document.querySelector(`#svg .nlive.e[data-id="${r && r.id}"]`), badge: (document.querySelector('#steps li[data-step="cost"] .nbad') || {}).textContent || '' };
  });
  chk(r12.soft && r12.em === 'Pasiūlymas' && /^Pridėkite langą/.test(r12.title) && r12.fix, `po pirmo kambario – „${r12.em}: ${r12.title}“ su „Pataisyti“, ne klaida`, JSON.stringify(r12));
  chk(!r12.ems.includes('Klaida') && !r12.redLive, 'kambario skydelyje ir plane – jokios raudonos „Klaida“ dėl lango', JSON.stringify(r12));
  chk(r12.finalSev.length && r12.finalSev.every((s) => s === 'klaida'), 'galutinėje patikroje (N.Norms.check, ataskaita, PDF) – vis dar klaida', JSON.stringify(r12.finalSev));
  await shot('kritikas2-pirmas-kambarys');
  await pg.evaluate(() => { N.App.setStep('cost'); N.App.normsOpen = true; N.App.renderPanel(); });
  await wait(700);
  const fin = await pg.evaluate(() => [...document.querySelectorAll('#pb .nf')].filter((x) => /Nėra lango/.test(x.textContent)).map((x) => (x.querySelector('em') || {}).textContent));
  chk(fin.length && fin.every((x) => x === 'Klaida'), 'Sąmata → Normų patikra: „Nėra lango“ – klaida (galutinė patikra)', JSON.stringify(fin));
  await pg.evaluate(() => { N.App.normsOpen = false; N.App.setStep('plan'); const r = N.App.p.rooms[0]; N.App.select({ kind: 'room', id: r.id }); });
  await wait(600);
  await click('#pb .nf[data-nsoft] + .nfx .nfix', 900);
  const after = await pg.evaluate(() => ({ soft: !!document.querySelector('#pb .nf[data-nsoft]'), wins: N.App.p.openings.filter((o) => o.kind === 'window').length }));
  chk(!after.soft && after.wins >= 1, '„Pataisyti“ prideda langą – pasiūlymas dingsta', JSON.stringify(after));

  /* (13) Zonos „tikrinti“: paaiškinimas ir mygtukas kiekvienai eilutei */
  await pg.evaluate(() => N.App.setStep('plan')); await wait(500);
  // kritika 31 A15 (2026-12-21): kol namas braižomas (1 patalpa, be lauko durų) – „tikrinti“ / klaidų ženkleliai nerodomi
  const draftZ = await pg.evaluate(() => [...document.querySelectorAll('#steps .zc,#steps .nbad')].filter((b) => b.getBoundingClientRect().width > 0).length);
  chk(draftZ === 0, 'A15: braižomame name (1 patalpa, be lauko durų) – „tikrinti“ ir klaidų ženklelių nėra', draftZ);
  // toliau – namas „baigtas“: dar viena patalpa ir lauko durys (tada skaitikliai rodomi)
  await pg.evaluate(() => { const A = N.App, r = A.p.rooms[0], b = N.G.bbox(r.pts); A.addRoom(N.G.rectPts(b.x1, b.y0, 300, 300)); const w = N.levelGeom(A.p, 0).walls.find((q) => q.ext); const L = N.G.dist(w.a, w.b); A.p.openings.push({ id: N.uid('o'), kind: 'door', type: 'ext-steel', level: 0, x: w.a[0] + (w.b[0] - w.a[0]) * 0.5, y: w.a[1] + (w.b[1] - w.a[1]) * 0.5, w: 100, h: 210, sill: 0 }); void L; A.commit(); A.setStep('plan'); }); await wait(800);
  const zcs = await pg.evaluate(() => [...document.querySelectorAll('#steps .zc')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.dataset.zc));
  const zk = zcs.find((k) => k === 'plan') || zcs[0];
  chk(!!zk, 'prie zonų yra „tikrinti“ skaitiklis', JSON.stringify(zcs));
  if (zk) {
    await click(`#steps .zc[data-zc="${zk}"]`, 700);
    const z13 = await pg.evaluate(() => [...document.querySelectorAll('#pb .zi-u')].map((x) => ({ name: (x.querySelector('b') || {}).textContent, why: (x.querySelector('.zi-why') || {}).textContent || '', go: !!x.querySelector('.row button[data-zigo], .row button[data-zfocus]') })));
    chk(z13.length >= 1 && z13.every((x) => x.why.length > 15 && x.go), `„${zk}“ tikrinti: ${z13.length} eil., kiekviena – vienas sakinys „kodėl“ ir mygtukas`, JSON.stringify(z13.slice(0, 3)));
    chk(z13.every((x) => x.why.split(/[.!?]\s/).length <= 2), 'paaiškinimas – vienas sakinys', JSON.stringify(z13.map((x) => x.why).slice(0, 3)));
    await shot('kritikas2-tikrinti');
    const go = await pg.evaluate(() => { const b = document.querySelector('#pb .zi-u button[data-zigo]'); return b ? b.dataset.zigo : null; });
    if (go) {
      await click(`#pb .zi-u button[data-zigo="${go}"]`, 700);
      const st = await pg.evaluate(() => ({ step: N.App.step, zone: N.App.zone(), tool: N.App.toolUi || N.App.plan.tool, filter: N.App.zoneFilter }));
      const [gs, gt] = go.split('|');
      const okStep = gs === 'out' ? st.zone === 'out' : st.step === gs;
      chk(okStep && !st.filter && (gt === 'select' || gs === 'out' || st.tool === gt), `mygtukas veda į vietą (${go})`, JSON.stringify(st));
    }
  }

  /* Biudžeto režimas (S2, 2026-12-21: vietoj tererių) */
  const w0 = await pg.evaluate(() => document.querySelector('#wallet').title);
  chk(/Biudžeto režimas/.test(w0) && /likutį arba viršijimą/.test(w0), 'biudžeto juostos užuomina paaiškina biudžeto režimą', w0);
  await click('#wallet', 500);
  const dlg = await pg.evaluate(() => ({ open: document.querySelector('#dlg').open, pop: !!document.querySelector('#terPop'), tx: document.querySelector('#dlg').textContent.slice(0, 200), inp: !!document.querySelector('#budIn') }));
  chk(dlg.open && !dlg.pop && dlg.inp && /Biudžetas/.test(dlg.tx), 'paspaudus – biudžeto langas su įvesties lauku (eurais)', JSON.stringify(dlg));
  await pg.fill('#budIn', '1000'); await pg.click('#dlgf button[value="ok"]'); await wait(400);
  const ov = await pg.evaluate(() => ({ lab: document.querySelector('#wallet .wl').textContent, val: document.querySelector('#bal').textContent, over: document.querySelector('#wallet').classList.contains('over') }));
  chk(/viršytas/.test(ov.lab) && /€/.test(ov.val) && ov.over, 'per mažas biudžetas – juosta rodo viršijimą (raudona)', JSON.stringify(ov));
  await click('#wallet', 500); await pg.fill('#budIn', '99999999'); await pg.click('#dlgf button[value="ok"]'); await wait(400);
  const lf = await pg.evaluate(() => ({ lab: document.querySelector('#wallet .wl').textContent, val: document.querySelector('#bal').textContent, over: document.querySelector('#wallet').classList.contains('over') }));
  chk(/likutis/.test(lf.lab) && /€/.test(lf.val) && !lf.over, 'pakankamas biudžetas – juosta rodo likutį', JSON.stringify(lf));
  await click('#wallet', 500); await pg.click('#dlgf button[value="none"]'); await wait(400);
  chk(await pg.evaluate(() => /nenustatytas/.test(document.querySelector('#bal').textContent)), 'be biudžeto – „nenustatytas“');
  await pg.keyboard.press('Escape'); await wait(300);

  /* (14) Versija – viena vieta */
  const v14 = await pg.evaluate(() => {
    const m = document.querySelector('#menu [data-m="pro"]'), q = document.querySelector('#us-ver .us-vq');
    return { dup: [...document.querySelectorAll('#menu button')].some((x) => /Statybininko režimas/.test(x.textContent)), proCls: m ? m.className : null, proTx: m ? m.textContent : null, proDisp: m ? getComputedStyle(m).display : null,
      q: !!q, qTitle: q ? q.title : '', bTitle: (document.querySelector('#us-ver [data-usver="builder"]') || {}).title || '' };
  });
  chk(!v14.dup && v14.proDisp === 'none', 'Projekto meniu nebeturi „Statybininko režimas“ (paprastoje versijoje įmonės nustatymai paslėpti)', JSON.stringify(v14));
  chk(v14.q && v14.qTitle === VB && v14.bTitle === VB, 'prie jungiklio – paaiškinimas „' + VB + '“', JSON.stringify(v14));
  await click('#us-ver .us-vq', 300);
  const hp = await pg.evaluate(() => { const d = document.querySelector('#us-vhelp'); return d ? d.textContent : null; });
  chk(hp && /savikaina, antkainis, kaina užsakovui/.test(hp) && /IFC/.test(hp), '„?“ – trumpas versijų paaiškinimas', hp);
  await pg.mouse.click(700, 500); await wait(200);
  await click('#us-ver [data-usver="builder"]', 1200);
  await click('#mbtn', 200);
  const v14b = await pg.evaluate(() => { const m = document.querySelector('#menu [data-m="pro"]'); return { disp: getComputedStyle(m).display, tx: m.textContent }; });
  await click('#menu [data-m="pro"]', 400);
  const pd = await pg.evaluate(() => ({ open: document.querySelector('#dlg').open, pon: !!document.querySelector('#dlg #d-pon'), h: (document.querySelector('#dlg h2') || {}).textContent }));
  chk(v14b.disp !== 'none' && pd.open && !pd.pon && /Įmonės duomenys/.test(pd.h), '„Statybininkams“: meniu – „Įmonės duomenys ir antkainis“ be dubliuojančio įjungimo', JSON.stringify({ v14b, pd }));
  await pg.keyboard.press('Escape'); await wait(300);
  await click('#us-ver [data-usver="simple"]', 1000);

  /* Šablonas (7, 16, 6, 10) */
  await pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await wait(1500); await ready3d(); await wait(800);
  await pg.evaluate(() => { N.App.setStep('plan'); N.App.v3.fitView(); }); await wait(900);

  /* (16) 2D langelis atvertas – namas likusios 3D dalies centre */
  const proj = () => pg.evaluate(() => {
    const v = N.App.v3, b = v._bbox(), c = new THREE.Vector3((b.x0 + b.x1) / 200, 1.4, (b.y0 + b.y1) / 200).project(v.cam);
    const R = v.renderer.domElement.getBoundingClientRect(), f = v.frame() || { dx: 0, dy: 0 };
    const cv = document.querySelector('#cv').getBoundingClientRect();
    const x = R.left + ((c.x + 1) / 2) * R.width + f.dx, y = R.top + ((1 - c.y) / 2) * R.height + f.dy;
    return { x: Math.round(x), y: Math.round(y), f: v.frame(), cv: [cv.left, cv.top, cv.right, cv.bottom].map(Math.round), v3: [R.left, R.top, R.right, R.bottom].map(Math.round), off: document.querySelector('#main').classList.contains('inoff') };
  });
  let p16 = await proj();
  const under = (q) => q.x >= q.cv[0] && q.x <= q.cv[2] && q.y >= q.cv[1] && q.y <= q.cv[3];
  chk(!p16.off && p16.f && !under(p16) && p16.x > p16.v3[0] && p16.x < p16.v3[2] && p16.y > p16.v3[1] && p16.y < p16.v3[3], `2D langelis atvertas: namo centras (${p16.x}, ${p16.y}) – laisvoje 3D dalyje, ne po langeliu`, JSON.stringify(p16));
  const pick = await pg.evaluate(() => { const v = N.App.v3, b = v._bbox(), c = new THREE.Vector3((b.x0 + b.x1) / 200, 1.4, (b.y0 + b.y1) / 200).project(v.cam), R = v.renderer.domElement.getBoundingClientRect(), f = v.frame() || { dx: 0, dy: 0 }; const h = v._ray({ clientX: R.left + ((c.x + 1) / 2) * R.width + f.dx, clientY: R.top + ((1 - c.y) / 2) * R.height + f.dy }, true); return h ? [Math.round(h.point.x * 100), Math.round(h.point.z * 100)] : null; });
  const bb = await pg.evaluate(() => { const b = N.App.v3._bbox(); return [b.x0, b.y0, b.x1, b.y1]; });
  chk(pick && pick[0] > bb[0] - 100 && pick[0] < bb[2] + 100 && pick[1] > bb[1] - 300 && pick[1] < bb[3] + 300, 'paspaudimas 3D (raycast) atitinka pastumtą vaizdą', JSON.stringify({ pick, bb }));
  await shot('kritikas2-langelis-centras');
  await click('#inFold', 700);
  p16 = await proj();
  chk(p16.off && !p16.f, 'suskleidus langelį – poslinkio nėra (vaizdas per visą 3D)', JSON.stringify(p16));
  await click('#inFold', 700);

  /* (7) Vidus – kamera kambaryje akių lygyje */
  await click('#steps [data-zone="in"]', 1500);
  const cam7 = () => pg.evaluate(() => {
    const A = N.App, v = A.v3, c = v.cam.position, x = c.x * 100, y = c.z * 100;
    const r = A.p.rooms.find((q) => q.level === A.level && !N.isOutdoor(q) && N.G.inPoly([x, y], q.pts));
    const fl = N.levelZ(A.p, A.level) / 100, dir = new THREE.Vector3(); v.cam.getWorldDirection(dir);
    return { inside: v.inside(), room: r ? r.name : null, eye: +(c.y - fl).toFixed(2), pitch: +dir.y.toFixed(2), cut: A.cutaway && v.cutaway, mode: v.mode, pressed: [...document.querySelectorAll('#v3cam [aria-pressed="true"]')].map((b) => b.dataset.cam), hint: document.querySelector('#hint').textContent, pos: [Math.round(x), Math.round(y)] };
  });
  let c7 = await cam7();
  chk(c7.inside && c7.room && c7.eye >= 1.4 && c7.eye <= 1.95 && c7.pitch > -0.5 && c7.mode === 'orbit', `„Vidus“: kamera kambaryje „${c7.room}“ akių lygyje (${c7.eye} m), žvilgsnis beveik horizontalus`, JSON.stringify(c7));
  chk(c7.cut && !c7.pressed.length && /Viduje/.test(c7.hint), '„Vidus“: tik šis aukštas be stogo, „Iš viršaus“ nepažymėtas, užuomina „Viduje …“', JSON.stringify(c7));
  await shot('kritikas2-viduje');
  // tempiant – apsidairoma vietoje (kamera nejuda iš kambario)
  const vb = await pg.locator('#v3').boundingBox();
  await pg.mouse.move(vb.x + vb.width * 0.75, vb.y + 260); await pg.mouse.down(); await pg.mouse.move(vb.x + vb.width * 0.75 + 140, vb.y + 260, { steps: 6 }); await pg.mouse.up(); await wait(400);
  const c7b = await cam7();
  chk(c7b.inside && c7b.room === c7.room && Math.hypot(c7b.pos[0] - c7.pos[0], c7b.pos[1] - c7.pos[1]) < 5, 'tempiant – apsidairoma vietoje, kamera lieka kambaryje', JSON.stringify({ a: c7.pos, b: c7b.pos }));
  // „Kur esu“ → kitas kambarys – kamera ten
  const other = await pg.evaluate((n) => { const r = N.App.p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q) && q.name !== n && N.G.area(q.pts) > 80000); return r ? { id: r.id, name: r.name } : null; }, c7.room);
  if (other) {
    await click('#whereBtn', 300); await click(`#wherePop [data-wroom="${other.id}"]`, 900);
    const c7c = await cam7();
    chk(c7c.inside && c7c.room === other.name, `„Kur esu“ → „${other.name}“: kamera persikelia į tą kambarį`, JSON.stringify(c7c));
    await pg.keyboard.press('Escape'); await wait(200);
  }
  // Lauke – atgal į vaizdą iš lauko
  await click('#whereBtn', 300); await click('#wherePop [data-wio="out"]', 1200);
  const out7 = await pg.evaluate(() => { const A = N.App, v = A.v3, c = v.cam.position, b = v._bbox(); return { inside: v.inside(), zone: A.zone(), cam: [Math.round(c.x * 100), Math.round(c.z * 100), +c.y.toFixed(1)], bb: [b.x0, b.y0, b.x1, b.y1], pressed: [...document.querySelectorAll('#v3cam [aria-pressed="true"]')].map((x) => x.dataset.cam) }; });
  const outside = out7.cam[0] < out7.bb[0] || out7.cam[0] > out7.bb[2] || out7.cam[1] < out7.bb[1] || out7.cam[1] > out7.bb[3] || out7.cam[2] > 8;
  chk(!out7.inside && out7.zone === 'out' && outside && out7.pressed[0] === 'top', '„Lauke“: kamera vėl lauke (vaizdas į namą iš lauko)', JSON.stringify(out7));
  await pg.keyboard.press('Escape'); await wait(200);
  // „Viduje“ mygtukas → vėl viduje; „Iš viršaus“ → išeina
  await click('#whereBtn', 300); await click('#wherePop [data-wio="in"]', 1200);
  c7 = await cam7();
  chk(c7.inside && c7.room, '„Kur esu“ → „Viduje“: kamera vėl kambaryje', JSON.stringify(c7));
  await pg.keyboard.press('Escape'); await wait(200);
  await click('#v3cam [data-cam="top"]', 1000);
  c7 = await cam7();
  chk(!c7.inside && c7.pressed[0] === 'top', '„Iš viršaus“ – iš kambario į vaizdą iš viršaus', JSON.stringify(c7));

  /* (6) Sienos skydelis – vidinė ir išorinė pusės */
  await pg.evaluate(() => N.App.setStep('finish')); await wait(500);
  const seen = [];
  await pg.evaluate(() => {
    window.__k2 = [];
    N.ItemPanel.register('k2-in', { kinds: ['wall'], side: 'in', title: 'Testas vidus', render: (sel) => `<button class="btn sm" data-k2="in">${sel.side}:${sel.room}</button>`, onClick(e, sel) { if (!e.target.closest('[data-k2]')) return false; window.__k2.push(sel.side + '|' + sel.room); return true; } });
    N.ItemPanel.register('k2-out', { kinds: ['wall'], side: 'out', title: 'Testas fasadas', render: (sel) => `<button class="btn sm" data-k2="out">${sel.side}</button>`, onClick(e, sel) { if (!e.target.closest('[data-k2]')) return false; window.__k2.push(sel.side + '|' + sel.room); return true; } });
    N.ItemPanel.register('k2-all', { kinds: ['wall'], title: 'Testas bendra', render: () => '<p class="mu" data-k2all="1">bendra</p>' });
  });
  const wallSel = (ext) => pg.evaluate((ext) => { const A = N.App, g = N.levelGeom(A.p, 0); const w = g.walls.filter((x) => !!x.ext === ext && (x.rooms || []).length === (ext ? 1 : 2)).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b))[0]; A.select({ kind: 'wall', key: 'k2', wall: w, level: 0 }); return (w.rooms || []).map((id) => A.p.rooms.find((r) => r.id === id).name); }, ext);
  const secs = () => pg.evaluate(() => [...document.querySelectorAll('#pb section.ip-side')].map((s) => ({ side: s.dataset.side, room: s.dataset.room || null, h: s.querySelector('h2').textContent, mp: !!s.querySelector('[data-mp-side]'), k2: (s.querySelector('[data-k2]') || {}).dataset ? (s.querySelector('[data-k2]') || {}).dataset.k2 : null, all: !!s.querySelector('[data-k2all]') })));
  const rn = await wallSel(true); await wait(600);
  let s6 = await secs();
  const sin = s6.find((x) => x.side === 'in'), sout = s6.find((x) => x.side === 'out');
  chk(s6.length === 2 && sin && sout && sin.h === `Vidinė pusė (${rn[0]})` && /^Išorinė pusė/.test(sout.h), `išorinė siena: „${sin && sin.h}“ ir „${sout && sout.h}“`, JSON.stringify(s6));
  chk(sin && sin.mp && sin.k2 === 'in' && sout && sout.k2 === 'out' && !s6.some((x) => x.all), 'dalys su side – savo pusėje (akcentinė siena – vidinėje), be side – bendroje dalyje', JSON.stringify(s6));
  const allOut = await pg.evaluate(() => !!document.querySelector('#pb [data-k2all]') && !document.querySelector('#pb section.ip-side [data-k2all]'));
  chk(allOut, 'dalis be side rodoma bendroje skydelio dalyje');
  await click('#pb section.ip-side[data-side="in"] [data-k2]', 200);
  await click('#pb section.ip-side[data-side="out"] [data-k2]', 200);
  seen.push(...await pg.evaluate(() => window.__k2));
  chk(seen.length === 2 && /^in\|r/.test(seen[0]) && seen[1] === 'out|null', 'dalies tvarkyklė gauna sel.side ir sel.room', JSON.stringify(seen));
  await shot('kritikas2-siena-puses');
  const rn2 = await wallSel(false); await wait(600);
  s6 = await secs();
  chk(s6.length === 2 && s6.every((x) => x.side === 'in' && x.room && x.k2 === 'in') && s6[0].room !== s6[1].room && s6.every((x, i) => x.h.includes(rn2[i])), `vidinė siena: abu kambariai („${rn2.join('“, „')}“)`, JSON.stringify(s6));
  const sd = await pg.evaluate(() => N.ItemPanel.sides());
  chk(sd.length === 2 && sd.every((x) => x.side === 'in' && x.room), 'N.ItemPanel.sides() – sienos pusių sąrašas', JSON.stringify(sd));
  await pg.evaluate(() => { ['k2-in', 'k2-out', 'k2-all'].forEach((k) => N.ItemPanel.unregister(k)); N.App.select(null); });

  /* (10) Dešinė juosta – be horizontalios slinkties */
  const scan = () => pg.evaluate(() => { const pb = document.getElementById('pb'); return pb.scrollWidth - pb.clientWidth; });
  const states = [
    ['planas', () => { N.App.setStep('plan'); }], ['vidus', () => { N.App.setStep('finish'); }], ['išorė stogas', () => { N.App.setStep('out'); }],
    ['išorė inžinerija', () => { N.App.setStep('out'); N.App.extTab = 'eng'; N.App.renderPanel(); }], ['aplinka', () => { N.App.setStep('site'); }], ['reljefas', () => { N.App.setStep('site'); N.App.extTab = 'relief'; N.App.renderPanel(); }],
    ['sąmata', () => { N.App.setStep('cost'); }], ['statyba', () => { N.App.setStep('build'); }], ['dokumentai', () => { N.App.setStep('docs'); }], ['normos', () => { N.App.setStep('cost'); N.App.normsOpen = true; N.App.renderPanel(); }],
    ['inžinerijos įrankis', () => { N.App.normsOpen = false; N.App.setStep('finish'); N.App.setTool('eng'); }], ['baldai', () => { N.App.setStep('finish'); N.App.setTool('furniture'); }],
    ['kambarys', () => { N.App.setStep('plan'); N.App.select({ kind: 'room', id: N.App.p.rooms.find((r) => !N.isOutdoor(r)).id }); }],
    ['langas', () => { N.App.select({ kind: 'opening', id: N.App.p.openings.find((o) => o.kind === 'window').id }); }],
    ['siena', () => { const w = N.levelGeom(N.App.p, 0).walls.find((x) => x.ext); N.App.select({ kind: 'wall', key: 'k', wall: w, level: 0 }); }],
    ['ilgi žodžiai, lentelė, laukai', () => {
      N.ItemPanel.register('k2-long', { kinds: ['room'], title: 'Ilgas', render: () => '<p>Nebeprisikiškiakopūstauti' + 'x'.repeat(80) + '</p><table class="atab"><tr>' + '<td>Priešgaisriniaiatstumaiikikaimyninių</td>'.repeat(6) + '</tr></table><input type="text" style="width:600px" aria-label="Plati"><div class="row"><button class="chip">' + 'Labai ilgas žymos pavadinimas be tarpų_'.repeat(4) + '</button></div><select style="width:520px" aria-label="Platus"><option>' + 'a'.repeat(120) + '</option></select>' });
      N.App.setStep('finish'); N.App.select({ kind: 'room', id: N.App.p.rooms.find((r) => !N.isOutdoor(r)).id });
    }],
  ];
  for (const W of [1440, 1280]) {
    await pg.setViewportSize({ width: W, height: W === 1440 ? 900 : 800 }); await wait(500);
    const bad = [];
    for (const [n, f] of states) { await pg.evaluate(f); await wait(450); const o = await scan(); if (o > 1) bad.push(n + ' +' + o + ' px'); }
    chk(!bad.length, `${W} px: dešinė juosta niekur neslenka horizontaliai (${states.length} būsenos)`, bad.join(', '));
  }
  await pg.evaluate(() => N.ItemPanel.unregister('k2-long'));
  await pg.setViewportSize({ width: 1440, height: 900 }); await wait(400);

  chk(!errs.length, 'naršyklės konsolėje klaidų nėra', errs.slice(0, 5).join(' | '));
  await b.close(); srv.close();
  console.log(`P KRITIKAS 2: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
