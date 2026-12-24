// EKRANAS – plano įvedimas su kuo mažiau paspaudimų ir klaidų (Aruodo tikslas; js/ekranas-planas.js), 1440×900.
//  N.Clicks (paspaudimai / įvedimai / atšaukimai, lap); braižant grandine Tab = kampas („3“ Tab „90“ Enter), grandinė tęsiasi;
//  angos padėtis nuo kambario kampo (cm, Enter) – tiksli; kambario dalijimas viena linija (abu plotai, atšaukti);
//  sienos ilgis (stačiakampis kambarys); aukšto kopija (kambariai, pertvaros, angos tose pačiose vietose); veidrodis (du kartus = originalas);
//  dvibutis (tikslios vietos; netelpa – atšaukiama, ne perstumiama); kiekviena operacija – vienas „Atšaukti“ žingsnis, Atšaukti / Pakartoti;
//  Ctrl+Z / Ctrl+Y skydelio lauke po Enter – projekto atšaukimas (renkant – teksto);
//  Aruodo „10-dvibutis“ (FABLE-B specifikacija; kopija tests/ekranas/aruodas-10-dvibutis.json): A pusė + „Dvibutis“ = B pusė ±0 cm.
// Paleidimas: node tests/ekranas-planas.js [kadrai]   (paskutinė eilutė „EKRANAS PLANAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'planas');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const fresh = async (tpl) => { await pg.evaluate((tpl) => { N.App.newFromTemplate(tpl); N.App.setStep('plan'); N.App.select(null); }, tpl || 'seimos-100'); await pg.waitForTimeout(1500); };
  // baldai (items) nelyginami: po šablono įkėlimo jie keičiami be commit (→ P / INTERJERAS), todėl atšaukimas juos grąžina į paskutinę išsaugotą būseną
  const snapP = () => pg.evaluate(() => JSON.stringify({ r: N.App.p.rooms, w: N.App.p.walls, o: N.App.p.openings, l: N.App.p.levels }));
  await fresh();

  /* ---- 1) N.Clicks ---- */
  chk(await pg.evaluate(() => !!(N.Clicks && N.Clicks.get && N.Clicks.reset && N.Clicks.lap)), 'N.Clicks API: get / reset / lap / log');
  await pg.evaluate(() => N.Clicks.reset());
  await pg.click('#mbtn'); await pg.waitForTimeout(150); await pg.click('#mbtn'); await pg.waitForTimeout(150);
  let c1 = await pg.evaluate(() => N.Clicks.get());
  chk(c1.clicks === 2 && c1.inputs === 0 && c1.total === 2, `2 paspaudimai – clicks 2, total 2`, JSON.stringify(c1));
  await pg.evaluate(() => { const o = N.App.p.openings.find((x) => x.kind === 'window' && (x.level || 0) === 0); N.App.select({ kind: 'opening', id: o.id }); }); await pg.waitForTimeout(300);
  await pg.fill('#f-oh', '140'); await pg.press('#f-oh', 'Enter'); await pg.waitForTimeout(300);
  c1 = await pg.evaluate(() => N.Clicks.get());
  chk(c1.inputs === 1 && c1.total === 3, `laukas + Enter – inputs 1 (total 3)`, JSON.stringify(c1));
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(200);
  const lap = await pg.evaluate(() => N.Clicks.lap('pirmas'));
  chk(lap.undos === 1 && lap.d.total === 3 && lap.name === 'pirmas', `atšaukimas skaičiuojamas (undos 1); lap – skirtumas`, JSON.stringify(lap));
  chk(await pg.evaluate(() => N.Clicks.log.length >= 3 && N.Clicks.log.some((x) => x.k === 'input')), 'N.Clicks.log – įvykiai su tikslu');

  // skaitiklio juostelė (meniu) – jos mygtukai neskaičiuojami
  await pg.click('#mbtn'); await pg.waitForTimeout(200); await pg.click('#menu [data-ekm="clicks"]'); await pg.waitForTimeout(700);
  const hud = await pg.evaluate(() => { const h = document.querySelector('#ekClicks'); return h && !h.hidden ? h.textContent : null; });
  chk(hud && /paspaudimai/.test(hud), 'meniu „Paspaudimų skaitiklis“ – juostelė ekrane', hud);
  if (shots) await pg.screenshot({ path: path.join(outDir, 'po-1440x900-skaitiklis.png'), clip: { x: 800, y: 840, width: 640, height: 60 } });
  await pg.click('#ekClicks [data-ekcr]'); await pg.waitForTimeout(600);
  chk(await pg.evaluate(() => N.Clicks.get().total === 0 && /^0/.test(document.querySelector('#ekClicks').textContent)), '„Iš naujo“ – 0 (paties skaitiklio paspaudimas neskaičiuojamas)');
  await pg.click('#ekClicks [data-ekcx]'); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => document.querySelector('#ekClicks').hidden && localStorage.getItem('nk-ek-clicks') === '0'), '× – juostelė paslėpta (įsimenama)');

  /* ---- 2) braižymas grandine: Tab = kampas ---- */
  await pg.evaluate(() => { N.App.select(null); document.activeElement && document.activeElement.blur && document.activeElement.blur(); N.App.setTool('wall'); const P = N.App.plan; P.draft = { pts: [[300, 800]] }; P.cursor = [600, 800]; P.typed = ''; });
  await pg.evaluate(() => N.Clicks.reset());
  const w0 = await pg.evaluate(() => N.App.p.walls.length);
  await pg.keyboard.press('3'); await pg.keyboard.press('Tab'); await pg.keyboard.type('90'); 
  const typed = await pg.evaluate(() => N.App.plan.typed);
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  const W1 = await pg.evaluate(() => { const w = N.App.p.walls[N.App.p.walls.length - 1]; return { n: N.App.p.walls.length, a: w && w.a, b: w && w.b, draft: N.App.plan.draft && N.App.plan.draft.pts }; });
  chk(typed === '3<90' && W1.n === w0 + 1 && W1.a[0] === 300 && W1.a[1] === 800 && W1.b[0] === 300 && W1.b[1] === 500, `„3“ Tab „90“ Enter – 3 m siena 90° kampu (be pelės)`, JSON.stringify({ typed, W1 }));
  await pg.keyboard.press('2'); await pg.keyboard.press('Tab'); await pg.keyboard.type('0'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  const W2 = await pg.evaluate(() => { const w = N.App.p.walls[N.App.p.walls.length - 1]; return { n: N.App.p.walls.length, a: w.a, b: w.b }; });
  chk(W2.n === w0 + 2 && W2.a[0] === 300 && W2.a[1] === 500 && W2.b[0] === 500 && W2.b[1] === 500, `grandinė tęsiasi: „2“ Tab „0“ – nuo ankstesnio galo į dešinę`, JSON.stringify(W2));
  const cw = await pg.evaluate(() => N.Clicks.get());
  chk(cw.clicks === 0 && cw.inputs === 2, `dvi sienos – 0 paspaudimų, 2 įvedimai`, JSON.stringify(cw));
  await pg.evaluate(() => { N.App.plan.draft = null; N.App.setTool('select'); });
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(200);
  chk(await pg.evaluate((w0) => N.App.p.walls.length === w0 + 1, w0), 'Atšaukti – viena siena vienu žingsniu');
  await fresh();

  /* ---- 3) angos padėtis nuo kambario kampo ---- */
  const op = await pg.evaluate(() => {
    const p = N.App.p, E = N.EkPlanas;
    // langas su vietos abiem pusėm
    const o = p.openings.filter((x) => x.kind === 'window' && (x.level || 0) === 0).map((x) => ({ x, P: E.openingPos(x.id) })).find((z) => z.P && z.P.a > 40 && z.P.b > 40);
    N.App.select({ kind: 'opening', id: o.x.id });
    return { id: o.x.id, a: o.P.a, b: o.P.b, L: o.P.L, w: o.x.w };
  });
  await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => !!document.querySelector('#f-ekoa') && !!document.querySelector('#f-ekob')), 'angos skydelyje – „Nuo kairio / dešinio kampo, cm“');
  const before = await snapP();
  const tgt = Math.max(5, Math.min(op.a + op.b - 5, 20));
  await pg.fill('#f-ekoa', String(tgt)); await pg.press('#f-ekoa', 'Enter'); await pg.waitForTimeout(400);
  const op2 = await pg.evaluate((id) => { const P = N.EkPlanas.openingPos(id); return { a: P.a, b: P.b, L: P.L }; }, op.id);
  chk(op2.a === tgt && op2.a + op2.b + op.w === op.L, `įvesta ${tgt} cm nuo kampo – tiksliai (${op2.a} + ${op.w} + ${op2.b} = ${op.L} cm)`, JSON.stringify({ op, op2 }));
  await pg.fill('#f-ekob', '33'); await pg.press('#f-ekob', 'Enter'); await pg.waitForTimeout(400);
  const op3 = await pg.evaluate((id) => N.EkPlanas.openingPos(id).b, op.id);
  chk(op3 === 33, `nuo kito kampo – 33 cm`, op3);
  await pg.evaluate(() => { N.App.undo(); N.App.undo(); }); await pg.waitForTimeout(300);
  chk((await snapP()) === before, 'du „Atšaukti“ – anga grįžta tiksliai');

  /* ---- 4) kambario dalijimas ---- */
  const big = await pg.evaluate(() => { const r = N.App.p.rooms.filter((x) => (x.level || 0) === 0 && !N.isOutdoor(x)).sort((a, b) => N.G.absArea(b.pts) - N.G.absArea(a.pts))[0]; N.App.select({ kind: 'room', id: r.id }); const bb = N.G.bbox(r.pts); return { id: r.id, A: N.G.absArea(r.pts), w: bb.w, h: bb.h, n: N.App.p.rooms.length }; });
  await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => !!document.querySelector('#f-eksp') && document.querySelectorAll('[data-eksax]').length === 2), 'kambario skydelyje – „Padalyti kambarį“ (│ / —, atstumas)');
  const before2 = await snapP();
  await pg.fill('#f-eksp', '3,2'); await pg.press('#f-eksp', 'Enter'); await pg.waitForTimeout(500);
  const sp = await pg.evaluate((big) => { const p = N.App.p, r = p.rooms.find((x) => x.id === big.id), other = p.rooms[p.rooms.length - 1]; return { n: p.rooms.length, w1: N.G.bbox(r.pts).w, A1: N.G.absArea(r.pts), A2: N.G.absArea(other.pts), name: other.name }; }, big);
  chk(sp.n === big.n + 1 && sp.w1 === 320 && Math.abs(sp.A1 + sp.A2 - big.A) < 2, `„3,2“ Enter – du kambariai, pirmas 3,20 m pločio, plotų suma ta pati`, JSON.stringify({ big, sp }));
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  chk((await snapP()) === before2, 'vienas „Atšaukti“ – kambarys vėl vienas');
  const bad = await pg.evaluate((id) => { const n = N.App.p.rooms.length, r = N.EkPlanas.split(id, 'v', 5000); return { r, same: N.App.p.rooms.length === n }; }, big.id);
  chk(bad.r === false && bad.same, 'per didelis atstumas – nedalijama, pranešimas', JSON.stringify(bad));

  // bet kokio kampo linija (API) ir įrankis „Padalyti“ – du paspaudimai plane
  const diag = await pg.evaluate((id) => { const r = N.App.p.rooms.find((x) => x.id === id), bb = N.G.bbox(r.pts), A0 = N.G.absArea(r.pts), n = N.App.p.rooms.length; const nid = N.EkPlanas.splitLine([bb.x0 + 100, bb.y0 - 50], [bb.x1 - 100, bb.y1 + 50]); const r2 = N.App.p.rooms.find((x) => x.id === nid); const out = { ok: !!nid, n: N.App.p.rooms.length - n, sum: r2 ? N.G.absArea(r.pts) + N.G.absArea(r2.pts) - A0 : null, k: r2 ? r2.pts.length : 0 }; N.App.undo(); return out; }, big.id);
  chk(diag.ok && diag.n === 1 && Math.abs(diag.sum) < 3 && diag.k >= 3, 'įstriža linija – du kambariai, plotų suma ta pati (bet koks kampas)', JSON.stringify(diag));
  await pg.evaluate(() => { N.App.select(null); N.App.setTool('eksplit'); }); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => N.App.plan.tool === 'eksplit' && !!document.querySelector('[data-tool="eksplit"]')), 'plano įrankių juostoje – „Padalyti“');
  const scr = await pg.evaluate((id) => { const P = N.App.plan, r = N.App.p.rooms.find((x) => x.id === id), bb = N.G.bbox(r.pts), R = P.svg.getBoundingClientRect(); const S = (w) => [R.left + P.view.x + w[0] * P.view.s, R.top + P.view.y + w[1] * P.view.s]; const x = bb.x0 + Math.round(bb.w / 2); return { a: S([x, bb.y0 + 30]), b: S([x, bb.y1 - 30]), n: N.App.p.rooms.length, ok: R.width > 50 }; }, big.id);
  await pg.evaluate(() => N.Clicks.reset());
  await pg.mouse.click(scr.a[0], scr.a[1]); await pg.waitForTimeout(150); await pg.mouse.click(scr.b[0], scr.b[1]); await pg.waitForTimeout(500);
  const tl = await pg.evaluate(() => ({ n: N.App.p.rooms.length, c: N.Clicks.get().clicks }));
  chk(scr.ok && tl.n === scr.n + 1 && tl.c === 2, `„Padalyti“ – du paspaudimai plane: kambarys padalytas (${tl.c} paspaudimai)`, JSON.stringify({ scr, tl }));
  if (shots) await pg.screenshot({ path: path.join(outDir, 'po-1440x900-padalyti.png') });
  await pg.evaluate(() => { N.App.undo(); N.App.setTool('select'); }); await pg.waitForTimeout(300);

  // L formos kambarys dalijamas ties vidiniu kampu (linija eina per viršūnes) – du stačiakampiai
  const Ls = await pg.evaluate(() => { const L = [[0, 0], [600, 0], [600, 300], [300, 300], [300, 600], [0, 600]], r = N.EkPlanas.splitPoly(L, 'v', 300); const r2 = N.EkPlanas.splitByLine(L, [300, -100], [300, 900]); return { r, r2 }; });
  const rectOK = (q) => q && q.length === 4 && q.every((a, i) => { const b = q[(i + 1) % 4]; return a[0] === b[0] || a[1] === b[1]; });
  chk(Ls.r && rectOK(Ls.r[0]) && rectOK(Ls.r[1]) && Ls.r2 && rectOK(Ls.r2[0]) && rectOK(Ls.r2[1]), 'L formos kambarys ties vidiniu kampu – du stačiakampiai (skaičiais ir linija)', JSON.stringify(Ls));

  /* ---- 4b) vidaus matmenys (tarp sienų) ---- */
  const inr = await pg.evaluate(() => {
    const p = N.App.p, D = N.Core.derive(p);
    return p.rooms.filter((r) => (r.level || 0) === 0 && !N.isOutdoor(r) && N.App.rectRoom(r)).map((r) => { const I = N.EkPlanas.innerSize(r.id); return { id: r.id, n: r.name, w: I.w, h: I.h, A: I.w * I.h / 1e4, D: D.rooms[r.id] ? D.rooms[r.id].area : null }; });
  });
  const bad2 = inr.filter((x) => x.D == null || Math.abs(x.A - x.D) > 0.05);
  chk(inr.length >= 4 && !bad2.length, `vidaus matmenys × = P naudingasis plotas (${inr.length} kambariai, ±0,05 m²)`, JSON.stringify(bad2.length ? bad2 : inr.slice(0, 3)));
  const r0 = inr.find((x) => x.w >= 250) || inr[0];
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), r0.id); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => !!document.querySelector('#f-ekiw') && !!document.querySelector('#f-ekih')), 'kambario skydelyje – „Plotis / Ilgis tarp sienų, m“');
  const want = r0.w - 15;
  await pg.fill('#f-ekiw', (want / 100).toFixed(2).replace('.', ',')); await pg.press('#f-ekiw', 'Enter'); await pg.waitForTimeout(500);
  const in2 = await pg.evaluate((id) => N.EkPlanas.innerSize(id), r0.id);
  chk(in2.w === want, `„${(want / 100).toFixed(2).replace('.', ',')}“ Enter – vidaus plotis tiksliai ${in2.w} cm (ašinis + pusės sienų)`, JSON.stringify({ r0, in2 }));
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  chk(await pg.evaluate((r0) => N.EkPlanas.innerSize(r0.id).w === r0.w, r0), 'Atšaukti – plotis grįžta');

  /* ---- 5) sienos ilgis ---- */
  const wl = await pg.evaluate(() => {
    const p = N.App.p, g = N.levelGeom(p, 0), A = N.App;
    const w = g.walls.find((x) => { const r = N.EkPlanas.wallRoom(p, x); return r && Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) >= 250; });
    if (!w) return null;
    const r = N.EkPlanas.wallRoom(p, w), bb = N.G.bbox(r.pts), hz = Math.abs(w.b[0] - w.a[0]) >= Math.abs(w.b[1] - w.a[1]);
    A.select({ kind: 'wall', key: N.wallKey(w), wall: w });
    return { rid: r.id, w0: hz ? bb.w : bb.h, hz };
  });
  await pg.waitForTimeout(300);
  if (wl) {
    chk(await pg.evaluate(() => !!document.querySelector('#f-ekwl')), 'sienos skydelyje – „Ilgis (ašimi), m – keičia kambario dydį“');
    const nv = (wl.w0 - 20) / 100;
    await pg.fill('#f-ekwl', String(nv).replace('.', ',')); await pg.press('#f-ekwl', 'Enter'); await pg.waitForTimeout(500);
    const w2 = await pg.evaluate((wl) => { const b = N.G.bbox(N.App.p.rooms.find((x) => x.id === wl.rid).pts); return wl.hz ? b.w : b.h; }, wl);
    chk(w2 === wl.w0 - 20, `sienos ilgis ${String(nv).replace('.', ',')} m Enter – kambario kraštinė ${w2} cm`, JSON.stringify({ wl, w2 }));
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  } else chk(false, 'sienos ilgis – nerasta stačiakampio kambario siena');

  // pertvara: ilgis ir kampas skaičiais
  const fw = await pg.evaluate(() => { const p = N.App.p; p.walls.push({ id: 'wtest', level: 0, a: [300, 800], b: [500, 800], t: 10, kind: 'wall' }); N.App.commit(); const ok = p.walls.some((w) => w.id === 'wtest'); if (ok) N.App.select({ kind: 'fwall', id: 'wtest' }); return ok; });
  await pg.waitForTimeout(300);
  if (fw) {
    await pg.fill('#ui-len', '1,5'); await pg.press('#ui-len', 'Enter'); await pg.waitForTimeout(300); // ilgis – P laukas
    await pg.evaluate(() => N.App.select({ kind: 'fwall', id: 'wtest' })); await pg.waitForTimeout(200);
    await pg.fill('#f-ekwa', '90'); await pg.press('#f-ekwa', 'Enter'); await pg.waitForTimeout(300);
    const fw2 = await pg.evaluate(() => { const w = N.App.p.walls.find((x) => x.id === 'wtest'); return w ? [w.a, w.b] : null; });
    chk(fw2 && fw2[0][0] === 300 && fw2[0][1] === 800 && fw2[1][0] === 300 && fw2[1][1] === 650, 'pertvara: ilgis „1,5“ (P) ir kampas „90“ Enter (EKRANAS) – tiksliai (300,800 → 300,650)', JSON.stringify(fw2));
    await pg.evaluate(() => { N.App.undo(); N.App.undo(); N.App.undo(); }); await pg.waitForTimeout(300);
  } else chk(false, 'pertvara nesukurta (testo paruošimas)');

  /* ---- 6) aukšto kopija ---- */
  await pg.evaluate(() => N.App.select(null)); await pg.waitForTimeout(400);
  chk(await pg.evaluate(() => !!document.querySelector('#pb .ek-lv [data-eklv="copy"]') && !!document.querySelector('#pb [data-eklv="mirror"]') && !!document.querySelector('#pb [data-eklv="twin"]')), 'aukšto skydelyje – „Kopijuoti aukštą aukštyn“, „Veidrodis“, „Dvibutis“');
  const before3 = await snapP();
  await pg.evaluate(() => N.Clicks.reset());
  await pg.click('#pb [data-eklv="copy"]'); await pg.waitForTimeout(800);
  const cp = await pg.evaluate(() => {
    const p = N.App.p, top = Math.max(...p.levels.map((l) => l.idx));
    const key = (r) => JSON.stringify(r.pts) + r.type;
    const lo = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).map(key).sort(), hi = p.rooms.filter((r) => r.level === top).map(key).sort();
    const ol = p.openings.filter((o) => (o.level || 0) === 0).map((o) => o.x + ',' + o.y).sort(), oh = p.openings.filter((o) => o.level === top).map((o) => o.x + ',' + o.y).sort();
    return { top, lv: N.App.level, same: JSON.stringify(lo) === JSON.stringify(hi), n: hi.length, open: JSON.stringify(ol) === JSON.stringify(oh), no: oh.length, h: N.getLevel(p, top).height === N.getLevel(p, 0).height, kinds: [...new Set(p.openings.filter((o) => o.level === top).map((o) => o.kind))].join(',') };
  });
  chk(cp.top === 1 && cp.lv === 1 && cp.same && cp.n >= 5 && cp.h, `vienu paspaudimu – 2 aukštas: ${cp.n} kambariai tose pačiose vietose, tas pats lubų aukštis`, JSON.stringify(cp));
  chk(cp.open && cp.no > 5, `angos tose pačiose vietose (${cp.no}; lauko durys – langai: ${cp.kinds})`, JSON.stringify(cp));
  chk(await pg.evaluate(() => N.Clicks.get().clicks === 1), 'aukšto kopija – 1 paspaudimas');
  if (shots) { await pg.screenshot({ path: path.join(outDir, 'po-1440x900-aukstas.png') }); }
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
  chk((await snapP()) === before3, 'vienas „Atšaukti“ – kopija pašalinta, aukštai kaip buvo');
  await pg.evaluate(() => N.App.redo()); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => N.App.p.levels.length === 2), '„Pakartoti“ – kopija vėl yra');
  await fresh();

  // „+ aukštas“ dialoge – trečias pasirinkimas „Kopijuoti visą aukštą“
  await fresh();
  const before6 = await snapP();
  await pg.click('#addUp'); await pg.waitForTimeout(500);
  const hasCh = await pg.evaluate(() => !!document.querySelector('#dlg[open] button[value="ekfull"]') && !!document.querySelector('#dlg[open] button[value="copy"]'));
  chk(hasCh, '„+ aukštas“ dialoge – „Kopijuoti visą aukštą (sienos, durys, langai)“ šalia „Kopijuoti kontūrą“');
  if (hasCh) {
    if (shots) await pg.screenshot({ path: path.join(outDir, 'po-1440x900-aukstas-dialogas.png') });
    await pg.click('#dlg button[value="ekfull"]'); await pg.waitForTimeout(900);
    const ad = await pg.evaluate(() => { const p = N.App.p, key = (r) => JSON.stringify(r.pts) + r.type, lo = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).map(key).sort(), hi = p.rooms.filter((r) => r.level === 1).map(key).sort(); return { lv: N.App.level, same: JSON.stringify(lo) === JSON.stringify(hi), n: hi.length, o: p.openings.filter((o) => o.level === 1).length }; });
    chk(ad.lv === 1 && ad.same && ad.n >= 5 && ad.o > 5, `„+ aukštas“ → „Kopijuoti visą aukštą“ – ${ad.n} kambariai, ${ad.o} angos`, JSON.stringify(ad));
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(500);
    chk((await snapP()) === before6, 'vienas „Atšaukti“ – aukštas ir kopija pašalinti kartu');
  }

  /* ---- 7) veidrodis ---- */
  await pg.evaluate(() => N.App.select(null)); await pg.waitForTimeout(400);
  const before4 = await snapP();
  await pg.click('#pb [data-eklv="mirror"]'); await pg.waitForTimeout(500);
  const mr = await pg.evaluate(() => { const p = N.App.p, rs = p.rooms.filter((r) => !N.isOutdoor(r)); let x0 = 1e9, x1 = -1e9; rs.forEach((r) => r.pts.forEach((v) => { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); })); return { x0, x1, ccw: rs.every((r) => N.G.area(r.pts) * N.G.area(rs[0].pts) > 0) }; });
  chk(mr.ccw, 'veidrodis – kambariai apversti, daugiakampių kryptis teisinga', JSON.stringify(mr));
  if (shots) await pg.screenshot({ path: path.join(outDir, 'po-1440x900-veidrodis.png') });
  await pg.click('#pb [data-eklv="mirror"]'); await pg.waitForTimeout(500);
  chk((await snapP()) === before4, 'veidrodis du kartus – tiksliai originalas');
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  chk((await snapP()) !== before4, '„Atšaukti“ – vienas žingsnis (apverstas)');
  await fresh();

  /* ---- 8) dvibutis ---- */
  await pg.evaluate(() => N.App.select(null)); await pg.waitForTimeout(400);
  const before5 = await snapP();
  await pg.click('#pb [data-eklv="twin"]'); await pg.waitForTimeout(600);
  chk((await snapP()) === before5, 'dvibutis netelpa sklype – projektas nepakeistas (ne perstumti kambariai)');
  chk(await pg.evaluate(() => /netelpa sklype/.test((document.querySelector('#toast') || {}).textContent || '')), 'pranešimas: netelpa sklype, kiek reikia pločio');
  await pg.evaluate(() => { N.App.p.site.w = 7000; N.App.commit(); N.App.select(null); }); await pg.waitForTimeout(500);
  const tw = await pg.evaluate(() => {
    const p = N.App.p, rs = p.rooms.filter((r) => !N.isOutdoor(r)), bb = (r) => N.G.bbox(r.pts);
    const X = Math.max(...rs.map((r) => bb(r).x1)), exp = rs.map((r) => { const q = bb(r); return [2 * X - q.x1, q.y0, 2 * X - q.x0, q.y1].join(','); }).sort();
    const ids = new Set(p.rooms.map((r) => r.id)), ok = N.EkPlanas.twin();
    const got = N.App.p.rooms.filter((r) => !ids.has(r.id)).map((r) => { const q = bb(r); return [q.x0, q.y0, q.x1, q.y1].join(','); }).sort();
    const shared = N.App.p.openings.filter((o) => !ids.has(o.id) && Math.abs(o.x - X) < 20).length;
    return { ok, n: got.length, exact: JSON.stringify(got) === JSON.stringify(exp), shared };
  });
  chk(tw.ok && tw.n >= 5 && tw.exact && tw.shared === 0, `dvibutis – ${tw.n} kambariai tiksliai veidrodinėse vietose, ant bendros sienos angų nėra`, JSON.stringify(tw));
  if (shots) { await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(outDir, 'po-1440x900-dvibutis.png') }); }
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => N.App.p.rooms.filter((r) => !N.isOutdoor(r)).length < 12), 'vienas „Atšaukti“ – antra pusė pašalinta');

  /* ---- 9) Ctrl+Z / Ctrl+Y skydelio lauke ---- */
  await fresh();
  await pg.evaluate(() => { const o = N.App.p.openings.find((x) => x.kind === 'window' && (x.level || 0) === 0); window._oid = o.id; N.App.select({ kind: 'opening', id: o.id }); }); await pg.waitForTimeout(300);
  const h0 = await pg.evaluate(() => N.App.p.openings.find((x) => x.id === window._oid).h);
  await pg.fill('#f-oh', String(h0 - 10)); await pg.press('#f-oh', 'Enter'); await pg.waitForTimeout(300);
  const inF = await pg.evaluate(() => document.activeElement && document.activeElement.id);
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(300);
  chk(inF === 'f-oh' && await pg.evaluate((h0) => N.App.p.openings.find((x) => x.id === window._oid).h === h0, h0), 'įvedus Enter, žymeklis lauke – Ctrl+Z atšaukia namo pakeitimą (ne tik tekstą)', inF);
  await pg.keyboard.press('Control+y'); await pg.waitForTimeout(300);
  chk(await pg.evaluate((h0) => N.App.p.openings.find((x) => x.id === window._oid).h === h0 - 10, h0), 'Ctrl+Y – pakartoja');
  await pg.evaluate(() => N.App.select({ kind: 'opening', id: window._oid })); await pg.waitForTimeout(300);
  await pg.click('#f-oh'); await pg.keyboard.press('End'); await pg.keyboard.type('5');
  const hT = await pg.evaluate(() => N.App.p.openings.find((x) => x.id === window._oid).h);
  await pg.keyboard.press('Control+z'); await pg.waitForTimeout(200);
  chk(hT === h0 - 10 && await pg.evaluate((v) => N.App.p.openings.find((x) => x.id === window._oid).h === v, hT), 'renkant tekstą Ctrl+Z – tik teksto atšaukimas (namas nekeičiamas)');
  await pg.keyboard.press('Escape');

  {
  /* ---- 9b) savas angos dydis įrankyje ---- */
  await fresh();
  await pg.click('#dock [data-tool="window"]'); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => !!document.querySelector('#pb .ek-cu #f-ekcw')), 'lango įrankyje – „Savas lango dydis“ (plotis, aukštis, palangė)');
  await pg.fill('#f-ekcw', '140'); await pg.press('#f-ekcw', 'Enter'); await pg.waitForTimeout(150);
  await pg.fill('#f-ekch', '160'); await pg.press('#f-ekch', 'Enter'); await pg.waitForTimeout(150);
  await pg.fill('#f-ekcs', '85'); await pg.press('#f-ekcs', 'Enter'); await pg.waitForTimeout(200);
  chk(await pg.evaluate(() => JSON.stringify(N.EkPlanas.custom('window')) === JSON.stringify({ w: 140, h: 160, sill: 85 }) && document.querySelector('#pb .ek-cu.on') !== null), 'savas dydis įjungtas: 140 × 160, palangė 85');
  const wins = await pg.evaluate(() => { const g = N.levelGeom(N.App.p, 0), occ = N.App.p.openings.filter((o) => (o.level || 0) === 0).map((o) => [o.x, o.y]), out = []; g.walls.filter((w) => w.ext).forEach((w) => { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); for (let d = 120; d < L - 120 && out.length < 3; d += 20) { const q = [Math.round(w.a[0] + (w.b[0] - w.a[0]) * d / L), Math.round(w.a[1] + (w.b[1] - w.a[1]) * d / L)]; if (occ.concat(out).every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 240)) out.push(q); } }); return out; });
  const n0 = await pg.evaluate(() => N.App.p.openings.length);
  await pg.evaluate(() => N.Clicks.reset());
  for (const q of wins) { const S = await pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, q); await pg.mouse.click(S[0], S[1]); await pg.waitForTimeout(400); }
  const cw = await pg.evaluate((n0) => { const nw = N.App.p.openings.slice(n0); return { n: nw.length, sizes: nw.map((o) => o.kind + ' ' + o.w + '×' + o.h + '/' + o.sill), c: N.Clicks.get().clicks, tool: N.App.plan.tool }; }, n0);
  chk(cw.n === wins.length && cw.n >= 2 && cw.sizes.every((x) => x === 'window 140×160/85') && cw.c === wins.length, `${cw.n} langai – po vieną paspaudimą, visi 140 × 160 / 85`, JSON.stringify({ wins, cw }));
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(300);
  chk(await pg.evaluate(([n0, k]) => N.App.p.openings.length === n0 + k - 1, [n0, cw.n]), 'vienas „Atšaukti“ – pašalinamas tik paskutinis langas');
  chk(await pg.evaluate(() => JSON.stringify(N.WIN_PRESETS).indexOf('"w":140,"h":160,"sill":85') < 0), 'P ruošiniai nepakeisti (laikinas pakeitimas grąžinamas)');
  await pg.click('#pb [data-wp="0"]').catch(() => {}); await pg.waitForTimeout(200);
  chk(await pg.evaluate(() => N.EkPlanas.custom('window') === null), 'pasirinkus P ruošinį – savas dydis išjungiamas');
  // durys
  await pg.click('#dock [data-tool="door"]'); await pg.waitForTimeout(300);
  await pg.fill('#f-ekcw', '100'); await pg.press('#f-ekcw', 'Enter'); await pg.waitForTimeout(150);
  await pg.fill('#f-ekch', '220'); await pg.press('#f-ekch', 'Enter'); await pg.waitForTimeout(200);
  const dq = await pg.evaluate(() => { const g = N.levelGeom(N.App.p, 0), w = g.walls.find((x) => !x.ext && Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) > 400); const occ = N.App.p.openings.filter((o) => (o.level || 0) === 0); for (let t = 0.2; t < 0.85; t += 0.05) { const q = [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t]; if (occ.every((o) => Math.hypot(o.x - q[0], o.y - q[1]) > 200)) return q.map(Math.round); } return null; });
  const n1 = await pg.evaluate(() => N.App.p.openings.length);
  if (dq) { const S = await pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, dq); await pg.mouse.click(S[0], S[1]); await pg.waitForTimeout(400); }
  const dd = await pg.evaluate((n1) => { const o = N.App.p.openings[n1]; return o ? o.kind + ' ' + o.w + '×' + o.h : null; }, n1);
  chk(dd === 'door 100×220', `durys su savu dydžiu – ${dd}`, JSON.stringify({ dq, dd }));
  chk(await pg.evaluate(() => Object.values(N.DOOR_TYPES).every((d) => !(d.w === 100 && d.h === 220))), 'P durų tipai nepakeisti');
  await pg.evaluate(() => { N.EkPlanas.custom('door', null); N.App.setTool('select'); });

  }

  /* ---- 9b2) savas dydis vienu lauku „140×160/85“ ir neseniai naudoti dydžiai ---- */
  {
    await fresh();
    await pg.click('#dock [data-tool="window"]'); await pg.waitForTimeout(300);
    await pg.evaluate(() => N.Clicks.reset());
    await pg.fill('#f-ekcsz', '140×160/85'); await pg.press('#f-ekcsz', 'Enter'); await pg.waitForTimeout(200);
    const a1 = await pg.evaluate(() => ({ cu: N.EkPlanas.custom('window'), c: N.Clicks.get() }));
    chk(JSON.stringify(a1.cu) === JSON.stringify({ w: 140, h: 160, sill: 85 }) && a1.c.inputs === 1, '„140×160/85“ Enter – plotis, aukštis ir palangė vienu įvedimu', JSON.stringify(a1));
    { // panaudojamas – padedamas langas (tik panaudoti dydžiai patenka į „Neseniai“)
      const q = await pg.evaluate(() => { const g = N.levelGeom(N.App.p, 0), occ = N.App.p.openings.filter((o) => (o.level || 0) === 0).map((o) => [o.x, o.y]); for (const w of g.walls.filter((x) => x.ext)) { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); for (let d = 120; d < L - 120; d += 20) { const q = [Math.round(w.a[0] + (w.b[0] - w.a[0]) * d / L), Math.round(w.a[1] + (w.b[1] - w.a[1]) * d / L)]; if (occ.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 260)) return q; } } return null; });
      const S = await pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, q);
      await pg.mouse.click(S[0], S[1]); await pg.waitForTimeout(400);
    }
    await pg.fill('#f-ekcsz', '120x150/90'); await pg.press('#f-ekcsz', 'Enter'); await pg.waitForTimeout(200);
    const RC = await pg.evaluate(() => { const c = N.EkPlanas.custom('window'), r = [...document.querySelectorAll('#pb .ek-crec [data-ekcrec]')].map((b) => ({ t: b.textContent, k: b.dataset.ekcreck })); return { c, r, st0: (N.WIN_PRESETS[N.App.winPreset] || N.WIN_PRESETS[1]).style }; });
    chk(RC.c.w === 120 && RC.c.h === 150 && RC.c.sill === 90 && RC.r.length === 1 && /140×160\/85$/.test(RC.r[0].t) && RC.r[0].k === RC.st0 + '|140|160|85', 'kitas dydis „120x150/90“; „Neseniai:“ – tik panaudotas: tipas + 140×160/85', JSON.stringify(RC));
    // kitas lango tipas, tada „Neseniai“ – grąžina ir tipą, ir dydį vienu paspaudimu
    const other = await pg.evaluate((st0) => N.WIN_PRESETS.findIndex((x) => x.style !== st0), RC.st0);
    if (other >= 0) { await pg.click(`#pb [data-wp="${other}"]`); await pg.waitForTimeout(250); }
    await pg.evaluate(() => N.Clicks.reset());
    await pg.click('#pb .ek-crec [data-ekcrec="0"]'); await pg.waitForTimeout(300);
    const a3 = await pg.evaluate(() => ({ cu: N.EkPlanas.custom('window'), c: N.Clicks.get().total, st: (N.WIN_PRESETS[N.App.winPreset] || {}).style }));
    chk(a3.cu.w === 140 && a3.cu.h === 160 && a3.cu.sill === 85 && a3.c === 1 && a3.st === RC.st0, 'grįžti prie to paties tipo ir 140×160/85 – 1 paspaudimas', JSON.stringify(a3));
    const ps = await pg.evaluate(() => [N.EkPlanas.parseSize('90', false), N.EkPlanas.parseSize('90*210', false), N.EkPlanas.parseSize(' 240 × 150 / 0 ', true), N.EkPlanas.parseSize('abc', true), N.EkPlanas.parseSize('240×60/300', true)]);
    chk(JSON.stringify(ps) === JSON.stringify([{ w: 90, h: null, sill: null }, { w: 90, h: 210, sill: null }, { w: 240, h: 150, sill: 0 }, null, { w: 240, h: 60, sill: 300 }]), 'formatai: „90“, „90*210“, „240 × 150 / 0“, viršlangis „240×60/300“; netinkamas – atmetamas', JSON.stringify(ps));
    if (shots) await pg.screenshot({ path: path.join(outDir, 'po-1440x900-savas-dydis.png'), clip: { x: 1060, y: 150, width: 380, height: 420 } });
    await pg.evaluate(() => { N.EkPlanas.custom('window', null); N.App.setTool('select'); });
  }

  /* ---- 9c) įrankio parinktys lieka matomos; „+ aukštas“ įsimena ---- */
  {
    await fresh();
    await pg.click('#dock [data-tool="window"]'); await pg.waitForTimeout(300);
    const spots = await pg.evaluate(() => { const g = N.levelGeom(N.App.p, 0), occ = N.App.p.openings.filter((o) => (o.level || 0) === 0).map((o) => [o.x, o.y]), out = []; g.walls.filter((w) => w.ext).forEach((w) => { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); for (let d = 120; d < L - 120 && out.length < 2; d += 20) { const q = [Math.round(w.a[0] + (w.b[0] - w.a[0]) * d / L), Math.round(w.a[1] + (w.b[1] - w.a[1]) * d / L)]; if (occ.concat(out).every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 260)) out.push(q); } }); return out; });
    const S0 = await pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, spots[0]);
    await pg.mouse.click(S0[0], S0[1]); await pg.waitForTimeout(500);
    const T1 = await pg.evaluate(() => ({ tool: N.App.plan.tool, sel: (N.App.sel || {}).kind, tp: !!document.querySelector('#pb .ek-tp [data-wp]'), ow: !!document.querySelector('#pb #f-ow'), vis: (() => { const b = document.querySelector('#pb .ek-tp [data-wp="0"]'); return !!(b && b.offsetParent); })() }));
    chk(T1.tool === 'window' && T1.sel === 'opening' && T1.tp && T1.vis && T1.ow, 'padėjus langą – lango ruošiniai matomi (kitam langui) ir naujo lango laukai', JSON.stringify(T1));
    if (shots) await pg.screenshot({ path: path.join(outDir, 'po-1440x900-irankis-lieka.png') });
    await pg.evaluate(() => N.Clicks.reset());
    await pg.click('#pb .ek-tp [data-wp="0"]'); await pg.waitForTimeout(250);
    const S1 = await pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, spots[1]);
    await pg.mouse.click(S1[0], S1[1]); await pg.waitForTimeout(500);
    const T2 = await pg.evaluate(() => { const o = N.App.p.openings[N.App.p.openings.length - 1], pr = N.WIN_PRESETS[0]; return { c: N.Clicks.get().clicks, w: o.w, h: o.h, pw: pr.w, ph: pr.h, tool: N.App.plan.tool }; });
    chk(T2.c === 2 && T2.w === T2.pw && T2.h === T2.ph && T2.tool === 'window', 'kitas ruošinys + kitas langas – 2 paspaudimai (be įrankio perjungimo ir Esc)', JSON.stringify(T2));
    // vienas Esc: baigia lango įrankį ir atžymi ką tik padėtą langą
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => N.App.plan.tool === 'select' && !N.App.sel), 'vienas Esc – baigia įrankį ir atžymi ką tik padėtą langą (mažoji juosta nelieka)');
    await pg.click('#dock [data-tool="window"]'); await pg.waitForTimeout(250);
    // kambario įrankis: tipo mygtukai lieka po nubraižymo
    await pg.evaluate(() => { N.App.setTool('room'); const P = N.App.plan; P.cursor = [200, 1500]; }); await pg.waitForTimeout(200);
    await pg.keyboard.type('4x3'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
    const T3 = await pg.evaluate(() => ({ sel: (N.App.sel || {}).kind, tool: N.App.plan.tool, rt: !!document.querySelector('#pb .ek-tp [data-rt]'), st: !!document.querySelector('#pb [data-settype]') }));
    chk(T3.sel === 'room' && T3.tool === 'room' && T3.rt && T3.st, 'nubraižius kambarį – kitam kambariui tipo mygtukai ir šio kambario tipas matomi', JSON.stringify(T3));
    await pg.evaluate(() => N.App.setTool('select')); await pg.keyboard.press('Escape');
    // „+ aukštas“ – prisiminti pasirinkimą
    await fresh();
    await pg.evaluate(() => localStorage.removeItem('nk-ek-addlevel'));
    await pg.click('#addUp'); await pg.waitForTimeout(500);
    chk(await pg.evaluate(() => !!document.querySelector('#dlg[open] [data-eklvmem]')), '„+ aukštas“ dialoge – „Prisiminti pasirinkimą“');
    chk(await pg.isChecked('#dlg [data-eklvmem]'), '„Prisiminti pasirinkimą“ – numatytai pažymėta');
    await pg.click('#dlg button[value="copy"]'); await pg.waitForTimeout(900);
    const m1 = await pg.evaluate(() => ({ mem: localStorage.getItem('nk-ek-addlevel'), lv: N.App.p.levels.length }));
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(500);
    await pg.evaluate(() => N.Clicks.reset());
    await pg.click('#addUp'); await pg.waitForTimeout(1200);
    const m2 = await pg.evaluate(() => ({ open: !!document.querySelector('#dlg[open]'), lv: N.App.p.levels.length, r1: N.App.p.rooms.filter((r) => r.level === 1).length, c: N.Clicks.get().clicks }));
    chk(m1.mem === 'copy' && m1.lv === 2 && !m2.open && m2.lv === 2 && m2.r1 >= 1 && m2.c === 1, 'įsimintas „Kopijuoti kontūrą“ – kitas „+ aukštas“ be klausimo (1 paspaudimas)', JSON.stringify({ m1, m2 }));
    await pg.evaluate(() => { N.App.undo(); N.App.select(null); }); await pg.waitForTimeout(500);
    const fg = await pg.evaluate(() => !!document.querySelector('#pb [data-eklv="forget"]'));
    if (fg) { await pg.click('#pb [data-eklv="forget"]'); await pg.waitForTimeout(300); }
    chk(fg && await pg.evaluate(() => localStorage.getItem('nk-ek-addlevel') === null), 'aukšto skydelyje – „Vėl klausti“ (pamiršta)');
  }

  /* ---- 9d) pritraukimas: tikslūs taškai neperstumiami 25 cm (Aruodo kopija 05, 08, 10) ---- */
  {
    await fresh();
    const SN = await pg.evaluate(() => {
      const p = N.App.p, pl = N.App.plan; p.rooms = p.rooms.filter((r) => (r.level || 0) !== 0); p.openings = []; p.items = []; p.walls = [];
      p.rooms.push({ id: 'rsn1', level: 0, type: 'living', name: 'A', pts: [[850, 400], [1300, 400], [1300, 800], [850, 800]] }); p._rev = (p._rev || 0) + 1;
      const s0 = pl.view.s; pl.view.s = 0.208; // mažas mastelis, kaip kopijuotojo
      const out = {};
      try {
        localStorage.setItem('nk-ek-snap', 'normal');
        out.exact = pl.snap([1100, 400], { draw: true }); out.ek = pl.snapInfo && pl.snapInfo.k;
        out.near = pl.snap([1078, 402], { draw: true }); out.nk = pl.snapInfo && pl.snapInfo.k;
        out.vert = pl.snap([1306, 395], { draw: true });
        out.grid = pl.grid;
        localStorage.setItem('nk-ek-snap', 'corners'); out.cMid = pl.snap([1078, 402], { draw: true }); out.cV = pl.snap([1306, 395], { draw: true });
        localStorage.setItem('nk-ek-snap', 'off'); out.off = pl.snap([1303, 397], { draw: true });
      } finally { pl.view.s = s0; localStorage.setItem('nk-ek-snap', 'normal'); }
      return out;
    });
    chk(SN.exact[0] === 1100 && SN.exact[1] === 400, `tiksliai į (1100; 400) nuvestas taškas lieka (buvo – 25 cm į sienos vidurį 1075)`, JSON.stringify(SN));
    chk(SN.near[0] === 1075 && SN.nk === 'mid' && SN.vert[0] === 1300 && SN.vert[1] === 400, 'pritraukimas veikia arti (≤ 12 cm): sienos vidurys, kampas', JSON.stringify(SN));
    chk(SN.grid === 5, 'tinklelis 5 cm', SN.grid);
    chk(SN.cMid[0] === 1080 && SN.cV[0] === 1300 && SN.off[0] === 1305 && SN.off[1] === 395, '„Tik kampai“ – be vidurio, kampas lieka; „Išjungtas“ – tik 5 cm apvalinimas', JSON.stringify(SN));
    await pg.evaluate(() => N.App.setTool('room')); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => document.querySelectorAll('#pb .ek-snap [data-eksnap]').length === 3), 'kambario įrankyje – „Pritraukimas: Įprastas / Tik kampai / Išjungtas“');
    await pg.fill('#pb .ek-snap #f-lh', '265'); await pg.press('#pb .ek-snap #f-lh', 'Enter'); await pg.waitForTimeout(300);
    await pg.fill('#pb .ek-snap #f-ls', '25'); await pg.press('#pb .ek-snap #f-ls', 'Enter'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => { const L = N.getLevel(N.App.p, N.App.level); return L.height === 265 && L.slab === 25 && N.App.plan.tool === 'room'; }), 'kambario įrankyje – „Šio aukšto lubų aukštis“ ir „Perdangos storis“ (be Esc į aukšto skydelį), įrankis lieka');
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(200);
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(200);
    await pg.click('#pb .ek-snap [data-eksnap="off"]'); await pg.waitForTimeout(200);
    chk(await pg.evaluate(() => localStorage.getItem('nk-ek-snap') === 'off' && !!document.querySelector('#pb .ek-snap [data-eksnap="off"].on')), '„Išjungtas“ pasirinktas ir įsimintas');
    await pg.click('#pb .ek-snap [data-eksnap="normal"]'); await pg.waitForTimeout(200);
    await pg.evaluate(() => N.App.setTool('select'));
  }

  /* ---- 9e) skydelio „details“ lieka atverti po perpiešimo ---- */
  {
    await fresh();
    const DT = await pg.evaluate(async () => {
      const pb = document.querySelector('#pb'), mk = () => { const d = document.createElement('details'); d.className = 'ek-test-det'; d.innerHTML = '<summary>Tikslūs matmenys ir vieta</summary><label class="f">x<input></label>'; pb.appendChild(d); return d; };
      const d1 = mk(); d1.open = true; await new Promise((r) => setTimeout(r, 50)); // naudotojas atvėrė
      N.App.renderPanel(); const d2 = mk(); await new Promise((r) => setTimeout(r, 120)); // perpiešta – naujas, suskleistas
      const o1 = d2.open; d2.open = false; await new Promise((r) => setTimeout(r, 50)); // naudotojas suskleidė
      N.App.renderPanel(); const d3 = mk(); await new Promise((r) => setTimeout(r, 120));
      const o2 = d3.open; d3.remove(); return { o1, o2 };
    });
    chk(DT.o1 === true && DT.o2 === false, 'atvertas skyrius („Tikslūs matmenys ir vieta“) perpiešus lieka atvertas; suskleistas – lieka suskleistas', JSON.stringify(DT));
  }

  /* ---- 10) Aruodo namas „10-dvibutis“ (FABLE-B specifikacija): pastatoma A pusė, „Dvibutis“ – B pusė turi sutapti su specifikacija ---- */
  {
    const src = [path.join(__dirname, '..', 'docs', 'aruodas', 'namai', '10-dvibutis.json'), path.join(__dirname, 'ekranas', 'aruodas-10-dvibutis.json')].find((f) => fs.existsSync(f));
    const S = JSON.parse(fs.readFileSync(src, 'utf8'));
    const R = await pg.evaluate((S) => {
      const X = 800, p = N.App.p;
      p.rooms = []; p.openings = []; p.items = []; p.walls = [];
      p.levels = S.aukstai.map((l) => ({ idx: l.lygis, height: l.lubos, slab: 30 }));
      if (S.site) { p.site.w = Math.max(p.site.w || 0, S.site.w); p.site.d = Math.max(p.site.d || 0, S.site.d); }
      const A = (r) => Math.max(...r.kontur.map((v) => v[0])) <= X;
      S.kambariai.filter(A).forEach((r, i) => p.rooms.push({ id: 'ra' + i, level: r.lygis, type: r.tipas, name: r.pavadinimas, pts: r.kontur.map((v) => [v[0], v[1]]) }));
      S.angos.filter((o) => o.x < X - 15).forEach((o, i) => p.openings.push({ id: 'oa' + i, level: o.lygis, kind: o.rusis, x: o.x, y: o.y, w: o.plotis, h: o.aukstis || (o.rusis === 'door' ? 210 : 150), sill: o.rusis === 'door' ? 0 : 90, style: 'single', frame: 'pvc', hinge: 'l' }));
      S.laiptai.filter((s) => s.x < X).forEach((s, i) => p.items.push({ id: 'ia' + i, level: s.lygis, cat: s.tipas, x: s.x, y: s.y, rot: s.rot || 0 }));
      p._rev = (p._rev || 0) + 1; N.App.commit(); N.App.renderAll && N.App.renderAll();
      const idsA = new Set([...N.App.p.rooms, ...N.App.p.openings, ...N.App.p.items].map((x) => x.id));
      N.Clicks.reset();
      const ok = N.EkPlanas.twin();
      const q = N.App.p, bbk = (lv, pts) => { const xs = pts.map((v) => v[0]), ys = pts.map((v) => v[1]); return lv + ':' + [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].join(','); };
      const wantR = S.kambariai.filter((r) => !A(r)).map((r) => bbk(r.lygis, r.kontur)).sort(), gotR = q.rooms.filter((r) => !idsA.has(r.id)).map((r) => bbk(r.level, r.pts)).sort();
      const wantO = S.angos.filter((o) => o.x > X + 15).map((o) => o.lygis + ':' + o.rusis + ':' + o.x + ',' + o.y + ':' + o.plotis).sort(), gotO = q.openings.filter((o) => !idsA.has(o.id)).map((o) => o.level + ':' + o.kind + ':' + o.x + ',' + o.y + ':' + o.w).sort();
      const wantS = S.laiptai.filter((s) => s.x > X).map((s) => [s.lygis, s.x, s.y, s.rot].join(',')).sort(), gotS = q.items.filter((i) => !idsA.has(i.id) && /^stairs/.test(i.cat)).map((i) => [i.level, i.x, i.y, i.rot].join(',')).sort();
      return { ok, R: JSON.stringify(wantR) === JSON.stringify(gotR), nr: gotR.length, O: JSON.stringify(wantO) === JSON.stringify(gotO), no: gotO.length, S: JSON.stringify(wantS) === JSON.stringify(gotS), ss: gotS, clicks: N.Clicks.get().total, miss: wantR.filter((k) => !gotR.includes(k)).concat(wantO.filter((k) => !gotO.includes(k))).slice(0, 5) };
    }, S);
    chk(R.ok && R.R && R.nr >= 11, `„10-dvibutis“: B pusės ${R.nr} kambariai tiksliai kaip specifikacijoje (±0 cm)`, JSON.stringify(R));
    chk(R.O && R.no === 19, `„10-dvibutis“: B pusės ${R.no} angos tiksliai (ant bendros sienos – nė vienos)`, JSON.stringify(R));
    chk(R.S, `„10-dvibutis“: B laiptai tiksliai (${R.ss.join(' ')})`, JSON.stringify(R));
    if (shots) { await pg.evaluate(() => N.App.select(null)); await pg.waitForTimeout(800); await pg.screenshot({ path: path.join(outDir, 'po-1440x900-aruodas-10-dvibutis.png') }); }
  }

  chk(!errs.length, 'be klaidų', errs.join(' | '));
  await b.close(); srv.close();
  console.log(`EKRANAS PLANAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
