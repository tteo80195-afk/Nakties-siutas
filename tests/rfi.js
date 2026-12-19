// GRK-16 pastabos ir klausimai (RFI) (agentas E2). Tikrinama:
//  – pastaba per sąsają: meniu → „Pastabos ir klausimai (RFI)“ → „Pridėti pastabą plane“ → spustelėjimas ant durų → tekstas → išsaugoti;
//  – pastabos prie sienos, angos, inžinerijos taško ir vamzdžio (N.RFI.pick pagal elemento vietą) – elementą perkėlus žymeklis juda kartu;
//  – būsenos atvira → atsakyta → uždaryta su vardu ir laiku, neleistini perėjimai atmetami; Ctrl+Z pastabų nepanaikina; pastabos išlieka perkrovus;
//  – peržiūros nuoroda be paskyros: modelio keisti negalima (įrankiai užrakinti, pakeitimas atstatomas), pastabą parašyti galima,
//    pastabų failas grąžinamas autoriui ir sujungiamas be dublikatų;
//  – RFI sąrašas CSV ir PDF su nuorodomis į lapus (B-1x, PP-A-xx, fasadai B-2x, inžinerijos lapai).
// Naudojimas: node tests/rfi.js   (OUT=katalogas – CSV, PDF ir ekrano nuotraukos; numatyta docs/reports)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const OUT = process.env.OUT || path.join(__dirname, '../docs/reports');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', ttf: 'font/ttf', glb: 'model/gltf-binary', wasm: 'application/wasm', hdr: 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const res = [];
const chk = (name, ok, info) => { res.push({ name, ok: !!ok, info }); console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`); };

(async () => {
  const base = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = [];
  const watch = (P) => { P.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); P.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|Failed to load resource/.test(m.text())) errs.push(m.text()); }); };
  watch(pg);
  await pg.goto(base); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(2000);
  await pg.click('#start [data-act="templates"]'); await pg.waitForTimeout(800); // E1.3: šablonų sąrašas – per „Pradėti nuo šablono“
  await pg.click('[data-tpl="seimos-100"]'); await pg.waitForTimeout(4000);
  await pg.evaluate(() => { const A = N.App; A.p.eng = N.Eng.generate(A.p); A.commit(); A.plan.fit(); });
  await pg.waitForTimeout(600);

  /* 1. Per sąsają: pastaba ant durų */
  const door = await pg.evaluate(() => { const A = N.App, o = A.p.openings.find((x) => x.level === A.level && x.kind === 'door'); const v = A.plan.view, r = A.plan.svg.getBoundingClientRect(); return { id: o.id, sx: r.left + v.x + o.x * v.s, sy: r.top + v.y + o.y * v.s }; });
  await pg.click('#mbtn'); await pg.waitForTimeout(300);
  await pg.evaluate(() => N.UIStart && N.UIStart.setVersion('builder')); // RFI – statybininko versijos funkcija (E1.3)
  await pg.click('#menu [data-m="rfi"]'); await pg.waitForTimeout(600);
  const dlgOpen = await pg.evaluate(() => document.getElementById('dlg').open && /Pastabos ir klausimai/.test(document.getElementById('dlgf').textContent));
  await pg.click('#dlgf [data-rfi-act="place"]'); await pg.waitForTimeout(400);
  await pg.mouse.click(door.sx, door.sy); await pg.waitForTimeout(500);
  const newDlg = await pg.evaluate(() => (document.getElementById('dlgf').textContent || '').slice(0, 200));
  await pg.fill('#rfi-text', 'Kokia durų slenksčio medžiaga ir aukštis?');
  await pg.fill('#rfi-who', 'Rangovas Jonas');
  await pg.click('#dlgf button[value="ok"]'); await pg.waitForTimeout(500);
  const ui1 = await pg.evaluate((id) => { const L = N.RFI.list(N.App.p); const n = L[0]; return { n: L.length, kind: n && n.ref.kind, id: n && n.ref.id, author: n && n.author, pins: document.querySelectorAll('#cv [data-rfi], svg [data-rfi]').length, want: id }; }, door.id);
  chk('Sąsaja: meniu → RFI → „Pridėti pastabą plane“ → spustelėjimas ant durų → išsaugota', dlgOpen && ui1.n === 1 && ui1.kind === 'opening' && ui1.id === ui1.want && ui1.author === 'Rangovas Jonas' && ui1.pins >= 1, `dialogas ${dlgOpen ? 'atsidarė' : 'NE'}; naujos pastabos lange: „${newDlg.replace(/\s+/g, ' ').slice(0, 90)}…“; pastabų ${ui1.n}, elementas ${ui1.kind} ${ui1.id === ui1.want ? '(tos pačios durys)' : '(KITAS ' + ui1.id + ')'}, autorius ${ui1.author}, žymeklių plane ${ui1.pins}`);
  await pg.screenshot({ path: path.join(OUT, 'rfi-planas.png') });

  /* 2. Pastabos prie sienos, angos (lango), inžinerijos taško ir vamzdžio; elementą perkėlus – žymeklis kartu */
  const mv = await pg.evaluate(() => {
    const A = N.App, p = A.p, R = N.RFI, li = A.level;
    // sienos taškas toliau nuo angų (spustelėjus ant lango pažymimas langas)
    let room = null, wm = null;
    p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).some((r) => r.pts.some((a, e) => {
      const b2 = r.pts[(e + 1) % r.pts.length];
      return [0.25, 0.5, 0.75].some((u) => { const q = [a[0] + (b2[0] - a[0]) * u, a[1] + (b2[1] - a[1]) * u]; if (N.G.dist(a, b2) < 200 || p.openings.some((o) => o.level === li && N.G.dist([o.x, o.y], q) < (o.w || 80) / 2 + 60)) return false; room = r; wm = q; return true; });
    }));
    const win = p.openings.find((x) => x.level === li && x.kind === 'window');
    const sock = p.eng.elec.find((q) => q.level === li && q.t === 'socket');
    const pipe = p.eng.plumb.find((q) => q.level === li && q.k === 'ln' && q.pts.length >= 2 && N.G.dist(q.pts[0], q.pts[1]) > 60);
    const pm = [(pipe.pts[0][0] + pipe.pts[1][0]) / 2, (pipe.pts[0][1] + pipe.pts[1][1]) / 2];
    const picks = { wall: R.pick(p, li, wm, { eng: false }), opening: R.pick(p, li, [win.x, win.y], { eng: false }), eng: R.pick(p, li, [sock.x, sock.y], { eng: true }), pipe: R.pick(p, li, pm, { eng: true }) };
    const kinds = Object.entries(picks).map(([k, r]) => k + '→' + r.kind + (r.kind === k ? '' : '!')).join(', ');
    const notes = {};
    Object.entries(picks).forEach(([k, r]) => (notes[k] = R.add(p, r, 'Klausimas apie ' + k, 'Inžinierius Petras')));
    A.save();
    const pos0 = {}; Object.entries(notes).forEach(([k, n]) => (pos0[k] = R.anchor(p, n).pt.slice()));
    // perkėlimai
    room.pts.forEach((v) => { v[0] += 40; v[1] += 25; }); // visa patalpa (jos siena) +40/+25
    win.x += 30 * Math.sign(win.w ? 1 : 1); // langas palei sieną (x arba y – patikrinama pagal faktą)
    const winHor = Math.abs(p.openings.find((x) => x.id === win.id).y - win.y) < 1;
    sock.x += 50; sock.y += 0;
    pipe.pts.forEach((v) => { v[1] += 30; });
    A.commit();
    const pos1 = {}; Object.entries(notes).forEach(([k, n]) => (pos1[k] = R.anchor(p, n)));
    const want = { wall: [40, 25], opening: [30, 0], eng: [50, 0], pipe: [0, 30] };
    const dev = Object.keys(want).map((k) => { const d = [pos1[k].pt[0] - pos0[k][0], pos1[k].pt[1] - pos0[k][1]]; return { k, ok: pos1[k].ok && Math.abs(d[0] - want[k][0]) < 1.5 && Math.abs(d[1] - want[k][1]) < 1.5, d: d.map((v) => Math.round(v)).join('/') }; });
    const pins = [...document.querySelectorAll('#cv [data-rfi]')].length;
    const sheets = Object.fromEntries(Object.entries(notes).map(([k, n]) => [k, R.sheets(p, n).map((s) => (s.code ? s.code + ' ' : '') + s.title).join('; ')]));
    const desc = Object.fromEntries(Object.entries(notes).map(([k, n]) => [k, R.describe(p, n.ref) + ' [' + R.refId(n.ref) + ']']));
    room.pts.forEach((v) => { v[0] -= 40; v[1] -= 25; }); A.commit(); // patalpa grąžinama (ekrano nuotraukoms)
    return { kinds, dev, pins, sheets, desc, ids: Object.fromEntries(Object.entries(notes).map(([k, n]) => [k, n.id])), winHor };
  });
  chk('Pastaba prie sienos, angos, inžinerijos taško ir vamzdžio (elemento ID)', !/!/.test(mv.kinds), mv.kinds + ' · ' + Object.values(mv.desc).join(' · '));
  chk('Elementą perkėlus pastaba juda kartu (4 elementai)', mv.dev.every((x) => x.ok) && mv.pins >= 5, mv.dev.map((x) => `${x.k} Δ${x.d} cm${x.ok ? '' : ' ✗'}`).join(', ') + `; žymeklių plane ${mv.pins}`);
  chk('Nuorodos į lapus: planas B-1x ir PP-A-xx, išorinė siena – fasadas B-2x, inžinerija – elektros / vandentiekio lapas',
    /B-11/.test(mv.sheets.opening) && /PP-A-01/.test(mv.sheets.opening) && /Elektros planas/.test(mv.sheets.eng) && /Vandentiekis/.test(mv.sheets.pipe) && /B-2\d/.test(mv.sheets.wall + mv.sheets.opening),
    `siena: ${mv.sheets.wall} | langas: ${mv.sheets.opening} | rozetė: ${mv.sheets.eng} | vamzdis: ${mv.sheets.pipe}`);

  /* 3. Būsenos */
  const st = await pg.evaluate((ids) => {
    const A = N.App, p = A.p, R = N.RFI;
    const bad1 = R.close(p, ids.wall, 'X'); // atvira → uždaryta – neleidžiama
    const bad2 = R.answer(p, ids.wall, '   ', 'X'); // atsakyti be teksto – neleidžiama
    const a = R.answer(p, ids.wall, 'Siena laikanti, mūras 250 mm.', 'Konstruktorius Ona');
    const c = R.close(p, ids.wall, 'Rangovas Jonas');
    const r2 = R.answer(p, ids.eng, 'Rozetė 30 cm aukštyje.', 'Elektrikas Tomas');
    const re = R.reopen(p, ids.eng, 'Rangovas Jonas', 'Reikia 110 cm (virš stalviršio).');
    A.save();
    const n = R.list(p).find((q) => q.id === ids.wall);
    return { bad: [bad1, bad2].map((x) => !!x), state: n.state, log: n.log.map((l) => `${l.state}: ${l.who} ${new Date(l.at).toISOString().slice(11, 16)}`), eng: R.list(p).find((q) => q.id === ids.eng).state, okWho: n.log.every((l) => l.who && l.at > 1.7e12) };
  }, mv.ids);
  chk('Būsenos atvira → atsakyta → uždaryta su vardu ir laiku; neleistini perėjimai atmetami', !st.bad.some(Boolean) && st.state === 'uždaryta' && st.log.length === 3 && st.okWho && st.eng === 'atvira', st.log.join(' → ') + `; „uždaryti atvirą“ ir „atsakyti be teksto“ atmesti: ${!st.bad.some(Boolean) ? 'taip' : 'NE'}; atvertas iš naujo: ${st.eng}`);

  // kortelė: atsakymas per sąsają
  await pg.evaluate((id) => N.RFI.dialog(N.App, id), mv.ids.opening); await pg.waitForTimeout(400);
  await pg.fill('#rfi-ans', 'Palangė 85 cm, langas 3 stiklų.'); await pg.fill('#rfi-who', 'Architektė Rūta');
  await pg.click('#dlgf [data-rfi-set="atsakyta"]'); await pg.waitForTimeout(400);
  const cardTxt = await pg.evaluate(() => document.getElementById('dlgf').innerText);
  const st2 = await pg.evaluate((id) => N.RFI.list(N.App.p).find((q) => q.id === id).log.slice(-1)[0], mv.ids.opening);
  chk('Kortelėje „Atsakyti“: būsena ir kas / kada matomi', st2.state === 'atsakyta' && st2.who === 'Architektė Rūta' && /Architektė Rūta · \d{4}-\d\d-\d\d \d\d:\d\d/.test(cardTxt), `${st2.state}: ${st2.who}; kortelėje „${(cardTxt.match(/Atsakyta · Architektė Rūta · [\d\- :]+/) || ['—'])[0]}“`);
  await pg.screenshot({ path: path.join(OUT, 'rfi-kortele.png') });
  await pg.evaluate(() => N.RFI.dialog(N.App)); await pg.waitForTimeout(400);
  await pg.screenshot({ path: path.join(OUT, 'rfi-sarasas.png') });
  await pg.evaluate(() => document.getElementById('dlg').close('no'));

  /* 4. Ctrl+Z ir perkrovimas */
  const un = await pg.evaluate(() => { const A = N.App, n0 = N.RFI.list(A.p).length; A.p.rooms[0].name = 'Pervadinta'; A.commit(); A.undo(); return { n0, n1: N.RFI.list(A.p).length, name: A.p.rooms[0].name }; });
  chk('Ctrl+Z atšaukia modelio pakeitimą, bet ne pastabas', un.n1 === un.n0 && un.name !== 'Pervadinta', `pastabų prieš ${un.n0}, po atšaukimo ${un.n1}; pavadinimas atstatytas: ${un.name}`);
  await pg.waitForTimeout(1500);
  await pg.reload(); await pg.waitForTimeout(4500);
  const rl = await pg.evaluate(() => ({ n: N.App.p ? N.RFI.list(N.App.p).length : -1, states: N.App.p ? N.RFI.list(N.App.p).map((q) => q.state).join(',') : '' }));
  chk('Pastabos išsaugomos projekte (perkrovus puslapį)', rl.n === un.n0, `po perkrovimo ${rl.n} pastabos (${rl.states})`);

  /* 5. Eksportas CSV ir PDF */
  const ex = await pg.evaluate(async () => { const p = N.App.p, csv = N.RFI.csv(p), blob = await N.RFI.pdf(p); const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); return { csv, size: blob.size, pdfB64: btoa(s), last: N.RFI.lastPdf, n: N.RFI.list(p).length }; });
  fs.writeFileSync(path.join(OUT, 'rfi-sarasas.csv'), ex.csv);
  fs.writeFileSync(path.join(OUT, 'rfi-sarasas.pdf'), Buffer.from(ex.pdfB64, 'base64'));
  const csvRows = ex.csv.replace(/\r\n$/, '').split(/\r\n/);
  chk('CSV: antraštė + po eilutę pastabai, lapai, atsakė / uždarė', csvRows.length === ex.n + 1 && /^\ufeffNr\.;Būsena;Elementas;Elemento ID;Aukštas;Lapai/.test(csvRows[0]) && csvRows.slice(1).every((r) => /B-1\d/.test(r)) && /Konstruktorius Ona/.test(ex.csv) && /Rangovas Jonas/.test(ex.csv), `${csvRows.length - 1} eilučių; pvz.: ${csvRows[1].slice(0, 170)}`);
  chk('PDF: RFI sąrašas su lapų nuorodomis', ex.size > 8000 && ex.last && ex.last.rows === ex.n, `${Math.round(ex.size / 1024)} KB, lapų ${ex.last && ex.last.pages}, eilučių ${ex.last && ex.last.rows}`);

  /* 6. Peržiūros nuoroda be paskyros */
  const link = await pg.evaluate(async () => { const L = await N.RFI.viewLink(N.App.p); return L; });
  const pv = await ctx.newPage(); watch(pv);
  await pv.goto(link.url); await pv.waitForTimeout(5000);
  const v0 = await pv.evaluate(() => {
    const A = N.App, js = () => { const { _rev, updated, sim, rfi, ...r } = A.p; return JSON.stringify(r); };
    const before = js(), n0 = N.RFI.list(A.p).length;
    A.setTool('wall'); const tool = A.plan.tool;
    // tiesioginis modelio keitimas (pvz. skydelio laukas) ir commit – atstatoma
    A.p.rooms[0].pts.forEach((v) => (v[0] += 100)); A.p.name = 'Svečio pakeitimas'; A.commit();
    const after = js();
    return { view: !!A.viewOnly, locked: A.locked, tool, same: before === after, n0, banner: !!document.getElementById('rfi-banner'), name: A.p.name };
  });
  chk('Peržiūros nuoroda atidaro projektą be paskyros (peržiūros režimas)', v0.view && v0.banner && v0.n0 === ex.n, `nuoroda ${Math.round(link.bytes / 1024)} KB; režimas ${v0.view ? 'peržiūra' : 'NE'}; pastabų ${v0.n0}`);
  chk('Peržiūros režime modelio keisti negalima', v0.locked && v0.tool !== 'wall' && v0.same && v0.name !== 'Svečio pakeitimas', `įrankis „Siena“ → ${v0.tool}; patalpos perkėlimas ir pervadinimas atstatyti: ${v0.same ? 'taip' : 'NE'}`);
  // svečias prideda pastabą per sąsają (juosta „Pridėti pastabą“) ir atsako į atvirą
  const gp = await pv.evaluate(() => { const A = N.App, it = A.p.rooms.find((r) => r.level === A.level && !N.isOutdoor(r)); const c = N.G.centroid(it.pts); const v = A.plan.view, r = A.plan.svg.getBoundingClientRect(); return { sx: r.left + v.x + c[0] * v.s, sy: r.top + v.y + c[1] * v.s }; });
  await pv.click('#rfi-banner [data-rfi-act="place"]'); await pv.waitForTimeout(300);
  await pv.mouse.click(gp.sx, gp.sy); await pv.waitForTimeout(400);
  await pv.fill('#rfi-text', 'Ar galima čia įrengti židinį?'); await pv.fill('#rfi-who', 'Užsakovas Marius');
  await pv.click('#dlgf button[value="ok"]'); await pv.waitForTimeout(400);
  await pv.screenshot({ path: path.join(OUT, 'rfi-perziura.png') });
  const v1 = await pv.evaluate((id) => {
    const A = N.App, R = N.RFI;
    R.answer(A.p, id, 'Rozetės aukštis – 110 cm.', 'Užsakovas Marius'); A.save();
    const ls = JSON.parse(localStorage.getItem('nk-rfi-view-' + A.p.id) || '[]');
    const projSaved = (N.Store && N.Store.lastId && N.Store.lastId()) || null;
    return { n: R.list(A.p).length, ls: ls.length, file: R.exportJSON(A.p), last: R.list(A.p).slice(-1)[0], projSaved };
  }, mv.ids.eng);
  chk('Peržiūros režime pastabą parašyti galima (saugoma svečio naršyklėje)', v1.n === ex.n + 1 && v1.ls === v1.n && v1.last.author === 'Užsakovas Marius' && v1.last.ref.kind === 'room', `pastabų ${v1.n}, naršyklėje ${v1.ls}; nauja: ${v1.last.ref.kind}, ${v1.last.author}`);
  await pv.close();
  // autorius įkelia svečio failą: 1 nauja, 1 atnaujinta; antrą kartą – 0 / 0
  const mg = await pg.evaluate((file) => { const p = N.App.p, R = N.RFI; const r1 = R.importJSON(p, file), r2 = R.importJSON(p, file); return { r1, r2, n: R.list(p).length, eng: R.list(p).find((q) => /inžinerijos|Rozetė/.test(R.describe(p, q.ref)) && q.state === 'atsakyta') ? 'atsakyta' : '—', nrs: R.list(p).map((q) => q.nr).join(',') }; }, v1.file);
  chk('Svečio pastabų failas sujungiamas be dublikatų', mg.r1.added === 1 && mg.r1.updated === 1 && mg.r2.added === 0 && mg.r2.updated === 0 && mg.n === ex.n + 1, `pirmas įkėlimas: nauja ${mg.r1.added}, atnaujinta ${mg.r1.updated}; antras: ${mg.r2.added}/${mg.r2.updated}; iš viso ${mg.n} (Nr. ${mg.nrs})`);

  if (errs.length) console.log('KONSOLĖS KLAIDOS: ' + errs.slice(0, 4).join(' | '));
  chk('Konsolėje klaidų nėra', !errs.length, errs.length + '');
  const bad = res.filter((r) => !r.ok);
  fs.writeFileSync(path.join(OUT, 'rfi.json'), JSON.stringify({ date: new Date().toISOString(), results: res }, null, 1));
  console.log(bad.length ? `RFI: KLAIDA (${bad.length} iš ${res.length})` : `RFI OK (${res.length}/${res.length}: pastabos prie elementų ID juda kartu, būsenos su vardu ir laiku, peržiūros nuoroda be modelio keitimo, CSV ir PDF su lapais)`);
  await b.close(); srv.close();
  process.exit(bad.length ? 1 : 0);
})();
