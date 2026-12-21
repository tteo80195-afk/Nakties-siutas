/* [FABLE] „Viskas namuose“ – paprasti procedūriniai 3D modeliai (be išorinių failų): pirtys, židiniai, baseinai, namų kinas, sporto salė,
   lauko virtuvė, EV stotelė, saulės elektrinė ir kt. Kviečia view3d per N.FURN_EXT.fable (g, w, d, h, col, def, it).
   Koordinatės kaip kitų baldų: x ∈ [−w/2, w/2], y ∈ [0, h], z ∈ [−d/2, d/2], priekis – +z; matmenys metrais.
   3 kokybės lygiai (N.View3D.quality: low / medium / high) – apvalumų segmentai ir smulkmenos; 3 kainos lygiai (def.fable.l) – komplektacija. */
(function () {
  const N = (window.N = window.N || {});
  const T3 = () => window.THREE;
  const MC = new Map();
  const mat = (hex, o) => { const k = hex + '|' + JSON.stringify(o || {}); let m = MC.get(k); if (!m) { m = new (T3().MeshStandardMaterial)(Object.assign({ color: hex, roughness: 0.7, metalness: 0 }, o || {})); MC.set(k, m); } return m; };
  const M = {
    wood: (c) => mat(c, { roughness: 0.75 }), paint: (c) => mat(c, { roughness: 0.55 }), gloss: (c) => mat(c, { roughness: 0.2 }), metal: (c) => mat(c || '#b9bdc2', { roughness: 0.35, metalness: 0.8 }),
    dark: () => mat('#17181a', { roughness: 0.6 }), stone: (c) => mat(c, { roughness: 0.9 }), fabric: (c) => mat(c, { roughness: 1 }),
    glass: () => mat('#cfe3ea', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28 }),
    water: (c) => mat(c || '#4fb3d9', { roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.82 }),
    glow: (c, k) => mat(c, { roughness: 0.6, emissive: c, emissiveIntensity: k == null ? 1.6 : k }),
  };
  const add = (g, me) => { me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
  /** Dėžė tarp dviejų kampų. */
  const bx = (g, m, x0, y0, z0, x1, y1, z1) => { const T = T3(), me = new T.Mesh(new T.BoxGeometry(Math.max(0.002, Math.abs(x1 - x0)), Math.max(0.002, Math.abs(y1 - y0)), Math.max(0.002, Math.abs(z1 - z0))), m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return add(g, me); };
  /** Vertikalus cilindras: centras (x, z), nuo y0 iki y1, spinduliai r (viršus r1). */
  const cy = (g, m, x, z, y0, y1, r, seg, r1) => { const T = T3(), me = new T.Mesh(new T.CylinderGeometry(r1 == null ? r : r1, r, Math.max(0.002, y1 - y0), seg || 16), m); me.position.set(x, (y0 + y1) / 2, z); return add(g, me); };
  /** Gulsčias cilindras išilgai x arba z. */
  const cyH = (g, m, x, y, z, len, r, axis, seg) => { const me = cy(g, m, x, z, y - len / 2, y + len / 2, r, seg); me.position.y = y; if (axis === 'x') me.rotation.z = Math.PI / 2; else me.rotation.x = Math.PI / 2; return me; };
  const sph = (g, m, x, y, z, r, seg) => { const T = T3(), me = new T.Mesh(new T.SphereGeometry(r, seg || 12, Math.max(6, (seg || 12) * 0.6 | 0)), m); me.position.set(x, y, z); return add(g, me); };
  const seg = (q) => (q === 'low' ? 8 : q === 'medium' ? 16 : 24);
  const lighten = (c, k) => { const n = parseInt(String(c).replace('#', ''), 16), f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join(''); };
  /** Liepsna: keli švytintys liežuviai (cx, y0, cz) plote wid; flat – suplota (židinio angai sienos plokštumoje). */
  const fire = (g, cx, y0, cz, wid, ht, q, flat) => { const n = q === 'low' ? 2 : q === 'medium' ? 4 : 6; for (let i = 0; i < n; i++) { const x = cx - wid / 2 + (wid * (i + 0.5)) / n, k = 0.6 + 0.4 * Math.abs(Math.sin(i * 2.4 + 1)); const me = cy(g, M.glow(i % 2 ? '#ff7a1a' : '#ffb347', 2.2), x, cz, y0, y0 + ht * k, wid / n * 0.42, 6, 0.004); if (flat) me.scale.z = 0.14; } };
  /** Kabina iš lentų: sienos, stogas, stiklinis priekis (stikl – stiklo dalis 0–1). */
  const cabin = (g, m, w, d, h, stikl, t) => {
    t = t || 0.05;
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + t); bx(g, m, -w / 2, 0, -d / 2, -w / 2 + t, h, d / 2); bx(g, m, w / 2 - t, 0, -d / 2, w / 2, h, d / 2);
    bx(g, m, -w / 2, h - t, -d / 2, w / 2, h, d / 2); bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.03, d / 2);
    const gw = (w - 2 * t) * stikl, x0 = w / 2 - t - gw;
    if (x0 > -w / 2 + t + 0.01) bx(g, m, -w / 2 + t, 0, d / 2 - t, x0, h - t, d / 2);
    bx(g, M.glass(), x0, 0.03, d / 2 - t * 0.6, w / 2 - t, h - t, d / 2 - t * 0.4);
    bx(g, M.metal(), w / 2 - t - 0.08, h * 0.42, d / 2 - t * 0.3, w / 2 - t - 0.05, h * 0.6, d / 2 + 0.02);
  };
  const slats = (g, m, x0, x1, y, z0, z1, n) => { const s = (z1 - z0) / n; for (let i = 0; i < n; i++) bx(g, m, x0, y - 0.035, z0 + i * s + s * 0.08, x1, y, z0 + (i + 1) * s - s * 0.08); };

  const B = {};
  B['sauna-suomiska'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.wood(c), b = M.wood(lighten(c, 0.12));
    cabin(g, m, w, d, h, l === 1 ? 0.35 : l === 2 ? 0.5 : 1);
    slats(g, b, -w / 2 + 0.06, w / 2 - 0.06, 0.95, -d / 2 + 0.06, -d / 2 + 0.66, q === 'low' ? 3 : 5);
    slats(g, b, -w / 2 + 0.06, w / 2 - 0.06, 0.5, -d / 2 + 0.66, -d / 2 + 1.1, q === 'low' ? 2 : 4);
    const sx = -w / 2 + 0.32, sz = d / 2 - 0.4;
    bx(g, M.dark(), sx - 0.2, 0.03, sz - 0.2, sx + 0.2, 0.62, sz + 0.2);
    const ns = q === 'low' ? 3 : 7; for (let i = 0; i < ns; i++) sph(g, M.stone(i % 2 ? '#6d6a66' : '#8a8782'), sx - 0.12 + (i % 3) * 0.12, 0.66, sz - 0.1 + ((i * 7) % 3) * 0.1, 0.07, 8);
    if (l >= 2) bx(g, M.wood(lighten(c, -0.25)), -w / 2 + 0.06, 0.03, sz - 0.3, sx + 0.3, 0.75, sz - 0.27); // krosnelės apsauga
    if (l === 3) bx(g, M.glow('#ffd9a0', 1.2), -w / 2 + 0.08, 1.0, -d / 2 + 0.055, w / 2 - 0.08, 1.02, -d / 2 + 0.065); // LED juosta po atlošu
    if (q !== 'low') { cy(g, M.wood(lighten(c, 0.2)), w / 2 - 0.35, -d / 2 + 0.9, 0.5, 0.72, 0.11, 12); }
  };
  B['sauna-infraraudonuju'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.wood(c);
    cabin(g, m, w, d, h, l === 1 ? 0.5 : 0.75, 0.04);
    bx(g, M.wood(lighten(c, 0.12)), -w / 2 + 0.05, 0.42, -d / 2 + 0.05, w / 2 - 0.05, 0.47, -d / 2 + 0.5);
    bx(g, m, -w / 2 + 0.05, 0.03, -d / 2 + 0.44, w / 2 - 0.05, 0.42, -d / 2 + 0.5);
    const n = l + 1; for (let i = 0; i < n; i++) { const x = -w / 2 + 0.1 + ((w - 0.2) * (i + 0.5)) / n; bx(g, M.glow('#b3261e', 0.9), x - 0.12, 0.6, -d / 2 + 0.042, x + 0.12, 1.5, -d / 2 + 0.06); }
    if (l === 3) bx(g, M.glow('#7fd4ff', 1.2), -0.15, h - 0.06, -0.15, 0.15, h - 0.045, 0.15); // spalvų terapijos šviestuvas
  };
  B['pirtis-garine'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.gloss(c), b = M.gloss(lighten(c, -0.15));
    cabin(g, m, w, d, h, l === 1 ? 0.45 : 0.8, 0.08);
    bx(g, b, -w / 2 + 0.08, 0.03, -d / 2 + 0.08, w / 2 - 0.08, 0.45, -d / 2 + 0.55);
    if (l >= 2) bx(g, b, -w / 2 + 0.08, 0.03, -d / 2 + 0.55, -w / 2 + 0.55, 0.45, d / 2 - 0.3);
    cy(g, M.metal(), w / 2 - 0.3, -d / 2 + 0.75, 0.03, 0.2, 0.06, 10);
    if (l === 3) { const n = q === 'low' ? 4 : 12; for (let i = 0; i < n; i++) sph(g, M.glow('#fff3c4', 2), -w / 2 + 0.25 + ((w - 0.5) * ((i * 5) % n)) / n, h - 0.085, -d / 2 + 0.25 + ((d - 0.5) * ((i * 3) % n)) / n, 0.015, 6); } // žvaigždėtas dangus
  };
  B['spa-sukurine-vonia'] = (g, w, d, h, c, c2, l, q) => {
    const sk = M.paint(c2 || '#55585c'), sh = M.gloss(c), t = 0.14;
    bx(g, sk, -w / 2, 0, -d / 2, w / 2, h - 0.06, -d / 2 + t); bx(g, sk, -w / 2, 0, d / 2 - t, w / 2, h - 0.06, d / 2); bx(g, sk, -w / 2, 0, -d / 2, -w / 2 + t, h - 0.06, d / 2); bx(g, sk, w / 2 - t, 0, -d / 2, w / 2, h - 0.06, d / 2);
    bx(g, sh, -w / 2, h - 0.06, -d / 2, w / 2, h, -d / 2 + 0.24); bx(g, sh, -w / 2, h - 0.06, d / 2 - 0.24, w / 2, h, d / 2); bx(g, sh, -w / 2, h - 0.06, -d / 2, -w / 2 + 0.24, h, d / 2); bx(g, sh, w / 2 - 0.24, h - 0.06, -d / 2, w / 2, h, d / 2);
    bx(g, sh, -w / 2 + t, 0.25, -d / 2 + t, w / 2 - t, 0.3, d / 2 - t);
    bx(g, M.water('#6fc3dc'), -w / 2 + 0.22, h - 0.14, -d / 2 + 0.22, w / 2 - 0.22, h - 0.12, d / 2 - 0.22);
    const n = l * 2; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, z = -d / 2 + 0.45 + ((d - 0.9) * Math.floor(i / 2)) / Math.max(1, l - 1 || 1); bx(g, M.dark(), s * (w / 2 - 0.2) - 0.09, h, Math.min(z, d / 2 - 0.45) - 0.12, s * (w / 2 - 0.2) + 0.09, h + 0.035, Math.min(z, d / 2 - 0.45) + 0.12); } // galvos atramos
    if (l >= 2) { bx(g, sk, -0.4, 0, d / 2, 0.4, 0.2, d / 2 + 0.3); bx(g, sk, -0.4, 0.2, d / 2, 0.4, 0.4, d / 2 + 0.02); } // laipteliai
    if (l === 3) bx(g, M.glow('#4fd2ff', 1.5), -w / 2 + 0.01, 0.02, d / 2 + 0.001, w / 2 - 0.01, 0.04, d / 2 + 0.006);
  };
  B['kubilas-lauko'] = (g, w, d, h, c, c2, l, q) => {
    const r = Math.min(w, d) / 2 - 0.02, S = seg(q) + 8, T = T3();
    const sh = new T.Mesh(new T.CylinderGeometry(r, r * 0.96, h, S, 1, true), mat(c, { roughness: 0.75, side: T.DoubleSide })); sh.position.y = h / 2; add(g, sh);
    cy(g, M.wood(lighten(c, -0.2)), 0, 0, 0, 0.06, r * 0.96, S);
    [0.22, 0.78].forEach((k) => { const b = new T.Mesh(new T.TorusGeometry(r * (0.96 + 0.04 * k) + 0.004, 0.012, 6, S), M.metal(c2 || '#2b2b2b')); b.rotation.x = Math.PI / 2; b.position.y = h * k; add(g, b); });
    cy(g, M.water('#5fb6cf'), 0, 0, h - 0.2, h - 0.18, r - 0.01, S);
    if (l >= 2) { bx(g, M.wood(c), -0.4, 0, r, 0.4, 0.22, r + 0.32); bx(g, M.wood(c), -0.4, 0.22, r, 0.4, 0.44, r + 0.05); }
    cy(g, M.dark(), -r - 0.28, 0, 0, 0.7, 0.2, 12); cy(g, M.metal('#6f7378'), -r - 0.28, 0, 0.7, h + (l === 3 ? 1.6 : 1.1), 0.06, 10); // krosnelė su kaminu
  };
  const pool = (g, w, d, h, c, c2, l, q, vidus) => {
    const st = M.stone(vidus ? '#d9d6cf' : '#cfc9bd'), e = 0.35, y = Math.min(h, 0.12);
    bx(g, st, -w / 2, 0, -d / 2, w / 2, y, -d / 2 + e); bx(g, st, -w / 2, 0, d / 2 - e, w / 2, y, d / 2); bx(g, st, -w / 2, 0, -d / 2 + e, -w / 2 + e, y, d / 2 - e); bx(g, st, w / 2 - e, 0, -d / 2 + e, w / 2, y, d / 2 - e);
    bx(g, M.gloss(lighten(c, -0.25)), -w / 2 + e, 0, -d / 2 + e, w / 2 - e, 0.02, d / 2 - e);
    bx(g, M.water(c), -w / 2 + e, 0.03, -d / 2 + e, w / 2 - e, y - 0.04, d / 2 - e);
    const lx = w / 2 - e - 0.5; [-0.25, 0.25].forEach((o) => { cy(g, M.metal(), lx + o, -d / 2 + e - 0.06, 0, 0.95, 0.02, 8); cyH(g, M.metal(), lx + o, 0.95, -d / 2 + e + 0.12, 0.4, 0.02, 'z', 8); }); // kopėtėlės
    if (l >= 2) for (let i = 0; i < 3; i++) bx(g, M.gloss(lighten(c, 0.35)), -w / 2 + e, 0.02, d / 2 - e - 0.35 * (i + 1), -w / 2 + e + 1.4 - i * 0.35, y - 0.05, d / 2 - e - 0.35 * i); // laiptai kampe
    if (l === 3) { const n = q === 'low' ? 2 : 4; for (let i = 0; i < n; i++) sph(g, M.glow('#dff6ff', 2.5), -w / 2 + e + ((w - 2 * e) * (i + 0.5)) / n, 0.05, -d / 2 + e + 0.03, 0.05, 8); cyH(g, M.fabric('#3b6ea5'), 0, y + 0.16, d / 2 - 0.2, w - 0.6, 0.16, 'x', seg(q)); } // povandeninis apšvietimas, uždangalo ritė
    if (vidus && l >= 2) { for (let i = 0; i < 2; i++) { const x = -w / 2 + 0.2 + i * 0.75; bx(g, M.wood('#b98452'), x, y, -d / 2 + 0.05, x + 0.6, y + 0.3, -d / 2 + 0.3); bx(g, M.fabric('#f1efe9'), x, y + 0.3, -d / 2 + 0.05, x + 0.6, y + 0.36, -d / 2 + 0.3); } }
  };
  B['baseinas-lauko'] = (g, w, d, h, c, c2, l, q) => pool(g, w, d, h, c, c2, l, q, false);
  B['baseinas-vidaus'] = (g, w, d, h, c, c2, l, q) => pool(g, w, d, h, c, c2, l, q, true);
  /* Židinių pakura – tamsi plokštuma korpuso priekyje; liepsna, malkos ir stiklas – prieš ją (korpusas pilnaviduris, viduje nesimatytų). */
  B['zidinys-malkinis'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.stone(c), oh = Math.min(0.75, h * 0.3), oy = 0.35, f = d / 2 - 0.02;
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h, f);
    bx(g, M.stone(lighten(c, -0.18)), -w / 2 - 0.06, 0, f, w / 2 + 0.06, 0.08, d / 2 + 0.35); // pakuros priekis
    bx(g, M.dark(), -w * 0.33, oy, f, w * 0.33, oy + oh, f + 0.008);
    for (let i = 0; i < 2; i++) cyH(g, M.wood('#5a3d28'), -w * 0.08 + i * w * 0.14, oy + 0.035, f + 0.035, w * 0.3, 0.03, 'x', 8);
    fire(g, 0, oy + 0.05, f + 0.03, w * 0.42, oh * 0.62, q, true);
    bx(g, M.glass(), -w * 0.33, oy, f + 0.066, w * 0.33, oy + oh, f + 0.072);
    bx(g, M.metal('#2a2b2d'), -w * 0.35, oy - 0.03, f, w * 0.35, oy, f + 0.075); bx(g, M.metal('#2a2b2d'), -w * 0.35, oy + oh, f, w * 0.35, oy + oh + 0.03, f + 0.075);
    [-1, 1].forEach((sx) => bx(g, M.metal('#2a2b2d'), sx * w * 0.34 - 0.012, oy, f, sx * w * 0.34 + 0.012, oy + oh, f + 0.075));
    if (l >= 2) bx(g, M.wood('#6e4a32'), -w / 2 - 0.04, oy + oh + 0.25, f, w / 2 + 0.04, oy + oh + 0.32, d / 2 + 0.16); // atbraila
    if (l === 3) { bx(g, M.dark(), -w / 2 + 0.05, 0.12, f, -w * 0.37, oy + oh, f + 0.006); for (let i = 0; i < (q === 'low' ? 3 : 8); i++) cyH(g, M.wood(i % 2 ? '#8a6240' : '#a67c52'), -w / 2 + 0.085 + (i % 2) * 0.045, 0.16 + Math.floor(i / 2) * 0.085, f + 0.02, 0.03, 0.036, 'z', 8); } // malkų niša
  };
  B['zidinys-dujinis'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.stone(c), oy = 0.4, oh = l === 3 ? 0.6 : 0.45, ow = w * (l === 1 ? 0.3 : 0.42), f = d / 2 - 0.02;
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h, f);
    bx(g, M.dark(), -ow, oy, f, ow, oy + oh, f + 0.008);
    bx(g, M.stone('#d9d5cc'), -ow + 0.03, oy, f + 0.008, ow - 0.03, oy + 0.04, f + 0.05);
    fire(g, 0, oy + 0.04, f + 0.03, ow * 1.7, oh * 0.55, q === 'low' ? 'medium' : 'high', true);
    bx(g, M.glass(), -ow, oy, f + 0.056, ow, oy + oh, f + 0.062);
    if (l >= 2) { bx(g, M.metal('#2a2b2d'), -ow - 0.02, oy - 0.02, f, ow + 0.02, oy, f + 0.065); bx(g, M.metal('#2a2b2d'), -ow - 0.02, oy + oh, f, ow + 0.02, oy + oh + 0.02, f + 0.065); }
    if (l === 3) bx(g, M.dark(), -w * 0.3, oy + oh + 0.35, f, w * 0.3, oy + oh + 0.35 + w * 0.34, f + 0.015); // TV niša virš židinio
  };
  B['zidinys-bio'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c), f = d / 2 - 0.06;
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h, f); bx(g, m, -w / 2, 0, f, w / 2, 0.07, d / 2); bx(g, m, -w / 2, h - 0.07, f, w / 2, h, d / 2); [-1, 1].forEach((sx) => bx(g, m, sx * (w / 2 - 0.035) - 0.035, 0.07, f, sx * (w / 2 - 0.035) + 0.035, h - 0.07, d / 2)); // rėmas aplink nišą
    bx(g, M.dark(), -w / 2 + 0.07, 0.07, f, w / 2 - 0.07, h - 0.07, f + 0.006);
    bx(g, M.metal(), -w * 0.3, 0.07, f + 0.006, w * 0.3, 0.11, d / 2 - 0.008);
    fire(g, 0, 0.11, f + 0.03, w * 0.52, (h - 0.22) * 0.8, q, true);
    if (l >= 2) bx(g, M.glass(), -w / 2 + 0.07, 0.07, d / 2 - 0.006, w / 2 - 0.07, h - 0.07, d / 2);
    if (l === 3) { const n = q === 'low' ? 3 : 7; for (let i = 0; i < n; i++) sph(g, M.stone('#e9e6df'), -w * 0.4 + (w * 0.8 * i) / (n - 1), 0.095, f + 0.03, 0.024, 8); }
  };
  B['zidinys-elektrinis'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.paint(c), -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.01);
    bx(g, M.dark(), -w / 2 + 0.05, 0.05, d / 2 - 0.012, w / 2 - 0.05, h - 0.05, d / 2 - 0.004);
    bx(g, M.glow('#ff8a2a', 1.4), -w / 2 + 0.09, 0.08, d / 2 - 0.004, w / 2 - 0.09, 0.14, d / 2 - 0.001);
    const n = q === 'low' ? 5 : 11; for (let i = 0; i < n; i++) { const x = -w / 2 + 0.12 + ((w - 0.24) * i) / (n - 1), k = 0.5 + 0.5 * Math.abs(Math.sin(i * 1.7)); bx(g, M.glow(i % 2 ? '#ffb347' : '#ff6a1a', 2), x - 0.03, 0.14, d / 2 - 0.004, x + 0.03, 0.14 + (h - 0.26) * k * (0.5 + l * 0.15), d / 2 - 0.001); }
    if (l === 3) bx(g, M.glow('#7fb8ff', 1), -w / 2 + 0.05, 0.02, d / 2 - 0.004, w / 2 - 0.05, 0.035, d / 2);
  };
  B['krosnele-malkine'] = (g, w, d, h, c, c2, l, q) => {
    const m = mat(c, { roughness: 0.5, metalness: 0.35 }), S = seg(q);
    if (l === 1) bx(g, m, -w / 2, 0.14, -d / 2, w / 2, h, d / 2); else cy(g, m, 0, 0, 0.14, h, Math.min(w, d) / 2, S);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cy(g, M.dark(), a * w * 0.32, b * d * 0.32, 0, 0.14, 0.02, 6));
    const r = Math.min(w, d) / 2;
    bx(g, M.dark(), -w * 0.3, h * 0.38, r - 0.02, w * 0.3, h * 0.78, r + 0.012); bx(g, M.glow('#ff8a2a', 1.8), -w * 0.24, h * 0.42, r + 0.012, w * 0.24, h * 0.72, r + 0.016); bx(g, M.glass(), -w * 0.26, h * 0.4, r + 0.016, w * 0.26, h * 0.76, r + 0.02);
    cy(g, M.metal('#2a2b2d'), 0, -d * 0.15, h, 2.5, 0.075, 12);
    if (l === 3) { bx(g, M.stone('#8d928f'), -w / 2 - 0.04, 0, -d / 2 - 0.04, w / 2 + 0.04, 0.03, d / 2 + 0.3); bx(g, M.dark(), -w * 0.3, 0.16, r - 0.02, w * 0.3, h * 0.32, r + 0.01); } // grindų apsauga, malkų skyrius
  };
  const seat = (g, m, x, z, s) => { bx(g, m, x - 0.32 * s, 0, z - 0.4, x + 0.32 * s, 0.42, z + 0.4); bx(g, m, x - 0.32 * s, 0.42, z + 0.22, x + 0.32 * s, 1.02, z + 0.4); bx(g, m, x - 0.36 * s, 0, z - 0.4, x - 0.32 * s, 0.6, z + 0.4); bx(g, m, x + 0.32 * s, 0, z - 0.4, x + 0.36 * s, 0.6, z + 0.4); };
  B['namu-kinas'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.fabric(c), n = Math.max(2, Math.min(4, Math.floor(w / 0.95)));
    bx(g, M.dark(), -w * 0.42, 0.75, -d / 2 + 0.02, w * 0.42, 0.75 + w * 0.84 * 0.5, -d / 2 + 0.05); // ekranas
    bx(g, M.glow('#3b4a66', 0.9), -w * 0.42 + 0.03, 0.78, -d / 2 + 0.05, w * 0.42 - 0.03, 0.72 + w * 0.84 * 0.5, -d / 2 + 0.055);
    bx(g, M.paint('#e8e8e4'), -0.17, h - 0.2, d * 0.1, 0.17, h - 0.08, d * 0.1 + 0.3); cyH(g, M.dark(), 0, h - 0.14, d * 0.1 - 0.02, 0.06, 0.04, 'z', 10); cy(g, M.metal(), 0, d * 0.1 + 0.15, h - 0.08, h, 0.015, 6); // projektorius
    const rows = l === 1 ? 1 : 2;
    for (let r = 0; r < rows; r++) { const z = d / 2 - 0.55 - (rows - 1 - r) * 1.25, y = r === 1 ? 0.22 : 0; if (y) bx(g, M.fabric('#2a2b2e'), -w / 2 + 0.05, 0, z - 0.6, w / 2 - 0.05, y, d / 2 - 0.02); const gg = new (T3().Group)(); gg.position.y = y; g.add(gg); for (let i = 0; i < n; i++) seat(gg, m, -((n - 1) * 0.78) / 2 + i * 0.78, z, 1); }
    if (l >= 2) [-1, 1].forEach((s) => { bx(g, M.dark(), s * (w * 0.42 + 0.14) - 0.11, 0, -d / 2 + 0.05, s * (w * 0.42 + 0.14) + 0.11, 1.1, -d / 2 + 0.33); }); // priekinės kolonėlės
    if (l === 3) { bx(g, M.dark(), -0.5, 0, -d / 2 + 0.05, 0.5, 0.45, -d / 2 + 0.5); const k = q === 'low' ? 2 : 4; for (let i = 0; i < k; i++) [-1, 1].forEach((s) => bx(g, M.fabric(lighten(c, -0.3)), s * (w / 2 - 0.03), 0.6, -d / 2 + 0.4 + ((d - 0.8) * i) / k, s * (w / 2), 2.0, -d / 2 + 0.4 + ((d - 0.8) * (i + 0.7)) / k)); bx(g, M.glow('#6a4cff', 0.8), -w / 2 + 0.05, 0.01, d / 2 - 0.04, w / 2 - 0.05, 0.03, d / 2 - 0.02); } // žemų dažnių kolonėlė, akustinės plokštės, LED
  };
  B['sporto-sale'] = (g, w, d, h, c, c2, l, q) => {
    const a = M.paint(c2 || '#c4443b'), k = M.dark(), st = M.metal('#3a3d41');
    bx(g, M.fabric(c), -w / 2, 0, -d / 2, w / 2, 0.02, d / 2); // guminė danga
    { const x = -w / 2 + 0.55, z = -d / 2 + 1.1; bx(g, k, x - 0.38, 0.02, z - 0.85, x + 0.38, 0.2, z + 0.85); bx(g, a, x - 0.38, 0.2, z - 0.85, x + 0.38, 0.215, z + 0.85); [-0.36, 0.36].forEach((o) => bx(g, st, x + o - 0.02, 0.2, z - 0.85, x + o + 0.02, 1.25, z - 0.8)); bx(g, k, x - 0.38, 1.15, z - 0.9, x + 0.38, 1.4, z - 0.78); } // bėgimo takelis
    { const x = w / 2 - 0.85, z = -d / 2 + 0.75; [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].forEach(([p, r]) => bx(g, st, x + p - 0.03, 0.02, z + r - 0.03, x + p + 0.03, Math.min(h, 2.2), z + r + 0.03)); bx(g, st, x - 0.63, Math.min(h, 2.2) - 0.06, z - 0.53, x + 0.63, Math.min(h, 2.2), z - 0.47); cyH(g, M.metal(), x, 1.45, z + 0.5, 1.9, 0.015, 'x', 8); [-0.85, 0.85].forEach((o) => { cyH(g, k, x + o, 1.45, z + 0.5, 0.05, 0.22, 'x', seg(q)); cyH(g, a, x + o * 0.92, 1.45, z + 0.5, 0.03, 0.18, 'x', seg(q)); }); bx(g, k, x - 0.15, 0.02, z + 0.2, x + 0.15, 0.45, z + 1.4); bx(g, a, x - 0.15, 0.45, z + 0.2, x + 0.15, 0.5, z + 1.4); } // jėgos stovas, štanga, suolas
    if (l >= 2) { bx(g, mat('#dfe8ec', { roughness: 0.05, metalness: 0.9 }), -w * 0.3, 0.3, -d / 2 + 0.005, w * 0.3, 2.0, -d / 2 + 0.02); const x = -w / 2 + 0.25, z = d / 2 - 0.9; bx(g, st, x - 0.2, 0.02, z - 0.7, x + 0.2, 0.9, z + 0.7); const n = q === 'low' ? 3 : 5; for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const zz = z - 0.55 + (1.1 * i) / (n - 1), y = 0.42 + r * 0.42; cyH(g, r ? a : k, x, y + 0.08, zz, 0.3, 0.035 + i * 0.006, 'x', 8); } } // veidrodis, hantelių stovas
    if (l === 3) { const x = w / 2 - 0.55, z = d / 2 - 1.0; bx(g, k, x - 0.28, 0.02, z - 0.6, x + 0.28, 0.12, z + 0.6); cy(g, k, x, z - 0.3, 0.12, 0.7, 0.2, seg(q)); bx(g, st, x - 0.03, 0.12, z + 0.3, x + 0.03, 1.2, z + 0.36); bx(g, a, x - 0.22, 1.15, z + 0.26, x + 0.22, 1.22, z + 0.4); bx(g, k, x - 0.14, 0.75, z - 0.1, x + 0.14, 0.82, z + 0.2); sph(g, a, 0, 0.35, d / 2 - 0.5, 0.33, seg(q)); } // treniruoklis dviratis, kamuolys
  };
  B['biliardo-stalas'] = (g, w, d, h, c, c2, l, q) => {
    const rm = M.wood(c2 || '#b98f5c'), cl = M.fabric(c), e = 0.13;
    bx(g, rm, -w / 2, h - 0.2, -d / 2, w / 2, h, d / 2); bx(g, cl, -w / 2 + e, h - 0.03, -d / 2 + e, w / 2 - e, h + 0.001, d / 2 - e); bx(g, cl, -w / 2 + e - 0.04, h - 0.03, -d / 2 + e - 0.04, w / 2 - e + 0.04, h - 0.012, d / 2 - e + 0.04);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { if (l === 1) bx(g, rm, a * (w / 2 - 0.28) - 0.07, 0, b * (d / 2 - 0.22) - 0.07, a * (w / 2 - 0.28) + 0.07, h - 0.2, b * (d / 2 - 0.22) + 0.07); else cy(g, rm, a * (w / 2 - 0.28), b * (d / 2 - 0.22), 0, h - 0.2, 0.06, 12, 0.11); });
    [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]].forEach(([a, b]) => cy(g, M.dark(), a * (w / 2 - e), b * (d / 2 - e), h - 0.025, h + 0.003, 0.055, 12));
    if (l >= 2) { const cols = ['#f4f1e8', '#e2b93b', '#1f4f8a', '#c4443b', '#5b2a86', '#e0752b', '#1f6b45', '#6e2a23', '#1c1d1f']; const n = q === 'low' ? 4 : 9; for (let i = 0; i < n; i++) sph(g, M.gloss(cols[i]), i ? w * 0.2 + ((i - 1) % 3) * 0.06 : -w * 0.25, h + 0.028, i ? -0.06 + Math.floor((i - 1) / 3) * 0.06 : 0, 0.028, 10); cyH(g, M.wood('#d9b98a'), 0, h + 0.03, d * 0.3, 1.4, 0.012, 'x', 6); }
    if (l === 3) { bx(g, M.metal('#2a2b2d'), -w * 0.35, h + 0.95, -0.14, w * 0.35, h + 1.0, 0.14); for (let i = 0; i < 3; i++) bx(g, M.glow('#fff1cf', 1.6), -w * 0.3 + i * w * 0.24, h + 0.94, -0.1, -w * 0.3 + i * w * 0.24 + w * 0.12, h + 0.95, 0.1); [-1, 1].forEach((s) => cy(g, M.metal(), s * w * 0.3, 0, h + 1.0, h + 1.5, 0.006, 4)); }
  };
  B['vyno-kambarys'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.wood(c), t = 0.03;
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + t); bx(g, m, -w / 2, 0, -d / 2, -w / 2 + t, h, d / 2); bx(g, m, w / 2 - t, 0, -d / 2, w / 2, h, d / 2); bx(g, m, -w / 2, h - t, -d / 2, w / 2, h, d / 2); bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.08, d / 2);
    const rows = q === 'low' ? 5 : 9, cols = q === 'low' ? 5 : Math.max(6, Math.round(w / 0.16));
    for (let r = 0; r < rows; r++) { const y = 0.14 + ((h - 0.3) * r) / rows; bx(g, m, -w / 2 + t, y - 0.012, -d / 2 + t, w / 2 - t, y, d / 2 - 0.06); for (let i = 0; i < cols; i++) { if ((i * 7 + r * 3) % 5 === 0) continue; const x = -w / 2 + 0.1 + ((w - 0.2) * i) / (cols - 1); cyH(g, mat((i + r) % 3 ? '#20351f' : '#3a1a1f', { roughness: 0.25 }), x, y + 0.045, -0.02, d - 0.2, 0.04, 'z', 8); } }
    if (l >= 2) { bx(g, M.glass(), -w / 2 + t, 0.08, d / 2 - 0.02, w / 2 - t, h - t, d / 2 - 0.012); bx(g, M.metal('#2a2b2d'), -0.012, 0.08, d / 2 - 0.022, 0.012, h - t, d / 2); }
    if (l === 3) bx(g, M.glow('#ffd9a0', 1.3), -w / 2 + t, h - t - 0.012, -d / 2 + t, w / 2 - t, h - t, -d / 2 + t + 0.02);
  };
  B['lauko-virtuve'] = (g, w, d, h, c, c2, l, q) => {
    const b = M.stone(c), tp = M.stone(c2 || '#55585c'), ss = M.metal();
    bx(g, b, -w / 2, 0, -d / 2, w / 2, h - 0.05, d / 2); bx(g, tp, -w / 2 - 0.02, h - 0.05, -d / 2 - 0.02, w / 2 + 0.02, h, d / 2 + 0.03);
    const gx = -w * 0.22; bx(g, ss, gx - 0.42, h, -d / 2 + 0.08, gx + 0.42, h + 0.12, d / 2 - 0.08); const T = T3(), lid = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.84, seg(q), 1, false, 0, Math.PI), ss); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.set(gx, h + 0.12, 0); add(g, lid); cyH(g, M.dark(), gx, h + 0.2, d / 2 - 0.03, 0.6, 0.015, 'x', 6); // kepsninė su gaubtu
    for (let i = 0; i < 3; i++) cy(g, M.dark(), gx - 0.25 + i * 0.25, d / 2 + 0.012, h - 0.2, h - 0.14, 0.025, 8).rotation.x = Math.PI / 2;
    bx(g, ss, w * 0.2, h - 0.03, -0.18, w * 0.2 + 0.45, h + 0.002, 0.18); bx(g, M.dark(), w * 0.2 + 0.04, h - 0.02, -0.14, w * 0.2 + 0.41, h + 0.004, 0.14); cy(g, ss, w * 0.2 + 0.22, -0.24, h, h + 0.28, 0.015, 8); // plautuvė
    bx(g, M.dark(), gx - 0.4, 0.1, d / 2, gx + 0.4, h - 0.3, d / 2 + 0.005);
    if (l >= 2) bx(g, ss, w * 0.2, 0.08, d / 2, w * 0.2 + 0.55, h - 0.12, d / 2 + 0.012); // šaldytuvo durys
    if (l === 3) { const px = w / 2 - 0.42; const dome = new T.Mesh(new T.SphereGeometry(0.36, seg(q), 10, 0, Math.PI * 2, 0, Math.PI / 2), M.stone(lighten(c, 0.1))); dome.position.set(px, h, 0); add(g, dome); bx(g, M.dark(), px - 0.15, h, 0.3, px + 0.15, h + 0.18, 0.37); bx(g, M.glow('#ff8a2a', 1.5), px - 0.1, h + 0.01, 0.31, px + 0.1, h + 0.1, 0.372); bx(g, tp, -w / 2, h + 0.18, -d / 2 - 0.3, w * 0.05, h + 0.22, -d / 2 - 0.02); bx(g, b, -w / 2, 0, -d / 2 - 0.06, w * 0.05, h + 0.18, -d / 2); } // picų krosnis, baro lentyna
  };
  B.pergola = (g, w, d, h, c, c2, l, q) => {
    const m = /^#(b|6|a)/i.test(c) ? M.wood(c) : M.paint(c), p = 0.12;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2 - p / 2) - p / 2, 0, b * (d / 2 - p / 2) - p / 2, a * (w / 2 - p / 2) + p / 2, h, b * (d / 2 - p / 2) + p / 2));
    [-1, 1].forEach((s) => { bx(g, m, -w / 2, h - 0.2, s * (d / 2 - p / 2) - p / 2, w / 2, h, s * (d / 2 - p / 2) + p / 2); bx(g, m, s * (w / 2 - p / 2) - p / 2, h - 0.2, -d / 2, s * (w / 2 - p / 2) + p / 2, h, d / 2); });
    const n = q === 'low' ? 6 : l === 1 ? 9 : 16; for (let i = 0; i < n; i++) { const x = -w / 2 + p + ((w - 2 * p) * (i + 0.5)) / n, me = bx(g, m, x - (l === 1 ? 0.03 : 0.09), h - 0.14, -d / 2 + p, x + (l === 1 ? 0.03 : 0.09), h - (l === 1 ? 0.02 : 0.12), d / 2 - p); if (l !== 1) me.rotation.z = 0.5; } // lamelės
    if (l === 3) { const k = q === 'low' ? 5 : 12; for (let i = 0; i < k; i++) bx(g, m, -w / 2 + 0.02, 0.3 + ((h - 0.7) * i) / k, -d / 2 + p, -w / 2 + 0.05, 0.3 + ((h - 0.7) * (i + 0.6)) / k, d / 2 - p); bx(g, M.glow('#ffe2b0', 1.5), -w / 2 + p, h - 0.215, d / 2 - p - 0.02, w / 2 - p, h - 0.2, d / 2 - p); } // šoninė užtvara, LED
  };
  B.lauzaviete = (g, w, d, h, c, c2, l, q) => {
    const r = Math.min(w, d) / 2, T = T3(), S = seg(q) + 4, m = /^#(8a4|1f2|b9b)/i.test(c) ? mat(c, { roughness: 0.6, metalness: 0.5 }) : M.stone(c);
    const ring = new T.Mesh(new T.CylinderGeometry(r, r * (l === 1 ? 1 : 0.86), h, S, 1, true), mat(c, { roughness: m.roughness, metalness: m.metalness, side: T.DoubleSide })); ring.position.y = h / 2; add(g, ring);
    const top = new T.Mesh(new T.RingGeometry(r - 0.08, r + 0.02, S), m); top.rotation.x = -Math.PI / 2; top.position.y = h; add(g, top);
    cy(g, M.stone('#3a3632'), 0, 0, 0, h * 0.45, r - 0.09, S);
    for (let i = 0; i < 4; i++) { const me = cyH(g, M.wood('#5a3d28'), 0, h * 0.55, 0, r * 1.2, 0.045, 'x', 8); me.rotation.y = (i * Math.PI) / 4; me.rotation.z = Math.PI / 2 - 0.35; }
    fire(g, 0, h * 0.5, 0, r * 0.9, h * 1.4, q);
    if (l >= 2) { const nb = l === 3 ? 4 : 2; for (let i = 0; i < nb; i++) { const a = (i * 2 * Math.PI) / nb + 0.6, gg = new T.Group(); gg.position.set(Math.cos(a) * (r + 0.9), 0, Math.sin(a) * (r + 0.9)); gg.rotation.y = -a + Math.PI / 2; g.add(gg); bx(gg, M.wood('#b98452'), -0.6, 0.38, -0.2, 0.6, 0.44, 0.2); bx(gg, M.stone('#8c8579'), -0.55, 0, -0.15, -0.4, 0.38, 0.15); bx(gg, M.stone('#8c8579'), 0.4, 0, -0.15, 0.55, 0.38, 0.15); } } // suolai aplink
  };
  B.siltnamis = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c), gl = M.glass(), e = 0.04, wh = h * 0.68, T = T3();
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2) - e / 2, 0, b * (d / 2) - e / 2, a * (w / 2) + e / 2, wh, b * (d / 2) + e / 2));
    bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.12, -d / 2 + e); bx(g, m, -w / 2, 0, d / 2 - e, w / 2, 0.12, d / 2); bx(g, m, -w / 2, 0, -d / 2, -w / 2 + e, 0.12, d / 2); bx(g, m, w / 2 - e, 0, -d / 2, w / 2, 0.12, d / 2);
    [-1, 1].forEach((s) => { bx(g, gl, s * w / 2 - 0.005, 0.12, -d / 2, s * w / 2 + 0.005, wh, d / 2); bx(g, m, s * w / 2 - e / 2, wh - e, -d / 2, s * w / 2 + e / 2, wh, d / 2); });
    bx(g, gl, -w / 2, 0.12, -d / 2 - 0.005, w / 2, wh, -d / 2 + 0.005); bx(g, gl, -w / 2, 0.12, d / 2 - 0.005, -0.4, wh, d / 2 + 0.005); bx(g, gl, 0.4, 0.12, d / 2 - 0.005, w / 2, wh, d / 2 + 0.005);
    bx(g, m, -0.42, 0, d / 2 - e / 2, -0.38, wh, d / 2 + e / 2); bx(g, m, 0.38, 0, d / 2 - e / 2, 0.42, wh, d / 2 + e / 2);
    const sl = Math.hypot(w / 2, h - wh), an = Math.atan2(h - wh, w / 2);
    [-1, 1].forEach((s) => { const r = new T.Mesh(new T.BoxGeometry(sl, 0.012, d), gl); r.position.set(s * w / 4, (h + wh) / 2, 0); r.rotation.z = -s * an; add(g, r); });
    bx(g, m, -e / 2, h - e, -d / 2, e / 2, h, d / 2);
    const n = q === 'low' ? 2 : Math.max(3, Math.round(d / 0.7)); for (let i = 0; i <= n; i++) { const z = -d / 2 + (d * i) / n; [-1, 1].forEach((s) => { const r = new T.Mesh(new T.BoxGeometry(sl, e, e), m); r.position.set(s * w / 4, (h + wh) / 2, z); r.rotation.z = -s * an; add(g, r); bx(g, m, s * w / 2 - e / 2, 0.12, z - e / 2, s * w / 2 + e / 2, wh, z + e / 2); }); }
    if (l >= 2) [-1, 1].forEach((s) => { bx(g, M.wood('#8a6240'), s * (w / 2 - 0.5) - 0.38, 0, -d / 2 + 0.15, s * (w / 2 - 0.5) + 0.38, 0.3, d / 2 - 0.5); bx(g, M.stone('#3b2c22'), s * (w / 2 - 0.5) - 0.34, 0.3, -d / 2 + 0.19, s * (w / 2 - 0.5) + 0.34, 0.32, d / 2 - 0.54); const k = q === 'low' ? 3 : 6; for (let i = 0; i < k; i++) sph(g, M.fabric(i % 2 ? '#3f8a3a' : '#5aa845'), s * (w / 2 - 0.5), 0.44, -d / 2 + 0.45 + ((d - 1.2) * i) / (k - 1), 0.16, 8); });
    if (l === 3) bx(g, gl, -w * 0.2, h * 0.86, -d * 0.2, -w * 0.02, h * 0.9, d * 0.2).rotation.z = an + 0.5; // atidarytas stoglangis
  };
  B['zaidimu-aikstele'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.wood(c), a = M.paint(c2 || '#4e9a55'), T = T3(), tx = -w / 2 + 0.8, tz = -d / 2 + 0.8, ph = 1.3;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([p, r]) => bx(g, m, tx + p * 0.6 - 0.045, 0, tz + r * 0.6 - 0.045, tx + p * 0.6 + 0.045, h - 0.5, tz + r * 0.6 + 0.045));
    bx(g, m, tx - 0.65, ph - 0.06, tz - 0.65, tx + 0.65, ph, tz + 0.65);
    [[0, -1], [-1, 0]].forEach(([p, r]) => { bx(g, m, tx + p * 0.62 - (p ? 0.02 : 0.62), ph + 0.3, tz + r * 0.62 - (r ? 0.02 : 0.62), tx + p * 0.62 + (p ? 0.02 : 0.62), ph + 0.36, tz + r * 0.62 + (r ? 0.02 : 0.62)); bx(g, m, tx + p * 0.62 - (p ? 0.02 : 0.62), ph + 0.62, tz + r * 0.62 - (r ? 0.02 : 0.62), tx + p * 0.62 + (p ? 0.02 : 0.62), ph + 0.68, tz + r * 0.62 + (r ? 0.02 : 0.62)); });
    const roof = new T.Mesh(new T.ConeGeometry(1.05, 0.6, 4), a); roof.position.set(tx, h - 0.2, tz); roof.rotation.y = Math.PI / 4; add(g, roof);
    const sl = new T.Mesh(new T.BoxGeometry(0.5, 0.04, 2.2), a); sl.position.set(tx, ph / 2, tz + 0.65 + 0.95); sl.rotation.x = Math.atan2(ph, 1.9); add(g, sl); // čiuožykla
    [-1, 1].forEach((s) => { const e = new T.Mesh(new T.BoxGeometry(0.03, 0.14, 2.2), a); e.position.set(tx + s * 0.26, ph / 2 + 0.07, tz + 0.65 + 0.95); e.rotation.x = Math.atan2(ph, 1.9); add(g, e); });
    for (let i = 0; i < 5; i++) bx(g, m, tx - 0.95 - 0.02, 0.2 + i * 0.24, tz - 0.3, tx - 0.65, 0.24 + i * 0.24, tz + 0.3); // kopėčios
    const sx0 = tx + 0.65, sx1 = w / 2 - 0.15, by = h - 0.6; bx(g, m, sx0, by - 0.05, tz - 0.05, sx1, by + 0.05, tz + 0.05);
    [-1, 1].forEach((s) => { const lg = new T.Mesh(new T.BoxGeometry(0.08, by + 0.1, 0.08), m); lg.position.set(sx1, by / 2, tz + s * 0.45); lg.rotation.x = -s * 0.3; add(g, lg); });
    const ns = l === 1 ? 1 : 2; for (let i = 0; i < ns; i++) { const x = sx0 + ((sx1 - sx0) * (i + 0.5)) / ns; [-0.18, 0.18].forEach((o) => cy(g, M.metal('#8d9196'), x + o, tz, 0.5, by, 0.008, 4)); bx(g, a, x - 0.22, 0.46, tz - 0.08, x + 0.22, 0.5, tz + 0.08); } // sūpynės
    if (l === 3) { bx(g, m, w / 2 - 1.5, 0, d / 2 - 1.5, w / 2 - 0.1, 0.25, d / 2 - 0.1); bx(g, M.stone('#e3cf9d'), w / 2 - 1.42, 0.02, d / 2 - 1.42, w / 2 - 0.18, 0.2, d / 2 - 0.18); const net = new T.Mesh(new T.BoxGeometry(0.03, 1.5, 1.1), M.fabric('#d9a441')); net.position.set(tx + 0.72, 0.68, tz); net.rotation.z = -0.22; add(g, net); } // smėlio dėžė, laipiojimo sienelė
  };
  B['ev-ikrovimo-stotele'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.paint(c), -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02); bx(g, M.dark(), -w / 2 + 0.03, h * 0.3, d / 2 - 0.02, w / 2 - 0.03, h - 0.03, d / 2);
    const T = T3(), led = new T.Mesh(new T.TorusGeometry(w * 0.2, 0.008, 6, seg(q)), M.glow(l === 1 ? '#39d98a' : '#37b6ff', 2)); led.position.set(0, h * 0.68, d / 2 + 0.002); add(g, led);
    cy(g, M.dark(), 0, d / 2 - 0.01, h * 0.08, h * 0.2, 0.035, 10).rotation.x = 0.4;
    const cab = new T.Mesh(new T.TorusGeometry(0.16, 0.012, 6, seg(q)), M.dark()); cab.position.set(w / 2 + 0.03, h * 0.35, 0); cab.rotation.y = Math.PI / 2; add(g, cab); // kabelio kilpa
    if (l >= 2) bx(g, M.glow('#9fe8ff', 0.8), -w * 0.25, h * 0.82, d / 2, w * 0.25, h * 0.9, d / 2 + 0.002); // ekranas
    if (l === 3) bx(g, M.metal(), -w / 2 - 0.02, -0.02, -d / 2, w / 2 + 0.02, 0, d / 2 - 0.01);
  };
  B['saules-elektrine'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), cols = 6, rows = 2, an = 0.52, len = d / Math.cos(an) * 0.96, fr = M.metal(c2 || '#b9bdc2'), gg = new T.Group();
    gg.position.set(0, Math.min(h, 0.5 + (len / 2) * Math.sin(an)), 0); gg.rotation.x = an; g.add(gg);
    const pw = w / cols, pl = len / rows;
    for (let i = 0; i < cols; i++) for (let r = 0; r < rows; r++) { const x = -w / 2 + pw * (i + 0.5), z = -len / 2 + pl * (r + 0.5); bx(gg, fr, x - pw / 2 + 0.01, -0.02, z - pl / 2 + 0.01, x + pw / 2 - 0.01, 0.015, z + pl / 2 - 0.01); bx(gg, mat(c, { roughness: 0.12, metalness: 0.4 }), x - pw / 2 + 0.03, 0.015, z - pl / 2 + 0.03, x + pw / 2 - 0.03, 0.02, z + pl / 2 - 0.03); if (q !== 'low' && l >= 2) for (let k = 1; k < 3; k++) bx(gg, mat('#c9ced6', { roughness: 0.3, metalness: 0.8 }), x - pw / 2 + 0.03, 0.02, z - pl / 2 + (pl * k) / 3, x + pw / 2 - 0.03, 0.0215, z - pl / 2 + (pl * k) / 3 + 0.004); }
    const n = q === 'low' ? 2 : 4; for (let i = 0; i < n; i++) { const x = -w / 2 + 0.3 + ((w - 0.6) * i) / (n - 1); bx(g, fr, x - 0.03, 0, -d / 2 + 0.3, x + 0.03, 0.5 + 0.3 * Math.tan(an) * 0.2, -d / 2 + 0.36); bx(g, fr, x - 0.03, 0, d / 2 - 0.5, x + 0.03, Math.min(h, 0.5 + (d - 0.8) * Math.tan(an)) - 0.1, d / 2 - 0.44); }
    if (l === 3) { bx(g, M.paint('#e8e8e4'), w / 2 - 0.5, 0.5, d / 2 - 0.44, w / 2 - 0.1, 1.1, d / 2 - 0.3); bx(g, M.glow('#39d98a', 1.5), w / 2 - 0.4, 0.95, d / 2 - 0.3, w / 2 - 0.3, 0.98, d / 2 - 0.298); } // keitiklis
  };
  B['energijos-kaupiklis'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.paint(c), -w / 2, 0.05, -d / 2, w / 2, h, d / 2); bx(g, M.dark(), -w / 2 + 0.04, 0, -d / 2 + 0.02, w / 2 - 0.04, 0.05, d / 2 - 0.02);
    bx(g, M.glow('#39d98a', 1.8), -w * 0.3, h * 0.72, d / 2, -w * 0.3 + 0.015, h * (0.72 + 0.05 * l), d / 2 + 0.002);
    if (l >= 2) bx(g, M.paint(lighten(c, -0.12)), -w / 2, h * 0.3, d / 2, w / 2, h * 0.305, d / 2 + 0.002);
    if (l === 3) bx(g, M.paint(c), -w / 2, 0.05, -d / 2 + 0.01, w / 2, h * 0.5, d / 2 + 0.06); // papildomas modulis
  };
  B['silumos-siurblys'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), S = seg(q) + 8;
    bx(g, M.paint(c), -w / 2, 0.12, -d / 2, w / 2, h, d / 2); [-1, 1].forEach((s) => bx(g, M.dark(), s * (w / 2 - 0.12) - 0.06, 0, -d / 2 + 0.04, s * (w / 2 - 0.12) + 0.06, 0.12, d / 2 - 0.04));
    const nf = l === 3 ? 2 : 1, r = Math.min((h - 0.2) / (nf * 2) - 0.03, w * 0.3);
    for (let i = 0; i < nf; i++) { const y = 0.12 + ((h - 0.12) * (i + 0.5)) / nf, x = -w * 0.12; const dk = new T.Mesh(new T.CircleGeometry(r, S), M.dark()); dk.position.set(x, y, d / 2 + 0.002); add(g, dk); const rg = new T.Mesh(new T.TorusGeometry(r, 0.012, 6, S), M.paint(lighten(c, -0.2))); rg.position.set(x, y, d / 2 + 0.006); add(g, rg); const nb = q === 'low' ? 0 : 5; for (let k = 0; k < nb; k++) { const b = bx(g, M.paint('#3a3d41'), x - 0.02, y, d / 2 + 0.004, x + 0.02, y + r * 0.9, d / 2 + 0.008); b.geometry.translate(0, r * 0.45 - 0, 0); b.position.set(x, y, d / 2 + 0.006); b.rotation.z = (k * 2 * Math.PI) / nb; } }
    if (l >= 2) bx(g, M.glow('#9fe8ff', 0.7), w * 0.3, h - 0.16, d / 2, w * 0.42, h - 0.1, d / 2 + 0.002);
  };
  B.rekuperatorius = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.paint(c), -w / 2, 0, -d / 2, w / 2, h - 0.12, d / 2); bx(g, M.paint(lighten(c, -0.1)), -w / 2 + 0.03, 0.03, d / 2, w / 2 - 0.03, h - 0.15, d / 2 + 0.006);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cy(g, M.metal('#a7abb0'), a * w * 0.25, b * d * 0.22, h - 0.12, h + 0.25, Math.min(w, d) * 0.14, seg(q)));
    if (l >= 2) bx(g, M.glow('#9fe8ff', 0.8), -0.07, h * 0.55, d / 2 + 0.006, 0.07, h * 0.55 + 0.09, d / 2 + 0.008);
    if (l === 3) bx(g, M.metal(), -w / 2, -0.03, -d / 2, w / 2, 0, d / 2);
  };
  B.kondicionierius = (g, w, d, h, c, c2, l, q) => {
    const hh = l === 3 ? h * 0.85 : h;
    bx(g, M.gloss(c), -w / 2, hh * 0.18, -d / 2, w / 2, hh, d / 2 - 0.02); bx(g, M.gloss(c), -w / 2, hh * 0.3, d / 2 - 0.02, w / 2, hh, d / 2);
    bx(g, M.dark(), -w / 2 + 0.03, hh * 0.18, d * 0.05, w / 2 - 0.03, hh * 0.3, d / 2 - 0.005).rotation.x = 0.35; // žaliuzė
    if (q !== 'low') for (let i = 0; i < 3; i++) bx(g, M.gloss(lighten(c, -0.08)), -w / 2 + 0.03, hh * (0.86 + i * 0.03), -d / 2 + 0.02, w / 2 - 0.03, hh * (0.87 + i * 0.03), d / 2 - 0.03);
    if (l >= 2) bx(g, M.glow('#9fe8ff', 1.2), w / 2 - 0.16, hh * 0.5, d / 2, w / 2 - 0.06, hh * 0.58, d / 2 + 0.002);
  };
  B['ismanieji-namai'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.gloss(c), -w / 2, 0, -d / 2, w / 2, h, d / 2); bx(g, M.dark(), -w / 2 + 0.008, 0.008, d / 2, w / 2 - 0.008, h - 0.008, d / 2 + 0.002);
    const n = l + 1; for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const cw = (w - 0.03) / n; bx(g, M.glow(['#37b6ff', '#39d98a', '#ffb347', '#ff6a8a'][(i + r) % 4], 1.1), -w / 2 + 0.015 + cw * i + 0.004, 0.015 + r * (h - 0.03) / 2 + 0.004, d / 2 + 0.002, -w / 2 + 0.015 + cw * (i + 1) - 0.004, 0.015 + (r + 1) * (h - 0.03) / 2 - 0.004, d / 2 + 0.004); }
  };
  B['apsauga-kameros'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c);
    if (l === 3) { cy(g, m, 0, 0, h - 0.03, h, w * 0.55, seg(q)); sph(g, mat('#101114', { roughness: 0.1, metalness: 0.3 }), 0, h - 0.03, 0, w * 0.45, seg(q)); bx(g, m, -w * 0.6, h - 0.005, -w * 0.6, w * 0.6, h, w * 0.6); sph(g, M.glow('#ff3b30', 2), w * 0.3, h - 0.06, w * 0.3, 0.006, 6); cy(g, M.dark(), 0, 0, h - 0.035, h - 0.03, w * 0.56, seg(q)); return; } // kupolinė kamera
    bx(g, m, -0.03, h - 0.07, -d / 2, 0.03, h, -d / 2 + 0.015); cy(g, m, 0, -d / 2 + 0.03, h - 0.06, h - 0.02, 0.012, 6);
    const b = cyH(g, m, 0, h - 0.05, 0.02, d * 0.75, w * 0.36, 'z', seg(q)); b.rotation.x = Math.PI / 2 + 0.22;
    const ln = cyH(g, M.dark(), 0, h - 0.073, d * 0.38, 0.012, w * 0.26, 'z', seg(q)); ln.rotation.x = Math.PI / 2 + 0.22;
    if (l >= 2) sph(g, M.glow('#ff3b30', 2), w * 0.2, h - 0.06, d * 0.36, 0.006, 6);
  };
  B['dulkiu-siurblys-centrinis'] = (g, w, d, h, c, c2, l, q) => {
    const r = Math.min(w, d) / 2, S = seg(q);
    cy(g, M.paint(c), 0, 0, h * 0.42, h, r, S); cy(g, M.paint(lighten(c, -0.25)), 0, 0, h * 0.08, h * 0.42, r * 0.97, S); cy(g, M.dark(), 0, 0, h * 0.4, h * 0.44, r * 1.02, S);
    cyH(g, M.dark(), -r, h * 0.8, 0, 0.12, 0.03, 'x', 8); bx(g, M.metal(), -0.04, h * 0.3, -d / 2 - 0.01, 0.04, h * 0.9, -d / 2 + 0.02);
    if (l >= 2) bx(g, M.glow('#39d98a', 1.2), -0.04, h * 0.6, r - 0.002, 0.04, h * 0.64, r + 0.004);
    if (l === 3) { const T = T3(), hz = new T.Mesh(new T.TorusGeometry(r * 0.8, 0.02, 6, S), M.fabric('#6e7074')); hz.position.set(r + 0.06, h * 0.6, 0); hz.rotation.y = Math.PI / 2; add(g, hz); } // žarna
  };
  B['vandens-filtras'] = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q), r = w * 0.36;
    cy(g, M.gloss(c), -w * 0.12, -d * 0.2, 0, h * 0.86, r, S); sph(g, M.gloss(c), -w * 0.12, h * 0.86, -d * 0.2, r, S);
    bx(g, M.dark(), -w * 0.12 - 0.09, h * 0.92, -d * 0.2 - 0.07, -w * 0.12 + 0.09, h, -d * 0.2 + 0.07); if (l >= 2) bx(g, M.glow('#9fe8ff', 1), -w * 0.12 - 0.05, h * 0.94, -d * 0.2 + 0.07, -w * 0.12 + 0.05, h * 0.98, -d * 0.2 + 0.073);
    bx(g, M.paint('#e8e8e4'), w * 0.02, 0, d * 0.02, w / 2, h * 0.6, d / 2); bx(g, M.dark(), w * 0.02, h * 0.6, d * 0.02, w / 2, h * 0.62, d / 2); // druskos talpa
    if (l === 3) for (let i = 0; i < 3; i++) cy(g, M.gloss('#2f6c96'), -w / 2 + 0.06 + i * 0.1, d / 2 - 0.06, h * 0.25, h * 0.55, 0.04, 10); // papildomi filtrai
  };
  B['garazo-vartai'] = (g, w, d, h, c, c2, l, q) => {
    const n = l === 1 ? 4 : 5, ph = h / n, m = /^#(b07|5f3)/i.test(c) ? M.wood(c) : M.paint(c);
    for (let i = 0; i < n; i++) { bx(g, m, -w / 2, i * ph + 0.006, -d / 2, w / 2, (i + 1) * ph - 0.006, d / 2); if (q !== 'low' && l >= 2) bx(g, M.paint(lighten(c, -0.12)), -w / 2 + 0.02, i * ph + ph * 0.48, d / 2, w / 2 - 0.02, i * ph + ph * 0.52, d / 2 + 0.003); }
    if (l >= 2) { const k = 4, y = (n - 2) * ph; for (let i = 0; i < k; i++) { const x = -w / 2 + (w * (i + 0.5)) / k; bx(g, M.dark(), x - 0.2, y + ph * 0.25, d / 2, x + 0.2, y + ph * 0.75, d / 2 + 0.004); bx(g, M.glass(), x - 0.18, y + ph * 0.29, d / 2 + 0.004, x + 0.18, y + ph * 0.71, d / 2 + 0.006); } } // langeliai
    [-1, 1].forEach((s) => bx(g, M.metal(), s * (w / 2 + 0.02) - 0.02, 0, -d / 2 - 0.04, s * (w / 2 + 0.02) + 0.02, h, -d / 2));
    if (l === 3) { bx(g, M.metal(), -0.03, h - 0.02, -d / 2 - 2.2, 0.03, h + 0.02, -d / 2); bx(g, M.paint('#e8e8e4'), -0.18, h - 0.12, -d / 2 - 2.5, 0.18, h + 0.04, -d / 2 - 2.2); } // pavara
  };
  B['namu-liftas'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.metal(c), e = 0.06;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2 - e / 2) - e / 2, 0, b * (d / 2 - e / 2) - e / 2, a * (w / 2 - e / 2) + e / 2, h, b * (d / 2 - e / 2) + e / 2));
    bx(g, m, -w / 2, h - e, -d / 2, w / 2, h, d / 2); bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.04, d / 2);
    [-1, 1].forEach((s) => bx(g, M.glass(), s * (w / 2 - 0.01) - 0.005, 0.04, -d / 2 + e, s * (w / 2 - 0.01) + 0.005, h - e, d / 2 - e)); bx(g, l === 1 ? M.paint(lighten(c, 0.3)) : M.glass(), -w / 2 + e, 0.04, -d / 2, w / 2 - e, h - e, -d / 2 + 0.01);
    bx(g, M.glass(), -w / 2 + e, 0.04, d / 2 - 0.02, -0.01, h - e - 0.25, d / 2 - 0.012); bx(g, M.glass(), 0.01, 0.04, d / 2 - 0.02, w / 2 - e, h - e - 0.25, d / 2 - 0.012); bx(g, m, -0.012, 0.04, d / 2 - 0.025, 0.012, h - e - 0.25, d / 2); bx(g, m, -w / 2 + e, h - e - 0.25, d / 2 - 0.03, w / 2 - e, h - e, d / 2);
    bx(g, M.wood(l === 3 ? '#b98f5c' : '#8b8e92'), -w / 2 + e + 0.03, 0.04, -d / 2 + e + 0.03, w / 2 - e - 0.03, 0.07, d / 2 - e - 0.03); // kabinos grindys
    bx(g, M.dark(), w / 2 - e - 0.03, 0.9, d * 0.1, w / 2 - e - 0.01, 1.3, d * 0.1 + 0.12); if (l >= 2) bx(g, M.metal(), -w / 2 + e + 0.02, 0.9, -d / 2 + e + 0.04, -w / 2 + e + 0.05, 0.94, d / 2 - e - 0.1);
    if (l === 3) bx(g, M.glow('#fff1cf', 1.4), -w * 0.25, h - e - 0.02, -d * 0.25, w * 0.25, h - e - 0.01, d * 0.25);
  };
  B['robotas-vejapjove'] = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q), by = 0.06, T = T3();
    bx(g, M.paint(c), -w / 2 + 0.04, by, -d * 0.1, w / 2 - 0.04, h * 0.75, d * 0.3); const nose = new T.Mesh(new T.CylinderGeometry(w / 2 - 0.04, w / 2 - 0.04, h * 0.75 - by, S, 1, false, -Math.PI / 2, Math.PI), M.paint(c)); nose.position.set(0, (by + h * 0.75) / 2, d * 0.3); add(g, nose);
    bx(g, M.dark(), -w / 2 + 0.07, h * 0.75, -d * 0.08, w / 2 - 0.07, h * 0.82, d * 0.2);
    [-1, 1].forEach((s) => cyH(g, M.dark(), s * (w / 2 - 0.03), 0.1, -d * 0.02, 0.05, 0.1, 'x', S));
    if (l >= 2) bx(g, M.glow('#39d98a', 1.5), -0.04, h * 0.82, 0.02, 0.04, h * 0.83, 0.06);
    bx(g, M.dark(), -w / 2, 0, -d / 2, w / 2, 0.02, d * 0.05); bx(g, M.paint('#3a3d41'), -w / 2 + 0.05, 0.02, -d / 2, w / 2 - 0.05, h, -d / 2 + 0.1); // įkrovimo stotelė
    if (l === 3) { bx(g, M.paint('#3a3d41'), -w / 2, h, -d / 2, w / 2, h + 0.03, d * 0.25); [-1, 1].forEach((s) => bx(g, M.paint('#3a3d41'), s * (w / 2 - 0.02) - 0.02, 0, -d / 2, s * (w / 2 - 0.02) + 0.02, h, -d / 2 + 0.04)); } // stogelis
  };

  B['stalo-tenisas'] = (g, w, d, h, c, c2, l, q) => {
    const tp = M.paint(c), wh = M.paint('#f4f4f0'), fr = M.metal('#2a2b2d');
    bx(g, tp, -w / 2, h - 0.025, -d / 2, w / 2, h, d / 2);
    bx(g, wh, -w / 2, h, -0.006, w / 2, h + 0.001, 0.006); [-1, 1].forEach((s) => { bx(g, wh, -w / 2, h, s * (d / 2 - 0.01) - 0.01, w / 2, h + 0.001, s * (d / 2 - 0.01) + 0.01); bx(g, wh, s * (w / 2 - 0.01) - 0.01, h, -d / 2, s * (w / 2 - 0.01) + 0.01, h + 0.001, d / 2); });
    bx(g, mat('#1c1d1f', { roughness: 0.9, transparent: true, opacity: 0.75 }), -0.004, h, -d / 2 - 0.08, 0.004, h + 0.1525, d / 2 + 0.08); [-1, 1].forEach((s) => cy(g, fr, 0, s * (d / 2 + 0.08), h - 0.02, h + 0.16, 0.008, 6)); // tinklelis
    [-1, 1].forEach((sx) => { [-1, 1].forEach((sz) => bx(g, fr, sx * w * 0.3 - 0.02, l === 1 ? 0 : 0.07, sz * (d / 2 - 0.25) - 0.02, sx * w * 0.3 + 0.02, h - 0.025, sz * (d / 2 - 0.25) + 0.02)); bx(g, fr, sx * w * 0.3 - 0.02, 0.3, -d / 2 + 0.25, sx * w * 0.3 + 0.02, 0.34, d / 2 - 0.25); if (l >= 2) [-1, 1].forEach((sz) => cyH(g, M.dark(), sx * w * 0.3, 0.04, sz * (d / 2 - 0.25), 0.03, 0.04, 'x', 10)); }); // kojos, ratukai
    if (l === 3) { [-1, 1].forEach((s) => { cy(g, M.paint(s > 0 ? '#c4443b' : '#1c1d1f'), s * w * 0.3, s * 0.3, h, h + 0.012, 0.08, seg(q)); bx(g, M.wood('#b98452'), s * w * 0.3 - 0.012, h, s * 0.3 + 0.07, s * w * 0.3 + 0.012, h + 0.012, s * 0.3 + 0.17); }); sph(g, M.paint('#ff8a1a'), w * 0.1, h + 0.02, -0.2, 0.02, 10); bx(g, fr, -w * 0.3, 0.3, -0.02, w * 0.3, 0.34, 0.02); } // raketės, kamuoliukas
  };
  B['stalo-futbolas'] = (g, w, d, h, c, c2, l, q) => {
    const m = /^#(b98|6b4)/i.test(c) ? M.wood(c) : M.paint(c), e = 0.04, fy = h - 0.2;
    bx(g, m, -w / 2, fy - 0.08, -d / 2, w / 2, h, -d / 2 + e); bx(g, m, -w / 2, fy - 0.08, d / 2 - e, w / 2, h, d / 2); bx(g, m, -w / 2, fy - 0.08, -d / 2, -w / 2 + e, h, d / 2); bx(g, m, w / 2 - e, fy - 0.08, -d / 2, w / 2, h, d / 2);
    bx(g, M.fabric('#2f8a4a'), -w / 2 + e, fy - 0.08, -d / 2 + e, w / 2 - e, fy, d / 2 - e); bx(g, M.paint('#f4f4f0'), -0.004, fy, -d / 2 + e, 0.004, fy + 0.001, d / 2 - e);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, l === 1 ? M.metal('#2a2b2d') : m, a * (w / 2 - 0.08) - 0.04, 0, b * (d / 2 - 0.08) - 0.04, a * (w / 2 - 0.08) + 0.04, fy - 0.08, b * (d / 2 - 0.08) + 0.04));
    const n = 8, pl = [1, 2, 3, 5, 5, 3, 2, 1];
    for (let i = 0; i < n; i++) { const x = -w / 2 + e + ((w - 2 * e) * (i + 0.5)) / n, k = [0, 0, 1, 0, 1, 0, 1, 1][i]; cyH(g, M.metal(), x, h - 0.07, 0, d + 0.3, 0.008, 'z', 6); cyH(g, M.dark(), x, h - 0.07, (k ? 1 : -1) * (d / 2 + 0.2), 0.1, 0.016, 'z', 8); const np = q === 'low' ? 1 : pl[i]; for (let j = 0; j < np; j++) { const z = -d / 2 + e + ((d - 2 * e) * (j + 0.5)) / np; bx(g, M.paint(k ? (c2 || '#c4443b') : '#f4f4f0'), x - 0.012, fy + 0.01, z - 0.02, x + 0.012, h - 0.04, z + 0.02); } }
    if (l >= 2) { bx(g, m, -w / 2 + 0.1, 0.25, -d / 2 + 0.08, w / 2 - 0.1, 0.29, d / 2 - 0.08); [-1, 1].forEach((s) => { for (let i = 0; i < 5; i++) bx(g, M.paint(i % 2 ? '#f4f4f0' : '#1c1d1f'), s * (w / 2 - 0.3) + i * 0.03 - 0.075, h, -d / 2 - 0.001, s * (w / 2 - 0.3) + i * 0.03 - 0.05, h + 0.03, -d / 2 + 0.012); }); } // lentyna, rezultatų skaitliukai
    if (l === 3) [-1, 1].forEach((s) => bx(g, M.glow('#ffe2b0', 1.2), -w / 2 + e, fy + 0.002, s * (d / 2 - e) - 0.004, w / 2 - e, fy + 0.008, s * (d / 2 - e) + 0.004));
  };
  B['namu-baras'] = (g, w, d, h, c, c2, l, q) => {
    const m = /^#(6b4|b98)/i.test(c) ? M.wood(c) : M.paint(c), tp = M.stone(c2 || '#e4e1db'), z0 = -d / 2, ch = 1.08;
    bx(g, m, -w / 2, 0, z0, w / 2, 0.85, z0 + 0.42); bx(g, tp, -w / 2, 0.85, z0, w / 2, 0.88, z0 + 0.44); // galinė spintelė
    const sh = l === 1 ? 2 : 3; for (let i = 0; i < sh; i++) { const y = 1.2 + i * 0.33; if (y + 0.03 > h) break; bx(g, m, -w / 2 + 0.1, y, z0, w / 2 - 0.1, y + 0.03, z0 + 0.22); const nb = q === 'low' ? 4 : 10; for (let j = 0; j < nb; j++) { const x = -w / 2 + 0.2 + ((w - 0.4) * j) / (nb - 1); cy(g, mat(['#20351f', '#6b3b1a', '#cfd8dc', '#3a1a1f'][(i + j) % 4], { roughness: 0.2 }), x, z0 + 0.11, y + 0.03, y + 0.24, 0.03, 8); cy(g, M.dark(), x, z0 + 0.11, y + 0.24, y + 0.3, 0.012, 6); } }
    if (l >= 2) bx(g, mat('#dfe8ec', { roughness: 0.05, metalness: 0.9 }), -w / 2 + 0.1, 0.95, z0 + 0.002, w / 2 - 0.1, Math.min(h, 2.05), z0 + 0.012);
    const cz = z0 + 1.15; bx(g, m, -w / 2, 0, cz, w / 2, ch - 0.04, cz + 0.45); bx(g, tp, -w / 2 - 0.02, ch - 0.04, cz - 0.05, w / 2 + 0.02, ch, cz + 0.62); bx(g, M.metal(c2 && /^#b89/i.test(c2) ? c2 : '#8d9196'), -w / 2 + 0.1, 0.2, cz + 0.58, w / 2 - 0.1, 0.23, cz + 0.61); // baro stalas su kojų atrama
    const ns = l === 1 ? 2 : l === 2 ? 3 : 4; for (let i = 0; i < ns; i++) { const x = -w / 2 + (w * (i + 0.5)) / ns, z = Math.min(d / 2 - 0.2, cz + 0.85); cy(g, M.metal('#2a2b2d'), x, z, 0, 0.02, 0.19, seg(q)); cy(g, M.metal(), x, z, 0.02, 0.72, 0.025, 8); cy(g, M.fabric(l === 3 ? '#6e2a23' : '#2a2b2e'), x, z, 0.72, 0.8, 0.18, seg(q)); if (l === 3) bx(g, M.fabric('#6e2a23'), x - 0.16, 0.8, z + 0.12, x + 0.16, 1.05, z + 0.17); }
    if (l === 3) { bx(g, M.glow('#ffb347', 1.4), -w / 2, 0.02, cz + 0.451, w / 2, 0.04, cz + 0.456); bx(g, M.metal(), -0.2, ch, cz + 0.1, -0.12, ch + 0.35, cz + 0.18); cyH(g, M.metal(), -0.16, ch + 0.33, cz + 0.22, 0.16, 0.012, 'z', 6); } // LED, alaus kolonėlė
  };
  B.akvariumas = (g, w, d, h, c, c2, l, q) => {
    const m = /^#(b98|6b4)/i.test(c) ? M.wood(c) : M.paint(c), sy = h * 0.5, ty = h - (l >= 2 ? 0.07 : 0.02);
    bx(g, m, -w / 2, 0, -d / 2, w / 2, sy, d / 2); bx(g, M.dark(), -0.004, 0.04, d / 2, 0.004, sy - 0.04, d / 2 + 0.003);
    bx(g, M.stone('#c9b991'), -w / 2 + 0.01, sy, -d / 2 + 0.01, w / 2 - 0.01, sy + 0.05, d / 2 - 0.01); // gruntas
    bx(g, mat('#3f9fc4', { roughness: 0.05, transparent: true, opacity: 0.45 }), -w / 2 + 0.012, sy + 0.05, -d / 2 + 0.012, w / 2 - 0.012, ty - 0.03, d / 2 - 0.012);
    bx(g, M.glass(), -w / 2, sy, -d / 2, w / 2, ty, -d / 2 + 0.008); bx(g, M.glass(), -w / 2, sy, d / 2 - 0.008, w / 2, ty, d / 2); bx(g, M.glass(), -w / 2, sy, -d / 2, -w / 2 + 0.008, ty, d / 2); bx(g, M.glass(), w / 2 - 0.008, sy, -d / 2, w / 2, ty, d / 2);
    const np = q === 'low' ? 3 : 7; for (let i = 0; i < np; i++) { const x = -w / 2 + 0.12 + ((w - 0.24) * i) / (np - 1); cy(g, M.fabric(i % 2 ? '#2f8a4a' : '#56a83f'), x, -d * 0.2 + (i % 3) * d * 0.12, sy + 0.05, sy + 0.12 + (ty - sy) * (0.3 + 0.2 * (i % 3)), 0.03, 6, 0.004); }
    for (let i = 0; i < (q === 'low' ? 1 : 3); i++) sph(g, M.stone('#7a756d'), -w * 0.25 + i * w * 0.22, sy + 0.08, d * 0.1, 0.06 + i * 0.01, 8);
    const nf = (q === 'low' ? 3 : 6) * l; for (let i = 0; i < nf; i++) { const f = sph(g, M.glow(['#ff7a1a', '#ffd21f', '#3fa7ff', '#ff4f6a', '#e8e8e8'][i % 5], 0.5), -w / 2 + 0.1 + ((w - 0.2) * ((i * 37) % 100)) / 100, sy + 0.14 + ((ty - sy - 0.22) * ((i * 53) % 100)) / 100, -d / 2 + 0.08 + ((d - 0.16) * ((i * 71) % 100)) / 100, 0.02, 6); f.scale.set(1.8, 1, 0.6); } // žuvys
    if (l >= 2) { bx(g, m, -w / 2, ty, -d / 2, w / 2, h, d / 2); bx(g, M.glow('#dff6ff', 1.5), -w / 2 + 0.05, ty - 0.008, -d * 0.2, w / 2 - 0.05, ty, d * 0.2); } // dangtis su šviestuvu
    if (l === 3) bx(g, M.dark(), w / 2 - 0.1, sy + 0.05, -d / 2 + 0.012, w / 2 - 0.02, ty - 0.1, -d / 2 + 0.07); // filtras
  };
  B.seifas = (g, w, d, h, c, c2, l, q) => {
    const m = mat(c, { roughness: 0.45, metalness: 0.5 });
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.03); bx(g, mat(c, { roughness: 0.35, metalness: 0.6 }), -w / 2 + 0.025, 0.025, d / 2 - 0.03, w / 2 - 0.025, h - 0.025, d / 2);
    const dial = cyH(g, M.metal(), -w * 0.12, h * 0.55, d / 2 + 0.012, 0.024, Math.min(w, h) * 0.11, 'z', seg(q)); cyH(g, M.dark(), -w * 0.12, h * 0.55, d / 2 + 0.03, 0.012, Math.min(w, h) * 0.05, 'z', seg(q));
    bx(g, M.metal(), w * 0.14, h * 0.5, d / 2, w * 0.18, h * 0.62, d / 2 + 0.045); bx(g, M.metal(), w * 0.14, h * 0.59, d / 2 + 0.03, w * 0.3, h * 0.62, d / 2 + 0.045); // rankena
    [0.2, 0.8].forEach((k) => bx(g, M.dark(), -w / 2 + 0.005, h * k - 0.03, d / 2 - 0.03, -w / 2 + 0.03, h * k + 0.03, d / 2 + 0.006)); // vyriai
    if (l >= 2) { bx(g, M.dark(), -w * 0.2, h * 0.74, d / 2, w * 0.02, h * 0.9, d / 2 + 0.008); bx(g, M.glow('#39d98a', 1.3), -w * 0.18, h * 0.84, d / 2 + 0.008, 0, h * 0.88, d / 2 + 0.01); } // elektroninė spyna
    if (l === 3) { bx(g, m, -w / 2 - 0.03, -0.0, -d / 2 - 0.02, w / 2 + 0.03, 0.04, d / 2); bx(g, M.metal(), -w / 2 + 0.03, h * 0.12, d / 2, w / 2 - 0.03, h * 0.14, d / 2 + 0.004); } // cokolis, apsauginė juosta
  };
  B.generatorius = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c), fr = M.metal('#2a2b2d');
    if (l === 1) { // nešiojamas: rėmas, bakas, variklis, ratai
      [-1, 1].forEach((s) => { cyH(g, fr, 0, h - 0.02, s * (d / 2 - 0.02), w, 0.016, 'x', 8); cyH(g, fr, 0, 0.12, s * (d / 2 - 0.02), w, 0.016, 'x', 8); [-1, 1].forEach((t) => cy(g, fr, t * (w / 2 - 0.02), s * (d / 2 - 0.02), 0.12, h - 0.02, 0.016, 8)); });
      bx(g, m, -w / 2 + 0.06, h * 0.62, -d / 2 + 0.06, w / 2 - 0.06, h - 0.06, d / 2 - 0.06); bx(g, M.dark(), -w / 2 + 0.1, 0.16, -d / 2 + 0.08, w * 0.1, h * 0.6, d / 2 - 0.08); cyH(g, M.metal(), w * 0.25, h * 0.38, 0, d - 0.2, h * 0.2, 'z', seg(q));
      cy(g, M.dark(), 0, 0, h - 0.06, h - 0.03, 0.05, 10); [-1, 1].forEach((s) => cyH(g, M.dark(), -w / 2 + 0.12, 0.11, s * (d / 2 + 0.03), 0.05, 0.11, 'z', seg(q))); bx(g, fr, w / 2 - 0.1, 0, -d / 2 + 0.05, w / 2 - 0.06, 0.12, d / 2 - 0.05);
      return;
    }
    bx(g, M.stone('#9c9c98'), -w / 2 - 0.05, 0, -d / 2 - 0.05, w / 2 + 0.05, 0.06, d / 2 + 0.05); bx(g, m, -w / 2, 0.06, -d / 2, w / 2, h, d / 2); // stacionarus su gaubtu
    const n = q === 'low' ? 3 : 7; for (let i = 0; i < n; i++) bx(g, M.dark(), -w / 2 + 0.08, 0.16 + (i * (h * 0.4)) / n, d / 2, -w * 0.05, 0.16 + (i * (h * 0.4)) / n + 0.02, d / 2 + 0.004);
    bx(g, M.dark(), w * 0.08, h * 0.45, d / 2, w / 2 - 0.08, h * 0.82, d / 2 + 0.006); bx(g, M.glow('#9fe8ff', 0.9), w * 0.12, h * 0.66, d / 2 + 0.006, w * 0.3, h * 0.78, d / 2 + 0.008); sph(g, M.glow('#39d98a', 2), w * 0.36, h * 0.72, d / 2 + 0.008, 0.012, 6);
    cy(g, M.metal('#6f7378'), -w / 2 + 0.12, -d / 2 + 0.12, h, h + 0.25, 0.035, 10);
    if (l === 3) { bx(g, M.paint('#e8e8e4'), w / 2 + 0.1, 0.5, -d / 2, w / 2 + 0.5, 1.1, -d / 2 + 0.16); bx(g, M.glow('#39d98a', 1.5), w / 2 + 0.2, 0.95, -d / 2 + 0.16, w / 2 + 0.26, 0.98, -d / 2 + 0.162); bx(g, M.dark(), w / 2, 0.55, -d / 2 + 0.05, w / 2 + 0.1, 0.6, -d / 2 + 0.1); } // automatinio perjungimo skydas
  };
  B['dirbtuviu-stalas'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c), tp = M.wood('#b98f5c'), th = 0.9;
    bx(g, tp, -w / 2, th - 0.04, -d / 2, w / 2, th, d / 2); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2 - 0.04) - 0.025, 0, b * (d / 2 - 0.04) - 0.025, a * (w / 2 - 0.04) + 0.025, th - 0.04, b * (d / 2 - 0.04) + 0.025));
    bx(g, m, -w / 2 + 0.05, 0.15, -d / 2 + 0.03, w / 2 - 0.05, 0.18, d / 2 - 0.03);
    const nd = l === 1 ? 2 : 4; bx(g, m, w / 2 - 0.62, th - 0.04 - nd * 0.14, -d / 2 + 0.03, w / 2 - 0.07, th - 0.04, d / 2 - 0.02); for (let i = 0; i < nd; i++) { const y = th - 0.04 - (i + 1) * 0.14; bx(g, M.paint(lighten(c, 0.12)), w / 2 - 0.6, y + 0.01, d / 2 - 0.02, w / 2 - 0.09, y + 0.13, d / 2 - 0.005); bx(g, M.metal(), w / 2 - 0.45, y + 0.06, d / 2 - 0.005, w / 2 - 0.24, y + 0.075, d / 2 + 0.01); } // stalčiai
    bx(g, M.metal('#4a4d52'), -w / 2 + 0.1, th, d / 2 - 0.22, -w / 2 + 0.28, th + 0.12, d / 2 - 0.04); bx(g, M.metal('#4a4d52'), -w / 2 + 0.12, th + 0.08, d / 2 - 0.04, -w / 2 + 0.26, th + 0.14, d / 2 + 0.06); cyH(g, M.metal(), -w / 2 + 0.19, th + 0.05, d / 2 + 0.07, 0.2, 0.008, 'x', 6); // spaustuvai
    if (l >= 2) { bx(g, M.paint(lighten(c, -0.15)), -w / 2, th + 0.1, -d / 2, w / 2, Math.max(th + 0.5, h), -d / 2 + 0.02); const nt = q === 'low' ? 4 : 9; for (let i = 0; i < nt; i++) { const x = -w / 2 + 0.15 + ((w - 0.3) * i) / (nt - 1), y = th + 0.35 + (i % 3) * 0.2; bx(g, i % 2 ? M.metal() : M.paint('#c4443b'), x - 0.015, y, -d / 2 + 0.02, x + 0.015, Math.min(h - 0.05, y + 0.28), -d / 2 + 0.04); bx(g, M.dark(), x - 0.03, y - 0.02, -d / 2 + 0.02, x + 0.03, y, -d / 2 + 0.05); } } // įrankių siena
    if (l === 3) { bx(g, m, -w / 2, Math.max(th + 0.5, h) - 0.3, -d / 2 + 0.02, w / 2, Math.max(th + 0.5, h), -d / 2 + 0.3); bx(g, M.glow('#fff1cf', 1.5), -w / 2 + 0.1, Math.max(th + 0.5, h) - 0.31, -d / 2 + 0.1, w / 2 - 0.1, Math.max(th + 0.5, h) - 0.3, -d / 2 + 0.2); } // viršutinė spintelė su šviestuvu
  };
  B['lauko-dusas'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.metal(c), wd = M.wood(c2 || '#b98452');
    const n = q === 'low' ? 4 : 8; for (let i = 0; i < n; i++) bx(g, wd, -w / 2 + (w * i) / n + 0.01, 0, -d / 2, -w / 2 + (w * (i + 1)) / n - 0.01, 0.05, d / 2); // grindų grotelės
    cy(g, m, 0, -d / 2 + 0.08, 0.05, h, 0.025, 10); cyH(g, m, 0, h - 0.02, -d / 2 + 0.25, 0.36, 0.02, 'z', 8); cy(g, m, 0, -d / 2 + 0.42, h - 0.07, h - 0.04, l === 1 ? 0.07 : 0.13, seg(q)); // stovas ir galvutė
    cyH(g, m, 0, 1.1, -d / 2 + 0.11, 0.08, 0.03, 'z', 8); bx(g, m, -0.06, 1.08, -d / 2 + 0.13, 0.06, 1.12, -d / 2 + 0.15);
    if (l >= 2) { const k = q === 'low' ? 5 : 11; for (let i = 0; i < k; i++) bx(g, wd, -w / 2, 0.15 + ((h - 0.4) * i) / k, -d / 2 - 0.03, w / 2, 0.15 + ((h - 0.4) * (i + 0.7)) / k, -d / 2); [-1, 1].forEach((s) => bx(g, wd, s * (w / 2 - 0.03) - 0.03, 0, -d / 2 - 0.06, s * (w / 2 - 0.03) + 0.03, h - 0.2, -d / 2)); } // galinė sienelė
    if (l === 3) { const k = q === 'low' ? 5 : 11; for (let i = 0; i < k; i++) bx(g, wd, -w / 2 - 0.03, 0.15 + ((h - 0.4) * i) / k, -d / 2, -w / 2, 0.15 + ((h - 0.4) * (i + 0.7)) / k, d / 2); bx(g, wd, w / 2 - 0.3, 0.4, -d / 2 + 0.02, w / 2, 0.44, -d / 2 + 0.32); cyH(g, m, w / 2 - 0.02, 1.5, 0, 0.3, 0.008, 'z', 6); } // šoninė sienelė, lentynėlė, kabliukas
  };
  B.malkine = (g, w, d, h, c, c2, l, q) => {
    const metal = /^#(3a3|1c1|8a4)/i.test(c), m = metal ? mat(c, { roughness: 0.55, metalness: 0.5 }) : M.wood(c), p = 0.07, hb = h - 0.3;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2 - p / 2) - p / 2, 0, b * (d / 2 - p / 2) - p / 2, a * (w / 2 - p / 2) + p / 2, b > 0 ? h : hb, b * (d / 2 - p / 2) + p / 2));
    const T = T3(), rf = new T.Mesh(new T.BoxGeometry(w + 0.2, 0.04, Math.hypot(d + 0.25, h - hb)), m); rf.position.set(0, (h + hb) / 2 + 0.03, 0); rf.rotation.x = -Math.atan2(h - hb, d); add(g, rf); // vienšlaitis stogas
    bx(g, m, -w / 2, 0.08, -d / 2, w / 2, 0.12, d / 2); if (l >= 2) { const k = q === 'low' ? 4 : 9; for (let i = 0; i < k; i++) bx(g, m, -w / 2 + p, 0.2 + ((hb - 0.3) * i) / k, -d / 2, w / 2 - p, 0.2 + ((hb - 0.3) * (i + 0.6)) / k, -d / 2 + 0.02); } // galinė sienelė
    const cols = q === 'low' ? 6 : q === 'medium' ? 11 : 16, r = (w - 2 * p - 0.04) / cols / 2, rows = Math.max(2, Math.floor((hb - 0.3) / (r * 1.75)));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j % 2); i++) cyH(g, M.wood(['#c9a36b', '#b98452', '#d9b98a', '#a8733f'][(i * 3 + j) % 4]), -w / 2 + p + 0.02 + r + i * 2 * r + (j % 2) * r, 0.12 + r + j * r * 1.75, 0, d - 0.12, r * 0.97, 'z', q === 'low' ? 6 : 8);
    if (l === 3) { bx(g, m, w / 2, 0.08, -d / 2, w / 2 + 0.6, 0.12, d / 2); bx(g, m, w / 2 + 0.55, 0, d / 2 - p, w / 2 + 0.6, hb, d / 2); bx(g, m, w / 2 + 0.55, 0, -d / 2, w / 2 + 0.6, hb - 0.1, -d / 2 + p); bx(g, M.metal('#6f7378'), w / 2 + 0.2, 0.12, -0.05, w / 2 + 0.24, 0.8, 0.0); bx(g, M.wood('#8a6240'), w / 2 + 0.12, 0.12, -0.2, w / 2 + 0.45, 0.5, 0.2); } // skyrius prakurams su kirviu
  };
  B.fontanas = (g, w, d, h, c, c2, l, q) => {
    const corten = /^#8a4/i.test(c), m = corten ? mat(c, { roughness: 0.6, metalness: 0.5 }) : M.stone(c), S = seg(q) + 8, r = Math.min(w, d) / 2, T = T3(), wt = M.water('#6fc3dc');
    const ring = new T.Mesh(new T.CylinderGeometry(r, r * 0.94, 0.4, S, 1, true), mat(c, { roughness: m.roughness, metalness: m.metalness, side: T.DoubleSide })); ring.position.y = 0.2; add(g, ring);
    const rim = new T.Mesh(new T.RingGeometry(r - 0.1, r + 0.02, S), m); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.4; add(g, rim);
    cy(g, m, 0, 0, 0, 0.08, r * 0.94, S); cy(g, wt, 0, 0, 0.3, 0.32, r - 0.1, S);
    const tiers = l; let y = 0.32;
    for (let i = 0; i < tiers; i++) { const tr = r * (0.55 - i * 0.16), th = (h - 0.45) / (tiers + 0.6); cy(g, m, 0, 0, y, y + th - 0.08, 0.06 + (tiers - i) * 0.015, 10); cy(g, m, 0, 0, y + th - 0.08, y + th, tr * 0.5, S, tr); cy(g, wt, 0, 0, y + th - 0.02, y + th + 0.004, tr * 0.9, S); y += th; }
    cy(g, mat('#dff3fa', { roughness: 0.05, transparent: true, opacity: 0.55 }), 0, 0, y, Math.max(y + 0.12, h), 0.02, 8, 0.006); // vandens čiurkšlė
    if (l >= 2) { const nj = q === 'low' ? 3 : 6; for (let i = 0; i < nj; i++) { const a = (i * 2 * Math.PI) / nj; cy(g, mat('#dff3fa', { roughness: 0.05, transparent: true, opacity: 0.5 }), Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 0.32, 0.32 + 0.25 * l, 0.012, 6, 0.004); } }
    if (l === 3) { const nl = q === 'low' ? 3 : 6; for (let i = 0; i < nl; i++) { const a = (i * 2 * Math.PI) / nl + 0.5; sph(g, M.glow('#bfe9ff', 2.2), Math.cos(a) * r * 0.8, 0.31, Math.sin(a) * r * 0.8, 0.03, 8); } } // povandeninis apšvietimas
  };

  B.domofonas = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.gloss(c), -w / 2, 0, -d / 2, w / 2, h, d / 2); const sy = l === 1 ? h * 0.45 : h * 0.3;
    bx(g, M.dark(), -w / 2 + 0.012, sy, d / 2, w / 2 - 0.012, h - 0.012, d / 2 + 0.002); bx(g, M.glow('#7fb8d9', 0.9), -w / 2 + 0.02, sy + 0.01, d / 2 + 0.002, w / 2 - 0.02, h - 0.05, d / 2 + 0.004);
    sph(g, mat('#101114', { roughness: 0.1 }), 0, h - 0.03, d / 2 + 0.002, 0.012, 10); cy(g, M.metal(), 0, d / 2 + 0.006, sy * 0.35, sy * 0.35 + 0.012, 0.022, seg(q)).rotation.x = Math.PI / 2;
    if (l >= 2) for (let i = 0; i < 3; i++) bx(g, M.glow(['#39d98a', '#ffb347', '#ff6a8a'][i], 1.2), -w * 0.3 + i * w * 0.22, sy * 0.72, d / 2, -w * 0.3 + i * w * 0.22 + w * 0.14, sy * 0.72 + 0.016, d / 2 + 0.003);
    if (l === 3) { bx(g, M.metal(), -w / 2 - 0.006, -0.006, -d / 2, w / 2 + 0.006, 0, d / 2 + 0.004); bx(g, M.metal(), -w / 2 - 0.006, h, -d / 2, w / 2 + 0.006, h + 0.006, d / 2 + 0.004); }
  };
  B.gesintuvas = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q), r = 0.075, bh = Math.min(h, 0.5), z = -d / 2 + r + 0.02;
    cy(g, mat(c, { roughness: 0.3, metalness: /^#c9c|^#b07/i.test(c) ? 0.8 : 0.1 }), 0, z, 0.02, bh - 0.08, r, S); sph(g, mat(c, { roughness: 0.3 }), 0, bh - 0.08, z, r, S);
    cy(g, M.dark(), 0, z, bh - 0.03, bh + 0.03, 0.025, 10); bx(g, M.dark(), -0.01, bh + 0.02, z - 0.02, 0.01, bh + 0.045, z + 0.1); cy(g, M.metal(), 0.03, z + 0.01, bh - 0.02, bh, 0.012, 8);
    cy(g, M.dark(), r + 0.012, z, 0.12, bh - 0.02, 0.01, 6); bx(g, M.paint('#f4f4f0'), -r * 0.7, bh * 0.4, z + r - 0.004, r * 0.7, bh * 0.62, z + r + 0.002); // žarna, etiketė
    bx(g, M.metal('#6f7378'), -0.05, 0.1, -d / 2, 0.05, bh - 0.1, -d / 2 + 0.02);
    if (l >= 2) bx(g, M.paint('#c4261d'), -0.1, Math.max(bh + 0.06, h - 0.2), -d / 2, 0.1, Math.max(bh + 0.26, h), -d / 2 + 0.006); // ženklas
    if (l === 3) { bx(g, M.paint('#c4261d'), -w / 2, 0, -d / 2, -w / 2 + 0.02, bh + 0.05, d / 2); bx(g, M.paint('#c4261d'), w / 2 - 0.02, 0, -d / 2, w / 2, bh + 0.05, d / 2); bx(g, M.paint('#c4261d'), -w / 2, 0, -d / 2, w / 2, 0.02, d / 2); bx(g, M.paint('#c4261d'), -w / 2, bh + 0.03, -d / 2, w / 2, bh + 0.05, d / 2); bx(g, M.glass(), -w / 2 + 0.02, 0.02, d / 2 - 0.008, w / 2 - 0.02, bh + 0.03, d / 2); } // spintelė su stiklu
  };
  B.smiginis = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q) + 8, R = Math.min(w, h) * 0.38, y = h / 2, wood = /^#(b98|6b4)/i.test(c), m = wood ? M.wood(c) : M.paint(c);
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.02);
    const ring = (r, col, z) => cyH(g, M.fabric(col), 0, y, z, 0.012, r, 'z', S);
    ring(R, '#17181a', -d / 2 + 0.03); ring(R * 0.86, '#2f8a4a', -d / 2 + 0.034); ring(R * 0.8, '#e9dfc4', -d / 2 + 0.038); ring(R * 0.5, '#c4261d', -d / 2 + 0.042); ring(R * 0.44, '#17181a', -d / 2 + 0.046); ring(R * 0.1, '#2f8a4a', -d / 2 + 0.05); ring(R * 0.045, '#c4261d', -d / 2 + 0.054);
    if (q !== 'low') for (let i = 0; i < 10; i++) { const b = bx(g, M.metal('#c9ced6'), -0.003, y - R * 0.86, -d / 2 + 0.056, 0.003, y + R * 0.86, -d / 2 + 0.058); b.position.set(0, y, -d / 2 + 0.057); b.rotation.z = (i * Math.PI) / 10; }
    if (l >= 2) [-1, 1].forEach((s) => { const dr = bx(g, m, 0, 0, 0, w / 2, h, 0.016); dr.position.set(s * (w / 2 + w / 4 * 0.94), h / 2, -d / 2 + 0.03 + w / 4 * 0.34); dr.rotation.y = -s * 0.35; bx(g, M.dark(), s * (w * 0.62) - 0.06, h * 0.25, -d / 2 + 0.07, s * (w * 0.62) + 0.06, h * 0.75, -d / 2 + 0.075).rotation.y = -s * 0.35; }); // atviros durelės su rezultatų lentelėmis
    if (l === 3) { const T = T3(), led = new T.Mesh(new T.TorusGeometry(R * 1.08, 0.012, 6, S), M.glow('#fff1cf', 1.8)); led.position.set(0, y, -d / 2 + 0.05); add(g, led); for (let i = 0; i < 3; i++) { cyH(g, M.metal(), R * (0.1 + i * 0.12), y + R * (0.2 - i * 0.25), -d / 2 + 0.12, 0.12, 0.004, 'z', 6); bx(g, M.paint(['#c4261d', '#1f4f8a', '#e2b93b'][i]), R * (0.1 + i * 0.12) - 0.012, y + R * (0.2 - i * 0.25) - 0.001, -d / 2 + 0.17, R * (0.1 + i * 0.12) + 0.012, y + R * (0.2 - i * 0.25) + 0.001, -d / 2 + 0.2); } } // apšvietimas, strėlytės
  };
  B['oro-drekintuvas'] = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q), r = Math.min(w, d) / 2, hh = l === 3 ? h : h * 0.8;
    cy(g, M.paint(c), 0, 0, 0.03, hh, r * 0.92, S, r * 0.82); cy(g, M.dark(), 0, 0, 0, 0.03, r * 0.85, S); cy(g, M.dark(), 0, 0, hh, hh + 0.015, r * 0.7, S);
    const n = q === 'low' ? 3 : 7; for (let i = 0; i < n; i++) cy(g, M.paint(lighten(c, -0.18)), 0, 0, hh * 0.12 + (i * hh * 0.3) / n, hh * 0.12 + (i * hh * 0.3) / n + 0.012, r * 0.935, S); // įsiurbimo grotelės
    if (l >= 2) bx(g, M.glow('#9fe8ff', 1), -0.05, hh * 0.7, r * 0.84, 0.05, hh * 0.76, r * 0.86);
    if (l === 3) { const T = T3(), led = new T.Mesh(new T.TorusGeometry(r * 0.76, 0.008, 6, S), M.glow('#7fd4ff', 1.8)); led.rotation.x = Math.PI / 2; led.position.y = hh + 0.012; add(g, led); cy(g, mat('#eaf6fb', { roughness: 0.2, transparent: true, opacity: 0.35 }), 0, 0, hh + 0.015, hh + 0.25, 0.03, 8, 0.1); } // garų srovė
  };
  B['padangu-laikiklis'] = (g, w, d, h, c, c2, l, q) => {
    const m = mat(c, { roughness: 0.5, metalness: 0.6 }), S = seg(q) + 4, R = Math.min(0.33, h * 0.42), tw = (w - 0.1) / 4;
    [-1, 1].forEach((s) => { bx(g, m, s * (w / 2 - 0.03) - 0.02, 0, -d / 2, s * (w / 2 - 0.03) + 0.02, h * 0.5, -d / 2 + 0.03); bx(g, m, s * (w / 2 - 0.03) - 0.02, 0, -d / 2, s * (w / 2 - 0.03) + 0.02, 0.04, d / 2); }); // konsolės
    cyH(g, m, 0, 0.04, -d / 2 + 0.12, w, 0.018, 'x', 8); cyH(g, m, 0, 0.04, d / 2 - 0.08, w, 0.018, 'x', 8);
    for (let i = 0; i < 4; i++) { const x = -w / 2 + 0.05 + tw * (i + 0.5); cyH(g, M.fabric('#17181a'), x, 0.05 + R, 0, tw * 0.82, R, 'x', S); if (l >= 2) { cyH(g, M.metal(i % 2 ? '#c9ced6' : '#8d9196'), x, 0.05 + R, 0, tw * 0.84, R * 0.58, 'x', S); cyH(g, M.dark(), x, 0.05 + R, 0, tw * 0.86, R * 0.16, 'x', 8); } }
    if (l === 3) { bx(g, m, -w / 2, h - 0.03, -d / 2, w / 2, h, d / 2); bx(g, M.fabric('#3a3d41'), -w / 2 + 0.02, 0.05 + 2 * R, -d / 2 + 0.02, w / 2 - 0.02, h - 0.03, d / 2 - 0.3); } // lentyna su uždangalu
  };
  B['vejo-jegaine'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), S = seg(q), m = M.paint(c), hub = h - 0.5, bl = Math.min(w, d) / 2 - 0.05;
    cy(g, M.stone('#9c9c98'), 0, 0, 0, 0.12, 0.35, S); cy(g, m, 0, 0, 0.12, hub, 0.07, S, 0.045);
    bx(g, m, -0.09, hub - 0.08, -0.25, 0.09, hub + 0.1, 0.35); const cone = new T.Mesh(new T.ConeGeometry(0.09, 0.2, S), m); cone.rotation.x = Math.PI / 2; cone.position.set(0, hub, 0.45); add(g, cone);
    for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.BoxGeometry(0.09, bl, 0.02), M.paint(lighten(c, 0.15))); b.geometry.translate(0, bl / 2, 0); b.position.set(0, hub, 0.38); b.rotation.z = (i * 2 * Math.PI) / 3 + 0.3; b.rotation.y = 0.12; add(g, b); } // mentės
    bx(g, m, -0.01, hub - 0.02, -0.8, 0.01, hub + 0.02, -0.25); bx(g, m, -0.008, hub - 0.2, -1.05, 0.008, hub + 0.2, -0.75); // uodega
    if (l >= 2) { const n = 3; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, len = Math.hypot(hub * 0.6, bl * 0.9), wr = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, len, 4), M.metal('#8d9196')); wr.position.set(Math.cos(a) * bl * 0.45, hub * 0.3, Math.sin(a) * bl * 0.45); wr.rotation.z = Math.atan2(bl * 0.9, hub * 0.6) * Math.cos(a); wr.rotation.x = -Math.atan2(bl * 0.9, hub * 0.6) * Math.sin(a); add(g, wr); } } // atotampos
    if (l === 3) { bx(g, M.paint('#e8e8e4'), 0.3, 0.12, -0.2, 0.75, 1.0, 0.1); bx(g, M.glow('#39d98a', 1.5), 0.4, 0.8, 0.1, 0.5, 0.84, 0.102); } // keitiklio spinta
  };
  B['zaidimu-automatas'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c), T = T3();
    bx(g, m, -w / 2, 0, -d / 2, w / 2, h * 0.52, d / 2 - 0.12); bx(g, m, -w / 2, h * 0.52, -d / 2, w / 2, h, -d / 2 + d * 0.55);
    [-1, 1].forEach((s) => bx(g, M.paint(lighten(c, -0.2)), s * (w / 2 - 0.012) - 0.012, 0, -d / 2, s * (w / 2 - 0.012) + 0.012, h, d / 2 - 0.05)); // šonai
    const deck = bx(g, M.dark(), -w / 2 + 0.025, 0, 0, w / 2 - 0.025, 0.04, 0.34); deck.position.set(0, h * 0.54, d / 2 - 0.26); deck.rotation.x = 0.18; // valdymo pultas
    const scr = bx(g, M.dark(), -w / 2 + 0.05, 0, 0, w / 2 - 0.05, h * 0.3, 0.02); scr.position.set(0, h * 0.72, -d / 2 + d * 0.55 + 0.02); scr.rotation.x = -0.2; const gl = bx(g, M.glow('#3f7fff', 1), -w / 2 + 0.08, 0, 0, w / 2 - 0.08, h * 0.25, 0.004); gl.position.set(0, h * 0.72, -d / 2 + d * 0.55 + 0.034); gl.rotation.x = -0.2;
    const np = l === 3 ? 2 : 1; for (let p2 = 0; p2 < np; p2++) { const x0 = np === 2 ? (p2 ? w * 0.2 : -w * 0.2) : -w * 0.08; cy(g, M.metal(), x0 - 0.06, d / 2 - 0.3, h * 0.56, h * 0.56 + 0.07, 0.008, 6); sph(g, M.gloss('#c4261d'), x0 - 0.06, h * 0.56 + 0.085, d / 2 - 0.3, 0.022, 10); const nb = q === 'low' ? 2 : 3; for (let i = 0; i < nb; i++) cy(g, M.gloss(['#e2b93b', '#39d98a', '#3f7fff'][i]), x0 + 0.02 + i * 0.045, d / 2 - 0.27, h * 0.555, h * 0.57, 0.016, 10); }
    if (l >= 2) { bx(g, M.glow('#ffd21f', 1.3), -w / 2 + 0.03, h - 0.16, -d / 2 + d * 0.55, w / 2 - 0.03, h - 0.03, -d / 2 + d * 0.55 + 0.012); bx(g, M.dark(), -0.1, h * 0.14, d / 2 - 0.12, 0.1, h * 0.32, d / 2 - 0.115); bx(g, M.glow('#ff8a2a', 1.5), -0.02, h * 0.25, d / 2 - 0.115, 0.02, h * 0.29, d / 2 - 0.112); } // švieslentė, monetų durelės
    if (l === 3) bx(g, M.glow('#a56bff', 1.2), -w / 2 + 0.03, 0.01, d / 2 - 0.118, w / 2 - 0.03, 0.03, d / 2 - 0.112);
  };

  /* ---------- 2 ratas: durų ir langų priedai, lauko, virtuvės ir vonios įranga, dekoras (kai kurių forma priklauso nuo varianto nr. vi) ---------- */
  B['ismanioji-spyna'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, mat(c, { roughness: 0.3, metalness: 0.5 }), -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.012); bx(g, M.dark(), -w / 2 + 0.006, h * 0.42, d / 2 - 0.012, w / 2 - 0.006, h - 0.006, d / 2 - 0.006);
    const n = l === 1 ? 0 : 12; for (let i = 0; i < n; i++) sph(g, M.glow('#9fe8ff', 1.1), -w * 0.26 + (i % 3) * w * 0.26, h * 0.9 - Math.floor(i / 3) * h * 0.1, d / 2 - 0.006, 0.004, 6);
    cyH(g, M.metal(), 0, h * 0.26, d / 2 + 0.01, 0.045, 0.014, 'z', 10); bx(g, M.metal(), -0.008, h * 0.24, d / 2 + 0.025, w * 1.3, h * 0.28, d / 2 + 0.04); // rankena
    if (l === 1) cyH(g, M.metal('#8d9196'), 0, h * 0.7, d / 2 - 0.004, 0.012, 0.014, 'z', 10); // cilindras raktui
    if (l === 3) { const T = T3(), r = new T.Mesh(new T.TorusGeometry(0.013, 0.003, 6, seg(q)), M.glow('#39d98a', 2)); r.position.set(0, h * 0.5, d / 2 - 0.004); add(g, r); } // piršto atspaudo skaitytuvas
  };
  B['garazo-vartai-dviveriai'] = (g, w, d, h, c, c2, l, q) => {
    const wood = /^#(b07|5f3)/i.test(c), m = wood ? M.wood(c) : M.paint(c), tm = M.paint(lighten(c, -0.18)), n = q === 'low' ? 4 : 7;
    [-1, 1].forEach((s) => {
      const x0 = s < 0 ? -w / 2 + 0.01 : 0.008, x1 = s < 0 ? -0.008 : w / 2 - 0.01;
      for (let i = 0; i < n; i++) bx(g, i % 2 ? m : tm, x0 + ((x1 - x0) * i) / n, 0.03, -d / 2, x0 + ((x1 - x0) * (i + 1)) / n - 0.004, h - 0.02, d / 2 - 0.02);
      if (l >= 2) { [0.12, h - 0.2].forEach((y) => bx(g, tm, x0, y, d / 2 - 0.02, x1, y + 0.1, d / 2)); const T = T3(), dg = new T.Mesh(new T.BoxGeometry(Math.hypot(x1 - x0, h - 0.42), 0.09, 0.02), tm); dg.position.set((x0 + x1) / 2, h / 2, d / 2 - 0.01); dg.rotation.z = s * Math.atan2(h - 0.42, x1 - x0); add(g, dg); } // skersiniai ir įstrižainė
      [0.3, h - 0.3].forEach((y) => bx(g, M.metal('#1f2022'), s * (w / 2 - 0.01), y - 0.02, d / 2 - 0.02, s * (w / 2 - (l === 3 ? 0.55 : 0.12)), y + 0.02, d / 2 + 0.006)); // vyriai
      bx(g, M.metal('#1f2022'), s * 0.05 - 0.012, h * 0.42, d / 2, s * 0.05 + 0.012, h * 0.56, d / 2 + 0.03);
      if (l === 3) { bx(g, M.dark(), (x0 + x1) / 2 - 0.3, h - 0.62, d / 2 - 0.02, (x0 + x1) / 2 + 0.3, h - 0.32, d / 2 + 0.002); bx(g, M.glass(), (x0 + x1) / 2 - 0.27, h - 0.59, d / 2 + 0.002, (x0 + x1) / 2 + 0.27, h - 0.35, d / 2 + 0.006); } // langeliai
    });
  };
  B.markize = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), fr = M.paint(l === 1 ? '#f2f2ef' : '#3a3d41'), an = Math.atan2(h - 0.22, d - 0.12), len = Math.hypot(h - 0.22, d - 0.12), gg = new T.Group(), n = c2 ? 14 : 1;
    bx(g, fr, -w / 2, h - 0.16, -d / 2, w / 2, h, -d / 2 + 0.14); // kasetė prie sienos
    gg.position.set(0, h - 0.08, -d / 2 + 0.12); gg.rotation.x = an; g.add(gg);
    for (let i = 0; i < n; i++) bx(gg, M.fabric(i % 2 && c2 ? c2 : c), -w / 2 + 0.03 + ((w - 0.06) * i) / n, -0.004, 0, -w / 2 + 0.03 + ((w - 0.06) * (i + 1)) / n, 0.004, len); // audinys (dryžiai)
    bx(g, fr, -w / 2, 0.14, d / 2 - 0.06, w / 2, 0.22, d / 2); // priekinis profilis
    [-1, 1].forEach((s) => { const x = s * (w / 2 - 0.25), a1 = new T.Mesh(new T.BoxGeometry(0.04, 0.04, len * 0.56), M.metal('#8d9196')); a1.position.set(x, h - 0.3 - (h - 0.5) * 0.25, -d / 2 + 0.1 + (d - 0.2) * 0.26); a1.rotation.x = an + 0.25; a1.rotation.y = s * 0.3; add(g, a1); const a2 = new T.Mesh(new T.BoxGeometry(0.04, 0.04, len * 0.56), M.metal('#8d9196')); a2.position.set(x - s * 0.28, 0.2 + (h - 0.5) * 0.25, d / 2 - 0.1 - (d - 0.2) * 0.26); a2.rotation.x = an - 0.2; a2.rotation.y = -s * 0.3; add(g, a2); }); // lankstomos alkūnės
    if (l >= 2) { const k = q === 'low' ? 6 : 14; for (let i = 0; i < k; i++) bx(g, M.fabric(i % 2 && c2 ? c2 : c), -w / 2 + 0.03 + ((w - 0.06) * i) / k, 0.0 + (i % 2 ? 0.02 : 0), d / 2 - 0.012, -w / 2 + 0.03 + ((w - 0.06) * (i + 1)) / k, 0.15, d / 2 - 0.004); } // volanas
    if (l === 3) { bx(g, M.glow('#ffe2b0', 1.4), -w / 2 + 0.1, 0.125, d / 2 - 0.05, w / 2 - 0.1, 0.14, d / 2 - 0.02); bx(g, M.paint('#e8e8e4'), w / 2 - 0.2, h, -d / 2, w / 2 - 0.08, h + 0.08, -d / 2 + 0.08); } // LED, vėjo jutiklis
  };
  B['isorines-zaliuzes'] = (g, w, d, h, c, c2, l, q) => {
    const m = mat(c, { roughness: 0.4, metalness: 0.5 }), bh = l === 3 ? 0.2 : 0.14, n = q === 'low' ? 10 : q === 'medium' ? 16 : 22, sh = (h - bh - 0.06) / n;
    bx(g, m, -w / 2, h - bh, -d / 2, w / 2, h, d / 2); // dėžė
    for (let i = 0; i < n; i++) { const y = 0.06 + sh * (i + 0.5), s2 = bx(g, m, -w / 2 + 0.03, y - 0.004, -d * (l === 3 ? 0.42 : 0.32), w / 2 - 0.03, y + 0.004, d * (l === 3 ? 0.42 : 0.32)); s2.rotation.x = 0.6; }
    bx(g, m, -w / 2 + 0.02, 0.02, -0.03, w / 2 - 0.02, 0.06, 0.03); // apatinis profilis
    [-1, 1].forEach((s) => { if (l >= 2) bx(g, m, s * (w / 2 - 0.012) - 0.012, 0, -0.025, s * (w / 2 - 0.012) + 0.012, h - bh, 0.025); else cy(g, M.metal('#8d9196'), s * (w / 2 - 0.05), 0, 0, h - bh, 0.003, 4); }); // kreipiančiosios arba lyneliai
    if (l === 3) bx(g, M.paint('#e8e8e4'), w / 2 - 0.12, h, -d / 2, w / 2 - 0.02, h + 0.06, -d / 2 + 0.06); // saulės ir vėjo jutiklis
  };
  B.langines = (g, w, d, h, c, c2, l, q) => {
    const wood = /^#(b98|5f3)/i.test(c), m = wood ? M.wood(c) : M.paint(c), tm = wood ? M.wood(lighten(c, -0.2)) : M.paint(lighten(c, -0.15)), pw = w * 0.24;
    [-1, 1].forEach((s) => {
      const x0 = s < 0 ? -w / 2 : w / 2 - pw, x1 = x0 + pw, e = 0.045;
      bx(g, m, x0, 0, -d / 2, x0 + e, h, d / 2); bx(g, m, x1 - e, 0, -d / 2, x1, h, d / 2); bx(g, m, x0, 0, -d / 2, x1, e, d / 2); bx(g, m, x0, h - e, -d / 2, x1, h, d / 2); bx(g, m, x0, h / 2 - e / 2, -d / 2, x1, h / 2 + e / 2, d / 2);
      if (l === 1) { const n = 4; for (let i = 0; i < n; i++) bx(g, i % 2 ? m : tm, x0 + e + ((pw - 2 * e) * i) / n, e, -d / 2 + 0.012, x0 + e + ((pw - 2 * e) * (i + 1)) / n - 0.003, h - e, d / 2 - 0.012); } // lentelės
      else { const n = q === 'low' ? 8 : 18; for (let i = 0; i < n; i++) { const y = e + ((h - 2 * e) * (i + 0.5)) / n; if (Math.abs(y - h / 2) < e) continue; bx(g, tm, x0 + e, y - 0.006, -d / 2 + 0.008, x1 - e, y + 0.006, d / 2 - 0.008).rotation.x = 0.5; } } // žaliuzinės
      if (l === 3) { const dm = bx(g, M.dark(), -0.05, -0.05, 0, 0.05, 0.05, 0.01); dm.position.set((x0 + x1) / 2, h * 0.76, d / 2 - 0.002); dm.rotation.z = Math.PI / 4; } // išpjova
      [0.18, h - 0.18].forEach((y) => bx(g, M.metal('#1f2022'), s < 0 ? x1 - 0.02 : x0 - 0.04, y - 0.015, d / 2 - 0.01, s < 0 ? x1 + 0.04 : x0 + 0.02, y + 0.015, d / 2 + 0.006)); // vyriai
    });
  };
  B['sporto-aikstele'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), ln = M.paint('#f4f4f0'), S = seg(q) + 8, y = 0.03, lw = 0.06;
    bx(g, M.fabric(c), -w / 2, 0, -d / 2, w / 2, 0.02, d / 2);
    const line = (x0, z0, x1, z1) => bx(g, ln, Math.min(x0, x1) - (x0 === x1 ? lw / 2 : 0), 0.02, Math.min(z0, z1) - (z0 === z1 ? lw / 2 : 0), Math.max(x0, x1) + (x0 === x1 ? lw / 2 : 0), y, Math.max(z0, z1) + (z0 === z1 ? lw / 2 : 0));
    const mx = w / 2 - 0.4, mz = d / 2 - 0.4; line(-mx, -mz, mx, -mz); line(-mx, mz, mx, mz); line(-mx, -mz, -mx, mz); line(mx, -mz, mx, mz); line(0, -mz, 0, mz);
    const ring = (x, r) => { const o = new T.Mesh(new T.RingGeometry(r - lw / 2, r + lw / 2, S), ln); o.rotation.x = -Math.PI / 2; o.position.set(x, y, 0); add(g, o); }; ring(0, 1.2);
    [-1, 1].forEach((s) => {
      bx(g, M.fabric(c2 || lighten(c, -0.25)), s * mx, 0.02, -1.5, s * (mx - 3.2), 0.026, 1.5); line(s * (mx - 3.2), -1.5, s * (mx - 3.2), 1.5); line(s * mx, -1.5, s * (mx - 3.2), -1.5); line(s * mx, 1.5, s * (mx - 3.2), 1.5); // baudos aikštelė
      cy(g, M.metal('#3a3d41'), s * (mx + 0.25), 0, 0, 3.05, 0.06, 10); bx(g, M.metal('#3a3d41'), s * (mx + 0.25), 2.9, -0.04, s * (mx - 0.7), 3.0, 0.04); bx(g, M.paint('#f4f4f0'), s * (mx - 0.7) - 0.02, 2.75, -0.6, s * (mx - 0.7) + 0.02, 3.55, 0.6); // stovas su lenta
      const rim = new T.Mesh(new T.TorusGeometry(0.225, 0.012, 6, S), M.paint('#e0752b')); rim.rotation.x = Math.PI / 2; rim.position.set(s * (mx - 0.97), 3.05, 0); add(g, rim);
      if (l >= 2) { const nt = q === 'low' ? 3 : 5; for (let i = 0; i <= nt; i++) cy(g, M.metal('#2a2b2d'), s * (w / 2 - 0.05), -d / 2 + 0.05 + ((d - 0.1) * i) / nt, 0, h, 0.03, 6); bx(g, mat('#2a2b2d', { roughness: 0.9, transparent: true, opacity: 0.28 }), s * (w / 2 - 0.05) - 0.004, 0.02, -d / 2 + 0.05, s * (w / 2 - 0.05) + 0.004, h, d / 2 - 0.05); } // tinklo tvora galuose
    });
    if (l >= 2) { cy(g, M.metal('#3a3d41'), 0, -mz - 0.2, 0, 1.07, 0.04, 8); cy(g, M.metal('#3a3d41'), 0, mz + 0.2, 0, 1.07, 0.04, 8); bx(g, mat('#f4f4f0', { roughness: 0.9, transparent: true, opacity: 0.45 }), -0.01, 0.15, -mz - 0.2, 0.01, 1.0, mz + 0.2); } // teniso tinklas
    if (l === 3) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { cy(g, M.metal('#8d9196'), a * (w / 2 - 0.1), b * (d / 2 - 0.1), 0, h + 2.2, 0.05, 8); bx(g, M.glow('#fff6dc', 2.2), a * (w / 2 - 0.1) - a * 0.5 - 0.2, h + 2.1, b * (d / 2 - 0.1) - 0.1, a * (w / 2 - 0.1) - a * 0.5 + 0.2, h + 2.2, b * (d / 2 - 0.1) + 0.1); }); // apšvietimas
  };
  B['automobilio-keltuvas'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c), st = M.metal('#2a2b2d'), px = w / 2 - 0.18, ay = l === 1 ? 0.14 : 1.55;
    [-1, 1].forEach((s) => {
      bx(g, st, s * px - 0.3, 0, -0.3, s * px + 0.3, 0.02, 0.3); bx(g, m, s * px - 0.14, 0.02, -0.18, s * px + 0.14, h - (l === 3 ? 0 : 0.5), 0.18); bx(g, st, s * px - s * 0.14 - 0.02, 0.1, -0.1, s * px - s * 0.14 + 0.02, h - 0.7, 0.1); // kolona su vežimėliu
      [-1, 1].forEach((t) => { const T = T3(), len = Math.min(1.25, d / 2 + 0.5), a = new T.Mesh(new T.BoxGeometry(len, 0.07, 0.1), st); a.geometry.translate(-s * len / 2, 0, 0); a.position.set(s * (px - 0.16), ay, 0); a.rotation.y = s * t * 0.62; add(g, a); cy(g, M.fabric('#17181a'), s * (px - 0.16) - s * Math.cos(0.62) * len, t * Math.sin(0.62) * len * -1 * s * s, ay + 0.035, ay + 0.08, 0.07, 10); }); // kėlimo svirtys su padais
    });
    bx(g, M.paint('#e8e8e4'), px - 0.02, 1.1, 0.18, px + 0.26, 1.5, 0.3); bx(g, M.glow('#39d98a', 1.5), px + 0.05, 1.38, 0.3, px + 0.1, 1.42, 0.302); // valdymo dėžė
    if (l === 3) bx(g, m, -px, h - 0.14, -0.12, px, h, 0.12); else bx(g, st, -px, 0, -0.2, px, 0.035, 0.2); // viršutinė sija arba grindų slenkstis
    if (l >= 2) { bx(g, M.paint('#e2b93b'), -px - 0.3, 0.021, 0.3, -px + 0.3, 0.025, 0.36); bx(g, M.paint('#e2b93b'), px - 0.3, 0.021, 0.3, px + 0.3, 0.025, 0.36); } // saugos žymėjimas
  };
  B['dujine-kaitlente'] = (g, w, d, h, c, c2, l, q) => {
    const steel = /^#b9b/i.test(c), S = seg(q);
    bx(g, mat(c, { roughness: steel ? 0.3 : 0.08, metalness: steel ? 0.85 : 0.1 }), -w / 2, 0, -d / 2, w / 2, h * 0.3, d / 2);
    const P = l === 1 ? [[-0.16, -0.11, 0.05], [0.16, -0.11, 0.04], [-0.16, 0.1, 0.04], [0.16, 0.1, 0.05]] : [[-0.2, -0.12, 0.04], [0.2, -0.12, 0.045], [-0.2, 0.1, 0.045], [0.2, 0.1, 0.04], [0, -0.02, 0.065]];
    P.forEach(([x, z, r]) => { cy(g, M.metal('#8d9196'), x, z, h * 0.3, h * 0.5, r, S); cy(g, M.dark(), x, z, h * 0.5, h * 0.62, r * 0.7, S); if (l === 3) { const T = T3(), f = new T.Mesh(new T.TorusGeometry(r * 0.95, 0.004, 4, S), M.glow('#3f8cff', 2.2)); f.rotation.x = Math.PI / 2; f.position.set(x, h * 0.58, z); add(g, f); } // degiklis (premium – su liepsna)
      [0, 1].forEach((k) => { const b = bx(g, M.dark(), -r * 1.7, h * 0.62, -0.006, r * 1.7, h * 0.95, 0.006); b.position.set(x, h * 0.78, z); b.rotation.y = k * Math.PI / 2; }); }); // ketaus grotelės
    const nk = P.length; for (let i = 0; i < nk; i++) cy(g, M.metal(), -w * 0.3 + (w * 0.6 * i) / (nk - 1), d / 2 - 0.04, h * 0.3, h * 0.75, 0.014, 10); // rankenėlės
  };
  B['kavos-aparatas'] = (g, w, d, h, c, c2, l, q) => {
    const steel = /^#b9b/i.test(c), f = mat(c, { roughness: steel ? 0.3 : 0.08, metalness: steel ? 0.85 : 0.1 }), ac = M.metal(c2 || '#c9ced6');
    bx(g, M.dark(), -w / 2, 0, -d / 2, w / 2, h, d / 2 - 0.02); bx(g, f, -w / 2, 0, d / 2 - 0.02, w / 2, h, d / 2);
    bx(g, M.dark(), -w * 0.3, h * 0.08, d / 2 - 0.16, w * 0.3, h * 0.62, d / 2 + 0.001); // niša puodeliui
    bx(g, ac, -0.06, h * 0.5, d / 2 - 0.1, 0.06, h * 0.62, d / 2 - 0.02); [-0.025, 0.025].forEach((x) => cy(g, ac, x, d / 2 - 0.06, h * 0.42, h * 0.5, 0.008, 8)); // išpylimo antgalis
    bx(g, ac, -w * 0.28, h * 0.08, d / 2 - 0.15, w * 0.28, h * 0.1, d / 2 + 0.01); // padėklas
    bx(g, M.glow('#9fe8ff', 0.9), -w * 0.18, h * 0.72, d / 2, w * 0.18, h * 0.9, d / 2 + 0.002); // ekranas
    if (l >= 2) { cy(g, M.paint('#f4f4f0'), 0, d / 2 - 0.06, h * 0.1, h * 0.26, 0.035, seg(q), 0.04); [-1, 1].forEach((s) => cy(g, ac, s * w * 0.36, d / 2 + 0.008, h * 0.76, h * 0.86, 0.02, 12).rotation.x = Math.PI / 2); } // puodelis, rankenėlės
    if (l === 3) { bx(g, M.glass(), w * 0.32, h * 0.1, d / 2 - 0.14, w * 0.44, h * 0.5, d / 2 - 0.02); bx(g, M.paint('#f4f4f0'), w * 0.33, h * 0.1, d / 2 - 0.13, w * 0.43, h * 0.32, d / 2 - 0.03); } // pieno indas
  };
  B['lietaus-galva'] = (g, w, d, h, c, c2, l, q) => {
    const m = mat(c, { roughness: /^#(1c1|f2f)/i.test(c) ? 0.5 : 0.18, metalness: /^#f2f/i.test(c) ? 0.1 : 0.9 }), S = seg(q), z0 = -d / 2 + 0.03, hz = d / 2 - (l === 3 ? 0.2 : 0.15);
    cy(g, m, 0, z0, 0.1, h, 0.012, 8); cyH(g, m, 0, h - 0.012, (z0 + hz) / 2, hz - z0, 0.012, 'z', 8); cy(g, m, 0, hz, h - 0.06, h - 0.012, 0.012, 8); // stovas ir alkūnė
    if (l === 3) bx(g, m, -0.2, h - 0.075, hz - 0.2, 0.2, h - 0.06, hz + 0.2); else cy(g, m, 0, hz, h - 0.072, h - 0.06, l === 1 ? 0.1 : 0.15, S); // lietaus galva
    bx(g, m, -0.13, 0.06, z0 - 0.02, 0.13, 0.12, z0 + 0.05); [-1, 1].forEach((s) => cyH(g, m, s * 0.15, 0.09, z0 + 0.015, 0.05, 0.022, 'x', 10)); // termostatinis maišytuvas
    if (l >= 2) { cy(g, m, 0.1, z0 + 0.03, 0.55, 0.78, 0.011, 8).rotation.x = -0.35; cy(g, m, 0.1, z0 + 0.075, 0.78, 0.8, 0.04, S).rotation.x = -0.35; bx(g, m, 0.085, 0.5, z0 - 0.01, 0.115, 0.56, z0 + 0.03); cy(g, M.metal('#8d9196'), 0.16, z0 + 0.02, 0.12, 0.55, 0.006, 6); } // rankinis dušas su žarna
    if (l === 3) bx(g, M.glass(), -w / 2 + 0.02, 0.3, z0 + 0.03, w / 2 - 0.02, 0.31, z0 + 0.15); // stiklo lentynėlė
  };
  B['grindinis-konvektorius'] = (g, w, d, h, c, c2, l, q) => {
    const wood = /^#(b98|5f3)/i.test(c), m = wood ? M.wood(c) : mat(c, { roughness: 0.35, metalness: 0.7 }), n = q === 'low' ? 14 : q === 'medium' ? 28 : Math.round(w / 0.03);
    bx(g, M.dark(), -w / 2, 0, -d / 2, w / 2, h * 0.5, d / 2); bx(g, m, -w / 2, h * 0.5, -d / 2, w / 2, h, -d / 2 + 0.015); bx(g, m, -w / 2, h * 0.5, d / 2 - 0.015, w / 2, h, d / 2); bx(g, m, -w / 2, h * 0.5, -d / 2, -w / 2 + 0.015, h, d / 2); bx(g, m, w / 2 - 0.015, h * 0.5, -d / 2, w / 2, h, d / 2);
    if (l === 3) for (let i = 0; i < Math.round(n / 4); i++) bx(g, m, -w / 2 + 0.02, h * 0.6, -d / 2 + 0.02 + ((d - 0.04) * (i + 0.2)) / Math.round(n / 4), w / 2 - 0.02, h, -d / 2 + 0.02 + ((d - 0.04) * (i + 0.7)) / Math.round(n / 4)); // išilginės grotelės
    else for (let i = 0; i < n; i++) bx(g, m, -w / 2 + 0.02 + ((w - 0.04) * (i + 0.2)) / n, h * 0.6, -d / 2 + 0.018, -w / 2 + 0.02 + ((w - 0.04) * (i + 0.7)) / n, h, d / 2 - 0.018); // skersinės grotelės
    if (l >= 2) bx(g, M.glow('#ff8a2a', 0.5), -w / 2 + 0.03, h * 0.5, -0.01, w / 2 - 0.03, h * 0.55, 0.01);
  };
  B['lubu-rozete'] = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q) + 8, r = Math.min(w, d) / 2, m = M.paint(c), ak = c2 ? mat(c2, { roughness: 0.35, metalness: 0.6 }) : M.paint(lighten(c, -0.08));
    cy(g, m, 0, 0, h * 0.7, h, r, S); cy(g, ak, 0, 0, h * 0.45, h * 0.7, r * 0.82, S); cy(g, m, 0, 0, h * 0.2, h * 0.45, r * 0.6, S); cy(g, ak, 0, 0, 0, h * 0.2, r * 0.22, S);
    if (l >= 2) { const n = l === 3 ? 16 : 8; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, p = sph(g, i % 2 ? ak : m, Math.cos(a) * r * 0.72, h * 0.5, Math.sin(a) * r * 0.72, r * 0.13, 8); p.scale.set(1, 0.3, 0.55); p.rotation.y = -a; } } // lapeliai
    if (l === 3) { const n = q === 'low' ? 8 : 24; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; sph(g, ak, Math.cos(a) * r * 0.93, h * 0.72, Math.sin(a) * r * 0.93, r * 0.035, 6); } } // perlų juosta
  };
  B.veidrodis = (g, w, d, h, c, c2, l, q, vi) => {
    const T = T3(), S = seg(q) + 12, mr = mat('#e9f1f4', { roughness: 0.12, metalness: 0.55 }), wood = /^#b98/i.test(c), fr = wood ? M.wood(c) : mat(c, { roughness: 0.35, metalness: /^#(c9a|b89|d2b|b07)/i.test(c) ? 0.8 : 0.2 }), R0 = Math.min(w, h) / 2, y = h / 2, t = l === 1 ? 0.02 : 0.035, z0 = -d / 2;
    const disc = (m, r, zz, sg, sx, sy) => { const o = cyH(g, m, 0, y, zz, 0.012, r, 'z', sg || S); if (sx) o.scale.set(sx, 1, sy); return o; };
    const rect = (m, x0, y0, x1, y1, zz) => bx(g, m, x0, y0, zz, x1, y1, zz + 0.012);
    if (l === 3 && vi !== 8) bx(g, M.glow('#fff1cf', 1.2), -w / 2 + 0.06, y - h * 0.4, z0 - 0.002, w / 2 - 0.06, y + h * 0.4, z0 + 0.004); // foninis LED apšvietimas
    if (vi === 0 || vi === 1) { const fw = vi ? 0.09 : t; disc(fr, R0, z0); disc(mr, R0 - fw, z0 + 0.006); }
    else if (vi === 2 || vi === 7 || vi === 9) { const ww = vi === 7 ? w * 0.34 : w / 2, hh = h / 2; rect(fr, -ww, y - hh, ww, y + hh, z0); rect(mr, -ww + t, y - hh + t, ww - t, y + hh - t, z0 + 0.006);
      if (vi === 9) { [-1, 0, 1].forEach((k) => { if (k) bx(g, fr, k * ww * 0.34 - 0.008, y - hh, z0 + 0.012, k * ww * 0.34 + 0.008, y + hh, z0 + 0.024); }); [-0.25, 0.25].forEach((k) => bx(g, fr, -ww, y + k * h - 0.008, z0 + 0.012, ww, y + k * h + 0.008, z0 + 0.024)); } }
    else if (vi === 3) { const ww = w * 0.36, top = h - ww; rect(fr, -ww, 0, ww, top, z0); const a = cyH(g, fr, 0, top, z0 + 0.006, 0.012, ww, 'z', S); rect(mr, -ww + t, t, ww - t, top, z0 + 0.006); cyH(g, mr, 0, top, z0 + 0.012, 0.012, ww - t, 'z', S); }
    else if (vi === 4) { const o1 = disc(fr, h / 2, z0); o1.scale.set(w * 0.62 / h, 1, 1); const o2 = disc(mr, h / 2 - t, z0 + 0.006); o2.scale.set(w * 0.62 / h, 1, 1); }
    else if (vi === 5) { const n = q === 'low' ? 12 : 28; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, len = R0 * (i % 2 ? 0.3 : 0.46), rc = R0 * 0.54 + len / 2, b = new T.Mesh(new T.BoxGeometry(0.014, len, 0.008), fr); b.position.set(Math.cos(a) * rc, y + Math.sin(a) * rc, z0 + 0.006); b.rotation.z = a - Math.PI / 2; add(g, b); } disc(fr, R0 * 0.58, z0 + 0.004); disc(mr, R0 * 0.52, z0 + 0.01); }
    else if (vi === 6) { disc(fr, R0, z0, 6); disc(mr, R0 - t * 1.3, z0 + 0.006, 6); }
    else { rect(mr, -w / 2, y - h / 2, w / 2, y + h / 2, z0 + 0.004); [-1, 1].forEach((s) => bx(g, M.glow('#eaf6ff', 1.8), s * (w / 2 - 0.05) - 0.012, y - h / 2 + 0.06, z0 + 0.016, s * (w / 2 - 0.05) + 0.012, y + h / 2 - 0.06, z0 + 0.018)); } // be rėmo su LED
  };
  B.augalas = (g, w, d, h, c, c2, l, q, vi) => {
    const T = T3(), S = seg(q), k = l === 1 ? 0.6 : l === 2 ? 0.8 : 1, H = h * k, pr = Math.min(w, d) * 0.3 * (0.75 + 0.25 * k), ph = Math.min(0.42, H * 0.28), zal = (t) => M.fabric(t || '#3f7a3a');
    const pot = (x, z, r, hh) => { const glass = /^#cfe/i.test(c); cy(g, glass ? M.glass() : /^#c8a/i.test(c) ? M.fabric(c) : M.stone(c), x, z, 0, hh, r * 0.78, S, r); cy(g, M.stone('#3b2c22'), x, z, hh - 0.02, hh + 0.006, r * 0.9, S); };
    const lapas = (x, y, z, r, col, sx, sy, sz, rx, rz) => { const o = sph(g, zal(col), x, y, z, r, q === 'low' ? 6 : 10); o.scale.set(sx || 1, sy || 1, sz || 1); if (rx) o.rotation.x = rx; if (rz) o.rotation.z = rz; return o; };
    if (vi !== 8) pot(0, 0, pr, ph);
    if (l === 3 && vi !== 8) { cy(g, M.wood('#b98452'), 0, 0, -0.0, 0.02, pr * 1.15, S); } // padėklas
    const top = H - ph;
    if (vi === 0) { cy(g, M.wood('#6b4a33'), 0, 0, ph, ph + top * 0.55, 0.025, 8); const n = q === 'low' ? 5 : 11; for (let i = 0; i < n; i++) lapas(Math.cos(i * 2.4) * top * 0.16, ph + top * (0.55 + 0.4 * ((i * 37) % 100) / 100), Math.sin(i * 2.4) * top * 0.16, top * 0.14, i % 2 ? '#2f6b34' : '#3f8a3a', 1, 1.2, 1); }
    else if (vi === 1) { const n = q === 'low' ? 5 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, r = top * (0.2 + 0.12 * (i % 3)), yy = ph + top * (0.35 + 0.5 * (i / n)); cy(g, zal('#2f6b34'), Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, ph, yy, 0.008, 4).rotation.z = -Math.cos(a) * 0.3; lapas(Math.cos(a) * r, yy, Math.sin(a) * r, top * 0.17, i % 2 ? '#2a5e30' : '#357a3a', 1, 0.08, 0.8, Math.sin(a) * 0.5, -Math.cos(a) * 0.5); } }
    else if (vi === 2) { cy(g, M.wood('#8a6a45'), 0, 0, ph, ph + top * 0.6, 0.04, 8, 0.03); const n = q === 'low' ? 6 : 10; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, f = bx(g, zal(i % 2 ? '#3f8a3a' : '#2f6b34'), 0, -0.006, -0.05, top * 0.55, 0.006, 0.05); f.geometry.translate(top * 0.275 - top * 0.275, 0, 0); f.position.set(Math.cos(a) * top * 0.2, ph + top * 0.72, Math.sin(a) * top * 0.2); f.rotation.y = -a; f.rotation.z = -0.5; } }
    else if (vi === 3) { const n = q === 'low' ? 5 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, o = cy(g, zal(i % 2 ? '#2f5e34' : '#5a8a3f'), Math.cos(a) * pr * 0.35, Math.sin(a) * pr * 0.35, ph, ph + top * (0.6 + 0.4 * ((i * 53) % 100) / 100), 0.03, 4, 0.004); o.scale.set(1, 1, 0.25); o.rotation.y = a; } }
    else if (vi === 4) { cy(g, zal('#4a7a45'), 0, 0, ph, ph + top * 0.85, pr * 0.35, S); sph(g, zal('#4a7a45'), 0, ph + top * 0.85, 0, pr * 0.35, S); [-1, 1].forEach((s) => { cyH(g, zal('#4a7a45'), s * pr * 0.5, ph + top * (0.4 + (s > 0 ? 0.12 : 0)), 0, pr * 0.5, pr * 0.2, 'x', 8); cy(g, zal('#4a7a45'), s * pr * 0.75, 0, ph + top * (0.4 + (s > 0 ? 0.12 : 0)), ph + top * (0.62 + (s > 0 ? 0.12 : 0)), pr * 0.2, 8); }); }
    else if (vi === 5) { cy(g, M.wood('#7a6a55'), 0, 0, ph, ph + top * 0.6, 0.02, 6); const n = q === 'low' ? 8 : 18; for (let i = 0; i < n; i++) lapas(Math.cos(i * 2.4) * top * 0.2 * ((i % 3) / 2), ph + top * (0.55 + 0.42 * ((i * 29) % 100) / 100), Math.sin(i * 2.4) * top * 0.2 * ((i % 3) / 2), top * 0.07, i % 2 ? '#7f9468' : '#9aaa82', 1.6, 0.6, 1); }
    else if (vi === 6) { const n = q === 'low' ? 3 : 6; for (let i = 0; i < n; i++) { const a = i * 2.1, x = Math.cos(a) * pr * 0.4, z = Math.sin(a) * pr * 0.4, hh = top * (0.7 + 0.3 * ((i * 41) % 100) / 100); cy(g, zal('#8aa04a'), x, z, ph, ph + hh, 0.012, 6); for (let j = 1; j < 4; j++) lapas(x + 0.06, ph + hh * (0.4 + j * 0.18), z, top * 0.07, '#4f8a3a', 1.8, 0.25, 0.6, 0, 0.4); } }
    else if (vi === 7) { const n = q === 'low' ? 8 : 16; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, FL = Math.max(pr * 1.8, top * 0.6), f = new T.Mesh(new T.BoxGeometry(FL, 0.008, 0.07), zal(i % 2 ? '#3f8a3a' : '#2f6b34')); f.geometry.translate(FL / 2, 0, 0); f.position.set(0, ph + 0.03, 0); f.rotation.y = -a; f.rotation.z = 0.45 + 0.3 * (i % 2); add(g, f); } }
    else if (vi === 8) { [[-0.18, 0], [0.16, 0.08], [0, -0.16]].forEach(([x, z], i) => { const r = pr * (0.42 - i * 0.05), hh = ph * 0.45; pot(x, z, r, hh); const n = q === 'low' ? 5 : 9; for (let j = 0; j < n; j++) { const a = (j * 2 * Math.PI) / n; lapas(x + Math.cos(a) * r * 0.5, hh + 0.02, z + Math.sin(a) * r * 0.5, r * 0.3, ['#6f9a6a', '#8aa88a', '#4f8a5a'][i], 1, 0.5, 0.6, 0, 0).rotation.y = -a; } sph(g, zal(['#6f9a6a', '#8aa88a', '#4f8a5a'][i]), x, hh + 0.04, z, r * 0.25, 8); }); }
    else { [-1, 1].forEach((s) => lapas(s * pr * 0.6, ph + 0.03, 0, pr * 0.6, '#2f6b34', 1.3, 0.12, 0.6, 0, -s * 0.3)); const st = cy(g, zal('#5a8a3f'), 0, 0, ph, ph + top * 0.9, 0.006, 5); st.rotation.z = -0.12; const n = q === 'low' ? 3 : 6; for (let i = 0; i < n; i++) { const yy = ph + top * (0.5 + 0.42 * (i / n)), x = (yy - ph) * 0.12 + 0.02; const f = sph(g, mat(i % 2 ? '#f3d9ea' : '#e6a8cf', { roughness: 0.6 }), x + (i % 2 ? 0.05 : -0.02), yy, (i % 2 ? 0.03 : -0.03), top * 0.07, 8); f.scale.set(1, 0.9, 0.35); sph(g, mat('#c9508f', { roughness: 0.6 }), x + (i % 2 ? 0.05 : -0.02), yy, (i % 2 ? 0.045 : -0.045), top * 0.02, 6); } } // orchidėja
  };
  B.skalbykla = (g, w, d, h, c, c2, l, q, vi) => {
    const wood = /^#b98/i.test(c), m = wood ? M.wood(c) : M.paint(c), ap = M.gloss(c2 || '#f2f2ef'), S = seg(q), kolona = vi < 5;
    const masina = (x0, y0, dz) => { bx(g, ap, x0, y0, -d / 2 + 0.02, x0 + 0.6, y0 + 0.85, d / 2 - 0.04); cyH(g, M.dark(), x0 + 0.3, y0 + 0.4, d / 2 - 0.035, 0.02, 0.2, 'z', S); cyH(g, dz ? mat('#55585c', { roughness: 0.1, transparent: true, opacity: 0.6 }) : mat('#9fc7e0', { roughness: 0.1, transparent: true, opacity: 0.6 }), x0 + 0.3, y0 + 0.4, d / 2 - 0.028, 0.02, 0.15, 'z', S); bx(g, M.dark(), x0 + 0.05, y0 + 0.72, d / 2 - 0.04, x0 + 0.55, y0 + 0.81, d / 2 - 0.036); bx(g, M.glow('#9fe8ff', 0.8), x0 + 0.34, y0 + 0.74, d / 2 - 0.036, x0 + 0.5, y0 + 0.79, d / 2 - 0.034); };
    if (kolona) { masina(-w / 2 + 0.02, 0.02, false); masina(-w / 2 + 0.02, 0.9, true); bx(g, m, -w / 2, 0, -d / 2, -w / 2 + 0.02, h, d / 2 - 0.04); bx(g, m, -w / 2 + 0.62, 0, -d / 2, -w / 2 + 0.64, h, d / 2 - 0.04); bx(g, m, -w / 2, 1.77, -d / 2, -w / 2 + 0.64, h, d / 2 - 0.04); // kolonos korpusas
      bx(g, m, -w / 2 + 0.66, 0, -d / 2, w / 2, h, d / 2 - 0.04); bx(g, M.dark(), -w / 2 + 0.66, h * 0.5 - 0.002, d / 2 - 0.04, w / 2, h * 0.5 + 0.002, d / 2 - 0.038); [0.3, 0.7].forEach((k) => bx(g, M.metal(), w / 2 - 0.1, h * k - 0.08, d / 2 - 0.04, w / 2 - 0.085, h * k + 0.08, d / 2 - 0.015)); } // aukšta spinta
    else { masina(-w / 2 + 0.02, 0.02, false); masina(-w / 2 + 0.66, 0.02, true); bx(g, wood ? m : M.stone('#d9d5cc'), -w / 2, 0.88, -d / 2, w / 2, 0.92, d / 2); // stalviršis
      bx(g, m, -w / 2, 1.45, -d / 2, w / 2, h, -d / 2 + 0.34); [-0.5, 0, 0.5].forEach((k) => bx(g, M.dark(), k * w * 0.66 - 0.002, 1.45, -d / 2 + 0.34, k * w * 0.66 + 0.002, h, -d / 2 + 0.342)); } // pakabinamos spintelės
    if (l >= 2) { if (kolona) bx(g, M.fabric('#d9cfc0'), w / 2 - 0.5, h * 0.5 + 0.05, d / 2 - 0.3, w / 2 - 0.1, h * 0.5 + 0.3, d / 2 - 0.06); else { bx(g, M.metal(), w * 0.1, 0.92, -0.2, w * 0.42, 0.93, 0.16); cy(g, M.metal(), w * 0.26, -0.24, 0.92, 1.2, 0.012, 8); } } // skalbinių krepšys arba plautuvė
    if (l === 3) { if (!kolona) { cyH(g, M.metal(), 0, 1.4, -d / 2 + 0.2, w - 0.1, 0.01, 'x', 6); bx(g, M.glow('#fff1cf', 1.4), -w / 2 + 0.05, 1.44, -d / 2 + 0.05, w / 2 - 0.05, 1.45, -d / 2 + 0.3); } else bx(g, M.glow('#fff1cf', 1.4), -w / 2 + 0.68, h - 0.012, d / 2 - 0.05, w / 2 - 0.02, h - 0.002, d / 2 - 0.04); } // džiovinimo strypas, LED
  };

  /* ---------- 2 ratas, 2 dalis: šildymas, langų priedai, dekoras, šviestuvai, katilai ---------- */
  B.radiatorius = (g, w, d, h, c, c2, l, q, vi) => {
    const veidr = vi === 9, m = veidr ? mat('#e9f1f4', { roughness: 0.12, metalness: 0.55 }) : mat(c, { roughness: 0.4, metalness: vi === 6 ? 0.7 : 0.15 }), z0 = -d / 2 + 0.03;
    if (vi <= 3) { const hh = 0.6; bx(g, m, -w / 2, 0, z0, w / 2, hh, d / 2); const n = q === 'low' ? 8 : 22; for (let i = 0; i < n; i++) bx(g, mat(lighten(c, -0.08), { roughness: 0.4 }), -w / 2 + 0.02 + ((w - 0.04) * i) / n, 0.03, d / 2, -w / 2 + 0.02 + ((w - 0.04) * (i + 0.45)) / n, hh - 0.03, d / 2 + 0.004); if (l >= 2) bx(g, m, -w / 2, hh, z0 + 0.01, w / 2, hh + 0.012, d / 2 - 0.005); cy(g, M.metal(), w / 2 - 0.03, 0, hh * 0.85, hh * 0.85 + 0.06, 0.02, 8).rotation.z = Math.PI / 2; } // plokštinis
    else if (vi <= 6 || veidr) { const ww = 0.5, n = veidr ? 1 : (q === 'low' ? 5 : 9); if (veidr) bx(g, m, -ww / 2, 0, z0, ww / 2, h, d / 2); else for (let i = 0; i < n; i++) cy(g, m, -ww / 2 + (ww * (i + 0.5)) / n, 0, 0.02, h, l === 3 ? 0.02 : 0.016, 10); [0.02, h - 0.03].forEach((y) => bx(g, m, -ww / 2, y - 0.012, -0.02, ww / 2, y + 0.012, 0.02)); if (l >= 2 && !veidr) cyH(g, M.metal(), 0, h * 0.5, d / 2 + 0.03, ww * 1.1, 0.008, 'x', 6); } // vertikalus
    else { const n = q === 'low' ? 6 : 12, hh = 0.75; for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; [-0.03, 0.03].forEach((z) => cy(g, m, x, z, 0.1, hh, 0.022, 8)); sph(g, m, x, hh, 0, 0.035, 8); sph(g, m, x, 0.1, 0, 0.035, 8); } [-1, 1].forEach((sx) => cy(g, m, sx * (w / 2 - 0.05), 0, 0, 0.1, 0.02, 6)); if (l === 3) cy(g, M.metal('#b8964a'), w / 2, 0, hh * 0.2, hh * 0.2 + 0.07, 0.022, 8); } // retro ketinis
  };
  B['ranksluosciu-dziovintuvas'] = (g, w, d, h, c, c2, l, q) => {
    const m = mat(c, { roughness: /^#(f2f|1c1)/i.test(c) ? 0.5 : 0.18, metalness: /^#f2f/i.test(c) ? 0.1 : 0.9 }), n = l === 1 ? 6 : q === 'low' ? 8 : 14, ww = l === 3 ? w : w * 0.85;
    [-1, 1].forEach((s) => cy(g, m, s * ww / 2, 0, 0, h, 0.014, 8));
    for (let i = 0; i < n; i++) { if (l >= 2 && i % 5 === 4) continue; cyH(g, m, 0, 0.06 + ((h - 0.12) * i) / (n - 1), 0, ww, 0.01, 'x', 8); }
    [-1, 1].forEach((s) => [0.1, h - 0.1].forEach((y) => cyH(g, m, s * ww / 2, y, -d / 4, d / 2, 0.008, 'z', 6)));
    if (l >= 2) { bx(g, M.fabric('#e9e6df'), -ww * 0.38, h * 0.45, 0.012, ww * 0.38, h * 0.8, 0.03); bx(g, M.fabric('#e9e6df'), -ww * 0.38, h * 0.5, -0.03, ww * 0.38, h * 0.8, -0.012); } // rankšluostis
    if (l === 3) { bx(g, m, -ww / 2, h, -d / 2, ww / 2, h + 0.012, d / 2 + 0.12); bx(g, M.dark(), ww / 2 - 0.02, 0.02, 0.014, ww / 2 + 0.04, 0.1, 0.05); } // lentynėlė, termostatas
  };
  B.gartraukis = (g, w, d, h, c, c2, l, q, vi) => {
    const steel = /^#(b9b|a9a)/i.test(c), m = mat(c, { roughness: steel ? 0.3 : 0.12, metalness: steel ? 0.85 : 0.1 }), S = seg(q);
    if (vi <= 2) { bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.06, d / 2); const T = T3(), py = new T.Mesh(new T.CylinderGeometry(0.16, Math.min(w, d) * 0.7, 0.3, 4), m); py.rotation.y = Math.PI / 4; py.scale.set(w / d, 1, 1); py.position.set(0, 0.21, -d * 0.1); add(g, py); bx(g, m, -0.13, 0.3, -d / 2 + 0.02, 0.13, h, -d / 2 + 0.28); } // kamininis
    else if (vi <= 4) { const T = T3(), pl = new T.Mesh(new T.BoxGeometry(w, 0.5, 0.03), m); pl.position.set(0, 0.28, -d / 2 + 0.2); pl.rotation.x = -0.5; add(g, pl); bx(g, M.dark(), -w / 2 + 0.05, 0.0, -d / 2, w / 2 - 0.05, 0.5, -d / 2 + 0.1); bx(g, m, -0.12, 0.5, -d / 2, 0.12, h, -d / 2 + 0.2); } // pasviręs stiklinis
    else if (vi <= 6) { cy(g, m, 0, 0, 0, h * 0.75, 0.19, S); cy(g, M.dark(), 0, 0, -0.005, 0.0, 0.17, S); cy(g, m, 0, 0, h * 0.75, h, 0.07, 10); } // salos cilindrinis
    else { bx(g, m, -w / 2, h - 0.12, -d / 2, w / 2, h - 0.08, d / 2 - 0.1); bx(g, M.dark(), -w / 2 + 0.03, h - 0.125, -d / 2 + 0.03, w / 2 - 0.03, h - 0.12, d / 2 - 0.13); } // įmontuojamas (po spintele)
    if (vi <= 4) [-1, 1].forEach((s) => sph(g, M.glow('#fff1cf', l === 1 ? 0.8 : 1.8), s * w * 0.25, -0.002, 0, 0.02, 6));
    if (l >= 2 && vi <= 4) bx(g, M.glow('#9fe8ff', 0.9), -0.12, 0.015, d / 2, 0.12, 0.045, d / 2 + 0.002);
    if (l === 3 && vi <= 2) bx(g, M.glass(), -w / 2 - 0.05, 0.06, -d / 2, w / 2 + 0.05, 0.066, d / 2 + 0.06);
  };
  B.roletai = (g, w, d, h, c, c2, l, q) => {
    const kh = l === 3 ? 0.1 : 0.07, low = h * 0.3, fm = M.fabric(c);
    bx(g, l === 1 ? M.metal('#c9ced6') : M.paint(lighten(c, -0.1)), -w / 2, h - kh, -d / 2, w / 2, h, d / 2); // kasetė arba vamzdis
    if (l === 2) { const n = q === 'low' ? 6 : 12; for (let i = 0; i < n; i++) bx(g, i % 2 ? mat(c, { roughness: 1, transparent: true, opacity: 0.35 }) : fm, -w / 2 + 0.02, low + ((h - kh - low) * i) / n, -0.003, w / 2 - 0.02, low + ((h - kh - low) * (i + 1)) / n, 0.003); } // „diena–naktis“ juostos
    else bx(g, fm, -w / 2 + 0.02, low, -0.003, w / 2 - 0.02, h - kh, 0.003);
    bx(g, M.metal('#c9ced6'), -w / 2 + 0.02, low - 0.025, -0.012, w / 2 - 0.02, low, 0.012);
    if (l === 3) [-1, 1].forEach((s) => bx(g, M.paint(lighten(c, -0.1)), s * (w / 2 - 0.01) - 0.01, 0, -0.015, s * (w / 2 - 0.01) + 0.01, h - kh, 0.015)); else cy(g, M.paint('#e8e8e4'), w / 2 - 0.02, d / 2, h * 0.45, h - kh, 0.003, 4); // kreipiančiosios arba grandinėlė
  };
  B['vidaus-zaliuzes'] = (g, w, d, h, c, c2, l, q) => {
    const wood = /^#(b98|5f3|c8a|e2d)/i.test(c), m = wood ? M.wood(c) : mat(c, { roughness: 0.4, metalness: 0.3 });
    bx(g, m, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2);
    if (l === 3) { const n = q === 'low' ? 8 : Math.round(w / 0.09); for (let i = 0; i < n; i++) { const b = bx(g, m, -0.04, 0.03, -0.002, 0.04, h - 0.05, 0.002); b.position.set(-w / 2 + (w * (i + 0.5)) / n, (h - 0.02) / 2, 0); b.rotation.y = 0.6; } } // vertikalios
    else { const st = l === 2 ? 0.05 : 0.025, n = q === 'low' ? 12 : Math.round((h - 0.1) / st * 0.8); for (let i = 0; i < n; i++) { const b = bx(g, m, -w / 2 + 0.01, -0.0015, -st / 2, w / 2 - 0.01, 0.0015, st / 2); b.position.set(0, 0.06 + ((h - 0.12) * i) / (n - 1), 0); b.rotation.x = 0.55; } bx(g, m, -w / 2 + 0.01, 0.02, -0.02, w / 2 - 0.01, 0.045, 0.02); [-1, 1].forEach((s) => cy(g, M.paint('#e8e8e4'), s * w * 0.3, 0, 0.04, h - 0.04, 0.002, 4)); } // horizontalios
  };
  B.paveikslas = (g, w, d, h, c, c2, l, q, vi) => {
    const fr = /^#(b98|5f3)/i.test(c) ? M.wood(c) : mat(c, { roughness: 0.4, metalness: /^#(c9a|b07|b9b)/i.test(c) ? 0.7 : 0.1 }), z0 = -d / 2, t = l === 1 ? 0.015 : 0.03;
    const PAL = [['#d9a05a', '#2f5d8a', '#e9e2d0', '#1c1d1f'], ['#9fc3df', '#e8d9a8', '#5a8a4a', '#3a5a3a'], ['#e3a3b0', '#f2d24b', '#3b7fc4', '#f4f1e8'], ['#1c1d1f', '#c9a85a', '#f4f1e8', '#8b8e92'], ['#2f6b8a', '#e9c46a', '#e76f51', '#264653'], ['#f4f1e8', '#8b8e92', '#1c1d1f', '#c9a85a'], ['#f2f2ef', '#8b8e92', '#3a3d41', '#1c1d1f'], ['#f1efe6', '#2f6b46', '#5a9448', '#8a6a45'], ['#b0713f', '#1f4f8a', '#f4f1e8', '#1c1d1f'], ['#22395c', '#e9e2d0', '#b8322c', '#c9a85a']][vi % 10];
    const drobe = (x0, y0, x1, y1, k) => { // rėmas, paspartu (nuo vidutinio lygio) ir kompozicija
      if (vi !== 4) bx(g, fr, x0, y0, z0, x1, y1, z0 + 0.02); const p = l >= 2 && vi !== 4 && vi !== 9 ? t + (x1 - x0) * 0.08 : (vi === 4 ? 0 : t), a0 = x0 + p, b0 = y0 + p, a1 = x1 - p, b1 = y1 - p, z = z0 + 0.021;
      if (p > t) bx(g, M.paint('#f6f4ee'), x0 + t, y0 + t, z0 + 0.02, x1 - t, y1 - t, z); bx(g, M.paint(PAL[2]), a0, b0, z, a1, b1, z + 0.004); const W = a1 - a0, H = b1 - b0, zz = z + 0.004;
      const tipas = (vi + k) % 10;
      if (tipas === 1 || tipas === 6) { bx(g, M.paint(PAL[0]), a0, b0 + H * 0.45, zz, a1, b1, zz + 0.002); bx(g, M.paint(PAL[3]), a0, b0, zz, a1, b0 + H * 0.3, zz + 0.002); cyH(g, M.paint(PAL[1]), a0 + W * 0.7, b0 + H * 0.68, zz + 0.002, 0.002, Math.min(W, H) * 0.1, 'z', 16); }
      else if (tipas === 2) { [[0.3, 0.6, 0.22, 0], [0.62, 0.4, 0.28, 1], [0.45, 0.3, 0.12, 3]].forEach(([fx, fy, r, ci], i) => cyH(g, M.paint(PAL[ci]), a0 + W * fx, b0 + H * fy, zz + 0.001 * (i + 1), 0.002, Math.min(W, H) * r, 'z', 20)); }
      else if (tipas === 3) { for (let i = 0; i < 7; i++) bx(g, M.paint(PAL[i % 2 ? 0 : 1]), a0 + W * (0.1 + i * 0.12), b0 + H * 0.1, zz, a0 + W * (0.1 + i * 0.12) + W * 0.02 * (1 + i % 3), b1 - H * (0.1 + 0.08 * (i % 3)), zz + 0.002); }
      else if (tipas === 7) { for (let i = 0; i < 5; i++) { const lf = sph(g, M.paint(PAL[1 + (i % 2)]), a0 + W * (0.25 + i * 0.13), b0 + H * (0.35 + 0.1 * (i % 3)), zz + 0.002, Math.min(W, H) * 0.14, 10); lf.scale.set(0.45, 1.3, 0.03); lf.rotation.z = -0.5 + i * 0.25; } bx(g, M.paint(PAL[3]), a0 + W * 0.49, b0 + H * 0.08, zz, a0 + W * 0.51, b0 + H * 0.5, zz + 0.002); }
      else if (tipas === 8) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const o = bx(g, M.paint(PAL[(i + j * 2) % 4]), -W * 0.13, -H * 0.13, 0, W * 0.13, H * 0.13, 0.002); o.position.set(a0 + W * (0.2 + i * 0.3), b0 + H * (0.2 + j * 0.3), zz + 0.001); o.rotation.z = ((i + j) % 2) * Math.PI / 4; } }
      else { bx(g, M.paint(PAL[0]), a0 + W * 0.08, b0 + H * 0.12, zz, a0 + W * 0.55, b0 + H * 0.7, zz + 0.002); bx(g, M.paint(PAL[1]), a0 + W * 0.4, b0 + H * 0.35, zz + 0.002, a0 + W * 0.9, b0 + H * 0.9, zz + 0.004); bx(g, M.paint(PAL[3]), a0 + W * 0.2, b0 + H * 0.2, zz + 0.004, a0 + W * 0.75, b0 + H * 0.25, zz + 0.006); }
    };
    if (vi === 4) [-1, 0, 1].forEach((k) => drobe(k * w * 0.34 - w * 0.15, 0, k * w * 0.34 + w * 0.15, h, k + 1)); // triptikas
    else if (vi === 5) { const n = l === 1 ? 4 : 6; for (let i = 0; i < n; i++) { const cx = -w / 2 + (w * (i % 3 + 0.5)) / 3, cy0 = i < 3 ? h * 0.74 : h * 0.26, sw = w * (0.11 + 0.03 * (i % 2)), sh = h * (0.2 + 0.04 * ((i + 1) % 2)); drobe(cx - sw, cy0 - sh, cx + sw, cy0 + sh, i); } } // galerijos siena
    else drobe(-w / 2, 0, w / 2, h, 0);
    if (l === 3 && vi !== 5) { bx(g, M.metal('#b8964a'), -w * 0.2, h + 0.06, z0, w * 0.2, h + 0.08, z0 + 0.1); bx(g, M.glow('#fff1cf', 1.6), -w * 0.18, h + 0.055, z0 + 0.06, w * 0.18, h + 0.06, z0 + 0.1); } // paveikslo šviestuvas
  };
  B.vaza = (g, w, d, h, c, c2, l, q, vi) => {
    const S = seg(q) + 4, glass = /^#cfe/i.test(c), m = glass ? M.glass() : mat(c, { roughness: [0.6, 0.9, 0.85, 0.15, 0.05, 0.8, 0.2, 0.3, 0.95, 0.5][vi % 10], metalness: vi === 7 ? 0.8 : 0 }), k = l === 1 ? 0.7 : 1, R0 = Math.min(w, d) / 2 * k, H = h * 0.6 * k;
    // profiliai: [aukščio dalis, spindulio dalis]
    const PR = [[[0, 0.45], [0.15, 0.5], [0.7, 0.42], [1, 0.3]], [[0, 0.5], [0.3, 1], [0.7, 0.85], [0.85, 0.4], [1, 0.5]], [[0, 0.6], [0.5, 0.7], [1, 0.55]], [[0, 0.4], [0.35, 0.9], [0.75, 0.5], [1, 0.62]], [[0, 0.7], [1, 0.7]], [[0, 0.35], [0.25, 0.9], [0.6, 0.75], [0.8, 0.3], [1, 0.45]], [[0, 0.55], [0.5, 0.7], [0.7, 0.3], [1, 0.22]], [[0, 0.3], [0.2, 0.85], [0.5, 1], [0.8, 0.85], [1, 0.35]], [[0, 0.8], [1, 0.65]], [[0, 0.5], [0.4, 0.8], [0.65, 0.25], [1, 0.2]]][vi % 10];
    for (let i = 0; i < PR.length - 1; i++) cy(g, m, 0, 0, H * PR[i][0], H * PR[i + 1][0], R0 * PR[i][1], S, R0 * PR[i + 1][1]);
    if (l >= 2) { const n = l === 3 ? (q === 'low' ? 4 : 7) : 3, sauso = vi % 2 === 0; for (let i = 0; i < n; i++) { const a = i * 2.4, lean = 0.12 + 0.1 * (i % 3), hh = h * (0.75 + 0.25 * ((i * 37) % 100) / 100) * k, st = cy(g, M.fabric(sauso ? '#b9a27a' : '#4f8a3a'), 0, 0, H * 0.9, hh, 0.004, 4); st.rotation.z = Math.cos(a) * lean; st.rotation.x = Math.sin(a) * lean; const tx = -Math.cos(a) * lean * (hh - H) * 0.5, tz = Math.sin(a) * lean * (hh - H) * 0.5; if (sauso) { const p = sph(g, M.fabric('#d9c9a8'), tx * 2, hh, tz * 2, 0.03, 6); p.scale.set(0.6, 2.2, 0.6); } else sph(g, M.fabric(['#e3a3b0', '#f2d24b', '#f4f1e8', '#c4443b'][i % 4]), tx * 2, hh, tz * 2, 0.035, 8); } } // šakelės arba gėlės
  };
  B.liustra = (g, w, d, h, c, c2, l, q, vi) => {
    const T = T3(), S = seg(q) + 8, m = mat(c, { roughness: 0.35, metalness: /^#(f2f|1c1|232|1e1)/i.test(c) ? 0.2 : 0.8 }), sv = M.glow('#fff1cf', 2), R0 = Math.min(w, d) / 2, tp = [0, 1, 2, 3, 4, 5, 6, 0, 2, 3][vi % 10];
    cy(g, m, 0, 0, h - 0.03, h, 0.06, 12); // lubų gaubtelis
    const ziedas = (r, y, tilt) => { const o = new T.Mesh(new T.TorusGeometry(r, 0.012, 6, S), m); o.rotation.x = Math.PI / 2 + (tilt || 0); o.position.y = y; add(g, o); const s2 = new T.Mesh(new T.TorusGeometry(r - 0.006, 0.006, 4, S), sv); s2.rotation.x = Math.PI / 2 + (tilt || 0); s2.position.y = y - 0.01; add(g, s2); for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3, wr = cy(g, M.metal('#8d9196'), Math.cos(a) * r, Math.sin(a) * r, y, h - 0.03, 0.002, 4); } };
    if (tp === 0) ziedas(R0 * (l === 1 ? 0.7 : 0.95), h * 0.35);
    else if (tp === 1) { ziedas(R0 * 0.95, h * 0.15, 0.12); ziedas(R0 * 0.7, h * 0.4, -0.15); ziedas(R0 * 0.45, h * 0.62, 0.1); }
    else if (tp === 2) { cy(g, m, 0, 0, h * 0.45, h - 0.03, 0.008, 6); sph(g, m, 0, h * 0.45, 0, 0.05, 10); const n = l === 1 ? 6 : l === 2 ? 10 : 14; for (let i = 0; i < n; i++) { const a = i * 2.4, e = (i % 3 - 1) * 0.7, len = R0 * (0.7 + 0.3 * (i % 2)), dir = new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), arm = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, len, 4), m); arm.geometry.translate(0, len / 2, 0); arm.position.set(0, h * 0.45, 0); arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); add(g, arm); sph(g, sv, dir.x * len, h * 0.45 + dir.y * len, dir.z * len, 0.03, 8); } } // sputnik
    else if (tp === 3) { cy(g, m, 0, 0, h * 0.3, h - 0.03, 0.01, 6); sph(g, m, 0, h * 0.3, 0, 0.06, 10); const n = l === 1 ? 5 : l === 2 ? 6 : 8; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n, x = Math.cos(a) * R0 * 0.85, z = Math.sin(a) * R0 * 0.85, arm = cyH(g, m, x / 2, h * 0.28, z / 2, R0 * 0.85, 0.008, 'x', 6); arm.rotation.z = 0; arm.rotation.y = -a; arm.rotation.x = 0; arm.rotation.order = 'YXZ'; arm.rotation.z = Math.PI / 2; cy(g, m, x, z, h * 0.28, h * 0.32, 0.025, 8); cy(g, M.paint('#f4f1e8'), x, z, h * 0.32, h * 0.44, 0.01, 6); sph(g, sv, x, h * 0.46, z, 0.014, 6).scale.set(1, 1.8, 1); } } // klasikinė su žvakėmis
    else if (tp === 4) { cy(g, m, 0, 0, h * 0.7, h - 0.03, 0.008, 6); [[0.95, 0.62, 0.7], [0.7, 0.42, 0.62], [0.42, 0.22, 0.42]].forEach(([r, y0, y1], k) => { cy(g, m, 0, 0, h * y1 - 0.01, h * y1, R0 * r, S); const n = q === 'low' ? 8 : Math.round(18 * r) + 4; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; cy(g, mat('#eaf6fb', { roughness: 0.05, transparent: true, opacity: 0.6 }), Math.cos(a) * R0 * r, Math.sin(a) * R0 * r, h * y0, h * y1 - 0.01, 0.012, 4, 0.004); } }); sph(g, sv, 0, h * 0.5, 0, 0.06, 10); } // krištolinė
    else if (tp === 5) { [-1, 1].forEach((s) => cy(g, M.metal('#8d9196'), s * w * 0.35, 0, h * 0.3, h - 0.03, 0.002, 4)); bx(g, m, -w / 2, h * 0.26, -0.03, w / 2, h * 0.3, 0.03); bx(g, sv, -w / 2 + 0.02, h * 0.25, -0.022, w / 2 - 0.02, h * 0.26, 0.022); } // linijinė
    else { const n = l === 1 ? 5 : l === 2 ? 8 : 12; for (let i = 0; i < n; i++) { const a = i * 2.4, r = R0 * 0.55 * ((i % 3) / 2), y = h * (0.15 + 0.5 * ((i * 37) % 100) / 100); cy(g, M.metal('#8d9196'), Math.cos(a) * r, Math.sin(a) * r, y, h - 0.03, 0.002, 4); sph(g, i % 3 ? mat('#f6efe0', { roughness: 0.2, emissive: '#fff1cf', emissiveIntensity: 0.9 }) : m, Math.cos(a) * r, y, Math.sin(a) * r, 0.07 + 0.02 * (i % 2), 12); } } // rutulių kekė
  };
  B['begeliu-sistema'] = (g, w, d, h, c, c2, l, q, vi) => {
    const m = mat(c, { roughness: 0.4, metalness: /^#(c9a)/i.test(c) ? 0.8 : 0.2 }), sv = M.glow('#fff1cf', 2.2), magn = vi >= 5;
    bx(g, m, -w / 2, h - (magn ? 0.025 : 0.035), -(magn ? 0.012 : 0.018), w / 2, h, magn ? 0.012 : 0.018); // bėgelis
    if (!magn) { const n = [3, 4, 5, 3, 4][vi]; for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; cy(g, m, x, 0, h - 0.075, h - 0.035, 0.008, 6); const sp = cyH(g, m, x, h - 0.12, 0.02, l === 1 ? 0.08 : 0.12, 0.03, 'z', 10); sp.rotation.x = Math.PI / 2 + 0.6 * (i % 2 ? 1 : -1); sph(g, sv, x, h - 0.15, 0.02 + 0.05 * (i % 2 ? -1 : 1), 0.022, 8); } }
    else { const tipas = vi - 5; if (tipas !== 3) [[-0.38, 0.28], [0.12, 0.3]].slice(0, tipas === 2 || tipas === 4 ? 1 : 2).forEach(([fx, fw]) => { bx(g, m, w * fx, h - 0.05, -0.01, w * (fx + fw), h - 0.025, 0.01); bx(g, sv, w * fx + 0.01, h - 0.053, -0.008, w * (fx + fw) - 0.01, h - 0.05, 0.008); }); // linijiniai moduliai
      if (tipas >= 2) { const n = tipas === 3 ? (l === 1 ? 4 : 6) : 3; for (let i = 0; i < n; i++) { const x = tipas === 3 ? -w / 2 + (w * (i + 0.5)) / n : w * (0.05 + i * 0.13); cy(g, m, x, 0, h - 0.09, h - 0.025, 0.014, 8); sph(g, sv, x, h - 0.092, 0, 0.012, 6); } } // taškiniai
      if (l === 3) { cy(g, M.metal('#8d9196'), -w * 0.42, 0, h - 0.2, h - 0.025, 0.002, 4); cy(g, m, -w * 0.42, 0, h - 0.22, h - 0.2, 0.03, 10); sph(g, sv, -w * 0.42, h - 0.225, 0, 0.02, 8); } } // pakabinamas šviestuvėlis
  };
  B['pasto-dezute'] = (g, w, d, h, c, c2, l, q) => {
    const steel = /^#(b9b|8a4)/i.test(c), m = mat(c, { roughness: 0.45, metalness: steel ? 0.7 : 0.25 }), bh = l === 3 ? 0.55 : 0.34, by = h - bh;
    if (l === 3) bx(g, m, -w / 2, 0, -d / 2, w / 2, h, d / 2); else { bx(g, M.metal('#3a3d41'), -0.03, 0, -0.03, 0.03, by, 0.03); bx(g, M.metal('#3a3d41'), -0.12, 0, -0.12, 0.12, 0.012, 0.12); bx(g, m, -w / 2, by, -d / 2, w / 2, h, d / 2); }
    bx(g, M.dark(), -w / 2 + 0.04, h - 0.09, d / 2, w / 2 - 0.04, h - 0.06, d / 2 + 0.004); bx(g, m, -w / 2 + 0.03, h - 0.055, d / 2, w / 2 - 0.03, h - 0.045, d / 2 + 0.03); // lizdas su stogeliu
    cyH(g, M.metal(), w * 0.25, by + bh * 0.3, d / 2 + 0.004, 0.008, 0.012, 'z', 8); bx(g, M.paint('#f4f4f0'), -w * 0.3, by + bh * 0.42, d / 2, w * 0.05, by + bh * 0.56, d / 2 + 0.003); // spynelė, numerio lentelė
    if (l >= 2) cyH(g, m, 0, (l === 3 ? h * 0.45 : by - 0.07), 0, d + 0.06, 0.055, 'z', seg(q)); // laikraščių vamzdis
    if (l === 3) { bx(g, M.dark(), -w / 2 + 0.03, 0.08, d / 2, w / 2 - 0.03, h * 0.36, d / 2 + 0.004); bx(g, M.metal(), -0.05, h * 0.3, d / 2 + 0.004, 0.05, h * 0.32, d / 2 + 0.02); bx(g, M.glow('#9fe8ff', 1), -0.04, h * 0.72, d / 2, 0.04, h * 0.76, d / 2 + 0.003); } // siuntų skyrius
  };
  B['dujinis-katilas'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.gloss(c), -w / 2, 0.12, -d / 2, w / 2, h, d / 2); bx(g, M.dark(), -w * 0.3, 0.2, d / 2, w * 0.3, 0.32, d / 2 + 0.004); bx(g, M.glow('#9fe8ff', 0.9), -w * 0.12, 0.23, d / 2 + 0.004, w * 0.12, 0.29, d / 2 + 0.006);
    const n = l === 1 ? 4 : 5; for (let i = 0; i < n; i++) cy(g, i === 2 ? M.paint('#e2b93b') : M.metal('#b0713f'), -w * 0.32 + (w * 0.64 * i) / (n - 1), -d * 0.1, 0, 0.12, 0.012, 8); // vamzdžiai
    cy(g, M.paint('#f4f4f0'), 0, -d * 0.15, h, h + 0.3, 0.05, 12); // koaksialus dūmtakis
    if (l >= 2) [-1, 1].forEach((s) => cy(g, M.metal(), s * w * 0.2, d / 2 + 0.006, 0.255, 0.265, 0.015, 10).rotation.x = Math.PI / 2);
    if (l === 3) { cy(g, M.gloss('#f4f4f0'), w / 2 + 0.3, -d * 0.1, 0.12 - 1.0, h * 0.6, 0.24, seg(q)); cy(g, M.metal('#b0713f'), w / 2 + 0.04, -d * 0.1, 0.02, 0.06, 0.012, 6).rotation.z = Math.PI / 2; } // karšto vandens talpa
  };
  B['kieto-kuro-katilas'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.paint(c), dk = M.metal('#2a2b2d'), kw = l === 1 ? w * 0.6 : w * 0.5, x0 = -w / 2;
    bx(g, m, x0, 0.08, -d / 2, x0 + kw, h * 0.85, d / 2); bx(g, dk, x0 + 0.03, 0, -d / 2 + 0.03, x0 + kw - 0.03, 0.08, d / 2 - 0.03);
    [[0.14, 0.42], [0.48, 0.78]].forEach(([a, b]) => { bx(g, dk, x0 + kw * 0.15, h * 0.85 * a, d / 2, x0 + kw * 0.85, h * 0.85 * b, d / 2 + 0.02); bx(g, M.metal(), x0 + kw * 0.78, h * 0.85 * (a + b) / 2 - 0.05, d / 2 + 0.02, x0 + kw * 0.81, h * 0.85 * (a + b) / 2 + 0.05, d / 2 + 0.05); }); // durelės
    cy(g, M.metal('#6f7378'), x0 + kw / 2, -d * 0.25, h * 0.85, h + 0.6, 0.09, 12); // dūmtraukis
    if (l >= 2) { const T = T3(), bn = new T.Mesh(new T.CylinderGeometry(0.34, 0.12, 0.5, 4), M.metal('#8d9196')); bn.rotation.y = Math.PI / 4; bn.position.set(w / 2 - 0.3, h * 0.55, 0); add(g, bn); bx(g, M.metal('#8d9196'), w / 2 - 0.54, h * 0.55 + 0.25, -0.24, w / 2 - 0.06, h, 0.24); cyH(g, dk, (x0 + kw + w / 2 - 0.3) / 2, 0.28, 0, w / 2 - 0.3 - (x0 + kw) + 0.2, 0.05, 'x', 8); bx(g, dk, w / 2 - 0.34, 0, -0.04, w / 2 - 0.26, h * 0.4, 0.04); } // granulių bunkeris su sraigtu
    if (l === 3) { bx(g, M.dark(), x0 + kw * 0.2, h * 0.86, d / 2 - 0.2, x0 + kw * 0.8, h * 0.98, d / 2); bx(g, M.glow('#9fe8ff', 0.9), x0 + kw * 0.3, h * 0.89, d / 2, x0 + kw * 0.7, h * 0.95, d / 2 + 0.003); } // valdiklis
  };
  B['saules-kolektorius'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), an = 0.7, len = Math.min(2.0, d / Math.cos(an)), gg = new T.Group(), fr = M.metal(c2 || '#b9bdc2');
    gg.position.set(0, 0.25 + (len / 2) * Math.sin(an), 0); gg.rotation.x = an; g.add(gg);
    bx(gg, fr, -w / 2, -0.04, -len / 2, w / 2, 0.03, len / 2);
    if (l === 3) { const n = q === 'low' ? 8 : 18; for (let i = 0; i < n; i++) cyH(gg, mat('#1c2a44', { roughness: 0.08, metalness: 0.3 }), -w / 2 + 0.06 + ((w - 0.12) * i) / (n - 1), 0.055, 0.03, len - 0.14, 0.024, 'z', 8); bx(gg, fr, -w / 2, 0.02, -len / 2, w / 2, 0.11, -len / 2 + 0.1); } // vakuuminiai vamzdžiai
    else { bx(gg, mat(c, { roughness: 0.1, metalness: 0.4 }), -w / 2 + 0.04, 0.03, -len / 2 + 0.04, w / 2 - 0.04, 0.034, len / 2 - 0.04); if (l === 2) bx(gg, fr, -0.012, 0.034, -len / 2 + 0.04, 0.012, 0.038, len / 2 - 0.04); }
    [-1, 1].forEach((s) => { bx(g, fr, s * (w / 2 - 0.15) - 0.02, 0, -d / 2 + 0.2, s * (w / 2 - 0.15) + 0.02, 0.3, -d / 2 + 0.24); bx(g, fr, s * (w / 2 - 0.15) - 0.02, 0, d / 2 - 0.3, s * (w / 2 - 0.15) + 0.02, Math.min(h, 0.25 + (len - 0.4) * Math.sin(an)), d / 2 - 0.26); });
    if (l >= 2) { cyH(g, M.gloss('#f4f4f0'), 0, Math.min(h, 0.25 + len * Math.sin(an)) + 0.12, -d / 2 + 0.25 - 0.0, w * 0.8, 0.16, 'x', seg(q)); } // termosifoninė talpa viršuje
  };
  B['garso-sistema'] = (g, w, d, h, c, c2, l, q) => {
    const wood = /^#(5f3|b98|7a3)/i.test(c), m = wood ? M.wood(c) : M.gloss(c), dk = M.fabric('#17181a'), S = seg(q);
    const kol = (x, ww, hh, dd, n) => { bx(g, m, x - ww / 2, 0, -d / 2, x + ww / 2, hh, -d / 2 + dd); bx(g, dk, x - ww / 2 + 0.01, hh * 0.08, -d / 2 + dd, x + ww / 2 - 0.01, hh * 0.97, -d / 2 + dd + 0.004); for (let i = 0; i < n; i++) cyH(g, M.metal('#55585c'), x, hh * (0.85 - (0.7 * i) / Math.max(1, n - 1 || 1)) , -d / 2 + dd + 0.008, 0.01, ww * (i === 0 ? 0.16 : 0.34), 'z', S); };
    if (l === 1) { [-1, 1].forEach((s) => { bx(g, M.dark(), s * (w / 2 - 0.2) - 0.13, 0, -d / 2 + 0.05, s * (w / 2 - 0.2) + 0.13, 0.02, -d / 2 + 0.31); cy(g, M.metal('#2a2b2d'), s * (w / 2 - 0.2), -d / 2 + 0.18, 0.02, 0.6, 0.02, 8); const gg = new (T3().Group)(); gg.position.y = 0.6; g.add(gg); bx(gg, m, s * (w / 2 - 0.2) - 0.1, 0, -d / 2 + 0.06, s * (w / 2 - 0.2) + 0.1, 0.32, -d / 2 + 0.3); cyH(gg, M.metal('#55585c'), s * (w / 2 - 0.2), 0.12, -d / 2 + 0.304, 0.01, 0.065, 'z', S); cyH(gg, M.metal('#55585c'), s * (w / 2 - 0.2), 0.25, -d / 2 + 0.304, 0.01, 0.03, 'z', S); }); } // lentyninės ant stovų
    else [-1, 1].forEach((s) => kol(s * (w / 2 - 0.15), 0.24, h, 0.34, 3)); // grindinės
    kol(0, 0.5, 0.18, 0.28, 2); // centrinė
    if (l >= 2) { bx(g, m, w * 0.2, 0, -d / 2, w * 0.2 + 0.36, 0.4, -d / 2 + 0.4); cyH(g, M.metal('#55585c'), w * 0.2 + 0.18, 0.2, -d / 2 + 0.404, 0.012, 0.14, 'z', S); } // žemų dažnių kolonėlė
    if (l === 3) { bx(g, M.dark(), -w * 0.3, 0, -d / 2, -w * 0.3 + 0.43, 0.14, -d / 2 + 0.36); bx(g, M.glow('#9fe8ff', 0.9), -w * 0.3 + 0.12, 0.05, -d / 2 + 0.36, -w * 0.3 + 0.3, 0.1, -d / 2 + 0.363); cyH(g, M.metal(), -w * 0.3 + 0.37, 0.07, -d / 2 + 0.366, 0.012, 0.03, 'z', 12); } // stiprintuvas
  };
  B['kopecios-i-palepe'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), alu = /^#(b9b|3a3)/i.test(c), m = alu ? M.metal(c) : M.wood(c), an = Math.atan2(h - 0.05, d - 0.25), len = Math.hypot(h - 0.05, d - 0.25), gg = new T.Group();
    bx(g, M.paint('#f2f2ef'), -w / 2, h - 0.03, -d / 2, w / 2, h, -d / 2 + 0.04); bx(g, M.paint('#f2f2ef'), -w / 2, h - 0.03, d / 2 - 0.04, w / 2, h, d / 2); [-1, 1].forEach((s) => bx(g, M.paint('#f2f2ef'), s * (w / 2 - 0.02) - 0.02, h - 0.03, -d / 2, s * (w / 2 - 0.02) + 0.02, h, d / 2)); // liuko rėmas lubose
    const lid = new T.Mesh(new T.BoxGeometry(w - 0.08, l === 1 ? 0.02 : 0.05, d * 0.9), M.paint('#f4f4f0')); lid.position.set(0, h - d * 0.45 * Math.sin(0.9) - 0.02, -d / 2 + 0.06 + d * 0.45 * Math.cos(0.9)); lid.rotation.x = 0.9; add(g, lid); // atidarytas dangtis
    gg.position.set(0, 0, d / 2 - 0.08); gg.rotation.x = -(Math.PI / 2 - an); g.add(gg);
    [-1, 1].forEach((s) => bx(gg, m, s * (w / 2 - 0.1) - 0.015, 0, -0.04, s * (w / 2 - 0.1) + 0.015, len, 0.04)); const n = Math.round(len / 0.27); for (let i = 1; i < n; i++) bx(gg, m, -w / 2 + 0.1, (len * i) / n - 0.012, -0.05, w / 2 - 0.1, (len * i) / n + 0.012, 0.05); // kopėčios
    if (l === 3) [1].forEach((s) => { const rl = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, len * 0.6, 6), M.metal()); rl.position.set(s * (w / 2 - 0.1), len * 0.55, 0.22); gg.add(rl); [0.3, 0.8].forEach((k) => bx(gg, M.metal(), s * (w / 2 - 0.1) - 0.008, len * k - 0.008, 0.04, s * (w / 2 - 0.1) + 0.008, len * k + 0.008, 0.22)); }); // turėklas
  };

  /* ---------- 2 ratas, 3 dalis: sklypas, dekoras, virtuvė, prieinamumas, vanduo ---------- */
  const medisAr = (c) => /^#(b98|6e4|c89|d9b|7a4|8a6|dbe|d2a)/i.test(c);
  const stogelis = (g, m, w, d, y0, y1, ov) => { const T = T3(), sl = Math.hypot(w / 2 + ov, y1 - y0), an = Math.atan2(y1 - y0, w / 2 + ov); [-1, 1].forEach((s) => { const r = new T.Mesh(new T.BoxGeometry(sl, 0.04, d + 2 * ov), m); r.position.set(s * (w / 2 + ov) / 2, (y0 + y1) / 2, 0); r.rotation.z = -s * an; add(g, r); }); }; // dvišlaitis stogelis
  B['stogine-automobiliui'] = (g, w, d, h, c, c2, l, q) => {
    const m = medisAr(c) ? M.wood(c) : M.paint(c), p = 0.12, n = l === 1 ? 2 : 3;
    for (let i = 0; i < n; i++) [-1, 1].forEach((s) => bx(g, m, s * (w / 2 - p / 2) - p / 2, 0, -d / 2 + p / 2 + ((d - p) * i) / (n - 1) - p / 2, s * (w / 2 - p / 2) + p / 2, h - 0.2, -d / 2 + p / 2 + ((d - p) * i) / (n - 1) + p / 2));
    [-1, 1].forEach((s) => bx(g, m, s * (w / 2 - p / 2) - p / 2, h - 0.38, -d / 2, s * (w / 2 - p / 2) + p / 2, h - 0.2, d / 2));
    const k = q === 'low' ? 4 : 8; for (let i = 0; i <= k; i++) bx(g, m, -w / 2 - 0.15, h - 0.2, -d / 2 + (d * i) / k - 0.03, w / 2 + 0.15, h - 0.08, -d / 2 + (d * i) / k + 0.03); // gegnės
    bx(g, l === 3 ? M.fabric('#6F8F4A') : M.metal('#3a3d41'), -w / 2 - 0.2, h - 0.08, -d / 2 - 0.15, w / 2 + 0.2, h - 0.04, d / 2 + 0.15); // stogo danga (premium – žalias stogas)
    if (l >= 2) { const kk = q === 'low' ? 6 : 14; for (let i = 0; i < kk; i++) bx(g, m, -w / 2 + 0.02, 0.2 + ((h - 0.8) * i) / kk, -d / 2 + p, -w / 2 + 0.05, 0.2 + ((h - 0.8) * (i + 0.6)) / kk, d / 2 - p); } // šoninė lentelių sienelė
    if (l === 3) { bx(g, m, -w / 2 + p, 0, -d / 2, w / 2 - p, h - 0.4, -d / 2 + 0.04); bx(g, M.glow('#fff1cf', 1.5), -0.3, h - 0.215, -0.05, 0.3, h - 0.2, 0.05); } // galinė sienelė, šviestuvas
  };
  B.sulinys = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), S = seg(q) + 6, r = Math.min(w, d) / 2 - 0.1, rast = medisAr(c), m = rast ? M.wood(c) : M.stone(c), st = /^#(6e4)/i.test(c2 || '') ? M.wood(c2) : mat(c2 || '#6e4526', { roughness: 0.6, metalness: /^#(3a3|b07)/i.test(c2 || '') ? 0.6 : 0 });
    if (rast) { const n = 5; for (let i = 0; i < n; i++) [0, 1].forEach((k) => [-1, 1].forEach((s) => { const lg = cyH(g, m, k ? s * r * 0.8 : 0, 0.08 + i * 0.17 + (k ? 0.085 : 0), k ? 0 : s * r * 0.8, r * 2.1, 0.085, k ? 'z' : 'x', 8); })); }
    else { const ring = new T.Mesh(new T.CylinderGeometry(r, r, 0.9, S, 1, true), mat(c, { roughness: 0.9, side: T.DoubleSide })); ring.position.y = 0.45; add(g, ring); const rim = new T.Mesh(new T.RingGeometry(r - 0.12, r + 0.03, S), m); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.9; add(g, rim); }
    cy(g, M.water('#3a5a6a'), 0, 0, 0.3, 0.32, r - 0.12, S);
    [-1, 1].forEach((s) => bx(g, M.wood('#6e4526'), s * (r + 0.02) - 0.04, 0, -0.04, s * (r + 0.02) + 0.04, h - 0.45, 0.04)); cyH(g, M.wood('#8a6240'), 0, h - 0.75, 0, r * 2.2, 0.05, 'x', 10); // stulpai ir velenas
    stogelis(g, st, w - 0.3, d - 0.4, h - 0.5, h, 0.12);
    if (l >= 2) { cy(g, M.metal('#6f7378'), 0.1, 0, h - 1.2, h - 0.75, 0.004, 4); cy(g, M.wood('#8a6240'), 0.1, 0, h - 1.42, h - 1.2, 0.1, 10, 0.12); cyH(g, M.metal('#2a2b2d'), r + 0.14, h - 0.75, 0, 0.2, 0.012, 'x', 6); bx(g, M.metal('#2a2b2d'), r + 0.22, h - 0.95, -0.012, r + 0.245, h - 0.75, 0.012); } // kibiras ir rankena
    if (l === 3) for (let i = 0; i < (q === 'low' ? 4 : 8); i++) { const a = (i * 2 * Math.PI) / (q === 'low' ? 4 : 8); sph(g, M.fabric(i % 2 ? '#e3a3b0' : '#f2d24b'), Math.cos(a) * (r + 0.25), 0.12, Math.sin(a) * (r + 0.25), 0.12, 8); } // gėlės aplink
  };
  B['gelynas-lysve'] = (g, w, d, h, c, c2, l, q, vi) => {
    const T = T3(), apv = vi === 6, bh = [3, 4, 6, 9].includes(vi) ? 0.12 : (l === 1 ? 0.3 : 0.4), m = medisAr(c) ? M.wood(c) : /^#(8a4|1f2|3a3)/i.test(c) ? mat(c, { roughness: 0.6, metalness: 0.5 }) : M.stone(c), e = vi === 9 ? 0.01 : 0.05;
    if (apv) { const r = Math.min(w, d) / 2, ring = new T.Mesh(new T.CylinderGeometry(r, r, bh, seg(q) + 8, 1, true), mat(c, { roughness: 0.9, side: T.DoubleSide })); ring.position.y = bh / 2; add(g, ring); cy(g, M.stone('#3b2c22'), 0, 0, 0, bh - 0.03, r - 0.03, seg(q) + 8); }
    else if (vi === 3 || vi === 4) { const n = q === 'low' ? 10 : 22; for (let i = 0; i < n; i++) { const t = i / n, x = t < 0.5 ? -w / 2 + w * t * 2 : w / 2 - w * (t - 0.5) * 2, z = t < 0.5 ? -d / 2 : d / 2; sph(g, m, x, 0.06, z, 0.09, 6); } [-1, 1].forEach((s) => { for (let i = 1; i < 4; i++) sph(g, m, s * w / 2, 0.06, -d / 2 + (d * i) / 4, 0.09, 6); }); bx(g, M.stone('#3b2c22'), -w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, 0.06, d / 2 - 0.05); } // akmenų ar klinkerio apvadas
    else { bx(g, m, -w / 2, 0, -d / 2, w / 2, bh, -d / 2 + e); bx(g, m, -w / 2, 0, d / 2 - e, w / 2, bh, d / 2); bx(g, m, -w / 2, 0, -d / 2, -w / 2 + e, bh, d / 2); bx(g, m, w / 2 - e, 0, -d / 2, w / 2, bh, d / 2); bx(g, M.stone('#3b2c22'), -w / 2 + e, 0, -d / 2 + e, w / 2 - e, bh - 0.04, d / 2 - e); }
    const y0 = apv ? bh - 0.03 : (vi === 3 || vi === 4) ? 0.06 : bh - 0.04, n = (q === 'low' ? 6 : 14) * (l === 3 ? 1.5 : 1), SP = [['#3f8a3a', '#e3a3b0'], ['#5aa845', '#f2d24b'], ['#2f6b34', '#f4f1e8'], ['#4f8a3a', '#c4443b'], ['#6a9a45', '#a58bd0']][vi % 5];
    for (let i = 0; i < n; i++) { const x = (((i * 37) % 100) / 100 - 0.5) * (w - 0.3) * (apv ? 0.6 : 1), z = (((i * 53) % 100) / 100 - 0.5) * (d - 0.3) * (apv ? 0.6 : 1), hh = 0.1 + 0.18 * (((i * 29) % 100) / 100) * (vi === 8 ? 0.6 : 1); sph(g, M.fabric(SP[0]), x, y0 + hh * 0.6, z, hh, 7); if (l >= 2 && i % 2 === 0) sph(g, M.fabric(vi === 9 ? '#c4443b' : SP[1]), x + 0.03, y0 + hh * 1.5, z, 0.045, 6); }
  };
  B.tvenkinys = (g, w, d, h, c, c2, l, q, vi) => {
    const T = T3(), S = seg(q) + 12, stac = vi === 4, m = M.stone(c);
    if (stac) { bx(g, m, -w / 2, 0, -d / 2, w / 2, 0.1, d / 2); bx(g, M.water('#3f7f9a'), -w / 2 + 0.25, 0.04, -d / 2 + 0.25, w / 2 - 0.25, 0.11, d / 2 - 0.25); }
    else { const kr = cy(g, m, 0, 0, 0, 0.06, 0.5, S); kr.scale.set(w, 1, d); const vd = cy(g, M.water('#3f7f9a'), 0, 0, 0.03, 0.08, 0.5, S); vd.scale.set(w - 0.5, 1, d - 0.5); const n = q === 'low' ? 8 : 18; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; sph(g, M.stone(lighten(c, (i % 3 - 1) * 0.12)), Math.cos(a) * (w / 2 - 0.2), 0.08, Math.sin(a) * (d / 2 - 0.2), 0.14 + 0.08 * (i % 3), 6).scale.set(1, 0.6, 1); } } // akmenų krantas
    if (vi === 1 || l >= 2) { const n = vi === 1 ? 9 : 4; for (let i = 0; i < n; i++) { const x = (((i * 37) % 100) / 100 - 0.5) * (w - 1.4), z = (((i * 53) % 100) / 100 - 0.5) * (d - 1.4); cy(g, M.fabric('#3f8a3a'), x, z, 0.085, 0.092, 0.14, 10); if (i % 2 === 0) sph(g, M.fabric(i % 4 ? '#f4f1e8' : '#e3a3b0'), x, 0.11, z, 0.05, 8); } } // lelijos
    if (vi === 5) { bx(g, M.wood('#b98452'), -w / 2 - 0.1, 0.1, -0.5, -w / 2 + 1.3, 0.16, 0.5); [-0.4, 0.4].forEach((z) => cy(g, M.wood('#8a6240'), -w / 2 + 1.2, z, 0, 0.1, 0.04, 6)); } // medinė pakyla
    if (vi === 2) { [[0.3, 0.2, 0.3], [-0.6, -0.3, 0.22], [0.8, -0.4, 0.18]].forEach(([x, z, r]) => sph(g, M.stone('#2e2f31'), x, 0.1, z, r, 8).scale.set(1, 0.7, 1)); cy(g, M.stone('#8c8579'), w / 2 - 0.5, d / 2 - 0.5, 0.06, 0.5, 0.06, 6); bx(g, M.stone('#8c8579'), w / 2 - 0.7, 0.5, d / 2 - 0.7, w / 2 - 0.3, 0.56, d / 2 - 0.3); } // japoniškas žibintas
    if (l === 3) { cy(g, mat('#dff3fa', { roughness: 0.05, transparent: true, opacity: 0.55 }), 0, 0, 0.08, Math.max(0.3, h + 0.5), 0.02, 8, 0.005); for (let i = 0; i < 3; i++) sph(g, M.glow('#bfe9ff', 2), Math.cos(i * 2.1) * w * 0.25, 0.085, Math.sin(i * 2.1) * d * 0.25, 0.035, 6); } // fontanėlis ir apšvietimas
  };
  B['lauko-pirtis'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.wood(c), wh = h * 0.72, t = 0.08, n = q === 'low' ? 5 : 10;
    for (let i = 0; i < n; i++) { const y0 = (wh * i) / n, y1 = (wh * (i + 1)) / n - 0.008, mm = i % 2 ? m : M.wood(lighten(c, -0.08)); bx(g, mm, -w / 2, y0, -d / 2, w / 2, y1, -d / 2 + t); bx(g, mm, -w / 2, y0, -d / 2, -w / 2 + t, y1, d / 2 - 0.9); bx(g, mm, w / 2 - t, y0, -d / 2, w / 2, y1, d / 2 - 0.9); bx(g, mm, -w / 2, y0, d / 2 - 0.9 - t, -0.45, y1, d / 2 - 0.9); bx(g, mm, 0.45, y0, d / 2 - 0.9 - t, w / 2, y1, d / 2 - 0.9); }
    bx(g, M.wood(lighten(c, -0.2)), -0.42, 0.05, d / 2 - 0.9 - t, 0.42, wh - 0.3, d / 2 - 0.9 - t + 0.04); bx(g, M.glass(), -0.2, wh * 0.5, d / 2 - 0.9 - t + 0.04, 0.2, wh - 0.45, d / 2 - 0.9 - t + 0.05); bx(g, m, -0.45, wh - 0.3, d / 2 - 0.9 - t, 0.45, wh, d / 2 - 0.9); // durys su langeliu
    bx(g, M.wood(lighten(c, -0.1)), -w / 2, 0, d / 2 - 0.9, w / 2, 0.1, d / 2); [-1, 1].forEach((s) => bx(g, m, s * (w / 2 - 0.06) - 0.06, 0.1, d / 2 - 0.12, s * (w / 2 - 0.06) + 0.06, wh, d / 2)); // terasa su stulpais
    stogelis(g, M.metal('#3a3d41'), w, d, wh, h, 0.25);
    cy(g, M.metal('#6f7378'), w * 0.25, -d * 0.2, h * 0.8, h + 0.6, 0.08, 10); // kaminas
    if (l >= 2) { bx(g, M.wood('#b98452'), -w / 2 + 0.15, 0.1, d / 2 - 0.5, -0.6, 0.5, d / 2 - 0.2); bx(g, M.glass(), w / 2 - 0.004, wh * 0.45, -d * 0.2, w / 2 + 0.004, wh * 0.75, d * 0.05); } // suolas, langas
    if (l === 3) { cy(g, M.wood(lighten(c, -0.15)), w / 2 + 0.9, d / 2 - 0.6, 0, 0.95, 0.75, seg(q) + 6); cy(g, M.water('#5fb6cf'), w / 2 + 0.9, d / 2 - 0.6, 0.82, 0.84, 0.7, seg(q) + 6); bx(g, M.glow('#ffd9a0', 1.3), -0.3, wh - 0.02, d / 2 - 0.5, 0.3, wh, d / 2 - 0.4); } // kubilas šalia, šviestuvas
  };
  B.supynes = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), med = medisAr(c) || /^#(efe)/i.test(c), m = med ? M.wood(c) : M.metal(c), a = M.paint(c2 || '#4e9a55'), an = Math.atan2(d / 2, h);
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { const lg = new T.Mesh(new T.BoxGeometry(0.08, Math.hypot(h, d / 2), 0.08), m); lg.position.set(sx * (w / 2 - 0.05), h / 2, sz * d / 4); lg.rotation.x = -sz * an; add(g, lg); }));
    cyH(g, m, 0, h - 0.03, 0, w, 0.05, 'x', 8);
    const n = l === 1 ? 1 : 2; for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; if (l === 3 && i === 1) { cy(g, M.metal('#8d9196'), x, 0, 1.0, h - 0.05, 0.008, 4); const T2 = new T.Mesh(new T.TorusGeometry(0.42, 0.04, 8, seg(q)), a); T2.rotation.x = Math.PI / 2; T2.position.set(x, 0.55, 0); add(g, T2); for (let k = 0; k < 4; k++) { const b = (k * Math.PI) / 2, wr = new T.Mesh(new T.CylinderGeometry(0.005, 0.005, 0.62, 4), M.metal('#8d9196')); wr.position.set(x + Math.cos(b) * 0.21, 0.78, Math.sin(b) * 0.21); wr.rotation.z = Math.cos(b) * 0.72; wr.rotation.x = -Math.sin(b) * 0.72; add(g, wr); } } // lizdo sūpynės
      else { [-0.2, 0.2].forEach((o) => cy(g, M.metal('#8d9196'), x + o, 0, 0.5, h - 0.05, 0.007, 4)); bx(g, a, x - 0.24, 0.46, -0.09, x + 0.24, 0.5, 0.09); } }
  };
  B.batutas = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), S = seg(q) + 12, r = Math.min(w, d) / 2 - 0.05, y = 0.8;
    cy(g, M.fabric('#17181a'), 0, 0, y - 0.01, y, r - 0.3, S); const pad = new T.Mesh(new T.RingGeometry(r - 0.32, r, S), M.fabric(c)); pad.rotation.x = -Math.PI / 2; pad.position.y = y + 0.005; add(g, pad); const fr = new T.Mesh(new T.TorusGeometry(r, 0.025, 6, S), M.metal('#8d9196')); fr.rotation.x = Math.PI / 2; fr.position.y = y - 0.03; add(g, fr);
    const n = l === 1 ? 6 : 8; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; cy(g, M.metal('#8d9196'), Math.cos(a) * r, Math.sin(a) * r, 0, y - 0.03, 0.02, 6); if (l >= 2) { cy(g, M.metal('#8d9196'), Math.cos(a) * r, Math.sin(a) * r, y, h, 0.018, 6); cy(g, M.fabric(c), Math.cos(a) * r, Math.sin(a) * r, y + 0.1, h - 0.1, 0.035, 6); } }
    if (l >= 2) { const net = new T.Mesh(new T.CylinderGeometry(r - 0.02, r - 0.02, h - y, S, 1, true), mat('#1c1d1f', { roughness: 0.9, transparent: true, opacity: 0.22, side: T.DoubleSide })); net.position.y = (y + h) / 2; add(g, net); } // apsauginis tinklas
    if (l === 3) { bx(g, M.metal('#8d9196'), r - 0.1, 0.25, -0.25, r + 0.45, 0.29, 0.25); bx(g, M.metal('#8d9196'), r + 0.4, 0, -0.25, r + 0.44, 0.29, 0.25); bx(g, M.metal('#8d9196'), r - 0.1, 0.5, -0.25, r + 0.2, 0.54, 0.25); } // kopėtėlės
  };
  B['smelio-deze'] = (g, w, d, h, c, c2, l, q) => {
    const m = medisAr(c) ? M.wood(c) : M.paint(c), e = 0.05, bh = Math.min(h, 0.28);
    bx(g, m, -w / 2, 0, -d / 2, w / 2, bh, -d / 2 + e); bx(g, m, -w / 2, 0, d / 2 - e, w / 2, bh, d / 2); bx(g, m, -w / 2, 0, -d / 2, -w / 2 + e, bh, d / 2); bx(g, m, w / 2 - e, 0, -d / 2, w / 2, bh, d / 2);
    bx(g, M.stone('#e3cf9d'), -w / 2 + e, 0, -d / 2 + e, w / 2 - e, bh - 0.08, d / 2 - e); sph(g, M.stone('#e3cf9d'), w * 0.15, bh - 0.08, -d * 0.1, 0.18, 8).scale.set(1, 0.5, 1); // smėlis su kauburėliu
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2 - 0.12) - 0.12, bh, b * (d / 2 - 0.12) - 0.12, a * (w / 2 - 0.12) + 0.12, bh + 0.025, b * (d / 2 - 0.12) + 0.12)); // kampinės sėdynės
    if (l >= 2) { cy(g, M.paint('#c4443b'), -w * 0.2, d * 0.15, bh - 0.08, bh + 0.08, 0.07, 10, 0.09); bx(g, M.paint('#e2b93b'), -w * 0.05, bh - 0.07, d * 0.2, w * 0.05, bh - 0.05, d * 0.2 + 0.25); } // kibirėlis, kastuvėlis
    if (l === 3) { bx(g, m, -w / 2, bh + 0.03, -d / 2 - 0.02, w / 2, bh + 0.06, -d / 2 + d * 0.5); } // pusiau atidengtas dangtis
  };
  B['suns-voljeras'] = (g, w, d, h, c, c2, l, q) => {
    const m = M.metal(c), bm = /^#(b98|6e4|c89)/i.test(c2 || '') ? M.wood(c2) : M.paint(c2 || '#b98452'), n = q === 'low' ? 5 : 12, tink = mat(c, { roughness: 0.5, metalness: 0.6, transparent: true, opacity: 0.3 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2 - 0.02) - 0.02, 0, b * (d / 2 - 0.02) - 0.02, a * (w / 2 - 0.02) + 0.02, h, b * (d / 2 - 0.02) + 0.02));
    [-1, 1].forEach((s) => { bx(g, tink, -w / 2, 0.05, s * (d / 2 - 0.02) - 0.004, w / 2, h - 0.05, s * (d / 2 - 0.02) + 0.004); bx(g, tink, s * (w / 2 - 0.02) - 0.004, 0.05, -d / 2, s * (w / 2 - 0.02) + 0.004, h - 0.05, d / 2); [0.05, h - 0.05].forEach((y) => { bx(g, m, -w / 2, y - 0.015, s * (d / 2 - 0.02) - 0.015, w / 2, y + 0.015, s * (d / 2 - 0.02) + 0.015); bx(g, m, s * (w / 2 - 0.02) - 0.015, y - 0.015, -d / 2, s * (w / 2 - 0.02) + 0.015, y + 0.015, d / 2); }); });
    for (let i = 1; i < n; i++) cy(g, m, -w / 2 + (w * i) / n, d / 2 - 0.02, 0.05, h - 0.05, 0.006, 4); // priekio strypai
    const bx0 = -w / 2 + 0.15, bw = 0.9, bd = 1.1, bh = 0.7; bx(g, bm, bx0, 0.06, -d / 2 + 0.12, bx0 + bw, bh, -d / 2 + 0.12 + bd); bx(g, M.dark(), bx0 + bw * 0.28, 0.06, -d / 2 + 0.12 + bd, bx0 + bw * 0.72, bh * 0.65, -d / 2 + 0.125 + bd); const gg = new (T3().Group)(); gg.position.set(bx0 + bw / 2, 0, -d / 2 + 0.12 + bd / 2); g.add(gg); stogelis(gg, M.metal('#3a3d41'), bw, bd, bh, bh + 0.3, 0.08); // būda
    if (l >= 2) bx(g, M.metal('#3a3d41'), -w / 2 - 0.05, h, -d / 2 - 0.05, w / 2 + 0.05, h + 0.03, l === 3 ? d / 2 + 0.05 : 0); // stogas (premium – visas)
    if (l === 3) { bx(g, M.wood('#b98452'), -w / 2 + 0.04, 0, -d / 2 + 0.04, w / 2 - 0.04, 0.05, d / 2 - 0.04); cy(g, M.metal(), w / 2 - 0.4, d / 2 - 0.4, 0.05, 0.12, 0.12, 10); } // medinės grindys, dubuo
  };
  B['sodo-sandeliukas'] = (g, w, d, h, c, c2, l, q) => {
    const sk = /^#(3a3|1c1)/i.test(c), m = sk ? M.metal(c) : M.wood(c), wh = h * 0.78, n = q === 'low' ? 6 : 14;
    bx(g, m, -w / 2, 0.05, -d / 2, w / 2, wh, d / 2); for (let i = 0; i < n; i++) bx(g, sk ? M.metal(lighten(c, 0.12)) : M.wood(lighten(c, -0.1)), -w / 2 + (w * (i + 0.42)) / n, 0.05, d / 2, -w / 2 + (w * (i + 0.5)) / n, wh, d / 2 + 0.006); // lentų / skardos siūlės
    bx(g, M.stone('#9c9c98'), -w / 2 - 0.05, 0, -d / 2 - 0.05, w / 2 + 0.05, 0.05, d / 2 + 0.05);
    const dw = l === 1 ? 0.45 : 0.75; bx(g, sk ? M.metal(lighten(c, -0.15)) : M.wood(lighten(c, -0.2)), -dw, 0.07, d / 2 + 0.006, dw, wh - 0.15, d / 2 + 0.03); bx(g, M.dark(), -0.006, 0.07, d / 2 + 0.03, 0.006, wh - 0.15, d / 2 + 0.034); [-1, 1].forEach((s) => bx(g, M.metal('#1f2022'), s * 0.06 - 0.012, wh * 0.45, d / 2 + 0.03, s * 0.06 + 0.012, wh * 0.55, d / 2 + 0.05)); // durys
    stogelis(g, M.metal('#3a3d41'), w, d, wh, h, 0.18); [0.3, 0.55, 0.8].forEach((k, i) => { const xx = w / 2 * (1 - k) ; [-1, 1].forEach((sz) => bx(g, m, -xx, wh + (h - wh) * (i / 3), sz * (d / 2 - 0.015) - 0.015, xx, wh + (h - wh) * ((i + 1) / 3) - 0.02, sz * (d / 2 - 0.015) + 0.015)); }); // frontonai (pakopomis po stogu)
    if (l >= 2) { bx(g, M.dark(), w / 2, wh * 0.5, -0.3, w / 2 + 0.006, wh * 0.8, 0.3); bx(g, M.glass(), w / 2 + 0.006, wh * 0.53, -0.27, w / 2 + 0.01, wh * 0.77, 0.27); } // langas
    if (l === 3) { bx(g, M.wood('#8a6240'), -w / 2 - 0.5, 0.05, -d / 2 + 0.1, -w / 2, 0.09, d / 2 - 0.1); bx(g, M.metal('#3a3d41'), -w / 2 - 0.55, wh - 0.2, -d / 2, -w / 2, wh - 0.16, d / 2); [-1, 1].forEach((s) => bx(g, m, -w / 2 - 0.52, 0.05, s * (d / 2 - 0.08) - 0.04, -w / 2 - 0.44, wh - 0.2, s * (d / 2 - 0.08) + 0.04)); for (let i = 0; i < (q === 'low' ? 4 : 10); i++) cyH(g, M.wood(i % 2 ? '#c9a36b' : '#a8733f'), -w / 2 - 0.25, 0.15 + Math.floor(i / 2) * 0.1, -d * 0.3 + (i % 2) * 0.12, 0.4, 0.05, 'x', 6); } // malkų pastogė šone
  };
  B.uzuolaidos = (g, w, d, h, c, c2, l, q, vi) => {
    const T = T3(), aks = vi === 1 || vi === 2, fm = aks ? mat(c, { roughness: 0.95 }) : M.fabric(c), dien = vi === 3, n = q === 'low' ? 5 : 9, pw = w * (l === 1 ? 0.22 : 0.3);
    cyH(g, M.metal(l === 3 ? '#b8964a' : '#2a2b2d'), 0, h - 0.06, 0, w + 0.1, 0.012, 'x', 8); [-1, 1].forEach((s) => { sph(g, M.metal(l === 3 ? '#b8964a' : '#2a2b2d'), s * (w / 2 + 0.06), h - 0.06, 0, 0.025, 8); bx(g, M.metal('#2a2b2d'), s * (w / 2 - 0.1) - 0.01, h - 0.07, -d / 2, s * (w / 2 - 0.1) + 0.01, h - 0.05, 0); }); // karnizas
    [-1, 1].forEach((s) => { for (let i = 0; i < n; i++) { const x = s * (w / 2 - (pw * (i + 0.5)) / n), kl = cy(g, i % 2 ? fm : (aks ? mat(lighten(c, 0.12), { roughness: 0.95 }) : M.fabric(lighten(c, -0.08))), x, (i % 2 ? 0.02 : -0.02), 0.02, h - 0.08, pw / n * 0.62, 8); kl.scale.set(1, 1, 0.55); } }); // klostės
    if (l >= 2 || dien) bx(g, mat('#f6f4ee', { roughness: 1, transparent: true, opacity: dien ? 0.55 : 0.35 }), -w / 2 + pw * 0.6, 0.02, -0.05, w / 2 - pw * 0.6, h - 0.08, -0.045); // dieninė užuolaida
    if (l === 3) [-1, 1].forEach((s) => { const o = new T.Mesh(new T.TorusGeometry(pw * 0.2, 0.012, 6, 12), M.metal('#b8964a')); o.position.set(s * (w / 2 - pw * 0.5), h * 0.42, 0); o.rotation.x = Math.PI / 2; o.scale.set(1.6, 0.5, 1); add(g, o); }); // parišimai
  };
  B.knygos = (g, w, d, h, c, c2, l, q, vi) => {
    const PAL = [['#c4443b', '#2f5d8a', '#e2b93b', '#2f6b46', '#f4f1e8'], ['#d9cfc0', '#b9b0a2', '#8e877c', '#f4f1e8', '#cdbfa6'], ['#2f5d8a', '#3b7fc4', '#22395c', '#9db7c9', '#f4f1e8'], ['#2f6b46', '#5a9448', '#2f4d3d', '#a7b5a0', '#f4f1e8'], ['#1c1d1f', '#f4f1e8', '#c9a85a', '#3a3d41', '#8b8e92'], ['#e9e6df', '#d9b7b1', '#9db7c9', '#f2d24b', '#a7b5a0'], ['#6b452b', '#5e2a1e', '#3a2a22', '#8a6a45', '#2f4d3d'], ['#e2b93b', '#e0752b', '#3b7fc4', '#4e9a55', '#d97a9a'], ['#3a3d41', '#f4f1e8', '#1c1d1f', '#8b8e92', '#d9d9d6'], ['#d9b7b1', '#a9d6c2', '#e8d27a', '#c9b7d9', '#9db7c9']][vi % 10], n = (l === 1 ? 4 : l === 2 ? 7 : 10), eile = vi === 2 || vi === 3 || vi === 6;
    if (eile) { let x = -w / 2 + 0.03; for (let i = 0; i < n + 3 && x < w / 2 - 0.05; i++) { const t = 0.022 + 0.014 * ((i * 37) % 3), hh = h * (0.62 + 0.3 * (((i * 53) % 100) / 100)); bx(g, M.paint(PAL[i % 5]), x, 0, -d * 0.3, x + t, hh, d * 0.3); bx(g, M.paint('#f6f4ee'), x + 0.002, hh - 0.004, -d * 0.28, x + t - 0.002, hh, d * 0.3); x += t + 0.002; } [-1, 1].forEach((s) => { bx(g, M.metal('#2a2b2d'), s * (w / 2 - 0.012) - 0.012, 0, -d * 0.25, s * (w / 2 - 0.012) + 0.012, h * 0.55, d * 0.25); }); } // eilė su laikikliais
    else { let y = 0; for (let i = 0; i < n; i++) { const t = (vi === 5 ? 0.008 : 0.022) + 0.012 * ((i * 37) % 3), ww = w * (0.62 - 0.03 * (i % 3)), dd = d * (0.8 - 0.05 * (i % 2)), b = bx(g, M.paint(PAL[i % 5]), -ww / 2, y, -dd / 2, ww / 2, y + t, dd / 2); b.rotation.y = ((i * 53) % 7 - 3) * 0.05; bx(g, M.paint('#f6f4ee'), -ww / 2 + 0.004, y + 0.003, -dd / 2 + 0.004, ww / 2 + 0.002, y + t - 0.003, dd / 2 + 0.002).rotation.y = b.rotation.y; y += t; } if (l === 3) { cy(g, M.paint('#f4f1e8'), w * 0.05, 0, y, y + 0.07, 0.035, 10, 0.04); } } // krūvelė (premium – su puodeliu)
  };
  B['plautuve-maisytuvas'] = (g, w, d, h, c, c2, l, q, vi) => {
    const met = [0, 6, 7, 9].includes(vi), m = mat(c, { roughness: met ? 0.25 : 0.6, metalness: met ? 0.85 : 0.05 }), mc = M.metal(vi === 8 ? '#1c1d1f' : vi === 6 ? '#b0713f' : vi === 7 ? '#c9a85a' : '#c9ced6'), y = h * 0.42, dv = l === 3 ? 2 : 1, kw = (w - 0.1 - (l >= 2 ? 0.3 : 0)) / dv;
    bx(g, m, -w / 2, y - 0.02, -d / 2, w / 2, y, d / 2); for (let i = 0; i < dv; i++) { const x0 = -w / 2 + 0.04 + i * (kw + 0.02); bx(g, mat(lighten(c, -0.3), { roughness: 0.5, metalness: met ? 0.6 : 0 }), x0, y - 0.2, -d / 2 + 0.06, x0 + kw, y + 0.002, d / 2 - 0.1); cy(g, M.metal(), x0 + kw / 2, 0, y - 0.2, y - 0.195, 0.03, 10); } // dubuo (premium – dvigubas)
    if (l >= 2) { const n = 6; for (let i = 0; i < n; i++) bx(g, mat(lighten(c, -0.12), { roughness: 0.4, metalness: met ? 0.7 : 0 }), w / 2 - 0.3 + (0.26 * i) / n, y, -d / 2 + 0.08, w / 2 - 0.3 + (0.26 * i) / n + 0.02, y + 0.004, d / 2 - 0.12); } // nuvarvinimo plokštuma
    const mx = -w / 2 + 0.04 + kw / 2, mz = -d / 2 + 0.04; cy(g, mc, mx, mz, y, y + 0.05, 0.025, 10); cy(g, mc, mx, mz, y + 0.05, y + (vi === 9 ? 0.42 : 0.3), 0.012, 8); cyH(g, mc, mx, y + (vi === 9 ? 0.42 : 0.3), mz + 0.09, 0.18, 0.011, 'z', 8); cy(g, mc, mx, mz + 0.18, y + (vi === 9 ? 0.3 : 0.24), y + (vi === 9 ? 0.42 : 0.3), 0.014, 8); bx(g, mc, mx + 0.025, y + 0.03, mz - 0.008, mx + 0.08, y + 0.045, mz + 0.008); // maišytuvas
  };
  B['turekliai-vonioje'] = (g, w, d, h, c, c2, l, q) => {
    const m = mat(c, { roughness: /^#(c9c|a9a)/i.test(c) ? 0.2 : 0.5, metalness: /^#(c9c|a9a)/i.test(c) ? 0.9 : 0.1 }), z = d / 2 - 0.02, r = 0.016;
    const rankt = (x0, y0, x1, y1) => { const T = T3(), len = Math.hypot(x1 - x0, y1 - y0), o = new T.Mesh(new T.CylinderGeometry(r, r, len, 10), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.rotation.z = Math.atan2(x0 - x1, y1 - y0); add(g, o); [[x0, y0], [x1, y1]].forEach(([x, y]) => { cyH(g, m, x, y, z / 2 - d / 4, z + d / 2, r, 'z', 8); cyH(g, m, x, y, -d / 2 + 0.004, 0.008, r * 2.2, 'z', 12); }); };
    rankt(-w / 2 + 0.05, h * 0.5, -w / 2 + 0.05 + w * 0.5, h * 0.5); // horizontalus
    if (l >= 2) rankt(w / 2 - 0.1, h * 0.25, w / 2 - 0.1, h * 0.95); // vertikalus
    if (l === 3) { rankt(-w / 2 + 0.05, h * 0.05, -w / 2 + 0.3, h * 0.35); bx(g, M.paint('#f4f4f0'), w * 0.0, h * 0.1, -d / 2, w * 0.32, h * 0.13, d / 2 + 0.2); [0.02, 0.3].forEach((k) => bx(g, m, w * k, h * 0.02, -d / 2, w * k + 0.02, h * 0.1, -d / 2 + 0.02)); } // įstrižas ir atlenkiama sėdynė
  };
  B.pandusas = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), med = medisAr(c), m = med ? M.wood(c) : /^#(a3a)/i.test(c) ? M.stone(c) : mat(c, { roughness: 0.5, metalness: /^#1c1/i.test(c) ? 0 : 0.6 }), kilimas = 0.3, len = d - 1.2, an = Math.atan2(kilimas, len), sl = Math.hypot(kilimas, len);
    const rp = new T.Mesh(new T.BoxGeometry(w, 0.04, sl), m); rp.position.set(0, kilimas / 2, d / 2 - len / 2); rp.rotation.x = an; add(g, rp); bx(g, m, -w / 2, kilimas - 0.04, -d / 2, w / 2, kilimas, -d / 2 + 1.2); // nuožulna ir aikštelė
    for (let i = 0; i < 3; i++) [-1, 1].forEach((s) => bx(g, M.metal('#6f7378'), s * (w / 2 - 0.05) - 0.03, 0, -d / 2 + 0.1 + i * (d - 0.9) / 2.2, s * (w / 2 - 0.05) + 0.03, Math.max(0.02, kilimas - 0.04 - (i === 2 ? kilimas * 0.6 : 0)), -d / 2 + 0.16 + i * (d - 0.9) / 2.2)); // atramos
    if (l >= 2) [-1, 1].forEach((s) => { const hr = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, sl, 8), M.metal()); hr.position.set(s * (w / 2 - 0.03), kilimas / 2 + 0.9, d / 2 - len / 2); hr.rotation.x = Math.PI / 2 + an; add(g, hr); cyH(g, M.metal(), s * (w / 2 - 0.03), kilimas + 0.9, -d / 2 + 0.6, 1.2, 0.02, 'z', 8); for (let i = 0; i <= 3; i++) { const z = d / 2 - (len * i) / 3, y0 = kilimas * (i / 3); cy(g, M.metal(), s * (w / 2 - 0.03), Math.max(-d / 2 + 0.05, z), y0, y0 + 0.9, 0.015, 6); } if (l === 3) { const h2 = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, sl, 8), M.metal()); h2.position.set(s * (w / 2 - 0.03), kilimas / 2 + 0.65, d / 2 - len / 2); h2.rotation.x = Math.PI / 2 + an; add(g, h2); bx(g, m, s * (w / 2) - 0.01, 0, -d / 2, s * (w / 2) + 0.01, kilimas + 0.07, -d / 2 + 1.2); } }); // turėklai (premium – dviejų aukščių ir bortelis)
    if (l === 3) { const n = q === 'low' ? 4 : 9; for (let i = 0; i < n; i++) { const st = new T.Mesh(new T.BoxGeometry(w - 0.1, 0.006, 0.04), M.paint('#e2b93b')); st.position.set(0, kilimas * (1 - (i + 0.5) / n) + 0.024, d / 2 - len + (len * (i + 0.5)) / n); st.rotation.x = an; add(g, st); } } // neslidžios juostos
  };
  B['led-juosta'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.metal(l === 1 ? '#e8e8e4' : '#c9ced6'), -w / 2, 0, -d / 2, w / 2, h * 0.6, d / 2); bx(g, M.glow(c, l === 1 ? 1.4 : 2.4), -w / 2 + 0.005, -0.004, -d / 2 + 0.004, w / 2 - 0.005, 0.002, d / 2 - 0.004);
    if (l >= 2) bx(g, mat('#ffffff', { roughness: 0.3, transparent: true, opacity: 0.5, emissive: c, emissiveIntensity: 0.8 }), -w / 2, -0.012, -d / 2, w / 2, -0.004, d / 2); // matinis sklaidytuvas
    if (l === 3) { bx(g, M.paint('#e8e8e4'), w / 2, -0.01, -0.03, w / 2 + 0.09, 0.03, 0.03); sph(g, M.glow('#39d98a', 2), w / 2 + 0.07, 0.0, 0.03, 0.005, 6); } // valdiklis (spalvų keitimas)
  };
  B['lietaus-talpa'] = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q) + 6, med = /^#8a6/i.test(c), m = med ? M.wood(c) : mat(c, { roughness: 0.6 });
    if (l === 1) { const r = Math.min(w, d) * 0.3; cy(g, m, 0, 0, 0.25, 1.15, r, S, r * 1.08); cy(g, M.dark(), 0, 0, 1.15, 1.18, r * 1.1, S); cy(g, M.stone('#9c9c98'), 0, 0, 0, 0.25, r * 0.9, S); cyH(g, M.metal('#b0713f'), 0, 0.4, r + 0.04, 0.08, 0.012, 'z', 6); } // statinė ant pakylos
    else { const r = Math.min(w, d) * 0.42; cy(g, m, 0, 0, 0, h * (l === 3 ? 1 : 0.8), r, S); const n = q === 'low' ? 3 : 6; for (let i = 1; i < n; i++) cy(g, mat(lighten(c, -0.15), { roughness: 0.6 }), 0, 0, (h * 0.8 * i) / n - 0.02, (h * 0.8 * i) / n + 0.02, r * 1.02, S); cy(g, M.dark(), 0, 0, h * (l === 3 ? 1 : 0.8), h * (l === 3 ? 1 : 0.8) + 0.04, r * 0.4, 12); cyH(g, M.metal('#b0713f'), 0, 0.25, r + 0.04, 0.08, 0.014, 'z', 6); } // vertikali talpa
    cy(g, M.metal('#8d9196'), -w / 2 + 0.08, -d / 2 + 0.08, 0.6, h + 0.6, 0.045, 8); cyH(g, M.metal('#8d9196'), -w / 4, l === 1 ? 1.2 : h * 0.75, -d / 2 + 0.08, w / 2, 0.03, 'x', 6); // lietvamzdis su atšaka
    if (l === 3) { bx(g, M.paint('#3a3d41'), w / 2 - 0.3, 0, d / 2 - 0.3, w / 2, 0.4, d / 2); bx(g, M.glow('#39d98a', 1.5), w / 2 - 0.2, 0.3, d / 2, w / 2 - 0.14, 0.33, d / 2 + 0.003); } // siurblys
  };
  B['nuoteku-valymas'] = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q) + 8, r = Math.min(w, d) / 2 - 0.1, akm = /^#8c8/i.test(c);
    cy(g, M.fabric('#4f8a3a'), 0, 0, 0, 0.03, r + 0.1, S); // veja aplink
    if (akm) sph(g, M.stone(c), 0, 0.05, 0, r * 0.8, 8).scale.set(1, 0.55, 0.85); else { cy(g, M.stone('#6e6e6a'), 0, 0, 0.03, 0.12, r * 0.62, S); cy(g, /^#a3a/i.test(c) ? M.stone(c) : mat(c, { roughness: 0.6 }), 0, 0, 0.12, 0.17, r * 0.68, S); bx(g, M.dark(), -0.08, 0.17, -0.02, 0.08, 0.185, 0.02); } // dangtis arba dekoratyvinis akmuo
    cy(g, M.paint('#55585c'), r * 0.75, -r * 0.3, 0.03, h, 0.04, 8); cy(g, M.paint('#55585c'), r * 0.75, -r * 0.3, h, h + 0.05, 0.06, 8); // vėdinimo stovas
    if (l >= 2) { bx(g, M.paint('#e8e8e4'), -r * 0.9, 0.03, r * 0.5, -r * 0.9 + 0.3, 0.45, r * 0.5 + 0.2); sph(g, M.glow(l === 3 ? '#39d98a' : '#ffb347', 2), -r * 0.9 + 0.15, 0.4, r * 0.5 + 0.2, 0.015, 6); } // orapūtės dėžė su signalu
    if (l === 3) cy(g, M.stone('#6e6e6a'), -r * 0.2, r * 0.75, 0.03, 0.1, 0.16, 12); // mėginių šulinėlis
  };
  B['geoterminis-siurblys'] = (g, w, d, h, c, c2, l, q) => {
    bx(g, M.gloss(c), -w / 2, 0.06, -d / 2, w / 2, h, d / 2); bx(g, M.dark(), -w / 2 + 0.03, 0, -d / 2 + 0.03, w / 2 - 0.03, 0.06, d / 2 - 0.03);
    bx(g, M.dark(), -w * 0.3, h * 0.7, d / 2, w * 0.3, h * 0.88, d / 2 + 0.004); bx(g, M.glow('#9fe8ff', 0.9), -w * 0.2, h * 0.73, d / 2 + 0.004, w * 0.2, h * 0.85, d / 2 + 0.006); bx(g, M.paint(lighten(c, -0.1)), -w / 2, h * 0.45, d / 2, w / 2, h * 0.455, d / 2 + 0.003);
    const n = l === 1 ? 4 : 6; for (let i = 0; i < n; i++) cy(g, i < 2 ? mat('#2f5d8a', { roughness: 0.5 }) : i < 4 ? mat('#b8322c', { roughness: 0.5 }) : M.metal('#b0713f'), -w * 0.35 + (w * 0.7 * i) / (n - 1), -d * 0.3, h, h + 0.25, 0.018, 8); // gruntinio ir šildymo kontūrų vamzdžiai
    if (l === 3) { cy(g, M.gloss('#f4f4f0'), w / 2 + 0.35, 0, 0, h * 0.9, 0.28, seg(q)); cyH(g, M.metal('#b0713f'), w / 2 + 0.03, h * 0.3, 0, 0.1, 0.014, 'x', 6); } // akumuliacinė talpa
  };
  B['laistymo-sistema'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), m = mat(c, { roughness: 0.5, metalness: /^#b9b/i.test(c) ? 0.8 : 0.1 }), P = l === 1 ? [[-1, -1], [1, 1], [-1, 1], [1, -1]] : [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0], [0, -1], [0, 1]].slice(0, l === 2 ? 5 : 7);
    P.forEach(([a, b], i) => { const x = a * (w / 2 - 0.3), z = b * (d / 2 - 0.3); cy(g, M.dark(), x, z, 0, 0.03, 0.05, 10); cy(g, m, x, z, 0.03, 0.14, 0.018, 8); const sp = new T.Mesh(new T.ConeGeometry(Math.min(w, d) * 0.22, h * 0.7, q === 'low' ? 8 : 16, 1, true), mat('#dff3fa', { roughness: 0.1, transparent: true, opacity: 0.22, side: T.DoubleSide })); sp.position.set(x, 0.14 + h * 0.35, z); sp.rotation.x = Math.PI; add(g, sp); }); // purkštuvai su vandens kūgiu
    bx(g, M.paint('#e8e8e4'), -w / 2, 0.5, -d / 2, -w / 2 + 0.28, 0.85, -d / 2 + 0.1); bx(g, M.glow('#9fe8ff', 0.9), -w / 2 + 0.05, 0.68, -d / 2 + 0.1, -w / 2 + 0.23, 0.8, -d / 2 + 0.103); cy(g, M.metal('#6f7378'), -w / 2 + 0.14, -d / 2 + 0.05, 0, 0.5, 0.02, 6); // valdiklis ant stovo
    if (l === 3) { cy(g, M.metal('#6f7378'), w / 2 - 0.1, -d / 2 + 0.1, 0, 1.2, 0.015, 6); cy(g, M.paint('#e8e8e4'), w / 2 - 0.1, -d / 2 + 0.1, 1.2, 1.3, 0.05, 10); } // lietaus jutiklis
  };

  B['indukcine-kaitlente'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), S = seg(q) + 8;
    bx(g, mat(c, { roughness: /^#3a3/i.test(c) ? 0.5 : 0.06, metalness: 0.2 }), -w / 2, 0, -d / 2, w / 2, h * 0.5, d / 2); if (c2) { [-1, 1].forEach((s) => { bx(g, M.metal(c2), -w / 2, 0, s * (d / 2 - 0.004) - 0.004, w / 2, h * 0.55, s * (d / 2 - 0.004) + 0.004); bx(g, M.metal(c2), s * (w / 2 - 0.004) - 0.004, 0, -d / 2, s * (w / 2 - 0.004) + 0.004, h * 0.55, d / 2); }); }
    const zon = l === 3 ? [[-0.15, 0, 0.2, 0.36]] : [];
    if (l === 3) { const o = bx(g, M.paint('#8b8e92'), -0.25, h * 0.5, -0.2, -0.05, h * 0.5 + 0.001, 0.16); bx(g, M.dark(), -0.245, h * 0.5 + 0.001, -0.195, -0.055, h * 0.5 + 0.002, 0.155); } // „flex“ zona
    const P = l === 1 ? [[-0.15, -0.1, 0.09], [0.15, -0.1, 0.07], [-0.15, 0.11, 0.07], [0.15, 0.11, 0.09]] : l === 2 ? [[-0.15, -0.1, 0.1], [0.15, -0.1, 0.075], [-0.15, 0.11, 0.075], [0.15, 0.11, 0.1]] : [[0.15, -0.1, 0.075], [0.15, 0.11, 0.105]];
    P.forEach(([x, z, r]) => { const o = new T.Mesh(new T.RingGeometry(r - 0.004, r, S), M.paint('#8b8e92')); o.rotation.x = -Math.PI / 2; o.position.set(x, h * 0.5 + 0.001, z - 0.02); add(g, o); });
    const nk = l === 1 ? 4 : 7; for (let i = 0; i < nk; i++) bx(g, M.glow(i === 0 ? '#ff3b30' : '#ff7a6a', 1.2), -w * 0.25 + (w * 0.5 * i) / (nk - 1) - 0.006, h * 0.5, d / 2 - 0.05, -w * 0.25 + (w * 0.5 * i) / (nk - 1) + 0.006, h * 0.5 + 0.001, d / 2 - 0.035); // jutiklinis valdymas
  };
  B['ismanus-klozetas'] = (g, w, d, h, c, c2, l, q) => {
    const S = seg(q) + 6, m = mat(c, { roughness: /matin|^#(eceae4|1e1f21)/i.test(c) ? 0.5 : 0.12 }), ak = M.metal(c2 || '#c9ced6');
    const b = cy(g, m, 0, d * 0.08, 0.08, h * 0.78, w * 0.42, S, w * 0.48); b.scale.set(1, 1, 1.35); bx(g, m, -w * 0.4, 0.08, -d / 2, w * 0.4, h * 0.78, -d * 0.05); // pakabinamas dubuo
    const sd = cy(g, m, 0, d * 0.08, h * 0.78, h * 0.84, w * 0.5, S); sd.scale.set(1, 1, 1.35); bx(g, m, -w * 0.46, h * 0.78, -d / 2, w * 0.46, h * 0.9, -d * 0.12); // dangtis su elektronikos bloku
    bx(g, M.dark(), w * 0.46, h * 0.72, -d * 0.1, w * 0.52, h * 0.8, d * 0.25); for (let i = 0; i < (l === 1 ? 2 : 4); i++) sph(g, M.glow(['#39d98a', '#9fe8ff', '#ffb347', '#ff7a6a'][i], 1.5), w * 0.525, h * 0.76, -d * 0.05 + i * d * 0.08, 0.006, 6); // šoninis valdymo pultas
    if (l >= 2) bx(g, M.glow('#9fe8ff', 0.8), -w * 0.3, 0.085, d * 0.3, w * 0.3, 0.095, d * 0.32); // naktinis apšvietimas
    if (l === 3) { bx(g, M.gloss('#f4f4f0'), -w * 0.9, h * 1.4, -d / 2, -w * 0.62, h * 1.75, -d / 2 + 0.02); bx(g, M.glow('#9fe8ff', 0.9), -w * 0.86, h * 1.55, -d / 2 + 0.02, -w * 0.66, h * 1.7, -d / 2 + 0.023); bx(g, ak, -w * 0.4, h * 0.9, -d / 2, w * 0.4, h * 0.91, -d * 0.12); } // sieninis pultelis
  };
  B['dviraciu-stogine'] = (g, w, d, h, c, c2, l, q) => {
    const T = T3(), m = medisAr(c) ? M.wood(c) : M.metal(c), p = 0.07;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, m, a * (w / 2 - p / 2) - p / 2, 0, b * (d / 2 - p / 2) - p / 2, a * (w / 2 - p / 2) + p / 2, b < 0 ? h - 0.35 : h - 0.1, b * (d / 2 - p / 2) + p / 2));
    const rf = new T.Mesh(new T.BoxGeometry(w + 0.3, 0.04, Math.hypot(d + 0.3, 0.25)), l === 3 ? mat('#cfe3ea', { roughness: 0.1, transparent: true, opacity: 0.45 }) : M.metal('#3a3d41')); rf.position.set(0, h - 0.2, 0); rf.rotation.x = -Math.atan2(0.25, d); add(g, rf);
    const n = l === 1 ? 3 : 5; for (let i = 0; i < n; i++) { const x = -w / 2 + 0.3 + ((w - 0.6) * i) / (n - 1), u = new T.Mesh(new T.TorusGeometry(0.35, 0.02, 6, seg(q), Math.PI), M.metal('#8d9196')); u.position.set(x, 0, -d * 0.15); u.rotation.y = Math.PI / 2; add(g, u); } // lankiniai laikikliai
    if (l >= 2) { bx(g, m, -w / 2, 0.2, -d / 2, w / 2, h - 0.5, -d / 2 + 0.02); [-1, 1].forEach((s) => bx(g, m, s * (w / 2 - 0.01) - 0.01, 0.2, -d / 2, s * (w / 2 - 0.01) + 0.01, h - 0.5, 0)); } // sienelės
    if (q !== 'low') { const x = -w / 2 + 0.3; [-0.5, 0.2].forEach((z) => { const r = new T.Mesh(new T.TorusGeometry(0.3, 0.015, 6, seg(q)), M.dark()); r.position.set(x + 0.04, 0.32, z); r.rotation.y = Math.PI / 2; add(g, r); }); bx(g, M.paint('#c4443b'), x + 0.025, 0.45, -0.5, x + 0.055, 0.5, 0.2); bx(g, M.paint('#c4443b'), x + 0.025, 0.5, -0.2, x + 0.055, 0.85, -0.16); bx(g, M.dark(), x - 0.02, 0.85, -0.3, x + 0.1, 0.88, -0.1); } // dviratis
  };
  B.gyvatvore = (g, w, d, h, c, c2, l, q, vi) => {
    const zema = vi === 1, laisva = vi === 9 || vi === 8 || vi === 7, H = (zema ? 0.6 : h) * (l === 1 ? 0.7 : l === 2 ? 0.85 : 1), zl = M.fabric(c), n = Math.round(w / (zema ? 0.35 : 0.55)) * (q === 'low' ? 1 : 2);
    bx(g, M.stone('#3b2c22'), -w / 2, 0, -d * 0.35, w / 2, 0.04, d * 0.35);
    if (!laisva && l >= 2) bx(g, zl, -w / 2 + 0.05, 0.1, -d * (zema ? 0.25 : 0.38), w / 2 - 0.05, H - 0.05, d * (zema ? 0.25 : 0.38)); // karpyta – taisyklinga forma
    for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n, z = ((i * 37) % 3 - 1) * d * 0.12, r = (zema ? 0.2 : 0.3) * (0.85 + 0.3 * (((i * 53) % 100) / 100)), o = sph(g, M.fabric(lighten(c, ((i * 29) % 5 - 2) * 0.06)), x, H - r * (laisva ? 0.8 + ((i * 17) % 3) * 0.3 : 0.75), z, r, 7); o.scale.set(1.1, laisva ? 1.3 : 1, 1); if (vi === 0 || vi === 3) { o.scale.set(0.8, H / r * 0.55, 0.8); o.position.y = H * 0.5; } else if (laisva) { const hh = H * (0.75 + 0.25 * (((i * 17) % 3) / 2)); o.scale.set(1.15, hh / r * 0.5, 1.05); o.position.y = hh * 0.5; } if ((vi === 8 || vi === 9) && i % 2 === 0) sph(g, M.fabric(vi === 8 ? '#f2d24b' : '#e3a3b0'), x + 0.08, H * 0.6, z + r * 0.95, 0.05, 6); } // krūmai (žydintys – su žiedais)
    if (l === 3) for (let i = 0; i <= 2; i++) cy(g, M.wood('#6e4526'), -w / 2 + (w * i) / 2, 0, 0, 0.5, 0.03, 6); // atraminiai kuoliukai
  };
  B['atramine-sienute'] = (g, w, d, h, c, c2, l, q, vi) => {
    const H = h * (l === 1 ? 0.6 : l === 2 ? 0.8 : 1), m = vi === 4 ? mat(c, { roughness: 0.6, metalness: 0.5 }) : vi === 5 ? M.wood(c) : M.stone(c);
    bx(g, M.fabric('#4f8a3a'), -w / 2, H - 0.06, -d / 2 - 0.6, w / 2, H, -d / 2 + 0.05); bx(g, M.stone('#5a4636'), -w / 2, 0, -d / 2 - 0.6, w / 2, H - 0.06, -d / 2 + 0.05); // sulaikomas gruntas su veja
    if (vi === 5) { const n = Math.round(w / 0.16); for (let i = 0; i < n; i++) cy(g, i % 2 ? m : M.wood(lighten(c, -0.1)), -w / 2 + (w * (i + 0.5)) / n, 0, 0, H + 0.04 * (i % 3), 0.075, 8); } // rąsteliai
    else if (vi === 4 || vi === 6) bx(g, m, -w / 2, 0, -d * 0.1, w / 2, H + 0.03, d * 0.05); // corten lakštas arba monolitas
    else { const eil = vi === 0 ? 2 : vi === 3 ? 8 : 5, eh = H / eil, cols = vi === 0 ? 3 : vi === 3 ? 12 : 7; for (let r = 0; r < eil; r++) for (let i = 0; i < cols; i++) { const x0 = -w / 2 + (w * (i + (r % 2) * 0.5)) / cols; if (x0 > w / 2 - 0.05) continue; const b = bx(g, M.stone(lighten(c, (((i * 7 + r * 3) % 5) - 2) * 0.05)), Math.max(-w / 2, x0) + 0.006, r * eh + 0.004, -d * (vi === 0 ? 0.5 : 0.22), Math.min(w / 2, x0 + w / cols) - 0.006, (r + 1) * eh - 0.004, d * (vi === 0 ? 0.5 : 0.22) - (vi === 2 ? (((i + r) % 3) * 0.03) : 0)); } if (vi === 0) [-1, 0, 1].forEach((k) => bx(g, M.metal('#8d9196'), k * (w / 2 - 0.01) - 0.01, 0, -d * 0.5, k * (w / 2 - 0.01) + 0.01, H, d * 0.5)); } // gabionai, blokeliai, akmuo, klinkeris, smiltainis
    if (l >= 2) bx(g, vi === 5 ? m : M.stone(lighten(c, -0.12)), -w / 2, H, -d * 0.28, w / 2, H + 0.05, d * 0.12); // dengiamoji plokštė
    if (l === 3) for (let i = 0; i < 3; i++) sph(g, M.glow('#fff1cf', 1.8), -w / 2 + (w * (i + 0.5)) / 3, H * 0.5, d * 0.24, 0.03, 6); // įleidžiami šviestuvai
  };

  /** Stato daikto modelį. tipas – N.FableData.daiktai[].id; c2 – antra spalva (arba null); l – kainos lygis 1–3; q – kokybė; vi – varianto nr. (forma). */
  function statyk(g, tipas, w, d, h, col, c2, l, q, vi) {
    const f = B[tipas];
    if (!f) { bx(g, M.paint(col || '#999999'), -w / 2, 0, -d / 2, w / 2, h, d / 2); return false; }
    f(g, w, d, h, col || '#999999', c2, l || 2, q || 'high', vi || 0);
    return true;
  }
  N.FableModeliai = { statyk, tipai: () => Object.keys(B) };
  N.FURN_EXT = N.FURN_EXT || {};
  N.FURN_EXT.fable = (g, w, d, h, col, def, it) => {
    const f = (def && def.fable) || {}, c = String(col || (def.colors && def.colors[0][0]) || '#999999').toLowerCase();
    statyk(g, f.tipas, w, d, h, c, (f.c2 || {})[c] || null, f.l, (N.View3D && N.View3D.quality) || 'high', Math.max(0, (def.colors || []).findIndex((x) => x[0] === c)));
  };
})();
