/* [FABLE] „Viskas namuose“ – jungtis su programa (be pakeitimų kitų sričių failuose):
   1) paviršiai: N.FableData.pavirsiai → N.MAT (grindys / sienos / lubos, 3 kainos lygiai; kaina = kainyno kodas × daugiklis);
      3D – procedūrinė tekstūra (fable-tekstura.js) uždedama ant view3d medžiagos (N._matOf), 3 kokybės lygiai pagal N.View3D.quality;
   2) daiktai: N.FableData.daiktai → N.ITEMS (po vieną kiekvienam kainos lygiui; paletėje rodomas „optimalus“), 3D – N.FURN_EXT.fable (fable-modeliai.js);
   3) katalogas: įrašai app/data/katalogas/fable-*.json (docs/KATALOGAS-FORMATAS.md) prijungiami prie N.Variantai (tas pats „Rinktis iš katalogo“ dialogas),
      miniatiūros ir 3D peržiūra – savos; pažymėtam FABLE daiktui ir patalpai skydelyje – mygtukas „Rinktis iš katalogo“.
   Reikia (index.html, prieš šį failą): js/fable-data.js, js/fable-tekstura.js, js/fable-modeliai.js. */
(function () {
  const N = (window.N = window.N || {}), D = N.FableData, FT = window.FableTekstura;
  if (!D || !FT || !N.MAT || !N.ITEMS) return;
  const A = () => N.App;
  const LYG = ['', 'ekonominė', 'optimali', 'premium'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hash = (s) => { let a = 7; for (let i = 0; i < s.length; i++) a = (Math.imul(a, 31) + s.charCodeAt(i)) | 0; return Math.abs(a) % 9973 + 1; };
  const KOK = { low: 'zema', medium: 'vidutine', high: 'auksta' };
  const kokybe = () => KOK[(N.View3D && N.View3D.quality) || 'high'] || 'auksta';

  /* ---------- 1) paviršiai → N.MAT ---------- */
  const matId = (e, vi, l) => 'fable-' + e.id + '-' + (vi + 1) + '-' + l;
  const MATS = [];
  D.pavirsiai.forEach((e) => e.v.forEach((v, vi) => [1, 2, 3].forEach((l) => {
    const id = matId(e, vi, l);
    // Neišvardijama savybė: N.MAT[id] veikia visur (taikymas, 3D, sąmata), bet Object.keys(N.MAT) jos nemato – medžiagų parinkikliai ir
    // N.Core.materials.coverage() lieka kaip buvę (įrašų data/materials šioms medžiagoms dar nėra – žr. docs/komanda/fable.md „→ P“).
    Object.defineProperty(N.MAT, id, { enumerable: false, configurable: true, writable: true, value: { id, group: e.g, name: e.pav + ' – ' + v[0].toLowerCase() + ' (' + LYG[l] + ')', short: v[0], tex: e.tex, color: v[1].toLowerCase(), price: e.kodai[l - 1], mult: e.koef[l - 1], dyn: true,
      fable: { tipas: e.id, rastas: v[3] || e.rastas, c1: v[1], c2: v[2] || null, r: e.r, m: e.m, l } } });
    MATS.push(id);
  })));

  const DROBES = new Map(), TEX = new Map();
  /** Procedūrinės tekstūros drobė (talpykla pagal raštą, spalvas ir kokybę). */
  function drobe(f, kok) {
    const key = f.rastas + '|' + f.c1 + '|' + (f.c2 || '') + '|' + kok;
    let c = DROBES.get(key);
    if (!c) { c = FT.drobe(f.rastas, { spalva: f.c1, spalva2: f.c2 || undefined }, kok, hash(f.rastas + f.c1 + (f.c2 || ''))); c.fableKey = key; DROBES.set(key, c); }
    return c;
  }
  function tex3(f, T) {
    const c = drobe(f, kokybe());
    let t = TEX.get(c.fableKey);
    if (!t) {
      t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
      t.repeat.set(1 / c.kartojimas_m, 1 / c.kartojimas_m); t.userData.fable = c.fableKey; t.userData.scan = 'fable'; // „scan“ – kad foninis PBR keitimas (a-pbr.js) šios tekstūros neliestų
      TEX.set(c.fableKey, t);
    }
    return t;
  }
  const siurkstumas = (f) => Math.max(0.05, Math.min(1, f.r * [1, 1.18, 1, 0.82][f.l]));
  /* view3d sienų apdailai naudoja medžiagos KLONĄ (b-build.js finMat, talpykla pagal bazinę medžiagą). Jei klonas sukurtas anksčiau, nei
     uždėjome tekstūrą (pvz. atidarius išsaugotą projektą), jis lieka su sena tekstūra. Sienų medžiagų tekstūros raktas turi medžiagos id,
     todėl sena tekstūra vienareikšmiškai nurodo FABLE medžiagą – scenoje randame tokius klonus ir pataisome. */
  const SENI = new Map(); let klonuTikr = 0;
  function taisykKlonus() {
    const a = A(), T = window.THREE; if (!SENI.size || !T || !a || !a.v3 || !a.v3.root) return 0;
    let n = 0; const mat0 = new Set();
    a.v3.root.traverse((x) => { if (!x.isMesh) return; [].concat(x.material || []).forEach((m) => {
      if (!m || mat0.has(m)) return; mat0.add(m);
      const f = m.map && SENI.get(m.map); if (!f) return;
      m.map = tex3(f, T); m.normalMap = null; m.roughnessMap = null; m.bumpMap = null; m.roughness = siurkstumas(f); m.metalness = f.m || 0; if (m.color) m.color.set('#ffffff'); m.needsUpdate = true; n++;
    }); });
    if (n) { a.v3.dirty = true; if (a.v3.requestRender) a.v3.requestRender(); }
    return n;
  }
  /** Uždeda procedūrinę tekstūrą ant view3d medžiagų (grindų, sienų – su overlay, lubų – BackSide). Grąžina pakeistų skaičių. */
  function taikykMedziaga(id) {
    const T = window.THREE, m0 = N.MAT[id];
    if (!T || !N._matOf || !m0 || !m0.fable) return 0;
    const kok = kokybe(); let n = 0;
    [{}, { overlay: true }, { side: T.BackSide }].forEach((o) => {
      let m; try { m = N._matOf(id, o); } catch (e) { return; }
      if (!m) return;
      const t = tex3(m0.fable, T);
      if (m.map === t && !m.normalMap && !m.roughnessMap && m.userData.fable === kok) return; // tikrinama tikra būsena: view3d foniniai PBR darbai medžiagos tekstūras gali pakeisti vėliau
      if (m.map && m.map !== t && m0.group === 'wall') SENI.set(m.map, m0.fable); // sienų apdailos klonams (b-build.js finMat) – žr. taisykKlonus
      m.map = t; m.normalMap = null; m.roughnessMap = null; m.bumpMap = null;
      m.roughness = siurkstumas(m0.fable); m.metalness = m0.fable.m || 0; if (m.color) m.color.set('#ffffff');
      m.userData.fable = kok; m.needsUpdate = true; n++;
    });
    return n;
  }
  let rev0 = null, kok0 = null, proj0 = null, naud = [];
  /** Projekte naudojamos FABLE medžiagos (bet kuriame lauke: patalpos, zonos, fasadas). */
  function naudojamos(p) { const s = new Set(); try { (JSON.stringify(p).match(/fable-[a-z0-9-]+-\d+-[123]/g) || []).forEach((id) => { if (N.MAT[id] && N.MAT[id].fable && N.MAT[id].fable.rastas) s.add(id); }); } catch (e) { /* */ } return [...s]; }
  /** Projekto medžiagų sąrašas perskaitomas pasikeitus projektui; tekstūra tikrinama kiekvieną kartą – view3d perstatydamas sceną
      medžiagų talpyklą gali išvalyti ir sukurti naujas (be mūsų tekstūros). Patikra pigi: keli Map paieškos kvietimai. */
  function sinchronizuok(force, priesStatyma) {
    const a = A(); if (!a || !a.p || !a.v3) return 0;
    const kok = kokybe();
    if (force || a.p !== proj0 || a.p._rev !== rev0 || kok !== kok0) { proj0 = a.p; rev0 = a.p._rev; kok0 = kok; naud = naudojamos(a.p); klonuTikr = 12; }
    let n = 0; naud.forEach((id) => { n += taikykMedziaga(id); });
    if (n) klonuTikr = 12;
    if (!priesStatyma && klonuTikr > 0) { klonuTikr--; taisykKlonus(); } // keli ciklai po pakeitimo – kol scena perstatoma
    // Uždėta jau po scenos pastatymo: view3d kai kurias medžiagas klonuoja (sienos), todėl sceną reikia perstatyti, kad klonai gautų tekstūrą.
    if (n && !priesStatyma) { if (a.v3.rebuild) a.v3.rebuild(); else { a.v3.dirty = true; if (a.v3.requestRender) a.v3.requestRender(); } }
    return n;
  }
  /** Prieš kiekvieną projekto pakeitimo įrašymą (A.commit → scenos perstatymas) tekstūros uždedamos iš anksto – tada statoma jau su jomis. */
  function kabink() {
    const a = A(); if (!a || a.__fableCommit || typeof a.commit !== 'function') return !!(a && a.__fableCommit);
    a.__fableCommit = true; const c0 = a.commit;
    a.commit = function () { try { sinchronizuok(true, true); } catch (e) { /* 3D dar neparuoštas */ } return c0.apply(this, arguments); };
    return true;
  }
  setInterval(() => { try { kabink(); sinchronizuok(false); } catch (e) { /* 3D dar neparuoštas */ } }, 300);

  /* ---------- 2) daiktai → N.ITEMS ---------- */
  const catOf = (e, l) => 'fable-' + e.id + '-' + l;
  /* Šiuos tipus savo kataloguose jau turi kitos sritys (INTERJERAS – N.IK „ik-…“, APLINKA – „sk-…“, IŠORĖ – ant namo): baldų paletėje FABLE
     dublikato nerodome (hidden), bet per „Įranga ir poilsis → Pridėti iš katalogo“ jie pasiekiami su 3 kainos lygiais ir KAINOS kodais. */
  const KITUR = new Set(['sauna-suomiska', 'sauna-infraraudonuju', 'pirtis-garine', 'spa-sukurine-vonia', 'baseinas-vidaus', 'zidinys-malkinis', 'zidinys-dujinis', 'zidinys-bio', 'zidinys-elektrinis', 'krosnele-malkine', 'namu-kinas', 'sporto-sale', 'biliardo-stalas', 'vyno-kambarys',
    'kondicionierius', 'dulkiu-siurblys-centrinis', 'vandens-filtras', 'ismanieji-namai', 'baseinas-lauko', 'pergola', 'lauko-virtuve', 'ev-ikrovimo-stotele', 'kubilas-lauko', 'lauzaviete', 'siltnamis', 'zaidimu-aikstele', 'robotas-vejapjove', 'garazo-vartai', 'saules-elektrine', 'silumos-siurblys', 'apsauga-kameros']);
  const AUKSTIS = { 'ev-ikrovimo-stotele': 110, kondicionierius: 220, 'ismanieji-namai': 130, 'apsauga-kameros': 240, 'energijos-kaupiklis': 20, rekuperatorius: 110, 'dulkiu-siurblys-centrinis': 60, 'zidinys-bio': 60, 'zidinys-elektrinis': 50, domofonas: 130, gesintuvas: 30, smiginis: 143, 'padangu-laikiklis': 110,
    'ismanioji-spyna': 95, markize: 220, 'isorines-zaliuzes': 90, langines: 90, 'dujine-kaitlente': 90, 'kavos-aparatas': 130, 'lietaus-galva': 100, 'lubu-rozete': 262, veidrodis: 70,
    radiatorius: 12, 'ranksluosciu-dziovintuvas': 60, gartraukis: 150, roletai: 90, 'vidaus-zaliuzes': 90, paveikslas: 110, liustra: 170, 'begeliu-sistema': 245, 'dujinis-katilas': 110, 'plautuve-maisytuvas': 60, 'turekliai-vonioje': 70, 'led-juosta': 255, 'indukcine-kaitlente': 90 };
  D.daiktai.forEach((e) => [1, 2, 3].forEach((l) => {
    const cat = catOf(e, l), c2 = {}; e.v.forEach((v) => { c2[v[1].toLowerCase()] = v[2] ? v[2].toLowerCase() : null; });
    N.ITEMS[cat] = Object.assign({ id: cat, mult: e.koef[l - 1], colors: e.v.map((v) => [v[1].toLowerCase(), v[0]]), sockets: 0, name: e.pav + (l === 2 ? '' : ' (' + LYG[l] + ')'), grp: e.grp, w: e.w, d: e.d, h: e.h,
      model: 'fable', sym: e.w > 60 && e.d > 30 ? 'rect' : 'thin', price: e.kodai[l - 1], hidden: l !== 2 || KITUR.has(e.id), kw: 'fable viskas namuose ' + e.tipas.toLowerCase(), fable: { tipas: e.id, l, c2 } },
    e.wall ? { wall: true } : {}, e.outdoor ? { outdoor: true } : {}, AUKSTIS[e.id] ? { z: AUKSTIS[e.id] } : {});
  }));
  const daiktoTipas = (cat) => { const d = N.ITEMS[cat]; return d && d.fable ? D.daiktai.find((e) => e.id === d.fable.tipas) : null; };

  /* ---------- 2b) durys → N.DOOR_TYPES (neišvardijama, kaip medžiagos: parinkikliai ir kitų sričių sąrašai nepakinta) ---------- */
  (D.durys || []).forEach((e) => [1, 2, 3].forEach((l) => {
    if (!N.DOOR_TYPES) return;
    Object.defineProperty(N.DOOR_TYPES, 'fable-' + e.id + '-' + l, { enumerable: false, configurable: true, writable: true,
      value: { name: e.pav + (l === 2 ? '' : ' (' + LYG[l] + ')'), ext: true, price: e.kodai[l - 1], mult: e.koef[l - 1], w: e.w, h: e.h, style: e.stiliai[l - 1], fable: { tipas: e.id, l } } });
  }));

  /* ---------- 3) katalogas ---------- */
  const FAILAI = ['grindys', 'sienos', 'lubos', 'fasadai', 'stogai', 'lauko-dangos', 'durys', 'iranga'];
  let irasai = null, irasaiP = null;
  const arFable = (r) => !!(r && r.vizualas && r.vizualas.gen === 'fable'); // savos miniatiūros ir 3D peržiūra
  const mano = (r) => !!(r && ((r.saltinis && r.saltinis.tipas === 'fable') || arFable(r))); // visi FABLE įrašai (durys piešiamos bendru būdu)
  const ikelk = (base) => irasaiP || (irasaiP = Promise.all(FAILAI.map((k) => fetch((base || 'data/katalogas/') + 'fable-' + k + '.json').then((r) => r.json()))).then((ds) => (irasai = ds)).catch((e) => { irasaiP = null; throw e; }));
  /** Ar FABLE įrašai jau kataloge (V.load juos prijungia pats, kai indeksas.json turi „papildomi“: ["fable-indeksas.json"] – docs/KATALOGAS-FORMATAS.md). */
  const jauYra = () => { const V = N.Variantai; return !!(V && V.all('iranga').some(arFable) && V.all('grindys').some(arFable)); };
  function prijunk() {
    const V = N.Variantai; if (!V) return 0;
    if (V.registruok) { V.registruok('iranga', 'Įranga ir poilsis'); V.registruok('lauko-dangos', 'Lauko dangos'); } else { V.KATEGORIJOS.iranga = 'Įranga ir poilsis'; V.KATEGORIJOS['lauko-dangos'] = 'Lauko dangos'; }
    if (!irasai || jauYra()) return 0;
    let n = 0;
    irasai.forEach((d) => { const kiti = V.all(d.kategorija).filter((r) => !mano(r)); V.pridek(d.kategorija, { produktai: kiti, variantai: d.irasai }); n += d.irasai.length; });
    return n;
  }
  /** Miniatiūra: paviršiams – procedūrinė tekstūra, daiktams – 3D modelio vaizdas. */
  let thumbR = null;
  function piesk(r, canvas, size) {
    size = size || canvas.width || 160; canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d'), z = r.vizualas || {}, zp = z.parametrai || {};
    if (r.taikymas && r.taikymas.objektas === 'medziaga') {
      const m = N.MAT[r.taikymas.laukai.mat]; if (!m) return canvas;
      const c = drobe(m.fable, size > 200 ? 'vidutine' : 'zema'), k = (size * c.kartojimas_m) / (1.6 * c.width);
      ctx.save(); ctx.scale(k, k); ctx.fillStyle = ctx.createPattern(c, 'repeat'); ctx.fillRect(0, 0, size / k, size / k); ctx.restore();
      const g = ctx.createLinearGradient(0, 0, size, size), a = (1 - siurkstumas(m.fable)) * 0.45; // blizgesys pagal apdailą
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,' + a * 0.4 + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
      return canvas;
    }
    const T = window.THREE;
    ctx.fillStyle = '#ecebe7'; ctx.fillRect(0, 0, size, size);
    if (!T) return canvas;
    try {
      if (!thumbR) { thumbR = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); thumbR.setSize(256, 256, false); }
      const sc = new T.Scene(); sc.background = new T.Color('#ecebe7'); sc.add(new T.HemisphereLight(0xffffff, 0x8a8478, 1.1)); const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(3, 6, 4); sc.add(sun);
      const obj = perziura(r, T); sc.add(obj);
      const bb = new T.Box3().setFromObject(obj), s = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3()), R = Math.max(s.x, s.y, s.z) * 1.45 + 0.2, cam = new T.PerspectiveCamera(36, 1, 0.01, 200);
      cam.position.set(c.x + R * 0.75, c.y + R * 0.55, c.z + R); cam.lookAt(c); thumbR.render(sc, cam);
      ctx.drawImage(thumbR.domElement, 0, 0, size, size);
      obj.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
    } catch (e) { /* be WebGL – lieka fonas */ }
    return canvas;
  }
  /** 3D peržiūros objektas katalogo detalei: paviršiui – plokštė su tekstūra, daiktui – modelis. */
  function perziura(r, T) {
    const g = new T.Group(), zp = (r.vizualas && r.vizualas.parametrai) || {};
    if (r.taikymas && r.taikymas.objektas === 'medziaga') {
      const m = N.MAT[r.taikymas.laukai.mat], f = m.fable, c = drobe(f, 'auksta'), t = new T.CanvasTexture(c);
      t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.repeat.set(2.4 / c.kartojimas_m, 2.4 / c.kartojimas_m);
      const mm = new T.MeshStandardMaterial({ map: t, roughness: siurkstumas(f), metalness: f.m || 0 }), siena = m.group === 'wall';
      const me = new T.Mesh(new T.BoxGeometry(2.4, siena ? 2.4 : 0.06, siena ? 0.06 : 2.4), mm); g.add(me);
      return g;
    }
    const cat = r.taikymas.laukai.cat, d = N.ITEMS[cat], col = r.taikymas.laukai.color;
    N.FableModeliai.statyk(g, d.fable.tipas, d.w / 100, d.d / 100, d.h / 100, col, d.fable.c2[col] || null, d.fable.l, 'high', Math.max(0, d.colors.findIndex((x) => x[0] === col)));
    return g;
  }
  function lopyk() {
    const V = N.Variantai, K = N.KatGfx;
    if (V && V.load && !V.__fable) {
      V.__fable = true;
      const load0 = V.load, piesk0 = V.piesk;
      V.load = async (base, only) => { await load0(base, only); try { if (!jauYra()) await ikelk(base); prijunk(); } catch (e) { console.warn('FABLE katalogas neįkeltas', e); } return V.count(); };
      V.piesk = (r, canvas, size) => (arFable(r) ? piesk(r, canvas, size) : piesk0(r, canvas, size));
      if (V.count().viso && !jauYra()) ikelk().then(prijunk).catch(() => {}); else prijunk();
    }
    if (K && K.gen3d && !K.__fable) {
      K.__fable = true;
      const gen0 = K.gen3d;
      K.gen3d = (it) => { const r = it && it.id && N.Variantai && N.Variantai.byId && N.Variantai.byId[it.id]; return arFable(r) ? { build: (x, T) => perziura(r, T) } : gen0(it); };
    }
    return !!(V && V.__fable && K && K.__fable);
  }
  document.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'SCRIPT' && /variantai-katalogas|katgfx/.test(e.target.src || '')) lopyk(); }, true);
  const lopT = setInterval(() => { if (lopyk()) clearInterval(lopT); }, 250);

  /* ---------- skydelis: „Rinktis iš katalogo“ FABLE daiktui ir patalpai ---------- */
  const viso = () => { try { const D2 = N.Core.derive(A().p); return (D2.price && D2.price.total) || (D2.cost && D2.cost.total) || null; } catch (e) { return null; } };
  const variantas = (rec) => ({ id: rec.id, name: rec.pavadinimas, lvl: rec.kainosLygis || null, eur: rec.kaina.eur, unit: rec.kaina.vienetas, codes: (rec.kaina.sudetis || []).map((x) => ({ code: x.kodas, k: x.koef == null ? 1 : x.koef })) });
  function pranesk(rec, pries) { const a = A(), po = viso(), d = pries != null && po != null ? po - pries : null; a.toast('Pasirinkta: ' + rec.pavadinimas + (d != null && Math.abs(d) >= 1 ? ' (' + (d > 0 ? '+' : '−') + N.fmtMoney(Math.abs(d)) + ')' : '') + '.'); }
  /** Pažymėtam daiktui pritaiko katalogo įrašą (tipas, kainos lygis, spalva). */
  function taikykDaiktui(rec, id) {
    const a = A(), it = a.p.items.find((q) => q.id === id), L = rec.taikymas.laukai;
    if (!it || !N.ITEMS[L.cat]) return { ok: false, reason: 'Pirmiausia pasirinkite daiktą plane arba 3D vaizde.' };
    const pries = viso(), senas = N.ITEMS[it.cat] || {}, naujas = N.ITEMS[L.cat];
    if (!senas.fable || senas.fable.tipas !== naujas.fable.tipas) { delete it.w; delete it.d; delete it.h; delete it.size; }
    it.cat = L.cat; it.color = L.color; it.variant = variantas(rec);
    a.commit(); pranesk(rec, pries);
    return { ok: true, msg: rec.pavadinimas };
  }
  /** Pažymėtoje patalpoje (arba sklype – lauko daiktams) pastato naują daiktą iš katalogo. */
  function pridekPatalpoje(rec, roomId) {
    const a = A(), r = a.p.rooms.find((q) => q.id === roomId), L = rec.taikymas.laukai, d = N.ITEMS[L.cat];
    if (!r || !d) return { ok: false, reason: 'Pirmiausia pasirinkite patalpą.' };
    const pries = viso(), n = r.pts.length, cx = r.pts.reduce((s, q) => s + q[0], 0) / n, cy = r.pts.reduce((s, q) => s + q[1], 0) / n;
    const o = { id: N.uid('i'), level: d.outdoor ? 0 : r.level, cat: L.cat, x: Math.round(cx), y: Math.round(cy), rot: 0, color: L.color, variant: variantas(rec) };
    a.p.items.push(o); a.commit(); a.select({ kind: 'item', id: o.id }); pranesk(rec, pries);
    return { ok: true, msg: rec.pavadinimas + ' – pastatyta patalpos viduryje, perkelkite į vietą' };
  }
  /** Lauko zonai (terasa, įvažiavimas, takas, veja) pritaiko dangą iš katalogo. */
  function taikykDanga(rec, roomId) {
    const a = A(), r = a.p.rooms.find((q) => q.id === roomId), mat = rec.taikymas.laukai.mat;
    if (!r || !N.MAT[mat]) return { ok: false, reason: 'Pirmiausia pasirinkite lauko zoną.' };
    const pries = viso(); r.floor = mat; r.floorVariant = variantas(rec); a.commit(); pranesk(rec, pries);
    return { ok: true, msg: rec.pavadinimas };
  }
  function atverk(opts) {
    const P = N.VariantaiP;
    if (!P || !P.load) { A().toast('Katalogas neįkeltas.'); return Promise.resolve(null); }
    return P.load().then(() => { lopyk(); return jauYra() ? prijunk() : ikelk().then(prijunk); }).then(() => N.VariantaiUI.dialog(Object.assign({ kategorija: 'iranga', tinka: () => ({ ok: true }) }, opts)))
      .catch((e) => { console.warn('FABLE katalogas', e); A().toast('Katalogo įkelti nepavyko. Patikrinkite ryšį ir pabandykite dar kartą.'); return null; });
  }
  if (N.ItemPanel && N.ItemPanel.register) {
    N.ItemPanel.register('fable-iranga', {
      kinds: ['item', 'room'], order: 13, title: 'Įranga ir poilsis',
      render(s, p) {
        if (s.kind === 'item') {
          const it = p.items.find((q) => q.id === s.id), e = it && daiktoTipas(it.cat); if (!e) return '';
          const v = it.variant, l = N.ITEMS[it.cat].fable.l;
          return `<div class="vkpan fable-pan"><h2>Rinktis iš katalogo</h2><p class="mu">${esc(v ? v.name : e.pav + ' (' + LYG[l] + ')')} · ${esc(N.fmtMoney ? N.fmtMoney(e.eur[l - 1]) : e.eur[l - 1] + ' €')} (preliminari kaina)</p><div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn sm" data-fable="tipas">${esc(e.pav)} (${e.v.length * 3})</button><button class="btn sm" data-fable="visi">Visa įranga (${D.daiktai.reduce((n, x) => n + x.v.length * 3, 0)})</button></div></div>`;
        }
        const r = p.rooms.find((q) => q.id === s.id); if (!r || !r.pts) return '';
        if (N.isOutdoor && N.isOutdoor(r)) { const v = r.floorVariant; return `<div class="vkpan fable-pan"><h2>Rinktis iš katalogo</h2>${v && N.MAT[r.floor] && N.MAT[r.floor].fable ? `<p class="mu">${esc(v.name)}</p>` : ''}<div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn sm" data-fable="danga">Lauko dangos (${D.pavirsiai.filter((x) => x.g === 'out').reduce((n, x) => n + x.v.length * 3, 0)})</button><button class="btn sm" data-fable="prideti">Lauko įranga</button></div></div>`; }
        return `<div class="vkpan fable-pan"><h2>Įranga ir poilsis</h2><p class="mu">Pirtys, židiniai, namų kinas, sporto salė, baseinai, lauko virtuvė, elektromobilio stotelė, saulės elektrinė ir kt.</p><div class="row"><button class="btn sm" data-fable="prideti">Pridėti iš katalogo (${D.daiktai.reduce((n, x) => n + x.v.length * 3, 0)})</button></div></div>`;
      },
      onClick(ev, s, p) {
        const b = ev.target.closest && ev.target.closest('[data-fable]'); if (!b) return false;
        if (s.kind === 'item') { const it = p.items.find((q) => q.id === s.id), e = it && daiktoTipas(it.cat); atverk({ pavadinimas: 'Katalogas – ' + (e ? e.pav : 'Įranga ir poilsis'), tipas: b.dataset.fable === 'tipas' && e ? e.pav : null, onPick: (rec) => taikykDaiktui(rec, s.id) }); }
        else if (b.dataset.fable === 'danga') atverk({ kategorija: 'lauko-dangos', pavadinimas: 'Katalogas – Lauko dangos', onPick: (rec) => taikykDanga(rec, s.id) });
        else atverk({ pavadinimas: 'Katalogas – Įranga ir poilsis', onPick: (rec) => pridekPatalpoje(rec, s.id) });
        return true;
      },
    });
  }
  N.Fable = { taikykDanga, daiktai: () => D.daiktai.map((e) => e.id), paleteje: () => D.daiktai.filter((e) => !KITUR.has(e.id)).map((e) => e.id), medziagos: () => MATS.slice(), matId, catOf, drobe, taikykMedziaga, sinchronizuok, naudojamos, ikelk, prijunk, lopyk, piesk, perziura, atverk, taikykDaiktui, pridekPatalpoje, daiktoTipas, kokybe };
})();
