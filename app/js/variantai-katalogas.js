/* VARIANTAI: produktų ir variantų katalogas (data/katalogas/*.json) – įkėlimas, filtrai (kaina / lygis / stilius / tipas / paieška),
   aspektai (kiek rezultatų kiekvienam filtrui), kainos tekstas ir adapteris į N.KatGfx (3D / 2D peržiūra).
   Duomenų schema – data/katalogas/schema.json. Veikia naršyklėje (N.Variantai) ir Node (module.exports) – be DOM.
   Kainų ir plotų pats neskaičiuoja: rodo, kas įrašyta kataloge (procedūrinių variantų kaina – kainyno kodai, žr. tools/variantai-gen.js).
   Vartotojui matomi tekstai – be kūrėjų žymų („prielaida – tikslinama“). */
(function () {
  const root = typeof window !== 'undefined' ? window : {};
  const N = (root.N = root.N || {});
  const V = (N.Variantai = N.Variantai || {});

  V.LYGIAI = { 1: 'Ekonomiškai', 2: 'Optimaliai', 3: 'Premium' };
  V.STILIAI = { boho: 'Boho', classic: 'Klasikinis', coastal: 'Pajūrio', country: 'Kaimiškas', dark: 'Tamsus šiuolaikinis', eco: 'Ekologiškas', farmhouse: 'Sodybos', industrial: 'Industrinis', japandi: 'Japandi', loft: 'Loftas', mediterranean: 'Vidurio jūros', minimal: 'Minimalistinis', neoclassic: 'Neoklasikinis', scandi: 'Skandinaviškas', warm: 'Šiltas' };
  V.KATEGORIJOS = { langai: 'Langai', durys: 'Durys', stogai: 'Stogai', fasadai: 'Fasadai', grindys: 'Grindys', sienos: 'Sienos', lubos: 'Lubos', laiptai: 'Laiptai', turekliai: 'Turėklai', virtuves: 'Virtuvės', vonios: 'Vonios', sviestuvai: 'Šviestuvai', baldai: 'Baldai', aplinka: 'Aplinka', dekoras: 'Dekoras', medziagos: 'Statybinės medžiagos', 'langu-priedai': 'Langų priedai (palangės, stiklo paketai, profiliai)', 'virtuves-priedai': 'Virtuvės technika ir maišytuvai', iranga: 'Namų įranga (pirtis, židiniai, SPA, kinas, sportas)', kiemas: 'Kiemas (baseinai, kubilai, dangos, gultai, šviestuvai)', inzinerija: 'Inžinerija', sildymas: 'Šildymas (šilumos siurbliai, katilai, grindinis, radiatoriai)' };
  /** Naujos kategorijos pavadinimas (FABLE ir kt.): N.Variantai.registruok('santechnika', 'Santechnika'). */
  V.registruok = (kat, pav) => { V.KATEGORIJOS[kat] = pav; };
  V.pavadinimas = (kat) => V.KATEGORIJOS[kat] || kat;
  const STALE_DAYS = 90;
  let DOCS = {}; // kategorija → { produktai: [], variantai: [] }
  let ALL = [];

  /* papildomos medžiagos (vizualas.apibr) → N.MAT neišvardijamai (kaip FABLE), kad 3D, kaina ir miniatiūra veiktų ir be variantai-medziagos.js */
  /* Tikrų gaminių 3D mastelis iš faktų: m.vk = { grain (tinko grūdelis mm), board (lentos plotis mm), pat {type:'panels', w, h, joint} } – kabliukai N.Core.materials (kaip isore-gaminiai.js) */
  let hooked = false;
  const hookMat = () => {
    const M = N.Core && N.Core.materials; if (hooked || !M) return; hooked = true;
    const wrap = (fn, f) => { const o = M[fn]; M[fn] = function (m) { const r = typeof o === 'function' ? o.apply(this, arguments) : undefined; if (r) return r; const v = m && m.vk ? f(m.vk) : undefined; return v == null ? r : v; }; };
    wrap('boardMM', (vk) => vk.board || undefined);
    wrap('procWorldMM', (vk) => (vk.grain ? Math.round(vk.grain * 220) : undefined));   // 220 grūdelių langelių vienam pasaulio ilgiui (a-pbr.js plaster)
    wrap('patternOf', (vk) => (vk.pat ? Object.assign({}, vk.pat) : undefined));
    const ke = M.keyExtra; M.keyExtra = function (m) { const r = typeof ke === 'function' ? ke.apply(this, arguments) : ''; const vk = m && m.vk; return vk ? (r || '') + (vk.board ? 'b' + vk.board : '') + (vk.grain ? 'g' + vk.grain : '') + (vk.pat ? 'p' + vk.pat.w + 'x' + vk.pat.h : '') : r; };
  };
  const regMed = () => { if (!N.MAT) return; hookMat(); ALL.forEach((r) => { const m = r.vizualas && r.vizualas.apibr; if (m && !N.MAT[m.id]) Object.defineProperty(N.MAT, m.id, { enumerable: false, configurable: true, writable: true, value: Object.assign({}, m) }); }); };
  const reindex = () => { ALL = []; Object.keys(DOCS).forEach((k) => ALL.push(...DOCS[k].produktai, ...DOCS[k].variantai)); V.byId = Object.fromEntries(ALL.map((r) => [r.id, r])); regMed(); };
  /** Prideda vienos kategorijos duomenis ({ produktai: [], variantai: [] }); kartotinis kvietimas pakeičia. */
  V.pridek = (kat, d) => { DOCS[kat] = { produktai: d.produktai || [], variantai: d.variantai || [] }; reindex(); };
  /** Sinchroninis įkėlimas: { 'langai.json': doc, 'langai-variantai.json': doc, … } (indeksas.json ir schema.json ignoruojami). */
  V.init = (failai) => {
    DOCS = {};
    Object.keys(failai).forEach((f) => {
      if (['indeksas.json', 'fable-indeksas.json', 'schema.json', 'import-ataskaita.json', 'medziagos-papildomos.json'].includes(f)) return;
      const d = failai[f];
      if (!d || !Array.isArray(d.irasai)) return;
      const o = (DOCS[d.kategorija] = DOCS[d.kategorija] || { produktai: [], variantai: [] });
      (/-variantai\.json$/.test(f) ? o.variantai : o.produktai).push(...d.irasai);
    });
    reindex();
    return V.count();
  };
  /** Tingus kategorijų įkėlimas per <script src="js/variantai-data/<kat>.js"> (veikia ir atidarius failą be serverio; sugeneruoja tools/variantai-bundle.js). */
  V.ikelk = (kats, baseUrl) => Promise.all((kats || []).map((k) => new Promise((res, rej) => {
    if (DOCS[k]) return res();
    const D = (N.VariantaiData = N.VariantaiData || {});
    const done = () => { if (D[k]) { V.pridek(k, D[k]); res(); } else rej(new Error('Nėra duomenų: ' + k)); };
    if (D[k]) return done();
    const sc = document.createElement('script'); sc.src = (baseUrl || 'js/variantai-data/') + k + '.js'; sc.onload = done; sc.onerror = () => rej(new Error('Nepavyko įkelti ' + sc.src)); document.head.appendChild(sc);
  })));
  /** Asinchroninis įkėlimas per fetch: base – katalogo URL su „/“ gale (pvz. '../data/katalogas/'). */
  V.load = async (base, only) => {
    base = base || '../data/katalogas/';
    const idx = await (await fetch(base + 'indeksas.json')).json();
    /* papildomi indeksai (FABLE: fable-indeksas.json) – tik jei pagrindiniame indekse išvardinti `papildomi: ['fable-indeksas.json']` (be 404 triukšmo) */
    for (const nm of idx.papildomi || []) { try { const r = await fetch(base + nm); if (r.ok) { const fx = await r.json(); idx.failai = idx.failai.concat((fx.failai || []).map((x) => Object.assign({}, x, { tipas: 'produktai' }))); } } catch (e) { /* nėra */ } }
    const files = idx.failai.filter((x) => !only || only.includes(x.kategorija));
    const docs = {};
    await Promise.all(files.map(async (x) => { docs[x.failas] = await (await fetch(base + x.failas)).json(); }));
    return V.init(docs);
  };
  V.count = () => ({ viso: ALL.length, kategorijos: Object.keys(DOCS).length });
  V.kategorijos = () => Object.keys(DOCS).sort();
  V.all = (kat) => (kat ? (DOCS[kat] ? DOCS[kat].produktai.concat(DOCS[kat].variantai) : []) : ALL.slice());

  const dienos = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
  /** Ar kaina sena (> 90 d.) arba be datos. Procedūrinių variantų kaina – iš kainyno, datos neturi: nelaikoma sena. */
  V.arSena = (r, now) => {
    if (r.saltinis.tipas !== 'informatorius') return false;
    const d = r.saltinis.data;
    return !d || dienos(d, now || new Date().toISOString().slice(0, 10)) > STALE_DAYS;
  };
  V.kaina = (r) => (r.kaina && r.kaina.eur != null ? r.kaina.eur : null);
  /** „85,00 € / vnt.“, „prielaida – tikslinama“ pridedama, kur kaina nepatikrinta; be kainos – „kaina nenurodyta“. */
  V.kainaTekstas = (r, now) => {
    const e = V.kaina(r);
    if (e == null) return 'kaina nenurodyta';
    let t = e.toFixed(2).replace('.', ',') + ' €' + (r.kaina.vienetas ? ' / ' + String(r.kaina.vienetas).replace(/\.$/, '') : '');
    if (r.kaina.tipas === 'prielaida') t += ' (prielaida – tikslinama)';
    else if (V.arSena(r, now)) t += ' (kaina gali būti pasenusi)';
    return t;
  };

  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const arr = (x) => (x == null ? null : Array.isArray(x) ? x : [x]);
  const tinka = (r, f, be) => {
    if (be !== 'lygis' && f.lygis && !arr(f.lygis).includes(r.kainosLygis)) return false;
    if (be !== 'stiliai' && f.stiliai && f.stiliai.length && !f.stiliai.some((s) => (r.stiliai || []).includes(s))) return false;
    if (be !== 'tipas' && f.tipas && r.tipas !== f.tipas) return false;
    if (be !== 'kaina') {
      const e = V.kaina(r);
      if (f.min != null && (e == null || e < f.min)) return false;
      if (f.max != null && (e == null || e > f.max)) return false;
    }
    if (f.saltinis && r.saltinis.tipas !== f.saltinis) return false;
    if (f.taikomas && !r.taikymas) return false;
    if (f.durysExt != null && r.taikymas && r.taikymas.objektas === 'durys') { const d = (N.DOOR_TYPES || {})[r.taikymas.laukai.type]; if (d && !!d.ext !== f.durysExt) return false; }
    if (f.cats && f.cats.length && !(r.taikymas && f.cats.includes(r.taikymas.laukai.cat))) return false;
    if (f.objektai && f.objektai.length && !(r.taikymas && f.objektai.includes(r.taikymas.objektas))) return false;
    if (f.tikPatikrinta && !r.saltinis.patikrinta) return false;
    if (!f.rodykSenas && V.arSena(r, f.now)) return false;   // „patikrinta: pasenę“ (> 90 d. nuo šiandien) – tikras gaminys nerodomas, nors importo metu buvo šviežias; f.rodykSenas – tik peržiūrai
    if (f.slepkBeKainos && V.kaina(r) == null) return false;
    if (f.q) { const t = norm([r.pavadinimas, r.gamintojas, r.tipas, r.serija].join(' ')); if (!norm(f.q).split(/\s+/).every((w) => t.includes(w))) return false; }
    return true;
  };
  /** Vizualinis parašas: du įrašai su tuo pačiu parašu piešiami vienodai (skiriasi tik dydis ar kaina) – sąraše rodomas vienas. */
  V.vizPar = (r) => {
    const z = r.vizualas || {};
    if (r.saltinis.tipas === 'procedurinis') return [r.kategorija, z.spalva, z.paviršius, z.medziaga, JSON.stringify(z.parametrai || {})].join('|');
    return [r.kategorija, z.gen, z.spalva, ((r.variantai.spalvos || [])[0] || ''), norm(r.tipas), norm(r.pavadinimas).replace(/[0-9][0-9.,×x*\- ]*(mm|cm|m|w|l|kw|lm|k)?\b/g, '').replace(/\s+/g, ' ').trim()].join('|');
  };
  const dedup = (a) => { const seen = new Set(); return a.filter((r) => { const k = V.vizPar(r); if (seen.has(k)) return false; seen.add(k); return true; }); };
  /** Filtravimas: f = { lygis: 1|[1,2], stiliai: ['scandi'], min, max (€), tipas, q, saltinis: 'procedurinis'|'informatorius', tikPatikrinta, rodykSenas, slepkBeKainos, now }.
      Rikiuojama pagal kainą (be kainos – gale), tada pagal id (stabili tvarka). */
  V.filter = (kat, f) => {
    f = f || {};
    const rez = V.all(kat).filter((r) => tinka(r, f)).sort((a, b) => {
      const x = V.kaina(a), y = V.kaina(b);
      if (x == null && y == null) return a.id < b.id ? -1 : 1;
      if (x == null) return 1;
      if (y == null) return -1;
      return x - y || (a.id < b.id ? -1 : 1);
    });
    const r2 = f.unikalus ? dedup(rez) : rez;
    if (f.rikiuok !== 'ivairove') return r2;
    /* „įvairovė“: pakaitomis po vieną iš kiekvienos kainos grupės (kainyno kodų derinys; be kodų – kainos lygis), pakaitomis pigiausia / brangiausia grupė –
       gretimos kortelės skiriasi ir vaizdu, ir modelio kaina (pasirinkus kitą kortelę kaina keičiasi) */
    const key = (r) => ((r.kaina && r.kaina.sudetis) || []).map((x) => x.kodas + '×' + x.koef).join('+') || 'L' + (r.kainosLygis || 0);
    const gm = {};
    r2.forEach((r) => { const k = key(r); (gm[k] = gm[k] || { k, arr: [], max: 0 }).arr.push(r); gm[k].max = Math.max(gm[k].max, V.kaina(r) || 0); });
    const asc = Object.values(gm).sort((x, y) => x.max - y.max || (x.k < y.k ? -1 : 1)), alt = [];
    for (let i = 0, j = asc.length - 1; i <= j; i++, j--) { alt.push(asc[i]); if (j > i) alt.push(asc[j]); } // pigiausia, brangiausia, antra pigiausia, antra brangiausia …
    const g = alt.map((x) => x.arr), out = [];
    for (let i = 0; g.some((x) => i < x.length); i++) g.forEach((x) => { if (i < x.length) out.push(x[i]); });
    return out;
  };
  /** Aspektai filtrų juostai: kiek rezultatų kiekvienam lygiui / stiliui / tipui (kiti filtrai taikomi), kainų intervalas. */
  V.facets = (kat, f) => {
    f = f || {};
    const out = { lygiai: { 1: 0, 2: 0, 3: 0 }, stiliai: {}, tipai: {}, kaina: { min: null, max: null }, viso: 0 };
    V.all(kat).forEach((r) => {
      if (tinka(r, f, 'lygis') && r.kainosLygis) out.lygiai[r.kainosLygis]++;
      if (tinka(r, f, 'stiliai')) (r.stiliai || []).forEach((s) => (out.stiliai[s] = (out.stiliai[s] || 0) + 1));
      if (tinka(r, f, 'tipas') && r.tipas) out.tipai[r.tipas] = (out.tipai[r.tipas] || 0) + 1;
      if (tinka(r, f, 'kaina')) { const e = V.kaina(r); if (e != null) { out.kaina.min = out.kaina.min == null ? e : Math.min(out.kaina.min, e); out.kaina.max = out.kaina.max == null ? e : Math.max(out.kaina.max, e); } }
      if (tinka(r, f)) out.viso++;
    });
    if (f.unikalus) out.viso = V.filter(kat, f).length;
    return out;
  };

  /* ---------- Adapteris į N.KatGfx (K.normalize(V.toKatRow(r)) → K.thumb / K.gen3d) ---------- */
  const KATCAT = { langai: 'windows', durys: 'doors', stogai: 'roofing', laiptai: 'stairs', turekliai: 'railings', sviestuvai: 'lights', baldai: 'furniture', virtuves: 'paint', vonios: 'sanitary', dekoras: 'textile', grindys: 'floor', aplinka: 'garden', sienos: 'paint', fasadai: 'paint', lubos: 'paint', kiemas: 'garden', medziagos: 'paint', 'langu-priedai': 'windows', 'laiptu-priedai': 'stairs', 'vonios-priedai': 'sanitary', 'virtuves-priedai': 'furniture' };
  const DIMS = { langai: '1200×1400', durys: '900×2100', laiptai: '900×2800', turekliai: '2000×1000' };
  /* Procedūrinio varianto pavadinimas „KatGfx kalba“: generatorių parametrai skaitomi iš teksto (g3d-langai / g3d-laiptai / g3d-dangos),
     todėl iš struktūrinių parametrų sudaromas kanoninis pavadinimas. Vartotojui rodomas r.pavadinimas, ne šis. */
  const FRAME = { pvc: 'PVC langas', wood: 'Medinis langas', alu: 'Aliuminio langas', woodalu: 'Medžio–aliuminio langas', woodal: 'Medžio–aliuminio langas' };
  const OPEN = { fixed: 'fiksuotas', turn: 'varstomas', 'tilt-turn': 'atverčiamas-varstomas', 'varstomas-atlenkiamas': 'atverčiamas-varstomas', varstomas: 'varstomas', fiksuotas: 'fiksuotas', 'lift-slide': 'HST pakeliamas-stumdomas' };
  const STAIR = { straight: 'Tiesūs', 'L-landing': 'L formos su aikštele', 'L-winder': 'L formos su pasukamosiomis pakopomis (laiptelėmis)', U: 'U formos', spiral: 'Sraigtiniai', floating: 'Tiesūs konsoliniai' };
  const STSTR = { wood: 'mediniai', concrete: 'betoniniai gelžbetoniniai', 'steel-wood': 'metaliniai su medinėmis pakopomis' };
  const RAIL = { 'glass-frame': 'stiklo turėklai', 'glass-frameless': 'stiklo turėklai be rėmo', 'vertical-rods': 'vertikalūs strypai', 'horizontal-rods': 'horizontalūs strypai', cables: 'horizontalūs lynai', 'wood-balusters': 'mediniai balustrai', wrought: 'vertikalūs kalto metalo strypai', perforated: 'vertikalūs strypai (perforuotas lakštas)' };
  const COVER = [[/concrete/, 'betoninės čerpės'], [/ceramic/, 'keraminės čerpės'], [/seam/, 'klotinė skarda (stačiosios siūlės)'], [/profile/, 'profiliuota skarda moduliai'], [/shingle/, 'bituminės čerpelės'], [/steeltile/, 'plieninės čerpės moduliai'], [/slate/, 'skalūnas']];
  V.kanonVardas = (r) => {
    if (!r.saltinis || r.saltinis.tipas !== 'procedurinis') return r.pavadinimas;
    const p = (r.vizualas && r.vizualas.parametrai) || {};
    if (r.kategorija === 'langai' && p.frame) {
      return [FRAME[p.frame] || 'PVC langas', p.glass + ' stiklų paketas', 'profilis ' + p.profileMM + ' mm', p.sashes + ' varčių', OPEN[p.opening] || 'varstomas'].concat(p.transom || p.grid ? ['su skersiniu'] : []).join(', ');
    }
    if (r.kategorija === 'laiptai' && p.type) return STAIR[p.type] + ' laiptai, ' + STSTR[p.structure] + ', pakopos ' + (p.tread || '');
    if (r.kategorija === 'turekliai' && p.kind) return 'Turėklai, ' + RAIL[p.kind];
    if (r.kategorija === 'stogai' && p.cover) { const c = COVER.find((x) => x[0].test(p.cover)); if (c) return c[1][0].toUpperCase() + c[1].slice(1); }
    return r.pavadinimas;
  };
  V.toKatRow = (r) => {
    const v = r.variantai || {}, p = (v.parametrai) || {}, z = r.vizualas || {};
    let dims = r.matmenys && r.matmenys.raw ? r.matmenys.raw : '';
    if (!dims) {
      dims = DIMS[r.kategorija] || '';
      if (z.parametrai && z.parametrai.w && z.parametrai.h && /^(langai|durys)$/.test(r.kategorija)) dims = Math.round(z.parametrai.w * 10) + '×' + Math.round(z.parametrai.h * 10); // arkiniai / vitrinos – jų dydis
      if (r.kategorija === 'durys') dims = p.grupe === 'garažo' ? '2500×2125' : p.grupe === 'vidaus' ? '800×2050' : '900×2100';
    }
    let cat = KATCAT[r.kategorija] || 'decor';
    if (z.paviršius && /tile|brick/.test(z.paviršius) && r.kategorija !== 'stogai') cat = r.kategorija === 'grindys' || r.kategorija === 'aplinka' ? 'tiles' : cat;
    return {
      id: r.id, cat, sub: r.tipas || '', name: V.kanonVardas(r), maker: r.gamintojas || '', shop: r.saltinis.parduotuve || '', price: r.kaina && r.kaina.eur != null ? r.kaina.eur : '',
      unit: (r.kaina && r.kaina.vienetas) || 'vnt.', dims, color: z.spalva || ((v.spalvos || [])[0]) || '', material: (v.medziagos || [])[0] || (r.kategorija === 'turekliai' ? '' : p.medziaga || p.danga) || '', url: r.saltinis.nuoroda || '', date: r.saltinis.data || '',
    };
  };
  /** Piešia miniatiūrą į canvas: pirma savi procedūriniai vaizdai (N.VariantaiVaizdai: laiptai, virtuvės, vonios, stogai), kitaip N.KatGfx. */
  V.piesk = (r, canvas, size) => {
    size = size || canvas.width || 160;
    if (N.VariantaiVaizdai && N.VariantaiVaizdai.draw(r, canvas, size)) return canvas;
    const K = N.KatGfx; K.drawThumb(K.normalize(V.toKatRow(r)), size, canvas);
    if (r.saltinis && r.saltinis.tipas === 'informatorius' && /^(turekliai|tvoros|laiptai|stogai|kiemas)$/.test(r.kategorija)) { // tikri gaminiai dalijasi keliais 3D atitikmenimis – juostelė su faktais (gamintojas, dydis, kaina) juos atskiria
      const x = canvas.getContext('2d'), kn = r.kaina && r.kaina.eur != null ? Math.round(r.kaina.eur) + ' €' : '';
      x.fillStyle = 'rgba(255,255,255,.82)'; x.fillRect(0, size * 0.78, size, size * 0.22); x.fillStyle = '#222'; x.textAlign = 'center';
      x.font = 'bold ' + Math.round(size / 12) + 'px sans-serif'; x.fillText(String(r.gamintojas || '').slice(0, 14), size / 2, size * 0.87);
      x.font = Math.round(size / 14) + 'px sans-serif'; x.fillText([r.matmenys && r.matmenys.raw ? String(r.matmenys.raw).slice(0, 12) : '', kn].filter(Boolean).join(' · '), size / 2, size * 0.96);
    }
    return canvas;
  };
  /** Programos modelio laukai, kuriuos šis variantas nustato (langas: frame/style/color; durys: type/color; stogas: type/cover; laiptai: cat/color; medžiaga: mat; virtuvė: shape/front/top; vonia: items; tvora: fence/color) arba null. */
  V.taikymas = (r) => r.taikymas || null;

  if (typeof module !== 'undefined' && module.exports) module.exports = V;
})();
