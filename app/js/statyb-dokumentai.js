/* STATYB: dokumentai statybininkui – konstrukcijų sluoksnių lentelė ir inžinerijos kiekiai / schemos į esamą PDF ir ZIP paketą (docs/komanda/statybininkas.md).
   Naujų duomenų neskaičiuoja: sluoksniai ir U – N.Statyb.summary(p), inžinerija – N.Statyb.mep(p) ir N.Eng.view(p) (tos pačios trasos, kurias rodo planas).
   Kabliukai P failuose (po vieną eilutę): export.js – N.Statyb.pdfPages(doc, p, lt, MO) po „Inžinerinės sistemos“; permit-zip.js – N.Statyb.zipFiles(p).
   Tik statybininko versijoje (paprastos versijos PDF nesikeičia).
   Išvestys:
     pdfPages  – lapas „Konstrukcijų sluoksniai“ (pjūvio eskizas, sluoksnis, storis, λ, R, U kiekvienai konstrukcijai) ir lapas „Inžinerinių sistemų kiekiai“
                 (inžinerijos SCHEMŲ lapus PDF jau deda N.Eng.pdfPages);
     layersCSV, mepCSV – lentelės Excel'iui (kabliataškis, dešimtainis kablelis);
     dxf       – atskiras DXF (AutoCAD R12, vienetai cm): kiekvieno aukšto inžinerijos schema atskirais sluoksniais (INZ_…) virš patalpų kontūrų ir
                 konstrukcijų pjūviai su sluoksnių lentele (KONSTR_…). Pagrindinis brėžinių DXF (dxf.js) nekeičiamas. */
(function () {
  const N = (window.N = window.N || {});
  const S = (N.Statyb = N.Statyb || {});
  if (!S.summary) return;
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 2 : d).replace('.', N.Statyb.dc));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const builder = (p) => !!(S.isBuilder && S.isBuilder(p));
  /** Konstrukcijos dokumentams: viso namo sprendimai ir kiekviena siena su savais sluoksniais (statyb-sienos.js). */
  const kinds = (p) => {
    const K = S.summary(p).filter((x) => !S.KINDS[x.kind].when || S.KINDS[x.kind].when(p));
    if (S.walls) S.walls(p).filter((w) => w.custom).forEach((w) => { const c = S.calcP(p, w.layers, S.wallKind(w)), P = w.preset ? S.presetOf(S.wallKind(w), w.preset) : null; K.push({ kind: S.wallKind(w), name: 'Siena: ' + w.label, presetName: P ? P.name : 'savi sluoksniai', near: false, custom: true, layers: w.layers, U: c.U, R: c.R, Rl: c.Rl, Rg: c.Rg, ground: c.ground, t: c.t, rows: c.rows, vent: c.vent, wall: w.key }); });
    return K;
  };
  const NOTE = 'U pagal STR 2.01.02:2016 (LST EN ISO 6946; ant grunto – LST EN ISO 13370). Lambda – tipinės projektinės vertės, tikslinamos pagal gaminio deklaraciją. Preliminaru – ne darbo projektas.';

  /* ---------- CSV ---------- */
  const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => '"' + String(c == null ? '' : typeof c === 'string' ? N.Statyb.tr(c) : c).replace(/"/g, '""') + '"').join(';')).join('\r\n') + '\r\n';
  function layersCSV(p) {
    const rows = [['Konstrukcija', 'Tipinis sprendimas', 'Nr.', 'Sluoksnis', 'Storis, mm', 'λ, W/(m·K)', 'R, m²·K/W', 'Įskaičiuota į U', 'Pastaba']];
    kinds(p).forEach((k) => {
      k.rows.forEach((r, i) => rows.push([k.name, k.presetName, i + 1, r.name, r.kind === 'mem' ? '' : fn(r.t, r.t % 1 ? 1 : 0), ['mem', 'air', 'vent', 'gr'].includes(r.kind) ? '' : fn(r.lam, 3), r.counted ? fn(r.R, 3) : '', r.counted ? 'taip' : 'ne', (r.main ? 'pagrindinis šiltinimas' : '') + (r.frac ? ` karkaso dalis ${fn(r.frac * 100, 0)} %` : '')]));
      if (k.ground) rows.push([k.name, k.presetName, '', `Gruntas (LST EN ISO 13370${k.kind === 'floor' ? `: A = ${fn(k.ground.A, 1)} m², P = ${fn(k.ground.P, 1)} m` : `: gylis ${fn(k.ground.z, 2)} m`})`, '', fn(k.ground.lam, 1), fn(k.Rg, 3), 'taip', 'grunto λ – prielaida, tikslinama']);
      rows.push([k.name, k.presetName, '', 'IŠ VISO', fn(k.t, 0), '', fn(k.R, 3), '', `U = ${fn(k.U, 3)} W/(m²·K)${k.custom ? '; sluoksniai pakeisti rankomis' : ''}${k.near ? '; kaina pagal artimiausią įkainį – tikslinama' : ''}`]);
    });
    const RS = S.roofStruct ? S.roofStruct(p) : null;
    if (RS && !RS.flat) {
      rows.push([]);
      rows.push(['Stogo konstrukcija', 'Elementas', '', 'Skerspjūvis, mm', 'Kiekis, vnt', 'Ilgis, m', 'Tūris, m³', '', 'Pastaba']);
      rows.push(['Stogo konstrukcija', 'Gegnės C24', '', RS.sec.name, RS.n, fn(RS.len, 1), fn(RS.m3, 2), '', `kas ${RS.step} cm; ilgiausia ${fn(RS.lenMax, 2)} m; horizontalus tarpatramis iki ${fn(RS.spanMax, 2)} m`]);
      if (RS.hips.n) rows.push(['Stogo konstrukcija', 'Briaunų gegnės', '', RS.hsec ? RS.hsec.name : '', RS.hips.n, fn(RS.hips.len, 1), fn(RS.hips.m3, 2), '', '']);
      if (RS.valleys.n) rows.push(['Stogo konstrukcija', 'Slėnių gegnės', '', RS.hsec ? RS.hsec.name : '', RS.valleys.n, fn(RS.valleys.len, 1), fn(RS.valleys.m3, 2), '', '']);
      rows.push(['Stogo konstrukcija', 'Stogo mediena iš viso', '', '', '', '', fn(RS.m3All, 2), '', 'sąmatoje – STK-01']);
      rows.push(['Stogo konstrukcija', 'Kontrlotos 25×50', '', '', '', fn(RS.counter, 0), '', '', '']);
      rows.push(['Stogo konstrukcija', 'Grebėstai', '', '', '', fn(RS.battens, 0), '', '', '']);
      rows.push(['Stogo konstrukcija', 'Stogo U', '', '', '', '', '', '', `be gegnių įtakos ${fn(RS.uHom, 3)}; su gegnėmis ${fn(RS.uRaf, 3)} W/(m²·K)`]);
      rows.push(['Stogo konstrukcija', 'Sniego apkrova (prielaida)', '', '', '', '', '', '', `s = ${fn(RS.snow.s, 2)} kN/m² plano (LST EN 1991-1-3; sk = 1,6, μ1 = 0,8 – tikslinti pagal vietovę); preliminaru – reikia konstruktoriaus skaičiavimo`]);
    }
    rows.push(['', '', '', NOTE.replace(/Lambda/, 'λ')]);
    return csv(rows);
  }
  function mepCSV(p) {
    const M = S.mep ? S.mep(p) : null, rows = [['Sistema', 'Elementas', 'Kiekis', 'Vnt.', 'Pastaba']];
    if (!M) return csv(rows);
    M.systems.forEach((s) => s.rows.forEach((r) => rows.push([s.name, r.name, fn(r.qty, r.unit === 'm' ? 1 : 0), r.unit, r.note])));
    rows.push([]);
    rows.push(['Patalpa', 'Aukštas', 'Šildymo kontūrai', 'Kontūrų vamzdis, m', 'Tiekimo taškai', 'Ištraukimo taškai', 'Vandens taškai', 'Rozetės', 'Jungikliai', 'Šviestuvai']);
    M.rooms.forEach((r) => rows.push([r.name, N.levelName ? N.levelName(r.level) : r.level, r.loops, fn(r.loopLen, 0), r.sup, r.ext, r.fix, r.sockets, r.switches, r.lights]));
    if (M.heatRooms && M.heatRooms.length) {
      rows.push([]);
      rows.push(['Šildymo galia pagal patalpas', 'Aukštas', 't vidaus, °C', 'Plotas, m²', 'ΦT, W', 'ΦV, W', 'Φ, W', 'W/m²', 'Grindinio šildymo poreikis, W/m²', 'Galimybė, W/m²', 'Trūksta, W']);
      M.heatRooms.forEach((r) => rows.push([r.name, N.levelName ? N.levelName(r.level) : r.level, fn(r.ti, 0), fn(r.A, 1), fn(r.PhiT, 0), fn(r.PhiV, 0), fn(r.Phi, 0), fn(r.wm2, 0), r.qNeed != null ? fn(r.qNeed, 0) : '', r.qCap != null ? fn(r.qCap, 0) : '', fn(r.short, 0)]));
      rows.push(['IŠ VISO', '', `lauke ${fn(M.heatTot.te, 0)} °C`, '', fn(M.heatTot.PhiT, 0), fn(M.heatTot.PhiV, 0), fn(M.heatTot.PhiT + M.heatTot.PhiV, 0), '', `šaltinis ${fn(M.heatTot.size, 0)} kW`]);
    }
    if (M.ventRooms && M.ventRooms.length) {
      rows.push([]);
      rows.push(['Oro kiekiai pagal patalpas, m³/h', 'Aukštas', 'Plotas, m²', 'Žmonės', 'Taisyklė', 'Norma: tiekti', 'Norma: šalinti', 'Projekte: tiekti', 'Projekte: šalinti']);
      M.ventRooms.forEach((r) => rows.push([r.name, N.levelName ? N.levelName(r.level) : r.level, fn(r.A, 1), r.pers || '', r.rule || '', r.reqS || '', r.reqE || '', r.desS || '', r.desE || '']));
      rows.push(['IŠ VISO', '', '', '', `įrenginys ${fn(M.ventTot.unit, 0)} m³/h`, fn(M.ventTot.reqS, 0), fn(M.ventTot.reqE, 0), fn(M.ventTot.S, 0), fn(M.ventTot.E, 0)]);
    }
    if (M.pipes && M.pipes.length) { rows.push([]); rows.push(['Vamzdynai ir ortakiai', 'Skersmuo, mm', 'Ilgis, m']); M.pipes.forEach((x) => rows.push([x.sys, x.d, fn(x.m, 1)])); }
    if (M.board && M.board.list.length) { rows.push([]); rows.push(['Grupė skyde', 'Nr.', 'Patalpos', 'Taškų', 'Įrengta, kW', 'Skaičiuojamoji, kW', 'Automatas', 'Fazė', 'Kabelis', 'Ilgis, m']); M.board.list.forEach((g) => rows.push([g.name, g.n, g.rooms || '', g.pts, fn(g.load, 2), fn(g.dem, 2), g.brk || '', g.phase || '', g.cab || '', fn(g.len, 0)])); }
    rows.push([]);
    rows.push(['Projektavimo pasiūlymas, ne darbo projektas – tikslius skersmenis, galias ir trasas nustato inžinerinių dalių projektuotojai.']);
    return csv(rows);
  }

  /* ---------- DXF (R12 ASCII, cm) ---------- */
  const DL = [['SIENOS', 7], ['PATALPOS', 8], ['TEKSTAS', 2], ['INZ_ELEKTRA', 30], ['INZ_VANDUO_SALTAS', 5], ['INZ_VANDUO_KARSTAS', 1], ['INZ_NUOTEKOS', 34], ['INZ_VED_TIEKIMAS', 3], ['INZ_VED_SALINIMAS', 40], ['INZ_VED_LAUKO', 4], ['INZ_SILDYMAS', 6], ['INZ_SILDYMAS_GRINDINIS', 6], ['KONSTR_SLUOKSNIAI', 7], ['KONSTR_TEKSTAS', 2]];
  const LN_LAYER = { cold: 'INZ_VANDUO_SALTAS', hot: 'INZ_VANDUO_KARSTAS', sewer: 'INZ_NUOTEKOS', sup: 'INZ_VED_TIEKIMAS', ext: 'INZ_VED_SALINIMAS', fresh: 'INZ_VED_LAUKO', exh: 'INZ_VED_LAUKO', heat: 'INZ_SILDYMAS' };
  const PT_LAYER = { elec: 'INZ_ELEKTRA', plumb: 'INZ_VANDUO_SALTAS', vent: 'INZ_VED_TIEKIMAS', heat: 'INZ_SILDYMAS' };
  const dtx = (s) => String(s).replace(/λ/g, 'lambda').replace(/·/g, '*').replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/[Øø]/g, 'D').replace(/→/g, '->').replace(/[\r\n]+/g, ' ');
  function dxf(p) {
    const out = [], g = (...a) => { for (let i = 0; i < a.length; i += 2) out.push(String(a[i]), String(a[i + 1])); }, r3 = (v) => (Math.round(v * 100) / 100).toString();
    g(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_1257', 0, 'ENDSEC');
    g(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, '0.0', 0, 'ENDTAB');
    g(0, 'TABLE', 2, 'LAYER', 70, DL.length);
    DL.forEach(([n, c]) => g(0, 'LAYER', 2, n, 70, 0, 62, c, 6, 'CONTINUOUS'));
    g(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    const cnt = { line: 0, circle: 0, text: 0 }, byLayer = {};
    const use = (L) => { byLayer[L] = (byLayer[L] || 0) + 1; };
    const line = (L, a, b) => { g(0, 'LINE', 8, L, 10, r3(a[0]), 20, r3(a[1]), 11, r3(b[0]), 21, r3(b[1])); cnt.line++; use(L); };
    const circle = (L, c, r) => { g(0, 'CIRCLE', 8, L, 10, r3(c[0]), 20, r3(c[1]), 40, r3(r)); cnt.circle++; use(L); };
    const text = (L, at, h, s) => { g(0, 'TEXT', 8, L, 10, r3(at[0]), 20, r3(at[1]), 40, r3(h), 1, dtx(s)); cnt.text++; use(L); };
    const poly = (L, pts, close) => { for (let i = 0; i + 1 < pts.length; i++) line(L, pts[i], pts[i + 1]); if (close && pts.length > 2) line(L, pts[pts.length - 1], pts[0]); };
    // 1) inžinerijos schemos pagal aukštus (plano y – žemyn, DXF y – aukštyn)
    const d = N.Eng && N.Eng.view ? (() => { try { return N.Eng.view(p); } catch (e) { return null; } })() : null;
    const levels = (p.levels || []).map((l) => (l.idx != null ? l.idx : l.level)).filter((li) => (p.rooms || []).some((r) => r.level === li && r.pts && r.pts.length >= 3)).sort((a, b) => a - b);
    const bb = N.houseBBox ? N.houseBBox(p) : { x0: 0, y0: 0, x1: 2000, y1: 2000, w: 2000, h: 2000 };
    let ox = 0;
    levels.forEach((li) => {
      const T = (q) => [q[0] - bb.x0 + ox, -(q[1] - bb.y0)];
      text('TEKSTAS', [ox, 60], 25, `${N.levelName ? N.levelName(li) : li + ' aukštas'}: inžinerinių sistemų schema`);
      (p.rooms || []).filter((r) => r.level === li && r.pts && r.pts.length >= 3).forEach((r) => { poly('PATALPOS', r.pts.map(T), true); const c = N.G && N.G.centroid ? N.G.centroid(r.pts) : r.pts[0]; text('TEKSTAS', T(c), 12, r.name || (N.ROOM_TYPES[r.type] || {}).name || r.type); });
      try { (N.levelGeom(p, li).walls || []).filter((w) => w.kind !== 'fence').forEach((w) => line('SIENOS', T(w.a), T(w.b))); } catch (e) { /* sienų nėra */ }
      if (d) ['elec', 'plumb', 'vent', 'heat'].forEach((k) => (d[k] || []).filter((x) => x.level === li).forEach((x) => {
        if (x.k === 'ln' && x.pts) poly(LN_LAYER[x.t] || PT_LAYER[k], x.pts.map(T), false);
        else if (x.k === 'pt') {
          if (x.t === 'loop' && x.pts) { poly('INZ_SILDYMAS_GRINDINIS', x.pts.map(T), true); if (x.inner) poly('INZ_SILDYMAS_GRINDINIS', x.inner.map(T), true); return; }
          const L = k === 'plumb' && (x.t === 'stack' || x.t === 'sewer-out') ? 'INZ_NUOTEKOS' : k === 'plumb' && x.t === 'dhw' ? 'INZ_VANDUO_KARSTAS' : k === 'vent' && x.t === 'ext' ? 'INZ_VED_SALINIMAS' : PT_LAYER[k];
          circle(L, T([x.x, x.y]), x.t === 'panel' || x.t === 'unit' || x.t === 'hman' || x.t === 'wman' || x.t === 'stack' ? 10 : 5);
          if (['panel', 'unit', 'hman', 'wman', 'stack', 'dhw', 'inlet', 'sewer-out'].includes(x.t)) text(L, T([x.x + 12, x.y]), 8, (N.Eng.TNAME && N.Eng.TNAME[x.t]) || x.t);
        }
      }));
      ox += bb.w + 600;
    });
    // 2) konstrukcijų pjūviai 1:1 (cm) su sluoksnių lentele
    let oy = -(bb.h + 500);
    text('KONSTR_TEKSTAS', [0, oy + 60], 25, 'Konstrukcijų sluoksniai (pjūviai, cm)');
    let kx = 0;
    kinds(p).forEach((k) => {
      const vert = k.kind === 'wall' || k.kind === 'found' || k.kind === 'base', H = 100;
      let pos = 0;
      text('KONSTR_TEKSTAS', [kx, oy + 20], 12, `${k.name}: U = ${fn(k.U, 3)} W/(m2*K), storis ${fn(k.t / 10, 1)} cm`);
      k.rows.forEach((r, i) => {
        const t = r.kind === 'mem' ? 0 : r.t / 10;
        if (vert) { if (t > 0) poly('KONSTR_SLUOKSNIAI', [[kx + pos, oy], [kx + pos + t, oy], [kx + pos + t, oy - H], [kx + pos, oy - H]], true); else line('KONSTR_SLUOKSNIAI', [kx + pos, oy], [kx + pos, oy - H]); }
        else { if (t > 0) poly('KONSTR_SLUOKSNIAI', [[kx, oy - pos], [kx + H, oy - pos], [kx + H, oy - pos - t], [kx, oy - pos - t]], true); else line('KONSTR_SLUOKSNIAI', [kx, oy - pos], [kx + H, oy - pos]); }
        pos += t;
        text('KONSTR_TEKSTAS', [kx, oy - 130 - i * 14], 8, `${i + 1}. ${r.name}${r.kind === 'mem' ? '' : ' ' + fn(r.t, r.t % 1 ? 1 : 0) + ' mm'}${['mem', 'air', 'vent', 'gr'].includes(r.kind) ? '' : ', lambda ' + fn(r.lam, 3)}${r.counted ? ', R ' + fn(r.R, 3) : ''}`);
      });
      kx += 520;
    });
    text('KONSTR_TEKSTAS', [0, oy - 260], 8, NOTE);
    g(0, 'ENDSEC', 0, 'EOF');
    dxf.last = { cnt, byLayer, levels: levels.length };
    return out.join('\r\n') + '\r\n';
  }

  /* ---------- PDF lapai (A4 gulsčias, 297 × 210 mm) ---------- */
  const rgb = (hex) => { const h = (hex || '#999999').replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function pdfPages(doc, p, lt0) {
    if (!builder(p)) return 0;
    const asc = (s) => String(s).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/λ/g, 'lambda').replace(/·/g, ' ').replace(/→/g, '->').replace(/–/g, '-').replace(/Σ/g, 'Suma').replace(/[Øø]/g, 'D').replace(/[„“”]/g, '"').replace(/×/g, 'x').replace(/³/g, '3').replace(/[  ]/g, ' ');
    const lt = (s) => { s = String(s); let t = N.Statyb.tr(s); if (t === s) t = N.Statyb.tr(asc(s)); return (lt0 || ((x) => x))(asc(t)); }; // EN: verčiama prieš keičiant ženklus į ASCII
    const W = 297, M = 14, ink = () => doc.setTextColor(17, 19, 23), mut = () => doc.setTextColor(93, 101, 115);
    const head = (title, sub) => { doc.addPage(); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); ink(); doc.text(lt(title), M, 16); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); mut(); doc.text(lt(sub), M, 22); };
    let pages = (S.mainPages ? S.mainPages(doc, p, lt0) : 0) + (S.mzSheets && S.sheetPages && doc.lines ? S.sheetPages(doc, p, lt0, { a4: true, list: S.mzSheets(p) }).length : 0); // e1228: pagrindiniai skaičiai ir normų skaičiavimai
    /** Tekstas telpa į w mm: pirma mažinamas šriftas (iki 5,4 pt), tik tada trumpinama su „…“ (anksčiau pabaiga tyliai dingdavo). */
    const fit = (s, x, y, w) => { const s0 = doc.getFontSize(); let t = lt(s), z = s0; while (z > 5.4 && doc.getTextWidth(t) > w) { z -= 0.2; doc.setFontSize(z); } if (doc.getTextWidth(t) > w) { while (t.length > 1 && doc.getTextWidth(t + '…') > w) t = t.slice(0, -1); t += '…'; } doc.text(t, x, y); doc.setFontSize(s0); };
    // 1) konstrukcijų sluoksniai – dvi skiltys
    const K = kinds(p);
    head('Konstrukcijų sluoksniai', NOTE);
    pages++;
    const colW = (W - 2 * M - 10) / 2;
    let col = 0, y = 30;
    K.forEach((k) => {
      const need = 12 + k.rows.length * 4.3 + 8;
      if (y + need > 200) { if (col === 0) { col = 1; y = 30; } else { head('Konstrukcijų sluoksniai (tęsinys)', NOTE); pages++; col = 0; y = 30; } }
      const x0 = M + col * (colW + 10);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); ink(); doc.text(lt(`${k.name}: U = ${fn(k.U, 3)} W/(m²·K)`), x0, y);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); mut(); fit(`${k.presetName}; storis ${fn(k.t / 10, 1)} cm${k.custom ? '; sluoksniai pakeisti rankomis' : ''}${k.ground ? `; su grunto varža R = ${fn(k.Rg, 2)}` : ''}${k.near ? '; kaina pagal artimiausią įkainį – tikslinama' : ''}`, x0, y + 4, colW);
      // pjūvio eskizas
      const sx = x0, sy = y + 7, sw = 22, sh = Math.max(14, k.rows.length * 4.3), vis = k.rows.filter((r) => r.kind !== 'mem' && r.t > 0), tot = vis.reduce((s, r) => s + r.t, 0) || 1, vert = k.kind === 'wall' || k.kind === 'found' || k.kind === 'base';
      let pos = 0;
      doc.setDrawColor(85, 89, 95); doc.setLineWidth(0.15);
      (k.kind === 'roof' ? k.rows.slice().reverse() : k.rows).forEach((r) => {
        if (r.kind === 'mem' || !(r.t > 0)) { const q = pos / tot; doc.setDrawColor(...rgb(r.col)); doc.setLineWidth(0.5); if (vert) doc.line(sx + q * sw, sy, sx + q * sw, sy + sh); else doc.line(sx, sy + q * sh, sx + sw, sy + q * sh); doc.setDrawColor(85, 89, 95); doc.setLineWidth(0.15); return; }
        const a = pos / tot, d = r.t / tot;
        doc.setFillColor(...rgb(r.col));
        if (vert) doc.rect(sx + a * sw, sy, d * sw, sh, 'FD'); else doc.rect(sx, sy + a * sh, sw, d * sh, 'FD');
        pos += r.t;
      });
      // lentelė
      const tx = x0 + sw + 5;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.2); ink();
      [['Sluoksnis', tx], ['mm', tx + 62], ['λ', tx + 76], ['R', tx + 90]].forEach(([s, x]) => doc.text(lt(s), x, y + 9.5));
      doc.setFont('helvetica', 'normal');
      k.rows.forEach((r, i) => {
        const yy = y + 13.5 + i * 4.3;
        if (r.counted || r.kind === 'mem') ink(); else mut();
        fit(`${i + 1}. ${r.name}${r.main ? ' (pagr. šiltinimas)' : ''}${r.frac ? ` – karkasas ${fn(r.frac * 100, 0)} %` : ''}`, tx, yy, 60);
        doc.text(lt(r.kind === 'mem' ? '-' : fn(r.t, r.t % 1 ? 1 : 0)), tx + 62, yy);
        doc.text(lt(['mem', 'air', 'vent', 'gr'].includes(r.kind) ? '-' : fn(r.lam, 3)), tx + 76, yy);
        doc.text(lt(r.kind === 'mem' ? '-' : r.counted ? fn(r.R, 3) : 'neįsk.'), tx + 90, yy);
      });
      y += need + 4;
    });
    // 2) inžinerinių sistemų kiekiai (schemų lapus deda N.Eng.pdfPages)
    const Mp = S.mep ? S.mep(p) : null;
    if (Mp && Mp.systems.length) {
      head('Inžinerinių sistemų kiekiai', 'Kiekiai iš to paties modelio kaip planų schemos ir sąmata. Projektavimo pasiūlymas, ne darbo projektas.');
      pages++;
      Mp.systems.forEach((s, i) => {
        const x0 = M + (i % 2) * (colW + 10);
        let yy = 30 + Math.floor(i / 2) * 84;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); ink(); doc.text(lt(s.name), x0, yy);
        doc.setFontSize(7.2); yy += 5;
        [['Elementas', x0], ['Kiekis', x0 + 60], ['Pastaba', x0 + 76]].forEach(([t, x]) => doc.text(lt(t), x, yy));
        doc.setFont('helvetica', 'normal');
        s.rows.forEach((r) => {
          yy += 4.4; ink();
          fit(r.name, x0, yy, 58); doc.text(lt(`${fn(r.qty, r.unit === 'm' ? 1 : 0)} ${r.unit}`), x0 + 60, yy);
          const nl = (doc.splitTextToSize(lt(r.note || ''), colW - 78) || []).slice(0, 2); mut();
          nl.forEach((t, j) => doc.text(t, x0 + 76, yy + j * 3.4));
          if (nl.length > 1) yy += 3.4;
        });
        if (s.calc) { yy += 5; mut(); doc.splitTextToSize(lt(s.calc), colW).forEach((t, j) => doc.text(t, x0, yy + j * 3.4)); }
      });
    }
    return pages;
  }
  /** Failai statybos leidimo ZIP paketui (permit-zip.js kabliukas). */
  function zipFiles(p) {
    const f = [{ name: '08 Konstrukcijų sluoksniai.csv', data: layersCSV(p), desc: 'konstrukcijų sluoksniai: medžiaga, storis, λ, R ir U (preliminaru)' }];
    if (S.mep) f.push({ name: '09 Inžinerijos kiekiai.csv', data: mepCSV(p), desc: 'inžinerinių sistemų kiekiai pagal sistemas ir patalpas (pasiūlymas, ne darbo projektas)' });
    if (S.facts) f.push({ name: '11 Pagrindiniai skaičiai.csv', data: S.factsCSV(p), desc: 'plotai, pamatai, betonas, U vertės, darbo valandos – tie patys kaip sąmatoje ir PDF' }, { name: '12 Normų skaičiavimai.csv', data: S.normCSV(p), desc: 'normų patikros: formulė, įstatyti dydžiai, riba, šaltinis (ne teisinė išvada)' });
    const bytes = N.DXF && N.DXF.toBytes ? N.DXF.toBytes(dxf(p)) : dxf(p);
    f.push({ name: '10 Inžinerijos schemos ir sluoksniai.dxf', data: bytes, desc: 'inžinerijos schemos pagal aukštus (sluoksniai INZ_…) ir konstrukcijų pjūviai su sluoksnių lentele (KONSTR_…), AutoCAD R12' });
    return f;
  }
  function download(name, data, type) {
    const b = new Blob([data], { type: type || 'application/octet-stream' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    download.last = { name, size: b.size };
  }
  Object.assign(S, { layersCSV, mepCSV, dxf, pdfPages, zipFiles, download });

  if (S.tab) S.tab({ id: 'docs', name: 'Dokumentai', html(p) {
    const K = kinds(p);
    return `<p class="mu">Statybininko versijoje į bendrą PDF („Atsisiųsti PDF“) automatiškai pridedami lapai „Konstrukcijų sluoksniai“ ir „Inžinerinių sistemų kiekiai“ (inžinerijos schemų lapai – skiltis „Inžinerinės sistemos“), o į statybos leidimo ZIP paketą – trys failai žemiau.</p>
      <div class="st-pre"><b>Preliminarūs dokumentai.</b> Sluoksnių lentelė ir schemos – projektavimo pasiūlymas, ne darbo projektas.</div>
      <table data-docs><thead><tr><th>Dokumentas</th><th>Turinys</th><th></th></tr></thead><tbody>
      ${S.mepSheets ? `<tr><td>Inžinerijos lapai (PDF)</td><td class="mu">${S.mepSheets(p).length} lapų: apšvietimas, rozetės ir galia, vandentiekis ir nuotekos, šildymas, vėdinimas; skydo ir stovų schemos. Tikslus mastelis 1:50, A3 / A2 / A1</td><td><button type="button" class="btn sm" data-sx="lapai">Atsisiųsti</button></td></tr>` : ''}
      <tr><td>Konstrukcijų sluoksniai (CSV)</td><td class="mu">${K.length} konstrukcijos: sluoksnis, storis, λ, R, U</td><td><button type="button" class="btn sm" data-sx="csvL">Atsisiųsti</button></td></tr>
      <tr><td>Pagrindiniai skaičiai (CSV)</td><td class="mu">plotai, pamatų ilgis, betonas, U vertės, darbo valandos</td><td><button type="button" class="btn sm" data-sx="csvF">Atsisiųsti</button></td></tr>
      <tr><td>Normų skaičiavimai (CSV)</td><td class="mu">formulė, įstatyti dydžiai, riba ir šaltinis kiekvienai patikrai</td><td><button type="button" class="btn sm" data-sx="csvN">Atsisiųsti</button></td></tr>
      <tr><td>Inžinerijos kiekiai (CSV)</td><td class="mu">4 sistemos ir suvestinė pagal patalpas</td><td><button type="button" class="btn sm" data-sx="csvM">Atsisiųsti</button></td></tr>
      <tr><td>Inžinerijos schemos ir sluoksniai (DXF)</td><td class="mu">schemos pagal aukštus atskirais sluoksniais (INZ_…) ir konstrukcijų pjūviai (KONSTR_…)</td><td><button type="button" class="btn sm" data-sx="dxf">Atsisiųsti</button></td></tr>
      </tbody></table>
      ${S.factsHtml ? S.factsHtml(p) : ''}${S.mzSheets && S.sheetsHtml ? S.sheetsHtml(p, S.mzSheets(p), 'mz', 'Mazgai (iš šio namo sluoksnių)', 'mzPdf') : ''}<h3>Sluoksnių lentelė (peržiūra)</h3><table data-docs-prev><thead><tr><th>Konstrukcija</th><th>Sluoksniai (iš vidaus į išorę)</th><th class="n">Storis, cm</th><th class="n">U, W/(m²·K)</th></tr></thead><tbody>${K.map((k) => `<tr><td>${esc(k.name)}<br><span class="mu">${esc(k.presetName)}</span></td><td class="mu">${k.rows.map((r) => esc(r.name) + (r.kind === 'mem' ? '' : ' ' + fn(r.t, r.t % 1 ? 1 : 0) + ' mm')).join(' · ')}</td><td class="n">${fn(k.t / 10, 1)}</td><td class="n">${fn(k.U, 3)}</td></tr>`).join('')}</tbody></table>`;
  }, act(el, app) {
    const a = el.dataset.sx, p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' ');
    if (a === 'lapai') S.savePdf(el, app, S.mepPdf(p), 'inžinerijos lapai.pdf');
    if (a === 'csvL') download(base + ' – ' + S.tr('konstrukcijų sluoksniai.csv'), layersCSV(p), 'text/csv;charset=utf-8');
    if (a === 'sheet') { S.sheetSel[el.dataset.g] = +el.dataset.i; return 'paint'; }
    if (a === 'mzPdf') { S.savePdf(el, app, S.mzPdf(p), 'mazgai.pdf'); return null; }
    if (a === 'csvF') download(base + ' – ' + S.tr('pagrindiniai skaičiai.csv'), S.factsCSV(p), 'text/csv;charset=utf-8');
    if (a === 'csvN') download(base + ' – ' + S.tr('normų skaičiavimai.csv'), S.normCSV(p), 'text/csv;charset=utf-8');
    if (a === 'csvM') download(base + ' – ' + S.tr('inžinerijos kiekiai.csv'), mepCSV(p), 'text/csv;charset=utf-8');
    if (a === 'dxf') download(base + ' – ' + S.tr('inžinerijos schemos ir sluoksniai.dxf'), N.DXF && N.DXF.toBytes ? N.DXF.toBytes(dxf(p)) : dxf(p), 'application/dxf');
    return null;
  } });
})();

/* STATYB e1228: MAZGŲ BRĖŽINIAI iš tikrų to namo sluoksnių (cokolis, langas, karnizas arba parapetas, rūsys).
   Kiekvienas sluoksnis braižomas iš N.Statyb.summary(p) – tas pats storis ir U kaip redaktoriuje, energinėje klasėje ir PDF; pakeitus sluoksnį keičiasi ir mazgas.
   Ko modelyje nėra (rėmo gylis, sąramos aukštis, parapeto aukštis, padas), pažymėta „prielaida“ arba „pagal konstruktorių“.
   Lapai – DR.kinds.mz (nr. MZ-1…4), tas pats lapų variklis kaip inžinerijai (S.sheetsPdf, S.sheetsHtml). API: S.mzSheets(p), S.mzPdf(p); info.mz – nubraižyti sluoksniai (testui). */
(function () {
  'use strict';
  const N = (window.N = window.N || {}), S = (N.Statyb = N.Statyb || {}), DR = N.Drawings;
  if (!DR || !DR.lib || !S.sheetKit) return;
  const { Out, chain, levelMark, circ, TER } = DR.lib, FLAG = S.sheetKit.FLAG;
  const fn = (v, d) => (v == null || !isFinite(v) ? '—' : (+v).toFixed(d == null ? 0 : d).replace('.', S.dc || ','));
  const INK = '#22262d', L = 'KONSTR_SLUOKSNIAI';
  const lv = (cm) => (Math.abs(cm) < 0.05 ? '±' : cm > 0 ? '+' : '−') + fn(Math.abs(cm) / 100, 3);
  /** Sluoksniai su poslinkiais cm (o0…o1) nuo pirmo paviršiaus. */
  const pos = (c) => { let o = 0; return c.rows.map((r, i) => { const t = r.kind === 'mem' ? 0 : r.t / 10, q = Object.assign({}, r, { i, o0: o, o1: o + t, k: c.kind }); o += t; return q; }); };
  const light = (hex) => DR.lib.mix(hex, 0.45);

  /* Atkarpa a–b, apkirpta stačiakampiu [s0,s1]×[k0,k1]. */
  function clip(a, b, s0, s1, k0, k1) {
    let t0 = 0, t1 = 1; const d = [b[0] - a[0], b[1] - a[1]];
    for (const [p, q] of [[-d[0], a[0] - s0], [d[0], s1 - a[0]], [-d[1], a[1] - k0], [d[1], k1 - a[1]]]) { if (Math.abs(p) < 1e-9) { if (q < 0) return null; } else { const r = q / p; if (p < 0) { if (r > t1) return null; t0 = Math.max(t0, r); } else { if (r < t0) return null; t1 = Math.min(t1, r); } } }
    return t1 - t0 < 1e-6 ? null : [[a[0] + d[0] * t0, a[1] + d[1] * t0], [a[0] + d[0] * t1, a[1] + d[1] * t1]];
  }
  /** Užpildas ir štrichuotė vietinėse koordinatėse; F(s, k) → brėžinio taškas. along – sluoksnio kryptis 's'. */
  function fill(out, F, s0, s1, k0, k1, kind, col, thin) {
    out.pl([F(s0, k0), F(s1, k0), F(s1, k1), F(s0, k1)], 'cut', { f: kind === 'vent' || kind === 'air' ? '#f4f9fd' : light(col), w: thin ? 0.18 : 0.3, col: INK, L });
    const H = (a, b, o) => { const q = clip(a, b, s0, s1, k0, k1); if (q) out.ln(F(q[0][0], q[0][1]), F(q[1][0], q[1][1]), 'thin', Object.assign({ w: 0.1, col: '#4a4f57', L }, o)); };
    const w = k1 - k0, l = s1 - s0, d = out.u(kind === 'mas' ? 2.6 : 3.4);
    if (Math.min(w, l) < out.u(1.2)) return;
    if (kind === 'mas' || kind === 'con') for (let s = s0 - w; s < s1; s += d) { H([s, k0], [s + w, k1]); if (kind === 'con') H([s + d * 0.28, k0], [s + d * 0.28 + w, k1], { dash: [1.6, 1.1] }); }
    else if (kind === 'ins') { const a = w <= l, len = a ? l : w, wid = a ? w : l, n = Math.max(2, Math.round(len / Math.max(wid * 0.5, out.u(3)))), st = len / n; for (let i = 0; i < n; i++) { const u0 = i * st, u1 = (i + 1) * st, y0 = i % 2 ? wid : 0, y1 = wid - y0; if (a) H([s0 + u0, k0 + y0], [s0 + u1, k0 + y1]); else H([s0 + y0, k0 + u0], [s0 + y1, k0 + u1]); } }
    else if (kind === 'wood') for (let k = k0 + d * 0.5; k < k1; k += d * 0.7) H([s0, k], [s1, k]);
    else if (kind === 'gr') { const g = out.u(3.6); let j = 0; for (let k = k0 + g * 0.4; k < k1; k += g * 0.8, j++) for (let s = s0 + (j % 2 ? g * 0.9 : g * 0.4); s < s1; s += g) H([s, k], [s + g * 0.28, k + g * 0.18], { w: 0.16 }); }
  }
  /** Vienas sluoksnis: r – eilutė iš pos(); membrana – spalvota linija. Įrašo į M (testui). */
  function lay(out, M, F, r, s0, s1, thin) {
    if (r.kind === 'mem') { out.ln(F(s0, r.o0), F(s1, r.o0), 'cut', { w: 0.5, col: r.col, L }); M.push({ k: r.k, i: r.i, t: 0, q: [F(s0, r.o0), F(s1, r.o0)] }); return; }
    fill(out, F, s0, s1, r.o0, r.o1, r.kind, r.col, thin || r.o1 - r.o0 < out.u(1.4)); M.push({ k: r.k, i: r.i, t: r.t, q: [F(s0, r.o0), F(s1, r.o0), F(s1, r.o1), F(s0, r.o1)] });
  }
  /** Sluoksnių sąrašas su viena nuoroda per visus sluoksnius. pts – taškai sluoksniuose, at – teksto kampas, side −1 kairėje (tekstas baigiasi ties at), +1 dešinėje. */
  function list(out, c, rows, pts, at, side, order) {
    const h = 2.5, st = out.u(3.9), dot = out.u(0.55), end = side < 0 ? pts[pts.length - 1] : pts[pts.length - 1];
    out.pl(pts.concat([[at[0] - side * out.u(2), at[1] + out.u(0.8)]]), 'thin', { c: false, w: 0.18, col: INK, L: 'TEKSTAS' }); void end;
    pts.forEach((q) => out.pl(circ(q, dot, 10), 'thin', { f: INK, L: 'TEKSTAS' }));
    const a = side < 0 ? 'end' : 'start', tx = (j, s, o) => out.tx(at[0], at[1] - j * st, s, Object.assign({ h, a, L: 'TEKSTAS' }, o));
    tx(0, `${c.name}: U = ${fn(c.U, 3)} W/(m²·K)`, { b: true, h: 2.8 }); tx(1, order, { col: '#5d6573', h: 2.2 });
    rows.forEach((r, j) => tx(j + 2, `${j + 1}. ${r.name}${r.kind === 'mem' ? '' : ' – ' + fn(r.t, r.t % 1 ? 1 : 0) + ' mm'}${r.frac ? ` (karkasas ${fn(r.frac * 100)} %)` : ''}`));
  }
  const note = (out, from, at, lines, side) => { const h = 2.3, st = out.u(3.4), a = side < 0 ? 'end' : 'start'; out.ln(from, [at[0] - side * out.u(1.5), at[1] + out.u(0.7)], 'thin', { w: 0.15, col: INK, L: 'TEKSTAS' }); out.pl(circ(from, out.u(0.5), 10), 'thin', { f: INK, L: 'TEKSTAS' }); lines.forEach((s, j) => out.tx(at[0], at[1] - j * st, s, { h, a, L: 'TEKSTAS' })); };
  /** Trūkio linija (konstrukcija tęsiasi). */
  function brk(out, a, b) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1], u[0]], z = out.u(1.6); const P = (s, k) => [m[0] + u[0] * s + n[0] * k, m[1] + u[1] * s + n[1] * k]; out.pl([a, P(-z, 0), P(-z * 0.4, z), P(z * 0.4, -z), P(z, 0), b], 'thin', { c: false, w: 0.2, col: INK, L }); }
  const VX = (z0) => (s, k) => [-k, z0 + s]; // vertikalus sluoksnis: s – aukštyn, k – iš vidaus į išorę
  const HX = (x0, zT) => (s, k) => [x0 + s, zT - k]; // horizontalus: s – į dešinę, k – žemyn
  /** Sienos sluoksnių ribos: laikančioji dalis tarp vidaus apdailos ir pagrindinio šiltinimo. */
  function wctx(c) { const R = pos(c), im = Math.max(0, R.findIndex((r) => r.main)); let i0 = R.findIndex((r) => ['mas', 'con', 'wood'].includes(r.kind) || r.frac); if (i0 < 0 || i0 >= im) i0 = Math.max(0, im - 1); return { c, R, im, i0, oS0: R[i0].o0, oS1: R[im].o0, T: R[R.length - 1].o1, st: R[i0] }; }
  const zones = (W, z) => W.R.forEach((r) => { const q = r.i < W.i0 ? z.inn : r.i < W.im ? z.str : r.i === W.im ? z.ins : z.out; if (q && q[1] - q[0] > 0.05) z.draw(r, q[0], q[1]); });
  const dimLayers = (out, W, at, from) => chain(out, W.R.filter((r) => r.o1 > r.o0).flatMap((r) => [-r.o0, -r.o1]), { dir: 'h', at, from, side: 1, h: 2.3 });
  const dimDown = (out, R, zT, at, from) => chain(out, R.filter((r) => r.o1 > r.o0).flatMap((r) => [zT - r.o0, zT - r.o1]), { dir: 'v', at, from, side: -1, h: 2.3 });
  const mid = (r) => (r.o0 + r.o1) / 2;
  const by = (p) => { const o = {}; S.summary(p).forEach((c) => { o[c.kind] = c; }); return o; };
  const ground = (out, xL, x1, zG, zB) => { fill(out, (s, k) => [s, k], xL, x1, zB, zG, 'gr', '#b79f7a', true); out.ln([xL, zG], [x1, zG], 'cut', { w: 0.5, col: '#5b4a2f', L }); };

  /* ---------- MZ-1: cokolis (siena – pamatas – grindys ant grunto) ---------- */
  function cokolis(p, S_) {
    const out = new Out(S_), K = by(p), M = [], W = wctx(K.wall), FL = pos(K.floor), FD = pos(K.found), fnd = (p.exterior || {}).foundation || 'PAM-01', plate = fnd === 'PAM-02';
    const im = FL.findIndex((r) => r.main), sl = FL.find((r) => r.m === 'gb-plokste'), zF = plate && sl ? -sl.o0 : -FL[im].o1, zPl = Math.max(TER + 30, zF + 5), xR = 95, xL = -W.T - 45, zT = 62, zB = plate ? -FL[FL.length - 1].o1 - 12 : TER - 75;
    const xFo = -W.oS1, ft = FD[0].o1, xFi = plate ? xFo : xFo + ft, zLow = plate && sl ? -sl.o1 - 6 : zB;
    ground(out, xL, xFo - (FD[FD.length - 1].o1 - ft), TER, zB);
    if (!plate) fill(out, (s, k) => [s, k], xFi, xR, zB, -FL[FL.length - 1].o1, 'gr', '#b79f7a', true);
    FL.forEach((r) => { const x0 = plate && sl && r === sl ? xFo : -r.o1 >= zF - 0.01 ? -W.oS0 : xFi; lay(out, M, HX(0, 0), r, r.kind === 'mem' ? Math.max(x0, -W.oS0) : x0, xR); });
    // pamatas: laikančioji dalis ir jos šiltinimas; išorinis paviršius sutampa su sienos laikančiosios dalies išore
    FD.forEach((r) => { const F = (s, k) => [xFi - k, s]; if (r.i === 0) { if (!plate) lay(out, M, F, r, zB, zF); return; } const G = plate ? (s, k) => [xFo - (k - ft), s] : F; lay(out, M, G, r, r.kind === 'fin' ? TER - 6 : zLow, zPl); });
    zones(W, { inn: [0, zT], str: [zF, zT], ins: [zPl, zT], out: [zPl, zT], draw: (r, a, b) => lay(out, M, VX(0), r, a, b) });
    out.ln([-W.oS1, zF], [Math.max(-W.oS0, plate ? -W.oS0 : -W.oS0), zF], 'cut', { w: 0.7, col: '#1f4e9c', L });
    brk(out, [-W.T - 4, zT], [4, zT]); brk(out, [xR, 5], [xR, -FL[FL.length - 1].o1 - 5]); if (!plate) brk(out, [xL, zB], [xFi + 30, zB]);
    // aprašai
    const tL = xL - out.u(4), zs = zT - 12; list(out, K.wall, W.R, W.R.map((r) => [-mid(r), zs]), [tL, zT + out.u(6)], -1, 'iš vidaus į išorę');
    const xs = 62; list(out, K.floor, FL, FL.map((r) => [xs, -mid(r)]), [xR + out.u(14), zT + out.u(6)], 1, 'iš viršaus į apačią; U – su grunto varža');
    const fx = (r) => (plate ? xFo - (mid(r) - ft) : xFi - mid(r)), FR = plate ? FD.slice(1) : FD, zf = (Math.max(zB, zLow) + TER) / 2 + (plate ? 6 : 0);
    list(out, Object.assign({}, K.found), FR, FR.map((r) => [fx(r), zf]), [tL, Math.min(TER - 6, zf + out.u(8))], -1, 'iš vidaus į išorę; U – pačios cokolio dalies, be grunto');
    note(out, [-(W.oS0 + W.oS1) / 2, zF], [xR + out.u(14), zF - out.u(24)], ['Horizontali hidroizoliacija po siena,', 'sujungta su grindų ir pamato hidroizoliacija'], 1);
    note(out, [-W.oS1 - 4, zPl], [xL - out.u(4), zPl + out.u(5)], ['Cokolinis profilis su lašikliu; šiltinimas ištisinis,', 'cokolio ir fasado plokštės suglaustos'], -1);
    dimLayers(out, W, zT + 7, zT); dimDown(out, FL, 0, xR + 8, xR); chain(out, [TER, zPl, 0], { dir: 'v', at: xL + 8, from: -W.T - 1, side: -1, h: 2.3 });
    levelMark(out, 40, 0, '±0,000', true, 'švarios grindys'); levelMark(out, xL + 16, TER, lv(TER), true, 'žemė prie namo');
    return { out, info: { mz: M, U: { wall: K.wall.U, floor: K.floor.U, found: K.found.U } } };
  }

  /* ---------- MZ-2: langas (vertikalus pjūvis per palangę ir sąramą) ---------- */
  const winOf = (p) => (p.openings || []).filter((o) => o.kind === 'window' && o.w >= 60 && (o.sill || 0) >= 30).sort((a, b) => b.w * b.h - a.w * a.h)[0] || (p.openings || []).find((o) => o.kind === 'window') || null;
  function langas(p, S_) {
    const out = new Out(S_), K = by(p), M = [], W = wctx(K.wall), o = winOf(p) || { w: 150, h: 150, sill: 85 }, gap = 46, zB = -48, zT = gap + 58, FD = 8.2, xF1 = -W.oS1, xF0 = xF1 - Math.min(FD, Math.max(FD, 0));
    const fr = 9, dr = (r, a, b) => lay(out, M, VX(0), r, a, b), cover = 3;
    // po langu
    zones(W, { inn: [zB, -2.5], str: [zB, -2.5], ins: [zB, -2], out: [zB, -4], draw: dr });
    // virš lango: sąrama laikančiojoje dalyje
    const lh = 24; zones(W, { inn: [gap, zT], str: [gap + lh, zT], ins: [gap + cover, zT], out: [gap + cover, zT], draw: dr });
    fill(out, VX(0), gap, gap + lh, W.oS0, W.oS1, W.st.kind === 'wood' || W.st.frac ? 'wood' : 'con', W.st.kind === 'wood' || W.st.frac ? '#c99a62' : '#9aa0a6');
    const box = (x0, z0, x1, z1, f, w) => out.rect(x0, z0, x1, z1, 'cut', { f, w: w || 0.3, col: INK, L });
    // rėmas (apačia ir viršus), stiklas – trys stiklai
    box(xF0, -0.5, xF1, fr, '#ffffff'); box(xF0, gap - fr, xF1, gap, '#ffffff'); [1.6, 3.9, 6.2].forEach((d) => box(xF0 + d, fr - 2, xF0 + d + 0.4, gap - fr + 2, '#bfe0f2', 0.12));
    box(xF0 + 0.6, -2.5, xF1 - 0.6, -0.5, '#f2b36a', 0.2);
    // išorės šiltinimas ant rėmo viršuje ir apačioje
    const mr = W.R[W.im]; fill(out, VX(0), gap - cover, gap + cover, mr.o0 + FD, mr.o1, 'ins', mr.col, true); W.R.slice(W.im + 1).forEach((r) => { if (r.kind !== 'mem') fill(out, VX(0), gap - cover, gap + cover, r.o0, r.o1, r.kind, r.col, true); });
    // palangės
    out.pl([[xF0, 1.2], [-W.T - 4, -1.8], [-W.T - 4, -4.6]], 'cut', { c: false, w: 0.6, col: '#4b5059', L }); box(xF1, -2.5, 4, 0, '#e9e2d4');
    // sandarinimo juostos
    out.ln([xF1 + 0.4, gap - fr + 1], [xF1 + 0.4, gap], 'cut', { w: 0.7, col: '#3b7dd8', L }); out.ln([xF0 - 0.4, gap - 6], [xF0 - 0.4, gap + 0.5], 'cut', { w: 0.7, col: '#5aa469', L }); out.ln([xF1 + 0.4, 0], [xF1 + 0.4, 5], 'cut', { w: 0.7, col: '#3b7dd8', L });
    brk(out, [xF0 - 3, gap / 2], [xF1 + 3, gap / 2]); brk(out, [-W.T - 4, zT], [4, zT]); brk(out, [-W.T - 4, zB], [4, zB]);
    const tL = -W.T - 42; list(out, K.wall, W.R, W.R.map((r) => [-mid(r), zT - 12]), [tL, zT + out.u(6)], -1, 'iš vidaus į išorę');
    note(out, [-(W.oS0 + W.oS1) / 2, gap + 10], [26, zT - 4], ['Sąrama – matmenis žr. skirtuke „Laikantys elementai“;', 'brėžinyje aukštis sutartinis, tikslina konstruktorius'], 1);
    note(out, [xF1 + 0.4, gap - 4], [26, gap - 2], ['Vidinė sandarinimo juosta – nelaidi garui ir orui,', 'ištisinė per visą lango perimetrą'], 1);
    note(out, [xF0 + 4, 4], [26, 6], ['Lango rėmas ' + fn(FD * 10) + ' mm (prielaida – tikslinama pagal gamintoją),', 'montuojamas šiltinimo sluoksnyje prie laikančiosios dalies'], 1);
    note(out, [1, -1.2], [26, -8], ['Vidaus palangė'], 1); note(out, [xF1 - 4, -1.5], [26, -20], ['Šilta atrama po rėmu (XPS arba montavimo profilis)'], 1);
    note(out, [xF0 - 0.4, gap - 5], [tL, gap - 6], ['Išorinė sandarinimo juosta – laidi garui, atspari lietui'], -1);
    note(out, [xF0 - 2, gap], [tL, gap + 9], ['Šiltinimas užleistas ant rėmo ' + fn(cover * 10) + ' mm (prielaida)'], -1);
    note(out, [-W.T - 2, -1], [tL, -8], ['Lauko palangė su nuolydžiu į išorę ir lašikliu,', 'po ja – antra sandarinimo plėvelė'], -1);
    dimLayers(out, W, zT + 7, zT);
    // anga – sutrumpinta, todėl tikras aukštis užrašomas tekstu, ne grandine
    const xd = 13; out.ln([xd, 0], [xd, gap], 'dim', { L: 'MATMENYS' }); [0, gap].forEach((z) => out.ln([xd - out.u(1), z - out.u(1)], [xd + out.u(1), z + out.u(1)], 'dimk', { L: 'MATMENYS' })); out.tx(xd + out.u(3.2), gap / 2 + 1, `anga ${fn(o.h * 10)}*`, { h: 2.3, rot: 90, L: 'MATMENYS' });
    out.tx(-W.T / 2, zB - out.u(6), `Langas ${fn(o.w * 10)} × ${fn(o.h * 10)} mm, palangės aukštis ${fn((o.sill || 0) * 10)} mm – didžiausias namo langas; kitų langų mazgas toks pat`, { h: 2.5, L: 'TEKSTAS' }); out.tx(-W.T / 2, zB - out.u(10), '* angos aukštis brėžinyje sutrumpintas', { h: 2.2, L: 'TEKSTAS', col: '#5d6573' });
    return { out, info: { mz: M, U: { wall: K.wall.U }, win: [o.w, o.h, o.sill] } };
  }

  /* ---------- MZ-3: karnizas arba parapetas ---------- */
  const rtOf = (p) => (N.ROOF_TYPES || {})[(p.roof || {}).type] || {};
  function karnizas(p, S_) {
    const out = new Out(S_), K = by(p), M = [], W = wctx(K.wall), RF = pos(K.roof), R = p.roof || {}, ov = Math.max(0, +R.overhang || 0), im = RF.findIndex((r) => r.main), Tr = RF[RF.length - 1].o1;
    const drw = (r, a, b) => lay(out, M, VX(0), r, a, b), tL = -W.T - ov - 40;
    if (rtOf(p).flat) {
      const xR = 105, zB = -45, sr = RF.findIndex((r) => ['con', 'wood'].includes(r.kind) || r.frac), iS = sr < 0 ? 0 : sr, zPar = Tr + 30, UP = (s, k) => [s, k];
      RF.forEach((r) => lay(out, M, UP, r, r.i < iS ? 0 : r.i === iS ? -W.oS1 : -W.oS0, xR));
      zones(W, { inn: [zB, 0], str: [zB, RF[iS].o0], ins: [zB, zPar], out: [zB, zPar], draw: drw });
      fill(out, VX(0), RF[iS].o1, zPar, W.oS0, W.oS1, W.st.kind, W.st.col); // parapetas – sienos laikančiosios dalies tęsinys
      const last = RF[RF.length - 1]; out.pl([[-W.oS0 + 0.8, Tr], [-W.oS0 + 0.8, zPar + 0.8], [-W.oS1, zPar + 0.8]], 'cut', { c: false, w: 0.8, col: last.col, L }); out.pl([[-W.oS0 + 4, zPar - 3], [-W.oS0 + 4, zPar + 1.8], [-W.T - 4, zPar + 3.2], [-W.T - 4, zPar - 3]], 'cut', { c: false, w: 0.6, col: '#4b5059', L });
      brk(out, [-W.T - 4, zB], [4, zB]); brk(out, [xR, -4], [xR, Tr + 4]);
      list(out, K.wall, W.R, W.R.map((r) => [-mid(r), zB + 12]), [-W.T - 40, zPar - out.u(8)], -1, 'iš vidaus į išorę');
      list(out, K.roof, RF, RF.map((r) => [60, mid(r)]), [xR + out.u(16), zPar + out.u(12)], 1, 'iš vidaus į išorę');
      note(out, [-(W.oS0 + W.oS1) / 2, zPar - 8], [30, zPar + out.u(16)], ['Parapetas – 30 cm virš dangos (prielaida – tikslinama),', 'danga užleista ant viršaus, viršus apskardintas; vidinė pusė', 'šiltinama pagal projektą (šilumos tiltelis)'], 1);
      note(out, [-W.oS1 + 10, RF[iS].o0 + 6], [30, zB + 6], ['Perdangos atrėmimas – pagal konstruktoriaus projektą'], 1);
      if (ov > 0) out.tx(20, zB - out.u(8), `Modelyje stogas turi ${fn(ov)} cm išlaidą: jos laikymą ir šilumos tiltelį sprendžia konstruktorius, čia rodomas parapetas ties siena.`, { h: 2.4, L: 'TEKSTAS', col: '#9a5b00' });
      dimLayers(out, W, zB - 5, zB); chain(out, RF.filter((r) => r.o1 > r.o0).flatMap((r) => [r.o0, r.o1]), { dir: 'v', at: xR + 8, from: xR, side: -1, h: 2.3 }); out.tx(30, -out.u(4.5), 'lubų apačia ' + lv(N.levelZ(p, N.topLevel(p)) + (p.levels.find((l) => l.idx === N.topLevel(p) || l.level === N.topLevel(p)) || { height: 280 }).height), { h: 2.4, a: 'start', L: 'TEKSTAS' });
      return { out, info: { mz: M, U: { wall: K.wall.U, roof: K.roof.U }, flat: true } };
    }
    const sg = R.type === 'butterfly' ? -1 : 1, deg = +R.pitch || 30, a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a) * sg, ta = sa / ca, B = [-W.oS0, 0], F = (s, k) => [B[0] + ca * s - sa * k, B[1] + sa * s + ca * k];
    const line = (x, k) => B[1] + (x - B[0]) * ta + (k || 0) / ca, sAt = (x, k) => (x - B[0] + sa * (k || 0)) / ca, xIn = Math.min(75, 95 / Math.max(0.5, Math.abs(ta))), zW = Math.min(line(-W.oS0), line(-W.oS1)), zB = Math.min(zW, line(-W.T)) - 45, xE = -W.T - ov, mu = 15;
    // siena iki stogo vidaus paviršiaus; tarpas virš mūro užpildomas šiltinimu, mūrlotas – ant mūro viršaus
    out.pl([[-W.oS1, zW], [-W.oS0, zW], [-W.oS0, line(-W.oS0)], [-W.oS1, line(-W.oS1)]], 'cut', { f: light(RF[im].col), w: 0.18, col: INK, L });
    zones(W, { inn: [zB, Math.min(line(0), line(-W.oS0))], str: [zB, zW], ins: [zB, Math.min(line(-W.oS1), line(-W.R[W.im].o1))], out: [zB, Math.min(line(-W.R[W.im].o1), line(-W.T))], draw: drw });
    { const I = W.R[W.im], zi = Math.min(line(-W.oS1), line(-I.o1)); out.pl([[-I.o0, zi], [-I.o1, zi], [-I.o1, line(-I.o1)], [-I.o0, line(-I.o0)]], 'cut', { f: light(I.col), w: 0.18, col: INK, L }); } // sienos šiltinimas suglaudžiamas su stogo šiltinimu
    const tail = Math.min(20, RF[im].o1 - RF[im].o0), kT = RF[im].o1;
    RF.forEach((r) => { const inn = r.i < im, s0 = inn ? sAt(-W.oS0 + 1.5, r.o0) : r.i === im ? sAt(-W.T, sg > 0 ? r.o1 : r.o0) : sAt(xE, r.o0); lay(out, M, F, r, s0, sAt(xIn, 0)); });
    { const r = RF[im], s0 = sAt(-W.T, sg > 0 ? r.o1 : r.o0), q = [[-W.T, line(-W.T, r.o0)], [-W.T, line(-W.T, r.o1)], sg > 0 ? F(s0, r.o0) : F(s0, r.o1)]; out.pl(q, 'cut', { f: light(r.col), w: 0.18, col: INK, L }); } // šiltinimas nukertamas vertikaliai ties fasadu
    if (ov > 2) fill(out, F, sg > 0 ? sAt(xE, kT) : sAt(xE, kT - tail), sAt(-W.T, sg > 0 ? kT : kT - tail), kT - tail, kT, 'wood', '#c99a62');
    fill(out, (s, k) => [s, k], -W.oS1, -W.oS1 + mu, zW, zW + mu, 'wood', '#c99a62');
    const eB = [xE, line(xE, kT - tail)], eT = F(sAt(xE, Tr), Tr);
    if (ov > 2) { out.rect(xE - 2.5, eB[1] - 2, xE, eT[1] - 2, 'cut', { f: '#d9b98a', w: 0.25, col: INK, L }); out.rect(xE, eB[1] - 2.2, -W.T, eB[1] - 0.4, 'cut', { f: '#d9b98a', w: 0.25, col: INK, L }); }
    if (sg > 0) out.pl(circ([xE - 9.5, eT[1] - 6], 6.5, 24).filter((q) => q[1] <= eT[1] - 5.8), 'cut', { c: false, w: 0.6, col: '#4b5059', L });
    brk(out, [-W.T - 4, zB], [4, zB]); brk(out, F(sAt(xIn, 0), -4), F(sAt(xIn, 0), Tr + 4));
    const top = Math.max(F(sAt(xIn, Tr), Tr)[1], eT[1]) + out.u(8), sm = sAt(xIn, 0) * 0.62;
    list(out, K.roof, RF, RF.map((r) => F(sm, mid(r))), [xIn + 36, top], 1, 'iš vidaus į išorę; storiai – statmenai šlaitui');
    list(out, K.wall, W.R, W.R.map((r) => [-mid(r), zB + 10]), [Math.min(tL, xE - 30), zB + out.u(34)], -1, 'iš vidaus į išorę');
    note(out, [-W.oS1 + mu / 2, zW + mu / 2], [xIn + 36, zW + 2], ['Mūrlotas ' + fn(mu * 10) + ' × ' + fn(mu * 10) + ' mm (prielaida), po juo – hidroizoliacija;', 'tvirtinimą prie sienos skaičiuoja konstruktorius'], 1);
    note(out, F(sAt(-W.oS0 + 12, 0), 1.2), [xIn + 36, zW - 16], ['Garo izoliacija priklijuota prie sienos –', 'sandari jungtis per visą perimetrą'], 1);
    if (ov > 2) note(out, [(xE - W.T) / 2, eB[1] - 1.3], [Math.min(tL, xE - 30), eB[1] - 14], ['Pakalimas su vėdinimo grotelėmis –', 'oras patenka į vėdinamą tarpą po danga'], -1); else note(out, [xE, eT[1] - 3], [Math.min(tL, xE - 30), eT[1] + 6], ['Stogas be karnizo: vėdinimo anga su tinkleliu,', 'latakas pagal pasirinktą fasado sprendimą'], -1);
    if (sg < 0) out.tx(0, zB - out.u(12), 'Drugelio stogas: rodomas aukštutinis kraštas prie išorinės sienos, vanduo teka į vidurinį lataką.', { h: 2.4, L: 'TEKSTAS', col: '#9a5b00' });
    dimLayers(out, W, zB - 5, zB); if (ov > 2) chain(out, [xE, -W.T], { dir: 'h', at: eB[1] - 9, from: eB[1] - 3, side: -1, h: 2.3 });
    chain(out, [0], { dir: 'h', at: 0 }); const q0 = F(sm * 0.45, Tr + out.u(4)), kk = RF.filter((r) => r.o1 > r.o0); // storiai statmenai šlaitui
    kk.forEach((r) => { const s = sm * 0.3, A = F(s, r.o0), C = F(s, r.o1); out.ln(A, C, 'dim', { L: 'MATMENYS' }); [A, C].forEach((q) => out.pl(circ(q, out.u(0.4), 8), 'thin', { f: INK, L: 'MATMENYS' })); if (r.o1 - r.o0 > out.u(6)) out.tx(F(s, mid(r))[0] + out.u(2.5), F(s, mid(r))[1], fn(r.t, r.t % 1 ? 1 : 0), { h: 2.3, a: 'start', halo: true, L: 'MATMENYS' }); });
    out.tx(q0[0], q0[1], `${fn(deg)}°`, { h: 3, b: true, L: 'TEKSTAS', halo: true });
    return { out, info: { mz: M, U: { wall: K.wall.U, roof: K.roof.U }, pitch: deg } };
  }

  /* ---------- MZ-4: rūsys (siena – grindys – perdanga) ---------- */
  function rusys(p, S_) {
    const out = new Out(S_), K = by(p), M = [], Bc = wctx(K.base), W = wctx(K.wall), SL = pos(K.slab), xR = 95, zS = 78, tS = SL[SL.length - 1].o1, zGF = zS + tS, zG = zGF + TER, zPl = Math.max(zG + 30, zS + 4), zT = zGF + 50;
    const LS = safe(() => N.Eng.view(p).sum.heat.loss.u.baseFloor), FLc = Object.assign({}, K.floor, { name: 'Rūsio grindys', U: LS != null ? LS : K.floor.U }), FL = pos(FLc), im = FL.findIndex((r) => r.main), zF = -FL[FL.length - 1].o1, is = SL.findIndex((r) => r.kind === 'con' && r.t >= 100 || r.kind === 'wood' || r.frac), padW = 20, zPad = zF - 30; void im;
    const xO = -Bc.T, xL = xO - 35;
    fill(out, (s, k) => [s, k], xL, xO, zPad - 12, zG, 'gr', '#b79f7a', true); fill(out, (s, k) => [s, k], xL, xR, zPad - 24, zPad - 12, 'gr', '#b79f7a', true); out.ln([xL, zG], [-Bc.T, zG], 'cut', { w: 0.5, col: '#5b4a2f', L });
    fill(out, (s, k) => [s, k], -Bc.oS0 + padW, xR, zPad - 12, zF, 'gr', '#b79f7a', true);
    fill(out, (s, k) => [s, k], xO, -Bc.oS1 - padW, zPad - 12, zF, 'gr', '#c9bfa6', true); fill(out, (s, k) => [s, k], -Bc.oS1 - padW, -Bc.oS0 + padW, zPad - 12, zPad, 'gr', '#c9bfa6', true); // skalda aplink drenažą ir po padu
    { const g = Bc.R.find((r) => r.kind === 'gr'); if (g) fill(out, (s, k) => [s, k], -g.o1, -g.o0, zG - 8, zG, 'gr', '#b79f7a', true); }
    FL.forEach((r) => lay(out, M, HX(0, 0), r, -Bc.oS0, xR));
    zones(Bc, { inn: [0, zS], str: [zF, zS + (is >= 0 ? tS - SL[is].o1 : 0)], ins: [zF, zPl], out: [zF, zG], draw: (r, a, b) => lay(out, M, VX(0), r, a, r.kind === 'gr' ? zG - 8 : b) });
    fill(out, (s, k) => [s, k], -Bc.oS1 - padW, -Bc.oS0 + padW, zPad, zF, 'con', '#9aa0a6');
    // perdanga virš rūsio: laikantis sluoksnis remiasi į sieną
    SL.forEach((r) => lay(out, M, HX(0, zGF), r, r.i === is ? -Bc.oS0 - 12 : r.i < is ? -W.oS0 : 0, xR));
    if (is >= 0) fill(out, (s, k) => [s, k], -Bc.oS1, -Bc.oS0 - 12, zGF - SL[is].o1, zGF - SL[is].o0, 'con', '#9aa0a6');
    const shift = Bc.oS1 - W.oS1, F = (s, k) => [-k - shift, s]; zones(W, { inn: null, str: [zGF - (is >= 0 ? SL[is].o0 : 0), zT], ins: [zPl, zT], out: [zPl, zT], draw: (r, a, b) => lay(out, M, F, r, a, b) }); W.R.filter((r) => r.i < W.i0).forEach((r) => lay(out, M, F, r, zGF, zT));
    out.pl(circ([xO + 10, zPad + 6], 5.5, 22), 'cut', { f: '#ffffff', w: 0.4, col: '#2f6f4f', L });
    [[xR, zF - 4, 4], [xR, zS - 4, zGF + 4]].forEach((q) => brk(out, [q[0], q[1]], [q[0], q[2]])); brk(out, [-W.T - shift - 4, zT], [-shift + 4, zT]); const zb = zS * 0.55; brk(out, [xO - 3, zb], [4, zb]);
    const tL = xL - out.u(4); list(out, K.wall, W.R, W.R.map((r) => F(zT - 8, mid(r))), [tL, zT + out.u(6)], -1, 'iš vidaus į išorę'); list(out, K.base, Bc.R, Bc.R.map((r) => [-mid(r), zb - 14]), [tL, zb + out.u(4)], -1, 'iš vidaus į išorę; U – su grunto varža');
    list(out, K.slab, SL, SL.map((r) => [55, zGF - mid(r)]), [xR + out.u(14), zT + out.u(6)], 1, 'iš viršaus į apačią (perdanga tarp šildomų aukštų)'); list(out, FLc, FL, FL.map((r) => [55, -mid(r)]), [xR + out.u(14), 26], 1, 'iš viršaus į apačią; U – su grunto varža');
    note(out, [xO + 10, zPad + 6], [tL, zPad + 14], ['Drenažo vamzdis su filtru prie pado, nuolydis į šulinį;', 'reikalingumas – pagal geologinius tyrimus'], -1); note(out, [-Bc.oS1 - 4, zF], [xR + out.u(14), zPad - 8], ['Hidroizoliacija ištisinė: grindys – siena, kampe – užapvalinimas;', 'padas – pagal konstruktoriaus projektą (matmenys sutartiniai)'], 1);
    dimLayers(out, Bc, zPad - 30, zPad - 24); dimDown(out, FL, 0, xR + 8, xR); dimDown(out, SL, zGF, xR + 8, xR);
    const Lb = (p.levels || []).find((l) => (l.idx != null ? l.idx : l.level) === -1); levelMark(out, 36, zGF, '±0,000', true, '1 aukšto grindys'); levelMark(out, 36, 0, lv(-((Lb ? Lb.height + (Lb.slab || 30) : 280))), true, 'rūsio grindys'); levelMark(out, xL + 14, zG, lv(TER), true, 'žemė');
    out.tx(-20, zPad - out.u(20) - 24, `Rūsio aukštis brėžinyje sutrumpintas; tikras – ${fn(Lb ? Lb.height * 10 : null)} mm.`, { h: 2.4, L: 'TEKSTAS' });
    return { out, info: { mz: M, U: { base: K.base.U, wall: K.wall.U, slab: K.slab.U, baseFloor: FLc.U } } };
  }
  const safe = (f) => { try { return f(); } catch (e) { return null; } };

  /** Mastelio juosta 0–50 cm; matavimo linija (#010203) – testui ir patikrai liniuote išspausdinus. */
  function bar(out, x, y) { for (let i = 0; i < 5; i++) out.pl([[x + i * 10, y], [x + (i + 1) * 10, y], [x + (i + 1) * 10, y + out.u(1.2)], [x + i * 10, y + out.u(1.2)]], 'thin', { L: 'MASTELIS', f: i % 2 ? '#ffffff' : '#111317', col: '#111317', w: 0.13 }); out.ln([x, y - out.u(0.8)], [x + 50, y - out.u(0.8)], 'thin', { L: 'MASTELIS', col: '#010203', w: 0.2 }); [0, 10, 20, 30, 40, 50].forEach((v) => out.tx(x + v, y + out.u(2), String(v) + (v === 50 ? ' cm' : ''), { h: 1.8, L: 'MASTELIS' })); }

  const DEF = { cokolis: ['MZ-1', () => 'Cokolio mazgas: siena, pamatas, grindys ant grunto', cokolis], langas: ['MZ-2', () => 'Lango mazgas: palangė ir sąrama', langas], karnizas: ['MZ-3', (p) => (rtOf(p).flat ? 'Parapeto mazgas: siena ir plokščias stogas' : 'Karnizo mazgas: siena ir šlaitinis stogas'), karnizas], rusys: ['MZ-4', () => 'Rūsio mazgas: siena, grindys, perdanga', rusys] };
  const mzKeys = (p) => { try { if (!S.isBuilder(p)) return []; const k = S.kindsOf(p); return Object.keys(DEF).filter((x) => x !== 'rusys' || k.includes('base')); } catch (e) { return []; } };
  DR.kinds.mz = { list: mzKeys, title: (p, k) => DEF[k][1](p), num: (p, k) => DEF[k][0], scales: [10, 15, 20, 25], sub: 'Matmenys milimetrais, aukščiai metrais. Sluoksniai ir U – iš šio namo konstrukcijų', notes: () => ['Sluoksniai ir U vertės – iš šio namo konstrukcijų redaktoriaus. ' + FLAG + '.'], build: (p, k, S_) => { const q = DEF[k][2](p, S_ || 10), b = q.out.bbox(); bar(q.out, b.x0, b.y0 - q.out.u(8)); return q; } };
  S.mzSheets = (p) => mzKeys(p).map((a) => ({ kind: 'mz', arg: a }));
  S.mzPdf = (p) => S.sheetsPdf(p, S.mzSheets(p));
})();
