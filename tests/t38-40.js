// T38–T40 (agentas S3): baldų patikros eilutės ir normų suvestinės skaičius, pertvara už namo ribų, generatorius be tuščio projekto.
//  T38: baldų patikros eilutėje tekstas laužomas eilutės viduje ir neužlipa ant žymos („Praėjimas“);
//       normų suvestinės skaičiai (klaidos / įspėjimai / patarimai) = rodomų eilučių skaičius (N.Norms.summaryCounts, N.tp formos),
//       baldų radiniai rūsio aukšte irgi rodomi (aukšto idx, ne masyvo eilės nr.).
//  T40: pertvara už namo kontūro neleidžiama (brėžiant, tempiant, įklijuojant); jau esanti – normų įspėjimas su „Ištrinti pertvarą“.
//  T39: pradžios ekrane „Namas pagal norus“ uždarius be pasirinkimo – jokio naujo projekto; projektas – tik pasirinkus variantą.
// Naudojimas: node tests/t38-40.js   (OUT=katalogas – ekrano nuotraukos; pagal nutylėjimą docs/reports)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const OUT = process.env.OUT || path.join(__dirname, '../docs/reports');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = []; const chk = (ok, name, info) => out.push({ ok: !!ok, name, info: info == null ? '' : String(info) });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);

  // ---------- T38: baldų patikros eilutė ----------
  await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('dvibutis'); N.furnishHouse(A.p, {}); A.commit();
    A.setStep('plan'); A.setLevel(0); A.sel = null; A.renderPanel();
  });
  await pg.waitForTimeout(600);
  const fc = await pg.evaluate(() => {
    const rows = [...document.querySelectorAll('#pb .fc-row')];
    return rows.map((r) => {
      const tag = r.querySelector('.fc-tag'), msg = r.querySelector('.fc-msg');
      if (!tag || !msg) return { bad: 'nėra .fc-tag / .fc-msg' };
      const R = r.getBoundingClientRect(), T = tag.getBoundingClientRect(), M = msg.getBoundingClientRect();
      return { tag: tag.textContent, txt: msg.textContent, overlap: T.right > M.left + 0.5, clipped: tag.scrollWidth > tag.clientWidth + 1, inside: M.right <= R.right + 0.5 && M.bottom <= R.bottom + 0.5, lines: Math.round(M.height / parseFloat(getComputedStyle(msg).lineHeight)) };
    });
  });
  const el = await pg.$('#pb .fc-list');
  if (el) { await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(OUT, 't38-baldu-eilute.png') }); }
  chk(fc.length >= 1 && fc.every((r) => !r.bad && !r.overlap && !r.clipped && r.inside), `T38: baldų patikros eilutės (${fc.length}): žyma neužspausta, tekstas neužlipa ant žymos ir telpa eilutėje`, JSON.stringify(fc.slice(0, 2)));
  chk(fc.some((r) => r.tag === 'Praėjimas' && r.lines >= 2), 'T38: ilgas tekstas („Praėjimas“) laužomas eilutės viduje', JSON.stringify(fc.map((r) => r.tag + ':' + r.lines)));

  // ---------- T38: normų suvestinės skaičius = rodomos eilutės ----------
  const sumOne = async (setup) => pg.evaluate(async (setup) => {
    const A = N.App;
    if (setup.tpl) A.newFromTemplate(setup.tpl);
    if (setup.furnish) N.furnishHouse(A.p, {});
    if (setup.dupBasement) { // susidūrimas rūsyje: baldo kopija toje pačioje vietoje
      const it = A.p.items.find((q) => q.level === -1 && q.cat === 'sofa3');
      if (it) A.p.items.push(Object.assign(N.clone(it), { id: N.uid('i') }));
    }
    A.commit(); A.setStep('cost'); A.normsOpen = true; A.renderPanel();
    await new Promise((r) => setTimeout(r, 100));
    const pb = document.getElementById('pb');
    const sum = pb.querySelector('[data-nsum]');
    const c = N.Norms.summaryCounts(A.p);
    const shown = { klaida: pb.querySelectorAll('.nf.nk-e').length, 'įspėjimas': pb.querySelectorAll('.nf.nk-w').length, patarimas: pb.querySelectorAll('.nf.nk-t').length };
    const txt = sum ? sum.textContent : '';
    const want = ['klaida', 'įspėjimas', 'patarimas'].map((k) => N.tp(c[k], { klaida: ['{n} klaida', '{n} klaidos', '{n} klaidų'], 'įspėjimas': ['{n} įspėjimas', '{n} įspėjimai', '{n} įspėjimų'], patarimas: ['{n} patarimas', '{n} patarimai', '{n} patarimų'] }[k], { n: c[k] })).join(', ');
    const basementFurn = (A._nfc || []).filter((x) => x.li === -1).length;
    A.normsOpen = false;
    return { c, shown, txt, want, nsum: sum ? +sum.dataset.nsum : -1, rows: pb.querySelectorAll('.nf').length, basementFurn };
  }, setup);
  const tpls = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const bad38 = [];
  let rows38 = 0;
  for (const tpl of tpls) {
    const r = await sumOne({ tpl });
    rows38 += r.rows;
    if (r.c.klaida !== r.shown.klaida || r.c['įspėjimas'] !== r.shown['įspėjimas'] || r.c.patarimas !== r.shown.patarimas || r.nsum !== r.rows || !r.txt.startsWith(r.want)) bad38.push(`${tpl}: ${r.txt.slice(0, 60)} / rodoma ${JSON.stringify(r.shown)}`);
  }
  chk(!bad38.length, `T38: ${tpls.length} šablonų – suvestinės skaičiai = rodomos eilutės (iš viso ${rows38} eil.)`, bad38.slice(0, 3).join(' || '));
  const d1 = await sumOne({ tpl: 'dvibutis', furnish: true });
  chk(d1.c.furn >= 1 && d1.c.patarimas === d1.shown.patarimas && d1.txt.startsWith(d1.want), `T38: su baldų radiniais (dvibutis): „${d1.want}“ = rodoma ${d1.shown.patarimas} patarimų (iš jų baldų ${d1.c.furn})`, d1.txt.slice(0, 80));
  const d2 = await sumOne({ tpl: 'su-rusiu', dupBasement: true });
  chk(d2.basementFurn >= 1 && d2.c.patarimas === d2.shown.patarimas, `T38: rūsio (−1 a.) baldų radiniai rodomi ir skaičiuojami (${d2.basementFurn})`, JSON.stringify({ c: d2.c, shown: d2.shown }));
  const pl = await pg.evaluate(() => [0, 1, 2, 5, 10, 11, 12, 21, 22, 25, 101, 111].map((n) => N.tp(n, ['{n} patarimas', '{n} patarimai', '{n} patarimų'], { n })).join(', '));
  chk(pl === '0 patarimų, 1 patarimas, 2 patarimai, 5 patarimai, 10 patarimų, 11 patarimų, 12 patarimų, 21 patarimas, 22 patarimai, 25 patarimai, 101 patarimas, 111 patarimų', 'T38: daugiskaita per N.tp', pl);

  // ---------- T40: pertvara už namo ribų ----------
  const t40 = await pg.evaluate(async () => {
    const A = N.App; A.newFromTemplate('seimos-100'); A.setStep('plan'); A.setLevel(0);
    const p = A.p, G = N.G;
    const rooms = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r));
    const xs = rooms.flatMap((r) => r.pts.map((q) => q[0])), ys = rooms.flatMap((r) => r.pts.map((q) => q[1]));
    const bb = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    const big = rooms.slice().sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0], c = G.centroid(big.pts);
    const n0 = p.walls.length;
    let toast = '';
    const T0 = A.toast; A.toast = (m) => { toast = m; T0.call(A, m); };
    const r = {};
    // 1) visa kieme
    r.yard = A.addWall([bb.x1 + 200, bb.y0 + 100], [bb.x1 + 600, bb.y0 + 100], 'wall'); r.yardN = p.walls.length - n0; r.yardToast = toast; toast = '';
    // 2) iš namo į kiemą
    r.half = A.addWall([c[0], c[1]], [bb.x1 + 300, c[1]], 'wall'); r.halfN = p.walls.length - n0;
    // 3) kambario viduje – leidžiama
    const bbR = G.bbox(big.pts);
    A.addWall([bbR.x0 + 30, c[1]], [bbR.x1 - 30, c[1]], 'wall'); r.inN = p.walls.length - n0; // G.bbox: x0/x1 (anksčiau bbR.x – NaN siena, E12 saugiklis ją dabar pašalina)
    // 4) iki išorinės sienos išorinio paviršiaus – leidžiama
    const half = (p.settings.extWall || 40) / 2;
    A.addWall([bb.x1 - 100, bb.y0 + 150], [bb.x1 + half, bb.y0 + 150], 'wall'); r.edgeN = p.walls.length - n0;
    // 5) tvora kieme – ne pertvara, netikrinama
    r.fence = N.partitionOutside(p, { level: 0, a: [bb.x1 + 200, bb.y0], b: [bb.x1 + 600, bb.y0], kind: 'fence' });
    // 6) tempiant pertvarą į kiemą – grąžinama atgal
    const w = p.walls[p.walls.length - 1], orig = N.clone(w);
    A.plan.drag = { type: 'movefw', id: w.id, start: [0, 0], orig: N.clone(w) };
    w.a = [w.a[0] + 900, w.a[1]]; w.b = [w.b[0] + 900, w.b[1]];
    A.plan.up({});
    r.dragBack = w.a[0] === orig.a[0] && w.b[0] === orig.b[0]; r.dragToast = toast; toast = '';
    // 7) jau esanti (seno projekto) pertvara kieme – normų įspėjimas su pataisymu „Ištrinti pertvarą“
    p.walls.push({ id: 'wOut', level: 0, a: [bb.x1 + 200, bb.y0 + 300], b: [bb.x1 + 500, bb.y0 + 300], t: 12, kind: 'wall' });
    A.commit();
    const f = N.Norms.check(p).find((x) => x.code === 'partout');
    r.find = f ? { sev: f.severity, title: f.title, fx: f.fx, text: f.text } : null;
    A.normsOpen = true; A.setStep('cost'); A.renderPanel();
    const btn = [...document.querySelectorAll('#pb [data-nfix]')].find((x) => /Ištrinti pertvarą/.test(x.textContent));
    r.btn = !!btn;
    if (btn) btn.click();
    await new Promise((res) => setTimeout(res, 200));
    r.afterFix = A.p.walls.some((q) => q.id === 'wOut');
    r.afterFind = N.Norms.check(A.p).some((x) => x.code === 'partout');
    A.normsOpen = false; A.toast = T0;
    // 8) šablonuose – jokių klaidingų įspėjimų
    r.tplFalse = [];
    for (const t of N.TEMPLATES) { const q = N.normalize(t.build()); if (N.Norms.check(q).some((x) => x.code === 'partout')) r.tplFalse.push(t.id); }
    return r;
  });
  chk(t40.yard === false && t40.yardN === 0 && /už namo ribų/.test(t40.yardToast), 'T40: pertvara kieme nestatoma, rodomas pranešimas', t40.yardToast);
  chk(t40.half === false && t40.halfN === 0, 'T40: pertvara iš namo į kiemą nestatoma');
  chk(t40.inN === 1 && t40.edgeN === 2, 'T40: pertvara namo viduje ir iki išorinės sienos – statoma', `${t40.inN}, ${t40.edgeN}`);
  chk(t40.fence === 0, 'T40: tvora (lauko elementas) netikrinama');
  chk(t40.dragBack && /už namo ribų/.test(t40.dragToast), 'T40: ištempta į kiemą pertvara grąžinama atgal');
  chk(t40.find && t40.find.sev === 'įspėjimas' && t40.find.fx && t40.find.fx.k === 'delwall' && t40.btn && !t40.afterFix && !t40.afterFind, 'T40: esama pertvara kieme – įspėjimas, „Ištrinti pertvarą“ ją pašalina', JSON.stringify(t40.find));
  chk(!t40.tplFalse.length, 'T40: 29 šablonuose klaidingų įspėjimų nėra', t40.tplFalse.join(', '));

  // ---------- T39: generatorius iš pradžios ekrano ----------
  await pg.evaluate(() => N.App.showStart(true)); await pg.waitForTimeout(800);
  const s0 = await pg.evaluate(async () => ({ id: N.App.p && N.App.p.id, n: (await N.Store.list()).length, names: (await N.Store.list()).map((x) => x.name) }));
  await pg.click('#start [data-act="genwish"]', { timeout: 5000 }).catch((e) => chk(false, 'T39: paspaudimas', e.message.split('\n')[0]));
  await pg.waitForTimeout(600);
  const s1 = await pg.evaluate(() => ({ dlg: !!(document.querySelector('#dlg') || {}).open, gen: !!document.querySelector('#dlg [data-gengo]'), id: N.App.p && N.App.p.id }));
  chk(s1.dlg && s1.gen && s1.id === s0.id, 'T39: atidarytas generatoriaus dialogas, naujas projektas nesukurtas', JSON.stringify(s1));
  await pg.click('#dlg button[value="no"]');
  await pg.waitForTimeout(800);
  const s2 = await pg.evaluate(async () => ({ start: !document.querySelector('#start').hidden, dlg: !!(document.querySelector('#dlg') || {}).open, id: N.App.p && N.App.p.id, n: (await N.Store.list()).length }));
  chk(!s2.dlg && s2.start && s2.id === s0.id && s2.n === s0.n, `T39: uždarius be pasirinkimo – liko pradžios ekranas, projektų ${s2.n} (buvo ${s0.n}), tuščio „Mano namas“ nėra`, JSON.stringify(s2));
  // pasirinkus variantą – projektas sukuriamas
  await pg.click('#start [data-act="genwish"]', { timeout: 5000 }).catch(() => {});
  await pg.waitForTimeout(400);
  await pg.click('#dlg [data-gengo]');
  await pg.waitForSelector('#dlg [value^="pick:"]', { timeout: 60000 }).catch(() => {});
  await pg.click('#dlg [value="pick:0"]').catch((e) => chk(false, 'T39: variantas', e.message.split('\n')[0]));
  await pg.waitForTimeout(1200);
  const s3 = await pg.evaluate(async () => ({ start: !document.querySelector('#start').hidden, id: N.App.p && N.App.p.id, rooms: N.App.p ? N.App.p.rooms.length : 0, tpl: N.App.p && N.App.p.template, n: (await N.Store.list()).length }));
  chk(!s3.start && s3.id !== s0.id && s3.rooms > 0 && /^gen-/.test(s3.tpl || '') && s3.n === s0.n + 1, `T39: pasirinkus variantą – sukurtas projektas (${s3.rooms} patalpų), projektų ${s3.n}`, JSON.stringify(s3));

  out.forEach((c) => console.log((c.ok ? 'OK   ' : 'FAIL ') + c.name + (c.info ? ' – ' + c.info : '')));
  if (errs.length) console.log('Konsolės klaidos:', errs.slice(0, 3).join(' | '));
  const ok = out.every((c) => c.ok) && !errs.length;
  console.log(ok ? `T38-T40: OK ${out.length}/${out.length}` : `T38-T40: KLAIDA ${out.filter((c) => !c.ok).length}/${out.length}${errs.length ? ' + konsolės klaidos' : ''}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
