/* Namo konfigūratorius — angų žymėjimas ir langų bei durų žiniaraštis (P2D-08).
   Kiekvienas langas ir durys gauna tipo žymenį (L1, L2… – langai, D1, D2… – durys): vienodi gaminiai (tipas, rėmas, dydis,
   palangės aukštis) turi tą patį žymenį, kaip įprasta LT brėžiniuose. Plane prie angos – žymuo ir „1200×1500, h=900“
   (drawings.js planOut), atskiras lapas „Langų ir durų žiniaraštis“ (DR.kinds.wsched): žymuo, tipas, dydis, kiekis, Uw, kaina.
   Kiekiai imami iš tų pačių N.levelGeom angų kaip sąmata (estimate.js), kainos – tos pačios kainyno eilutės
   (langas + montavimas + palangės; durys + rankena), todėl žiniaraščio suma = sąmatos langų ir durų eilučių suma.
   API: N.OpenSched.marks(p) → {of(o), types, list}; N.OpenSched.csv(p). */
(function () {
  const N = window.N;
  const t = (s, v) => (N.t ? N.t(s, v) : s);
  const OS = (N.OpenSched = {});
  const cache = new WeakMap();

  /** Visos sąmatoje skaičiuojamos angos (rūsiai + antžeminiai aukštai), plano tvarka: aukštas, y, x. */
  function geomOpenings(p) {
    const ground = N.groundLevels(p);
    const base = p.levels.map((l) => l.idx).filter((i) => i < 0 && N.levelPolys(p, i).length);
    const res = [];
    [...base, ...ground].forEach((li) => N.levelGeom(p, li).openings.forEach((x) => res.push({ o: x.o, li, wall: x.wall })));
    return res;
  }
  const isItem = (o) => o.kind === 'window' || (N.DOOR_TYPES[o.type] || {}).price; // „anga be durų“ – ne gaminys
  function keyOf(o) {
    if (o.kind === 'window') return ['L', o.style || 'single', o.frame || 'pvc', Math.round(o.w), Math.round(o.h), Math.round(o.sill || 0)].join('|');
    return ['D', o.type || 'int-flat', Math.round(o.w), Math.round(o.h), o.handle || 'lever'].join('|');
  }
  const prc = (id, qty, mult = 1, add = 0) => { const pr = N.PRICES[id]; return pr && qty > 0 ? (pr.m + pr.d) * mult * qty + add * qty : 0; };
  /** Vieneto kaina – tos pačios eilutės kaip estimate.js „Langai ir durys“. */
  function unitPrice(o) {
    if (o.kind === 'window') {
      const st = N.WIN_STYLES[o.style] || N.WIN_STYLES.single, fr = N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc;
      const a = +((o.w * o.h) / 1e4).toFixed(2);
      const kw = N.katWindow && N.katWindow(o);
      let s = kw ? prc(kw.id, 1) : prc(st.price || fr.price, a);
      s += prc('LAN-06', a);
      if (o.sill > 0) s += prc('LAN-07', o.w / 100) + prc('LAN-08', o.w / 100);
      return s;
    }
    const dt = N.DOOR_TYPES[o.type] || N.DOOR_TYPES['int-flat'];
    if (!dt.price) return 0;
    const hd = (N.HANDLES[o.handle] || N.HANDLES.lever).add || 0;
    return prc(dt.price, 1, dt.mult || 1, hd);
  }
  /** Uw (langams – kaip energijos skaičiavime norms.js), Ud lauko durims; vidaus durims – nėra. */
  function uOf(o) {
    const U = N.Norms && N.Norms.U;
    if (!U) return null;
    if (o.kind === 'window') {
      const st = N.WIN_STYLES[o.style] || {};
      return (U.win[o.frame] || 0.9) + (st.price === 'LAN-05' ? 0.05 : 0) - (st.opens === 0 ? 0.05 : 0);
    }
    return (N.DOOR_TYPES[o.type] || {}).ext ? U.door(o.type) : null;
  }
  function descOf(o) {
    if (o.kind === 'window') {
      const st = N.WIN_STYLES[o.style] || N.WIN_STYLES.single, fr = N.WIN_FRAMES[o.frame] || N.WIN_FRAMES.pvc;
      return { type: t(st.name), frame: t(fr.name) };
    }
    const dt = N.DOOR_TYPES[o.type] || N.DOOR_TYPES['int-flat'];
    return { type: t(dt.name), frame: dt.ext ? t('lauko') : t('vidaus') };
  }
  const mm = (cm) => String(Math.round(cm * 10));
  /** Plano užrašas: „1200×1500, h=900“ (langai), „900×2100“ (durys). */
  OS.sizeTxt = (o) => mm(o.w) + '×' + mm(o.h) + (o.kind === 'window' ? ', h=' + mm(o.sill || 0) : '');

  OS.marks = (p) => {
    const c = cache.get(p);
    if (c && c.rev === (p._rev || 0)) return c.r;
    const all = geomOpenings(p).filter((x) => isItem(x.o));
    // tipų numeravimas: langai, tada durys; pirmo pasirodymo tvarka (aukštas ↑, plane iš viršaus žemyn, iš kairės į dešinę)
    all.sort((a, b) => a.li - b.li || a.o.y - b.o.y || a.o.x - b.o.x);
    const types = [], byKey = new Map(), byO = new Map();
    let nL = 0, nD = 0;
    all.forEach((x) => {
      const k = keyOf(x.o);
      let ty = byKey.get(k);
      if (!ty) {
        const d = descOf(x.o);
        ty = { key: k, kind: x.o.kind, mark: x.o.kind === 'window' ? 'L' + ++nL : 'D' + ++nD, type: d.type, frame: d.frame, style: x.o.style, doorType: x.o.type, ext: x.o.kind === 'window' || !!(N.DOOR_TYPES[x.o.type] || {}).ext,
          w: Math.round(x.o.w), h: Math.round(x.o.h), sill: x.o.kind === 'window' ? Math.round(x.o.sill || 0) : null, U: uOf(x.o), unit: unitPrice(x.o), qty: 0, ids: [], levels: [] };
        byKey.set(k, ty); types.push(ty);
      }
      ty.qty++; ty.ids.push(x.o.id); if (!ty.levels.includes(x.li)) ty.levels.push(x.li);
      byO.set(x.o, ty);
    });
    types.sort((a, b) => (a.kind === b.kind ? +a.mark.slice(1) - +b.mark.slice(1) : a.kind === 'window' ? -1 : 1));
    types.forEach((ty) => { ty.total = ty.unit * ty.qty; ty.area = (ty.w * ty.h) / 1e4; });
    const r = {
      types,
      list: all,
      of: (o) => byO.get(o) || null,
      win: types.filter((x) => x.kind === 'window').reduce((s, x) => s + x.qty, 0),
      door: types.filter((x) => x.kind !== 'window').reduce((s, x) => s + x.qty, 0),
      total: types.reduce((s, x) => s + x.total, 0),
    };
    cache.set(p, { rev: p._rev || 0, r });
    return r;
  };

  const n2 = (v, d = 2) => (v == null ? '—' : v.toFixed(d).replace('.', ','));
  const eur = (v) => Math.round(v).toLocaleString('lt-LT').replace(/ /g, ' ');
  const lvNames = (ty) => ty.levels.map((li) => N.levelName(li)).join(', ');
  OS.HEAD = () => [t('Žymuo'), t('Tipas'), t('Rėmas / paskirtis'), t('Plotis × aukštis, mm'), t('Palangė h, mm'), t('Kiekis, vnt.'), t('Plotas, m²'), t('Uw, W/(m²·K)'), t('Vnt. kaina, €'), t('Suma, €'), t('Aukštai')];
  OS.rows = (p) => OS.marks(p).types.map((ty) => [ty.mark, ty.type, ty.frame, mm(ty.w) + ' × ' + mm(ty.h), ty.sill == null ? '—' : mm(ty.sill), ty.qty, n2(ty.area * ty.qty), ty.U == null ? '—' : n2(ty.U), eur(ty.unit), eur(ty.total), lvNames(ty)]);
  OS.csv = (p) => '﻿' + [OS.HEAD()].concat(OS.rows(p)).map((r) => r.map((v) => { const x = String(v); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(';')).join('\r\n');

  /* ================= Lapas „Langų ir durų žiniaraštis“ ================= */
  const PER = 24; // eilučių lape
  const DR = N.Drawings;
  if (!DR || !DR.lib) return;
  const { Out } = DR.lib;
  const COLS = [14, 20, 70, 60, 34, 22, 18, 20, 22, 24, 28, 28]; // eskizas + 11 stulpelių (mm), iš viso 360 – telpa A3 braižymo zonoje (382 mm)
  function sketch(out, x, y, w, h, ty) {
    // mažas vaizdas iš lauko: rėmas, varčių skaidymas; durims – varčia
    const k = Math.min((w - 4) / ty.w, (h - 3) / ty.h);
    const bw = ty.w * k, bh = ty.h * k, x0 = x + (w - bw) / 2, y0 = y + (h - bh) / 2; // y – eilutės viršus (žemyn teigiama)
    out.rect(out.u(x0), out.u(-y0), out.u(x0 + bw), out.u(-y0 - bh), 'thin', { L: 'ANGOS' });
    if (ty.kind === 'window') {
      const st = N.WIN_STYLES[ty.style] || {};
      for (let i = 1; i < (st.cols || 1); i++) { const xx = x0 + (bw * i) / st.cols; out.ln([out.u(xx), out.u(-y0)], [out.u(xx), out.u(-y0 - bh)], 'thin', { L: 'ANGOS' }); }
      if ((st.rows || 1) > 1) out.ln([out.u(x0), out.u(-y0 - bh * 0.3)], [out.u(x0 + bw), out.u(-y0 - bh * 0.3)], 'thin', { L: 'ANGOS' });
    } else {
      const dbl = (N.DOOR_TYPES[ty.doorType] || {}).style === 'double';
      if (dbl) out.ln([out.u(x0 + bw / 2), out.u(-y0)], [out.u(x0 + bw / 2), out.u(-y0 - bh)], 'thin', { L: 'ANGOS' });
      out.ln([out.u(x0 + bw * 0.82), out.u(-y0 - bh * 0.5)], [out.u(x0 + bw * 0.9), out.u(-y0 - bh * 0.5)], 'thin', { L: 'ANGOS' });
    }
  }
  function schedOut(p, page, S) {
    const out = new Out(S);
    const M = OS.marks(p);
    const head = OS.HEAD(), rows = OS.rows(p).slice(page * PER, page * PER + PER), tys = M.types.slice(page * PER, page * PER + PER);
    const RH = 8.2, HH = 9;
    const W = COLS.reduce((s, v) => s + v, 0);
    const U = (v) => out.u(v);
    // antraštė
    let x = 0;
    out.rect(0, 0, U(W), -U(HH), 'view', { L: 'TEKSTAS', f: '#eef1f7' });
    COLS.forEach((cw, i) => {
      if (i) { const words = head[i - 1].split(', '); words.forEach((s, k) => out.tx(U(x + cw / 2), -U(HH / 2 + 0.7) + (words.length > 1 ? U(1.6) - k * U(3.2) : 0), s + (k < words.length - 1 ? ',' : ''), { h: 2.1, b: true, L: 'TEKSTAS' })); }
      else out.tx(U(cw / 2), -U(HH / 2 + 0.7), t('Vaizdas'), { h: 2.1, b: true, L: 'TEKSTAS' });
      x += cw;
      out.ln([U(x), 0], [U(x), -U(HH + RH * rows.length)], 'thin', { L: 'TEKSTAS' });
    });
    out.ln([0, 0], [0, -U(HH + RH * rows.length)], 'view', { L: 'TEKSTAS' });
    rows.forEach((r, j) => {
      const y = HH + RH * (j + 1);
      out.ln([0, -U(y)], [U(W), -U(y)], j === rows.length - 1 ? 'view' : 'thin', { L: 'TEKSTAS' });
      sketch(out, 0, y - RH, COLS[0], RH, tys[j]);
      let xx = COLS[0];
      r.forEach((v, i) => {
        const cw = COLS[i + 1];
        const right = i >= 5 && i <= 9;
        let s = String(v);
        const maxC = Math.floor(cw / 1.25);
        if (s.length > maxC) s = s.slice(0, maxC - 1) + '…';
        out.tx(U(right ? xx + cw - 1.5 : i === 0 ? xx + cw / 2 : xx + 1.5), -U(y - RH / 2 + 0.8), s, { h: i === 0 ? 2.6 : 2.2, a: right ? 'end' : i === 0 ? 'middle' : 'start', b: i === 0 || i === 5, col: i === 0 ? '#2340ff' : undefined, L: 'TEKSTAS' });
        xx += cw;
      });
    });
    // suvestinė (paskutiniame lape)
    const last = (page + 1) * PER >= M.types.length;
    if (last) {
      const y = HH + RH * rows.length + 7;
      const aW = M.types.filter((x) => x.kind === 'window').reduce((s, x) => s + x.area * x.qty, 0);
      out.tx(U(W / 2), -U(y), t('Iš viso: langų {w} vnt. ({a} m²), durų {d} vnt.; suma {s} € (su montavimu ir palangėmis, be PVM).', { w: M.win, a: n2(aW), d: M.door, s: eur(M.total) }), { h: 2.6, b: true, L: 'TEKSTAS' }); // centruota: Out.bbox teksto plotį skaičiuoja į abi puses
    }
    return { out, info: { schedule: { page, rows: rows.length, types: M.types.length, win: M.win, door: M.door, total: M.total } } };
  }
  DR.kinds.wsched = {
    scales: [100],
    sub: t('Matmenys milimetrais – angos (mūro) matmenys; kainos eurais'),
    list: (p) => { const n = OS.marks(p).types.length; return n ? Array.from({ length: Math.ceil(n / PER) }, (_, i) => i) : []; },
    title: (p, i) => t('Langų ir durų žiniaraštis') + (i ? ' (' + (i + 1) + ')' : ''),
    num: (p, i) => 'B-5' + i,
    build: (p, i, S) => schedOut(p, i || 0, S || 100),
    notes: () => [
      t('Žymuo plane: L – langai, D – durys; vienodi gaminiai turi tą patį žymenį. Plane prie angos – plotis × aukštis ir palangės aukštis h nuo švarių grindų.'),
      t('Uw – lango šilumos perdavimo koeficientas pagal rėmo tipą (kaip energinio naudingumo skaičiuje); lauko durims – Ud. Kainos – iš sąmatos (gaminys, montavimas, palangės).'),
      t('Prieš užsakant matmenis tikslinti vietoje; varstymo kryptys – pagal planą.'),
    ],
  };
})();
