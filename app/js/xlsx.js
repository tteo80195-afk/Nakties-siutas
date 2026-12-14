/* Sąmata Excel formatu (.xlsx): Santrauka, Sąmata su formulėmis, Medžiagų kiekiai, Etapai.
   Be bibliotekų: OOXML lapai + ZIP (STORE) su CRC32. Atsidaro Excel, LibreOffice, Google Sheets, Numbers. */
(function () {
  const N = window.N;

  /* ---------- ZIP (be suspaudimo) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let off = 0;
    const d = new Date();
    const dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const [name, text] of files) {
      const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, dosT, true); h.setUint16(12, dosD, true); h.setUint32(14, crc, true);
      h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nb, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, dosT, true); c.setUint16(14, dosD, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nb);
      off += 30 + nb.length + data.length;
    }
    const csize = central.reduce((s, a) => s + a.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, csize, true); e.setUint32(16, off, true);
    const all = [...parts, ...central, new Uint8Array(e.buffer)];
    const out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
    let o = 0; for (const a of all) { out.set(a, o); o += a.length; }
    return out;
  }

  /* ---------- Lapai ---------- */
  const xe = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  // stiliai: 0 įprastas, 1 antraštė (pusjuodis su fonu), 2 € skaičius, 3 pusjuodis € suma, 4 skaičius 0,00, 5 pavadinimas (didelis), 6 pusjuodis tekstas, 7 %
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/><numFmt numFmtId="165" formatCode="#,##0.00"/><numFmt numFmtId="166" formatCode="0.0%"/></numFmts>
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8ECFF"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment wrapText="1" vertical="center"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>
<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  /** rows: masyvas eilučių; ląstelė – reikšmė arba {v, f (formulė be =), s (stilius)} */
  function sheetXML(rows, widths, freeze) {
    const out = [];
    rows.forEach((r, ri) => {
      if (!r) return;
      const cells = r.map((c, ci) => {
        if (c == null || c === '') return '';
        const o = typeof c === 'object' ? c : { v: c };
        const ref = colName(ci) + (ri + 1);
        const s = o.s ? ` s="${o.s}"` : '';
        if (o.f) return `<c r="${ref}"${s}><f>${xe(o.f)}</f>${o.v != null && typeof o.v === 'number' ? `<v>${o.v}</v>` : ''}</c>`;
        if (typeof o.v === 'number' && isFinite(o.v)) return `<c r="${ref}"${s}><v>${Math.round(o.v * 1e4) / 1e4}</v></c>`;
        return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xe(o.v)}</t></is></c>`;
      }).join('');
      out.push(`<row r="${ri + 1}">${cells}</row>`);
    });
    const cols = widths ? '<cols>' + widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' : '';
    const pane = freeze ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freeze}" topLeftCell="A${freeze + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : '';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pane}${cols}<sheetData>${out.join('')}</sheetData></worksheet>`;
  }

  function build(p) {
    const est = N.estimate(p);
    const Pro = N.Pro && N.Pro.on ? N.Pro : null;
    const mk = Pro ? (+Pro.s.markup || 0) / 100 : 0;
    const PSc = Pro && N.Price ? N.Price.summary(p, { est, cp: (v) => Pro.client(v) }) : null;
    const stageName = (s) => ((N.STAGES || []).find((x) => x.key === s) || {}).name || (N.GROUP_NAMES && N.GROUP_NAMES[s]) || s;
    const src = (l) => { const st = N.PriceUnc ? N.PriceUnc.status(l) : null; return st === 'missing' ? 'TRŪKSTA KAINOS (0 €)' : st === 'checked' ? 'rinkos kaina – patikrinta' : st === 'sheet' ? 'rinkos kaina – reikia patikrinti' : l.src === 'sheet' ? 'rinkos kaina' : l.src === 'own' ? 'savas įkainis' : 'įvertinimas'; };

    // Sąmata
    const H = ['Etapas', 'Kodas', 'Darbas / medžiaga', 'Kiekis', 'Vnt.', 'Medžiagos €', 'Darbas €', 'Iš viso €', 'Darbo val.', 'Kainos šaltinis'];
    if (Pro) H.push('Kaina užsakovui €');
    const S = [H.map((v) => ({ v, s: 1 }))];
    est.lines.forEach((l) => {
      const r = S.length + 1;
      const row = [stageName(l.stage), l.id, l.name, { v: l.qty, s: 4 }, l.unit, { v: l.m, s: 2 }, { v: l.d, s: 2 }, { f: `F${r}+G${r}`, v: l.t, s: 2 }, { v: l.h, s: 4 }, src(l)];
      if (Pro) row.push({ f: `ROUND(H${r}*(1+Santrauka!$B$8),2)`, v: Math.round(l.t * (1 + mk) * 100) / 100, s: 2 }); // TK-406: centais, ne sveikais eurais kiekvienoje eilutėje
      S.push(row);
    });
    const last = S.length;
    const tot = ['', '', { v: 'IŠ VISO', s: 6 }, '', '', { f: `SUM(F2:F${last})`, s: 3 }, { f: `SUM(G2:G${last})`, s: 3 }, { f: `SUM(H2:H${last})`, v: est.total, s: 3 }, { f: `SUM(I2:I${last})`, s: 6 }, ''];
    if (Pro) tot.push({ f: `SUM(K2:K${last})`, s: 3 });
    S.push(tot);
    const totalRef = `Sąmata!H${last + 1}`;

    // Santrauka
    const R = [
      [{ v: p.name || 'Mano namas', s: 5 }],
      ['Data', new Date().toLocaleDateString(N.LOCALE)],
      ['Naudingasis plotas, m²', { v: est.net, s: 4 }],
      ['Statybinis plotas (pagal išorinį sienų kontūrą), m²', { v: est.gross, s: 4 }],
      ['Statybų kaina (savikaina), €', { f: totalRef, v: est.total, s: 3 }],
      ['Kaina už m² naudingo ploto, €', { f: `B5/B3`, s: 2 }],
      ['Kainos su PVM, eurais.'],
    ];
    if (Pro) {
      R.push(['Antkainis', { v: mk, s: 7 }]);
      R.push(['Kaina užsakovui, €', { f: 'ROUND(B5*(1+B8),2)', s: 3 }]); // TK-406: = Σ eilučių „Kaina užsakovui“ (centais)
      if (Pro.s.company) R.push(['Rangovas', Pro.s.company + (Pro.s.code ? ', įm. k. ' + Pro.s.code : '')]);
      const c = p.client || {};
      if (c.name) R.push(['Užsakovas', c.name + (c.contact ? ', ' + c.contact : '')]);
      if (c.address) R.push(['Statybos vieta', c.address]);
      R.push(['Pasiūlymas galioja, d.', Pro.s.validity]);
    }
    // T33: vienas kainos šaltinis – bazinė kaina + pavadinti priedai = statybos kaina; P50 / P90 (core/price-summary.js)
    const PS = N.Price ? N.Price.summary(p, { est }) : null;
    if (PS) {
      R.push([]);
      R.push([{ v: N.Price.eqText(PS), s: 6 }]);
      N.Price.xlsxRows(PS).forEach(([a, v], i, arr) => R.push([a, { v, s: /^Statybos kaina/.test(a) ? 3 : 2 }]));
      if (PSc) R.push(['Statybos kaina užsakovui (su antkainiu), €', { v: PSc.total, s: 3 }]);
      if (PS.unc) R.push([N.Price.uncText(PS) + '.']);
    }
    R.push([]);
    R.push([{ v: 'Etapas', s: 1 }, { v: 'Suma, €', s: 1 }, { v: 'Dalis', s: 1 }]);
    const st0 = R.length + 1;
    const stages = [];
    est.lines.forEach((l) => { let s = stages.find((x) => x.k === l.stage); if (!s) stages.push((s = { k: l.stage, t: 0 })); s.t += l.t; });
    stages.forEach((s) => {
      const r = R.length + 1;
      R.push([stageName(s.k), { f: `SUMIF(Sąmata!A:A,A${r},Sąmata!H:H)`, v: s.t, s: 2 }, { f: `B${r}/B5`, s: 7 }]);
    });
    R.push([{ v: 'Iš viso', s: 6 }, { f: `SUM(B${st0}:B${R.length})`, s: 3 }]);

    // Kiekiai
    const Q = [['Grupė', 'Medžiaga', 'Kiekis', 'Vnt.', 'Pakuotės', 'Iš sąmatos eilučių'].map((v) => ({ v, s: 1 }))];
    N.BOM(p, est).forEach((b) => Q.push([b.group, b.name, { v: b.qty, s: 4 }, b.unit, b.pack, b.from]));
    Q.push([]);
    Q.push(['Kiekiai apytiksliai, su atsarga atraižoms.']);

    // Etapai (grafikas): 2 modelis – Monte Karlo P50 / P90 datos (N.Schedule.monteCarlo); senas modelis – tik atsarginis
    const E = [];
    let eCols = [6, 30, 13, 13, 13, 14];
    try {
      const S2 = N.Schedule;
      if (!(S2 && S2.prepare && N.SCHEDULE_DATA)) throw new Error('nėra 2 modelio');
      const A = N.App && N.App.p === p ? N.App : null;
      const t0 = A && A.simStartDate ? A.simStartDate() : new Date(new Date().setHours(0, 0, 0, 0)).getTime();
      const o = A && A.simOpts ? A.simOpts() : { mit: {}, screedCm: null };
      const ctx = S2.prepare(p, est, { mit: o.mit, screedCm: o.screedCm == null ? undefined : o.screedCm, order: o.order || undefined }); // tas pats grafikas kaip „Statybos“ skiltyje
      const plan = S2.simulate(p, est, t0, { ctx, events: false });
      const mc = S2.monteCarlo(ctx, t0, 500, 1 + (Math.floor(t0 / 864e5) % 9973), { stages: true });
      const d = (ms) => new Date(ms).toLocaleDateString(N.LOCALE);
      const cost = {};
      plan.stages.forEach((s) => { cost[s.key] = s.cost; });
      E.push(['Nr.', 'Kodas', 'Etapas', 'Pradžia (P50)', 'Pabaiga (P50)', 'Pabaiga (P90)', 'Trukmė, d. d. (P50)', 'Suma, €'].map((v) => ({ v, s: 1 })));
      mc.stages.slice().sort((a, b) => a.start50 - b.start50).forEach((s, i) => E.push([i + 1, s.id, s.name, d(s.start50Date), d(s.finish50Date), d(s.finish90Date), { v: s.wd50, s: 4 }, { v: Math.round(cost[s.id] || 0), s: 2 }]));
      const n = E.length;
      E.push(['', '', { v: 'Statybos kaina (bazinė + priedai)', s: 6 }, '', d(mc.p50.date), d(mc.p90.date), '', { f: `SUM(H2:H${n})`, v: plan.stages.reduce((a, s) => a + s.cost, 0), s: 3 }]);
      E.push([]);
      E.push(['', '', `Pradžia ${d(t0)}. ${ctx.system === 'frame' ? 'Karkasinis' : 'Mūrinis'} namas, ${Math.round(ctx.area)} m². Monte Karlo: ${mc.n} scenarijų (PERT trukmės, oras ±3 °C, rizikos R1–R12).`]);
      { const fc = N.buildForecast && N.buildForecast(p, est); if (fc) E.push(['', '', 'Statybos trukmė ' + N.durText(fc, true) + '.']); }
      if (PS) { E.push(['', '', N.Price.eqText(PS) + '.']); if (PS.p50 != null) E.push(['', '', N.Price.rangeText(PS) + ' (statybos kaina + rizikos R1–R12).']); }
      const on = N.SCHEDULE_DATA.mitigations.filter((m) => ctx.mit[m.id]).map((m) => m.name_i18n_key.toLowerCase());
      E.push(['', '', 'Pasirinktos priemonės: ' + (on.join(', ') || 'nėra') + `. Lyginamasis sluoksnis: ${ctx.screedCm ? ctx.screedCm + ' cm' : 'nėra'}.`]);
      E.push(['', '', 'Suma – deterministinio grafiko etapo kaina; datos – kiekvieno etapo P50 / P90 per visus scenarijus. Dalis skaičių – prielaidos, tikslinamos (data/schedule/lt-vienbutis.json).']);
      eCols = [6, 8, 46, 14, 14, 14, 12, 14];
    } catch (e2) {
      E.length = 0;
      E.push(['Nr.', 'Etapas', 'Pradžia', 'Pabaiga', 'Darbo dienos', 'Suma, €'].map((v) => ({ v, s: 1 })));
      try {
        const t0 = Date.now();
        const plan = N.Schedule.plan(est.stages, t0, { events: false });
        const f = (wd) => new Date(N.Schedule.wdDate(t0, wd)).toLocaleDateString(N.LOCALE);
        plan.stages.forEach((st, i) => E.push([i + 1, st.name || stageName(st.key), f(st.start), f(st.end), { v: st.days, s: 4 }, { v: st.cost, s: 2 }]));
        E.push(['', { v: 'Iš viso', s: 6 }, '', '', { f: `SUM(E2:E${E.length})`, s: 6 }, { f: `SUM(F2:F${E.length})`, s: 3 }]);
        E.push([]);
        E.push(['', 'Darbo dienos be švenčių; žiemą lauko darbai lėtesni (×1,4).']);
      } catch (e) { E.push(['', 'Grafiko sudaryti nepavyko']); }
    }

    const sheets = [
      ['Santrauka', sheetXML(R, [34, 18, 10], 0)],
      ['Sąmata', sheetXML(S, Pro ? [22, 10, 46, 10, 7, 13, 13, 13, 11, 15, 16] : [22, 10, 46, 10, 7, 13, 13, 13, 11, 15], 1)],
      ['Kiekiai', sheetXML(Q, [24, 42, 10, 7, 26, 24], 1)],
      ['Etapai', sheetXML(E, eCols, 1)],
    ];
    // GRK-13: kiekių pagrindimas – kiekvienos eilutės formulė ir elementai (qbasis.js)
    if (N.QBasis) sheets.push(['Pagrindimas', sheetXML(N.QBasis.sheetRows(p, est), [20, 10, 44, 10, 7, 70, 40], 1)]);
    const files = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
      ['docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(p.name || 'Namas')} – sąmata</dc:title><dc:creator>Namo konfigūratorius</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xe(s[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', STYLES],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s[1]]),
    ];
    return zip(files);
  }

  N.XLSX = {
    build, zip, crc32,
    async export(app) {
      try {
        const bytes = build(app.p);
        const ok = await app.saveBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), app.fileBase() + ' – sąmata.xlsx');
        app.toast(ok ? 'Sąmata atsisiųsta (Excel: Santrauka, Sąmata, Kiekiai, Etapai).' : 'Jei atsisiuntimas neprasidėjo, ši naršyklės vieta jo neleidžia.');
      } catch (e) { console.error(e); app.toast('Excel failo sukurti nepavyko.'); }
    },
  };
})();
