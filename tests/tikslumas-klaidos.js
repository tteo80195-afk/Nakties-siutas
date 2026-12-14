// TIKSLUMAS – klaidų registravimas (T76) ir plotų radinys T65.
// node tests/tikslumas-klaidos.js   (Playwright, serveris listen(0))
//  T76 statinis: app/js (be i18n-en.js) ir parts3d/ – nė vieno tuščio `catch (e) {}` / `.catch(() => {})` be komentaro;
//      view3d.js = cat parts3d/*.js (perkurtas).
//  T76 funkcinis: 29 šablonai – sąmata, plotai, normos, energija, konstrukcijos, PDF (pilnas, klientui, PP) – N.errors tuščias;
//      N.reportError kaupia įrašą.
//  T65: laiptų anga kertama su kiekvieno kambario grynuoju kontūru; kambario kraštinė dalijama į atkarpas pagal tikras sienas;
//      normų grynasis plotis kontūrui su laipteliu – pagal daugumą kontūro (rankiniai atsakymai – žemiau prie P1…P4).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mjs': 'text/javascript' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
const near = (a, b, tol = 0.011) => Number.isFinite(a) && Math.abs(a - b) <= tol;

/* ---------- T76 statinis ---------- */
function emptyCatches() {
  const out = [];
  const reTry = /catch\s*(\([^)]*\))?\s*\{\s*\}/g;
  const reProm = /\.catch\(\s*(function\s*)?\(\s*\w*\s*\)\s*(=>)?\s*\{\s*\}\s*\)/g;
  const walk = (d) => fs.readdirSync(d).forEach((f) => {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) return walk(p);
    if (!f.endsWith('.js') || f === 'i18n-en.js') return;
    const t = fs.readFileSync(p, 'utf8');
    for (const re of [reTry, reProm]) { re.lastIndex = 0; let m; while ((m = re.exec(t))) out.push(path.relative(ROOT, p) + ':' + t.slice(0, m.index).split('\n').length); }
  });
  walk(path.join(APP, 'js')); walk(path.join(ROOT, 'parts3d'));
  return out;
}

(async () => {
  console.log('T76 – tušti catch (statinis)');
  const ec = emptyCatches();
  chk(ec.length === 0, `tuščių catch be komentaro: ${ec.length} (laukta 0)${ec.length ? ' – ' + ec.slice(0, 10).join(', ') : ''}`);
  const v3 = fs.readFileSync(path.join(APP, 'js/view3d.js'), 'utf8');
  const parts = fs.readdirSync(path.join(ROOT, 'parts3d')).filter((f) => f.endsWith('.js')).sort().map((f) => fs.readFileSync(path.join(ROOT, 'parts3d', f), 'utf8')).join('');
  chk(v3 === parts, 'app/js/view3d.js = cat parts3d/*.js (perkurtas)');
  const i18n = fs.readFileSync(path.join(APP, 'js/i18n.js'), 'utf8');
  chk(/N\.reportError = /.test(i18n) && /N\.errors = /.test(i18n), 'bendra N.reportError(where, e) ir N.errors – i18n.js (įkeliamas pirmas)');

  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const perr = []; pg.on('pageerror', (e) => perr.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });

  console.log('T76 – funkcinis: šablonai, sąmata, normos, PDF');
  const reg = await pg.evaluate(() => {
    const n0 = N.errors.length;
    const ce = console.error; console.error = () => {}; // bandomasis įrašas – be triukšmo konsolėje
    try { N.reportError('testas.vieta', new Error('bandymas')); } finally { console.error = ce; }
    const last = N.errors[N.errors.length - 1];
    N.errors.splice(n0); // išvalome bandomąjį įrašą
    return { added: last && last.where === 'testas.vieta' && last.msg === 'bandymas', left: N.errors.length };
  });
  chk(reg.added, 'N.reportError įrašo {where, msg} į N.errors');
  chk(reg.left === 0, `po įkėlimo N.errors tuščias (${reg.left})`);

  const res = await pg.evaluate(async () => {
    const out = { n: 0, fails: [] };
    for (const t of N.TEMPLATES) {
      try {
        N.App.newFromTemplate(t.id);
        const p = N.App.p;
        const e = N.estimate(p);
        if (!(e.total > 0)) out.fails.push(t.id + ': sąmata ' + e.total);
        N.Core.areas(p); N.Norms.check(p); N.Norms.energy(p);
        if (N.Struct) N.Struct.check(p);
        if (N.App.projStats) N.App.projStats(p);
        out.n++;
      } catch (er) { out.fails.push(t.id + ': ' + er.message); }
    }
    // PDF be 3D vaizdų (greitas režimas) dviem šablonams: pilnas paketas, kliento pristatymas, PP aprašas
    N._pdfFast = true;
    for (const id of ['kompaktiskas-110', 'mansarda-130']) {
      try {
        if (!N.TEMPLATES.some((t) => t.id === id)) continue;
        N.App.newFromTemplate(id);
        const p = N.App.p;
        const f = await N.exportPDF(p, null, Object.assign(N.pdfOptions(), { kind: 'full', galerija: false }));
        const c = await N.exportClientPDF(p, null, {});
        const pp = N.exportPPPDF ? await N.exportPPPDF(p, null, {}) : { size: 1 };
        if (!(f && f.size > 1000 && c && c.size > 1000 && pp && pp.size > 0)) out.fails.push(id + ': PDF tuščias');
      } catch (er) { out.fails.push(id + ' PDF: ' + er.message); }
    }
    N._pdfFast = false;
    out.errors = N.errors.map((x) => x.where + ': ' + x.msg);
    return out;
  });
  chk(res.n === 29, `įkelta ir suskaičiuota šablonų: ${res.n} (laukta 29)`);
  chk(res.fails.length === 0, 'be išimčių / PDF sugeneruoti' + (res.fails.length ? ': ' + res.fails.slice(0, 5).join('; ') : ''));
  chk(res.errors.length === 0, `N.errors po 29 šablonų, sąmatos, normų ir PDF tuščias (${res.errors.length})${res.errors.length ? ': ' + res.errors.slice(0, 5).join('; ') : ''}`);

  /* ---------- T65: laiptų anga ir kraštinės atkarpos (core/areas.js) ----------
     Rankiniai atsakymai (ašys, cm; išorinės sienos 40 cm – pusė 20, pertvaros 12 cm – pusė 6):
     P1 2 aukštai, kambariai 0…600 ir 600…1200 × 0…600 abiejuose; tiesūs laiptai 1,00 × 3,60 m 1 a., pasukti 90°,
        centras (630, 150) → anga x 450…810, y 100…200. 2 a. grynieji kontūrai: kairysis x 20…594, dešinysis x 606…1180, y 20…580
        → be angos 5,74 × 5,60 = 32,144 m². Anga kertama su kiekvieno grynuoju kontūru: kairysis (594 − 450) × 100 = 1,44 m²,
        dešinysis (810 − 606) × 100 = 2,04 m² → 30,704 ir 30,104 m² (buvo 32,144 ir 28,544 – visa 3,6 m² iš to, kur centras).
        Suma 60,808 = 60,688 + 0,12: angos dalis po 12 cm pertvara (0,12 × 1,00) nė vieno kambario grynajam plotui nepriklausė.
     P2 tas pats, laiptai nepasukti, centras ant ribos (600, 300) → anga x 550…650, y 120…480: abiem (594 − 550) × 360 =
        1,584 m² → po 30,560 m².
     P3 L forma: svetainė 0…1000 × 0…500, kambarys 0…600 × 500…900. Svetainės pietinė kraštinė y = 500: x 0…600 – pertvara (6),
        x 600…1000 – išorinė siena (20). Laiptelis ties x = 580 (išorinės sienos x = 600 vidinis paviršius) →
        grynasis kontūras (20,20) (980,20) (980,480) (580,480) (580,494) (20,494): 9,60 × 4,74 − 4,00 × 0,14 = 44,944 m²
        (buvo 45,504 – visa kraštinė pertvara pagal vidurio tašką x = 500). Kambarys: 5,60 × 3,74 = 20,944 m² (nesikeičia).
        Tas pats su atvirkštine svetainės viršūnių tvarka.
     P4 miegamasis 0…280 × 0…600, rytinė kraštinė: y 0…400 išorinė, y 400…600 – pertvara su kambariu 280…700 × 400…600.
        Grynasis plotis 280 − 20 − 20 = 2,40 m (laiptelis iki x = 274 tik ties pertvara) – normų „plotis ~2,4 m“, ne gabaritas 2,54. */
  console.log('T65 – laiptų anga ant patalpų ribos ir kraštinės atkarpos');
  const t65 = await pg.evaluate(() => {
    const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const mk = (levels, rooms, more) => {
      const p = N.newProject('T65');
      p.levels = levels.map((l) => ({ idx: l, height: 280, slab: 30 }));
      rooms.forEach(([id, level, type, pts]) => p.rooms.push({ id, level, type, name: id, pts }));
      p.settings.extWall = 40; p.settings.intWall = 12;
      if (more) more(p);
      return N.normalize(p);
    };
    const net = (p, id) => N.Core.areas.netArea(p, p.rooms.find((r) => r.id === id));
    const two = (st) => mk([0, 1], [['a', 0, 'living', R(0, 0, 600, 600)], ['b', 0, 'kitchen', R(600, 0, 1200, 600)], ['c', 1, 'bedroom', R(0, 0, 600, 600)], ['d', 1, 'bedroom', R(600, 0, 1200, 600)]],
      (p) => p.items.push(Object.assign({ id: 'st0', level: 0, cat: 'stairs-straight', color: '#c9a27a' }, st)));
    const p1 = two({ x: 630, y: 150, rot: 90 }), p2 = two({ x: 600, y: 300, rot: 0 }), p0 = two({ x: 300, y: 300, rot: 0 });
    const L = (rev) => mk([0], [['k', 0, 'living', rev ? R(0, 0, 1000, 500).reverse() : R(0, 0, 1000, 500)], ['m', 0, 'bedroom', R(0, 500, 600, 900)]]);
    const p3 = L(false), p3r = L(true);
    const p4 = mk([0], [['n', 0, 'bedroom', R(0, 0, 280, 600)], ['o', 0, 'office', R(280, 400, 700, 600)]]);
    const w4 = (N.Norms.check(p4) || []).find((x) => x.code === 'width' && x.roomId === 'n');
    return {
      p1: [net(p1, 'c'), net(p1, 'd')], p2: [net(p2, 'c'), net(p2, 'd')], p0: [net(p0, 'c'), net(p0, 'd')],
      p3: [net(p3, 'k'), net(p3, 'm')], p3r: net(p3r, 'k'),
      q3: N.Core.areas.netPolygon(p3, p3.rooms.find((r) => r.id === 'k')).length,
      q4: N.Core.areas.netPolygon(p4, p4.rooms.find((r) => r.id === 'n')).length, w4: w4 ? w4.text || w4.title : null,
    };
  });
  const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : String(v));
  chk(near(t65.p1[0], 30.704, 0.006) && near(t65.p1[1], 30.104, 0.006), `P1 anga 1 × 3,6 m ant ribos (60 % dešinėje): ${f3(t65.p1[0])} / ${f3(t65.p1[1])} m² (laukta 30,704 / 30,104; buvo 32,144 / 28,544)`);
  chk(near(t65.p1[0] + t65.p1[1], 60.808, 0.01), `P1 suma ${f3(t65.p1[0] + t65.p1[1])} m² = 2 × 32,144 − 3,6 + 0,12 (dalis po pertvara)`);
  chk(near(t65.p2[0], 30.56, 0.006) && near(t65.p2[1], 30.56, 0.006), `P2 anga centre ant ribos: ${f3(t65.p2[0])} / ${f3(t65.p2[1])} m² (laukta po 30,560)`);
  chk(near(t65.p0[0], 32.144 - 3.6, 0.006) && near(t65.p0[1], 32.144, 0.006), `anga visa viename kambaryje: ${f3(t65.p0[0])} / ${f3(t65.p0[1])} m² (laukta 28,544 / 32,144 – kaip anksčiau)`);
  chk(near(t65.p3[0], 44.944, 0.006), `P3 svetainė su kraštine pertvara + išorinė siena: ${f3(t65.p3[0])} m² (laukta 44,944; buvo 45,504)`);
  chk(t65.q3 === 6, `P3 grynajame kontūre laiptelis (6 viršūnės): ${t65.q3}`);
  chk(near(t65.p3r, 44.944, 0.006), `P3 atvirkštinė viršūnių tvarka: ${f3(t65.p3r)} m² (laukta 44,944)`);
  chk(t65.q4 === 6 && /~2,4 m/.test(t65.w4 || ''), `P4 siauro miegamojo plotis pagal daugumą kontūro, ne gabaritą: ${t65.w4} (kontūro viršūnių ${t65.q4})`);
  chk(near(t65.p3[1], 20.944, 0.006), `P3 gretimas kambarys nesikeičia: ${f3(t65.p3[1])} m² (laukta 20,944)`);

  chk(perr.length === 0, `puslapio klaidų nėra (${perr.length})${perr.length ? ': ' + perr.slice(0, 3).join('; ') : ''}`);
  await b.close(); srv.close();
  console.log(`\nTIKSLUMAS – klaidos/T65: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
