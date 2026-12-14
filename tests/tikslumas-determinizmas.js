/* TIKSLUMAS TK-303: sąmata neturi priklausyti nuo p.rooms ir p.items tvarkos masyve.
   Kiekvienam šablonui (N.TEMPLATES, 29) – 3 atsitiktinės (fiksuota sėkla) patalpų ir daiktų permutacijos;
   N.estimate(p).total ir kiekvienos eilutės (etapas:id) kiekis turi sutapti su originalia tvarka ±0,01.
   Papildomai – kontroliniai atvejai su iš anksto žinomu atsakymu (inžinerinė tvarka, žr. engineering.js stableRooms/stableItems):
     K1 N.Eng.stableRooms: dvi vienodo tipo patalpos – didesnė (9 m²) pirma, nepriklausomai nuo tvarkos;
     K2 vienodo ploto patalpos – lemia centroidas (mažesnis y, tada x), ne id;
     K3 N.Eng.stableItems: (aukštas, x, y, kodas), ne id;
     K4 skydas (pickRoom) – to paties tipo patalpa arčiau įvadų (gatvės) pusės: kompaktiskas-110, p.site.street – / N / E / W.
   Paleidimas: node tests/tikslumas-determinizmas.js [--only=šablonas1,šablonas2] [--dump=failas.json]
   Serveris – listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..', 'app');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const DUMP = (process.argv.find((a) => a.startsWith('--dump=')) || '').slice(7);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; } else { bad++; console.log('  ✗ KLAIDA:', m); } };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const list = ONLY.length ? ids.filter((i) => ONLY.includes(i)) : ids;
  const dump = {};
  let seed0 = 20261214;
  for (const id of list) {
    const r = await pg.evaluate(({ id, seed0 }) => {
      let c = 0; const uid0 = N.uid; N.uid = (pre = '') => pre + 'g' + (c++).toString(36).padStart(5, '0');
      try { N.App.newFromTemplate(id); } finally { N.uid = uid0; }
      const base = JSON.parse(JSON.stringify(N.App.p));
      const byKey = (e) => { const o = {}; e.lines.forEach((l) => { const k = l.stage + ':' + l.id; o[k] = (o[k] || 0) + l.qty; }); return o; };
      const E0 = N.estimate(N.normalize(JSON.parse(JSON.stringify(base))));
      const a = byKey(E0);
      let seed = seed0; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const sh = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
      const perms = [];
      for (let k = 0; k < 3; k++) {
        const js = JSON.parse(JSON.stringify(base)); sh(js.rooms || []); sh(js.items || []);
        const E = N.estimate(N.normalize(js)); const bb = byKey(E);
        const keys = new Set([...Object.keys(a), ...Object.keys(bb)]);
        const dq = [...keys].filter((k2) => Math.abs((a[k2] || 0) - (bb[k2] || 0)) > 0.01).map((k2) => `${k2} ${(a[k2] || 0).toFixed(2)} → ${(bb[k2] || 0).toFixed(2)}`);
        perms.push({ total: E.total, dq });
      }
      return { total: E0.total, lines: a, perms };
    }, { id, seed0 });
    seed0 += 7919;
    dump[id] = { total: r.total, lines: r.lines };
    r.perms.forEach((pp, k) => {
      chk(Math.abs(pp.total - r.total) <= 0.01, `${id} permutacija ${k + 1}: suma ${r.total.toFixed(2)} → ${pp.total.toFixed(2)}`);
      chk(!pp.dq.length, `${id} permutacija ${k + 1}: kiekiai ${pp.dq.slice(0, 8).join('; ')}${pp.dq.length > 8 ? ' …' : ''}`);
    });
    console.log(`  ${r.perms.every((pp) => Math.abs(pp.total - r.total) <= 0.01 && !pp.dq.length) ? '✓' : '✗'} ${id}: ${r.total.toFixed(2)} € (3 permutacijos)`);
  }

  /* Kontroliniai atvejai su žinomu atsakymu */
  const ctl = await pg.evaluate(() => {
    const out = {};
    const E = N.Eng || null;
    out.api = !!(E && E.stableRooms);
    if (!out.api) return out;
    const sq = (x, y, w, h) => [[x * 100, y * 100], [(x + w) * 100, y * 100], [(x + w) * 100, (y + h) * 100], [x * 100, (y + h) * 100]]; // m → cm
    // K1: du koridoriai – 6 m² ir 9 m²; pirmas tinkamas = didesnis (9 m²), nepriklausomai nuo tvarkos
    const rA = { id: 'zz', type: 'hall', level: 0, pts: sq(0, 0, 2, 3) }, rB = { id: 'aa', type: 'hall', level: 0, pts: sq(4, 0, 3, 3) };
    const p1 = { rooms: [rA, rB] }, p2 = { rooms: [rB, rA] };
    out.k1 = [E.stableRooms(p1, 0).map((r) => r.id), E.stableRooms(p2, 0).map((r) => r.id)];
    // K2: vienodas plotas (6 m²) – lemia centroidas: mažesnis y, tada mažesnis x; id nereikšmingas
    const rC = { id: 'aa', type: 'bath', level: 0, pts: sq(5, 4, 2, 3) }, rD = { id: 'zz', type: 'bath', level: 0, pts: sq(0, 4, 2, 3) }, rE = { id: 'mm', type: 'bath', level: 0, pts: sq(9, 0, 2, 3) };
    out.k2 = [E.stableRooms({ rooms: [rC, rD, rE] }, 0).map((r) => r.id), E.stableRooms({ rooms: [rE, rD, rC] }, 0).map((r) => r.id)];
    // K3: daiktai – (aukštas, x, y, kodas); id nereikšmingas
    const items = [{ id: 'i1', cat: 'wc', level: 1, x: 0, y: 0 }, { id: 'i2', cat: 'sink', level: 0, x: 300, y: 100 }, { id: 'i3', cat: 'bath', level: 0, x: 100, y: 100 }, { id: 'i4', cat: 'wc', level: 0, x: 100, y: 50 }, { id: 'i0', cat: 'bath', level: 0, x: 100, y: 50 }];
    out.k3 = [E.stableItems({ items }).map((i) => i.id), E.stableItems({ items: items.slice().reverse() }).map((i) => i.id)];
    // K4: kompaktiskas-110 turi du koridorius 0 a.: „Holas“ (centroidas 720; 460, 11,5 m²) ir „Prieškambaris“ (640; 720, 9,0 m²), techninės patalpos nėra.
    // Skydas – koridoriuje arčiau gatvės (įvadų) pusės: be p.site.street (įvažiavimo nėra → pietūs, didesnis y) – Prieškambaris; N – Holas;
    // E (didesnis x: 720 > 640 + 50) – Holas; W – Prieškambaris. Rezultatas tas pats ir sumaišius patalpas.
    out.k4 = [];
    for (const st of [null, 'N', 'E', 'W']) for (const mix of [false, true]) {
      let c = 0; const uid0 = N.uid; N.uid = (pre = '') => pre + 'g' + (c++).toString(36).padStart(5, '0');
      try { N.App.newFromTemplate('kompaktiskas-110'); } finally { N.uid = uid0; }
      const js = JSON.parse(JSON.stringify(N.App.p));
      if (st) js.site = Object.assign({}, js.site || {}, { street: st });
      if (mix) { js.rooms.reverse(); js.items.reverse(); }
      const p = N.normalize(js); const d = E.generate(p); const pn = d.elec.find((q) => q.t === 'panel');
      const r = pn && p.rooms.find((x) => x.level === pn.level && !N.isOutdoor(x) && N.G.inPoly([pn.x, pn.y], x.pts));
      out.k4.push((st || '-') + (mix ? '*' : '') + ':' + (r ? r.name : '?'));
    }
    return out;
  });
  chk(ctl.api, 'N.Engineering.stableRooms / stableItems pasiekiami');
  if (ctl.api) {
    chk(JSON.stringify(ctl.k1) === JSON.stringify([['aa', 'zz'], ['aa', 'zz']]), `K1 du koridoriai: didesnis (9 m²) pirmas – gauta ${JSON.stringify(ctl.k1)}`);
    chk(JSON.stringify(ctl.k2) === JSON.stringify([['mm', 'zz', 'aa'], ['mm', 'zz', 'aa']]), `K2 vienodas plotas: pagal centroidą (y, tada x) – gauta ${JSON.stringify(ctl.k2)}`);
    chk(JSON.stringify(ctl.k3) === JSON.stringify([['i0', 'i4', 'i3', 'i2', 'i1'], ['i0', 'i4', 'i3', 'i2', 'i1']]), `K3 daiktai: (aukštas, x, y, kodas) – gauta ${JSON.stringify(ctl.k3)}`);
    chk(ctl.k4.join(',') === '-:Prieškambaris,-*:Prieškambaris,N:Holas,N*:Holas,E:Holas,E*:Holas,W:Prieškambaris,W*:Prieškambaris', `K4 skydas koridoriuje arčiau įvadų (gatvės) pusės – gauta ${ctl.k4.join(',')}`);
  }
  if (DUMP) fs.writeFileSync(DUMP, JSON.stringify(dump, null, 1));
  await b.close(); srv.close();
  if (errs.length) console.log('Puslapio klaidos:', errs.slice(0, 3));
  console.log(`\nDETERMINIZMAS: ${ok} ok, ${bad} klaidų (${list.length} šablonai × 3 permutacijos + kontroliniai)`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
