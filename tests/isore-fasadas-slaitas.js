/* IŠORĖ K2 (kritika 1630): namo šlaite (41, 45) PDF fasade – atidengtas apatinis aukštas su angomis ir tikra žemės linija; lygiame sklype niekas nesikeičia.
   node tests/isore-fasadas-slaitas.js   („ISORE FASADAS SLAITAS: OK n/n“)
   Brėžinys imamas taip, kaip jį ima kliento PDF: N.PdfClient.elevSVG (jei jo nėra – contentSVG, t. y. senoji eiga). */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'docs', 'reports', 'kadrai', 'isore');
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + JSON.stringify(extra).slice(0, 400) : '')); };
const load = (f) => { let j = JSON.parse(fs.readFileSync(path.join(ROOT, f))); return j.project && j.project.rooms ? j.project : j; };
(async () => {
  const A = await L.open(), pg = A.pg;
  const draw = () => pg.evaluate(() => {
    const p = N.App.p, o = { S: 100, pxPerCm: 1, padMm: 2, color: true };
    const f = N.PdfClient && N.PdfClient.elevSVG ? (s) => N.PdfClient.elevSVG(p, s, o) : (s) => N.Drawings.contentSVG(p, 'elev', s, o);
    const out = {};
    for (const s of ['S', 'N', 'E', 'W']) {
      const r = f(s), ch = r.info.openChains;
      const gr = (r.svg.match(/<polyline points="([^"]+)" class="st-gr"/) || [])[1] || '';
      const ys = gr.split(' ').filter(Boolean).map((q) => +q.split(',')[1]);
      out[s] = { low: ch.ops.filter((q) => q.li < 0).length, ground: ys.length ? Math.round(Math.max(...ys) - Math.min(...ys)) : 0,
        label: /Apatinio aukšto grindys/.test(r.svg), svg: r.svg, w: r.w, h: r.h, same: r.svg === N.Drawings.contentSVG(p, 'elev', s, o).svg };
    }
    // kiek rūsio angų iš tikrųjų yra kiekviename fasade (pagal sienos normalę)
    const n = { S: 0, N: 0, E: 0, W: 0 }, V = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
    N.Drawings._internal.exteriorFaces(p).faces.forEach((q) => { if (q.li < 0 && (q.kind === 'win' || q.kind === 'door')) Object.keys(V).forEach((s) => { if (q.n[0] * V[s][0] + q.n[1] * V[s][1] > 0.5 && q.base) n[s]++; }); });
    return { out, n };
  });
  for (const [id, file] of [['41', 'docs/aruodas/projektai/41-kubas-slaite.json'], ['45', 'tests/isore-fixtures/45-atvirkscias-atriumas.json']]) {
    await pg.evaluate((p) => { N.App.setProject(p); }, load(file)); await pg.waitForTimeout(1500);
    const R = await draw(), S = R.out.S;
    chk(R.n.S >= 3 && S.low === R.n.S, `${id}: pietų fasade matomos visos apatinio aukšto angos (${S.low}/${R.n.S})`);
    chk(S.label, `${id}: pietų fasade – apatinio aukšto grindų žyma`);
    chk(R.out.E.ground >= 200 && R.out.W.ground >= 200, `${id}: šoniniuose fasaduose žemės linija seka šlaitą (aukščių skirtumas E ${R.out.E.ground} cm, W ${R.out.W.ground} cm)`);
    chk(R.out.N.low === 0, `${id}: šiauriniame (įkastame) fasade apatinis aukštas lieka po žeme`, R.out.N.low);
    const gray = ['S', 'E', 'W'].filter((s) => /fill="#7d8188"/.test(R.out[s].svg));
    chk(!gray.length, `${id}: po konsolėmis nėra netikro pilko „pamato“`, gray);
    const p2 = await A.b.newPage({ viewport: { width: 1400, height: Math.round((1400 * S.h) / S.w) }, deviceScaleFactor: 1 });
    await p2.setContent(`<html><body style="margin:0">${S.svg.replace(/width="\d+" height="\d+"/, `width="1400" height="${Math.round((1400 * S.h) / S.w)}"`)}</body></html>`);
    await p2.screenshot({ path: path.join(OUT, `k2-${id}-pietu.png`) }); await p2.close();
  }
  // lygiame sklype su rūsiu – nė simbolio skirtumo nuo ankstesnio brėžinio
  for (const t of ['rusys', 'su-rusiu']) {
    await pg.evaluate((p) => { N.App.setProject(p); }, load(`tests/golden/projects/${t}.json`)); await pg.waitForTimeout(1200);
    const R = await draw(), diff = Object.keys(R.out).filter((s) => !R.out[s].same);
    chk(!diff.length, `${t} (lygus sklypas, rūsys): fasadai nepasikeitė`, diff);
  }
  chk(!A.log.err.length, 'be klaidų konsolėje', A.log.err.slice(0, 4));
  await A.close();
  console.log(`ISORE FASADAS SLAITAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
