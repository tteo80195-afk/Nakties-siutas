/* STATYB e1228: VIENAS SKAIČIUS VISUR. Kiekvienam šablonui (29) lyginama ta pati reikšmė penkiose vietose: lange (Dokumentai), sąmatoje (N.estimate),
   PDF faile (tekstas ištraukiamas pdftotext – nepriklausoma programa), CSV faile ir šaltinio modulyje. Leistinas skirtumas – 0 (sutampa rodomas tekstas).
   Dydžiai: plotai, pamatų ilgis, betono m³, U vertės, šilumos poreikis, darbo valandos. Papildomai: etapų valandų suma + grunto darbai = sąmatos valandos (±0,5 val. etapui dėl apvalinimo).
   Paleidimas: node tests/statyb-vienas-skaicius.js (listen(0); 4 puslapiai lygiagrečiai; reikia pdftotext). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-'));
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); });
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) ok++; else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const norm = (s) => String(s).replace(/³/g, '3').replace(/[·\s]/g, '').replace(/−/g, '-');
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }), errs = [];
  const open = async () => { const pg = await b.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.facts, null, { timeout: 60000 }); await pg.evaluate(() => N.UIStart.setVersion('builder', true)); return pg; };
  const pages = await Promise.all([0, 1, 2, 3].map(open)), ids = await pages[0].evaluate(() => N.TEMPLATES.map((t) => t.id)), queue = ids.slice();
  const one = async (pg, t) => {
    const R = await pg.evaluate(async (id) => {
      N.App.newFromTemplate(id); N.App.simOpts(); /* grafiko pradžia – kaip atvėrus kainas */ const p = N.App.p, S = N.Statyb, F = S.facts(p), est = N.estimate(p), A = N.Core.areas(p), L = (est.stages || []).flatMap((g) => g.lines || []), h = N.Eng.view(p).sum.heat.loss;
      const box = document.createElement('div'); box.innerHTML = S.factsHtml(p); const win = {}; box.querySelectorAll('[data-fact]').forEach((r) => { win[r.dataset.fact] = r.querySelector('b').textContent; });
      const sheet = document.createElement('div'); sheet.innerHTML = S.stageHtml(p); const C = S.stageCards(p);
      const J = await S.jsPDF(), doc = new J.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), lt = await S.pdfFont(doc); const n = S.mainPages(doc, p, lt);
      const B = N.BOM ? S.orderList(p).groups.flatMap((g) => g.rows).filter((r) => /^Betonas /.test(r.name)).reduce((a, r) => a + r.need, 0) : null;
      const K = {}; S.kindsOf(p).forEach((k) => { K[k] = S.uEnv && S.get(p, k) ? S.constructions(p)[k].u : null; }); const ne = N.Norms.energy(p).el, EV = S.constructions(p).envelope, NE = S.norms(p).find((c) => c.codes.includes('energy')).calc.rows;
      return { F, win, csv: S.factsCSV(p), n, pdf: btoa(doc.output()),
        src: { bendr: A.bendr, naud: A.naud, footprint: A.footprint, hours: L.reduce((a, l) => a + (l.h || 0), 0), concrete: B, found: L.filter((l) => /^PAM-0[123]$/.test(l.id) && (l.mult == null || Math.abs(l.mult - 1) < 1e-9) && l.tag !== 'strip').reduce((a, l) => a + l.qty, 0), 'u-wall': h.u.wall, 'u-roof': h.u.roof, 'u-floor': h.u.floor, 'u-base': h.u.base, 'u-baseFloor': h.u.baseFloor, heat: h.kW, 'u-wall-avg': ne.walls.ua / ne.walls.a },
        layers: { 'u-wall': K.wall, 'u-roof': K.roof, 'u-floor': K.floor, 'u-base': K.base }, energy: { 'u-wall': ne.walls.ua / ne.walls.a, 'u-floor': EV.floor.u, 'u-roof': ne.roof.ua / ne.roof.a }, noFloor: h.u.baseFloor != null, normF: NE.find((r) => /rindys/.test(r[0]))[2],
        st: { sum: C.hours, dig: C.digH, est: C.estHours, n: C.list.length, lang: [...sheet.querySelectorAll('[data-h]')].reduce((a, x) => a + +x.textContent, 0), tools: C.list.every((c) => c.tools.length >= 2 && c.people >= 1 && c.ppe), cover: C.list.filter((c) => c.cover.length).length, works: C.list.reduce((a, c) => a + c.works.length, 0), csv: S.stageCSV(p) } };
    }, t);
    const f = path.join(TMP, t + '.pdf'); fs.writeFileSync(f, Buffer.from(R.pdf, 'base64'));
    const txt = norm(execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8', maxBuffer: 64 << 20 }));
    const csv = Object.fromEntries(R.csv.split('\r\n').slice(1).map((l) => l.replace(/^"|"$/g, '').split('";"')).filter((x) => x.length > 3).map((x) => [x[0], x[1] + (x[2] ? ' ' + x[2] : '')]));
    const show = (v, d) => v.toFixed(d).replace('.', ',');
    chk(R.F.length >= 10, `${t}: rodomi bent 10 dydžių`, R.F.length);
    R.F.forEach((x) => {
      if (x.key !== 'days') chk(R.src[x.key] != null && show(R.src[x.key], x.dec) === show(x.val, x.dec), `${t} ${x.key}: šaltinis = rodomas`, [R.src[x.key], x.val]);
      chk(R.win[x.key] === x.txt && csv[x.name] === x.txt, `${t} ${x.key}: langas = CSV`, [R.win[x.key], csv[x.name], x.txt]);
      chk(txt.includes(norm(x.name) + norm(x.txt)), `${t} ${x.key}: PDF tekste „${x.name} ${x.txt}“`);
      if (R.layers[x.key] != null) chk(show(R.layers[x.key], 3) === show(x.val, 3), `${t} ${x.key}: sluoksnių U = rodoma U`, [R.layers[x.key], x.val]);
      if (R.energy[x.key] != null && !(x.key === 'u-floor' && R.noFloor) && !(x.key === 'u-wall' && R.F.some((q) => q.key === 'u-wall-avg'))) chk(show(R.energy[x.key], 3) === show(x.val, 3), `${t} ${x.key}: energinės klasės U = rodoma U`, [R.energy[x.key], x.val]);
    });
    { const g = R.F.find((x) => x.key === (R.noFloor ? 'u-baseFloor' : 'u-floor')); chk(g && R.normF.startsWith(show(g.val, 3)), `${t}: normų energijos lentelėje ta pati grindų U`, [R.normF, g && g.val]); }
    chk(R.st.lang === R.st.sum && Math.abs(R.st.sum + R.st.dig - R.st.est) <= 0.5 * R.st.n, `${t}: etapų valandos ${R.st.sum} + gruntas ${R.st.dig.toFixed(1)} = sąmata ${R.st.est.toFixed(1)}`, R.st.lang);
    chk(R.st.tools && R.st.cover >= 9 && R.st.works > 30 && /Patikrinti prieš uždengiant/.test(R.st.csv), `${t}: kiekvienas etapas turi įrankius, žmones ir apsaugas; ${R.st.cover} etapai – patikras prieš uždengiant`, [R.st.tools, R.st.cover, R.st.works]);
  };
  await Promise.all(pages.map(async (pg) => { let t; while ((t = queue.shift())) await one(pg, t); }));
  chk(ids.length >= 20, 'bent 20 šablonų', ids.length); chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(bad ? `STATYB VIENAS SKAIČIUS: KLAIDA ${bad} iš ${ok + bad}` : `STATYB VIENAS SKAIČIUS: OK ${ok}/${ok}, ${ids.length} šablonai, skirtumas 0`); process.exit(bad ? 1 : 0);
});
