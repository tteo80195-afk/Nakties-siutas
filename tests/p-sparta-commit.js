// Sparta (P): kiek trunka vienas N.App.commit() (istorija, planas, skydelis, kainos juostelė, normos) po tipinio keitimo.
// 20 tipinių keitimų ant „seimos-100“: kambario viršūnės tempimas, sienos (kraštinės) perkėlimas, daikto pridėjimas – 10 kartų
// A++ namui ir 10 kartų tam pačiam namui, kai jis NE A++ klasės (plonas šiltinimas, be rekuperacijos): tada normos siūlo
// pigiausią patobulinimą (N.Norms.improve – iki 10 sąmatų projekto kopijose), kuris turi būti skaičiuojamas tingiai, ne per commit.
// Tikrinama: vidutinė commit trukmė ≤ 300 ms, ilgiausia ≤ 1500 ms (riba su atsarga – mašina apkrauta; tikslas ~≤ 150 ms vid.),
// per commit nekviečiamas N.Norms.improve, energijos radinys vis tiek turi pasiūlymą (perskaičius – tas pats kaip N.Norms.improve),
// 0 klaidų konsolėje.
// Paleidimas: node tests/p-sparta-commit.js  (paskutinė eilutė „SPARTA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => {
    N.App.setLevel(N.groundLevels(N.App.p)[0] || 0); N.App.setTool('select'); N.App.plan.fit();
    // skaičiuojama, kiek kartų per commit kviečiamas N.Norms.improve (talpyklos funkcija – ją kviečia ir check)
    window.__imp = 0; const C = N.Norms.cached, f0 = C.improve; C.improve = function () { window.__imp++; return f0.apply(this, arguments); };
  });
  await pg.waitForTimeout(600);

  // vienas tipinis keitimas: [0] viršūnė, [1] siena (kraštinė), [2] daiktas; grąžina commit trukmę ms ir improve kvietimų skaičių
  const step = (k) => pg.evaluate((k) => {
    const A = N.App, p = A.p, lv = A.level;
    const rooms = p.rooms.filter((r) => r.level === lv && Array.isArray(r.pts) && r.pts.length >= 3 && !N.isOutdoor(r));
    const r = rooms[k % rooms.length], kind = k % 3, n = r.pts.length, i = k % n, j = (i + 1) % n, d = k % 2 ? 10 : -10;
    if (kind === 0) r.pts[i][0] += d;
    else if (kind === 1) { const ax = Math.abs(r.pts[j][0] - r.pts[i][0]) < Math.abs(r.pts[j][1] - r.pts[i][1]) ? 0 : 1; r.pts[i][ax] += d; r.pts[j][ax] += d; }
    else { const c = r.pts.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]); p.items.push({ id: 'sp' + k + '-' + Date.now(), level: lv, type: 'chair', x: Math.round(c[0]), y: Math.round(c[1]), rot: 0 }); }
    const i0 = window.__imp, t = performance.now();
    A.commit();
    return { ms: performance.now() - t, imp: window.__imp - i0 };
  }, k);

  const all = [];
  for (const mode of ['A++', 'ne A++']) {
    if (mode !== 'A++') {
      await pg.evaluate(() => { const p = N.App.p; p.exterior.insWall = 10; p.exterior.insRoof = 15; p.utilities = Object.assign({}, p.utilities, { recup: false }); N.App.commit(); });
      await pg.waitForTimeout(800);
      chk(await pg.evaluate(() => !N.Norms.energy(N.App.p).passA), 'Namas paverstas ne A++ (plonas šiltinimas, be rekuperacijos)', await pg.evaluate(() => N.Norms.energy(N.App.p).cls));
    }
    const R = [];
    for (let k = 0; k < 10; k++) { R.push(await step(k)); await pg.waitForTimeout(250); }
    const ms = R.map((x) => x.ms), avg = ms.reduce((a, x) => a + x, 0) / ms.length, mx = Math.max(...ms);
    all.push(...ms);
    console.log(`  ${mode}: commit vid ${avg.toFixed(0)} ms, maks ${mx.toFixed(0)} ms [${ms.map((x) => x.toFixed(0)).join(' ')}]`);
    chk(R.every((x) => x.imp === 0), `${mode}: per commit N.Norms.improve nekviečiamas (tingiai)`, R.map((x) => x.imp).join(' '));
    chk(avg <= 300, `${mode}: vidutinė commit trukmė ${avg.toFixed(0)} ms ≤ 300 ms`);
    chk(mx <= 1500, `${mode}: ilgiausias commit ${mx.toFixed(0)} ms ≤ 1500 ms`);
  }
  const avg = all.reduce((a, x) => a + x, 0) / all.length;
  chk(all.length === 20 && avg <= 300, `Visi 20 keitimų: vid. ${avg.toFixed(0)} ms, maks. ${Math.max(...all).toFixed(0)} ms`);

  // rezultatai nepasikeitė: energijos radinio pasiūlymas (perskaičius) – tas pats, kurį duoda N.Norms.improve
  const E = await pg.evaluate(() => {
    const p = N.App.p, f = N.Norms.check(p).find((x) => x.code === 'energy'), imp = N.Norms.improve(p, N.Norms.energy(p)), en = N.Norms.energy(p);
    let best = imp.find((x) => x.to === 'A++') || imp[0];
    if (en.failA.includes('aei') && !(+(p.utilities || {}).solar > 0)) { const pv = imp.find((x) => x.key === 'pv'); if (pv && (pv.to === 'A++' || !best || best.to !== 'A++')) best = pv; }
    const json = JSON.parse(JSON.stringify(f));
    return { has: !!f, fix: f && f.fix, fxKey: f && f.fx && f.fx.key, best: best && best.key, bestName: best && best.name, jsonFix: json.fix, jsonFx: json.fx && json.fx.key };
  });
  chk(E.has && E.fxKey === E.best && E.fix.startsWith(E.bestName) && E.jsonFix === E.fix && E.jsonFx === E.fxKey, 'Energijos radinys: pasiūlymas tas pats kaip N.Norms.improve (ir JSON)', JSON.stringify(E));
  // normų skydelyje „Kaip pagerinti“ – rodoma (skydelis atidarytas → skaičiuojama)
  await pg.evaluate(() => { N.App.setStep('cost'); N.App.normsOpen = true; N.App.renderPanel(); });
  await pg.waitForTimeout(500);
  chk(await pg.evaluate(() => document.querySelectorAll('#pb [data-nimp]').length > 0), 'Normų skydelyje rodomi patobulinimai su „Taikyti“');
  chk(!errs.length, 'Klaidų konsolėje nėra', errs.slice(0, 3).join(' | '));
  console.log(`SPARTA: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
