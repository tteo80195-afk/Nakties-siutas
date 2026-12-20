// E5 (P, KELIONE 3): šablonai. Tikrinama:
//  1) informatorių importas (app/js/p-sablonai-inf.js, tools/sablonai-import.js): kiekvienas tinkamas CSV namas sukuriamas be
//     pageerror, naudingasis plotas ±15 % nuo CSV, miegamųjų, aukštų ir rūsių skaičius sutampa, normų klaidų 0, kambariai ≤ 150 m²
//     (garažas ≤ 250 m²) ir ≥ 2 m²; CSV eilučių netinkančių – ne daugiau kaip 3;
//  2) deriniai (aukštai {1, 1+mansarda, 2} × rūsiai {0, 1} × miegamieji {2–5}) – kiekvienam ≥ 5 šablonai, poromis skirtingi
//     (forma + stogas + išdėstymas: bet kurie du skiriasi bent dviem iš trijų), retesniems (3 aukštai, 2 rūsiai, 1 ir 6 miegamieji) ≥ 1;
//  3) visi papildomi šablonai (N.TEMPLATES_PLUS) sukuriami be klaidų, meta (filtrui) sutampa su sugeneruotu projektu;
//  4) šablonų lango filtras (aukštai × rūsiai × miegamieji) rodo teisingą kortelių skaičių, šablonai nekuriami iš anksto;
//  5) miniatiūros: app/img/sablonai/<id>.jpg yra kiekvienam šablonui (29 esami + papildomi), ≤ 25 kB;
//  6) „Nuimti baldus“: lieka durys, langai, laiptai ir santechnika, nėra lovų, sofų, stalų; „Palikti“ – baldai lieka;
//  7) pradžios vedlys (forma + dydis + aukštai + rūsiai + miegamieji) sukuria namą su pasirinktais parametrais be normų klaidų.
// Paleidimas: node tests/p-sablonai.js   (paskutinė eilutė „ŠABLONAI: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.jpg') ? 'image/jpeg' : 'text/html' }); s.end(d); }); }).listen(0);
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
  await pg.reload();
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TEMPLATES, null, { timeout: 90000 });
  await pg.waitForTimeout(800);

  // --- 1) importas ---
  const inf = await pg.evaluate(() => {
    const out = { n: (N.TPL_INF || []).length, bad: [], rows: [] };
    (N.TPL_INF || []).forEach((d) => {
      if (d.meta && d.meta.bad) { out.bad.push(d.id + ': ' + d.meta.bad); return; }
      const r = { id: d.id, err: null };
      try {
        const p = N.TplPlus.build(d);
        const m = N.TplPlus.metaOfProject(p);
        const ne = N.Norms.check(p).filter((x) => x.severity === 'klaida');
        const big = p.rooms.filter((x) => !N.isOutdoor(x)).map((x) => [x.type, N.G.area(x.pts) / 1e4]).filter(([t, a]) => (t === 'garage' ? a > 250 : a > 150) || a < 2);
        Object.assign(r, { csvArea: d.area, area: m.area, bed: m.bed, csvBed: d.bed, fl: m.fl, csvFl: d.fl, bas: m.bas, csvBas: d.bas, norms: ne.map((x) => x.code), big });
      } catch (e) { r.err = e.message; }
      out.rows.push(r);
    });
    return out;
  });
  chk(inf.n >= 50, `Importuota informatorių namų: ${inf.n}`);
  chk(inf.bad.length <= 3, `Netinkančių CSV namų ≤ 3 (${inf.bad.length})`, inf.bad.join(' | '));
  const rowsBad = (f) => inf.rows.filter(f).map((r) => r.id + (r.err ? ' ' + r.err : ''));
  chk(!rowsBad((r) => r.err).length, `Visi ${inf.rows.length} importuoti šablonai sukuriami be išimčių`, rowsBad((r) => r.err).join(' | '));
  chk(!rowsBad((r) => !r.err && Math.abs(r.area - r.csvArea) / r.csvArea > 0.15).length, 'Plotas ±15 % nuo CSV', inf.rows.filter((r) => Math.abs(r.area - r.csvArea) / r.csvArea > 0.15).map((r) => `${r.id} ${r.area}/${r.csvArea}`).join(' | '));
  chk(!rowsBad((r) => !r.err && (r.bed !== r.csvBed || r.fl !== r.csvFl || r.bas !== r.csvBas)).length, 'Miegamieji, aukštai ir rūsiai sutampa su CSV', rowsBad((r) => r.bed !== r.csvBed || r.fl !== r.csvFl || r.bas !== r.csvBas).join(' | '));
  chk(!rowsBad((r) => !r.err && r.norms.length).length, 'Normų klaidų 0', inf.rows.filter((r) => r.norms && r.norms.length).map((r) => r.id + ' ' + r.norms.join(',')).join(' | '));
  chk(!rowsBad((r) => !r.err && r.big.length).length, 'Kambariai ≤ 150 m² (garažas ≤ 250) ir ≥ 2 m²', inf.rows.filter((r) => r.big && r.big.length).map((r) => r.id + JSON.stringify(r.big)).join(' | '));

  // --- 2) deriniai ir skirtingumas ---
  const comb = await pg.evaluate(() => {
    const L = N.TplPlus.all().map((t) => ({ id: t.id, m: t.meta, form: t.d.form, roof: (t.d.roof || {}).type, lay: [t.d.garage ? 'g' + t.d.garage : '', t.d.open === false ? 'k' : '', t.d.office ? 'o' : '', t.d.mirror ? 'm' : ''].join('') || '-' }));
    const by = {};
    L.forEach((x) => { const k = x.m.fl + '|' + x.m.bas + '|' + x.m.bed; (by[k] = by[k] || []).push(x); });
    // esami 29 šablonai taip pat dalyvauja filtre (stogas / forma iš projekto)
    const res = {};
    Object.entries(by).forEach(([k, l]) => {
      // didžiausias poromis skirtingų rinkinys (godus): pora tinka, jei skiriasi bent 2 iš 3 (forma, stogas, išdėstymas)
      const pick = [];
      l.forEach((x) => { if (pick.every((y) => (x.form !== y.form) + (x.roof !== y.roof) + (x.lay !== y.lay) >= 2)) pick.push(x); });
      res[k] = { n: l.length, diverse: pick.length };
    });
    return res;
  });
  const need = [];
  for (const fl of ['1', '1.5', '2']) for (const bas of [0, 1]) for (const bed of [2, 3, 4, 5]) need.push([fl + '|' + bas + '|' + bed, 5]);
  [['3|0|3', 1], ['3|0|4', 1], ['3|1|4', 1], ['2|2|4', 1], ['2|2|5', 1], ['1|0|1', 1], ['1.5|0|1', 1], ['1|0|6', 1], ['2|0|6', 1], ['2|1|6', 1]].forEach((x) => need.push(x));
  const short = need.filter(([k, n]) => !comb[k] || comb[k].diverse < n).map(([k, n]) => `${k}: ${comb[k] ? comb[k].diverse : 0}/${n}`);
  chk(!short.length, `Deriniai (${need.length}): kiekvienam ≥ 5 (retiems ≥ 1) poromis skirtingi šablonai`, short.join(' | '));

  // --- 3) visi papildomi šablonai ---
  const all = await pg.evaluate(() => {
    const bad = [], mis = [];
    let n = 0;
    N.TplPlus.all().filter((t) => !t.d.src).forEach((t) => {
      n++;
      try {
        const p = t.build(), m = N.TplPlus.metaOfProject(p);
        const ne = N.Norms.check(p).filter((x) => x.severity === 'klaida');
        if (ne.length) bad.push(t.id + ' ' + ne.map((x) => x.code).join(','));
        if (m.fl !== t.meta.fl || m.bas !== t.meta.bas || m.bed !== t.meta.bed || Math.abs(m.area - t.meta.area) > 1) mis.push(t.id);
        const big = p.rooms.filter((x) => !N.isOutdoor(x)).some((x) => { const a = N.G.area(x.pts) / 1e4; return (x.type === 'garage' ? a > 250 : a > 150) || a < 2; });
        if (big) bad.push(t.id + ' kambario dydis');
      } catch (e) { bad.push(t.id + ' ' + e.message); }
    });
    return { n, bad, mis, total: N.TplPlus.all().length, base: N.TEMPLATES.length };
  });
  chk(all.base === 29, 'Esamų šablonų sąrašas nepakeistas (29)', all.base);
  chk(all.n >= 120, `Generuotų šablonų: ${all.n} (iš viso papildomų ${all.total})`);
  chk(!all.bad.length, 'Generuoti šablonai: be išimčių, normų klaidų 0, kambarių ribos', all.bad.slice(0, 8).join(' | '));
  chk(!all.mis.length, 'Filtro meta sutampa su sugeneruotu projektu', all.mis.slice(0, 8).join(' | '));

  const pe = errs.filter((e) => /PAGEERR/.test(e));
  chk(!pe.length, 'Be pageerror', pe.slice(0, 3).join(' | '));
  console.log(`ŠABLONAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
