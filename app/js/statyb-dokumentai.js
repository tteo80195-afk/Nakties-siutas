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
    let pages = S.mainPages ? S.mainPages(doc, p, lt0) : 0; // e1228: pagrindiniai skaičiai ir normų skaičiavimai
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
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); mut(); doc.text(lt(`${k.presetName}; storis ${fn(k.t / 10, 1)} cm${k.custom ? '; sluoksniai pakeisti rankomis' : ''}${k.ground ? `; su grunto varža R = ${fn(k.Rg, 2)}` : ''}${k.near ? '; kaina pagal artimiausią įkainį – tikslinama' : ''}`).slice(0, 110), x0, y + 4);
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
        doc.text(doc.splitTextToSize(lt(`${i + 1}. ${r.name}${r.main ? ' (pagr. šiltinimas)' : ''}${r.frac ? ` – karkasas ${fn(r.frac * 100, 0)} %` : ''}`), 60)[0], tx, yy);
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
          doc.text(doc.splitTextToSize(lt(r.name), 58)[0], x0, yy); doc.text(lt(`${fn(r.qty, r.unit === 'm' ? 1 : 0)} ${r.unit}`), x0 + 60, yy);
          const nl = (doc.splitTextToSize(lt(r.note || ''), colW - 78) || []).slice(0, 2); mut();
          nl.forEach((t, j) => doc.text(t, x0 + 76, yy + j * 3.4));
          if (nl.length > 1) yy += 3.4;
        });
        if (s.calc) { yy += 5; mut(); doc.text(doc.splitTextToSize(lt(s.calc), colW)[0], x0, yy); }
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
      ${S.factsHtml ? S.factsHtml(p) : ''}<h3>Sluoksnių lentelė (peržiūra)</h3><table data-docs-prev><thead><tr><th>Konstrukcija</th><th>Sluoksniai (iš vidaus į išorę)</th><th class="n">Storis, cm</th><th class="n">U, W/(m²·K)</th></tr></thead><tbody>${K.map((k) => `<tr><td>${esc(k.name)}<br><span class="mu">${esc(k.presetName)}</span></td><td class="mu">${k.rows.map((r) => esc(r.name) + (r.kind === 'mem' ? '' : ' ' + fn(r.t, r.t % 1 ? 1 : 0) + ' mm')).join(' · ')}</td><td class="n">${fn(k.t / 10, 1)}</td><td class="n">${fn(k.U, 3)}</td></tr>`).join('')}</tbody></table>`;
  }, act(el, app) {
    const a = el.dataset.sx, p = app.p, base = (app.fileBase ? app.fileBase() : (p.name || 'namas')).replace(/\s+/g, ' ');
    if (a === 'lapai') S.savePdf(el, app, S.mepPdf(p), 'inžinerijos lapai.pdf');
    if (a === 'csvL') download(base + ' – ' + S.tr('konstrukcijų sluoksniai.csv'), layersCSV(p), 'text/csv;charset=utf-8');
    if (a === 'csvF') download(base + ' – ' + S.tr('pagrindiniai skaičiai.csv'), S.factsCSV(p), 'text/csv;charset=utf-8');
    if (a === 'csvN') download(base + ' – ' + S.tr('normų skaičiavimai.csv'), S.normCSV(p), 'text/csv;charset=utf-8');
    if (a === 'csvM') download(base + ' – ' + S.tr('inžinerijos kiekiai.csv'), mepCSV(p), 'text/csv;charset=utf-8');
    if (a === 'dxf') download(base + ' – ' + S.tr('inžinerijos schemos ir sluoksniai.dxf'), N.DXF && N.DXF.toBytes ? N.DXF.toBytes(dxf(p)) : dxf(p), 'application/dxf');
    return null;
  } });
})();
