// Apšvieta po automatinio generavimo (agentas E): visi šablonai – Eng.generate be jokio „Pataisyti“ turi atitikti apšvietos normą
// (STR 2.02.01 15 lentelė: vidutinė apšvieta pagal šviesos srauto metodą ir ≤ 4 m iki artimiausio šviestuvo). Tikrinama:
//  – Eng.lux: 0 patalpų žemiau normos; Eng.checks: 0 „per tamsu“ įspėjimų;
//  – kiekvienas automatinis šviestuvas valdomas jungikliu ir turi grandinę;
//  – srautas ne didesnis kaip 4000 lm vienam šviestuvui; „Pataisyti“ (Eng.fixLux) po generavimo nieko nebekeičia.
// Naudojimas: node tests/apsvieta.js [šablonai]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(1500);
  const only = process.argv[2] ? process.argv[2].split(',') : null;
  const rows = await pg.evaluate((only) => N.TEMPLATES.filter((t) => !only || only.includes(t.id)).map((t) => {
    const p = N.normalize(t.build()); p._rev = 1;
    const t0 = performance.now();
    const d = (p.eng = N.Eng.generate(p));
    const ms = performance.now() - t0;
    const L = N.Eng.lux(p, d), bad = L.filter((x) => !x.ok);
    const warn = N.Eng.checks(p, d).filter((c) => c.fix === 'lux' || /per tamsu/.test(c.msg));
    const lights = d.elec.filter((q) => q.t === 'light' && !q.user);
    const ctrl = new Set(d.elec.filter((q) => q.ctrl).flatMap((q) => q.ctrl));
    const noSw = lights.filter((q) => !ctrl.has(q.id)).length, noC = lights.filter((q) => !q.c).length;
    const over = d.elec.filter((q) => (q.lm || 0) > N.Eng.LUX.lmMax).length;
    const fix = p.rooms.map((r) => N.Eng.fixLux(p, r.id)).filter((x) => x && (x.added || x.raised)).length;
    const minRatio = Math.min(...L.map((x) => x.E / x.req));
    return { id: t.id, n: L.length, bad: bad.map((x) => `${x.name} ${Math.round(x.E)}/${x.req} lx${x.farBad ? ', toli' : ''}`), warn: warn.length, noSw, noC, over, fix, minRatio, lights: lights.length, ms: Math.round(ms) };
  }), only);
  const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
  let fails = 0;
  rows.forEach((r) => {
    const why = [];
    if (r.bad.length) why.push('žemiau normos: ' + r.bad.slice(0, 3).join('; '));
    if (r.warn) why.push(r.warn + ' „per tamsu“ įspėjimų');
    if (r.noSw) why.push(r.noSw + ' šviestuvų be jungiklio');
    if (r.noC) why.push(r.noC + ' šviestuvų be grandinės');
    if (r.over) why.push(r.over + ' šviestuvų > 4000 lm');
    if (r.fix) why.push('„Pataisyti“ dar keičia ' + r.fix + ' patalpų');
    console.log(`${why.length ? 'FAIL' : 'OK  '} ${r.id}: ${r.n} ${pl(r.n, 'patalpa', 'patalpos', 'patalpų')} su norma, mažiausiai ${Math.round(r.minRatio * 100)} % normos, šviestuvų ${r.lights}, generavimas ${r.ms} ms${why.length ? ' – ' + why.join(' | ') : ''}`);
    if (why.length) fails++;
  });
  if (errs.length) { console.log('KONSOLĖS KLAIDOS: ' + errs.slice(0, 3).join(' | ')); fails++; }
  console.log(fails ? `APŠVIETA: KLAIDA (${fails} iš ${rows.length})` : `APŠVIETA OK (${rows.length}/${rows.length} šablonų po Eng.generate – 0 patalpų žemiau normos, 0 įspėjimų, visi šviestuvai su jungikliu ir grandine)`);
  await b.close(); srv.close();
  process.exit(fails ? 1 : 0);
})();
