/* KatGfx 3D: baldai (sofos, foteliai, lovos, stalai, kėdės, spintos, komodos, lentynos, TV spintelės, suolai, gultai).
   Parametriniai modeliai iš prekės tipo, matmenų ir medžiagos. Vienetai – metrai, y aukštyn, pagrindas y = 0, centras x = z = 0.
   Matmenų tvarka: P×G×A arba P×A×G – parenkama artimesnė tipo įprastiems matmenims (kaip 2D miniatiūrose). Medžiagos – PBR
   (audinys roughness 0,9, oda 0,5, mediena – procedūrinė CanvasTexture rievių tekstūra, metalas). Atsitiktinumo nėra. */
(function () {
  const N = window.N, K = N && N.KatGfx;
  if (!K || !K.register3d) return;

  const txt = (it) => (it.sub + ' ' + it.name + ' ' + it.material).toLowerCase();
  const FTYPES = [
    ['sofa', /sofa|kampas|sofos|couch/], ['armchair', /fotel|armchair/], ['bed', /lova|bed\b|čiužin/], ['desk', /rašomas|darbo stal|desk/], ['tv', /tv|televiz/],
    ['wardrobe', /spinta\b|spinta |wardrobe|drabužin/], ['dresser', /komod|dresser|stalči|spintel/], ['shelf', /lentyn|stelaž|shelf|knyg/], ['chair', /kėdė|kede|taburet|chair/],
    ['table', /stal|table/], ['lounger', /gult|šezlong|lounger/], ['bench', /suol|bench/],
  ];
  // įprasti matmenys [plotis, gylis, aukštis] mm
  const DEF = { sofa: [2100, 900, 850], armchair: [800, 850, 850], chair: [450, 520, 850], table: [1600, 900, 750], desk: [1200, 600, 750], wardrobe: [1000, 600, 2100], dresser: [800, 450, 850], bed: [1600, 2000, 1000], shelf: [800, 300, 1800], tv: [1600, 400, 500], lounger: [700, 1900, 400], bench: [1400, 450, 450] };
  const TYPE_LT = { sofa: 'sofa', armchair: 'fotelis', chair: 'kėdė', table: 'stalas', desk: 'rašomasis stalas', wardrobe: 'spinta', dresser: 'komoda', bed: 'lova', shelf: 'lentyna', tv: 'TV spintelė', lounger: 'gultas', bench: 'suolas' };
  const ftype = (it) => { const t = txt(it); if (/spinta(?!el)/.test(t) && !/spintel/.test(t)) return /tv/.test(t) ? 'tv' : 'wardrobe'; for (const [k, re] of FTYPES) if (re.test(t)) return k; return 'dresser'; };
  const numIn = (t, re) => { const m = t.match(re); return m ? +m[1] : 0; };

  /** Matmenys mm: { W, D, H } pagal tipą. */
  function dimsFor(it, type) {
    const def = DEF[type], d0 = it.dims || {};
    if (d0.round && d0.w) return { W: d0.w, D: d0.w, H: d0.h && d0.h !== d0.w ? d0.h : def[2] };
    if (!d0.w) return { W: def[0], D: def[1], H: def[2] };
    if (!d0.d) return { W: d0.w, D: def[1], H: d0.h && d0.h !== d0.w ? d0.h : def[2] };
    const L = Math.log, eA = Math.abs(L(d0.h / def[1])) + Math.abs(L(d0.d / def[2])), eB = Math.abs(L(d0.d / def[1])) + Math.abs(L(d0.h / def[2]));
    return eB < eA ? { W: d0.w, D: d0.d, H: d0.h } : { W: d0.w, D: d0.h, H: d0.d };
  }

  function params(it) {
    const type = ftype(it), t = txt(it), { W, D, H } = dimsFor(it, type);
    const p = { tipas: TYPE_LT[type], type, plotis: W, gylis: D, aukstis: H };
    const mat = /oda|odin|leather/.test(t) && !/ekologin/.test(t) ? 'oda' : /odin|ekologin/.test(t) ? 'oda' : /aksom|audin|boucle|lin|velvet|poliester|veliūr/.test(t) ? 'audinys' : /metal|plien|aliumin/.test(t) && !/ąžuol|medien|faner|masyv|mdf|mdp/.test(t) ? 'metalas' : /ąžuol|uosi|riešut|beržo|medien|faner|masyv|pušies/.test(t) ? 'mediena' : /mdf|mdp|lamin/.test(t) ? 'plokštė' : /marmur|akmen/.test(t) ? 'akmuo' : (type === 'sofa' || type === 'armchair' || type === 'bed') ? 'audinys' : 'mediena';
    p.medziaga = mat;
    if (type === 'sofa') {
      const chaise = /gulim|šezlong|chaise/.test(t);
      const corner = /kampin|l formos|kampas/.test(t) || (D > 1300 && !chaise);
      const seatsName = /dviviet|2 viet/.test(t) ? 2 : /triviet|3 viet/.test(t) ? 3 : /keturviet|4 viet/.test(t) ? 4 : 0;
      const arm = 0.11 * 1000, mods = corner ? 0 : Math.max(1, Math.round((W - 2 * arm) / 650));
      p.isdestymas = corner ? 'kampinė L' : chaise ? 'su gulimuoju moduliu' : 'tiesi';
      if (corner) { const long = Math.max(1, Math.round((W - D) / 650)); p.moduliai = [long + ' vietų', 'kampinis', 'gulimasis']; p.vietos = long + 1; }
      else { const s = seatsName || Math.min(4, mods); p.vietos = s; p.moduliai = chaise ? [Math.max(1, s - 1) + ' vietų', 'gulimasis'] : [s + ' vietų']; }
      p.moduliuSk = p.moduliai.length;
    } else if (type === 'bed') {
      const mw = numIn(t, /(\d{3,4})\s*[×x]\s*20\d0/);
      const cand = [900, 1200, 1400, 1600, 1800, 2000];
      p.ciuzinys = (mw && cand.includes(mw) ? mw : [1400, 1600, 1800].reduce((a, b) => Math.abs(b - (W - 160)) < Math.abs(a - (W - 160)) ? b : a)) + '×2000';
      p.galvugalis = true;
    } else if (type === 'table' || type === 'desk') {
      p.forma = it.dims && it.dims.round || /apval|ø/.test(t) ? 'apvalus' : 'stačiakampis';
      p.kojos = /rėm|reguliuoj/.test(t) ? 'metalinis rėmas' : p.forma === 'apvalus' || /koja\b|kojos\b/.test(t) && !/kojos/.test(t) ? 'centrinė koja' : /metal/.test(t) ? 'metalinės kojos' : '4 kojos';
    } else if (type === 'wardrobe') {
      p.stumdomos = /stumdom|slankiojam/.test(t);
      p.durys = p.stumdomos ? Math.max(2, Math.round(W / 1000)) : Math.max(1, Math.round(W / 500));
      p.duruTipas = p.stumdomos ? 'stumdomos' : 'varstomos';
    } else if (type === 'dresser' || type === 'tv') {
      const named = numIn(t, /(\d+)\s*stalči/);
      const cols = W > 1000 ? 2 : 1;
      const rows = type === 'tv' ? 1 : Math.max(1, Math.round((H - 120) / 190));
      p.stulpeliai = named ? (named % 2 === 0 && W > 1000 ? 2 : 1) : cols;
      p.eilutes = named ? Math.max(1, Math.round(named / p.stulpeliai)) : rows;
      p.stalciai = named || p.stulpeliai * p.eilutes;
    } else if (type === 'shelf') {
      p.lentynos = numIn(t, /(\d+)\s*lentyn/) || Math.max(2, Math.round(H / 350));
    } else if (type === 'chair') {
      p.sedynesAukstis = H > 950 ? 750 : 450;
      p.minksta = /aksom|audin|minkšt|oda/.test(t);
    }
    return p;
  }

  /* ---------- medžiagos ---------- */
  const TEX = new Map();
  function woodTex(THREE, hex) {
    if (TEX.has(hex)) return TEX.get(hex);
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = hex; g.fillRect(0, 0, 256, 256);
    const col = new THREE.Color(hex);
    for (let i = 0; i < 46; i++) {
      const y = (i * 37) % 256, a = 0.05 + ((i * 13) % 7) / 60, dark = i % 3 !== 0;
      g.strokeStyle = dark ? `rgba(${col.r * 120 | 0},${col.g * 90 | 0},${col.b * 60 | 0},${a})` : `rgba(255,240,220,${a * 0.7})`;
      g.lineWidth = 1 + (i % 4) * 0.6; g.beginPath();
      for (let x = 0; x <= 256; x += 8) { const yy = y + Math.sin(x / 40 + i) * 3 + Math.sin(x / 13 + i * 2) * 1.2; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
    TEX.set(hex, tx); return tx;
  }
  function mats(THREE, it, p) {
    const hex = it.hex || '#b8925c';
    const M = (o) => new THREE.MeshStandardMaterial(o);
    const fabric = M({ color: hex, roughness: 0.9, metalness: 0 });
    const leather = M({ color: hex, roughness: 0.5, metalness: 0 });
    const woodHex = p.medziaga === 'mediena' ? hex : '#b8925c';
    const wood = M({ color: '#ffffff', map: woodTex(THREE, woodHex), roughness: 0.6, metalness: 0 });
    const metal = M({ color: /juod|antracit/.test(txt(it)) ? '#222224' : /žalvar/.test(txt(it)) ? '#b5964e' : '#9a9ca0', roughness: 0.35, metalness: 1 });
    const board = M({ color: hex, roughness: 0.55, metalness: 0 });
    const stone = M({ color: hex, roughness: 0.25, metalness: 0 });
    const soft = M({ color: '#f2f0ea', roughness: 0.9, metalness: 0 });
    const body = { oda: leather, audinys: fabric, mediena: wood, metalas: metal, plokštė: board, akmuo: stone }[p.medziaga] || board;
    const leg = /metal|rėm|plien/.test(txt(it)) ? metal : wood;
    return { fabric, leather, wood, metal, board, stone, soft, body, leg, uph: p.medziaga === 'oda' ? leather : fabric };
  }

  /* ---------- statyba ---------- */
  function build(it, THREE) {
    const p = params(it), W = p.plotis / 1000, D = p.gylis / 1000, H = p.aukstis / 1000;
    const m = mats(THREE, it, p), g = new THREE.Group(); g.name = 'baldas:' + p.type;
    const box = (w, h, d, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.002), Math.max(h, 0.002), Math.max(d, 0.002)), mat); o.position.set(x, y + h / 2, z); g.add(o); return o; };
    const cyl = (r, h, mat, x, y, z, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 24), mat); o.position.set(x, y + h / 2, z); g.add(o); return o; };
    const legs4 = (w, d, h, r, mat, inset, cx, cz) => { const i = inset || r * 2; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(r * 2, h, r * 2, mat, (cx || 0) + a * (w / 2 - i), 0, (cz || 0) + b * (d / 2 - i))); };
    const T = p.type;
    if (T === 'sofa' || T === 'armchair') {
      const legH = Math.min(0.1, H * 0.12), seatH = Math.min(0.45, H * 0.52), arm = Math.min(0.12, W * 0.1), back = Math.min(0.2, D * 0.25), u = m.uph;
      const leg = m.leg; const straight = (x0, x1, z0, z1, armL, armR, backOn) => {
        const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        legs4(w, d, legH, 0.018, leg, 0, cx, cz); box(w, seatH - legH - 0.14, d, u, cx, legH, cz).name = 'pagrindas';
        if (backOn) box(w, H - legH, back, u, cx, legH, z0 + back / 2).name = 'atlošas';
        if (armL) box(arm, Math.min(H, seatH + 0.2) - legH, d, u, x0 + arm / 2, legH, cz);
        if (armR) box(arm, Math.min(H, seatH + 0.2) - legH, d, u, x1 - arm / 2, legH, cz);
      };
      const cushions = (x0, x1, z0, z1, n) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const c = box(w - 0.012, 0.14, z1 - z0 - 0.01, u, x0 + w * (i + 0.5), seatH - 0.14, (z0 + z1) / 2); c.name = 'modulis'; } };
      if (T === 'armchair') { straight(-W / 2, W / 2, -D / 2, D / 2, true, true, true); cushions(-W / 2 + arm, W / 2 - arm, -D / 2 + back, D / 2, 1); }
      else if (p.isdestymas === 'kampinė L') {
        const sd = Math.min(1.0, W * 0.4); // įprastos dalies gylis
        straight(-W / 2, W / 2, -D / 2, -D / 2 + sd, true, false, true);
        straight(W / 2 - sd, W / 2, -D / 2 + sd, D / 2, false, true, false);
        box(back, H - legH, D - sd, u, W / 2 - back / 2, legH, -D / 2 + sd + (D - sd) / 2).name = 'atlošas';
        cushions(-W / 2 + arm, W / 2 - back, -D / 2 + back, -D / 2 + sd, p.vietos);
        cushions(W / 2 - sd, W / 2 - arm, -D / 2 + sd, D / 2, 1);
      } else if (p.isdestymas === 'su gulimuoju moduliu') {
        const sd = Math.min(D, 0.95), cw = Math.min(0.9, W * 0.35);
        straight(-W / 2, W / 2, -D / 2, -D / 2 + sd, true, true, true);
        cushions(-W / 2 + arm, W / 2 - arm - cw, -D / 2 + back, -D / 2 + sd, p.vietos - 1 || 1);
        cushions(W / 2 - arm - cw, W / 2 - arm, -D / 2 + back, D / 2, 1);
        legs4(cw + arm, D - sd, legH, 0.018, leg, 0, W / 2 - (cw + arm) / 2, D / 2 - (D - sd) / 2); box(cw + arm, seatH - legH - 0.14, D - sd, u, W / 2 - (cw + arm) / 2, legH, D / 2 - (D - sd) / 2);
      } else { straight(-W / 2, W / 2, -D / 2, D / 2, true, true, true); cushions(-W / 2 + arm, W / 2 - arm, -D / 2 + back, D / 2, p.vietos); }
    } else if (T === 'bed') {
      const frameH = Math.min(0.35, H * 0.35), headT = 0.08, mt = 0.22, u = p.medziaga === 'mediena' ? m.wood : m.uph;
      box(W, H, headT, u, 0, 0, -D / 2 + headT / 2).name = 'galvūgalis';
      box(W, frameH - 0.06, D - headT, u, 0, 0.06, headT / 2).name = 'rėmas';
      legs4(W, D - headT, 0.06, 0.025, m.leg);
      const mw = Math.min(W - 0.06, (+p.ciuzinys.split('×')[0]) / 1000), ml = Math.min(D - headT - 0.04, 2.0);
      box(mw, mt, ml, m.soft, 0, frameH, -D / 2 + headT + ml / 2 + 0.01).name = 'čiužinys';
      box(mw * 0.42, 0.12, 0.35, m.soft, -mw * 0.25, frameH + mt, -D / 2 + headT + 0.25); box(mw * 0.42, 0.12, 0.35, m.soft, mw * 0.25, frameH + mt, -D / 2 + headT + 0.25);
    } else if (T === 'table' || T === 'desk') {
      const top = Math.min(0.04, H * 0.08), tm = p.medziaga === 'akmuo' ? m.stone : p.medziaga === 'plokštė' ? m.board : m.wood;
      if (p.forma === 'apvalus') {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2, top, 48), tm); o.position.y = H - top / 2; o.scale.z = D / W; g.add(o);
        cyl(0.05, H - top, m.leg, 0, 0, 0); const b = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.22, W * 0.25, 0.03, 32), m.leg); b.position.y = 0.015; g.add(b);
      } else {
        box(W, top, D, tm, 0, H - top, 0).name = 'stalviršis';
        if (p.kojos === 'metalinis rėmas') { [-1, 1].forEach((s) => { box(0.05, H - top, 0.05, m.metal, s * (W / 2 - 0.1), 0, 0); box(0.06, 0.03, D * 0.85, m.metal, s * (W / 2 - 0.1), 0, 0); }); box(W - 0.2, 0.05, 0.03, m.metal, 0, H - top - 0.05, 0); }
        else { legs4(W, D, H - top, 0.025, p.kojos === 'metalinės kojos' ? m.metal : m.leg, 0.06); box(W - 0.14, 0.07, 0.02, tm, 0, H - top - 0.07, -D / 2 + 0.06); box(W - 0.14, 0.07, 0.02, tm, 0, H - top - 0.07, D / 2 - 0.06); }
      }
    } else if (T === 'chair' || T === 'bench') {
      const sh = T === 'bench' ? H - 0.04 : p.sedynesAukstis / 1000, st = 0.04, sm = p.minksta ? m.uph : p.medziaga === 'metalas' ? m.metal : m.wood;
      legs4(W, D, sh - st, 0.016, m.leg, 0.03); box(W, st + (p.minksta ? 0.03 : 0), D, sm, 0, sh - st, 0).name = 'sėdynė';
      if (T === 'chair') box(W, H - sh - 0.02, 0.03, sm, 0, sh + 0.02, -D / 2 + 0.015).name = 'atlošas';
      if (T === 'chair' && H > 0.95) box(W - 0.06, 0.02, 0.02, m.metal, 0, 0.3, D / 2 - 0.04);
    } else if (T === 'lounger') {
      legs4(W, D, 0.2, 0.02, m.leg); box(W, 0.05, D * 0.7, m.wood, 0, 0.2, D * 0.15); const b = box(W, 0.05, D * 0.34, m.wood, 0, 0, 0); b.rotation.x = -0.9; b.position.set(0, H - Math.sin(0.9) * D * 0.17 - 0.02, -D / 2 + Math.cos(0.9) * D * 0.17);
    } else if (T === 'shelf') {
      const pm = m.leg === m.metal || p.medziaga === 'metalas' ? m.metal : m.wood, n = p.lentynos;
      [-1, 1].forEach((s) => { box(0.025, H, 0.025, pm, s * (W / 2 - 0.0125), 0, -D / 2 + 0.0125); box(0.025, H, 0.025, pm, s * (W / 2 - 0.0125), 0, D / 2 - 0.0125); });
      for (let i = 0; i < n; i++) box(W, 0.022, D, m.wood, 0, 0.05 + i * (H - 0.08) / Math.max(1, n - 1), 0).name = 'lentyna';
    } else { // spinta, komoda, TV spintelė
      const plinth = T === 'wardrobe' ? 0.08 : 0.1, bm = p.medziaga === 'mediena' ? m.wood : m.board, front = D - 0.02;
      box(W, H - plinth, front, bm, 0, plinth, -0.01).name = 'korpusas';
      if (T === 'wardrobe') box(W - 0.04, plinth, front - 0.04, m.metal, 0, 0, 0); else legs4(W, front, plinth, 0.015, m.leg, 0.05);
      const fm = new THREE.MeshStandardMaterial({ color: bm.color, map: bm.map || null, roughness: bm.roughness * 0.9, metalness: 0 });
      const hand = m.metal, fh = H - plinth - 0.01;
      if (T === 'wardrobe') {
        const n = p.durys, dw = W / n;
        for (let i = 0; i < n; i++) {
          const x = -W / 2 + dw * (i + 0.5), z = D / 2 - (p.stumdomos ? (i % 2 ? 0.01 : 0.02) : 0.01);
          box(dw - 0.004, fh, 0.018, fm, x, plinth + 0.005, z - 0.009).name = 'durys';
          if (p.stumdomos) box(0.02, fh * 0.6, 0.012, hand, x + (i % 2 ? -1 : 1) * (dw / 2 - 0.04), plinth + fh * 0.2, z + 0.004);
          else box(0.015, 0.25, 0.02, hand, x + (i % 2 ? -1 : 1) * (dw / 2 - 0.05), plinth + fh * 0.45, z + 0.008);
        }
      } else {
        const r = p.eilutes, c = p.stulpeliai, dh = fh / r, dw = W / c;
        for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
          const x = -W / 2 + dw * (j + 0.5), y = plinth + 0.005 + dh * i;
          box(dw - 0.006, dh - 0.006, 0.018, fm, x, y, D / 2 - 0.018).name = 'stalčius';
          box(Math.min(0.16, dw * 0.4), 0.015, 0.012, hand, x, y + dh * 0.62, D / 2 - 0.006);
        }
      }
    }
    // tikslus pritaikymas prie prekės matmenų (išorinės ribos = W × H × D)
    const bb = new THREE.Box3().setFromObject(g), sz = bb.getSize(new THREE.Vector3());
    const sx = W / sz.x, sy = H / sz.y, sz2 = D / sz.z;
    const outer = new THREE.Group(); outer.name = 'baldas'; g.scale.set(sx, sy, sz2);
    g.position.set(-(bb.min.x + bb.max.x) / 2 * sx, -bb.min.y * sy, -(bb.min.z + bb.max.z) / 2 * sz2);
    outer.add(g); outer.userData.params = p;
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return outer;
  }

  K.register3d('furniture', { label: 'Baldai', params, build });
  K.furniture3d = { params, ftype, dimsFor };
})();
