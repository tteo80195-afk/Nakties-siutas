/* ISORE (X): architektūros bruožai kaip plano daiktai – katalogo grupė „Architektūra“ (erkeris, balkonas su turėklu, prancūziškas balkonas, prieangio stogelis).
   Kiekvienas variantas (N.IsoreArch.TYPES[tipas].variants) – atskiras katalogo daiktas, dedamas plane kaip baldas; N.IsoreArch.list(p) jį prisitraukia prie artimiausios
   išorinės sienos, 3D piešia parts3d/isore-arch.js (pick.id = daikto id), kaina – ARCH-01 / 03 / 04 / 12 (KAINOS). Pats daiktas d-furn.js nieko nepiešia (archMarker). */
(function () {
  const N = (window.N = window.N || {});
  if (!N.ITEMS || !N.IsoreArch) return;
  const A = N.IsoreArch, TYPES = ['bay', 'balcony', 'juliet', 'porch', 'colonnade', 'arcade', 'facelight', 'evcharger', 'outlet'], CODE = { evcharger: 'NAM-EVC-01 €/vnt', outlet: 'ELE-02 / ELE-59 €/vnt', facelight: 'ELE-53 €/vnt', bay: 'ARCH-01 €/m²', balcony: 'ARCH-03 €/m²', juliet: 'ARCH-04 €/m', porch: 'ARCH-12 €/vnt', colonnade: 'ARCH-08 €/kolona', arcade: 'ARCH-09 €/arka' };
  N.FURN_EXT = N.FURN_EXT || {};
  N.FURN_EXT.archMarker = function () { /* geometriją piešia parts3d/isore-arch.js */ };
  const en = (N.I18N && N.I18N.en) || null;
  TYPES.forEach((tp) => {
    const T = A.TYPES[tp];
    if (!T) return;
    if (en) en[T.name] = T.en;
    T.variants.forEach((v) => {
      const id = 'arch-' + tp + '-' + v.id, name = T.name + ' – ' + v.name;
      N.ITEMS[id] = {
        id, name, grp: 'Architektūra', w: v.p.w != null ? v.p.w : T.w, d: v.p.d != null ? v.p.d : T.d, h: v.p.h != null ? v.p.h : T.h,
        model: 'archMarker', sym: tp === 'facelight' ? 'light' : 'rect', outdoor: true, mult: 1, colors: null, sockets: 0, arch: { type: tp, variant: v.id }, lamp: tp === 'facelight' ? { kind: 'wall', lm: v.p.lm || 400, K: 2700, W: Math.round((v.p.lm || 400) / 80), beam: 120 } : undefined, noPrice: 'kaina skaičiuojama sąmatoje kaip priestatas pagal matmenis (' + CODE[tp] + ', KAINOS)', kw: 'architektura priestatas ' + T.name.toLowerCase(),
      };
      if (en) en[name] = T.en + ' – ' + v.en;
    });
  });
  if (Array.isArray(N.ITEM_GROUPS) && !N.ITEM_GROUPS.includes('Architektūra')) { const i = N.ITEM_GROUPS.indexOf('Aplinka'); N.ITEM_GROUPS.splice(i < 0 ? N.ITEM_GROUPS.length : i, 0, 'Architektūra'); }
  if (en) en['Architektūra'] = 'Architecture';
  // plano daikto padėjimas (N.App.commit) – balkonui / prancūziškam balkonui automatiškai atsiranda durys iš kambario (N.IsoreArch.syncDoors)
  window.addEventListener('load', () => {
    const App = N.App;
    if (!App || App._isoreDoors || typeof App.commit !== 'function') return;
    const c0 = App.commit;
    App.commit = function () { try { if (this.p) { A.syncDoors(this.p); A.syncPv(this.p); if (N.Isore && N.Isore.roofs && N.Isore.roofs.syncLower) N.Isore.roofs.syncLower(this.p); } } catch (e) { console.warn('balkono durys / saulės elektrinė', e); } return c0.apply(this, arguments); };
    App._isoreDoors = true;
  });

  /* ---------- Garažo vartų tipai (durų įrankis: „Durys“ → garažo vartai): kaina per N.DOOR_TYPES.price (core/openings.js) ---------- */
  if (N.DOOR_TYPES) {
    const GT = {
      'garage-win': { name: 'Garažo vartai segmentiniai su langeliais', en: 'Sectional garage door with windows', price: 'DUR-08', mult: 1.12, w: 250, h: 210 },
      'garage-wood': { name: 'Garažo vartai segmentiniai, medžio imitacija', en: 'Sectional garage door, wood effect', price: 'DUR-08', mult: 1.3, w: 250, h: 210 },
      'garage-roller': { name: 'Garažo vartai ritininiai (aliuminio lamelės)', en: 'Roller garage door (aluminium slats)', price: 'DUR-08', mult: 0.95, w: 250, h: 210 }, // prielaida – tikslinama: atskiro KAINOS kodo nėra (→ K)
      'garage-swing': { name: 'Garažo vartai dvivėriai varstomi, su automatika', en: 'Double swing garage door with opener', price: 'NAM-GAR-02-O', mult: 1, w: 250, h: 210 },
    };
    Object.entries(GT).forEach(([k, d]) => { if (!N.DOOR_TYPES[k]) N.DOOR_TYPES[k] = { name: d.name, ext: true, price: d.price, mult: d.mult, w: d.w, h: d.h, style: 'garage' }; if (en) en[d.name] = d.en; });
  }

  /* ---------- Tvorų šeimos (sklypo tvora, p.site.fence): žaliuzinė, tinklinė, mūrinė – kaina TVR-03 (m²), TVR-01 (m), NAM-TVO-01-O (m); 3D – parts3d/isore-tvoros.js ---------- */
  if (N.FENCES) {
    const FF = {
      'fence-louver': { name: 'Žaliuzinė tvora (aliuminio lamelės)', en: 'Louvre fence (aluminium slats)', price: 'TVR-03', perM2: true, color: '#3a3d41', style: 'louver' },
      'fence-mesh': { name: 'Tinklinė tvora (3D suvirintas tinklas)', en: 'Welded mesh fence', price: 'TVR-01', color: '#3b3f45', style: 'mesh' },
      'fence-masonry': { name: 'Mūrinė tvora (klinkerio plytos, stulpai)', en: 'Masonry fence (brick, piers)', price: 'NAM-TVO-01-O', color: '#9a4a34', style: 'brick' },
    };
    const keep = N.FENCES.none ? { none: N.FENCES.none } : {};
    const rest = Object.assign({}, N.FENCES); delete rest.none;
    Object.keys(N.FENCES).forEach((k) => delete N.FENCES[k]);
    Object.assign(N.FENCES, keep, rest);
    Object.entries(FF).forEach(([k, d]) => { if (!N.FENCES[k]) N.FENCES[k] = { name: d.name, price: d.price, perM2: d.perM2, color: d.color, style: d.style }; if (en) en[d.name] = d.en; });
    const hedge = N.FENCES['fence-hedge']; if (hedge) { delete N.FENCES['fence-hedge']; N.FENCES['fence-hedge'] = hedge; } // gyvatvorė – paskutinė
    if (en) Object.assign(en, { 'Vartų tipas': 'Gate type', 'Stumdomi': 'Sliding', 'Varstomi (dviveriai)': 'Swing (double leaf)', 'Vartų automatika (pultai, fotoelementai)': 'Gate automation (remotes, photocells)' });
  }

  /* ---------- Saulės elektrinės inverteris (auto-daiktas garaže, A.syncPv): kaina įskaičiuota į ELE-06 (€/kW) ---------- */
  N.FURN_EXT.pvInverter = function (g, w, d, h) {
    const T = window.THREE, mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5 }, o || {}));
    const add = (m, x0, y0, z0, x1, y1, z1) => { const me = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(me); return me; };
    add(mat('#e9eaec'), -w / 2, 0, -d / 2, w / 2, h, d / 2);                                  // korpusas (galas prie sienos: −z)
    add(mat('#2b2d30', { metalness: 0.4 }), -w / 2 + 0.03, h * 0.12, d / 2, w / 2 - 0.03, h * 0.9, d / 2 + 0.006); // priekinis skydelis
    add(mat('#57c26a', { emissive: '#57c26a', emissiveIntensity: 0.9 }), -w * 0.3, h * 0.78, d / 2 + 0.006, -w * 0.18, h * 0.82, d / 2 + 0.01); // LED
    add(mat('#3a3d41'), w * 0.25, h * 0.02, d / 2 - 0.02, w * 0.4, h * 0.12, d / 2 + 0.03);   // DC jungtys
  };
  if (N.ITEMS && !N.ITEMS['pv-inverter']) N.ITEMS['pv-inverter'] = { id: 'pv-inverter', name: 'Saulės elektrinės inverteris', grp: 'Techninė', w: 45, d: 20, h: 58, z: 120, model: 'pvInverter', sym: 'thin', wall: true, mult: 1, colors: null, sockets: 0, noPrice: 'kaina įskaičiuota į saulės elektrinę (ELE-06, €/kW)', kw: 'inverteris saules elektrine' };
  if (en) en['Saulės elektrinės inverteris'] = 'Solar inverter';
})();

