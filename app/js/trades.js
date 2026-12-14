/* Namo konfigūratorius — paketai rangovams pagal darbų rūšį (GRK-03).
   Vienu paspaudimu – ZIP vienam rangovui: PDF (A3, tik susiję brėžiniai, mazgai, lentelės, pastabos ir prielaidos) + CSV
   (kiekiai iš sąmatos ir rūšies lentelės). Pvz., elektrikui – elektros planai, taškų žiniaraštis, skydo grupės ir kabelių
   kiekiai, bet ne stogo mazgai. Brėžiniai – tie patys drawings.js lapai (su revizijomis), inžinerija – engineering.js duomenys,
   kiekiai – N.estimate eilutės, filtruotos pagal rūšį (tos pačios kaip sąmatoje).
   API: N.Trades.LIST, N.Trades.build(app|{p}, id) → {name, files, info}, N.Trades.export(app, id), N.Trades.ui(app). */
(function () {
  const N = (window.N = window.N || {});
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TR = (N.Trades = { last: null });
  const levels = (p) => N.groundLevels(p).concat(p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length)).sort((a, b) => a - b);
  const isVent = (l) => /ortak|rekuper|difuz|vėdin|ventil/i.test(l.name || '');
  const OPN = (l) => /^(LAN|DUR)-/.test(l.id) || (l.stage === 'openings');
  const fmtQ = (v) => (Math.round(v * 100) / 100).toLocaleString('lt-LT').replace(/ /g, ' ');
  // TK-403: pinigai dokumente – 2 skaitmenys po kablelio (N.Core.num2), kad eilučių suma sutaptų su „Iš viso“; CSV – be tūkstančių tarpų
  const eur = (v) => (N.Core && N.Core.num2 ? N.Core.num2(v) : (Math.round(v * 100) / 100).toFixed(2).replace('.', ','));
  const int0 = (v) => Math.round(v).toLocaleString('lt-LT').replace(/ /g, ' ');
  const csvN = (v, d = 2) => (Math.abs(v) < 0.5 / Math.pow(10, d) ? 0 : v).toFixed(d).replace('.', ',');
  const csvQ = (v) => String(Math.round(v * 100) / 100).replace('.', ',');

  /* ---------- Rūšių aprašai ---------- */
  const plans = (p) => levels(p).map((li) => ({ kind: 'plan', arg: li }));
  const sects = (p) => N.Drawings.sectionsFor(p).map((s) => ({ kind: 'sect', arg: s }));
  const elevs = () => N.Drawings.SIDES.map((s) => ({ kind: 'elev', arg: s }));
  const det = (p, ks) => (N.Details ? N.Details.list(p).filter((k) => ks.includes(k)).map((k) => ({ kind: 'det', arg: k })) : []);
  const T_LIST = [
    { id: 'found', name: 'Pamatų darbai', stages: ['prep', 'found'], sheets: (p) => [{ kind: 'found', arg: 0 }].concat(sects(p), det(p, ['found'])),
      notes: ['Pamatų pado gylis ir matmenys – tipiniai; prieš betonuojant būtini geologiniai tyrimai ir konstruktoriaus skaičiavimai.', 'Pamatai – tik po laikančiomis sienomis (išorinės ir vidinės ≥ 15 cm); lengvos pertvaros – ant grindų plokštės.', 'Betonas C25/30, armatūra B500B, hidroizoliacija bituminė (prielaida – tikslinama TDP).'] },
    { id: 'shell', name: 'Mūras ir karkasas', stages: ['shell'], sheets: (p) => plans(p).concat(sects(p), (N.Drawings.kinds.stairs && N.Drawings.kinds.stairs.list(p).length ? [{ kind: 'stairs', arg: 0 }] : []), det(p, ['found', 'slab', 'eave', 'window'])),
      notes: ['Sienų ašys ir matmenys – planuose; sąramos virš angų – sąmatoje (SIE-07), tipas tikslinamas konstruktoriaus.', 'Angų matmenys – mūro angos; langų ir durų žiniaraštis – „Langai ir durys“ pakete.'] },
    { id: 'roof', name: 'Stogas', stages: ['roof'], sheets: (p) => (N.groundLevels(p).length ? [{ kind: 'roof', arg: 0 }] : []).concat(sects(p), elevs(), det(p, ['eave', 'roofceil'])),
      notes: ['Stogo konstrukcija, gegnių skerspjūviai ir žingsnis – tikslinami konstruktoriaus (sniego ir vėjo apkrovos).', 'Lietvamzdžiai – kas ≤ 10 m karnizo; stoglangiai – pagal 3D modelį.'] },
    { id: 'openings', name: 'Langai ir durys', filter: OPN, sheets: (p) => plans(p).concat(elevs(), (N.Drawings.kinds.wsched ? N.Drawings.kinds.wsched.list(p).map((a) => ({ kind: 'wsched', arg: a })) : []), det(p, ['window', 'door'])),
      table: (p) => (N.OpenSched ? [{ title: t('Langų ir durų žiniaraštis'), head: N.OpenSched.HEAD(), rows: N.OpenSched.rows(p), w: [16, 46, 50, 30, 20, 16, 18, 20, 22, 22, 40] }] : []),
      notes: ['Matmenys – mūro angos; gaminio matmenis gamintojas tikslina vietoje (montavimo tarpai).', 'Šiltas montavimas (LAN-06): sandarinimo juostos iš vidaus ir lauko; palangės – pagal žiniaraštį.'] },
    { id: 'elec', name: 'Elektra', filter: (l) => /^ELE-/.test(l.id), eng: { elec: true }, table: (p) => elecTables(p),
      notes: ['Elektros instaliacija – automatinis pasiūlymas pagal planą, ne darbo projektas; projektą rengia ir pasirašo atestuotas elektros projektuotojas.', 'Kabelio ilgis: nuo skydo iki artimiausio taško ir toliau iki kito (stačiakampiai atstumai), su nuleidimais nuo lubų, + 1,5 m skyde, × 1,15 atsarga.', 'Visos grandinės – per 30 mA nuotėkio srovės reles (HD 60364-4-41; punktas – prielaida, tikslinamas).'] },
    { id: 'plumb', name: 'Santechnika ir šildymas', filter: (l) => l.stage === 'mep' && /^INZ-|^APL-ZEM-01|^PAR-06/.test(l.id) && !isVent(l), eng: { plumb: true, heat: true }, table: (p) => plumbTables(p),
      notes: ['Vandentiekio, nuotekų ir šildymo schemos – automatinis pasiūlymas pagal planą; darbo projektą rengia atestuotas projektuotojas.', 'Vamzdžių skersmenys ir nuolydžiai – tikslinami projekte; nuotekų nuolydis ≥ 2 %.'] },
    { id: 'finish', name: 'Apdaila', stages: ['interior', 'facade'], filter: (l) => (l.stage === 'interior' || l.stage === 'facade') && !OPN(l) && !/^ELE-/.test(l.id), sheets: (p) => plans(p).concat(N.Drawings.intRooms(p).map((r) => ({ kind: 'int', arg: r.id })), elevs()),
      notes: ['Apdailos medžiagos ir spalvos – pagal patalpų eksplikaciją ir išklotines; plytelių išdėstymą tikslina plytelių klojėjas.', 'Kiekiai – grynieji plotai; atliekoms ir pjovimui pridėkite 5–10 % (prielaida – tikslinama).'] },
  ];
  TR.LIST = T_LIST;

  /* ---------- Elektra: taškų žiniaraštis, skydo grupės, kabeliai ---------- */
  function elecTables(p) {
    const E = N.Eng, d = E && E.view(p);
    if (!d) return [];
    const rn = (id) => { const r = p.rooms.find((x) => x.id === id); return r ? r.name || (N.ROOM_TYPES[r.type] || {}).name || '' : t('lauke'); };
    const pts = (d.elec || []).filter((q) => q.t !== 'panel');
    const agg = new Map();
    pts.forEach((q) => {
      const k = q.level + '|' + (q.out ? '_out' : q.room || '') + '|' + q.t + '|' + (q.n || 1);
      const a = agg.get(k) || { li: q.level, room: q.out ? t('lauke') : rn(q.room), type: (E.TNAME[q.t] || q.t) + ((q.n || 1) > 1 ? ' ×' + q.n : ''), n: 0, c: new Set() };
      a.n++; if (q.c) a.c.add('C' + q.c); agg.set(k, a);
    });
    const rowsP = [...agg.values()].sort((a, b) => a.li - b.li || a.room.localeCompare(b.room) || a.type.localeCompare(b.type)).map((a) => [N.levelName(a.li), a.room, a.type, a.n, [...a.c].join(', ')]);
    const out = [{ title: t('Elektros taškų žiniaraštis'), head: [t('Aukštas'), t('Patalpa'), t('Taškas'), t('Kiekis'), t('Grandinės')], rows: rowsP, w: [36, 60, 90, 20, 120], sum: t('Iš viso taškų: {n}', { n: pts.length }) }];
    const B = E.board(p, d);
    if (B) {
      const rowsG = [];
      B.groups.forEach((g) => g.list.forEach((x, i) => rowsG.push([i ? '' : `${g.id} ${g.poles}P ${g.a} A, ${g.type}`, 'C' + x.c.n, x.c.name, x.rooms || '', x.brk, x.c.cab.replace('.', ','), x.c.len || 0, x.phase, fmtQ(x.load)])));
      out.push({ title: t('Skydo grupės (automatiniai jungikliai ir nuotėkio relės)'), head: [t('Relė'), t('Gr.'), t('Pavadinimas'), t('Patalpos'), t('Jungiklis'), t('Kabelis'), t('Ilgis, m'), t('Fazė'), t('Galia, kW')], rows: rowsG, w: [44, 14, 70, 80, 22, 22, 18, 16, 20],
        sum: t('Įvadas 3×{a} A (~{kw} kW), skaičiuojamoji galia {d} kW; grandinių {c}, relių {g}.', { a: B.main, kw: fmtQ(B.mainKW), d: fmtQ(B.demand), c: B.list.length, g: B.groups.length }) });
    }
    const cab = new Map();
    (d.circuits || []).forEach((c) => { const k = c.cab; const a = cab.get(k) || { cab: k, len: 0, n: 0 }; a.len += c.len || 0; a.n++; cab.set(k, a); });
    const rowsC = [...cab.values()].sort((a, b) => b.len - a.len).map((a) => [t('Galios kabelis') + ' ' + a.cab.replace('.', ',') + ' mm²', a.n, a.len, 'm']);
    const Q = E.quantities(p);
    (Q ? Q.lines || Q : []).filter((l) => ['ELE-66', 'ELE-70'].includes(l.id)).forEach((l) => rowsC.push([l.name, '', l.qty, 'm']));
    out.push({ title: t('Kabelių kiekiai'), head: [t('Kabelis'), t('Grandinių'), t('Kiekis'), t('Vnt.')], rows: rowsC, w: [140, 30, 30, 20], sum: t('Galios kabelių iš viso: {m} m', { m: int0([...cab.values()].reduce((s, a) => s + a.len, 0)) }) });
    return out;
  }
  function plumbTables(p) {
    const E = N.Eng, d = E && E.view(p);
    if (!d) return [];
    const rn = (id) => { const r = p.rooms.find((x) => x.id === id); return r ? r.name || (N.ROOM_TYPES[r.type] || {}).name || '' : ''; };
    const agg = new Map();
    (d.plumb || []).concat(d.heat || []).filter((q) => q.t && q.k !== 'ln').forEach((q) => {
      const k = (q.level == null ? '' : q.level) + '|' + (q.room || '') + '|' + q.t + '|' + (q.ft || '');
      const a = agg.get(k) || { li: q.level, room: rn(q.room), type: (q.ft && E.FIXNAME && E.FIXNAME[q.ft]) || E.TNAME[q.t] || q.t, n: 0 };
      a.n++; agg.set(k, a);
    });
    const rows = [...agg.values()].sort((a, b) => (a.li || 0) - (b.li || 0) || a.room.localeCompare(b.room)).map((a) => [a.li == null ? '' : N.levelName(a.li), a.room, a.type, a.n]);
    return rows.length ? [{ title: t('Santechnikos ir šildymo taškai'), head: [t('Aukštas'), t('Patalpa'), t('Taškas'), t('Kiekis')], rows, w: [36, 70, 110, 20] }] : [];
  }

  /* ---------- Kiekiai iš sąmatos ---------- */
  function lines(p, tr) {
    const e = N.estimate(p);
    const f = tr.filter || ((l) => tr.stages.includes(l.stage));
    return (N.BOM_LINES ? N.BOM_LINES(p, e) : e.lines).filter(f); // S5 (E4): kiekiai iš N.Core.takeoff (D.takeoff) per N.BOM_LINES
  }
  const csvCell = (v) => { const x = String(v == null ? '' : v); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };

  /* ---------- Paketas ---------- */
  TR.build = async (app, id, o = {}) => {
    const p = app.p, tr = T_LIST.find((x) => x.id === id);
    if (!tr) throw new Error('nežinoma rūšis ' + id);
    const D = N.Drawings, L = N._pdfLib;
    const base = (app.fileBase ? app.fileBase() : p.name || 'namas').replace(/\s+/g, ' ');
    const date = new Date().toLocaleDateString(N.LOCALE || 'lt-LT');
    const LS = lines(p, tr);
    const tables = tr.table ? tr.table(p) : [];
    const sheets = tr.sheets ? tr.sheets(p) : [];
    const engLv = tr.eng && N.Eng && N.Eng.view(p) ? levels(p).filter((li) => li >= 0 || N.levelPolys(p, li).length) : [];
    // CSV
    const C = [[t('Paketas') + ': ' + t(tr.name), p.name || '', date], [t('Kainos su PVM, eurais.')], [], [t('Kiekiai iš sąmatos')], [t('Etapas'), t('Kodas'), t('Pavadinimas'), t('Kiekis'), t('Vnt.'), t('Medžiagos, €'), t('Darbas, €'), t('Iš viso, €'), t('Darbo val.')]];
    LS.forEach((l) => C.push([t((N.GROUP_NAMES || {})[l.stage] || l.stage), l.id, l.name, csvQ(l.qty), l.unit, csvN(l.m), csvN(l.d), csvN(l.t), csvQ(l.h)]));
    const tot = LS.reduce((s, l) => s + l.t, 0), hrs = LS.reduce((s, l) => s + l.h, 0);
    C.push(['', '', t('Iš viso (su PVM)'), '', '', csvN(LS.reduce((a, l) => a + l.m, 0)), csvN(LS.reduce((a, l) => a + l.d, 0)), csvN(tot), csvQ(hrs)]);
    tables.forEach((tb) => { C.push([], [tb.title], tb.head); tb.rows.forEach((r) => C.push(r)); if (tb.sum) C.push([tb.sum]); });
    C.push([], [t('Pastabos ir prielaidos')]); tr.notes.forEach((n) => C.push([t(n)]));
    const csv = '﻿' + C.map((r) => r.map(csvCell).join(';')).join('\r\n');
    // PDF
    await L.loadPdf();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a3', orientation: 'landscape', compress: true });
    let FN = 'helvetica', lt = L.ascii;
    try { const f = await L.loadFont(); doc.addFileToVFS('WorkSans-Regular.ttf', f.reg); doc.addFont('WorkSans-Regular.ttf', 'WorkSans', 'normal'); doc.addFileToVFS('WorkSans-Bold.ttf', f.bold); doc.addFont('WorkSans-Bold.ttf', 'WorkSans', 'bold'); FN = 'WorkSans'; lt = L.uni; } catch (e) { console.warn('PDF šriftas', e); }
    const clean = (s) => lt(String(s).replace(/≈/g, '~').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/−/g, '-').replace(/–/g, '-').replace(/„|“/g, '"').replace(/×/g, 'x'));
    const INK = [17, 19, 23], MUT = [93, 101, 115], BLUE = [35, 64, 255], ACC = [255, 90, 31], LINE = [205, 209, 216];
    const setF = (mm, b, col) => { doc.setFont(FN, b ? 'bold' : 'normal'); doc.setFontSize(mm * 2.835); doc.setTextColor(...(col || INK)); };
    const T = (s, x, y, oo) => doc.text(clean(s), x, y, oo);
    const pages = [];
    let first = true;
    const newPage = (title, kind) => { if (first) first = false; else doc.addPage('a3', 'landscape'); pages.push({ title, kind, page: doc.internal.getNumberOfPages() }); };
    const head = (title, sub) => {
      doc.setDrawColor(...INK); doc.setLineWidth(0.5); doc.rect(20, 10, 390, 277);
      doc.setFillColor(...BLUE); doc.rect(20, 10, 5, 12, 'F'); doc.setFillColor(...ACC); doc.rect(25, 10, 2, 12, 'F');
      setF(5, true); T(title, 31, 19); setF(2.6, false, MUT); T((sub ? sub + ' · ' : '') + t(tr.name) + ' · ' + (p.name || '') + ' · ' + date, 405, 19, { align: 'right' });
    };
    // 1. Viršelis: turinys, kiekių santrauka, pastabos
    newPage(t('Paketas') + ' – ' + t(tr.name), 'cover');
    head(t('Paketas rangovui') + ': ' + t(tr.name), t('Darbų rūšies paketas'));
    let y = 34;
    setF(3.2, true); T(t('Sudėtis'), 30, y); y += 6;
    setF(2.8, false);
    const toc = sheets.map((s) => (D.titleOf(s.kind, p, s.arg) || '')).concat(engLv.map((li) => t(tr.eng.elec ? 'Elektros planas' : 'Santechnikos ir šildymo planas') + ' – ' + N.levelName(li)), tables.map((x) => x.title), [t('Kiekiai iš sąmatos') + ' (' + LS.length + ' ' + t('eil.') + ')']);
    toc.forEach((s, i) => { if (y < 200) { T((i + 1) + '. ' + s, 34, y); y += 4.6; } });
    y += 4; setF(3.2, true); T(t('Kiekiai ir kaina'), 30, y); y += 6; setF(2.8, false);
    T(t('Sąmatos eilučių: {n}; iš viso {e} € (su PVM), {h} darbo val.', { n: LS.length, e: eur(tot), h: fmtQ(hrs) }), 34, y); y += 8;
    setF(3.2, true); T(t('Pastabos ir prielaidos'), 220, 34); setF(2.7, false, MUT);
    let y2 = 40;
    tr.notes.concat(['Brėžiniai ir kiekiai sugeneruoti iš 3D modelio; prieš vykdant darbus tikslinti pagal techninį darbo projektą (TDP), kurį rengia atestuoti projektuotojai.']).forEach((n) => { doc.splitTextToSize(clean(t(n)), 180).forEach((ln) => { T(ln, 220, y2); y2 += 3.8; }); y2 += 1.5; });
    // 2. Brėžinių lapai
    const PX = o.pxPerMm || 3.2;
    for (const s of sheets) {
      let r;
      try { r = D.sheetSVG(p, s.kind, s.arg, { color: s.kind === 'elev' }); } catch (e) { console.error(e); continue; }
      const png = await L.svgToPng(r.svg, Math.round(420 * PX), Math.round(297 * PX), 0.85);
      newPage(r.title, s.kind + (s.kind === 'det' ? ':' + s.arg : ''));
      if (png) doc.addImage(png, 'JPEG', 0, 0, 420, 297, undefined, 'FAST');
    }
    // 3. Inžinerijos planai
    if (engLv.length) {
      const d = N.Eng.view(p), G = N.G;
      for (const li of engLv) {
        const pts = p.rooms.filter((r) => r.level === li && !N.isOutdoor(r) && r.pts.length >= 3).flatMap((r) => r.pts);
        if (!pts.length) continue;
        const bb = G.bbox(pts), pad = 160, vbW = bb.w + 2 * pad, vbH = bb.h + 2 * pad;
        const k = Math.min(380 / vbW, 245 / vbH), pxW = Math.round(vbW * k * PX), pxH = Math.round(vbH * k * PX), sc = pxW / vbW;
        const css = D.lib && D.lib.PLAN_CSS ? D.lib.PLAN_CSS(100).replace('.wl,.op,.lt{display:none}', '.lt{display:none}') + '.lb{text-anchor:middle;font-family:Helvetica,Arial,sans-serif;fill:#555a63}.mu2{fill:#8a8f98}' : '';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bb.x0 - pad} ${bb.y0 - pad} ${vbW} ${vbH}" width="${pxW}" height="${pxH}"><rect x="${bb.x0 - pad}" y="${bb.y0 - pad}" width="${vbW}" height="${vbH}" fill="#fff"/><g class="plan" opacity="0.55"><style>${css}</style>${N.drawLevel(p, li, { scale: 1, labels: true, mono: true, noFurniture: true })}</g>${N.Eng.drawSVG(p, li, tr.eng, { scale: sc, data: d, circuits: !!tr.eng.elec, userItems: true, routed: true })}</svg>`;
        const img = await L.svgToPng(svg, pxW, pxH, 0.86);
        const title = t(tr.eng.elec ? 'Elektros planas' : 'Santechnikos ir šildymo planas') + ' – ' + N.levelName(li);
        newPage(title, 'eng');
        head(title, t('Automatinis pasiūlymas pagal planą, ne darbo projektas'));
        if (img) doc.addImage(img, 'JPEG', 25 + (380 - vbW * k) / 2, 26, vbW * k, vbH * k, undefined, 'FAST');
      }
    }
    // 4. Lentelės
    const table = (tb) => {
      const ws = tb.w || tb.head.map(() => 360 / tb.head.length), k = Math.min(1, 370 / ws.reduce((s, v) => s + v, 0));
      let yy = 0, cont = false;
      const top = () => { newPage(tb.title + (cont ? ' (' + t('tęsinys') + ')' : ''), 'table'); head(tb.title + (cont ? ' (' + t('tęsinys') + ')' : '')); yy = 32; let x = 28; setF(2.4, true, MUT); tb.head.forEach((h, i) => { T(h, x, yy); x += ws[i] * k; }); yy += 1.6; doc.setDrawColor(...LINE); doc.setLineWidth(0.25); doc.line(28, yy, 402, yy); yy += 4.2; cont = true; };
      top();
      tb.rows.forEach((r) => {
        if (yy > 276) top();
        let x = 28; setF(2.45, false);
        r.forEach((v, i) => { const s = String(v == null ? '' : v), max = Math.floor((ws[i] * k) / 1.3); T(s.length > max ? s.slice(0, max - 1) + '…' : s, x, yy); x += ws[i] * k; });
        yy += 4.1;
      });
      if (tb.sum) { if (yy > 276) top(); doc.line(28, yy - 2.8, 402, yy - 2.8); setF(2.7, true); T(tb.sum, 28, yy + 1.5); }
    };
    tables.forEach(table);
    table({ title: t('Kiekiai iš sąmatos'), head: [t('Kodas'), t('Pavadinimas'), t('Kiekis'), t('Vnt.'), t('Medžiagos, €'), t('Darbas, €'), t('Iš viso, €'), t('Darbo val.')], rows: LS.map((l) => [l.id, l.name, fmtQ(l.qty), l.unit, eur(l.m), eur(l.d), eur(l.t), fmtQ(l.h)]), w: [24, 170, 26, 16, 34, 34, 34, 26], sum: t('Iš viso: {e} € (su PVM), {h} darbo val.', { e: eur(tot), h: fmtQ(hrs) }) });
    // puslapių numeriai
    const nP = doc.internal.getNumberOfPages();
    for (let i = 1; i <= nP; i++) { doc.setPage(i); setF(2.2, false, MUT); T(i + ' / ' + nP, 405, 292, { align: 'right' }); }
    const pdf = new Uint8Array(doc.output('arraybuffer'));
    const name = base + ' – ' + t(tr.name).toLowerCase() + ' (paketas).zip';
    const files = [{ name: '01 ' + t(tr.name) + '.pdf', data: pdf, store: true }, { name: '02 ' + t(tr.name) + ' – kiekiai.csv', data: csv }];
    const info = { id, name: tr.name, pages: nP, sheets: pages.filter((x) => x.kind !== 'cover').map((x) => ({ title: x.title, kind: x.kind })), tables: tables.map((x) => ({ title: x.title, rows: x.rows.length })), lines: LS.map((l) => l.id), total: tot, csv };
    TR.last = info;
    return { name, files, info };
  };
  TR.export = async (app, id) => {
    try {
      const tr = T_LIST.find((x) => x.id === id);
      app.toast(t('Ruošiamas paketas: {n}…', { n: t(tr.name) }));
      const r = await TR.build(app, id);
      const z = await N.PermitZip.zip(r.files);
      const ok = await app.saveBlob(new Blob([z.bytes || z], { type: 'application/zip' }), r.name);
      app.toast(ok ? t('Paketas „{n}“ paruoštas: {p} psl. PDF ir CSV.', { n: t(tr.name), p: r.info.pages }) : t('Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.'));
      return r;
    } catch (e) { console.error(e); app.toast(t('Paketo sukurti nepavyko.')); return null; }
  };
  TR.ui = (app) => {
    const p = app.p;
    const cards = T_LIST.map((tr) => {
      const n = lines(p, tr).length;
      return `<button class="btn" value="${tr.id}" style="justify-content:space-between;display:flex;width:100%;margin:4px 0"><span><b>${esc(t(tr.name))}</b></span><span class="mu">${n} ${esc(t('sąmatos eil.'))} · PDF + CSV</span></button>`;
    }).join('');
    app.dialog(`<h2>${esc(t('Paketai rangovams'))}</h2><p class="mu">${esc(t('Vienu paspaudimu – ZIP vienam rangovui: tik susiję brėžiniai, mazgai, lentelės, kiekiai iš sąmatos, pastabos ir prielaidos (PDF) ir kiekiai CSV formatu.'))}</p>
      <div>${cards}</div><div class="row"><button class="btn" value="no">${esc(t('Uždaryti'))}</button></div>`, (v) => { if (v && v !== 'no') TR.export(app, v); });
  };
})();
