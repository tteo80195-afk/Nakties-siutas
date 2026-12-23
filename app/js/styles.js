/* Stilių rinkiniai: suderinta viso namo vidaus ir išorės apdaila vienu paspaudimu.
   Kiekvienas stilius apibrėžia grindis pagal patalpos paskirtį, sienų dažus, akcentinę sieną,
   virtuvės fasadus ir stalviršį, baldų audinį ir medį, duris, langų rėmus, fasadą, cokolį ir stogą. */
(function () {
  const N = (window.N = window.N || {});

  N.STYLES = {
    scandi: {
      name: 'Skandinaviškas', note: 'Šviesus medis, balta, švelnūs pilkšvai mėlyni akcentai.',
      floor: { day: 'fl-oak-nordic', night: 'fl-oak-nordic', wet: 'fl-t-lgrey-60', hall: 'fl-t-lgrey-60', tech: 'fl-epoxy-grey' },
      wall: 'paint-kreida', bed: 'paint-ledas', kids: 'paint-menta', office: 'paint-rukas', accent: 'paint-denimas',
      ceil: 'ceil-gk-white', tile: 'tile-white-metro', kitchen: '#f2f2ef', worktop: 'wt-lam-oak', fabric: '#c9b9a3', wood: '#e4d6c2',
      intDoor: 'int-flat', door: '#f5f5f2', extDoor: 'ext-classic', extDoorColor: '#2f3338', frame: '#ffffff',
      facade: 'fac-plaster-white', upper: 'fac-wood-white', plinth: '#8d8a84', roofPitched: 'roof-concrete-graphite', roofFlat: 'roof-pvc-grey',
      swatch: ['#ead9c0', '#f2efe6', '#e3ecf1', '#5b7896', '#c9b9a3'],
    },
    minimal: {
      name: 'Modernus minimalistinis', note: 'Balta, šviesiai pilka, mikrocementas, juodi akcentai.',
      floor: { day: 'fl-micro-light', night: 'fl-oak-white', wet: 'fl-t-white-120', hall: 'fl-micro-light', tech: 'fl-epoxy-grey' },
      wall: 'ral-9010', bed: 'paint-debesis', kids: 'paint-rukas', office: 'paint-sidabras', accent: 'ral-7016',
      ceil: 'ceil-stretch', tile: 'tile-white-big', kitchen: '#f2f2ef', worktop: 'wt-quartz-white', fabric: '#d8d0c4', wood: '#e4d6c2',
      intDoor: 'int-hidden', door: '#f5f5f2', extDoor: 'ext-pivot', extDoorColor: '#111214', frame: '#111214',
      facade: 'fac-plaster-white', upper: 'fac-fc-dark', plinth: '#2f3338', roofPitched: 'roof-seam-black', roofFlat: 'roof-pvc-grey',
      swatch: ['#d6d2cc', '#f7f5ee', '#dcdfe0', '#383e42', '#111214'],
    },
    industrial: {
      name: 'Industrinis', note: 'Betonas, klinkeris, juodas metalas, tamsus medis ir oda.',
      floor: { day: 'fl-t-concrete-120', night: 'fl-oak-smoked', wet: 'fl-t-anth-60', hall: 'fl-t-concrete-60', tech: 'fl-epoxy-grey' },
      wall: 'paint-betonas', bed: 'paint-skalunas', kids: 'paint-sidabras', office: 'paint-anglis', accent: 'clinker-red',
      ceil: 'ceil-concrete', tile: 'tile-black', kitchen: '#1f2022', worktop: 'wt-wood-oak', fabric: '#5c4a3f', wood: '#2b2b2c',
      intDoor: 'int-glass', door: '#111214', extDoor: 'ext-anthracite', extDoorColor: '#111214', frame: '#111214',
      facade: 'fac-brick-grey', upper: 'fac-metal-anth', plinth: '#2f3338', roofPitched: 'roof-profile-black', roofFlat: 'roof-bitumen',
      swatch: ['#a9a7a2', '#b4b5b1', '#9a4c34', '#1f2022', '#5c4a3f'],
    },
    classic: {
      name: 'Klasikinis', note: 'Eglutės parketas, šiltos kreminės sienos, filenginės durys, žalvaris.',
      floor: { day: 'fl-herring-oak', night: 'fl-herring-light', wet: 'fl-tile-marble', hall: 'fl-t-patchwork', tech: 'fl-epoxy-grey' },
      wall: 'ral-9001', bed: 'paint-pudra', kids: 'paint-salavijas-sviesus', office: 'paint-butelis', accent: 'wp-damask',
      ceil: 'ceil-gk-warm', tile: 'tile-marble', kitchen: '#e3dccf', worktop: 'wt-quartz-calacatta', fabric: '#3e4a5c', wood: '#6e4a32',
      intDoor: 'int-panel', door: '#f5f5f2', extDoor: 'ext-classic', extDoorColor: '#1f3a5f', frame: '#ffffff',
      facade: 'fac-plaster-cream', upper: null, plinth: '#8d8a84', roofPitched: 'roof-ceramic-engobe', roofFlat: 'roof-bitumen',
      swatch: ['#c39a70', '#f4ecdc', '#ecd8d2', '#3e4a5c', '#d9b26a'],
    },
    country: {
      name: 'Kaimo / sodybos', note: 'Pušis, medinės lubos, žalsvi ir smėlio tonai, raudoni fasado akcentai.',
      floor: { day: 'fl-pine', night: 'fl-pine', wet: 'fl-t-terra-30', hall: 'fl-t-terra-30', tech: 'fl-epoxy-grey' },
      wall: 'paint-linas', bed: 'paint-salavijas-sviesus', kids: 'paint-vanile', office: 'paint-alyvmedis', accent: 'wood-panel-white',
      ceil: 'ceil-wood-light', tile: 'tile-sage-metro', kitchen: '#8c9a82', worktop: 'wt-wood-oak', fabric: '#6f7d5c', wood: '#c9a27a',
      intDoor: 'int-panel', door: '#c08a52', extDoor: 'ext-brown', extDoorColor: '#6b4a33', frame: '#ffffff',
      facade: 'fac-wood-red', upper: null, plinth: '#55595f', roofPitched: 'roof-ceramic-natural', roofFlat: 'roof-green',
      swatch: ['#dcbb8a', '#e8dfcf', '#a8b8a0', '#8f2f24', '#6f7d5c'],
    },
    japandi: {
      name: 'Japandi', note: 'Japonijos ir Skandinavijos derinys: šviesus ąžuolas, molio ir šalavijų tonai.',
      floor: { day: 'fl-oak-1strip', night: 'fl-oak-1strip', wet: 'fl-t-travertine-60', hall: 'fl-t-beige-60', tech: 'fl-epoxy-grey' },
      wall: 'paint-kasmyras', bed: 'paint-grikis', kids: 'paint-eukaliptas', office: 'paint-greige', accent: 'acoustic-oak',
      ceil: 'ceil-gk-warm', tile: 'tile-travertine', kitchen: '#e3dccf', worktop: 'wt-ceramic', fabric: '#c9b9a3', wood: '#c9a27a',
      intDoor: 'int-veneer', door: '#b48a62', extDoor: 'ext-anthracite', extDoorColor: '#2f3338', frame: '#2f3338',
      facade: 'fac-plaster-warmwhite', upper: 'fac-larch-grey', plinth: '#55595f', roofPitched: 'roof-seam-graphite', roofFlat: 'roof-gravel',
      swatch: ['#c9a57c', '#ddd2c3', '#b7c6b2', '#b48a5e', '#2f3338'],
    },
    dark: {
      name: 'Šiuolaikinis tamsus', note: 'Riešutas, grafito ir naktinės mėlynos sienos, juodi rėmai, šiltas apšvietimas.',
      floor: { day: 'fl-walnut', night: 'fl-walnut', wet: 'fl-t-slate', hall: 'fl-t-anth-120', tech: 'fl-epoxy-grey' },
      wall: 'paint-sidabras', bed: 'paint-laivynas', kids: 'paint-jura', office: 'paint-butelis', accent: 'paint-anglis',
      ceil: 'ceil-gk-white', tile: 'tile-anth-big', kitchen: '#1f2022', worktop: 'wt-granite-black', fabric: '#8b3a3a', wood: '#6e4a32',
      intDoor: 'int-hidden', door: '#2f3338', extDoor: 'ext-pivot', extDoorColor: '#111214', frame: '#111214',
      facade: 'fac-wood-charred', upper: 'fac-plaster-graphite', plinth: '#2f3338', roofPitched: 'roof-seam-black', roofFlat: 'roof-pvc-black',
      swatch: ['#6e4a32', '#283a52', '#3c3e40', '#8b3a3a', '#1f1d1c'],
    },
    mediterranean: {
      name: 'Viduržemio', note: 'Terakota, balti tinkuoti paviršiai, mėlyni akcentai, saulėtas jaukumas.',
      floor: { day: 'fl-t-terra-60', night: 'fl-oak-honey', wet: 'fl-t-patchwork', hall: 'fl-t-terra-60', tech: 'fl-epoxy-grey' },
      wall: 'deco-lime', bed: 'paint-vanile', kids: 'paint-zydra', office: 'paint-abrikosas', accent: 'paint-indigo',
      ceil: 'ceil-wood-light', tile: 'tile-zellige-blue', kitchen: '#f2f2ef', worktop: 'wt-ceramic', fabric: '#d8d0c4', wood: '#a67b52',
      intDoor: 'int-panel', door: '#f5f5f2', extDoor: 'ext-glass', extDoorColor: '#1f3a5f', frame: '#ffffff',
      facade: 'fac-plaster-warmwhite', upper: null, plinth: '#b5ada0', roofPitched: 'roof-ceramic-natural', roofFlat: 'roof-pvc-white',
      swatch: ['#b56a48', '#e9e2d6', '#f3e6c4', '#3a4a6b', '#4e6e8e'],
    },
    boho: {
      name: 'Boho', note: 'Šilti žemės tonai, natūralūs pluoštai, augalai ir garstyčių akcentai.',
      floor: { day: 'fl-oak-honey', night: 'fl-herring-oak', wet: 'fl-t-patchwork', hall: 'fl-t-terra-30', tech: 'fl-epoxy-grey' },
      wall: 'paint-pienas', bed: 'paint-rozes', kids: 'paint-persikas', office: 'paint-samanos', accent: 'wp-grasscloth',
      ceil: 'ceil-gk-warm', tile: 'tile-zellige-green', kitchen: '#b46a4a', worktop: 'wt-lam-oak', fabric: '#c4914f', wood: '#a67b52',
      intDoor: 'int-veneer', door: '#c08a52', extDoor: 'ext-glass', extDoorColor: '#6b4a33', frame: '#6b4a33',
      facade: 'fac-plaster-sand', upper: 'fac-wood-honey', plinth: '#8d8a84', roofPitched: 'roof-ceramic-brown', roofFlat: 'roof-green',
      swatch: ['#c08a52', '#f3eee2', '#e2bfb9', '#c4914f', '#5f8a76'],
    },
    /* Lietuvoje dažni rinkiniai; KAT-… – medžiagos iš kainų katalogo (tikros LT kainos) */
    farmhouse: {
      name: 'Modernus kaimo', note: 'Balta lentelių apdaila, juodas skardinis stogas, rustikinis ąžuolas, masyvo stalviršis.',
      floor: { day: 'KAT-GRD-011', night: 'fl-oak-natural', wet: 'fl-t-warm-60', hall: 'fl-t-beige-60', tech: 'fl-epoxy-grey' },
      wall: 'KAT-SNA-002', bed: 'paint-salavijas-sviesus', kids: 'paint-vanile', office: 'paint-alyvmedis', accent: 'wood-panel-white',
      ceil: 'ceil-wood-light', tile: 'tile-white-metro', kitchen: '#f2f2ef', worktop: 'KAT-VIR-033', fabric: '#d8d0c4', wood: '#c9a27a',
      intDoor: 'int-panel', door: '#f5f5f2', extDoor: 'ext-classic', extDoorColor: '#111214', frame: '#111214',
      facade: 'fac-wood-white', upper: null, plinth: '#2f3338', roofPitched: 'roof-seam-black', roofFlat: 'roof-pvc-grey',
      swatch: ['#a77d55', '#f4efe6', '#d3dccb', '#111214', '#c9a27a'],
    },
    loft: {
      name: 'Loftas', note: 'Mikrocementas, raudona plyta, juodas metalas, nerūdijantis plienas ir konjako spalvos oda.',
      floor: { day: 'KAT-GRD-050', night: 'fl-oak-natural', wet: 'KAT-GRD-041', hall: 'KAT-GRD-040', tech: 'fl-epoxy-grey' },
      wall: 'paint-rukas', bed: 'paint-betonas', kids: 'paint-lietus', office: 'paint-naktis', accent: 'KAT-SNA-034',
      ceil: 'ceil-concrete', tile: 'tile-concrete-look', kitchen: '#2f3338', worktop: 'wt-steel', fabric: '#7a5a44', wood: '#6e4a32',
      intDoor: 'int-glass', door: '#111214', extDoor: 'ext-anthracite', extDoorColor: '#111214', frame: '#111214',
      facade: 'fac-brick-red', upper: 'fac-metal-anth', plinth: '#2f3338', roofPitched: 'roof-profile-black', roofFlat: 'roof-bitumen',
      swatch: ['#b8b5ae', '#9a4c34', '#2f3338', '#7a5a44', '#e4e6e3'],
    },
    coastal: {
      name: 'Pajūrio', note: 'Balintas ąžuolas, jūros ir smėlio tonai, mėlynos medinės sienos ir raudonas čerpių stogas.',
      floor: { day: 'fl-oak-white', night: 'KAT-GRD-016', wet: 'fl-t-white-60', hall: 'fl-t-lgrey-60', tech: 'fl-epoxy-grey' },
      wall: 'paint-kreida', bed: 'paint-jura', kids: 'paint-ledas', office: 'paint-zydra', accent: 'paint-petrolis',
      ceil: 'ceil-gk-white', tile: 'tile-zellige-white', kitchen: '#c7d6dc', worktop: 'wt-quartz-white', fabric: '#e9e6df', wood: '#e4d6c2',
      intDoor: 'int-groove', door: '#f5f5f2', extDoor: 'ext-glass', extDoorColor: '#1f3a5f', frame: '#ffffff',
      facade: 'fac-wood-blue', upper: null, plinth: '#8d8a84', roofPitched: 'roof-ceramic-red', roofFlat: 'roof-pvc-white',
      swatch: ['#e4d6c2', '#f2efe6', '#c7d6dc', '#2f5961', '#3a5f8a'],
    },
    eco: {
      name: 'Ekologiškas', note: 'Natūralus ąžuolas ir kamštis, molio ir žolelių tonai, medinės lamelės, medinis fasadas.',
      floor: { day: 'KAT-GRD-022', night: 'fl-cork', wet: 'fl-t-beige-60', hall: 'fl-t-terra-30', tech: 'fl-epoxy-grey' },
      wall: 'paint-smelis-sviesus', bed: 'paint-eukaliptas', kids: 'paint-menta', office: 'paint-samanos', accent: 'KAT-SNA-031',
      ceil: 'ceil-wood-light', tile: 'tile-green', kitchen: '#a3a383', worktop: 'wt-wood-oak', fabric: '#d8d0c4', wood: '#c9a27a',
      intDoor: 'int-oak', door: '#b48a62', extDoor: 'ext-brown', extDoorColor: '#6b4a33', frame: '#6b4a33',
      facade: 'fac-wood-natural', upper: null, plinth: '#55595f', roofPitched: 'roof-seam-green', roofFlat: 'roof-green',
      swatch: ['#b48a62', '#e9dcc4', '#b7c6b2', '#7c8462', '#5e7354'],
    },
    neoclassic: {
      name: 'Modernioji klasika', note: 'Prancūziška eglutė, marmuras, tamsiai mėlyna virtuvė, aksomas ir žalvaris.',
      floor: { day: 'fl-chevron-oak', night: 'fl-chevron-nordic', wet: 'fl-tile-xl-marble', hall: 'fl-tile-marble', tech: 'fl-epoxy-grey' },
      wall: 'paint-greige', bed: 'paint-pudra', kids: 'paint-levanda', office: 'paint-laivynas', accent: 'deco-venetian',
      ceil: 'ceil-gk-white', tile: 'KAT-SNA-022', kitchen: '#2f3e57', worktop: 'wt-quartz-calacatta', fabric: '#2f4a3d', wood: '#6e4a32',
      intDoor: 'int-enamel', door: '#f5f5f2', extDoor: 'ext-classic', extDoorColor: '#111214', frame: '#2f3338',
      facade: 'fac-plaster-milk', upper: null, plinth: '#8d8a84', roofPitched: 'roof-ceramic-black', roofFlat: 'roof-bitumen',
      swatch: ['#c39a70', '#cfc6b8', '#2f3e57', '#2f4a3d', '#d9b26a'],
    },
    warm: {
      name: 'Šiltas minimalizmas', note: 'Šiltas mikrocementas, smėlio ir pilkšvai rusvi tonai, tadelaktas, paslėptos durys.',
      floor: { day: 'fl-micro-warm', night: 'KAT-GRD-003', wet: 'fl-t-warm-120', hall: 'fl-micro-warm', tech: 'fl-epoxy-beige' },
      wall: 'ral-1013', bed: 'paint-greige', kids: 'paint-persikas', office: 'paint-akmuo', accent: 'deco-tadelakt',
      ceil: 'ceil-gk-warm', tile: 'tile-sand-big', kitchen: '#e3dccf', worktop: 'wt-ceramic', fabric: '#c9b9a3', wood: '#c9a27a',
      intDoor: 'int-hidden', door: '#ede6da', extDoor: 'ext-pivot', extDoorColor: '#2f3338', frame: '#2f3338',
      facade: 'fac-plaster-taupe', upper: null, plinth: '#55595f', roofPitched: 'roof-seam-graphite', roofFlat: 'roof-gravel',
      swatch: ['#d9c4a5', '#e3d9c6', '#cfc6b8', '#a68a72', '#2f3338'],
    },
  };

  const FLOOR_KEY = { living: 'day', kitchen: 'day', dining: 'day', corridor: 'day', room: 'day', bedroom: 'night', kids: 'night', office: 'night', wardrobe: 'night', gym: 'night', cinema: 'night', hall: 'hall', bath: 'wet', wc: 'wet', laundry: 'wet', sauna: null, tech: 'tech', storage: 'tech', garage: 'tech' };
  const WALL_KEY = { bedroom: 'bed', kids: 'kids', office: 'office' };
  const KITCHEN_MODELS = new Set(['kitchenCorner', 'kitchenCornerLow', 'kitchen', 'kitchenLow', 'kitchenTall', 'island', 'islandSeat', 'kitchenL', 'kitchenUpper']);
  const ACCENT_ROOMS = new Set(['living', 'bedroom']);

  /** Pritaiko stilių projektui (keičia p vietoje). Grąžina pakeitimų skaičių. */
  /** Vieno daikto spalvos pagal stilių (virtuvės fasadai ir stalviršis, audiniai, mediena). Grąžina pakeitimų skaičių. */
  N.styleItem = (it, key) => {
    const S = N.STYLES[key], c = N.ITEMS[it.cat];
    if (!S || !c || !c.colors || c.stairs || c.outdoor) return 0;
    let n = 0;
    const set = (k, v) => { if (v !== undefined && it[k] !== v) { it[k] = v; n++; } };
    if (KITCHEN_MODELS.has(c.model)) {
      set('color', S.kitchen);
      if (S.worktop && c.model !== 'kitchenTall' && c.model !== 'kitchenUpper') set('top', S.worktop);
      return n;
    }
    const hx = c.colors.map((x) => x[0]);
    if (hx.includes('#8c8f94') || hx.includes('#d8d0c4')) set('color', S.fabric);
    else if (hx.includes('#c9a27a') || hx.includes('#e4d6c2')) set('color', S.wood);
    return n;
  };
  N.applyStyle = (p, key, opts = {}) => {
    const S = N.STYLES[key];
    if (!S) return 0;
    let n = 0;
    const set = (o, k, v) => { if (v !== undefined && o[k] !== v) { o[k] = v; n++; } };
    p.rooms.forEach((r) => {
      if (N.isOutdoor(r)) return;
      const fk = FLOOR_KEY[r.type];
      if (fk && S.floor[fk] && N.MAT[S.floor[fk]]) set(r, 'floor', S.floor[fk]);
      if (r.type === 'sauna') return;
      const T = N.ROOM_TYPES[r.type] || {};
      if (r.type !== 'garage' && r.type !== 'tech' && r.type !== 'storage') {
        const wk = WALL_KEY[r.type];
        const wall = (wk && S[wk]) || S.wall;
        if (N.MAT[wall]) set(r, 'wall', wall);
        if (N.MAT[S.ceil]) set(r, 'ceil', S.ceil);
      }
      if (T.wet && N.MAT[S.tile]) { r.tile = Object.assign({ h: r.type === 'bath' ? 'full' : 120 }, r.tile || {}, { mat: S.tile }); n++; }
      if (opts.accent !== false && ACCENT_ROOMS.has(r.type) && N.MAT[S.accent]) set(r, 'accent', S.accent);
      else if (r.accent) { delete r.accent; n++; }
    });
    p.items.forEach((it) => { n += N.styleItem(it, key); });
    p.openings.forEach((o) => {
      if (o.kind === 'door') {
        const dt = N.DOOR_TYPES[o.type] || {};
        if (o.type === 'opening' || dt.style === 'garage' || o.type === 'int-sauna') return;
        if (dt.ext) {
          if (S.extDoor && N.DOOR_TYPES[S.extDoor] && !(N.DOOR_TYPES[o.type] || {}).style?.startsWith('double')) {
            const nt = N.DOOR_TYPES[S.extDoor];
            if (o.type !== S.extDoor) { o.type = S.extDoor; o.w = Math.max(o.w, nt.w); n++; }
          }
          set(o, 'color', S.extDoorColor);
        } else {
          if (dt.style !== 'sliding' && dt.style !== 'double' && S.intDoor && o.type !== S.intDoor) { o.type = S.intDoor; n++; }
          set(o, 'color', S.door);
        }
      } else if (o.kind === 'window' && o.color) { delete o.color; n++; }
    });
    const ex = p.exterior;
    if (N.Core && N.Core.facade) n += N.Core.facade.applyPalette(p, key); // Modulis C: išorės paletė per zonas (akcentai, cokolis, danga tik savo nuolydžio ribose)
    else {
      set(ex, 'frame', S.frame);
      if (N.MAT[S.facade]) set(ex, 'facade', S.facade);
      set(ex, 'upper', S.upper && N.MAT[S.upper] ? S.upper : null);
      set(ex, 'plinth', S.plinth);
      const rt = N.ROOF_TYPES[p.roof.type] || {};
      const cover = rt.flat ? S.roofFlat : S.roofPitched;
      if (N.MAT[cover] && !(rt.green && cover !== 'roof-green')) set(p.roof, 'cover', cover);
    }
    p.style = key;
    return n;
  };

  /** Kiek pasikeistų kaina pritaikius stilių (T). */
  N.styleDelta = (p, key, base) => {
    try {
      const q = N.clone(p);
      q._rev = (p._rev || 0) + 100000 + Math.floor(Math.random() * 1e6);
      N.applyStyle(q, key);
      const a = base != null ? base : N.estimate(p).total, b = N.estimate(q).total;
      return b - a;
    } catch (e) { console.warn(e); return null; }
  };

  /* ================= Atskirai nudažytos sienos pusės (3D dažymas) =================
     r.sideMat = { [kambario kraštinės indeksas]: medžiagos id } – viena kambario siena kita danga nei r.wall. */
  /** Kambario kraštinės indeksas, ant kurios guli atkarpa a–b (sienos ašis), arba -1. */
  N.roomSideIdx = (r, a, b) => {
    const G = N.G, n = r.pts.length;
    const L = G.dist(a, b);
    if (L < 1) return -1;
    let best = -1, bd = 1e9;
    for (let i = 0; i < n; i++) {
      const p = r.pts[i], q = r.pts[(i + 1) % n];
      const le = G.dist(p, q); if (le < 1) continue;
      // statmenas atstumas iki kraštinės tiesės (siena gali būti ilgesnė už kraštinę – bendra keliems kambariams)
      const ux = (q[0] - p[0]) / le, uy = (q[1] - p[1]) / le;
      const lin = (v) => ({ d: Math.abs((v[0] - p[0]) * uy - (v[1] - p[1]) * ux), t: ((v[0] - p[0]) * ux + (v[1] - p[1]) * uy) / le });
      const pa = lin(a), pb = lin(b);
      if (pa.d > 3 || pb.d > 3) continue;
      const t0 = Math.min(pa.t, pb.t) * le, t1 = Math.max(pa.t, pb.t) * le;
      const ov = Math.min(le, t1) - Math.max(0, t0);
      if (ov < Math.min(L, le) * 0.5) continue;
      if (pa.d + pb.d < bd) { bd = pa.d + pb.d; best = i; }
    }
    return best;
  };
  /* p.exterior.wallFac = [{ li, a, b, mat }] – viena išorinė siena kitu fasadu nei aukšto fasadas (3D dažymas).
     Saugoma atkarpa, ne sienos id: išvestinių sienų id keičiasi, o atkarpa randama ir po smulkių plano pakeitimų. */
  const segMatch = (s, li, a, b) => {
    if (s.li !== li) return false;
    const G = N.G, le = G.dist(s.a, s.b), L = G.dist(a, b);
    if (le < 1 || L < 1) return false;
    const ux = (s.b[0] - s.a[0]) / le, uy = (s.b[1] - s.a[1]) / le;
    const lin = (v) => ({ d: Math.abs((v[0] - s.a[0]) * uy - (v[1] - s.a[1]) * ux), t: (v[0] - s.a[0]) * ux + (v[1] - s.a[1]) * uy });
    const pa = lin(a), pb = lin(b);
    if (pa.d > 3 || pb.d > 3) return false;
    const ov = Math.min(le, Math.max(pa.t, pb.t)) - Math.max(0, Math.min(pa.t, pb.t));
    return ov >= Math.min(L, le) * 0.5;
  };
  /** Išorinės sienos a–b fasado medžiaga, jei ji nudažyta atskirai, kitaip null. */
  N.wallFacade = (p, li, a, b) => {
    const L = p && p.exterior && p.exterior.wallFac;
    if (!L || !L.length) return null;
    const s = L.find((x) => segMatch(x, li, a, b));
    return s && N.MAT[s.mat] ? s.mat : null;
  };
  /** Nustato vienos išorinės sienos fasadą (mat = null – grąžina aukšto fasadą). */
  N.setWallFacade = (p, li, a, b, mat) => {
    p.exterior = p.exterior || {};
    const L = (p.exterior.wallFac || []).filter((x) => !segMatch(x, li, a, b));
    if (mat) L.push({ li, a: [a[0], a[1]], b: [b[0], b[1]], mat });
    if (L.length) p.exterior.wallFac = L; else delete p.exterior.wallFac;
  };
  /** Sienos pusės danga kambaryje (jei nudažyta atskirai), kitaip null. */
  N.roomSideMat = (r, a, b) => {
    if (!r || !r.sideMat) return null;
    const i = N.roomSideIdx(r, a, b);
    const m = i >= 0 ? r.sideMat[i] : null;
    return m && N.MAT[m] ? m : null;
  };
})();
