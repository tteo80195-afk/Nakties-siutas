/* T78 (agentas MA): gamintojų virtuvės (IKEA METOD, ENHET, vietinė VENTO, gamyba pagal užsakymą) sukuria tuos pačius inžinerinius taškus
   (D.points: plautuvė – šaltas, karštas vanduo, nuotekos DN50; indaplovė – vanduo ir nuotekos; kaitlentė / orkaitė – galios išvadai) kaip
   planuotojo km moduliai toje pačioje linijos vietoje, todėl engineering.js tiesia vamzdžius ir sąmata skaičiuoja INZ-* eilutes.
   Tikrina: 1) projektas tik su virtuve (ir „Virtuvė su svetaine“ tipo patalpa) – vandentiekis ir nuotekos sąmatoje > 0, vamzdžių ilgis ≈ km virtuvės
   toje pačioje vietoje (±10 %); 2) virtuvė + vonia – tas pats; 3) pašalinus plautuvę – jos taškai dingsta, INZ-65 mažėja; 4) visos 4 šeimos turi plautuvės taškus.
   Paleidimas: node tests/t78-virtuves-taskai.js (laisvas prievadas) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
const out = [];
const chk = (ok, name, info) => { out.push(!!ok); console.log((ok ? 'OK   ' : 'FAIL ') + name + (info ? ' – ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); };
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/', { waitUntil: 'domcontentloaded', timeout: 180000 });
  await pg.waitForFunction(() => window.N && N.App && N.Interior && N.Core.Points && N.Eng, null, { timeout: 120000 });
  const R = await pg.evaluate(() => {
    const K = N.Kitchen, I = N.Interior, C = N.Core, E = N.Eng, G = N.G;
    const mk = (withBath, type) => {
      const p = N.normalize(N.TEMPLATES.find((t) => t.id === 'seimos-100').build());
      const kr = { id: 'rk', level: 0, type, name: type === 'kitchen' ? 'Virtuvė' : 'Virtuvė su svetaine', pts: [[0, 0], [500, 0], [500, 400], [0, 400]] };
      p.rooms = [kr]; p.items = []; p.walls = []; p.openings = [{ id: 'od', level: 0, kind: 'door', type: 'ext-classic', x: 250, y: 400, w: 90, h: 210, sill: 0 }];
      if (withBath) {
        p.rooms.push({ id: 'rb', level: 0, type: 'bath', name: 'Vonia', pts: [[500, 0], [750, 0], [750, 250], [500, 250]] });
        p.rooms.push({ id: 'rh', level: 0, type: 'hall', name: 'Holas', pts: [[500, 250], [750, 250], [750, 400], [500, 400]] });
        p.openings.push({ id: 'ob', level: 0, kind: 'door', type: 'int-flat', x: 600, y: 250, w: 80, h: 210, sill: 0 });
      }
      p._rev = 1;
      return { p, r: kr };
    };
    const Q = (p) => { const q = E.quantities(p); const g = (id) => q.lines.filter((l) => l.id === id).reduce((s, l) => s + l.qty, 0); return { water: g('INZ-60') + g('INZ-61'), sewer: g('INZ-62') + g('INZ-63'), points: g('INZ-65') }; };
    const inRoom = (p, r) => { const d = E.generate(p); let L = 0; (d.plumb || []).filter((q) => q.k === 'ln' && q.pts).forEach((l) => { for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], b = l.pts[i]; if (G.inPoly([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r.pts)) L += G.dist(a, b) / 100; } }); return Math.round(L * 100) / 100; };
    const res = [];
    for (const [bath, type] of [[false, 'kitchen'], [false, 'living'], [true, 'kitchen'], [true, 'living']]) {
      const A = mk(bath, type); const g = K.generate(A.p, A.r, { shape: 'line' }); A.p._rev++;
      const L = Math.floor((A.r.kitchen.s1 - A.r.kitchen.s0) / 5) * 5;
      const km = Object.assign(Q(A.p), { room: inRoom(A.p, A.r), seq: A.r.kitchen.runs[0].seq.map((e) => e.c).join(' ') });
      const B = mk(bath, type); const it = I.placeFamily(B.p, B.r, 'ikea-metod', { L }); B.p._rev++;
      const fam = Object.assign(Q(B.p), { room: inRoom(B.p, B.r) });
      const Z = mk(bath, type); Z.p._rev++;
      const none = Q(Z.p);
      const pts = C.points(B.p).filter((q) => q.fix === 'ksink').map((q) => q.t + (q.dn ? q.dn : ''));
      // plautuvė pašalinta: moduliai be plautuvės (spintelė vietoje)
      const c = I.famCfg(it), rr = C.resolve('ikea-metod', c);
      c.modules = rr.modules.map((m) => (m.t === 'sink' ? { t: 'base', w: m.w, d: 60 } : m)); c.keepModules = true;
      C.Families.itemFor('ikea-metod', c, it); B.p._rev++;
      const noSink = Object.assign(Q(B.p), { pts: C.points(B.p).filter((q) => q.fix === 'ksink').length });
      res.push({ bath, type, km, fam, none, pts, noSink, ok: g && !!g.items });
    }
    // visos gamintojų virtuvių šeimos turi plautuvės taškus ir INZ-65
    const fams = ['ikea-metod', 'ikea-enhet', 'vietine-vento', 'gamyba-uzsakymu'].map((id) => {
      const A = mk(false, 'living'); const it = I.placeFamily(A.p, A.r, id, { L: 360 }); A.p._rev++;
      const P = C.points(A.p);
      return { id, sink: P.filter((q) => q.fix === 'ksink').length, dw: P.filter((q) => q.fix === 'dw').length, hob: P.filter((q) => q.t === 'ded' && q.key === 'hob').length, oven: P.filter((q) => q.t === 'ded' && q.key === 'oven').length, q: Q(A.p) };
    });
    return { res, fams };
  });
  const pct = (a, b) => (b ? Math.abs(a - b) / b : 1);
  R.res.forEach((o) => {
    const name = `${o.type === 'kitchen' ? 'virtuvė' : 'virtuvė su svetaine'}${o.bath ? ' + vonia' : ''}`;
    const tk = o.km.water + o.km.sewer, tf = o.fam.water + o.fam.sewer;
    chk(o.ok && o.fam.water > 0 && o.fam.sewer > 0 && o.fam.points >= 2 && pct(tf, tk) <= 0.1 && o.pts.length === 3, `${name}: METOD – vandentiekis ${o.fam.water.toFixed(1)} m, nuotekos ${o.fam.sewer.toFixed(1)} m, taškai prietaisams ${o.fam.points}; km virtuvė toje vietoje ${o.km.water.toFixed(1)} / ${o.km.sewer.toFixed(1)} m (${(100 * (tf / tk - 1)).toFixed(1)} %), virtuvėje vamzdžių ${o.fam.room} m (km ${o.km.room} m); be virtuvės ${(o.none.water + o.none.sewer).toFixed(1)} m; plautuvės taškai: ${o.pts.join(', ')}`);
    chk(o.noSink.pts === 0 && o.noSink.points < o.fam.points, `${name}: pašalinus plautuvę – jos taškų ${o.noSink.pts}, INZ-65 ${o.fam.points} → ${o.noSink.points}`);
  });
  chk(R.fams.every((f) => f.sink === 3 && f.dw >= 2 && f.hob >= 1 && f.oven >= 1 && f.q.water > 0 && f.q.sewer > 0), `visos 4 gamintojų virtuvės: ${R.fams.map((f) => `${f.id} – plautuvė ${f.sink}, indaplovė ${f.dw}, kaitlentė ${f.hob}, orkaitė ${f.oven}, vamzdžiai ${(f.q.water + f.q.sewer).toFixed(1)} m`).join('; ')}`);
  chk(!errs.length, 'be konsolės klaidų', errs.slice(0, 3).join(' | '));
  const ok = out.every(Boolean);
  console.log(ok ? `T78 VIRTUVĖS TAŠKAI: OK ${out.length}/${out.length}` : `T78 VIRTUVĖS TAŠKAI: KLAIDA ${out.filter((x) => !x).length}/${out.length}`);
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
})();
