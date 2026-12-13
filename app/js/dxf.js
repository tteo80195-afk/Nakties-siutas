/* Namo konfigūratorius — DXF eksportas (AutoCAD R12 ASCII, vienetai cm).
   Lapai išdėstomi: planai viršuje, fasadai po jais, pjūviai apačioje. */
(function () {
  const N = window.N;
  const DXF = (N.DXF = {});
  const LAYERS = [
    ['0', 7], ['SIENOS', 7], ['ANGOS', 4], ['MATMENYS', 3], ['TEKSTAS', 2], ['BALDAI', 8], ['FASADAI', 5], ['PJUVIAI', 1], ['APLINKA', 94], ['UZPILDAS', 9],
  ];
  // Tekstas rašomas Baltic (Windows-1257) koduote – $DWGCODEPAGE ANSI_1257
  const CP = { 'Ą': 0xc0, 'ą': 0xe0, 'Č': 0xc8, 'č': 0xe8, 'Ę': 0xc6, 'ę': 0xe6, 'Ė': 0xcb, 'ė': 0xeb, 'Į': 0xc1, 'į': 0xe1, 'Š': 0xd0, 'š': 0xf0, 'Ų': 0xd8, 'ų': 0xf8, 'Ū': 0xdb, 'ū': 0xfb, 'Ž': 0xde, 'ž': 0xfe, '–': 0x96, '—': 0x97, '„': 0x84, '“': 0x93, '”': 0x94, '±': 0xb1, '²': 0xb2, '°': 0xb0, '×': 0xd7, '·': 0xb7, '…': 0x85, '’': 0x92, 'Ä': 0xc4, 'ä': 0xe4, 'Ö': 0xd6, 'ö': 0xf6, 'Ü': 0xdc, 'ü': 0xfc };
  const enc = (s) => String(s).replace(/\u2212/g, '-').replace(/[\r\n]+/g, ' ');
  DXF.toBytes = (str) => {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      out[i] = c < 0x80 ? c : CP[str[i]] || 0x3f;
    }
    return out;
  };
  const f = (v) => (Math.round(v * 1000) / 1000).toString();

  DXF.fromProject = (p) => {
    const D = N.Drawings;
    const sheets = D.sheetList(p);
    const ents = [];
    const put = (...pairs) => { for (let i = 0; i < pairs.length; i += 2) ents.push(pairs[i], pairs[i + 1]); };
    let ext = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const grow = (x, y) => { ext.x0 = Math.min(ext.x0, x); ext.y0 = Math.min(ext.y0, y); ext.x1 = Math.max(ext.x1, x); ext.y1 = Math.max(ext.y1, y); };
    const GAP = 600;
    const rows = { plan: [], elev: [], sect: [], int: [], det: [] };
    sheets.forEach((s) => {
      const out = D.primsFor(p, s.kind, s.arg, 100);
      const rk = s.kind === 'found' || s.kind === 'roof' ? 'plan' : s.kind;
      if (!rows[rk]) return; // nežinomas lapo tipas – praleidžiamas
      rows[rk].push({ s, out, bb: out.bbox() });
    });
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
        const ty = yTop - hMax - 120;
        text(x + r.bb.w / 2, ty, 50, D.titleOf(r.s.kind, p, r.s.arg).toUpperCase(), 'TEKSTAS', 1);
        text(x + r.bb.w / 2, ty - 70, 25, 'M 1:100', 'TEKSTAS', 1);
        x += r.bb.w + GAP;
      }
      yTop -= hMax + GAP + 200;
    }
    function text(x, y, h, s, layer, just = 0, rot = 0) {
      put(0, 'TEXT', 8, layer, 10, f(x), 20, f(y), 30, '0', 40, f(h), 1, enc(s));
      if (rot) put(50, f(rot));
      if (just) put(72, String(just), 11, f(x), 21, f(y), 31, '0');
      grow(x, y);
    }
    function emit(out, dx, dy) {
      for (const e of out.a) {
        if (e.t === 'pl') {
          if (e.noDxf) continue;
          if (e.solid) {
            // R12 neturi HATCH – sienų užpildas SOLID keturkampiais (sluoksnis UZPILDAS)
            if (e.pts.length === 3 || e.pts.length === 4) {
              const q = e.pts.map((v) => [v[0] + dx, v[1] + dy]);
              const o = q.length === 4 ? [q[0], q[1], q[3], q[2]] : [q[0], q[1], q[2], q[2]];
              put(0, 'SOLID', 8, e.L || 'UZPILDAS', 10, f(o[0][0]), 20, f(o[0][1]), 30, '0', 11, f(o[1][0]), 21, f(o[1][1]), 31, '0', 12, f(o[2][0]), 22, f(o[2][1]), 32, '0', 13, f(o[3][0]), 23, f(o[3][1]), 33, '0');
              q.forEach((v) => grow(v[0], v[1]));
            }
            continue;
          }
          if (e.st === 'none' && !e.c) continue;
          if (e.st === 'none' && e.pat === 'earth') continue;
          const L = e.L && e.L !== '0' ? e.L : 'FASADAI';
          if (e.pts.length === 2) {
            put(0, 'LINE', 8, L, 10, f(e.pts[0][0] + dx), 20, f(e.pts[0][1] + dy), 30, '0', 11, f(e.pts[1][0] + dx), 21, f(e.pts[1][1] + dy), 31, '0');
            grow(e.pts[0][0] + dx, e.pts[0][1] + dy); grow(e.pts[1][0] + dx, e.pts[1][1] + dy);
            continue;
          }
          put(0, 'POLYLINE', 8, L, 66, '1', 10, '0', 20, '0', 30, '0', 70, e.c ? '1' : '0');
          if (e.dash || e.st === 'hid') put(6, 'DASHED');
          for (const q of e.pts) { put(0, 'VERTEX', 8, L, 10, f(q[0] + dx), 20, f(q[1] + dy), 30, '0'); grow(q[0] + dx, q[1] + dy); }
          put(0, 'SEQEND', 8, L);
        } else {
          const just = e.a === 'start' ? 0 : e.a === 'end' ? 2 : 1;
          const h = (e.h * out.S) / 10;
          text(e.x + dx, e.y + dy, h, e.s, e.L || 'TEKSTAS', just, e.rot || 0);
        }
      }
    }
    if (ext.x0 === Infinity) ext = { x0: 0, y0: 0, x1: 100, y1: 100 };
    const H = [];
    const h = (...pairs) => { for (let i = 0; i < pairs.length; i += 2) H.push(pairs[i], pairs[i + 1]); };
    h(0, 'SECTION', 2, 'HEADER',
      9, '$ACADVER', 1, 'AC1009',
      9, '$DWGCODEPAGE', 3, 'ANSI_1257',
      9, '$INSBASE', 10, '0', 20, '0', 30, '0',
      9, '$EXTMIN', 10, f(ext.x0), 20, f(ext.y0), 30, '0',
      9, '$EXTMAX', 10, f(ext.x1), 20, f(ext.y1), 30, '0',
      9, '$LIMMIN', 10, f(ext.x0), 20, f(ext.y0),
      9, '$LIMMAX', 10, f(ext.x1), 20, f(ext.y1),
      9, '$INSUNITS', 70, '5',
      9, '$MEASUREMENT', 70, '1',
      9, '$LUNITS', 70, '2',
      9, '$TEXTSIZE', 40, '25',
      0, 'ENDSEC');
    h(0, 'SECTION', 2, 'TABLES');
    h(0, 'TABLE', 2, 'LTYPE', 70, '2');
    h(0, 'LTYPE', 2, 'CONTINUOUS', 70, '0', 3, 'Solid line', 72, '65', 73, '0', 40, '0.0');
    h(0, 'LTYPE', 2, 'DASHED', 70, '0', 3, '__ __ __', 72, '65', 73, '2', 40, '30.0', 49, '20.0', 49, '-10.0');
    h(0, 'ENDTAB');
    h(0, 'TABLE', 2, 'LAYER', 70, String(LAYERS.length));
    LAYERS.forEach(([name, col]) => h(0, 'LAYER', 2, name, 70, '0', 62, String(col), 6, 'CONTINUOUS'));
    h(0, 'ENDTAB');
    h(0, 'TABLE', 2, 'STYLE', 70, '1');
    h(0, 'STYLE', 2, 'STANDARD', 70, '0', 40, '0', 41, '1', 50, '0', 71, '0', 42, '25', 3, 'txt', 4, '');
    h(0, 'ENDTAB');
    h(0, 'ENDSEC');
    h(0, 'SECTION', 2, 'ENTITIES');
    const tail = [0, 'ENDSEC', 0, 'EOF'];
    const all = H.concat(ents, tail);
    let s = '';
    for (let i = 0; i < all.length; i += 2) s += String(all[i]).padStart(3, ' ') + '\r\n' + all[i + 1] + '\r\n';
    return s;
  };
})();
