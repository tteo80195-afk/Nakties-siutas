/* EKRANAS – KRITIKA 1330 #7: priestatai (portikas / kolonada, balkonas, stogelis, erkeris) fasado brėžinyje; pjūvio perspektyvoje – apdailintos sienos.
   node tests/ekranas-fasadas.js   („EKRANAS FASADAS: OK n/n“) */
const L = require('./kokybe/lib.js');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas');
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 400) : '')); };
(async () => {
  const A = await L.open({ viewport: { width: 1440, height: 900 } }), pg = A.pg;
  await L.openTpl(pg, 'inf-2a-1r-3m-01', 60000); await pg.waitForTimeout(1500);
  const R = await pg.evaluate(() => {
    const p = N.App.p, X = N.IsoreArch, DR = N.Drawings;
    const add = (spec) => X.add(p, spec);
    const res = [add({ type: 'colonnade', side: 'S' }), add({ type: 'balcony', side: 'S', level: 1 }), add({ type: 'porch', side: 'E' }), add({ type: 'bay', side: 'W' })].map((r) => !!(r && r.ok));
    N.App.commit();
    const cnt = (side) => DR.primsFor(p, 'elev', side).a.filter((q) => q.t === 'pl').length;
    const hk = DR.faceHooks.slice(); DR.faceHooks.length = 0;
    const base = { S: cnt('S'), N: cnt('N'), E: cnt('E'), W: cnt('W') };
    hk.forEach((h) => DR.faceHooks.push(h));
    const now = { S: cnt('S'), N: cnt('N'), E: cnt('E'), W: cnt('W') };
    const col = (X.variantOf('colonnade', null).p || {}).rc || '#f1f0ea';
    const cols = DR.primsFor(p, 'elev', 'S').a.filter((q) => q.t === 'pl' && q.f === col).length;
    return { res, base, now, cols, hooks: DR.faceHooks.length };
  });
  chk(R.res.every(Boolean), 'pridėti: kolonada (P), balkonas 2 a. (P), stogelis (R), erkeris (V)', R.res);
  chk(R.now.S - R.base.S >= 6 && R.cols >= 2, `pietų fasade – kolonos (${R.cols}), sija, balkono plokštė ir turėklas (+${R.now.S - R.base.S} paviršiai)`, R);
  chk(R.now.E > R.base.E && R.now.W > R.base.W, `rytų fasade – stogelis (+${R.now.E - R.base.E}), vakarų – erkeris (+${R.now.W - R.base.W})`, R);
  chk(R.now.N - R.base.N <= 2, `šiaurės fasade – tik rytų / vakarų priestatų šonai (+${R.now.N - R.base.N}), be pietų priekių`, R);
  // brėžinio kadras
  const svg = await pg.evaluate(() => N.Drawings.contentSVG(N.App.p, 'elev', 'S', { color: true }));
  const svgS = typeof svg === 'string' ? svg : svg && svg.svg;
  chk(typeof svgS === 'string' && svgS.length > 1000, 'fasado SVG sukurtas');
  if (typeof svgS === 'string') {
    const p2 = await A.b.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
    await p2.setContent(`<html><body style="margin:0;background:#fff">${svgS.replace('<svg', '<svg style="width:1400px;height:800px"')}</body></html>`);
    await p2.screenshot({ path: path.join(OUT, 'kritika1330-7-fasadas-pietu.png') }); await p2.close();
  }
  /* pjūvio perspektyva: atranka išjungta, vidus apdailintas */
  const S = await pg.evaluate(async () => {
    const v = N.App.v3, P3 = N.View3D.prototype, rp = P3.renderPhoto; let st = null;
    v.renderPhoto = async function (o) { const u = await rp.apply(this, arguments); st = { culled: (this._glCulled || []).length, cut: this.cutaway, off: !!N.GL_NASUMAS_OFF }; return u; };
    let r = null; try { r = await N.exportClientPDF_sect(v, N.App.p, { w: 960, h: 600, frames: 1, ao: false }); } finally { delete v.renderPhoto; }
    return { st, url: r && r.url, after: { cut: v.cutaway, off: !!N.GL_NASUMAS_OFF } };
  });
  chk(S.st && S.st.culled === 0 && S.st.cut && S.st.off, 'pjūvio perspektyva: nė vienas vidaus paviršius nepaslėptas (GRAFIKA-L atranka išjungta, LOD – kaip „Be stogo“)', S.st);
  chk(!S.after.cut && !S.after.off, 'po pjūvio – programos nustatymai grąžinti', S.after);
  if (S.url) fs.writeFileSync(path.join(OUT, 'kritika1330-7-pjuvis.jpg'), Buffer.from(S.url.split(',')[1], 'base64'));
  chk(!A.log.err.filter((e) => !/HTTP 404/.test(e)).length, 'be klaidų konsolėje', A.log.err.slice(0, 4));
  await A.close();
  console.log(`EKRANAS FASADAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
