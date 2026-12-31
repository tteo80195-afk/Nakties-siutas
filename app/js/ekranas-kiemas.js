/* EKRANAS – „Kiemas“ ir „Epoksidinės grindys“: pasirinkimo langai su mažomis peržiūromis ir kaina (sritis EKRANAS – tik sąsaja).
   Duomenys ir kainos – kitų sričių (jų failai nekeičiami):
     – baseinas, danga, terasa: Aplinkos objektai p.site.objects (core/site.js KINDS: pool, paving, deck; medžiagos – N.MAT „out“);
     – kubilai, gultai, skėčiai, pavėsinės, pergolės, lauko baldai, šviestuvai: N.ITEMS (outdoor) – į p.items, kaip kiti lauko daiktai;
     – epoksidinės grindys: FABLE paviršiai N.MAT „fable-grindys-epoksidas-*“ (3 kainos lygiai; lygis – K N.Levels.mode).
   Kaina kortelėje: „+X €“ = K sąmata (N.estimate) su pasirinkimu − be jo (sava kainų logika nekuriama). Talpykla pagal projekto _rev.
   Įėjimai: Aplinkos skydelio viršuje „Kiemas“, Vidaus skydelio viršuje „Epoksidinės grindys“ (įdedama į #pb, P failai nekeičiami).
   API: N.Kiemas.open(tab), N.Kiemas.epoxy(), N.Kiemas.close(), N.Kiemas.add(optId), N.Kiemas.TABS. */
(function () {
  'use strict';
  const N = (window.N = window.N || {});
  const $ = (s) => document.querySelector(s);
  const t = (s, v) => (N.t ? N.t(s, v) : v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (v) => (N.fmtMoney ? N.fmtMoney(v) : Math.round(v).toLocaleString('lt-LT') + ' €');
  const A = () => N.App;
  const has = (k) => !!(N.ITEMS && N.ITEMS[k]);
  const mat = (k) => (N.MAT && N.MAT[k]) || null;
  const tier = () => { const m = N.Levels && N.Levels.mode ? N.Levels.mode(A().p) : 'opt'; return m === 'eco' ? 1 : m === 'prem' ? 3 : 2; };

  /* ---------- peržiūros (SVG, spalva – iš duomenų) ---------- */
  const SV = (inner, bg) => `<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="8" fill="${bg || '#dfe8d6'}"/>${inner}</svg>`;
  const PV = {
    pool: (c) => SV(`<rect x="14" y="16" width="92" height="48" rx="6" fill="#e9e4da"/><rect x="20" y="22" width="80" height="36" rx="3" fill="${c || '#4fb3d9'}"/><path d="M26 34q8-4 16 0t16 0 16 0 16 0" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="2"/><path d="M26 44q8-4 16 0t16 0 16 0 16 0" stroke="#fff" stroke-opacity=".4" fill="none" stroke-width="2"/>`),
    poolInf: () => SV(`<rect x="0" y="0" width="120" height="34" fill="#cfe6f3"/><rect x="14" y="22" width="92" height="44" rx="4" fill="#e9e4da"/><rect x="20" y="28" width="86" height="32" fill="#4fb3d9"/><rect x="104" y="26" width="4" height="36" fill="#7fd0ea"/><path d="M26 40q8-4 16 0t16 0 16 0 16 0" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="2"/>`),
    tub: (c) => SV(`<circle cx="60" cy="40" r="28" fill="${c || '#8a5a34'}"/><circle cx="60" cy="40" r="21" fill="#5fb6cf"/><path d="M48 38q6-4 12 0t12 0" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="2"/>`),
    paving: (c) => { let s = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) s += `<rect x="${10 + x * 17 + (y % 2) * 8}" y="${10 + y * 12.5}" width="15" height="10.5" rx="1.5" fill="${c}" opacity="${0.82 + ((x * 7 + y * 3) % 5) * 0.045}"/>`; return SV(`<clipPath id="cpv"><rect x="10" y="10" width="100" height="60" rx="4"/></clipPath><g clip-path="url(#cpv)">${s}</g>`, '#bfb9ae'); },
    slabs: (c) => { let s = ''; for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) s += `<rect x="${11 + x * 33}" y="${11 + y * 30}" width="31" height="28" rx="1.5" fill="${c}" opacity="${0.86 + ((x + y) % 3) * 0.05}"/>`; return SV(s, '#a9a49a'); },
    deck: (c) => { let s = ''; for (let i = 0; i < 6; i++) s += `<rect x="10" y="${10 + i * 10}" width="100" height="8.5" rx="1" fill="${c}" opacity="${0.85 + (i % 3) * 0.06}"/><line x1="${30 + (i % 2) * 40}" y1="${10 + i * 10}" x2="${30 + (i % 2) * 40}" y2="${18.5 + i * 10}" stroke="#000" stroke-opacity=".18"/>`; return SV(s, '#6d5a44'); },
    gravel: (c) => { let s = ''; for (let i = 0; i < 90; i++) { const x = 12 + ((i * 37) % 96), y = 12 + ((i * 53) % 56), r = 1.4 + (i % 3) * 0.6; s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${0.7 + (i % 4) * 0.08}"/>`; } return SV(`<rect x="10" y="10" width="100" height="60" rx="4" fill="#d9d2c3"/>${s}`); },
    lounger: (c) => SV(`<rect x="24" y="30" width="72" height="20" rx="4" fill="${c || '#a87a52'}"/><rect x="24" y="26" width="18" height="28" rx="4" fill="${c || '#a87a52'}" opacity=".85"/><rect x="44" y="33" width="50" height="14" rx="3" fill="#f2efe8"/>`),
    parasol: (c) => SV(`<circle cx="60" cy="40" r="30" fill="${c || '#e8e1d2'}"/><g stroke="#000" stroke-opacity=".15"><line x1="60" y1="10" x2="60" y2="70"/><line x1="30" y1="40" x2="90" y2="40"/><line x1="39" y1="19" x2="81" y2="61"/><line x1="81" y1="19" x2="39" y2="61"/></g><circle cx="60" cy="40" r="3" fill="#555"/>`),
    gazebo: (c) => SV(`<path d="M60 10L100 30L100 66L20 66L20 30Z" fill="${c || '#7a5a3a'}" opacity=".3"/><path d="M60 10L102 32L18 32Z" fill="${c || '#7a5a3a'}"/><g fill="${c || '#7a5a3a'}"><rect x="24" y="32" width="5" height="34"/><rect x="91" y="32" width="5" height="34"/><rect x="57" y="32" width="5" height="34"/></g>`),
    pergola: (c) => { let s = ''; for (let i = 0; i < 7; i++) s += `<rect x="${16 + i * 13}" y="16" width="5" height="48" fill="${c || '#6b4a34'}"/>`; return SV(`${s}<rect x="12" y="20" width="96" height="5" fill="${c || '#6b4a34'}"/><rect x="12" y="55" width="96" height="5" fill="${c || '#6b4a34'}"/>`); },
    sofa: (c) => SV(`<rect x="20" y="24" width="80" height="34" rx="6" fill="${c || '#5e6670'}"/><rect x="26" y="30" width="68" height="20" rx="4" fill="#ecebe6"/><rect x="20" y="24" width="80" height="8" rx="4" fill="${c || '#5e6670'}"/>`),
    table: (c) => SV(`<rect x="30" y="26" width="60" height="28" rx="3" fill="${c || '#8a6a4a'}"/><g fill="#5e6670"><rect x="34" y="16" width="12" height="8" rx="2"/><rect x="54" y="16" width="12" height="8" rx="2"/><rect x="74" y="16" width="12" height="8" rx="2"/><rect x="34" y="56" width="12" height="8" rx="2"/><rect x="54" y="56" width="12" height="8" rx="2"/><rect x="74" y="56" width="12" height="8" rx="2"/></g>`),
    lamp: (c) => SV(`<rect width="120" height="80" rx="8" fill="#26303a"/><radialGradient id="glw"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient><circle cx="60" cy="32" r="26" fill="url(#glw)"/><rect x="57" y="34" width="6" height="34" fill="${c || '#3b3f45'}"/><rect x="52" y="26" width="16" height="10" rx="3" fill="#ffe9a8"/>`, '#26303a'),
    garland: () => { let s = ''; for (let i = 0; i < 9; i++) s += `<circle cx="${14 + i * 11.5}" cy="${30 + Math.sin(i / 8 * Math.PI) * 18}" r="3.5" fill="#ffe08a"/>`; return SV(`<path d="M10 28Q60 66 110 28" stroke="#444" fill="none"/>${s}`, '#26303a'); },
    epoxy: (c, kind) => {
      const id = 'ep' + String(c).replace('#', '') + kind;
      if (kind === 'dribsniai') { let s = ''; for (let i = 0; i < 70; i++) { const x = 6 + ((i * 41) % 108), y = 6 + ((i * 29) % 68); s += `<rect x="${x}" y="${y}" width="${2 + (i % 3)}" height="${1.6 + (i % 2)}" transform="rotate(${(i * 37) % 180} ${x} ${y})" fill="${['#111', '#fff', '#888'][i % 3]}" opacity=".7"/>`; } return SV(s, c); }
      if (kind === 'metalizuotas') return SV(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs><rect width="120" height="80" rx="8" fill="url(#${id})"/><path d="M0 50Q30 20 60 44T120 30" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none"/>`, c);
      if (kind === '3d') return SV(`<defs><radialGradient id="${id}" cx=".35" cy=".4" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><rect width="120" height="80" rx="8" fill="url(#${id})"/><path d="M0 60Q40 30 70 52T120 40" stroke="#fff" stroke-opacity=".3" stroke-width="3" fill="none"/>`, c);
      return SV(`<rect x="0" y="0" width="120" height="80" rx="8" fill="#fff" opacity=".06"/><path d="M0 70L120 10" stroke="#fff" stroke-opacity=".12" stroke-width="16"/>`, c);
    },
  };

  const skCat = (L) => (L === 1 && has('sk-baseinas-e') ? 'sk-baseinas-e' : L === 3 && has('sk-baseinas-p') ? 'sk-baseinas-p' : 'sk-baseinas');
  /** Kiemo baseinai – Aplinkos sk-baseinas variantai (spalva = variantas): [id, spalva, pavadinimas, pastaba]. */
  const SKPOOL = [
    ['pool-comp', '#4fb3d9', 'Stačiakampis baseinas, žydras', 'gylis ~1,5 m, aikštelė su gultais'],
    ['pool-conc', '#1d3b45', 'Stačiakampis baseinas, juodas (veidrodinis)', 'gylis ~1,5 m, aikštelė su gultais'],
    ['pool-round', '#4fb3d8', 'Apvalus baseinas, žydras', 'apvalus, aikštelė aplink'],
    ['pool-inf', '#4db5dc', 'Begalybės krašto baseinas, žydras', 'begalybės kraštas su lataku (preliminari kaina)'],
    ['pool-inf2', '#1e3d48', 'Begalybės krašto baseinas, juodas', 'begalybės kraštas su lataku'],
    ['pool-nat', '#a9d4c6', 'Natūralaus akmens baseinas', 'natūralus krantas, akmenys'],
  ];
  /* ---------- pasirinkimai (tik esami duomenys) ---------- */
  const itemOpt = (id, cat, pv, note) => (has(cat) ? { id, how: 'item', cat, name: N.ITEMS[cat].name, pv, note, color: N.ITEMS[cat].color || (N.ITEMS[cat].colors && N.ITEMS[cat].colors[0] && N.ITEMS[cat].colors[0][0]) } : null);
  const matOpt = (id, mid, kind, pv) => (mat(mid) ? { id, how: kind, mat: mid, name: mat(mid).name.replace(/ \((ekonominė|optimali|premium)\)$/, ''), pv, color: mat(mid).color } : null);
  function TABS() {
    const L = tier();
    const fb = (k) => k + '-' + L; // FABLE kainos lygis pagal K jungiklį
    const T = [
      { id: 'pools', name: 'Baseinai ir kubilai', opts: [
        // Aplinkos baseinas sk-baseinas (parts3d/i-sklypas-vanduo2.js): variantas – pagal spalvą (SkDaiktai VAR): stačiakampis (0), apvalus (1), begalybės kraštas (2), natūralus (3); aikštelė su gultais – jų modelis
        ...SKPOOL.map(([id, color, name, note]) => (has(skCat(L)) ? { id, how: 'sk', cat: skCat(L), color, name, pv: /inf/.test(id) ? 'poolInf' : 'pool', note } : null)),
        has('sk-kubilas') ? { id: 'tub-sk', how: 'sk', cat: 'sk-kubilas' + (L === 1 && has('sk-kubilas-e') ? '-e' : L === 3 && has('sk-kubilas-p') ? '-p' : ''), color: '#a65a36', name: 'Lauko kubilas (kedras)', pv: 'tub' } : null,
        itemOpt('tub', 'hot-tub', 'tub'), itemOpt('tub-fb', fb('fable-kubilas-lauko'), 'tub'), itemOpt('plunge', 'cold-plunge', 'tub'),
      ] },
      { id: 'paving', name: 'Dangos', opts: [
        ...['out-paving', 'out-paving-dark', 'out-paving-red', 'out-paving-mix'].map((m) => matOpt('pv-' + m, m, 'paving', 'paving')),
        ...[1, 2, 4, 6, 10].map((i) => matOpt('pv-fb' + i, 'fable-lauko-trinkeles-' + i + '-' + L, 'paving', 'paving')),
        matOpt('pv-slabs', 'out-slabs', 'paving', 'slabs'), matOpt('pv-granite', 'out-granite', 'paving', 'slabs'),
        ...['out-deck', 'out-deck-larch', 'out-deck-thermo', 'out-deck-grey'].map((m) => matOpt('dk-' + m, m, 'deck', 'deck')),
        ...[1, 3, 5, 6, 11].map((i) => matOpt('dk-fb' + i, 'out-deck-fb' + i, 'deck', 'deck')),
        matOpt('gr-gravel', 'out-gravel', 'gravel', 'gravel'), matOpt('gr-bark', 'out-bark', 'gravel', 'gravel'),
      ] },
      { id: 'rest', name: 'Poilsis', opts: [
        itemOpt('lounger', 'lounger', 'lounger'), itemOpt('lounger-pad', 'ik-lounger-padded', 'lounger'), itemOpt('lounger-day', 'ik-lounger-daybed', 'lounger'), itemOpt('lounger-kat', 'KAT-LAU-004', 'lounger'),
        itemOpt('parasol', 'parasol', 'parasol'), itemOpt('parasol-kat', 'KAT-LAU-005', 'parasol'),
        itemOpt('gazebo', 'gazebo', 'gazebo'), itemOpt('pergola', 'pergola', 'pergola'), itemOpt('pergola-fb', fb('fable-pergola'), 'pergola'), itemOpt('pergola-kat', 'KAT-LAU-007', 'pergola'),
        itemOpt('sofa', 'out-sofa', 'sofa'), itemOpt('sofa-set', 'KAT-LAU-003', 'sofa'), itemOpt('table', 'KAT-LAU-001', 'table'),
      ] },
      { id: 'lights', name: 'Šviestuvai', opts: [
        itemOpt('lamp', 'lamp-out', 'lamp'), itemOpt('solar', 'solar-lamp', 'lamp'),
        ...['post', 'tall', 'mushroom'].map((k) => itemOpt('bol-' + k, 'ik-l-bollard-' + k + (L === 1 ? '-eco' : L === 3 ? '-prem' : ''), 'lamp')),
        { id: 'garland', how: 'site', kind: 'garland', cfg: { type: 'led', h: 250 }, len: 600, name: 'Lempučių girlianda 6 m', pv: 'garland' },
      ] },
    ];
    T.forEach((x) => { x.opts = x.opts.filter(Boolean); });
    return T;
  }
  const EPOXY = [['vienspalvis', 'Vienspalvės'], ['dribsniai', 'Su dribsniais'], ['metalizuotas', 'Metalizuotos'], ['3d', '3D su piešiniu']];
  function epoxyOpts() {
    const L = tier(), out = [];
    EPOXY.forEach(([k]) => { for (let i = 1; i <= 10; i++) { const id = 'fable-grindys-epoksidas-' + k + '-' + i + '-' + L; if (mat(id)) out.push({ id: 'ep-' + k + '-' + i, how: 'floor', mat: id, group: k, name: mat(id).name.replace(/^Epoksidinės (3D )?grindys( su piešiniu)? – /, '').replace(/ \((ekonominė|optimali|premium)\)$/, '').replace(/^(vienspalvės|su dribsniais|metalizuotos) – /i, '').replace(/^./, (c) => c.toUpperCase()), color: mat(id).color }); } });
    return out;
  }

  /* ---------- vieta kieme ---------- */
  const R = (x, y, w, h) => ({ x0: x, y0: y, x1: x + w, y1: y + h });
  const hit = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
  const bb = (pts) => { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; };
  /** 1 aukšto vidaus patalpos ir lauko durys (vidurys c, sienos ašis u, normalė n į lauką, patalpos tipas). */
  const indoor = (p) => (p.rooms || []).filter((r) => !(N.isOutdoor && N.isOutdoor(r)) && (r.level || 0) === 0 && r.pts && r.pts.length > 2);
  const roomAt = (rooms, x, y) => rooms.find((r) => N.G.inPoly([x, y], r.pts));
  function outward(rooms, c, u) {
    const n = [-u[1], u[0]], a = roomAt(rooms, c[0] + n[0] * 40, c[1] + n[1] * 40), b = roomAt(rooms, c[0] - n[0] * 40, c[1] - n[1] * 40);
    return !a === !b ? null : a ? { n: [-n[0], -n[1]], room: a } : { n, room: b };
  }
  const wallAxis = (w) => { const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1; return { len, u: [(w.b[0] - w.a[0]) / len, (w.b[1] - w.a[1]) / len] }; };
  const driveMid = (p) => { const r = (p.rooms || []).find((q) => /driveway/.test(q.type || '') && q.pts && q.pts.length > 2); if (!r) return null; const b = bb(r.pts); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; };
  function extDoors(p) {
    if (!N.levelGeom) return [];
    const rooms = indoor(p);
    return N.levelGeom(p, 0).openings.filter((o) => o.o.kind === 'door' && o.wall.ext).map((o) => {
      const { u } = wallAxis(o.wall), c = [o.wall.a[0] + u[0] * o.along, o.wall.a[1] + u[1] * o.along], out = outward(rooms, c, u);
      return out && { c, u, n: out.n, w: o.o.w || 90, type: out.room.type || '' };
    }).filter(Boolean);
  }
  /** Įėjimo ruožai (durų plotis + po 50 cm, 8 m į lauką) – ten eina takas, nieko nedėti. Įėjimas: durys iš holo / koridoriaus,
   *  jei tokių nėra – arčiausios įvažiavimo, jei nėra ir jo – visos lauko durys. */
  function entryPaths(p) {
    const all = extDoors(p), dm = driveMid(p);
    let e = all.filter((d) => /hall|corridor|entry/.test(d.type));
    if (!e.length && dm && all.length) e = [all.slice().sort((a, b) => Math.hypot(a.c[0] - dm[0], a.c[1] - dm[1]) - Math.hypot(b.c[0] - dm[0], b.c[1] - dm[1]))[0]];
    if (!e.length || all.length === 1) e = all;
    return e.map((d) => { const k = d.w / 2 + 50; return bb([-k, k].flatMap((s) => [0, 800].map((t) => [d.c[0] + d.u[0] * s + d.n[0] * t, d.c[1] + d.u[1] * s + d.n[1] * t]))); });
  }
  /** Terasa prie namo: stačiakampis w × h prie išorinės sienos. Pirmenybė – svetainės / virtuvės siena, durys į kiemą, ne gatvės pusė. */
  function houseSpot(p) {
    if (!N.levelGeom || !N.G) return null;
    const s = p.site || {}, S = R(s.x || 0, s.y || 0, s.w || 3000, s.d || 3000), rooms = indoor(p), G0 = N.levelGeom(p, 0);
    const paths = entryPaths(p), doors = extDoors(p), dm = driveMid(p), all = rooms.flatMap((r) => r.pts), mid = all.length ? bb(all) : null;
    const str = dm && mid ? [dm[0] - (mid.x0 + mid.x1) / 2, dm[1] - (mid.y0 + mid.y1) / 2] : null, sl = str ? Math.hypot(str[0], str[1]) || 1 : 1;
    const occ = [];
    (p.rooms || []).filter((r) => r.pts && r.pts.length > 2 && (r.level || 0) === 0 && N.isOutdoor && N.isOutdoor(r)).forEach((r) => occ.push(bb(r.pts)));
    (s.objects || []).forEach((o) => { if (o && o.geom && o.geom.pts && o.geom.pts.length > 1 && !o.ref) occ.push(bb(o.geom.pts)); });
    (p.items || []).filter((it) => (it.level || 0) === 0).forEach((it) => { const c = (N.ITEMS || {})[it.cat] || {}, iw = it.w || c.w || 60, id = it.d || c.d || 60; occ.push(R(it.x - iw / 2, it.y - id / 2, iw, id)); });
    for (const [w, h] of [[500, 400], [400, 300], [300, 250]]) {
      let best = null;
      for (const wl of G0.walls) {
        if (!wl.ext) continue;
        const { len, u } = wallAxis(wl);
        if (Math.abs(u[0]) > 0.02 && Math.abs(u[1]) > 0.02) continue; // tik tiesios sienos
        const at = [];
        if (len < w) at.push(len / 2); else for (let q = w / 2; q <= len - w / 2; q += 50) at.push(q);
        for (const q of at) {
          const c = [wl.a[0] + u[0] * q, wl.a[1] + u[1] * q], out = outward(rooms, c, u);
          if (!out) continue;
          const off = (wl.t || 30) / 2 + 2, hor = Math.abs(u[0]) > 0.5, cx = c[0] + out.n[0] * (off + h / 2), cy = c[1] + out.n[1] * (off + h / 2);
          const r = hor ? R(cx - w / 2, cy - h / 2, w, h) : R(cx - h / 2, cy - w / 2, h, w);
          if (r.x0 < S.x0 + 30 || r.y0 < S.y0 + 30 || r.x1 > S.x1 + S.x0 - 30 || r.y1 > S.y1 + S.y0 - 30) continue;
          if (occ.some((o) => hit(r, o, 5)) || paths.some((o) => hit(r, o, 0))) continue;
          let inside = false;
          for (let x = r.x0 + 5; !inside && x < r.x1; x += 40) for (let y = r.y0 + 5; y < r.y1; y += 40) if (roomAt(rooms, x, y)) { inside = true; break; }
          if (inside) continue;
          let v = /living|kitchen|dining/.test(out.room.type || '') ? 0 : 600;
          if (doors.some((d) => Math.abs((d.c[0] - c[0]) * u[0] + (d.c[1] - c[1]) * u[1]) < w / 2 && d.n[0] * out.n[0] + d.n[1] * out.n[1] > 0.9 && Math.abs((d.c[0] - c[0]) * u[1] - (d.c[1] - c[1]) * u[0]) < 40)) v -= 400;
          if (str && (out.n[0] * str[0] + out.n[1] * str[1]) / sl > 0.5) v += 300;
          v += Math.abs(q - len / 2) * 0.05;
          if (!best || v < best.v) best = { v, x: Math.round(r.x0), y: Math.round(r.y0), w: Math.round(r.x1 - r.x0), h: Math.round(r.y1 - r.y0) };
        }
      }
      if (best) return best;
    }
    return null;
  }
  /** Laisva vieta w × h (cm) sklype: ne ant namo (paraštė 150 cm), ne ant kitų objektų ir daiktų, arčiau namo. */
  function spot(p, w, h) {
    const s = p.site || {}, S = R(s.x || 0, s.y || 0, s.w || 3000, s.d || 3000);
    const house = (p.rooms || []).filter((r) => !(N.isOutdoor && N.isOutdoor(r)) && (r.level || 0) === 0 && r.pts && r.pts.length > 2).map((r) => bb(r.pts));
    const H = house.length ? house.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })) : R(S.x0 + S.x1 / 2, S.y0 + S.y1 / 2, 1, 1);
    const occ = [];
    (p.rooms || []).filter((r) => r.pts && r.pts.length > 2 && (r.level || 0) === 0).forEach((r) => occ.push([bb(r.pts), N.isOutdoor && N.isOutdoor(r) ? 40 : 150]));
    ((s.objects) || []).forEach((o) => { if (o && o.geom && o.geom.pts && o.geom.pts.length > 1 && !o.ref) occ.push([bb(o.geom.pts), 40]); });
    (p.items || []).filter((it) => (it.level || 0) === 0).forEach((it) => { const c = (N.ITEMS || {})[it.cat] || {}, iw = it.w || c.w || 60, id = it.d || c.d || 60; occ.push([R(it.x - iw / 2, it.y - id / 2, iw, id), 40]); });
    entryPaths(p).forEach((r) => occ.push([r, 0]));
    const cx = (H.x0 + H.x1) / 2, cy = (H.y0 + H.y1) / 2;
    let best = null;
    for (let y = S.y0 + 100; y + h <= S.y1 - 100; y += 50) for (let x = S.x0 + 100; x + w <= S.x1 - 100; x += 50) {
      const r = R(x, y, w, h);
      if (occ.some(([o, m]) => hit(r, o, m))) continue;
      const d = Math.hypot(x + w / 2 - cx, y + h / 2 - cy) + (y + h / 2 < cy ? 400 : 0); // pirmenybė – kiemo pusė (žemiau namo plane)
      if (!best || d < best.d) best = { x, y, d };
    }
    return best ? { x: best.x, y: best.y } : { x: H.x0, y: H.y1 + 200, none: true };
  }

  /* ---------- pakeitimas projekto kopijai / projektui ---------- */
  const uid = (p) => (N.uid ? N.uid(p) : p + Math.random().toString(36).slice(2, 9));
  /** R48: baseino išorė (su aikštele) iš vandens dydžio – tas pats santykis kaip parts3d/i-sklypas-vanduo2.js ir core/pricebook.js:
      apvadas A = 0,14 × min(w, d), 0,5–1 m, ir 0,3 m kraštas iš kiekvienos pusės. */
  const apronCm = (m) => Math.max(50, Math.min(100, m));
  const poolOuter = ([W, D]) => { const a = apronCm((0.14 * (Math.min(W, D) + 60)) / 0.72); return [Math.round(W + 2 * a + 60), Math.round(D + 2 * a + 60)]; };
  const poolWater = (it) => { const a = apronCm(0.14 * Math.min(it.w, it.d)); return { w: mText(it.w - 2 * a - 60), d: mText(it.d - 2 * a - 60) }; };
  function change(p, o, opts) {
    opts = opts || {};
    p.site = p.site || {}; p.site.objects = Array.isArray(p.site.objects) ? p.site.objects : [];
    p.items = p.items || [];
    if (o.how === 'pool') { // senas Aplinkos „pool“ objektas (gylis 0,38 m) nebenaudojamas – katalogo / Variantų baseinai → sk-baseinas (stačiakampis), dydis pagal vandens plotą + aikštelė
      const sz = o.size || [800, 400], c = o.cfg || {};
      const [w, d] = poolOuter(sz);
      o = { how: 'sk', cat: skCat(tier()), color: c.type === 'concrete' ? '#1f5f99' : '#4fb3d9', w, d, depth: c.depth, pool: true };
    }
    if (o.how === 'sk') { // Aplinkos sklypo daiktas (sk-baseinas, sk-kubilas): vieta – jų spotFor (kiemo pusė), kitaip mūsų spot
      const c = (N.ITEMS || {})[o.cat];
      if (!c) return null;
      const SK = N.SkDaiktai, T = SK && SK.TYPES ? SK.TYPES.find((x) => x.cat === o.cat.replace(/-[ep]$/, '')) : null, env = A() && A().v3 ? A().v3.env : null;
      const W0 = o.w || (T && T.w) || c.w || 300, D0 = o.d || (T && T.d) || c.d || 300;
      let s = null, sc = 1;
      if (T && SK.spotFor && !opts.at) for (sc of [1, 0.85, 0.75, 0.66]) { try { s = SK.spotFor(p, Object.assign({}, T, { w: Math.round(W0 * sc), d: Math.round(D0 * sc) }), env); } catch (e) { s = null; } if (s) break; }
      if (!s) { // R48: baseinas nededamas ant terasos ar už sklypo – jei niekur netelpa, pasakoma, kad vietos nėra
        let at = opts.at;
        for (sc of o.pool && !at ? [1, 0.85, 0.75, 0.66] : [1]) { at = at || spot(p, Math.round(W0 * sc), Math.round(D0 * sc)); if (!at.none) break; if (o.pool && !opts.at) at = null; }
        if (!at) return { noRoom: true };
        s = { x: Math.round(at.x + (W0 * sc) / 2), y: Math.round(at.y + (D0 * sc) / 2), rot: 0 }; }
      const it = { id: uid('i'), level: 0, cat: o.cat, x: Math.round(s.x), y: Math.round(s.y), rot: s.rot || 0 };
      if (o.color) it.color = o.color;
      if (o.depth) { it.depth = Math.max(90, Math.min(250, Math.round(o.depth))); it.fx = ':' + it.depth; }
      if (o.w || sc < 1) { it.w = Math.round(W0 * sc); it.d = Math.round(D0 * sc); }
      p.items.push(it);
      return { item: it, at: s, shrunk: sc < 1 };
    }
    if (o.how === 'site' || (o.how === 'paving' || o.how === 'deck' || o.how === 'gravel') && !opts.restyle) {
      const kind = o.how === 'site' ? o.kind : o.how === 'gravel' ? 'paving' : o.how;
      let [w, h] = o.size || (o.how === 'site' ? [o.len || 600, 20] : [500, 400]);
      const hs = o.how === 'deck' && !opts.at ? houseSpot(p) : null;
      if (hs) { w = hs.w; h = hs.h; }
      const at = opts.at || hs || spot(p, w, h);
      const geom = o.how === 'site' ? { t: 'line', pts: [[at.x, at.y + 10], [at.x + w, at.y + 10]] } : { t: 'polygon', pts: [[at.x, at.y], [at.x + w, at.y], [at.x + w, at.y + h], [at.x, at.y + h]] };
      const cfg = o.how === 'pool' || o.how === 'site' ? Object.assign({}, o.cfg) : o.how === 'deck' ? { mat: o.mat } : { mat: o.mat, base: o.how === 'gravel' ? 'gravel' : 'foot' };
      const ob = { id: uid('s'), kind, geom, cfg, by: 'kiemas' };
      p.site.objects.push(ob);
      return { obj: ob, at };
    }
    if (opts.restyle) { // esamoms to paties tipo dangoms – kita medžiaga: laisvi Aplinkos objektai ir lauko zonos (šablonų terasos / takai – patalpos su lauko danga)
      const kind = o.how === 'deck' ? 'deck' : 'paving';
      let n = 0;
      p.site.objects.forEach((ob) => { if (ob && !ob.ref && ob.kind === kind && ob.cfg) { ob.cfg = Object.assign({}, ob.cfg, { mat: o.mat }, o.how === 'gravel' ? { base: 'gravel' } : {}); n++; } });
      outdoorZones(p, kind).forEach((r) => { r.floor = o.mat; n++; });
      return n ? { n } : null; // nieko nepakeista – projektas nekeičiamas (atšaukimas neatšauktų ankstesnio veiksmo)
    }
    if (o.how === 'item') {
      const c = (N.ITEMS || {})[o.cat];
      if (!c) return null;
      const at = opts.at || spot(p, (c.w || 100) + 40, (c.d || 100) + 40);
      const it = { id: uid('i'), level: 0, cat: o.cat, x: Math.round(at.x + (c.w || 100) / 2 + 20), y: Math.round(at.y + (c.d || 100) / 2 + 20), rot: 0 };
      if (o.color) it.color = o.color;
      if (o.extra) Object.assign(it, o.extra); // pvz. { infinity: true } – Kainų baseino modelis (core/pricebook.js KItems)
      p.items.push(it);
      return { item: it, at };
    }
    if (o.how === 'floor') { (opts.rooms || []).forEach((id) => { const r = p.rooms.find((q) => q.id === id); if (r) r.floor = o.mat; }); return { n: (opts.rooms || []).length }; }
    return null;
  }
  /** Lauko zonos (patalpos su lauko danga), kurių danga – terasa (deck) arba trinkelės / plokštės / žvyras (paving). Veja, vanduo, įvažiavimas – ne. */
  function outdoorZones(p, kind) {
    return (p.rooms || []).filter((r) => {
      if (!(N.isOutdoor && N.isOutdoor(r)) || !r.floor || /pool|driveway/.test(r.type || '')) return false;
      const m = mat(r.floor); if (!m || m.group !== 'out' || /grass|water|veja/i.test(r.floor + ' ' + (m.tex || ''))) return false;
      const deck = m.tex === 'deck' || /deck|terasa|lenta/i.test(r.floor + ' ' + m.name);
      return kind === 'deck' ? deck : !deck;
    });
  }
  const clone = (p) => JSON.parse(JSON.stringify(p));
  const total = (p) => { try { return N.estimate(p).total; } catch (e) { return null; } };
  const PC = new Map(), BASE = {};
  /** Naujokas R16: kai vietos mažiau, baseinas / kubilas dedamas mažesnis – tada ir kaina mažesnė; dydis parašomas kortelėje. */
  const SMALL = new Map(); // o.id → pastaba (paskutinio delta skaičiavimo)
  const mText = (cm) => (Math.round(cm / 10) / 10).toLocaleString(N.LANG === 'en' ? 'en-GB' : 'lt-LT', { maximumFractionDigits: 1 });
  const noRoomText = () => t('Sklype šiam baseinui nėra laisvos vietos – pasirinkite mažesnį.');
  /** Kainos pokytis (K sąmata) – talpykla pagal projekto _rev ir pasirinkimą. */
  function delta(o, opts) {
    const p = A().p, key = [p.id, p._rev || 0, N.PRICES_REV || 0, o.id, o.mat || o.cat || '', JSON.stringify(opts || {})].join('|');
    if (PC.has(key)) { const c = PC.get(key); SMALL.set(o.id, c.small); return c.d; }
    let d = null, small = '';
    try {
      const bk = [p.id, p._rev || 0, N.PRICES_REV || 0].join('|');
      if (BASE.k !== bk) { BASE.k = bk; BASE.v = total(clone(p)); } // ta pati bazinė sąmata visoms kortelėms
      const base = BASE.v, q = clone(p), res = change(q, o, opts);
      if (res && res.noRoom) small = noRoomText();
      else if (res && res.shrunk) small = o.how === 'pool' || /^sk-baseinas/.test(res.item.cat) ? t('Kieme mažiau vietos: vandens paviršius bus {w} × {d} m, todėl pigiau', poolWater(res.item)) : t('Vietos mažiau – bus dedamas {w} × {d} m', { w: mText(res.item.w), d: mText(res.item.d) }); // R16: kodėl kaina mažesnė
      if (res && !res.noRoom && base != null) { const after = total(q); d = after != null ? after - base : null; }
    } catch (e) { d = null; }
    PC.set(key, { d, small });
    SMALL.set(o.id, small);
    return d;
  }

  /** R48: kiek visa sąmata pasikeičia dėl šio daikto ar aplinkos objekto (tas pats skaičius kaip kortelės „Namo sąmatoje“). */
  const DC = new Map();
  N.estDelta = (p, id) => {
    const key = [p.id, p._rev || 0, N.PRICES_REV || 0, id].join('|');
    if (DC.has(key)) return DC.get(key);
    let d = null;
    try {
      const a = clone(p), b = clone(p);
      b.items = (b.items || []).filter((x) => x.id !== id);
      if (b.site && b.site.objects) b.site.objects = b.site.objects.filter((x) => x.id !== id);
      const ta = total(a), tb = total(b);
      if (ta != null && tb != null) d = ta - tb;
    } catch (e) { d = null; }
    if (DC.size > 200) DC.clear();
    DC.set(key, d);
    return d;
  };

  const K = (N.Kiemas = { TABS, cur: 'pools', mode: 'yard' });
  /* ---------- Variantų kiemo katalogas (VARIANTAI: data/katalogas/kiemas-variantai.json, N.Variantai) ----------
     Kaina – intervalu: Kainų N.Core.KItems.range(kodas) (jei kodas jų lentelėje), kitaip N.PriceUnc.rangeOf(kaina, būsena):
     nepatikrinta / „kaina-prielaida“ – ženklelis „preliminari“, juosta est; patikrinta – juosta checked (±5 %). */
  const KAT_OF = { pools: ['Baseinas', 'Kubilas / SPA', 'Lauko kubilas'], paving: ['Trinkelės ir dangos', 'Terasinės lentos'], rest: ['Gultai', 'Pergola / pavėsinė', 'Lauko dušas', 'Lauko virtuvė su kepsnine', 'Lauko pirtis (namelis)'], lights: ['Lauko šviestuvai'] };
  let KAT = null, katP = null;
  function katLoad() {
    if (KAT || katP) return;
    const VP = N.VariantaiP, libs = () => (N.Variantai && N.Variantai.all && N.Variantai.all('kiemas').length ? Promise.resolve(true) : VP && VP.load ? VP.load().then(() => true) : Promise.resolve(false)); // VARIANTAI katalogas – P ui-variantai.js load() (tingiai)
    katP = libs().then((ok) => { const V = N.Variantai; if (!ok && !(V && V.all)) throw new Error('nėra katalogo'); return V.all('kiemas').length ? null : V.ikelk(['kiemas']); })
      .then(() => { KAT = N.Variantai.all('kiemas').filter((r) => r && r.taikymas && r.taikymas.laukai); if (dlg && !dlg.hidden && K.mode === 'yard') render(); })
      .catch(() => { KAT = []; if (dlg && !dlg.hidden) render(); });
  }
  const verified = (r) => !!(r.saltinis && r.saltinis.patikrinta) && !(r.ispejimai || []).includes('kaina-prielaida') && (r.kaina || {}).tipas !== 'prielaida';
  const UNIT = { 'm²': 'už m²', m2: 'už m²', vnt: 'už vnt.', 'kompl.': 'už kompl.', kompl: 'už kompl.' };
  function katPrice(r) {
    const k = r.kaina || {}, v = +k.eur || 0, ver = verified(r), u = UNIT[k.vienetas] || ('už ' + (k.vienetas || 'vnt.'));
    let lo = null, hi = null;
    const sd = (k.sudetis || [])[0], KI = N.Core && N.Core.KItems;
    if (sd && KI && KI.range && !ver) { const rg = KI.range(String(sd.kodas).replace(/-(E|O|P)$/, ''), sd.koef || 1); if (rg && rg.lo > 0 && rg.hi >= rg.lo && v >= rg.lo * 0.5 && v <= rg.hi * 2) { lo = Math.min(rg.lo, v); hi = Math.max(rg.hi, v); } }
    if (lo == null) { const rg = N.PriceUnc && N.PriceUnc.rangeOf ? N.PriceUnc.rangeOf(v, ver ? 'checked' : 'est') : { lo: v * (ver ? 0.95 : 0.85), hi: v * (ver ? 1.05 : 1.3) }; lo = rg.lo; hi = rg.hi; }
    return { v, lo, hi, u, ver };
  }
  const kmoney = (v) => (v >= 1000 ? money(Math.round(v / 10) * 10) : money(Math.round(v)));
  function katPv(r) {
    const z = r.vizualas || {}, k = (z.parametrai || {}).kind || '', c = z.spalva || '#888';
    if (z.gen === 'medziaga') return (z['paviršius'] === 'boards' ? PV.deck : z['paviršius'] === 'gravel' ? PV.gravel : PV.paving)(c);
    const f = { pool: () => PV.pool(), 'hot-tub': PV.tub, 'kubilas-lauko': PV.tub, lounger: PV.lounger, pergola: PV.pergola, 'lauko-pirtis': PV.gazebo, 'lauko-dusas': PV.lamp, 'lauko-virtuve': PV.table, 'outdoor-light': PV.lamp }[k];
    return (f || PV.gazebo)(c);
  }
  /** R48: kiek pabrangs namas pridėjus šį variantą (tas pats skaičiavimas kaip viršutinių kortelių „+X €“) ir ar tilps visas dydis. */
  function houseLine(r) {
    const d = delta(Object.assign({ id: r.id }, r.taikymas.laukai)), small = SMALL.get(r.id);
    return (d == null ? '' : `<span class="ek-kh">${esc(t('Namo sąmatoje: {x}', { x: (d >= 0 ? '+' : '−') + money(Math.abs(d)).replace(/ /g, '\u00a0') }))}</span>`) + (small ? `<small class="mu ek-ksmall">${esc(small)}</small>` : '');
  }
  function katCard(r) {
    const P = katPrice(r), L = r.taikymas.laukai, ok = L.how !== 'item' || has(L.cat);
    return `<div class="ek-kc ek-kcat" data-kat="${esc(r.id)}"><div class="ek-kpv"><canvas width="240" height="160" data-kv="${esc(r.id)}" hidden></canvas>${katPv(r)}</div><b>${esc(r.pavadinimas)}</b>` +
      `<span class="ek-kr">${esc(t('nuo {a} iki {b}', { a: kmoney(P.lo), b: kmoney(P.hi) }))} ${esc(P.u)}${P.ver ? '' : ` <i class="ek-kpre" title="${esc(t('Preliminari kaina – prielaida, tikslinama; nepatikrinta parduotuvėje'))}">${esc(t('preliminari'))}</i>`}</span>` +
      (ok ? houseLine(r) : '') +
      `<div class="ek-kfoot">${ok ? `<button type="button" class="btn sm pri" data-kcat="${esc(r.id)}">${esc(t('Pridėti'))}</button>` : `<span class="mu">${esc(t('3D modelio dar nėra'))}</span>`}</div></div>`;
  }
  function katSection(tabId) {
    const tps = KAT_OF[tabId] || [];
    if (!tps.length) return '';
    if (!KAT) { katLoad(); return `<h3 class="ek-ksec">${esc(t('Iš katalogo'))}</h3><p class="mu">${esc(t('Įkeliamas katalogas…'))}</p>`; }
    const all = KAT.filter((r) => tps.includes(r.tipas));
    if (!all.length) return '';
    const f = K.kf && tps.includes(K.kf) ? K.kf : '';
    const list = all.filter((r) => !f || r.tipas === f), lim = K.kmore === tabId + f ? list.length : 12;
    return `<h3 class="ek-ksec">${esc(t('Iš katalogo ({n})', { n: all.length }))}</h3><div class="ek-kf">${tps.filter((x) => all.some((r) => r.tipas === x)).length > 1 ? [['', t('Visi')]].concat(tps.filter((x) => all.some((r) => r.tipas === x)).map((x) => [x, x])).map(([k, n]) => `<button type="button" class="chip sm${f === k ? ' on' : ''}" data-kf="${esc(k)}" aria-pressed="${f === k}">${esc(t(n))}</button>`).join('') : ''}</div>` +
      `<div class="ek-kgrid">${list.slice(0, lim).map(katCard).join('')}</div>${list.length > lim ? `<button type="button" class="btn ek-kmore" data-kmore="${esc(tabId + f)}">${esc(t('Rodyti visus ({n})', { n: list.length }))}</button>` : ''}`;
  }
  /** Variantų miniatiūros (N.VariantaiVaizdai.draw) – jei piešia, SVG pakeičiama jų paveikslėliu. */
  function katThumbs(root) {
    const VV = N.VariantaiVaizdai, V = N.Variantai;
    if (!VV || !VV.draw || !V || !V.byId && !V.all) return;
    root.querySelectorAll('canvas[data-kv]').forEach((cv) => {
      const r = (KAT || []).find((x) => x.id === cv.dataset.kv);
      if (!r || ((r.vizualas || {}).parametrai || {}).kind !== 'pool') return; // Variantų miniatiūra – baseinams (vaizdas iš viršaus); kitiems – SVG (dangoms raštas, daiktams – kontūras)
      try { if (r && VV.draw(r, cv, 240)) { cv.hidden = false; const sv = cv.nextElementSibling; if (sv) sv.remove(); } } catch (e) { /* lieka SVG */ }
    });
  }
  K.katAdd = function (id) {
    const a = A(), p = a && a.p, r = (KAT || []).find((x) => x.id === id);
    if (!p || !r) return null;
    const L = Object.assign({}, r.taikymas.laukai);
    const before = total(p);
    const res = change(p, L, {});
    if (!res) return null;
    if (res.noRoom) { a.toast(noRoomText()); return null; }
    const less = res.shrunk && L.how === 'pool' ? poolWater(res.item) : null;
    K.last = { name: r.pavadinimas, before, after: null };
    if (res.item) res.item.variant = { id: r.id, name: r.pavadinimas, eur: r.kaina.eur, unit: r.kaina.vienetas, prelim: !verified(r) };
    if (res.obj) res.obj.variant = { id: r.id, name: r.pavadinimas, prelim: !verified(r) };
    a.commit();
    if (res.item && a.select) a.select({ kind: 'item', id: res.item.id });
    K.last.after = total(a.p);
    a.toast(less ? t('Pridėta: {n}. Tiek vietos kieme nėra – vandens paviršius {w} × {d} m.', { n: r.pavadinimas, w: less.w, d: less.d }) : t('Pridėta: {n}. Perkelti – plane arba 3D (dukart spustelėjus).', { n: r.pavadinimas }));
    PC.clear(); BASE.k = ''; setTimeout(render, 60);
    return res;
  };

  /* ---------- langas ---------- */
  let dlg = null;
  function shell() {
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = 'ekKiemas'; dlg.className = 'ek-kdlg'; dlg.hidden = true;
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
    dlg.innerHTML = `<div class="ek-kbox"><div class="ek-khead"><h2 id="ekKTitle"></h2><span class="ek-kpr" id="ekKPrice"></span><button type="button" class="btn ek-kx" aria-label="${esc(t('Uždaryti'))}" title="${esc(t('Uždaryti (Esc)'))}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>${esc(t('Uždaryti'))}</span></button></div><div class="ek-ktabs" role="tablist"></div><p class="mu ek-knote"></p><div class="ek-kgrid"></div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('mousedown', (e) => { if (e.target === dlg) K.close(); });
    dlg.querySelector('.ek-kx').addEventListener('click', () => K.close());
    dlg.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-ktab]');
      if (tb) { if (K.mode === 'epoxy') K.ep = tb.dataset.ktab; else K.cur = tb.dataset.ktab; render(); return; }
      // epoksidinės grindys – vidaus apdaila: „Žiūrėti 3D“ parodo tą patalpą iš vidaus, ne namą iš lauko
      if (e.target.closest('[data-kview]') && K.mode === 'epoxy') { const rid = (K.rooms || [])[0]; K.close(); const A0 = A(); if (A0 && A0.setStep) A0.setStep('finish'); if (rid && N.Shell && N.Shell.enterInside) N.Shell.enterInside(A0, rid); return; }
      if (e.target.closest('[data-kview]')) { K.close(); const A0 = A(); if (A0 && A0.setStep && document.body.dataset.zone !== 'site') A0.setStep('site'); if (A0 && A0.v3 && A0.v3.fitView) A0.v3.fitView(); return; }
      const kc = e.target.closest('[data-kcat]');
      if (kc) { K.katAdd(kc.dataset.kcat); return; }
      const kf = e.target.closest('[data-kf]');
      if (kf) { K.kf = kf.dataset.kf; render(); return; }
      const km = e.target.closest('[data-kmore]');
      if (km) { K.kmore = km.dataset.kmore; render(); return; }
      const b = e.target.closest('[data-kadd]');
      if (b) { K.add(b.dataset.kadd, b.dataset.kmode || ''); return; }
      const r = e.target.closest('[data-kroom]');
      if (r) { const id = r.dataset.kroom, S = K.rooms; const i = S.indexOf(id); if (i >= 0) S.splice(i, 1); else S.push(id); PC.clear(); render(); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dlg && !dlg.hidden) { e.stopPropagation(); K.close(); } }, true);
    return dlg;
  }
  const priceTag = (d) => (d == null ? `<span class="ek-kp mu">${esc(t('kaina – sąmatoje'))}</span>` : `<span class="ek-kp">${d >= 0 ? '+' : '−'}${esc(money(Math.abs(d)))}</span>`);
  function card(o, extra) {
    const pv = o.how === 'floor' ? PV.epoxy(o.color, o.group) : (PV[o.pv] || PV.paving)(o.color, o.group);
    const off = o.how === 'none';
    return `<div class="ek-kc${off ? ' off' : ''}" data-kopt="${esc(o.id)}"><div class="ek-kpv">${pv}</div><b>${esc(t(o.name))}</b>${o.note ? `<small class="mu">${esc(t(o.note))}</small>` : ''}${extra && SMALL.get(o.id) ? `<small class="ek-ksm">${esc(SMALL.get(o.id))}</small>` : ''}<div class="ek-kfoot">${off ? `<span class="ek-kp mu">${esc(t('netrukus'))}</span>` : priceTag(extra && extra.d)}${off ? '' : extra && extra.btns ? extra.btns : `<button type="button" class="btn sm pri" data-kadd="${esc(o.id)}">${esc(t('Pridėti'))}</button>`}</div></div>`;
  }
  function render() {
    const d = shell(), p = A().p;
    const grid = d.querySelector('.ek-kgrid'), tabs = d.querySelector('.ek-ktabs'), note = d.querySelector('.ek-knote');
    const pr = N.Shell && N.Shell.price ? N.Shell.price().total : null;
    d.querySelector('#ekKPrice').textContent = pr != null ? t('Namo kaina: {v}', { v: money(pr) }) : '';
    { let bn = d.querySelector('.ek-kdone'); const L = K.last;
      if (!bn) { bn = document.createElement('div'); bn.className = 'ek-kdone'; bn.setAttribute('role', 'status'); d.querySelector('.ek-khead').after(bn); }
      if (L && L.after != null) { const dd = L.before != null ? L.after - L.before : null; bn.hidden = false; bn.innerHTML = `<span>✓ ${esc(t('Pridėta: {n}', { n: L.name }))}</span><b>${esc(t('Namo kaina: {v}', { v: money(L.after) }))}${dd != null && Math.abs(dd) >= 1 ? ` <em>(${dd > 0 ? '+' : '−'}${esc(money(Math.abs(dd)))})</em>` : ''}</b><button type="button" class="btn sm pri" data-kview="1">${esc(t('Žiūrėti 3D'))}</button>`; } else bn.hidden = true; }
    if (K.mode === 'epoxy') {
      d.querySelector('#ekKTitle').textContent = t('Epoksidinės grindys');
      const rooms = (p.rooms || []).filter((r) => !(N.isOutdoor && N.isOutdoor(r)) && r.pts && r.pts.length > 2);
      tabs.innerHTML = EPOXY.map(([k, n]) => `<button type="button" role="tab" class="chip${K.ep === k ? ' on' : ''}" aria-selected="${K.ep === k}" data-ktab="${k}">${esc(t(n))}</button>`).join('');
      const sel = K.rooms.filter((id) => rooms.some((r) => r.id === id));
      K.rooms = sel;
      note.innerHTML = `${esc(t('Patalpos:'))} ${rooms.map((r) => `<button type="button" class="chip sm${sel.includes(r.id) ? ' on' : ''}" data-kroom="${esc(r.id)}" aria-pressed="${sel.includes(r.id)}">${esc(N.roomLabel ? N.roomLabel(r, p) : r.name)}</button>`).join(' ')}<br><span class="mu">${esc(t('Kainos lygis – pagal jungiklį „Ekonomiškai / Optimaliai / Premium“; kaina – grindų pakeitimas pažymėtose patalpose.'))}</span>`;
      const os = epoxyOpts().filter((o) => o.group === K.ep);
      { const ks = d.querySelector('.ek-kcatw'); if (ks) ks.innerHTML = ''; }
      grid.innerHTML = os.map((o) => card(o, { d: sel.length ? delta(o, { rooms: sel }) : null, btns: `<button type="button" class="btn sm pri" data-kadd="${esc(o.id)}"${sel.length ? '' : ' disabled'}>${esc(t('Taikyti'))}</button>` })).join('') || `<p class="mu">${esc(t('Šio tipo grindų duomenų nėra.'))}</p>`;
      return;
    }
    d.querySelector('#ekKTitle').textContent = t('Kiemas');
    const T = TABS();
    if (!T.some((x) => x.id === K.cur)) K.cur = T[0].id;
    tabs.innerHTML = T.map((x) => `<button type="button" role="tab" class="chip${K.cur === x.id ? ' on' : ''}" aria-selected="${K.cur === x.id}" data-ktab="${x.id}">${esc(t(x.name))} <span class="mu">${x.opts.filter((o) => o.how !== 'none').length}</span></button>`).join('');
    const tab = T.find((x) => x.id === K.cur);
    const nKind = (k) => ((p.site && p.site.objects) || []).filter((o) => o && !o.ref && o.kind === k).length + outdoorZones(p, k).length;
    note.textContent = K.cur === 'paving' ? t('„Pridėti“ – naujas iki 5 × 4 m plotas: terasa prie namo sienos, kitos dangos laisvoje kiemo vietoje (paskui galite tempti plane). „Visoms“ – ta pati danga visoms jau nubraižytoms to tipo dangoms.') : t('Pridedama laisvoje kiemo vietoje šalia namo – paskui galite perkelti plane ar 3D (dukart spustelėjus).');
    grid.innerHTML = tab.opts.map((o) => {
      if (o.how === 'none') return card(o);
      const re = (o.how === 'paving' || o.how === 'gravel') ? nKind('paving') : o.how === 'deck' ? nKind('deck') : 0;
      const btns = `<span class="ek-kb">${re ? `<button type="button" class="btn sm" data-kadd="${esc(o.id)}" data-kmode="restyle" title="${esc(t('Pakeisti visų {n} esamų dangų medžiagą', { n: re }))}">${esc(t('Visoms ({n})', { n: re }))}</button>` : ''}<button type="button" class="btn sm pri" data-kadd="${esc(o.id)}">${esc(t('Pridėti'))}</button></span>`;
      return card(o, { d: delta(o), btns });
    }).join('');
    const ks = d.querySelector('.ek-kcatw') || (() => { const w = document.createElement('div'); w.className = 'ek-kcatw'; d.querySelector('.ek-kbox').appendChild(w); return w; })();
    ks.innerHTML = katSection(K.cur);
    katThumbs(ks);
  }
  K.open = function (tab) {
    if (!A() || !A().p) return;
    K.last = null;
    katLoad();
    K.mode = 'yard'; if (tab) K.cur = tab;
    const d = shell(); render(); d.hidden = false; d.style.display = '';
    const f = d.querySelector('.ek-ktabs .on') || d.querySelector('.ek-kx'); if (f) f.focus({ preventScroll: true });
  };
  K.epoxy = function (roomId) {
    if (!A() || !A().p) return;
    K.last = null;
    K.mode = 'epoxy'; K.ep = K.ep || 'dribsniai';
    const s = A().sel;
    K.rooms = roomId ? [roomId] : s && s.kind === 'room' ? [s.id] : (K.rooms || []);
    const d = shell(); render(); d.hidden = false; d.style.display = '';
    const f = d.querySelector('.ek-ktabs .on'); if (f) f.focus({ preventScroll: true });
  };
  K.close = function () { if (dlg) { dlg.hidden = true; dlg.style.display = 'none'; } };
  K.add = function (id, mode) {
    const a = A(), p = a && a.p;
    if (!p) return null;
    const o = (K.mode === 'epoxy' ? epoxyOpts() : TABS().flatMap((x) => x.opts)).find((x) => x.id === id);
    if (!o || o.how === 'none') return null;
    const before = total(p);
    const r = change(p, o, K.mode === 'epoxy' ? { rooms: K.rooms } : mode === 'restyle' ? { restyle: true } : {});
    if (!r) return null;
    if (r.noRoom) { a.toast(noRoomText()); return null; }
    a.commit();
    K.last = { name: t(o.name), before, after: total(a.p) };
    if (r.item && a.select) a.select({ kind: 'item', id: r.item.id });
    a.toast(K.mode === 'epoxy' ? t('Epoksidinės grindys: {n} – {k} patalp.', { n: t(o.name), k: r.n }) : mode === 'restyle' ? t('Danga „{n}“ pritaikyta ({k})', { n: t(o.name), k: r.n }) : t('Pridėta: {n}. Perkelti – plane arba 3D (dukart spustelėjus).', { n: t(o.name) }));
    PC.clear();
    setTimeout(render, 60);
    return r;
  };
  K.spot = spot;
  K.change = change; // Variantams (variantai-taikymas.js: objektas „kiemas“, laukai how / cat / mat / cfg / size)

  /* ---------- Epoksidas kambario skydelyje (N.ItemPanel, kinds room) ----------
     Grupės: su dribsniais / vienspalvis (grafitas ir kt.) / metalizuotas + spalva (FABLE N.MAT, lygis – K jungiklis);
     kaina m² – Kainų N.Core.KItems.range(EPO-0x) (preliminari, intervalu), kitaip PriceBook.unit; palyginimas su laminatu ir parketu (tos pačios patalpos plotui). */
  const EPG = [['dribsniai', 'Su dribsniais', 'EPO-02'], ['vienspalvis', 'Grafitas / vienspalvis', 'EPO-01'], ['metalizuotas', 'Metalizuotas', 'EPO-03']];
  let epg = 'dribsniai';
  const unitOf = (m) => { const PB = N.Core && N.Core.PriceBook; if (!m || !PB || !PB.unit) return null; const u = PB.unit(m.price, m.mult || 1); return u && u.t > 0 ? u.t : null; };
  function floorRef(re) { // pirma programos grindų medžiaga pagal pavadinimą (laminatas / parketas) – palyginimui
    const M = N.MAT || {};
    const id = Object.keys(M).find((k) => M[k] && M[k].group === 'floor' && re.test(M[k].name || '') && unitOf(M[k]));
    return id ? { id, name: M[id].name, eur: unitOf(M[id]) } : null;
  }
  function epoxyPanel(s, p) {
    const r = (p.rooms || []).find((q) => q.id === s.id);
    if (!r || (N.isOutdoor && N.isOutdoor(r))) return '';
    const L = tier(), G = EPG.find((x) => x[0] === epg) || EPG[0];
    const mats = []; for (let i = 1; i <= 10; i++) { const id = 'fable-grindys-epoksidas-' + G[0] + '-' + i + '-' + L; if (mat(id)) mats.push(id); }
    if (!mats.length) return '';
    let area = 0; try { const D = N.Core.derive(p); area = D.rooms && D.rooms[r.id] ? D.rooms[r.id].area : 0; } catch (e) { area = 0; }
    const KI = N.Core && N.Core.KItems, rg = KI && KI.range ? KI.range(G[2]) : null;
    const one = unitOf(mat(mats[0]));
    const lo = rg ? rg.lo : one ? one * 0.85 : null, hi = rg ? rg.hi : one ? one * 1.3 : null, prel = rg ? rg.prelim !== false : true;
    const lam = floorRef(/laminat/i), par = floorRef(/parket|ąžuol/i), cur = mat(r.floor);
    const curE = unitOf(cur);
    const row = (n, a, b, tag) => `<tr><td>${esc(n)}</td><td class="n">${a}</td><td class="n">${b}</td></tr>`;
    const rng = (a, b) => (a != null ? esc(t('{a}–{b}', { a: Math.round(a), b: Math.round(b) })) : '—');
    const isEp = /epoksidas/.test(r.floor || '');
    return `<div class="ek-ep"><div class="ek-epg" role="group" aria-label="${esc(t('Epoksido tipas'))}">${EPG.map(([k, n]) => `<button type="button" class="chip sm${k === epg ? ' on' : ''}" data-epg="${k}" aria-pressed="${k === epg}">${esc(t(n))}</button>`).join('')}</div>` +
      `<div class="ek-eps">${mats.map((id) => { const m = mat(id), on = r.floor === id; return `<button type="button" class="ek-epsw${on ? ' on' : ''}" data-epm="${esc(id)}" aria-pressed="${on}" title="${esc(m.name)}" aria-label="${esc(m.name)}"><span>${PV.epoxy(m.color, G[0])}</span></button>`; }).join('')}</div>` +
      `<p class="ek-epnow mu">${isEp && cur ? esc(t('Dabar: {n}', { n: cur.name.replace(/ \((ekonominė|optimali|premium)\)$/, '') })) : esc(t('Spustelėkite spalvą – šio kambario grindys taps epoksidinės.'))}</p>` +
      `<table class="ek-epcmp"><thead><tr><th>${esc(t('Danga'))}</th><th class="n">€/m²</th><th class="n">${esc(t('Šiam kambariui ({a} m²)', { a: N.fmtN ? N.fmtN(area, 1) : area.toFixed(1) }))}</th></tr></thead><tbody>` +
      row(t('Epoksidas – {n}', { n: t(G[1]).toLowerCase() }) + (prel ? ' *' : ''), rng(lo, hi), lo != null ? rng(lo * area, hi * area) + ' €' : '—') +
      (lam ? row(t('Laminatas'), String(Math.round(lam.eur)), Math.round(lam.eur * area) + ' €') : '') +
      (par ? row(t('Parketas'), String(Math.round(par.eur)), Math.round(par.eur * area) + ' €') : '') +
      (cur && curE && !isEp ? row(t('Dabar: {n}', { n: cur.name }), String(Math.round(curE)), Math.round(curE * area) + ' €') : '') +
      `</tbody></table>${prel ? `<p class="mu ek-epnote">* ${esc(t('preliminari kaina – prielaida, tikslinama (Kainų lygių intervalas)'))}</p>` : ''}` +
      `<button type="button" class="btn sm" data-epall="1">${esc(t('Daugiau: 3D raštai ir kelios patalpos'))}</button></div>`;
  }
  function epoxyClick(e, s, p) {
    const g = e.target.closest('[data-epg]');
    if (g) { epg = g.dataset.epg; A().renderPanel(); return true; }
    const m = e.target.closest('[data-epm]');
    if (m) { const r = p.rooms.find((q) => q.id === s.id); if (!r) return true; r.floor = m.dataset.epm; A().commit(); A().toast(t('Grindys: {n}', { n: mat(m.dataset.epm).name })); return true; }
    if (e.target.closest('[data-epall]')) { K.epoxy(s.id); return true; }
    return false;
  }
  function registerEpoxy() {
    if (!N.ItemPanel || !N.ItemPanel.register || K._epReg) return !!K._epReg;
    K._epReg = true;
    N.ItemPanel.register('ekranas-epoksidas', { kinds: ['room'], order: 29, title: t('Epoksidinės grindys'), render: epoxyPanel, onClick: epoxyClick });
    return true;
  }
  K.epoxyPanel = epoxyPanel;

  /* ---------- baseino gylis ir aikštelės danga (daikto skydelyje) – APLINKA N.SkDaiktai.setPool / APRONS / POOL, kaina – K sąmata ---------- */
  const DEPTHS = [90, 120, 135, 150, 180];
  const SKD = () => N.SkDaiktai || null;
  let poolMemo = { k: null, v: null };
  function poolDeltas(p, it) {
    const k = it.id + '|' + (p._rev || 0) + '|' + (it.depth || '') + '|' + (it.apron || '') + '|' + (N.PRICES_REV || '');
    if (poolMemo.k === k) return poolMemo.v;
    let v = {};
    try {
      const base = total(clone(p)), cur = +it.depth || (SKD().POOL || {}).depth || 135;
      DEPTHS.forEach((dd) => { if (dd === cur) { v[dd] = 0; return; } const q = clone(p), x = q.items.find((i) => i.id === it.id); x.depth = dd; q._rev = (q._rev || 0) + 1; const tt = total(q); v[dd] = tt != null && base != null ? tt - base : null; });
    } catch (e) { v = {}; }
    poolMemo = { k, v };
    return v;
  }
  function poolPanel(s, p) {
    const it = (p.items || []).find((x) => x.id === s.id), S = SKD();
    if (!it || !/^sk-baseinas/.test(it.cat) || !S || !S.setPool || !S.APRONS) return '';
    const PO = S.POOL || { depth: 135, waterline: 12, min: 90, max: 250 }, cur = +it.depth || PO.depth;
    const ap = S.apronOf ? S.apronOf(it) : it.apron, D = poolDeltas(p, it), list = DEPTHS.includes(cur) ? DEPTHS : DEPTHS.concat(cur).sort((a, b) => a - b);
    const wat = poolWater({ w: it.w || (N.ITEMS[it.cat] || {}).w, d: it.d || (N.ITEMS[it.cat] || {}).d });
    const sg = (v) => (v == null ? '' : v === 0 ? '' : ` <small>${v > 0 ? '+' : '−'}${esc(money(Math.abs(v)))}</small>`);
    return `<div class="ek-pool">
      <p class="mu ek-pwater">${esc(t('Vandens paviršius ≈ {w} × {d} m', wat))}</p>
      <div class="ek-pl"><b>${esc(t('Baseino gylis'))}</b><span class="mu">${esc(t('vandens gylis ≈ {w} m (vandens linija {l} cm žemiau krašto)', { w: N.fmtN ? N.fmtN((cur - PO.waterline) / 100, 2) : ((cur - PO.waterline) / 100).toFixed(2), l: PO.waterline }))}</span></div>
      <div class="ek-pch" role="group" aria-label="${esc(t('Baseino gylis'))}">${list.map((dd) => `<button type="button" class="chip${dd === cur ? ' on' : ''}" data-pdep="${dd}" aria-pressed="${dd === cur}">${dd} cm${dd === PO.depth ? ` <small>${esc(t('įprastas'))}</small>` : ''}${sg(D[dd])}</button>`).join('')}</div>
      <div class="ek-pl"><b>${esc(t('Aikštelės danga'))}</b></div>
      <div class="ek-pch" role="group" aria-label="${esc(t('Aikštelės danga'))}">${S.APRONS.map((a) => `<button type="button" class="chip${a.id === ap ? ' on' : ''}" data-papr="${esc(a.id)}" aria-pressed="${a.id === ap}">${esc(t(a.name))}</button>`).join('')}</div>
      <p class="mu ek-pnote">${esc(t('Seklioji dalis 0,9 m, gilesnė – iki pasirinkto gylio. Gilesnis baseinas – daugiau kasimo ir korpuso (sąmatoje).'))}</p></div>`;
  }
  function poolClick(e, s, p) {
    const S = SKD(), a = A(); if (!S || !a) return false;
    const dB = e.target.closest('[data-pdep]'), aB = e.target.closest('[data-papr]');
    if (!dB && !aB) return false;
    const b0 = total(clone(p));
    const ok = S.setPool(a, s.id, dB ? { depth: +dB.dataset.pdep } : { apron: aB.dataset.papr });
    if (ok) {
      const d = b0 != null ? total(clone(a.p)) - b0 : null, ds = d != null && Math.abs(d) >= 1 ? ` (${d > 0 ? '+' : '−'}${money(Math.abs(d))})` : '';
      a.toast(dB ? t('Baseino gylis: {d} cm', { d: dB.dataset.pdep }) + ds : t('Aikštelės danga: {n}', { n: t((S.APRONS.find((x) => x.id === aB.dataset.papr) || {}).name || '') }) + ds);
      if (a.renderPanel) a.renderPanel();
    }
    return true;
  }
  function registerPool() {
    if (!N.ItemPanel || !N.ItemPanel.register || K._plReg) return !!K._plReg;
    K._plReg = true;
    N.ItemPanel.register('ekranas-baseinas', { kinds: ['item'], order: 28, title: t('Baseinas: gylis ir aikštelė'), render: poolPanel, onClick: poolClick });
    return true;
  }
  K.poolPanel = poolPanel;

  /* ---------- įėjimai skydeliuose ---------- */
  function entries() {
    const pb = $('#pb'), z = document.body.dataset.zone || '', a = A();
    if (!pb || !a || !a.p || document.body.dataset.drawer) return;
    const want = z === 'site' || z === 'plan' ? 'yard' : z === 'in' ? 'epoxy' : ''; // pirmas naudotojas: kiemas pasiekiamas ir iš Plano
    const cur = pb.querySelector(':scope > .ek-kent:not(.ek-aent):not(.ek-eent)');
    if (cur && cur.dataset.k === want) return;
    if (cur) cur.remove();
    if (!want) return;
    const el = document.createElement('div');
    el.className = 'ek-kent'; el.dataset.k = want;
    el.innerHTML = want === 'yard'
      ? `<button type="button" class="ek-kbtn" data-kopen="pools"><span class="ek-kic">${PV.pool()}</span><span><b>${esc(t('Kiemas'))}</b><small>${esc(t('Baseinai, kubilai, dangos, gultai, skėčiai, pavėsinės, šviestuvai – su kaina'))}</small></span></button>`
      : `<button type="button" class="ek-kbtn" data-kopen="epoxy"><span class="ek-kic">${PV.epoxy('#3a3d42', 'dribsniai')}</span><span><b>${esc(t('Epoksidinės grindys'))}</b><small>${esc(t('Su dribsniais, grafitas, metalizuotos, 3D – su spalva ir kaina'))}</small></span></button>`;
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-kopen]'); if (!b) return; if (b.dataset.kopen === 'epoxy') K.epoxy(); else K.open(b.dataset.kopen); });
    pb.prepend(el);
  }
  /** Grafikas (K svg.gantt) ir išlaidų stulpeliai telefone – slenkantis konteineris normaliu pločiu (įskaitomas šriftas). */
  function wrapCharts() {
    document.querySelectorAll('#pb svg.gantt, #pb svg.cash').forEach((g) => {
      if (g.parentNode && g.parentNode.classList && g.parentNode.classList.contains('ek-gs')) return;
      const w = document.createElement('div'); w.className = 'ek-gs'; w.setAttribute('tabindex', '0'); w.setAttribute('aria-label', t('Grafikas – slinkite į šoną'));
      g.parentNode.insertBefore(w, g); w.appendChild(g);
    });
  }
  K.wrapCharts = wrapCharts;
  /** Statybininko lange (STATYB) plačios lentelės be laukų telefone – slenkamos į šoną savo rėmelyje (stulpeliai nesuspaudžiami). */
  function wrapWide() {
    if (!(window.matchMedia && matchMedia('(max-width:700px)').matches)) return;
    document.querySelectorAll('#dlg .statyb .st-body table:not(.st-tbl)').forEach((tb) => {
      if (tb.querySelector('select,input')) return;
      const par = tb.parentNode;
      if (par && par.classList && par.classList.contains('ek-ts')) return;
      if (tb.getBoundingClientRect().right <= (tb.closest('.statyb') || document.body).getBoundingClientRect().right + 1) return;
      const w = document.createElement('div'); w.className = 'ek-ts'; w.setAttribute('tabindex', '0'); w.setAttribute('aria-label', t('Lentelė – slinkite į šoną'));
      par.insertBefore(w, tb); w.appendChild(tb);
    });
  }
  K.wrapWide = wrapWide;
  /** Telefone – plaukiojantis „＋ Kiemas“ virš 3D (Plane / Aplinkoje, kol kieme nieko nepridėta per „Kiemas“). */
  function fab() {
    const a = A(), z = document.body.dataset.zone || '';
    let b = $('#ekKfab');
    const phone = window.matchMedia && matchMedia('(max-width:700px)').matches;
    const show = !!(phone && a && a.p && !document.body.dataset.ms && !document.body.dataset.drawer && (z === 'plan' || z === 'site') && !a.walking && $('#start') && $('#start').hidden && !((a.p.site && a.p.site.objects) || []).some((o) => o && o.by === 'kiemas'));
    if (!b && show) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'ekKfab'; b.className = 'ek-kfab';
      b.innerHTML = `<span class="ek-kic">${PV.pool()}</span><span>${esc(t('Kiemas ir baseinas'))}</span>`;
      b.addEventListener('click', () => K.open('pools'));
      document.body.appendChild(b);
    }
    if (b) { // virš apatinės užuominos (jei ji rodoma) ir apatinės juostos – nedengia nei pranešimų viršuje, nei užuominos
      b.hidden = !show;
      if (show) { const mb = $('#mbar'), M = mb ? mb.getBoundingClientRect().top : innerHeight; let y = M; document.querySelectorAll('#bottom #hint, #bottom').forEach((h) => { const r = h.getBoundingClientRect(); if (r.height > 4 && r.top < y && getComputedStyle(h).visibility !== 'hidden') y = r.top; }); b.style.top = ''; b.style.bottom = Math.round(innerHeight - y + 10) + 'px'; }
    }
  }
  K.fab = fab;
  function init() {
    registerEpoxy(); if (!K._epReg) setTimeout(registerEpoxy, 500);
    registerPool(); if (!K._plReg) setTimeout(registerPool, 500);
    const pb = $('#pb');
    if (!pb) return;
    let q = false;
    new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; entries(); wrapCharts(); }); }).observe(pb, { childList: true, subtree: true });
    new MutationObserver(() => { entries(); fab(); }).observe(document.body, { attributes: true, attributeFilter: ['data-zone', 'data-drawer', 'data-ms'] });
    setInterval(fab, 1000);
    entries();
    const f = $('#dlgf');
    if (f) { let q2 = false; new MutationObserver(() => { if (q2) return; q2 = true; requestAnimationFrame(() => { q2 = false; wrapWide(); }); }).observe(f, { childList: true, subtree: true }); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
