/* APDAILA: FABLE „Viskas namuose“ paviršiai (grindys / sienos / lubos) → blokas app/js/apdaila-lubu-sablonai.js (N.MAT įrašai, tex:'fable'; ten, kad tools/materials-gen.js jį matytų).
   Šaltinis: app/data/katalogas/fable-saltinis.json (FABLE; raštai – app/js/fable-tekstura.js). Kaina: bazinis kainyno kodas × daugiklis, kad
   m² kaina (PriceBook, su PVM) = FABLE „vidutinis“ orientyras (preliminari – prielaida – tikslinama; galutines kainas daro KAINOS).
   Paleidimas: node data/materials/apdaila/gen-fable.js  (reikia playwright – skaito PriceBook iš programos) */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..', '..'), APP = path.join(ROOT, 'app');
const SRC = JSON.parse(fs.readFileSync(path.join(APP, 'data', 'katalogas', 'fable-saltinis.json'), 'utf8'));
const GROUP = { Grindys: 'floor', Sienos: 'wall', Lubos: 'ceil' };
// bazinis kainyno kodas pagal katalogo id (artimiausias esamas šios grupės kodas)
const CODE = { floor: 'GRI-17', wall: 'SAP-05', ceil: 'LUB-01' };
const CODE_ID = { 'grindys-mikrocementas': 'GRI-08', 'grindys-kilimine-danga': 'GRI-18', 'grindys-gumine-danga': 'GRI-04', 'grindys-terasine-lenta': 'GRI-06', 'grindys-teracas': 'GRI-07', 'grindys-poliruotas-betonas': 'GRI-17', 'grindys-kamstis': 'GRI-05', 'grindys-linoleumas': 'GRI-05' };
const ents = SRC.irasai.filter((e) => GROUP[e.kategorija]);
(async () => {
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const x = path.extname(p); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[x] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForTimeout(800);
  const codes = [...new Set(ents.map((e) => CODE_ID[e.id] || CODE[GROUP[e.kategorija]]))];
  const unit = await pg.evaluate((cs) => { const o = {}; cs.forEach((c) => { const u = N.Core.PriceBook.unit(c, 1); o[c] = u ? u.t : null; }); return o; }, codes);
  await b.close(); srv.close();
  const rows = [];
  for (const e of ents) {
    const code = CODE_ID[e.id] || CODE[GROUP[e.kategorija]], base = unit[code];
    if (!(base > 0)) throw new Error('nėra kainos ' + code);
    const mult = Math.round((e.kainos.vidutinis / base) * 1000) / 1000;
    const m = e.medziaga;
    rows.push([e.id, GROUP[e.kategorija], e.pavadinimas, e.tipas, code, mult, m.rastas, m.siurkstumas, m.metalas, m.lakas, e.variantai.map((v) => (v.spalva2 ? [v.pavadinimas, v.spalva, v.spalva2] : [v.pavadinimas, v.spalva]))]);
  }
  const block = `/* FABLE-BEGIN (GENERUOTA: node data/materials/apdaila/gen-fable.js – nerašyti rankomis) */
/* FABLE „Viskas namuose“ paviršiai – ${rows.length} tipai, ${rows.reduce((s, r) => s + r[10].length, 0)} spalvų (grindys / sienos / lubos) kaip N.MAT (id: fb-<katalogo id>-<nr>, tex 'fable').
   Šaltinis app/data/katalogas/fable-saltinis.json (FABLE), raštai – FableTekstura (fable-tekstura.js), 3D – parts3d/a-pbr.js (pbrFable, ≤ 512 px).
   Kaina – kainyno kodas × daugiklis = FABLE „vidutinis“ orientyras (preliminari – prielaida – tikslinama; galutines kainas daro KAINOS). */
(function () {
  const N = (window.N = window.N || {});
  const M = N.MAT;
  if (!M) return;
  const A = (N.APDAILA = N.APDAILA || {});
  if (A.fableTypes) return;
  const T = ${JSON.stringify(rows)};
  const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  A.fableTypes = [];
  for (const [id, group, name, tipas, price, mult, rastas, ro, me, la, cols] of T) {
    A.fableTypes.push({ id: 'fb-' + id, katalogas: id, group, name, tipas, colors: cols.length });
    cols.forEach(([cn, c1, c2], i) => {
      const o = { id: 'fb-' + id + '-' + (i + 1), group, name: name + ' – ' + lc(cn), short: tipas + ' ' + lc(cn), tex: 'fable', color: c1, price, mult,
        fam: 'fb-' + id, famName: name, colName: cn, fable: { r: rastas, c2: c2 || null, ro, me, la, seed: (hash(id) % 9000) + i * 7 + 1 }, prelim: true };
      M[o.id] = o;
    });
  }
})();
/* FABLE-END */`;
  const tf = path.join(APP, 'js', 'apdaila-lubu-sablonai.js');
  let src = fs.readFileSync(tf, 'utf8');
  const i0 = src.indexOf('/* FABLE-BEGIN'), i1 = src.indexOf('/* FABLE-END */');
  if (i0 >= 0 && i1 > i0) src = src.slice(0, i0) + block + src.slice(i1 + '/* FABLE-END */'.length);
  else src += '\n' + block + '\n';
  fs.writeFileSync(tf, src);
  console.log('apdaila-lubu-sablonai.js FABLE blokas:', rows.length, 'tipų', rows.reduce((s, r) => s + r[10].length, 0), 'spalvų', JSON.stringify(unit));
})();
