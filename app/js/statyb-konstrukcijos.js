/* STATYB: statybininko versija – KONSTRUKCIJŲ SLUOKSNIAI (docs/komanda/statybininkas.md).
   Tas pats projektas abiejose versijose: be p.statyb sluoksniai IŠVEDAMI iš esamų projekto laukų (p.exterior.structure, foundation,
   slabType, insWall / insRoof / insFloor / insType, fasadas, stogo tipas) – t. y. iš lygio „Ekonomiškai / Optimaliai / Premium“ sprendimų.
   Statybininko versijoje sluoksnius galima keisti: pakeitimas saugomas p.statyb.k[rūšis] = { preset, sig, ins, layers: [{ m, t (mm), lam?, frac?, m2?, main? }] },
   o pagrindinio šiltinimo storis ir tipas kartu įrašomi į esamus laukus (kaina ir grafikas lieka KAINŲ – čia nieko neįkainojama).
   Sluoksnių tvarka: iš VIDAUS į IŠORĘ (grindims – nuo dangos žemyn, stogui – nuo lubų aukštyn).
   U vertė: STR 2.01.02:2016 / LST EN ISO 6946 – U = 1 / (Rsi + ΣR + Rse); nevienalyčiai sluoksniai (karkasas) – jungtinis metodas (viršutinė ir apatinė riba);
   nevėdinami oro tarpai – lentelinė varža; gerai vėdinamas oro tarpas – išoriniai sluoksniai neskaičiuojami, Rse = Rsi.
   Energinės klasės skaičiavimas (norms.js) gauna tik SKIRTUMĄ: N.Statyb.dR(p, rūšis) = R(pakeisti sluoksniai) − R(numatytieji) – nepakeitus sluoksnių jis 0.
   λ – tipinės projektinės vertės (LST EN ISO 10456 ir gamintojų deklaracijos); tikslinamos pagal konkretaus gaminio deklaraciją (laukas „λ“).
   API: N.Statyb.{ KINDS, MATS, PRESETS, calc(layers, kind), defaults(p, kind), get(p, kind), set(p, kind, layers, preset), applyPreset(p, kind, id),
        reset(p, kind), dR(p, kind), summary(p), isBuilder(p) }. Veikia ir be naršyklės (tests/statyb-u-vertes.js). */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const N = (root.N = root.N || {});

  /** Elementų rūšys. rsi / rse – paviršių varžos m²·K/W (EN ISO 6946 1 lentelė; grindims ant grunto išorėje – gruntas, Rse = 0). */
  const KINDS = {
    wall: { name: 'Išorinė siena', rsi: 0.13, rse: 0.04, flow: 'h', env: true },
    roof: { name: 'Stogas', rsi: 0.10, rse: 0.04, flow: 'up', env: true },
    floor: { name: 'Grindys ant grunto', rsi: 0.17, rse: 0, flow: 'down', env: true, note: 'U – su grunto įtaka pagal LST EN ISO 13370 (A ir P – iš plano, grunto λ = 2,0 W/(m·K) – prielaida, tikslinama). Ta pati vertė – energinėje klasėje, PDF ir CSV.' },
    slab: { name: 'Perdanga tarp aukštų', rsi: 0.17, rse: 0.17, flow: 'down', env: false, note: 'Tarp šildomų aukštų U nenormuojama – rodoma palyginimui.' },
    found: { name: 'Pamatai (cokolis)', rsi: 0.13, rse: 0.04, flow: 'h', env: false, note: 'Pamato ir sienos sandūros šilumos tiltelis energinės klasės skaičiavime vertinamas atskirai (Ψ).' },
    // namas šlaite / su rūsiu: siena, besiliečianti su gruntu (išorėje – gruntas, Rse = 0); rodoma tik kai yra požeminis aukštas arba namas įkastas į šlaitą
    base: { name: 'Rūsio / cokolinio aukšto siena', tab: 'Rūsio siena', rsi: 0.13, rse: 0, flow: 'h', env: false, when: (p) => !!p && slope(p).show, note: 'U – su grunto įtaka pagal LST EN ISO 13370 (gylis – iš rūsio aukščio, grunto λ = 2,0 W/(m·K) – prielaida, tikslinama). Ta pati vertė – energinėje klasėje, PDF ir CSV.' },
  };
  const ORDER = ['wall', 'roof', 'floor', 'slab', 'found', 'base'];

  /** Medžiagos: lam – W/(m·K); kind: mas (mūras), con (betonas), ins (šiltinimas), wood, board, fin (apdaila), mem (plėvelė – varža neskaičiuojama),
      air (nevėdinamas oro tarpas), vent (vėdinamas oro tarpas), gr (gruntas / pasluoksnis – neskaičiuojamas). col – spalva pjūvyje. insKey – N.INSUL_TYPES raktas. */
  const MATS = {
    'keram-blok': { name: 'Keraminiai blokeliai', lam: 0.18, kind: 'mas', col: '#c8693f' },
    'akyt-bet': { name: 'Akytojo betono blokeliai', lam: 0.11, kind: 'mas', col: '#dcdcd6' },
    'silikat': { name: 'Silikatiniai blokeliai', lam: 0.9, kind: 'mas', col: '#eeeae0' },
    'plyta': { name: 'Keraminės plytos (pilnavidurės)', lam: 0.77, kind: 'mas', col: '#a8492c' },
    'klinkeris': { name: 'Klinkerio plytos (apdaila)', lam: 0.8, kind: 'fin', col: '#8a3b26' },
    'keramzit-blok': { name: 'Keramzitbetonio blokeliai', lam: 0.3, kind: 'mas', col: '#9c8f84' },
    'gb': { name: 'Gelžbetonis (monolitas)', lam: 2.3, kind: 'con', col: '#9aa0a6' },
    'gb-plokste': { name: 'Gelžbetoninė plokštė', lam: 2.3, kind: 'con', col: '#9aa0a6' },
    'kiaurym': { name: 'Kiaurymėtoji g/b plokštė', lam: 1.3, kind: 'con', col: '#aab0b5' },
    'betonas': { name: 'Betonas (pagrindas)', lam: 1.65, kind: 'con', col: '#b4b7ba' },
    'islyg': { name: 'Išlyginamasis sluoksnis (cementinis)', lam: 1.4, kind: 'con', col: '#c3c0b8' },
    'eps-graf': { name: 'Grafitinis EPS', lam: 0.031, kind: 'ins', col: '#6f7479', insKey: 'eps' },
    'eps100': { name: 'EPS 100 (grindims)', lam: 0.035, kind: 'ins', col: '#f1f1ee' },
    'eps-stog': { name: 'EPS 100 (plokščiam stogui)', lam: 0.035, kind: 'ins', col: '#f1f1ee' },
    'eps70': { name: 'EPS 70 (baltas)', lam: 0.039, kind: 'ins', col: '#f7f7f4' },
    'xps': { name: 'XPS (ekstruzinis polistirenas)', lam: 0.035, kind: 'ins', col: '#f2b36a' },
    'vata': { name: 'Akmens vata', lam: 0.035, kind: 'ins', col: '#d9c36a', insKey: 'wool' },
    'vata-stog': { name: 'Mineralinė vata (stogui)', lam: 0.037, kind: 'ins', col: '#e0cb72' },
    'vata-kark': { name: 'Mineralinė vata (karkasui)', lam: 0.035, kind: 'ins', col: '#e3d07e' },
    'pir': { name: 'PIR plokštės', lam: 0.022, kind: 'ins', col: '#e9dc8f', insKey: 'pir' },
    'celiulioze': { name: 'Celiuliozė (ekovata)', lam: 0.039, kind: 'ins', col: '#b9b2a2' },
    'medzio-plausas': { name: 'Medžio plaušo plokštė', lam: 0.045, kind: 'ins', col: '#b08a5a' },
    'keramzitas': { name: 'Keramzitas (birus)', lam: 0.12, kind: 'ins', col: '#8d6e55' },
    'garso-izol': { name: 'Garso izoliacija (EPS T / vata)', lam: 0.04, kind: 'ins', col: '#e8e2c8' },
    'mediena': { name: 'Mediena (spygliuočiai)', lam: 0.13, kind: 'wood', col: '#c99a62' },
    'clt': { name: 'CLT (kryžmai klijuota mediena)', lam: 0.12, kind: 'wood', col: '#d2a871' },
    'osb': { name: 'OSB plokštė', lam: 0.13, kind: 'board', col: '#c7a35f' },
    'gk': { name: 'Gipso kartonas', lam: 0.21, kind: 'board', col: '#ecebe6' },
    'tinkas-vid': { name: 'Vidaus tinkas', lam: 0.57, kind: 'fin', col: '#f3efe6' },
    'tinkas-fas': { name: 'Fasadinis tinkas (plonasluoksnis)', lam: 1.0, kind: 'fin', col: '#e6dfd0' },
    'fasado-apdaila': { name: 'Fasado apdaila (ventiliuojama)', lam: 0.2, kind: 'fin', col: '#7c8288' },
    'stogo-danga': { name: 'Stogo danga', lam: 1.0, kind: 'fin', col: '#4e4a47' },
    'hidro-danga': { name: 'Hidroizoliacinė danga (plokščiam stogui)', lam: 0.23, kind: 'fin', col: '#3a3d40' },
    'grindu-danga': { name: 'Grindų danga (parketas / plytelės)', lam: 0.18, kind: 'fin', col: '#b98d5b' },
    'garo-izol': { name: 'Garo izoliacija', lam: 0, kind: 'mem', col: '#3b7dd8' },
    'difuzine': { name: 'Difuzinė plėvelė', lam: 0, kind: 'mem', col: '#5aa469' },
    'hidroizol': { name: 'Hidroizoliacija', lam: 0, kind: 'mem', col: '#2b2f33', wp: true },
    'oro-tarpas': { name: 'Nevėdinamas oro tarpas', lam: 0, kind: 'air', col: '#e8f2fa' },
    'ved-tarpas': { name: 'Vėdinamas oro tarpas', lam: 0, kind: 'vent', col: '#d6eaf8' },
    'smelis': { name: 'Sutankintas smėlis / skalda', lam: 0, kind: 'gr', col: '#d8c79a' },
    'gb-wu': { name: 'Vandeniui nelaidus gelžbetonis („baltoji vonia“)', lam: 2.3, kind: 'con', col: '#8f979e', wp: true },
    'beton-blok': { name: 'Betoniniai pamatų blokai', lam: 1.3, kind: 'mas', col: '#a9aeb2' },
    'hidro-tept': { name: 'Teptinė / ruloninė hidroizoliacija (2 sluoksniai)', lam: 0, kind: 'mem', col: '#1d2125', wp: true },
    'drenaz-membr': { name: 'Drenažinė (kauburėlinė) membrana su geotekstile', lam: 0, kind: 'mem', col: '#2f6f4f', drain: true },
    'drenaz-uzpilas': { name: 'Drenuojantis užpilas (skalda / žvyras)', lam: 0, kind: 'gr', col: '#c9bfa6', drain: true },
  };
  const L = (m, t, o) => Object.assign({ m, t }, o || {});

  /** Nevėdinamo oro tarpo varža (EN ISO 6946 2 lentelė), pagal storį mm ir šilumos srauto kryptį. */
  const AIR_T = [0, 5, 7, 10, 15, 25, 50, 100, 300];
  const AIR_R = { h: [0, 0.11, 0.13, 0.15, 0.17, 0.18, 0.18, 0.18, 0.18], up: [0, 0.11, 0.13, 0.15, 0.16, 0.16, 0.16, 0.16, 0.16], down: [0, 0.11, 0.13, 0.15, 0.17, 0.19, 0.21, 0.22, 0.23] };
  function airR(t, flow) {
    const R = AIR_R[flow] || AIR_R.h;
    if (!(t > 0)) return 0;
    for (let i = 1; i < AIR_T.length; i++) if (t <= AIR_T[i]) { const a = AIR_T[i - 1], f = (t - a) / (AIR_T[i] - a); return R[i - 1] + (R[i] - R[i - 1]) * f; }
    return R[R.length - 1];
  }
  const matOf = (l) => MATS[l.m] || { name: l.name || l.m || '—', lam: 0, kind: 'fin', col: '#999999' };
  const lamOf = (l) => (+l.lam > 0 ? +l.lam : matOf(l).lam);
  /** Vieno sluoksnio varža vienalytėje atkarpoje; which = 'b' – per intarpą (karkaso medieną). */
  function layerR(l, flow, which) {
    const k = matOf(l).kind, t = Math.max(0, +l.t || 0);
    if (k === 'mem' || k === 'gr' || k === 'vent') return 0;
    if (k === 'air') return airR(t, flow);
    let lam = lamOf(l);
    if (which === 'b' && +l.frac > 0) lam = +l.lam2 > 0 ? +l.lam2 : (MATS[l.m2 || 'mediena'] || MATS.mediena).lam;
    return lam > 0 ? t / 1000 / lam : 0;
  }

  /** U vertė iš sluoksnių. → { U, R (visa varža su paviršiais), Rsi, Rse, rows: [{ i, name, t, lam, R, counted, frac }], t (mm, visas storis), ok, vent } */
  function calc(layers, kind) {
    const K = KINDS[kind] || KINDS.wall, flow = K.flow;
    const all = (layers || []).filter((l) => l && (+l.t > 0 || matOf(l).kind === 'mem'));
    // fracT (mm): karkasas (pvz. gegnės) užima tik dalį sluoksnio storio – skaičiuojant sluoksnis dalijamas į ištisinę ir karkasinę dalis
    const expand = (ls) => ls.reduce((o, l) => { if (+l.frac > 0 && +l.fracT > 0 && +l.fracT < +l.t - 1e-9) { o.push(Object.assign({}, l, { t: +l.t - +l.fracT, frac: 0, fracT: 0 })); o.push(Object.assign({}, l, { t: +l.fracT, fracT: 0 })); } else o.push(l); return o; }, []);
    // gerai vėdinamas oro tarpas: jis ir visi išoriniai sluoksniai neskaičiuojami, išorės paviršiaus varža = vidaus (ramus oras)
    const vi = all.findIndex((l) => matOf(l).kind === 'vent');
    // grindims ant grunto pasluoksnis (smėlis, skalda) ir visa, kas po juo, – gruntas
    const gi = all.findIndex((l) => matOf(l).kind === 'gr');
    const cut = [vi, gi].filter((x) => x >= 0).sort((a, b) => a - b)[0];
    const act = expand(cut == null ? all : all.slice(0, cut));
    const Rsi = K.rsi, Rse = vi >= 0 && (cut === vi) ? K.rsi : K.rse;
    const mixed = act.map((l, i) => (+l.frac > 0 && +l.frac < 1 ? i : -1)).filter((i) => i >= 0);
    let Rt;
    if (!mixed.length) Rt = Rsi + Rse + act.reduce((s, l) => s + layerR(l, flow), 0);
    else {
      // jungtinis metodas (EN ISO 6946 6.7.2): viršutinė riba – lygiagrečios atkarpos per visą konstrukciją, apatinė – kiekvienas sluoksnis atskirai
      const n = mixed.length;
      let inv = 0;
      for (let mask = 0; mask < 1 << n; mask++) {
        let f = 1, R = Rsi + Rse;
        act.forEach((l, i) => {
          const j = mixed.indexOf(i);
          if (j < 0) { R += layerR(l, flow); return; }
          const b = (mask >> j) & 1;
          f *= b ? +l.frac : 1 - +l.frac;
          R += layerR(l, flow, b ? 'b' : 'a');
        });
        inv += f / R;
      }
      const up = 1 / inv;
      const lo = Rsi + Rse + act.reduce((s, l, i) => {
        if (mixed.indexOf(i) < 0) return s + layerR(l, flow);
        const ra = layerR(l, flow, 'a'), rb = layerR(l, flow, 'b');
        return s + 1 / ((1 - +l.frac) / ra + +l.frac / rb);
      }, 0);
      Rt = (up + lo) / 2;
    }
    const rows = all.map((l, i) => {
      const m = matOf(l), counted = cut == null || i < cut;
      return { i, m: l.m, name: l.name || m.name, kind: m.kind, col: m.col, t: +l.t || 0, lam: lamOf(l), R: counted ? layerR(l, flow) : 0, counted: counted && m.kind !== 'mem', frac: +l.frac || 0, fracT: +l.fracT || 0, main: !!l.main };
    });
    const t = all.reduce((s, l) => s + (matOf(l).kind === 'mem' ? 0 : +l.t || 0), 0);
    return { U: Rt > 0 ? 1 / Rt : null, R: Rt, Rsi, Rse, rows, t, vent: vi >= 0 && cut === vi, ok: Rt > Rsi + Rse + 1e-9 };
  }

  /* ---------- Tipiniai sprendimai ----------
     set – esami projekto laukai (kaina – KAINŲ kodai); near – nėra atskiro kainos kodo: kaina skaičiuojama pagal artimiausią (rodoma „tikslinama“).
     layers(I) – sluoksniai; I = { wall, roof, floor (cm), ins (medžiagos id pagrindiniam šiltinimui), vent (ventiliuojamas fasadas) }. */
  const insWall = (I) => L(I.ins, I.wall * 10, { main: true });
  const outer = (I) => (I.vent ? [L('ved-tarpas', 30), L('fasado-apdaila', 12)] : [L('tinkas-fas', 8)]);
  /** Rūsio sienos XPS storis, mm: mažiausias (kas 20 mm), su kuriuo U su grunto įtaka (LST EN ISO 13370) ≤ 0,12 W/(m²·K) – U(A++), kurį energijos skaičiavimas ir anksčiau laikė rūsiui. */
  const BASE_XPS = 240;
  /** Po grindų šiltinimu: betono pagrindas 100 mm; rūsyje jo vietoje – g/b plokštė 200 mm (PAM-07). */
  const base = (I) => (I.bas ? L('gb-plokste', 200) : L('betonas', 100));
  const PRESETS = {
    wall: [
      { id: 'keram', name: 'Keraminiai blokeliai 25 cm + šiltinimas', set: { structure: 'SIE-01' }, layers: (I) => [L('tinkas-vid', 15), L('keram-blok', 250), insWall(I)].concat(outer(I)) },
      { id: 'akyt', name: 'Akytojo betono blokeliai 30 cm + šiltinimas', set: { structure: 'SIE-02' }, layers: (I) => [L('tinkas-vid', 15), L('akyt-bet', 300), insWall(I)].concat(outer(I)) },
      { id: 'silik', name: 'Silikatiniai blokeliai 17,5 cm + šiltinimas', set: { structure: 'SIE-03' }, layers: (I) => [L('tinkas-vid', 15), L('silikat', 175), insWall(I)].concat(outer(I)) },
      { id: 'plytos', name: 'Plytų mūras 25 cm + šiltinimas + klinkerio apdaila', set: { structure: 'SIE-03' }, near: true, layers: (I) => [L('tinkas-vid', 15), L('plyta', 250), L(I.ins === 'eps-graf' ? 'vata' : I.ins, I.wall * 10, { main: true }), L('ved-tarpas', 30), L('klinkeris', 120)] },
      { id: 'karkasas', name: 'Medinis karkasas 250 mm + išorinis šiltinimas', set: { structure: 'SIE-04' }, layers: (I) => [L('gk', 12.5), L('garo-izol', 0), L('vata-kark', 250, { frac: 0.12, m2: 'mediena' }), L('osb', 12), insWall(I)].concat(outer(I)) },
      { id: 'clt', name: 'CLT 120 mm + šiltinimas', set: { structure: 'SIE-04' }, near: true, layers: (I) => [L('gk', 12.5), L('clt', 120), insWall(I)].concat(outer(I)) },
      { id: 'monolitas', name: 'Monolitinis gelžbetonis 20 cm + šiltinimas', set: { structure: 'SIE-03' }, near: true, layers: (I) => [L('tinkas-vid', 10), L('gb', 200), insWall(I)].concat(outer(I)) },
    ],
    roof: [
      { id: 'slaitinis', name: 'Šlaitinis: šiltinimas tarp gegnių ir po jomis', pitched: true, layers: (I) => [L('gk', 12.5), L('garo-izol', 0), L('vata-stog', I.roof * 10, { main: true }), L('difuzine', 0), L('ved-tarpas', 50), L('stogo-danga', 20)] },
      { id: 'slaitinis-pir', name: 'Šlaitinis: PIR virš gegnių', pitched: true, layers: (I) => [L('gk', 12.5), L('garo-izol', 0), L('pir', Math.max(120, Math.round(I.roof * 10 * 0.6 / 10) * 10), { main: true }), L('difuzine', 0), L('ved-tarpas', 50), L('stogo-danga', 20)] },
      { id: 'plokscias', name: 'Plokščias: g/b perdanga + šiltinimas + hidroizoliacija', flat: true, layers: (I) => [L('tinkas-vid', 10), L('gb-plokste', 200), L('garo-izol', 0), L('eps-stog', I.roof * 10, { main: true }), L('hidro-danga', 8)] },
      { id: 'salta-pastoge', name: 'Šalta pastogė: šiltinimas ant perdangos', pitched: true, layers: (I) => [L('gk', 12.5), L('garo-izol', 0), L('vata-stog', I.roof * 10, { main: true }), L('ved-tarpas', 300), L('stogo-danga', 20)] },
    ],
    floor: [
      { id: 'eps', name: 'EPS po išlyginamuoju sluoksniu', layers: (I) => [L('grindu-danga', 14), L('islyg', 70), L('hidroizol', 0), L('eps100', I.floor * 10, { main: true }), base(I), L('smelis', 200)] },
      { id: 'spp', name: 'Šiltinta pamatų plokštė (šiltinimas po plokšte)', set: { foundation: 'PAM-02' }, layers: (I) => [L('grindu-danga', 14), L('islyg', 60), L('gb-plokste', 100), L('hidroizol', 0), L('eps100', I.floor * 10, { main: true }), L('smelis', 300)] },
      { id: 'xps', name: 'XPS po išlyginamuoju sluoksniu', layers: (I) => [L('grindu-danga', 14), L('islyg', 70), L('hidroizol', 0), L('xps', I.floor * 10, { main: true }), base(I), L('smelis', 200)] },
    ],
    slab: [
      // PER-01 branduolyje (core/structure.js, struct-data.js) – kanalinės (kiaurymėtosios) g/b plokštės, 220 mm; monolitas – be atskiro įkainio
      { id: 'kiaurym', name: 'Kanalinės (kiaurymėtosios) g/b plokštės 22 cm', set: { slabType: 'PER-01' }, layers: () => [L('grindu-danga', 14), L('islyg', 50), L('garso-izol', 16), L('kiaurym', 220), L('tinkas-vid', 10)] },
      { id: 'gb', name: 'Monolitinė g/b perdanga 20 cm', set: { slabType: 'PER-01' }, near: true, layers: () => [L('grindu-danga', 14), L('islyg', 60), L('garso-izol', 30), L('gb-plokste', 200), L('tinkas-vid', 10)] },
      { id: 'medine', name: 'Medinė sijinė perdanga', set: { slabType: 'PER-02' }, layers: () => [L('grindu-danga', 14), L('islyg', 50), L('garso-izol', 16), L('osb', 22), L('vata-kark', 200, { frac: 0.1, m2: 'mediena' }), L('gk', 12.5)] },
      { id: 'clt', name: 'CLT perdanga 16 cm', set: { slabType: 'PER-02' }, near: true, layers: () => [L('grindu-danga', 14), L('islyg', 50), L('garso-izol', 30), L('clt', 160)] },
    ],
    found: [
      { id: 'juostiniai', name: 'Juostiniai pamatai', set: { foundation: 'PAM-01' }, layers: (I) => [L('gb', I.ext || 400), L('hidroizol', 0), L('xps', 100, { main: true }), L('tinkas-fas', 8)] },
      { id: 'plokste', name: 'Pamatų plokštė', set: { foundation: 'PAM-02' }, layers: () => [L('gb-plokste', 250), L('hidroizol', 0), L('xps', 150, { main: true }), L('tinkas-fas', 8)] },
      { id: 'poliniai', name: 'Poliniai pamatai su rostverku', set: { foundation: 'PAM-03' }, need: (p) => (hasBasement(p) ? 'su rūsiu poliniai pamatai netinka' : null), layers: () => [L('gb', 400), L('hidroizol', 0), L('xps', 100, { main: true }), L('tinkas-fas', 8)] },
    ],
    base: [
      { id: 'gb-xps', name: 'Monolitinė g/b siena 25 cm + hidroizoliacija + XPS + drenažinė membrana', layers: () => [L('tinkas-vid', 10), L('gb', 250), L('hidro-tept', 0), L('xps', BASE_XPS, { main: true }), L('drenaz-membr', 0), L('drenaz-uzpilas', 300)] },
      { id: 'blokai-xps', name: 'Betoniniai pamatų blokai 40 cm + hidroizoliacija + XPS + drenažinė membrana', layers: () => [L('tinkas-vid', 15), L('beton-blok', 400), L('hidro-tept', 0), L('xps', BASE_XPS, { main: true }), L('drenaz-membr', 0), L('drenaz-uzpilas', 300)] },
      { id: 'balta-vonia', name: 'Vandeniui nelaidus g/b 30 cm („baltoji vonia“) + XPS – aukštam gruntiniam vandeniui', layers: () => [L('tinkas-vid', 10), L('gb-wu', 300), L('xps', BASE_XPS, { main: true }), L('drenaz-membr', 0), L('drenaz-uzpilas', 300)] },
    ],
  };
  const hasBasement = (p) => (p.levels || []).some((l) => l.level < 0 || l.index < 0) || (p.rooms || []).some((r) => r.level < 0);
  const presetOf = (kind, id) => (PRESETS[kind] || []).find((x) => x.id === id) || null;
  const WALL_BY = { 'SIE-01': 'keram', 'SIE-02': 'akyt', 'SIE-03': 'silik', 'SIE-04': 'karkasas' };
  const FOUND_BY = { 'PAM-01': 'juostiniai', 'PAM-02': 'plokste', 'PAM-03': 'poliniai' };
  const SLAB_BY = { 'PER-01': 'kiaurym', 'PER-02': 'medine' };
  const INS_MAT = { eps: 'eps-graf', wool: 'vata', pir: 'pir' };

  /** Projekto šiltinimo duomenys (N.insulOf – estimate.js; be jo – numatytieji storiai). */
  function insul(p, fac) {
    const ex = p.exterior || {};
    let I = null;
    try { I = N.insulOf ? N.insulOf(p, fac) : null; } catch (e) { I = null; }
    if (!I) I = { wall: +ex.insWall || 20, roof: +ex.insRoof || 30, floor: +ex.insFloor || (ex.foundation === 'PAM-02' ? 30 : 15), type: ex.insType || 'eps', plaster: true };
    return { wall: I.wall, roof: I.roof, floor: I.floor, type: I.type, ins: INS_MAT[I.type] || 'eps-graf', vent: !I.plaster, bas: hasBasement(p), ext: (+((p.settings || {}).extWall) || 40) * 10 };
  }
  const roofFlat = (p) => { const t = (p.roof || {}).type, R = N.ROOF_TYPES && N.ROOF_TYPES[t]; return !!(R ? R.flat : /flat|green|terrace/.test(t || '')); };
  /** Parašas: nuo kurių projekto sprendimų priklauso numatytieji sluoksniai. Pasikeitus (pvz. parinkus kitą lygį) – rankiniai sluoksniai nebegalioja. */
  function sigOf(p, kind) {
    const ex = p.exterior || {};
    if (kind === 'wall') return (ex.structure || 'SIE-01') + (insul(p).vent ? '|v' : '|t');
    if (kind === 'roof') return roofFlat(p) ? 'flat' : 'pitched';
    if (kind === 'floor') return ex.foundation || 'PAM-01';
    if (kind === 'slab') return ex.slabType || 'PER-01';
    if (kind === 'found') return ex.foundation || 'PAM-01';
    if (kind === 'base') return 'base';
    return '';
  }
  function defPreset(p, kind) {
    const ex = p.exterior || {};
    if (kind === 'wall') return WALL_BY[ex.structure || 'SIE-01'] || 'keram';
    if (kind === 'roof') return roofFlat(p) ? 'plokscias' : 'slaitinis';
    if (kind === 'floor') return (ex.foundation || 'PAM-01') === 'PAM-02' ? 'spp' : 'eps';
    if (kind === 'slab') return SLAB_BY[ex.slabType || 'PER-01'] || 'kiaurym';
    if (kind === 'found') return FOUND_BY[ex.foundation || 'PAM-01'] || 'juostiniai';
    if (kind === 'base') return 'gb-xps';
    return null;
  }
  /** Numatytieji sluoksniai – iš projekto (lygio) sprendimų. */
  function defaults(p, kind) {
    const id = defPreset(p, kind), P = presetOf(kind, id);
    return { preset: id, sig: sigOf(p, kind), layers: P ? P.layers(insul(p)) : [], custom: false };
  }
  const MAIN_F = { wall: 'wall', roof: 'roof', floor: 'floor' };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const stored = (p, kind) => { const o = p && p.statyb && p.statyb.k && p.statyb.k[kind]; return o && Array.isArray(o.layers) && o.layers.length ? o : null; };
  /** Galiojantys sluoksniai: rankiniai (jei jų pagrindas dar sutampa su projektu), kitaip – numatytieji. Projekto laukai (šiltinimo storis, tipas) – pirmesni. */
  function get(p, kind) {
    const d = defaults(p, kind), o = stored(p, kind);
    if (!o || o.sig !== d.sig) return d;
    const I = insul(p), f = MAIN_F[kind];
    const layers = clone(o.layers);
    const main = layers.find((l) => l.main);
    if (main && f) {
      // storis ir tipas pakeisti kitur (paprasta versija, lygis) – sluoksnis seka projektą
      if (o.cm != null && Math.abs(o.cm - I[f]) > 1e-6) main.t = I[f] * 10;
      if (kind === 'wall' && o.ins && o.ins !== I.type) { main.m = I.ins; delete main.lam; }
    }
    return { preset: o.preset || d.preset, sig: d.sig, layers, custom: true };
  }
  const bump = (p) => { p._rev = (p._rev || 0) + 1; if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p); };
  const norm = (l) => {
    const o = { m: String(l.m), t: Math.max(0, Math.min(2000, +l.t || 0)) };
    if (+l.lam > 0 && Math.abs(+l.lam - (MATS[l.m] || {}).lam) > 1e-9) o.lam = Math.max(0.005, Math.min(5, +l.lam));
    if (+l.frac > 0) { o.frac = Math.min(0.9, +l.frac); o.m2 = l.m2 || 'mediena'; if (+l.fracT > 0 && +l.fracT < o.t) o.fracT = +l.fracT; }
    if (l.main) o.main = true;
    return o;
  };
  /** Įrašo sluoksnius. Pagrindinio šiltinimo (main) storis → p.exterior.insWall / insRoof / insFloor (cm), tipas → insType, jei toks tipas leidžiamas. */
  function set(p, kind, layers, preset) {
    if (!KINDS[kind] || !Array.isArray(layers)) return null;
    const ls = layers.filter((l) => l && l.m).map(norm);
    if (ls.filter((l) => l.main).length > 1) { let seen = false; ls.forEach((l) => { if (l.main) { if (seen) delete l.main; seen = true; } }); }
    const f = MAIN_F[kind], main = ls.find((l) => l.main);
    p.exterior = Object.assign({}, p.exterior);
    if (main && f) {
      const cm = Math.round(main.t) / 10, key = { wall: 'insWall', roof: 'insRoof', floor: 'insFloor' }[kind];
      if (cm > 0) p.exterior[key] = cm;
      if (kind === 'wall') {
        const k = (MATS[main.m] || {}).insKey;
        let types = null;
        try { types = N.insulOf ? N.insulOf(p).types : null; } catch (e) { types = null; }
        if (k && (!types || types.includes(k))) p.exterior.insType = k;
      }
    }
    const I = insul(p);
    p.statyb = Object.assign({}, p.statyb);
    p.statyb.k = Object.assign({}, p.statyb.k);
    p.statyb.k[kind] = { preset: preset || (stored(p, kind) || {}).preset || defPreset(p, kind), sig: sigOf(p, kind), ins: I.type, cm: f ? I[f] : null, layers: ls };
    bump(p);
    return get(p, kind);
  }
  /** Tipinis sprendimas: įrašo esamus projekto laukus (konstrukcijos kodą – kaina per KAINAS) ir, jei sprendimas ne numatytasis tam kodui, jo sluoksnius. */
  function applyPreset(p, kind, id) {
    const P = presetOf(kind, id);
    if (!P) return { ok: false, why: 'nežinomas sprendimas' };
    const why = P.need ? P.need(p) : null;
    if (why) return { ok: false, why };
    if (kind === 'roof' && ((P.flat && !roofFlat(p)) || (P.pitched && roofFlat(p)))) return { ok: false, why: P.flat ? 'stogas šlaitinis – plokščio stogo sluoksniai netinka (stogo formą keiskite skiltyje „Išorė“)' : 'stogas plokščias – šlaitinio stogo sluoksniai netinka (stogo formą keiskite skiltyje „Išorė“)' };
    if (P.set) p.exterior = Object.assign({}, p.exterior, P.set);
    if (p.statyb && p.statyb.k && p.statyb.k[kind]) { p.statyb = Object.assign({}, p.statyb, { k: Object.assign({}, p.statyb.k) }); delete p.statyb.k[kind]; }
    if (defPreset(p, kind) !== id) set(p, kind, P.layers(insul(p)), id);
    else bump(p);
    return { ok: true, near: !!P.near };
  }
  function reset(p, kind) {
    if (!(p.statyb && p.statyb.k && p.statyb.k[kind])) return false;
    p.statyb = Object.assign({}, p.statyb, { k: Object.assign({}, p.statyb.k) });
    delete p.statyb.k[kind];
    bump(p);
    return true;
  }
  /** Varžos skirtumas energinės klasės skaičiavimui: R(galiojantys) − R(numatytieji), m²·K/W. Be rankinių sluoksnių – tiksliai 0. */
  function dR(p, kind) {
    if (!p || !stored(p, kind)) return 0;
    const g = get(p, kind);
    if (!g.custom) return 0;
    const a = calc(g.layers, kind), b = calc(defaults(p, kind).layers, kind);
    return a.ok && b.ok ? a.R - b.R : 0;
  }
  const uAdj = (p, kind, u) => { const d = dR(p, kind); return d && u > 0 ? 1 / Math.max(0.05, 1 / u + d) : u; };

  /* ---------- VIENAS U: grunto įtaka (LST EN ISO 13370) ir projekto atitvaros U ----------
     Priežastis (2026-12-28): energinė klasė U ėmė iš tipinių lentelių (norms.js U_WALL / U_FLOOR), langas ir PDF – iš sluoksnių, šilumos nuostoliai rodė U × pataisą,
     todėl grindų U buvo trys: 0,133 / 0,105 / 0,063. Dabar visur viena vertė – envCalc(p, rūšis).U: sluoksniai (LST EN ISO 6946) + gruntas (LST EN ISO 13370).
     Grindys ant grunto: B′ = A / (0,5·P); dt = w + λg·(Rsi + ΣR + Rse); dt < B′: U = 2λg / (π·B′ + dt) · ln(π·B′ / dt + 1), kitaip U = λg / (0,457·B′ + dt);
     rūsio grindims vietoj dt – dt + z/2. Rūsio siena: dw = λg·(Rsi + ΣR + Rse), U = 2λg / (π·z) · (1 + 0,5·dt / (dt + z)) · ln(z / dw + 1).
     λg = 2,0 W/(m·K) – smėlis / žvyras (EN ISO 13370 1 lentelė; prielaida – tikslinama pagal geologiją); Rse = 0,04. */
  const GROUND = { lam: 2.0, rse: 0.04, plinth: 0.45 };
  /** Žemiausio šildomo aukšto grindys: A (m², sienų ašimis – kaip energijos skaičiavime), P (m, išorinių sienų ilgis), z (m, gylis žemiau grunto), w (m, sienos storis). */
  function groundGeo(p) {
    const w = Math.max(0.2, (+((p.settings || {}).extWall) || 40) / 100), out = { A: 0, P: 0, z: 0, w };
    try {
      const rooms = (p.rooms || []).filter((r) => r.type !== 'garage' && r.pts && r.pts.length >= 3 && !(N.isOutdoor && N.isOutdoor(r)));
      if (!rooms.length) return out;
      const li = Math.min(...rooms.map((r) => r.level)), low = rooms.filter((r) => r.level === li), ids = new Set(low.map((r) => r.id));
      out.A = low.reduce((a, r) => a + N.G.absArea(r.pts), 0) / 1e4;
      out.P = N.levelGeom(p, li).raw.filter((q) => q.ext && ids.has((q.rooms || [])[0])).reduce((a, q) => a + N.G.dist(q.a, q.b), 0) / 100;
      if (li < 0) { const L = N.getLevel(p, li) || { height: 250, slab: 30 }; out.z = Math.max(0.3, (L.height + L.slab) / 100 - GROUND.plinth); }
    } catch (e) { /* be geometrijos – be grunto pataisos */ }
    return out;
  }
  function groundFloor(Rl, geo) {
    if (!(geo.A > 0.5 && geo.P > 1)) return null;
    const lg = GROUND.lam, B = geo.A / (0.5 * geo.P), dt = geo.w + lg * (Rl + GROUND.rse) + geo.z / 2;
    return { U: dt < B ? ((2 * lg) / (Math.PI * B + dt)) * Math.log((Math.PI * B) / dt + 1) : lg / (0.457 * B + dt), B, dt };
  }
  function groundWall(Rl, dt0, z) {
    if (!(z > 0.2)) return null;
    const lg = GROUND.lam, dw = lg * (Rl + GROUND.rse), dt = Math.min(dt0, dw);
    return { U: ((2 * lg) / (Math.PI * z)) * (1 + (0.5 * dt) / (dt + z)) * Math.log(z / dw + 1), dw, dt };
  }
  /** Projekto konstrukcijos U: kaip calc(), o grindims ant grunto ir rūsio sienai – su gruntu. Rl – sluoksnių varža su paviršiais, Rg – grunto dalis, R = 1/U = Rl + Rg. */
  function calcP(p, layers, kind, geo) {
    const c = calc(layers, kind);
    c.Rl = c.R; c.Rg = 0; c.ground = null;
    if ((kind !== 'floor' && kind !== 'base') || !c.ok || !p) return c;
    const g = Object.assign(groundGeo(p), geo || {});
    let q = null;
    if (kind === 'floor') q = groundFloor(c.R, g);
    else {
      const Sl = slope(p), z = g.z > 0 ? g.z : Math.max(0, Sl.buried || 0), fl = calc(get(p, 'floor').layers, 'floor');
      q = groundWall(c.R, g.w + GROUND.lam * (fl.R + GROUND.rse), z);
      if (q) g.z = z;
    }
    if (!q || !(q.U > 0)) return c;
    c.U = q.U; c.R = 1 / q.U; c.Rg = c.R - c.Rl;
    c.ground = Object.assign({ lam: GROUND.lam }, g, q);
    return c;
  }
  /** Konstrukcijos sluoksniai konkrečiai fasado apdailai (akcentinės zonos): fac – apdailos kodas (FAS-…). */
  const layersFor = (p, kind, fac) => { const P = presetOf(kind, defPreset(p, kind)); return P ? P.layers(insul(p, fac)) : []; };
  /** VIENINTELIS atitvaros U šaltinis (energinė klasė, šilumos nuostoliai, langas, PDF, CSV, mazgai): N.Norms.energy ima iš čia. null – skaičiuoti negalima. */
  function uEnv(p, kind, o) {
    o = o || {};
    try {
      let c;
      if (kind === 'wall' && o.fac) {
        c = calc(layersFor(p, 'wall', o.fac), 'wall');
        const d = dR(p, 'wall');
        if (c.ok && stored(p, 'wall')) { const main = ((N.MAT || {})[(p.exterior || {}).facade] || {}).price || 'FAS-01'; if (o.fac === main) c = calc(get(p, 'wall').layers, 'wall'); else if (d) return 1 / Math.max(0.05, c.R + d); }
      } else c = calcP(p, get(p, kind).layers, kind, o.geo);
      return c.ok ? c.U : null;
    } catch (e) { return null; }
  }
  /** Numatytasis (programos parenkamas) šiltinimo storis, cm: lentelės storis didinamas tol, kol U iš tikrų sluoksnių ≤ riba (N.Norms.insulAuto). I – N.insulOf rezultatas. */
  function autoT(p, kind, I, list, t0, lim) {
    const P = presetOf(kind, defPreset(p, kind));
    if (!P || !P.layers || !N.Statyb) return t0;
    const base = { wall: I.wall, roof: I.roof, floor: I.floor, type: I.type, ins: INS_MAT[I.type] || 'eps-graf', vent: !I.plaster, bas: hasBasement(p), ext: (+((p.settings || {}).extWall) || 40) * 10 };
    const uOf = (t) => { const c = calcP(p, P.layers(Object.assign({}, base, { [kind]: t })), kind); return c.ok ? c.U : 0; };
    return list.filter((t) => t >= t0).find((t) => uOf(t) <= lim + 1e-9) || t0;
  }
  function summary(p) {
    return kindsOf(p).map((kind) => {
      const g = get(p, kind), c = calcP(p, g.layers, kind), P = presetOf(kind, g.preset);
      return { kind, name: KINDS[kind].name, env: KINDS[kind].env, preset: g.preset, presetName: P ? P.name : '', near: !!(P && P.near), custom: g.custom, layers: g.layers, U: c.U, R: c.R, Rl: c.Rl, Rg: c.Rg, ground: c.ground, Rsi: c.Rsi, Rse: c.Rse, t: c.t, rows: c.rows, vent: c.vent };
    });
  }
  /** Šiam projektui taikomos konstrukcijų rūšys (rūsio siena – tik kai yra požeminis aukštas arba namas įkastas į šlaitą). */
  function kindsOf(p) { return ORDER.filter((k) => !KINDS[k].when || KINDS[k].when(p)); }
  /** Namas šlaite / su rūsiu: { basement, dz (cm, natūralaus grunto aukščių skirtumas po namu), hi / lo (cm virš ±0,00), buried (m, kiek aukštutinė pusė
      įkasta virš žemiausio šildomo aukšto grindų), show }. Reljefas – N.Terrain.natural (terrain.js); be jo – tik pagal požeminį aukštą. */
  function slope(p) {
    const basement = hasBasement(p);
    let dz = 0, hi = null, lo = null;
    try {
      if (N.Terrain && N.Terrain.natural && N.houseBBox && (p.rooms || []).length) {
        const pts = [];
        (p.rooms || []).forEach((r) => { if (!(N.isOutdoor && N.isOutdoor(r))) (r.pts || []).forEach((q) => pts.push(q)); });
        if (pts.length) {
          const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
          const zs = [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1], [x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2]].map(([x, y]) => N.Terrain.natural(p, x, y)).filter((z) => isFinite(z));
          if (zs.length) { hi = Math.max(...zs); lo = Math.min(...zs); dz = hi - lo; }
        }
      }
    } catch (e) { dz = 0; }
    let floorZ = 0;
    try { const lv = (p.levels || []).map((l) => (l.idx != null ? l.idx : l.level)).filter((x) => x != null); const low = Math.min(0, ...lv.filter((li) => (p.rooms || []).some((r) => r.level === li))); floorZ = N.levelZ ? N.levelZ(p, low) : 0; } catch (e) { floorZ = 0; }
    const buried = hi != null ? Math.max(0, (hi - floorZ) / 100) : basement ? null : 0;
    return { basement, dz, hi, lo, floorZ, buried, onSlope: dz >= 50, show: basement || (dz >= 50 && buried > 0.5) };
  }
  /** Rūsio / cokolinio aukšto sienos patikra: hidroizoliacija, drenažas, drėgmei atsparus šiltinimas. Tai NE geologinė išvada – tik kontrolinis sąrašas. */
  function baseChecks(p) {
    const g = get(p, 'base'), Sl = slope(p), ls = g.layers.map((l) => Object.assign({ mat: MATS[l.m] || {} }, l));
    const wp = ls.some((l) => l.mat.wp), drainM = ls.some((l) => l.mat.drain && l.mat.kind === 'mem'), drainF = ls.some((l) => l.mat.drain && l.mat.kind === 'gr'), main = ls.find((l) => l.main) || ls.find((l) => l.mat.kind === 'ins');
    const out = [];
    out.push({ id: 'wp', ok: wp, name: 'Hidroizoliacija', text: wp ? 'Sluoksniuose yra hidroizoliacija (arba vandeniui nelaidus betonas).' : 'Sluoksniuose nėra hidroizoliacijos – grunte esanti siena be jos drėks.', fix: 'Pridėkite teptinę / ruloninę hidroizoliaciją išorinėje sienos pusėje arba rinkitės vandeniui nelaidų betoną.' });
    out.push({ id: 'ins', ok: !!main && ['xps'].includes(main.m), name: 'Šiltinimas grunte', text: main ? (main.m === 'xps' ? `XPS ${main.t} mm – drėgmei atsparus šiltinimas.` : `${(MATS[main.m] || {}).name || main.m} grunte įmirksta ir praranda savybes.`) : 'Šiltinimo sluoksnio nėra.', fix: 'Grunte naudokite XPS (ekstruzinį polistireną) arba tam skirtą perimetrinį EPS.' });
    out.push({ id: 'drain', ok: drainM && drainF, name: 'Drenažas prie sienos', text: drainM && drainF ? 'Yra drenažinė membrana ir drenuojantis užpilas.' : 'Trūksta ' + [drainM ? '' : 'drenažinės membranos', drainF ? '' : 'drenuojančio užpilo'].filter(Boolean).join(' ir ') + '.', fix: 'Apsaugokite hidroizoliaciją drenažine membrana ir užpilkite drenuojančiu gruntu (skalda, žvyru).' });
    out.push({ id: 'ring', ok: null, name: 'Žiedinis drenažas', text: Sl.onSlope ? `Namas šlaite (aukščių skirtumas po namu ~${(Sl.dz / 100).toFixed(1).replace('.', N.Statyb.dc)} m): paviršinis ir gruntinis vanduo teka link aukštutinės sienos – žiedinis drenažas pamatų pado lygyje su išleidimu į žemesnę vietą ar šulinį laikytinas būtinu.` : 'Žiedinis drenažas pamatų pado lygyje reikalingas, kai gruntas mažai laidus (molis, priemolis) arba gruntinis vanduo aukštai.', fix: 'Reikia geologinių tyrimų ir projektuotojo sprendimo (drenažo gylis, nuolydis ≥ 0,5 %, išleidimo vieta).' });
    return out;
  }
  const isBuilder = (p) => (N.UIStart ? N.UIStart.version(p) === 'builder' : !!(p && p.ui && p.ui.version === 'builder'));

  /** Papildomi statybininko lango skirtukai (kiti statyb-*.js failai): S.tab({ id, name, html(p, app) → HTML, act?(el, app, ev) → true (pakeista – commit) | 'paint' }). */
  const TABS = (N.Statyb && N.Statyb._tabs) || [];
  const tab = (o) => { const i = TABS.findIndex((x) => x.id === o.id); if (i >= 0) TABS[i] = o; else TABS.push(o); };
  /** Papildomi blokai konstrukcijos skirtuke (pvz. stogo konstrukcija): S.kindExtra[rūšis] = { html(p), act(el, app, ev) → true | 'paint' }; mygtukai su data-kx. */
  const kindExtra = (N.Statyb && N.Statyb.kindExtra) || {};
  /* EN: žodynas ir vertimo variklis – js/i18n-en-statyb.js; kraunamas tik kai kalba EN (lietuviškai – nieko papildomai).
     tr(tekstas) ir trDom(elementas) lietuviškai nieko nekeičia; dc – dešimtainis skirtukas rodomiems skaičiams. */
  const i18n = () => (N.LANG === 'en' && N.I18N && N.I18N.statyb) || null;
  const tr = (s) => { const t = i18n(); return t ? t.tr(s) : s; };
  const trDom = (el) => { const t = i18n(); if (t && el) t.trDom(el); return el; };
  if (typeof document !== 'undefined' && N.LANG === 'en' && !(N.I18N && N.I18N.statyb) && document.readyState === 'loading' && document.write) document.write('<script src="js/i18n-en-statyb.js"><\/script>');
  N.Statyb = Object.assign(N.Statyb || {}, { tr, trDom, dc: N.LANG === 'en' ? '.' : ',', _tabs: TABS, tab, kindExtra, KINDS, ORDER, MATS, PRESETS, airR, calc, defaults, get, set, applyPreset, reset, dR, uAdj, summary, GROUND, groundGeo, calcP, uEnv, autoT, isBuilder, presetOf, sigOf, insul, kindsOf, slope, baseChecks });
})();
