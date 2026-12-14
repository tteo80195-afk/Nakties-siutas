/* Namo konfigūratorius — GRK-09: lapas „Sklypo planas M 1:500“ statybos leidimui (PDF ir DXF).
   Brėžinys – tas pats sklypo planas kaip PP pakete (pdf-pp.js, DR.kinds.site: riba su kampų numeriais, pastatas ir stogas,
   atstumai iki kiekvienos ribos, žemės žymės, šiaurės rodyklė, P vietos), papildytas įvažiavimu (rodyklė ties sklypo riba ir plotis).
   Lape: spaudas, užstatymo rodiklių lentelė (N.Norms.siteInfoRows – tie patys skaičiai kaip normų patikroje), atstumų iki ribų
   lentelė su normos reikalavimu (N.siteEdgeDims), sutartiniai ženklai ir pastabos (ribų kilmė: LKS-94 ar atsekta iš kadastro plano).
   API: N.SitePlanSheet.pdf(p) → { blob, info }, .dxf(p) → { text, info }, .download(app, 'pdf'|'dxf', btn). */
(function () {
  const N = window.N, G = N.G;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const nf = (v, d) => (v == null || !isFinite(v) ? '—' : N.fmtN(v, d));
  const SP = (N.SitePlanSheet = { last: null });

  /** Įvažiavimai: kur įvažiavimo (driveway) zona kerta sklypo ribą – vidurio taškas, plotis, kraštinė, normalė į sklypą. */
  function entrances(p) {
    const site = N.sitePolygon(p), res = [];
    p.rooms.filter((r) => r.type === 'driveway' && r.level <= 0 && r.pts.length >= 3).forEach((r) => {
      const hits = [];
      site.forEach((a, i) => {
        const b = site[(i + 1) % site.length];
        r.pts.forEach((u, k) => { const v = r.pts[(k + 1) % r.pts.length], q = G.segInter(a, b, u, v); if (q) hits.push({ q, i }); });
      });
      const byEdge = {};
      hits.forEach((h) => (byEdge[h.i] = byEdge[h.i] || []).push(h.q));
      let best = null;
      Object.keys(byEdge).forEach((k) => {
        const qs = byEdge[k];
        if (qs.length < 2) return;
        let w = 0, pa = null, pb = null;
        qs.forEach((x) => qs.forEach((y) => { const d = G.dist(x, y); if (d > w) { w = d; pa = x; pb = y; } }));
        if (!best || w > best.w) best = { i: +k, w, m: [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2] };
      });
      if (!best) { // zona neišeina iki ribos – artimiausias jos taškas
        let nb = null;
        r.pts.forEach((u) => site.forEach((a, i) => { const pr = G.proj(a, site[(i + 1) % site.length], u); if (!nb || pr.d < nb.d) nb = { d: pr.d, i, m: pr.q }; }));
        if (!nb) return;
        const bb = G.bbox(r.pts);
        best = { i: nb.i, w: Math.min(bb.x1 - bb.x0, bb.y1 - bb.y0), m: nb.m, gap: nb.d };
      }
      const a = site[best.i], b = site[(best.i + 1) % site.length], L = G.dist(a, b) || 1;
      let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
      if (!G.inPoly([best.m[0] + n[0] * 30, best.m[1] + n[1] * 30], site)) n = [-n[0], -n[1]];
      res.push(Object.assign(best, { n, area: G.absArea(r.pts) / 1e4, room: r }));
    });
    return res;
  }
  SP.entrances = entrances;

  function register() {
    const D = N.Drawings;
    if (!D || !D.kinds || D.kinds.sklypas || !D.kinds.site) return;
    D.kinds.sklypas = {
      build: (p, arg, S) => {
        const r = D.kinds.site.build(p, arg, S), out = r.out, u = (mm) => out.u(mm);
        const done = [];
        entrances(p).forEach((e) => {
          const near = done.filter((m) => G.dist(m, e.m) < u(14)).length; done.push(e.m); // šalia esančių įvažiavimų užrašai – vienas po kitu
          const tip = [e.m[0] + e.n[0] * u(1), e.m[1] + e.n[1] * u(1)], tail = [e.m[0] - e.n[0] * u(9), e.m[1] - e.n[1] * u(9)];
          const sd = [-e.n[1], e.n[0]], hw = u(1.6);
          out.ln([tail[0], -tail[1]], [tip[0], -tip[1]], 'cut', { L: 'IVAZIAVIMAS', col: '#2340ff' });
          out.pl([[tip[0] + e.n[0] * u(2.4), -(tip[1] + e.n[1] * u(2.4))], [tip[0] + sd[0] * hw, -(tip[1] + sd[1] * hw)], [tip[0] - sd[0] * hw, -(tip[1] - sd[1] * hw)]], 'view', { f: '#2340ff', L: 'IVAZIAVIMAS' });
          const lab = [tail[0] - e.n[0] * u(3 + near * 3.6), tail[1] - e.n[1] * u(3 + near * 3.6)];
          out.tx(lab[0], -lab[1], t('Įvažiavimas') + ' ' + nf(e.w / 100, 1) + ' m', { h: 2.2, L: 'IVAZIAVIMAS', b: true, col: '#2340ff', halo: true });
        });
        r.info = Object.assign({}, r.info, { entrances: entrances(p).length });
        return r;
      },
      title: () => 'Sklypo planas',
      num: () => 'SP-1',
      notes: () => [],
      list: () => [], // tik šis atskiras lapas (brėžinių komplektas nekeičiamas)
      scales: [500, 1000],
      sub: 'Atstumai metrais, aukščiai metrais nuo ±0,000',
    };
  }
  if (N.Drawings && N.Drawings.kinds && N.Drawings.kinds.site) register(); else document.addEventListener('DOMContentLoaded', register);

  /** Lapo duomenys: mastelis (1:500, jei telpa), rodikliai, atstumai, pastabos. */
  const AREA = { x0: 24, y0: 14, x1: 240, y1: 283 }; // brėžinio zona kairėje (mm); dešinėje – lentelės ir spaudas
  function data(p) {
    register();
    const D = N.Drawings, SR = N.Norms.siteReg(p);
    let S = 500;
    for (const s of [500, 1000, 2000]) { S = s; const bb = D.primsFor(p, 'sklypas', 0, s).bbox(); if ((bb.w * 10) / s <= AREA.x1 - AREA.x0 - 6 && (bb.h * 10) / s <= AREA.y1 - AREA.y0 - 6) break; }
    const rows = N.Norms.siteInfoRows(p, (s) => '(' + s + ')');
    const edges = N.siteEdgeDims ? N.siteEdgeDims(p) : [];
    const ent = entrances(p);
    const src = (p.site && p.site.ntrSrc) || (p.site && p.site.lks ? 'lks' : 'model');
    const notes = [
      src === 'lks' ? t('Sklypo ribos – iš LKS-94 koordinačių (NTR išrašas); kampų numeriai – kaip įvesta.') : src === 'trace' ? t('Sklypo ribos atsektos iš kadastro plano (fonas, mastelis 2 taškais); tikslios koordinatės – iš NTR išrašo ar geodezinės nuotraukos (prielaida – tikslinama).') : t('Sklypo ribos – iš modelio; koordinatės – iš NTR išrašo ar geodezinės nuotraukos (prielaida – tikslinama).'),
      t('Atstumai (m) – nuo labiausiai išsikišusio išorinio sienos paviršiaus iki kiekvienos sklypo ribos; reikalavimas – STR 2.02.12:2026 10 p. (arčiau nei 3 m – tik su kaimyno rašytiniu sutikimu).'),
      t('Aukščiai (m) – santykiniai nuo ±0,000 (1 aukšto grindys).') + (p.site && p.site.z0 != null && p.site.z0 !== '' ? ' ±0,000 = ' + nf(+p.site.z0, 2) + ' (LAS-07).' : ''),
      ent.length ? t('Įvažiavimas – {w} m pločio, iš sklypo {i}–{j} ribos pusės.', { w: nf(ent[0].w / 100, 1), i: ent[0].i + 1, j: ((ent[0].i + 1) % N.sitePolygon(p).length) + 1 }) : t('Įvažiavimas modelyje nenubrėžtas (įrankis „Įvažiavimas“).'),
      t('Juodraštis statybos leidimo dokumentams – tikrina ir pasirašo architektas (projekto vadovas).'),
    ];
    const bad = edges.filter((e) => !e.ok);
    return { S, SR, rows, edges, ent, notes, src, ok: !bad.length || bad.every((e) => e.consent), bad: bad.length };
  }
  SP.data = data;

  async function pdf(p) {
    const L = N._pdfLib, D = N.Drawings, I = data(p);
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a3', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii;
    try {
      const f = await L.loadFont();
      doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal');
      doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold');
      FN = 'WorkSans'; lt = L.uni;
    } catch (e) { console.warn('PDF šriftas', e); }
    const clean = (s) => lt(String(s).replace(/≈/g, '~').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/−/g, '-').replace(/–/g, '-').replace(/„|“/g, '"'));
    const INK = [17, 19, 23], MUT = [93, 101, 115], RED = [198, 40, 40], GREEN = [27, 138, 58], BLUE = [35, 64, 255], ACC = [255, 90, 31], LINE = [205, 209, 216];
    const setF = (mm, b, col) => { doc.setFont(FN, b ? 'bold' : 'normal'); doc.setFontSize(mm * 2.835); doc.setTextColor(...(col || INK)); };
    const T = (s, x, y, o) => doc.text(clean(s), x, y, o);
    // brėžinys (rastras 8 px/mm, kaip PP lapuose), centruotas kairėje zonoje
    const r = D.contentSVG(p, 'sklypas', 0, { S: I.S, pxPerCm: 1, padMm: 3, color: false });
    const vb = r.svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
    const wmm = (+vb[3] * 10) / I.S, hmm = (+vb[4] * 10) / I.S;
    const png = await L.svgToPng(r.svg, Math.round(wmm * 8), Math.round(hmm * 8), 0.9);
    const x0 = (AREA.x0 + AREA.x1) / 2 - wmm / 2, y0 = (AREA.y0 + AREA.y1) / 2 - hmm / 2;
    if (png) doc.addImage(png, 'JPEG', x0, y0, wmm, hmm, undefined, 'FAST');
    doc.setDrawColor(...INK); doc.setLineWidth(0.5); doc.rect(20, 10, 390, 277);
    doc.setLineWidth(0.25); doc.line(243, 10, 243, 287);
    // mastelio liniuotė (20 m)
    { const k = 10 / I.S, len = 2000 * k, xs = 30, ys = 279; doc.setLineWidth(0.3); doc.setDrawColor(...INK); for (let i = 0; i < 4; i++) { if (i % 2 === 0) { doc.setFillColor(...INK); doc.rect(xs + (i * len) / 4, ys, len / 4, 1.4, 'F'); } } doc.rect(xs, ys, len, 1.4); setF(2, false, MUT); T('0', xs, ys - 1); T('10', xs + len / 2, ys - 1, { align: 'center' }); T('20 m', xs + len, ys - 1, { align: 'center' }); T('M 1:' + I.S, xs + len + 6, ys + 1.3); }
    // dešinė juosta: rodikliai
    let x = 248, y = 20;
    setF(4.2, true); T(t('Sklypo planas') + ' M 1:' + I.S, x, y); y += 6;
    setF(3, true, BLUE); T(t('Sklypo ir užstatymo rodikliai'), x, y); y += 4.5;
    setF(2.1, true, MUT); T(t('Rodiklis'), x, y); T(t('Projekte'), x + 64, y); T(t('Riba'), x + 100, y); y += 1.4;
    doc.setDrawColor(...INK); doc.setLineWidth(0.25); doc.line(x, y, x + 157, y); y += 3.6;
    const tableRows = [];
    I.rows.forEach((row) => {
      setF(2.3, false); T(String(row[0]).slice(0, 40), x, y);
      setF(2.3, true, row[3] === false ? RED : INK); T(String(row[1]), x + 64, y);
      setF(2.1, false, MUT); T(String(row[2]).slice(0, 40), x + 100, y);
      if (row[3] != null) { setF(2.3, true, row[3] ? GREEN : RED); T(row[3] ? '+' : 'x', x + 157, y, { align: 'right' }); }
      doc.setDrawColor(...LINE); doc.setLineWidth(0.12); doc.line(x, y + 1.3, x + 157, y + 1.3); y += 4.2;
      tableRows.push(row.slice(0, 4));
    });
    y += 3;
    setF(3, true, BLUE); T(t('Atstumai iki sklypo ribų'), x, y); y += 4.5;
    setF(2.1, true, MUT); T(t('Riba'), x, y); T(t('Ilgis, m'), x + 30, y); T(t('Atstumas, m'), x + 64, y); T(t('Reikia, m'), x + 100, y); y += 1.4;
    doc.setDrawColor(...INK); doc.line(x, y, x + 157, y); y += 3.6;
    const n = N.sitePolygon(p).length;
    I.edges.forEach((e) => {
      setF(2.3, false); T(`${e.i + 1}–${((e.i + 1) % n) + 1}${e.street ? ' (' + t('gatvė') + ')' : ''}`, x, y); T(nf(e.len, 2), x + 30, y);
      setF(2.3, true, e.ok ? INK : RED); T(nf(e.d, 2), x + 64, y);
      setF(2.1, false, MUT); T('≥ ' + nf(e.need, 1) + (e.ok ? '' : e.consent ? ' (' + t('su sutikimu') + ')' : ''), x + 100, y);
      setF(2.3, true, e.ok ? GREEN : e.consent ? ACC : RED); T(e.ok ? '+' : 'x', x + 157, y, { align: 'right' });
      doc.setDrawColor(...LINE); doc.line(x, y + 1.3, x + 157, y + 1.3); y += 4.2;
    });
    // LKS-94 koordinatės
    const lks = p.site && p.site.lks && p.site.lks.pts;
    if (lks && lks.length <= 12) {
      y += 3; setF(3, true, BLUE); T(t('Ribų taškų koordinatės LKS-94, m'), x, y); y += 4.5;
      setF(2.1, true, MUT); T(t('Nr.'), x, y); T('X', x + 30, y); T('Y', x + 64, y); y += 1.4; doc.setDrawColor(...INK); doc.line(x, y, x + 157, y); y += 3.4;
      lks.forEach((q, i) => { setF(2.2, false); T(String(i + 1), x, y); T(q.X.toFixed(2), x + 30, y); T(q.Y.toFixed(2), x + 64, y); y += 3.8; });
    }
    // sutartiniai ženklai
    y += 3; setF(3, true, BLUE); T(t('Sutartiniai ženklai'), x, y); y += 4;
    const leg = (draw, s) => { draw(x, y - 1.2); setF(2.3, false); T(s, x + 14, y); y += 4.6; };
    leg((lx, ly) => { doc.setDrawColor(...RED); doc.setLineWidth(0.6); doc.line(lx, ly, lx + 10, ly); doc.setFillColor(...RED); doc.circle(lx, ly, 0.6, 'F'); }, t('Sklypo riba ir ribos taškas'));
    leg((lx, ly) => { doc.setFillColor(213, 217, 223); doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.rect(lx, ly - 1.5, 10, 3, 'FD'); }, t('Projektuojamas pastatas (išorinis kontūras)'));
    leg((lx, ly) => { doc.setFillColor(203, 204, 206); doc.rect(lx, ly - 1.5, 10, 3, 'F'); doc.setDrawColor(...BLUE); doc.setLineWidth(0.5); doc.line(lx + 1, ly, lx + 8, ly); doc.setFillColor(...BLUE); doc.triangle(lx + 8, ly - 1, lx + 8, ly + 1, lx + 10, ly, 'F'); }, t('Įvažiavimas (danga) ir įvažiavimo vieta'));
    leg((lx, ly) => { doc.setDrawColor(...INK); doc.setLineWidth(0.25); doc.setLineDashPattern([1, 0.6], 0); doc.line(lx, ly, lx + 10, ly); doc.setLineDashPattern([], 0); doc.setFillColor(...INK); doc.triangle(lx, ly, lx + 1.5, ly - 0.6, lx + 1.5, ly + 0.6, 'F'); doc.triangle(lx + 10, ly, lx + 8.5, ly - 0.6, lx + 8.5, ly + 0.6, 'F'); }, t('Atstumas iki sklypo ribos, m'));
    leg((lx, ly) => { setF(3, true, BLUE); T('P', lx + 3, ly + 1.2); }, t('Automobilio stovėjimo vieta'));
    // pastabos
    y += 2; setF(3, true, BLUE); T(t('Pastabos'), x, y); y += 4;
    I.notes.forEach((s, i) => { setF(2.2, false, MUT); const ln = doc.splitTextToSize(clean((i + 1) + '. ' + s), 157); if (y + ln.length * 3.2 > 244) return; ln.forEach((l) => { doc.text(l, x, y); y += 3.2; }); y += 0.6; });
    // spaudas
    const sx = 245, sy = 247, sw = 165, sh = 40, pname = p.name || t('Mano namas');
    doc.setFillColor(255, 255, 255); doc.setDrawColor(...INK); doc.setLineWidth(0.5); doc.rect(sx, sy, sw, sh, 'FD');
    doc.setLineWidth(0.25); doc.line(sx, sy + 10, sx + sw, sy + 10); doc.line(sx, sy + 26, sx + sw, sy + 26);
    [62, 100, 115, 140].forEach((dx) => doc.line(sx + dx, sy + 26, sx + dx, sy + sh));
    doc.setFillColor(...BLUE); doc.rect(sx, sy, 5, 10, 'F'); doc.setFillColor(...ACC); doc.rect(sx + 5, sy, 2, 10, 'F');
    setF(3.4, true); T((t('Namo konfigūratorius') + ' · ' + pname).slice(0, 60), sx + 10, sy + 6.6);
    setF(2.4, false, MUT); T(new Date().toLocaleDateString(N.LOCALE || 'lt-LT'), sx + sw - 2, sy + 6.6, { align: 'right' });
    setF(4.4, true); T(t('Sklypo planas'), sx + 4, sy + 17);
    setF(2.3, false, MUT); T(t('Statybos leidimui – juodraštis. Atstumai ir aukščiai metrais'), sx + 4, sy + 23);
    const cell = (dx, lab, val, sz) => { setF(2, false, MUT); T(lab, sx + dx + 3, sy + 31); setF(sz || 3.2, true); T(val, sx + dx + 3, sy + 36.5); };
    cell(0, t('Projektas'), pname.slice(0, 30), 2.9);
    setF(2, false, MUT); T(t('Projekto vadovas (PV)'), sx + 65, sy + 31); doc.setDrawColor(...MUT); doc.line(sx + 65, sy + 37, sx + 97, sy + 37);
    cell(100, t('Stadija'), 'PP', 3.2);
    cell(115, t('Mastelis'), '1:' + I.S, 3.2);
    cell(140, t('Lapas'), 'SP-1', 3);
    const info = { S: I.S, rows: tableRows, edges: I.edges.map((e) => ({ i: e.i, d: e.d, need: e.need, ok: e.ok })), entrances: I.ent.map((e) => ({ edge: e.i, w: Math.round(e.w) })), src: I.src, lks: lks ? lks.length : 0, north: !!(r.info), mm: { w: wmm, h: hmm } };
    SP.last = info;
    return { blob: doc.output('blob'), info };
  }

  function dxf(p) {
    const D = N.Drawings, I = data(p), S = I.S;
    const out = D.primsFor(p, 'sklypas', 0, S), u = (mm) => (mm * S) / 10;
    const bb = out.bbox();
    // popieriaus koordinatės (mm nuo lapo kairiojo viršutinio kampo) → brėžinio (cm, y aukštyn); brėžinio centras – kairės zonos centre
    const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, pcx = (AREA.x0 + AREA.x1) / 2, pcy = (AREA.y0 + AREA.y1) / 2;
    const P = (px, py) => [cx + u(px - pcx), cy - u(py - pcy)];
    const rect = (x0, y0, x1, y1, L) => out.pl([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], 'thin', { L: L || 'LAPAS' });
    const tx = (px, py, s, h, o) => { const q = P(px, py); out.tx(q[0], q[1], s, Object.assign({ h, a: 'start', L: 'LAPAS' }, o || {})); };
    rect(20, 10, 410, 287); out.ln(P(243, 10), P(243, 287), 'thin', { L: 'LAPAS' });
    // spaudas
    rect(245, 247, 410, 287); out.ln(P(245, 257), P(410, 257), 'thin', { L: 'LAPAS' }); out.ln(P(245, 273), P(410, 273), 'thin', { L: 'LAPAS' });
    [62, 100, 115, 140].forEach((dx) => out.ln(P(245 + dx, 273), P(245 + dx, 287), 'thin', { L: 'LAPAS' }));
    tx(255, 253.6, (t('Namo konfigūratorius') + ' · ' + (p.name || t('Mano namas'))).slice(0, 60), 3.2);
    tx(249, 264, t('Sklypo planas'), 4.4); tx(249, 270, t('Statybos leidimui – juodraštis. Atstumai ir aukščiai metrais'), 2.2);
    [[0, t('Projektas'), (p.name || '').slice(0, 30)], [62, t('Projekto vadovas (PV)'), ''], [100, t('Stadija'), 'PP'], [115, t('Mastelis'), '1:' + S], [140, t('Lapas'), 'SP-1']].forEach(([dx, a, b]) => { tx(248 + dx, 278, a, 1.8); if (b) tx(248 + dx, 284, b, 3); });
    // lentelės
    let y = 20;
    tx(248, y, t('Sklypo planas') + ' M 1:' + S, 4.2); y += 7;
    tx(248, y, t('Sklypo ir užstatymo rodikliai'), 3); y += 5;
    I.rows.forEach((row) => { tx(248, y, String(row[0]).slice(0, 40), 2.2); tx(312, y, String(row[1]), 2.2); tx(348, y, String(row[2]).slice(0, 40), 2); if (row[3] != null) tx(402, y, row[3] ? '+' : 'x', 2.2); y += 4.2; });
    y += 3; tx(248, y, t('Atstumai iki sklypo ribų'), 3); y += 5;
    const n = N.sitePolygon(p).length;
    I.edges.forEach((e) => { tx(248, y, `${e.i + 1}–${((e.i + 1) % n) + 1}`, 2.2); tx(278, y, nf(e.len, 2), 2.2); tx(312, y, nf(e.d, 2), 2.2); tx(348, y, '>= ' + nf(e.need, 1), 2); tx(402, y, e.ok ? '+' : 'x', 2.2); y += 4.2; });
    y += 3; tx(248, y, t('Pastabos'), 3); y += 4.5;
    I.notes.forEach((s, i) => { tx(248, y, ((i + 1) + '. ' + s).slice(0, 110), 1.9); y += 3.4; });
    const text = N.DXF.fromProject(p, { sheets: [{ kind: 'sklypas', arg: 0, S, out, noTitle: true }] });
    return { text, info: { S, layers: [...new Set(out.a.map((e) => e.L))], stats: N.DXF.lastStats } };
  }

  async function download(app, kind, btn) {
    const p = app.p, base = String(p.name || 'namas').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60);
    if (btn) btn.disabled = true;
    try {
      let bytes, name, mime;
      if (kind === 'dxf') { const R = dxf(p); bytes = N.DXF.toBytes(R.text); name = base + ' – sklypo planas M 1-' + R.info.S + '.dxf'; mime = 'application/dxf'; }
      else { app.toast(t('Ruošiamas lapas „Sklypo planas“…')); const R = await pdf(p); bytes = new Uint8Array(await R.blob.arrayBuffer()); name = base + ' – sklypo planas M 1-' + R.info.S + '.pdf'; mime = 'application/pdf'; }
      SP.lastFile = { name, size: bytes.length, kind };
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null;
      if (dl) await dl.save({ filename: name, data: bytes });
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([bytes], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
      app.toast(t('Lapas paruoštas: {n}', { n: name }));
    } catch (e) {
      console.error(e);
      app.toast(t('Lapo paruošti nepavyko.'));
    } finally { if (btn) btn.disabled = false; }
  }
  Object.assign(SP, { pdf, dxf, download });
})();
