/* Namo konfigūratorius — DXF eksportas (AutoCAD 2000 / AC1015 ASCII, vienetai cm).
   Lapai išdėstomi: planai viršuje, fasadai po jais, pjūviai, išklotinės, mazgai apačioje.
   Matmenų grandinės rašomos tikrais DIMENSION objektais (matuojami CAD programoje),
   užpildai – HATCH (SOLID ir linijiniai raštai). */
(function () {
  const N = window.N;
  const DXF = (N.DXF = {});
  const LAYERS = [
    ['0', 7], ['SIENOS', 7], ['ANGOS', 4], ['MATMENYS', 3], ['TEKSTAS', 2], ['BALDAI', 8], ['FASADAI', 5], ['PJUVIAI', 1], ['APLINKA', 94], ['UZPILDAS', 9], ['RASTAI', 8], ['ANGU_ZYMES', 5], ['REVIZIJOS', 1], ['Defpoints', 7],
  ];
  // Tekstas rašomas Baltic (Windows-1257) koduote – $DWGCODEPAGE ANSI_1257
  const CP = { '−': 0x2d, 'Ą': 0xc0, 'ą': 0xe0, 'Č': 0xc8, 'č': 0xe8, 'Ę': 0xc6, 'ę': 0xe6, 'Ė': 0xcb, 'ė': 0xeb, 'Į': 0xc1, 'į': 0xe1, 'Š': 0xd0, 'š': 0xf0, 'Ų': 0xd8, 'ų': 0xf8, 'Ū': 0xdb, 'ū': 0xfb, 'Ž': 0xde, 'ž': 0xfe, '–': 0x96, '—': 0x97, '„': 0x84, '“': 0x93, '”': 0x94, '±': 0xb1, '²': 0xb2, '°': 0xb0, '×': 0xd7, '·': 0xb7, '…': 0x85, '’': 0x92, 'Ä': 0xc4, 'ä': 0xe4, 'Ö': 0xd6, 'ö': 0xf6, 'Ü': 0xdc, 'ü': 0xfc };
  const enc = (s) => String(s).replace(/−/g, '-').replace(/[\r\n]+/g, ' ').replace(/Ψ/g, 'psi').replace(/≈/g, '~').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/λ/g, 'lambda').replace(/⚠/g, '!').replace(/[⌀Øø]/g, '%%c');
  DXF.toBytes = (str) => {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      out[i] = c < 0x80 ? c : CP[str[i]] || 0x3f;
    }
    return out;
  };
  const f = (v) => { const r = Math.round(v * 1000) / 1000; return (Object.is(r, -0) ? 0 : r).toString(); };

  // Linijiniai raštai: [kampas°, žingsnis popieriaus mm] – pagal SVG raštų prasmę
  const HATCH = {
    hatch45: ['ANSI31', [[45, 1.6]]],
    block: ['ANSI31', [[45, 1.6]]],
    brick: ['ANSI31', [[45, 1.2]]],
    conc: ['ANSI37', [[45, 2.4], [135, 2.4]]],
    ins: ['ANSI37', [[60, 1.6], [120, 1.6]]],
    eps: ['ANSI37', [[60, 1.6], [120, 1.6]]],
    xps: ['ANSI37', [[30, 1.4], [150, 1.4]]],
    wood: ['ANSI31', [[0, 1.0]]],
  };

  /** opt.sheets – tik šie lapai [{kind, arg, S?, out?, noTitle?}] (pvz., vienas „Sklypo planas M 1:500“, sklypo-lapas.js); be jo – visas komplektas. */
  DXF.fromProject = (p, opt = {}) => {
    const D = N.Drawings;
    const sheets = opt.sheets || D.sheetList(p);
    const LSET = new Set(LAYERS.map((x) => x[0])), extraLayers = new Set(); // sluoksniai, kurių nėra LAYERS (pvz., SKLYPAS) – įrašomi į lentelę
    let H = 0x30;
    const hd = () => (H++).toString(16).toUpperCase();
    // pastovūs objektų adresai
    const MS = hd(), PS = hd(), LAY_M = hd(), LAY_P = hd(), DICT = hd(), DGRP = hd(), DLAY = hd();
    const ents = []; // modelio erdvės objektai (tekstas be 0/5/330 – pridedama emit metu)
    const blocks = []; // *D blokai: { name, rec, body: [] }
    const dimStyles = new Map(); // S → { name, h }
    let ext = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const grow = (x, y) => { ext.x0 = Math.min(ext.x0, x); ext.y0 = Math.min(ext.y0, y); ext.x1 = Math.max(ext.x1, x); ext.y1 = Math.max(ext.y1, y); };
    const ent = (arr, owner, type, layer, extra, ...pairs) => {
      arr.push(0, type, 5, hd(), 330, owner, 100, 'AcDbEntity', 8, layer);
      if (!LSET.has(layer)) extraLayers.add(layer);
      if (extra) arr.push(...extra);
      arr.push(...pairs);
    };
    const stats = { lines: 0, polylines: 0, texts: 0, hatches: 0, dims: 0 };
    const dimStyle = (S) => {
      if (!dimStyles.has(S)) dimStyles.set(S, { name: 'NAMAS_' + S, h: hd(), S });
      return dimStyles.get(S).name;
    };

    const GAP = 600;
    const rows = { plan: [], elev: [], sect: [], int: [], det: [] };
    sheets.forEach((s) => {
      const K = D.kinds && D.kinds[s.kind];
      const S = s.S || (K && K.scales ? K.scales[0] : 100);
      const out = s.out || D.primsFor(p, s.kind, s.arg, S);
      let rk = s.kind === 'found' || s.kind === 'roof' ? 'plan' : s.kind;
      if (!rows[rk]) { if (!opt.sheets) return; rk = 'plan'; } // nežinomas lapo tipas – praleidžiamas (išskyrus aiškiai paprašytus)
      rows[rk].push({ s, out, S, bb: out.bbox() });
    });
    const RV = N.Changes ? N.Changes.revisions(p) : [];
    const revTxt = RV.length ? RV.slice(-3).map((v) => 'Rev ' + v.rev + ' ' + v.date + ' (Nr. ' + v.changes.join(', ') + ')').join('; ') : '';
    let yTop = 0;
    const rowOrder = ['plan', 'elev', 'sect', 'int', 'det'];
    for (const rk of rowOrder) {
      const row = rows[rk];
      if (!row.length) continue;
      const hMax = Math.max(...row.map((r) => r.bb.h));
      let x = 0;
      for (const r of row) {
        const dx = x - r.bb.x0, dy = yTop - r.bb.y1;
        emit(r.out, dx, dy);
        // pavadinimas po brėžiniu
        const k = r.S / 100, ty = yTop - r.bb.h - 120 * k;
        if (r.s.noTitle) { x += r.bb.w + GAP; continue; }
        text(ents, MS, x + r.bb.w / 2, ty, 50 * k, D.titleOf(r.s.kind, p, r.s.arg).toUpperCase(), 'TEKSTAS', 1);
        text(ents, MS, x + r.bb.w / 2, ty - 70 * k, 25 * k, 'M 1:' + r.S, 'TEKSTAS', 1);
        if (revTxt) text(ents, MS, x + r.bb.w / 2, ty - 110 * k, 20 * k, revTxt, 'REVIZIJOS', 1); // GRK-10: revizijos po kiekvienu brėžiniu
        x += r.bb.w + (r.S < 100 ? GAP / 3 : GAP);
      }
      yTop -= hMax + GAP + 200;
    }

    function text(arr, owner, x, y, h, s, layer, just = 0, rot = 0, vjust = 0) {
      const pr = [100, 'AcDbText', 10, f(x), 20, f(y), 30, '0', 40, f(h), 1, enc(s)];
      if (rot) pr.push(50, f(rot));
      if (just || vjust) pr.push(72, String(just), 11, f(x), 21, f(y), 31, '0');
      pr.push(100, 'AcDbText');
      if (vjust) pr.push(73, String(vjust));
      ent(arr, owner, 'TEXT', layer, null, ...pr);
      if (arr === ents) { grow(x, y); stats.texts++; }
    }
    function line(arr, owner, a, b, layer, dashed) {
      ent(arr, owner, 'LINE', layer, dashed ? [6, 'DASHED'] : null, 100, 'AcDbLine', 10, f(a[0]), 20, f(a[1]), 30, '0', 11, f(b[0]), 21, f(b[1]), 31, '0');
      if (arr === ents) { grow(a[0], a[1]); grow(b[0], b[1]); stats.lines++; }
    }
    function hatch(rings, layer, name, defs, S) {
      const pr = [100, 'AcDbHatch', 10, '0', 20, '0', 30, '0', 210, '0', 220, '0', 230, '1', 2, name, 70, defs ? '0' : '1', 71, '0', 91, String(rings.length)];
      rings.forEach((ring, i) => {
        pr.push(92, i === 0 ? '3' : '2', 72, '0', 73, '1', 93, String(ring.length));
        ring.forEach((q) => pr.push(10, f(q[0]), 20, f(q[1])));
        pr.push(97, '0');
      });
      pr.push(75, '0', 76, '1');
      if (defs) {
        const k = S / 10; // popieriaus mm → cm
        pr.push(52, '0', 41, f(k), 77, '0', 78, String(defs.length));
        defs.forEach(([ang, step]) => {
          const r = (ang * Math.PI) / 180, d = step * k;
          pr.push(53, f(ang), 43, '0', 44, '0', 45, f(-Math.sin(r) * d), 46, f(Math.cos(r) * d), 79, '0');
        });
      }
      pr.push(98, '0');
      ent(ents, MS, 'HATCH', layer, null, ...pr);
      stats.hatches++;
    }
    // DIMENSION + jo anoniminis blokas *Dn su atvaizdu (CAD jį perpieš pagal DIMSTYLE)
    function dimension(e, dx, dy, S) {
      const q = e.pts.map((v) => [v[0] + dx, v[1] + dy]);
      const [e1, e2, d1, d2, tp] = q;
      const hz = e.dim.dir === 'h';
      const len = hz ? d2[0] - d1[0] : d2[1] - d1[1];
      if (Math.abs(len) < 0.05) return;
      const k = S / 10, name = '*D' + (blocks.length + 1), rec = hd();
      const body = [];
      const BL = '0';
      const along = (pt, t) => (hz ? [pt[0] + t, pt[1]] : [pt[0], pt[1] + t]);
      line(body, rec, along(d1, -2 * k), along(d2, 2 * k), BL);
      if (e.dim.ext) {
        const s = e.dim.side * 1.5 * k;
        line(body, rec, e1, hz ? [d1[0], d1[1] + s] : [d1[0] + s, d1[1]], BL);
        line(body, rec, e2, hz ? [d2[0], d2[1] + s] : [d2[0] + s, d2[1]], BL);
      }
      const t = 0.65 * k;
      [d1, d2].forEach((c) => line(body, rec, [c[0] - t, c[1] - t], [c[0] + t, c[1] + t], BL));
      text(body, rec, tp[0], tp[1], e.dim.h * k, String(Math.round(Math.abs(len) * 10)), BL, 1, hz ? 0 : 90, 2);
      [d2, e1, e2].forEach((c) => ent(body, rec, 'POINT', 'Defpoints', null, 100, 'AcDbPoint', 10, f(c[0]), 20, f(c[1]), 30, '0'));
      blocks.push({ name, rec, body });
      ent(ents, MS, 'DIMENSION', e.L || 'MATMENYS', null,
        100, 'AcDbDimension', 2, name, 3, dimStyle(S), 10, f(d2[0]), 20, f(d2[1]), 30, '0', 11, f(tp[0]), 21, f(tp[1]), 31, '0',
        70, '160', 71, '5', 1, '<>',
        100, 'AcDbAlignedDimension', 13, f(e1[0]), 23, f(e1[1]), 33, '0', 14, f(e2[0]), 24, f(e2[1]), 34, '0', 50, hz ? '0' : '90',
        100, 'AcDbRotatedDimension');
      q.forEach((v) => grow(v[0], v[1]));
      stats.dims++;
    }
    function emit(out, dx, dy) {
      const S = out.S;
      for (const e of out.a) {
        if (e.noDxf) continue;
        if (e.t === 'pl') {
          if (e.dim) { dimension(e, dx, dy, S); continue; }
          const q = e.pts.map((v) => [v[0] + dx, v[1] + dy]);
          if (e.solid) {
            if (q.length >= 3) { hatch([q], e.L || 'UZPILDAS', 'SOLID', null, S); q.forEach((v) => grow(v[0], v[1])); }
            continue;
          }
          if (e.pat && HATCH[e.pat] && e.c !== false && q.length >= 3) {
            const [nm, defs] = HATCH[e.pat];
            const rings = [q].concat((e.holes || []).filter((hh) => hh.length >= 3).map((hh) => hh.map((v) => [v[0] + dx, v[1] + dy])));
            hatch(rings, 'RASTAI', nm, defs, S);
          }
          if (e.st === 'none' && !e.c) continue;
          if (e.st === 'none' && e.pat === 'earth') continue;
          const L = e.L && e.L !== '0' ? e.L : 'FASADAI';
          if (q.length === 2) { line(ents, MS, q[0], q[1], L, e.dash || e.st === 'hid'); continue; }
          const pr = [100, 'AcDbPolyline', 90, String(q.length), 70, e.c ? '1' : '0'];
          q.forEach((v) => { pr.push(10, f(v[0]), 20, f(v[1])); grow(v[0], v[1]); });
          ent(ents, MS, 'LWPOLYLINE', L, e.dash || e.st === 'hid' ? [6, 'DASHED'] : null, ...pr);
          stats.polylines++;
        } else {
          const just = e.a === 'start' ? 0 : e.a === 'end' ? 2 : 1;
          const h = (e.h * S) / 10;
          text(ents, MS, e.x + dx, e.y + dy, h, e.s, e.L || 'TEKSTAS', just, e.rot || 0);
        }
      }
    }
    if (ext.x0 === Infinity) ext = { x0: 0, y0: 0, x1: 100, y1: 100 };
    if (!dimStyles.size) dimStyle(100);

    // ---- lentelės ----
    const T = [];
    const t = (...pairs) => T.push(...pairs);
    const table = (name, n, sub) => { const th = hd(); t(0, 'TABLE', 2, name, 5, th, 330, '0', 100, 'AcDbSymbolTable', 70, String(n)); if (sub) t(100, sub); return th; };
    const rec = (type, th, sub, hcode = 5) => { const h = hd(); t(0, type, hcode, h, 330, th, 100, 'AcDbSymbolTableRecord', 100, sub); return h; };
    let th = table('VPORT', 1);
    rec('VPORT', th, 'AcDbViewportTableRecord');
    const cx = (ext.x0 + ext.x1) / 2, cy = (ext.y0 + ext.y1) / 2;
    t(2, '*Active', 70, '0', 10, '0', 20, '0', 11, '1', 21, '1', 12, f(cx), 22, f(cy), 13, '0', 23, '0', 14, '10', 24, '10', 15, '10', 25, '10', 16, '0', 26, '0', 36, '1', 17, '0', 27, '0', 37, '0',
      40, f(Math.max(ext.y1 - ext.y0, (ext.x1 - ext.x0) / 1.6) * 1.05), 41, '1.6', 42, '50', 43, '0', 44, '0', 50, '0', 51, '0', 71, '0', 72, '1000', 73, '1', 74, '3', 75, '0', 76, '0', 77, '0', 78, '0', 281, '0', 65, '0', 146, '0');
    t(0, 'ENDTAB');
    th = table('LTYPE', 4);
    [['ByBlock', ''], ['ByLayer', ''], ['Continuous', 'Solid line']].forEach(([n, d]) => { rec('LTYPE', th, 'AcDbLinetypeTableRecord'); t(2, n, 70, '0', 3, d, 72, '65', 73, '0', 40, '0'); });
    rec('LTYPE', th, 'AcDbLinetypeTableRecord');
    t(2, 'DASHED', 70, '0', 3, '__ __ __', 72, '65', 73, '2', 40, '30', 49, '20', 74, '0', 49, '-10', 74, '0');
    t(0, 'ENDTAB');
    const LAY = LAYERS.concat([...extraLayers].filter((x) => x).map((x) => [x, 7]));
    th = table('LAYER', LAY.length);
    LAY.forEach(([name, col]) => { rec('LAYER', th, 'AcDbLayerTableRecord'); t(2, name, 70, '0', 62, String(col), 6, 'Continuous'); if (name === 'Defpoints') t(290, '0'); t(370, '-3'); });
    t(0, 'ENDTAB');
    th = table('STYLE', 1);
    const STD = rec('STYLE', th, 'AcDbTextStyleTableRecord');
    t(2, 'Standard', 70, '0', 40, '0', 41, '1', 50, '0', 71, '0', 42, '2.5', 3, 'txt', 4, '');
    t(0, 'ENDTAB');
    th = table('VIEW', 0); t(0, 'ENDTAB');
    th = table('UCS', 0); t(0, 'ENDTAB');
    th = table('APPID', 1);
    rec('APPID', th, 'AcDbRegAppTableRecord'); t(2, 'ACAD', 70, '0');
    t(0, 'ENDTAB');
    th = table('DIMSTYLE', dimStyles.size + 1, 'AcDbDimStyleTable');
    const dimRec = (name, h, o) => {
      t(0, 'DIMSTYLE', 105, h, 330, th, 100, 'AcDbSymbolTableRecord', 100, 'AcDbDimStyleTableRecord', 2, name, 70, '0', 3, '', 4, '',
        40, f(o.scale), 41, f(o.asz), 42, f(o.exo), 43, '3.75', 44, f(o.exe), 45, '0', 46, f(o.dle), 47, '0', 48, '0',
        140, f(o.txt), 141, '0', 142, f(o.tsz), 143, '0.03937007874', 144, f(o.lfac), 145, '0', 146, '1', 147, f(o.gap), 148, '0',
        71, '0', 72, '0', 73, '0', 74, '0', 75, '0', 76, '0', 77, '1', 78, '8', 79, '3',
        170, '0', 171, '3', 172, '1', 173, '0', 174, '0', 175, '0', 176, '0', 177, '0', 178, '0', 179, '2',
        271, String(o.dec), 272, '2', 273, '2', 274, '3', 275, '0', 276, '0', 277, '2', 278, '44', 279, '2', 280, '0', 281, '0', 282, '0', 283, '0', 284, '8', 285, '0', 286, '0', 288, '0', 289, '3', 340, STD, 371, '-2', 372, '-2');
    };
    dimRec('Standard', hd(), { scale: 1, asz: 2.5, exo: 0.625, exe: 1.25, dle: 0, txt: 2.5, tsz: 0, lfac: 1, gap: 0.625, dec: 4 });
    // brėžinio vienetai cm, DIMLFAC 10 → rodomi mm; DIMSCALE = M/10 (dydžiai – popieriaus mm)
    for (const ds of dimStyles.values()) dimRec(ds.name, ds.h, { scale: ds.S / 10, asz: 1.3, exo: 0, exe: 1.5, dle: 2, txt: 2.0, tsz: 1.3, lfac: 10, gap: 1, dec: 0 });
    t(0, 'ENDTAB');
    th = table('BLOCK_RECORD', 2 + blocks.length);
    t(0, 'BLOCK_RECORD', 5, MS, 330, th, 100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, '*Model_Space', 340, LAY_M);
    t(0, 'BLOCK_RECORD', 5, PS, 330, th, 100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, '*Paper_Space', 340, LAY_P);
    blocks.forEach((b) => t(0, 'BLOCK_RECORD', 5, b.rec, 330, th, 100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, b.name, 340, '0'));
    t(0, 'ENDTAB');

    // ---- blokai ----
    const B = [];
    const blk = (name, owner, flags, body) => {
      B.push(0, 'BLOCK', 5, hd(), 330, owner, 100, 'AcDbEntity', 8, '0', 100, 'AcDbBlockBegin', 2, name, 70, String(flags), 10, '0', 20, '0', 30, '0', 3, name, 1, '');
      B.push(...body);
      B.push(0, 'ENDBLK', 5, hd(), 330, owner, 100, 'AcDbEntity', 8, '0', 100, 'AcDbBlockEnd');
    };
    blk('*Model_Space', MS, 0, []);
    blk('*Paper_Space', PS, 0, []);
    blocks.forEach((b) => blk(b.name, b.rec, 1, b.body));

    // ---- objektai ----
    const O = [];
    O.push(0, 'DICTIONARY', 5, DICT, 330, '0', 100, 'AcDbDictionary', 281, '1', 3, 'ACAD_GROUP', 350, DGRP, 3, 'ACAD_LAYOUT', 350, DLAY);
    O.push(0, 'DICTIONARY', 5, DGRP, 330, DICT, 100, 'AcDbDictionary', 281, '1');
    O.push(0, 'DICTIONARY', 5, DLAY, 330, DICT, 100, 'AcDbDictionary', 281, '1', 3, 'Model', 350, LAY_M, 3, 'Layout1', 350, LAY_P);
    const layout = (h, name, flag, tab, br) => O.push(0, 'LAYOUT', 5, h, 330, DLAY, 100, 'AcDbPlotSettings', 1, '', 4, 'A3', 6, '', 40, '7.5', 41, '20', 42, '7.5', 43, '20', 44, '420', 45, '297', 46, '0', 47, '0', 48, '0', 49, '0', 140, '0', 141, '0', 142, '1', 143, '1', 70, String(flag), 72, '1', 73, '0', 74, '5', 7, '', 75, '16', 76, '0', 77, '2', 78, '300', 147, '1', 148, '0', 149, '0',
      100, 'AcDbLayout', 1, name, 70, '1', 71, String(tab), 10, '0', 20, '0', 11, '420', 21, '297', 12, '0', 22, '0', 32, '0', 14, f(ext.x0), 24, f(ext.y0), 34, '0', 15, f(ext.x1), 25, f(ext.y1), 35, '0', 146, '0', 13, '0', 23, '0', 33, '0', 16, '1', 26, '0', 36, '0', 17, '0', 27, '1', 37, '0', 76, '1', 330, br);
    layout(LAY_M, 'Model', 1024, 0, MS);
    layout(LAY_P, 'Layout1', 0, 1, PS);

    const HD = [0, 'SECTION', 2, 'HEADER',
      9, '$ACADVER', 1, 'AC1015',
      9, '$ACADMAINTVER', 70, '6',
      9, '$DWGCODEPAGE', 3, 'ANSI_1257',
      9, '$INSBASE', 10, '0', 20, '0', 30, '0',
      9, '$EXTMIN', 10, f(ext.x0), 20, f(ext.y0), 30, '0',
      9, '$EXTMAX', 10, f(ext.x1), 20, f(ext.y1), 30, '0',
      9, '$LIMMIN', 10, f(ext.x0), 20, f(ext.y0),
      9, '$LIMMAX', 10, f(ext.x1), 20, f(ext.y1),
      9, '$LTSCALE', 40, '1',
      9, '$TEXTSIZE', 40, '25',
      9, '$TEXTSTYLE', 7, 'Standard',
      9, '$CLAYER', 8, '0',
      9, '$DIMSTYLE', 2, dimStyle(100),
      9, '$DIMLFAC', 40, '10',
      9, '$INSUNITS', 70, '5',
      9, '$MEASUREMENT', 70, '1',
      9, '$LUNITS', 70, '2',
      9, '$HANDSEED', 5, (H + 1).toString(16).toUpperCase(),
      0, 'ENDSEC',
      0, 'SECTION', 2, 'CLASSES', 0, 'ENDSEC',
      0, 'SECTION', 2, 'TABLES'];
    const all = HD.concat(T, [0, 'ENDSEC', 0, 'SECTION', 2, 'BLOCKS'], B, [0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES'], ents, [0, 'ENDSEC', 0, 'SECTION', 2, 'OBJECTS'], O, [0, 'ENDSEC', 0, 'EOF']);
    const parts = [];
    for (let i = 0; i < all.length; i += 2) parts.push(String(all[i]).padStart(3, ' ') + '\r\n' + all[i + 1] + '\r\n');
    DXF.lastStats = Object.assign({ blocks: blocks.length, dimstyles: [...dimStyles.keys()] }, stats);
    return parts.join('');
  };
})();
