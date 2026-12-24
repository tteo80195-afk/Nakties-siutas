/* EKRANAS – kliento PDF (perimta iš P): K29 svetainė PDF = programoje (5 namai), S49 viršelio pavadinimas telpa (visi šablonai),
   S50 jokio teksto už lapo krašto (kliento ir pilnas PDF).
   Paleidimas: node tests/ekranas-pdf.js   (paskutinė eilutė „EKRANAS PDF: OK n/n“) */
const L = require('./kokybe/lib.js');
const HOUSES = ['inf-1a-0r-4m-03', 'inf-1a-0r-3m-01', 'inf-ma-0r-3m-03', 'g-2-0-5-5', 'inf-2a-1r-3m-01'];
const DUMP = process.env.EK_DUMP; // katalogas: PDF ir programos svetainės kadrai (derinimui)
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 500) : '')); };

// visi doc.text kvietimai: x, plotis, lapas – tikrinama, ar tekstas lapo ribose (S50)
const SPY = () => {
  const J = window.jspdf; if (!J || J.jsPDF._ekSpy) return;
  const orig = J.jsPDF;
  const W = function (...a) {
    const d = new orig(...a); const out = (window._ekTxt = []);
    const tx = d.text.bind(d);
    d.text = function (s, x, y, o) {
      try {
        if (!(o && o.angle)) {
          const pw = d.internal.pageSize.getWidth(), pg = d.internal.getCurrentPageInfo().pageNumber;
          (Array.isArray(s) ? s : [s]).forEach((ln) => {
            const w = d.getTextWidth(String(ln)); const al = o && o.align;
            const x0 = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x;
            if (o && o.maxWidth) return;
            out.push({ s: String(ln).slice(0, 60), x0: +x0.toFixed(1), x1: +(x0 + w).toFixed(1), pw, pg });
          });
        }
      } catch (e) { /* */ }
      return tx(s, x, y, o);
    };
    return d;
  };
  Object.assign(W, orig); W.API = orig.API; W._ekSpy = true; J.jsPDF = W;
};
const overflow = () => (window._ekTxt || []).filter((t) => t.x1 > t.pw - 2 || t.x0 < 2);

(async () => {
  const A = await L.open({ viewport: { width: 1200, height: 800 } }), pg = A.pg;
  /* K29 – tikras kliento PDF, svetainės kadras palyginamas su tuo pačiu kadru programoje */
  for (const id of HOUSES) {
    const has = await pg.evaluate((id) => N.TplPlus.all().some((t) => t.id === id), id);
    if (!has) { chk(false, `${id}: šablonas yra`); continue; }
    await L.openTpl(pg, id, 60000); await pg.waitForTimeout(2500);
    const r = await pg.evaluate(async () => {
      const v = N.App.v3, P3 = N.View3D.prototype, rp = P3.renderPhoto; let cap = null;
      // svetainės kadras – vienintelis renderPhoto ėjimo režime; pozicija ir parinktys įsimenamos
      v.renderPhoto = async function (o) { const u = await rp.apply(this, arguments); if (this.mode === 'walk') cap = { u, o: Object.assign({}, o), pose: { x: this.walk.x, y: this.walk.y, level: this.walk.level, yaw: this.walk.yaw, pitch: this.walk.pitch } }; return u; };
      try { await N.exportClientPDF(N.App.p, v, { renderBudget: 9000 }); } finally { delete v.renderPhoto; }
      if (!cap) return { none: true };
      // programoje: ta pati vieta, pagrindinis langas piešia 2,5 s (kambario apdaila, baldai, šviesa nusistovi)
      v._hold = false; v.walkStart(cap.pose.x, cap.pose.y, cap.pose.level); v.walk.yaw = cap.pose.yaw; v.walk.pitch = cap.pose.pitch; v._applyWalkCam(); v.dirty = true;
      // programinis WebGL: kadras ~1 s, todėl vidaus apšvietimo perėjimas (GRAFIKA-V g.k, ~0,15 s naršyklėje) trunka kelis kadrus – laukiama, kol nusistovi
      await new Promise((q) => setTimeout(q, 2500));
      for (let i = 0; i < 30 && (v.dirty || (v._gv && v._gv.k > 0 && v._gv.k < 1)); i++) await new Promise((q) => setTimeout(q, 500));
      const app = await rp.call(v, Object.assign({}, cap.o, { settle: false }));
      v.setMode('orbit');
      const px = async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = 48; c.height = 30; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 48, 30); return x.getImageData(0, 0, 48, 30).data; };
      const a = await px(cap.u), c = await px(app); let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]);
      // turinys (apdaila, baldai, grindys) – palyginama suvienodinus vidutinį šviesumą; likęs nedidelis ekspozicijos skirtumas – atskirai
      const mean = (q) => { let m = 0; for (let i = 0; i < q.length; i += 4) m += q[i] + q[i + 1] + q[i + 2]; return m / (q.length / 4 * 3); };
      const ka = mean(c) / Math.max(1, mean(a)); let dn = 0; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) dn += Math.abs(Math.min(255, a[i + j] * ka) - c[i + j]);
      return { dn: +(dn / (a.length / 4 * 3)).toFixed(1), d: +(d / (a.length / 4 * 3)).toFixed(1), exp: +ka.toFixed(3), last: N.exportClientPDF.last, o: cap.o, imgs: [cap.u, app] };
    });
    if (DUMP && r.imgs) r.imgs.forEach((u, i) => require('fs').writeFileSync(`${DUMP}/${id}-${i ? 'programa' : 'pdf'}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
    if (r.imgs) delete r.imgs;
    chk(!r.none && r.dn < 18 && r.d < 24 && Math.abs(r.exp - 1) < 0.2, `${id}: K29 – PDF svetainė = programoje: turinys ${r.dn} iš 255 (riba 18), šviesumas ×${r.exp}, be suvienodinimo ${r.d} (pliki blokai buvo 52)`, r);
  }
  /* KRITIKA 1330 #8 – viršelyje ir galerijoje namas 60–70 % kadro pločio (ne mažytis su keliu ir kaimynais) */
  for (const id of ['inf-2a-1r-3m-01', 'g-2-0-5-5']) {
    await L.openTpl(pg, id, 60000); await pg.waitForTimeout(1500);
    const F = await pg.evaluate(async () => {
      const v = N.App.v3, P3 = N.View3D.prototype, rp = P3.renderPhoto, shots = [];
      N.exportClientPDF_frame.log = [];
      v.renderPhoto = async function (o) { const u = await rp.apply(this, arguments); if (this.mode !== 'walk') shots.push(u); return u; };
      try { await N.exportClientPDF(N.App.p, v, { renderBudget: 9000 }); } finally { delete v.renderPhoto; }
      return { log: N.exportClientPDF_frame.log, shots: shots.slice(0, 2) };
    });
    if (DUMP) F.shots.forEach((u, i) => require('fs').writeFileSync(`${DUMP}/${id}-${i ? 'virselis' : 'diena'}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
    const L2 = F.log.slice(0, 2);
    chk(L2.length === 2 && L2.every((q) => (q.w >= 0.58 && q.w <= 0.72) || (q.h >= q.hmax - 0.02 && q.w <= 0.72 && q.w >= 0.4)), `${id}: #8 – diena ir viršelis: namas ${L2.map((q) => Math.round(q.w * 100) + ' %').join(' / ')} kadro pločio (riba 60–70 %)`, L2);
    chk(L2.length === 2 && L2[1].phi >= L2[0].phi && L2[1].phi >= 1.3, `${id}: #8 – viršelio kamera žemai (φ ${L2[1] && L2[1].phi})`, L2);
  }
  /* KRITIKA 1500 #7 – pilnas PDF (galerija ir viršelis, pjūvio perspektyva) Aruodo kopijose 37, 38, 14: namas ≥ 60 % pločio, pjūvyje apdaila */
  for (const id of ['37-kabantis-kubas', '38-dvaras-oficinos', '14-mansardinis-rusio-garazas']) {
    const P = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'ekranas', `aruodas-${id}.json`), 'utf8'));
    await pg.evaluate((P) => N.App.setProject(P, true), P);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !N.App.v3._busy && !N.App.v3._compiling, null, { timeout: 120000 }); await pg.waitForTimeout(2000);
    const F = await pg.evaluate(async () => {
      const v = N.App.v3, P3 = N.View3D.prototype, rp = P3.renderPhoto, shots = []; let sect = null; N.exportClientPDF_frame.log = []; N.App.galleryBudget = 6000;
      v.renderPhoto = async function (o) { const u = await rp.apply(this, arguments); if (this.cutaway) sect = { culled: (this._glCulled || []).length, off: !!N.GL_NASUMAS_OFF, u }; else if (this.mode !== 'walk') shots.push(u); return u; };
      try { await N.exportPDF(N.App.p, v, { kind: 'full' }); } catch (e) { return { err: String(e && e.message || e) }; } finally { delete v.renderPhoto; N.App.galleryBudget = null; }
      return { log: N.exportClientPDF_frame.log, shots: shots.slice(0, 1), sect };
    });
    if (F.err) { chk(false, `${id}: pilnas PDF`, F.err); continue; }
    if (DUMP) { F.shots.forEach((u) => require('fs').writeFileSync(`${DUMP}/${id}-pilnas-virselis.jpg`, Buffer.from(u.split(',')[1], 'base64'))); if (F.sect) require('fs').writeFileSync(`${DUMP}/${id}-pilnas-pjuvis.jpg`, Buffer.from(F.sect.u.split(',')[1], 'base64')); }
    const L0 = F.log.filter((q) => q.phi > 1);
    chk(L0.length >= 1 && L0.every((q) => q.w >= 0.6 || (q.h >= q.hmax - 0.02 && q.w >= 0.4)), `${id}: pilno PDF viršelis / galerija – namas ${L0.map((q) => Math.round(q.w * 100) + ' %').join(', ')} pločio (≥ 60 % arba visas aukštis)`, L0);
    chk(!F.sect || (F.sect.culled === 0 && F.sect.off), `${id}: pilno PDF pjūvio perspektyva – vidus nepaslėptas (apdaila, baldai)`, F.sect && { culled: F.sect.culled, off: F.sect.off });
  }
  /* S49 – visų šablonų pavadinimai telpa viršelyje (tas pats šriftas ir plotis kaip pdf-client.js) */
  const S = await pg.evaluate(async () => {
    const Lb = N._pdfLib; await Lb.loadPdf(); const f = await Lb.loadFont(); const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
    doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); doc.setFont('WorkSans', 'bold');
    const maxW = 297 - 28, names = N.TplPlus.all().map((t) => t.name).filter(Boolean), bad = [], two = [];
    let minPt = 99;
    for (const s0 of names) { const s = Lb.uni(s0); const ft = Lb.fitTitle(doc, s, maxW, 26, 16, 1); doc.setFontSize(ft.pt); minPt = Math.min(minPt, ft.pt); if (ft.lines.some((ln) => doc.getTextWidth(ln) > maxW + 0.01) || ft.lines.length > 2) bad.push(s0); if (ft.lines.length > 1) two.push(s0); }
    const longest = names.slice().sort((a, b) => b.length - a.length)[0];
    return { n: names.length, bad, two: two.length, minPt, longest };
  });
  chk(S.n >= 200 && !S.bad.length, `S49 – ${S.n} šablonų pavadinimai telpa viršelio plotyje (mažiausias ${S.minPt} pt, dviem eilutėm ${S.two})`, S.bad.slice(0, 5));
  /* S49 + S50 – tikras viršelis su ilgiausiu pavadinimu (be 3D kadrų): pavadinimas virš skaičių; joks tekstas neišeina už lapo */
  await L.openTpl(pg, HOUSES[0], 60000);
  const C = await pg.evaluate(async ([SPYs, longest]) => {
    eval('(' + SPYs + ')')();
    N.App.p.name = longest + ' – ' + longest; N._pdfFast = true;
    try { await N.exportClientPDF(N.App.p, N.App.v3, {}); } finally { N._pdfFast = false; }
    const cv = N.exportClientPDF.cover, over = (window._ekTxt || []).filter((t) => t.x1 > t.pw - 2 || t.x0 < 2);
    return { cv, over: over.slice(0, 6), n: (window._ekTxt || []).length };
  }, [SPY.toString(), S.longest]);
  chk(C.cv && C.cv.titleW <= C.cv.maxW + 0.01 && C.cv.lines <= 2, `S49 – ilgas pavadinimas (${C.cv && C.cv.lines} eil., ${C.cv && C.cv.titlePt} pt) telpa lapo plotyje`, C.cv);
  chk(C.cv && C.cv.titleBottom < C.cv.kpiTop && C.cv.kpiBottom < C.cv.pageH - 3, 'S49 – pavadinimas neužlipa ant ploto / kainos (skaičiai – žemiau), viskas lape', C.cv);
  chk(C.n > 50 && !C.over.length, `S50 – kliento PDF: ${C.n} teksto eilučių, nė viena neišeina už lapo krašto`, C.over);
  /* S50 – pilnas PDF (turinys ir kt.) */
  const F = await pg.evaluate(async () => {
    N._pdfFast = true;
    try { await N.exportPDF(N.App.p, N.App.v3, { kind: 'full' }); } catch (e) { return { err: String(e && e.message || e) }; } finally { N._pdfFast = false; }
    const T = window._ekTxt || [], over = T.filter((t) => t.x1 > t.pw - 2 || t.x0 < 2);
    return { n: T.length, over: over.slice(0, 8) };
  });
  chk(!F.err && F.n > 100 && !F.over.length, `S50 – pilnas PDF: ${F.n} teksto eilučių, nė viena neišeina už lapo krašto`, F.err || F.over);
  chk(!A.log.err.filter((e) => !/HTTP 404/.test(e)).length, 'be klaidų konsolėje', A.log.err.slice(0, 4));
  await A.close();
  console.log(`EKRANAS PDF: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
