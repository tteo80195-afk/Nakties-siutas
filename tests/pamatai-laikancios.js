/* T26: juostiniai pamatai tik po laikančiomis sienomis (išorinės + laikančios vidinės ≥ 15 cm, N.isBearingWall).
   Visuose šablonuose (PAM-01 juostiniai pamatai):
   1) pamatų plano ilgis ≤ išorinis perimetras + laikančių vidinių sienų ilgis;
   2) po pertvara (< 15 cm) pamato nėra – nei pamatų plane, nei pjūviuose;
   3) sąmatos PAM-01 kiekis = perimetras + laikančios vidinės (laisvas ilgis tarp sienų paviršių, TK-101); medžiagų žiniaraščio klojiniai = 2,2 m²/m × (PAM-01 + gilinimo priedas × daugiklis).
   Paleidimas: node tests/pamatai-laikancios.js (laisvas prievadas). Ataskaita – docs/reports/pamatai-laikancios.md. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0);
const REP = path.join(__dirname, '..', 'docs', 'reports');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(1200);
  const R = await pg.evaluate(() => {
    const G = N.G, out = [];
    const inPolyD = (q, P) => G.inPoly(q, P);
    // + kontrolinis atvejis: seimos-100 su nupiešta 20 cm laikančia vidine siena (pamatas po ja turi atsirasti)
    const CASES = N.TEMPLATES.map((tp) => ({ id: tp.id, build: () => N.normalize(tp.build()) })).concat([{ id: 'seimos-100 + laikanti 20 cm', bear: true, build: () => {
      const p = N.normalize(N.TEMPLATES.find((x) => x.id === 'seimos-100').build());
      const bb = G.bbox(N.levelPolys(p, 0).flat()), x = Math.round((bb.x0 + bb.x1) / 2 / 10) * 10;
      p.walls = (p.walls || []).concat([{ id: N.uid('w'), level: 0, a: [x, bb.y0 + 100], b: [x, bb.y1 - 100], t: 20, ext: false }]);
      return p;
    } }]);
    for (const tp of CASES) {
      const p = tp.build();
      p.exterior.foundation = 'PAM-01'; p._rev = (p._rev || 0) + 1; // visi šablonai – su juostiniais pamatais
      const lv = p.levels.map((l) => l.idx).filter((i) => N.levelPolys(p, i).length).sort((a, b) => a - b);
      const lo = lv[0], g = N.levelGeom(p, lo);
      const len = (ws) => ws.reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
      const ext = g.walls.filter((w) => w.ext && w.kind !== 'fence');
      let per = len(ext);
      if (lo < 0 && lv.includes(0)) { const base = N.levelPolys(p, lo); per += len(N.levelGeom(p, 0).walls.filter((w) => w.ext && !base.some((q) => G.inPoly([(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], q)))); }
      const bearInt = len(g.walls.filter((w) => !w.ext && w.kind !== 'fence' && N.isBearingWall(w)));
      // K3: sąmatoje laikančių vidinių sienų ilgis – laisvas (tarp kitų sienų paviršių, TK-101 – sandūroje pamatas neskaičiuojamas dukart),
      // ne ašimis: tas pats skaičiavimas kaip PAM-01 (N.Core.takeoff.ctx(p).bearIntLen)
      const bearFree = N.Core && N.Core.takeoff && N.Core.takeoff.ctx ? N.Core.takeoff.ctx(p).bearIntLen(lo) : bearInt;
      const parts = g.walls.filter((w) => !w.ext && w.kind !== 'fence' && !N.isBearingWall(w) && (w.t || 0) < 15 && G.dist(w.a, w.b) > 100);
      const allInt = len(g.walls.filter((w) => !w.ext && w.kind !== 'fence'));
      // pamatų planas
      const fr = N.Drawings.contentSVG(p, 'found', 0, { S: 100, pxPerCm: 0.2 });
      const fInfo = fr.info || {};
      const prims = N.Drawings.primsFor(p, 'found', 0, 100).a.filter((e) => e.t === 'pl' && e.c !== false && e.f === '#b9bdc3');
      const underPart = parts.filter((w) => { const m = [(w.a[0] + w.b[0]) / 2, -(w.a[1] + w.b[1]) / 2]; return prims.some((e) => inPolyD(m, e.pts)); });
      // pjūviai: betono (conc) stačiakampiai po pertvaromis – pertvaros vietoje pjūvio horizontalėje negali būti pamato po grindimis
      let secUnder = 0, secChecked = 0;
      if (lo >= 0) {
        for (const sec of N.Drawings.sectionsFor(p)) {
          const fr2 = N.Drawings.secFrame(sec);
          const a = N.Drawings.primsFor(p, 'sect', sec, 100).a.filter((e) => e.t === 'pl' && e.pat === 'conc');
          parts.forEach((w) => {
            // pertvaros ir pjūvio linijos sankirta
            const d0 = (w.a[0] * fr2.v[0] + w.a[1] * fr2.v[1]) - fr2.d0, d1 = (w.b[0] * fr2.v[0] + w.b[1] * fr2.v[1]) - fr2.d0;
            if (d0 * d1 > 0 || Math.abs(d0 - d1) < 1) return;
            const t = d0 / (d0 - d1), q = [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t];
            const h = q[0] * fr2.hx[0] + q[1] * fr2.hx[1];
            if (ext.some((e) => G.proj(e.a, e.b, q).d < (e.t || 40) / 2 + 30)) return; // prie išorinės sienos – jos pamatas
            secChecked++;
            if (a.some((e) => { const xs = e.pts.map((v) => v[0]), ys = e.pts.map((v) => v[1]); return Math.min(...xs) < h && Math.max(...xs) > h && Math.max(...ys) < 0 && Math.min(...ys) < -60; })) secUnder++;
          });
        }
      }
      // sąmata ir medžiagos
      const est = N.estimate(p), pam = est.lines.filter((l) => l.id === 'PAM-01');
      const base = pam.find((l) => !l.mult || l.mult === 1), extra = pam.filter((l) => l !== base);
      const bom = N.BOM(p, Object.assign({}, est, { lines: pam })).find((x) => x.name === 'Klojiniai' && x.unit === 'm²'); // tik juostinių pamatų (PAM-01) klojiniai
      const bomAll = N.BOM(p, est).find((x) => x.name === 'Klojiniai' && x.unit === 'm²');
      const formExp = 2.2 * ((base ? base.qty : 0) + extra.reduce((s, l) => s + l.qty * (l.mult || 1), 0));
      const old = per + allInt * 0.4 + extra.reduce((s, l) => s + l.qty, 0); // senoji formulė (prieš T26): perimetras + 40 % visų vidinių + gilinimo priedas be daugiklio
      out.push({
        id: tp.id, bearCase: !!tp.bear, lo, per: +per.toFixed(2), bearInt: +bearInt.toFixed(2), bearFree: +bearFree.toFixed(2), allInt: +allInt.toFixed(2), parts: parts.length,
        fLen: +(fInfo.len || 0).toFixed(2), fMinT: fInfo.minT, underPart: underPart.length, secChecked, secUnder,
        pam: base ? base.qty : null, form: bom ? +bom.qty.toFixed(1) : 0, formAll: bomAll ? +bomAll.qty.toFixed(1) : 0, formExp: +formExp.toFixed(1), formOld: +(2.2 * old).toFixed(1),
      });
    }
    return out;
  });
  await b.close(); srv.close();
  R.forEach((x) => {
    x.ok = (!x.bearCase || (x.bearInt > 5 && x.fLen > x.per + 5)) && x.fLen <= x.per + x.bearInt + 0.05 && x.underPart === 0 && x.secUnder === 0 && (x.lo < 0 || (x.pam != null && Math.abs(x.pam - (x.per + x.bearFree)) < 0.2)) && Math.abs(x.form - x.formExp) <= Math.max(1, x.formExp * 0.01) /* žiniaraštis apvalina */ && (x.fMinT == null || x.fMinT >= 15);
    if (!x.ok && process.env.DBG) console.log(JSON.stringify(x));
    console.log(`${x.ok ? 'OK  ' : 'FAIL'} ${x.id}: pamatai ${x.fLen} m ≤ ${x.per} + ${x.bearInt} m; po pertvaromis plane ${x.underPart}, pjūviuose ${x.secUnder}/${x.secChecked}; PAM-01 ${x.pam} (= ${x.per} + laisvas ${x.bearFree}); klojiniai ${x.form} m² (buvo ~${x.formOld})`);
  });
  const pass = R.filter((x) => x.ok).length, fine = pass === R.length && !errs.length;
  const md = ['# T26: pamatai tik po laikančiomis sienomis', '',
    `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/pamatai-laikancios.js\` · visi ${R.length} šablonai su juostiniais pamatais (PAM-01).`, '',
    `**Rezultatas: ${pass}/${R.length}${errs.length ? `, konsolės klaidų ${errs.length}` : ', konsolės klaidų 0'}.**`, '',
    'Taisyklė (`N.isBearingWall`, model.js): pamatas – po išorine siena, po siena, pažymėta laikančia (`bearing: true` arba `kind: \'bearing\'`), ir po vidine siena, ne plonesne kaip 15 cm (mūrinė). Lengvos pertvaros (< 15 cm, numatytoji 12 cm) stovi ant grindų plokštės. Taikoma pamatų planui, pjūviams, DXF (tie patys brėžinio primityvai), sąmatai (PAM-01 / PAM-03 kiekis) ir medžiagų žiniaraščiui. 3D pamatų po vidinėmis sienomis nebraižo (tik cokolis po išorinėmis) – keisti nereikėjo.', '',
    'Medžiagos: pamatų gilinimo iki įšalo / pakopų priedas (antra PAM-01 eilutė su daugikliu) anksčiau žiniaraštyje skaičiuotas kaip pilnas pamatas (daugiklis neįvertintas) – dabar betonas, armatūra ir klojiniai dauginami iš daugiklio.', '',
    '| Šablonas | Išorinis perimetras, m | Laikančios vidinės, m | Visos vidinės, m | Pamatų plane, m | Po pertvaromis (planas / pjūviai) | PAM-01, m | PAM-01 klojiniai, m² | Buvo (sena formulė), m² | Visi klojiniai (su rūsio sienomis ir kt.), m² |', '|---|---|---|---|---|---|---|---|---|---|',
    ...R.map((x) => `| ${x.id} | ${x.per} | ${x.bearInt} | ${x.allInt} | ${x.fLen} | ${x.underPart} / ${x.secUnder} iš ${x.secChecked} | ${x.pam ?? '— (rūsys)'} | ${x.form} | ${x.formOld} | ${x.formAll} |${x.ok ? '' : ' **NE**'}`), '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'pamatai-laikancios.md'), md.join('\n') + '\n');
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  console.log(`PAMATAI PO LAIKANČIOMIS: ${fine ? 'OK' : 'KLAIDA'} ${pass}/${R.length}`);
  process.exit(fine ? 0 : 1);
})();
