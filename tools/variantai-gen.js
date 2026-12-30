#!/usr/bin/env node
/* VARIANTAI: procedūrinių variantų generatorius → data/katalogas/<kategorija>-variantai.json.
   A) Parametriniai (langai, durys, stogai, laiptai, turėklai, virtuvės, vonios, lubos, aplinka): ašių derinys su suderinamumo taisyklėmis;
      kaina – tik iš kainyno (N.PRICES, savininkas K) pagal kodą × koeficientas; koeficientas ≠ 1 arba nepatikrintas kodas → „prielaida – tikslinama“.
   B) Nuorodos į esamas medžiagas (data/materials: grindys, sienos, fasadai, stogų dangos, lubos, lauko dangos, stalviršiai) – kaina iš medžiagos build.price.
   Viskas procedūrinė arba CC0 (pbr rinkinio vardas iš data/materials); jokių parduotuvių nuotraukų ir aprašymų.
   Naudojimas: node tools/variantai-gen.js [--check]  (--check: tik palygina su įrašytais failais ir baigia su kodu 1, jei jie pasenę) */
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./variantai-lib.js');
const { validate } = require('./json-schema-lite.js');
const R = path.join(__dirname, '..'), OUT = path.join(R, 'data/katalogas');
const gen = require('./materials-gen.js');
const N = gen.loadApp(['core/rules.js', 'core/materials-data.js', 'core/materials.js', 'plants-growth.js', 'plants-extra.js', 'site-prices.js']);   // augalų lapas (Aplinka) → N.ITEMS AUG-… ir kainos
const PB = N.Core.PriceBook, MD = N.Core.MATERIALS_DATA;

/* ---------- pagalbinės ---------- */
const kainaIs = (sud) => {
  let t = 0, tikra = true;
  sud.forEach(([k, f]) => { const g = PB.get(k); if (!g) throw new Error('kainyne nėra kodo ' + k); t += PB.unit(k, f).t; if (f !== 1 || !g.checked) tikra = false; });
  return { eur: Math.round(t * 100) / 100, tikra, vienetas: '€/' + (PB.get(sud[0][0]).u || 'vnt').replace(/ stogo$/, '') };
};
const unitNorm = (v) => v.replace('€/', '').replace(/^kompl\.$/, 'kompl.');
const visi = [];
function mk(kat, tipas, pav, par, viz, sud, stiliai, pastaba, taik) {
  const k = kainaIs(sud);
  const rec = {
    id: 'PV-' + L.PREFIKSAS[kat] + '-' + L.maisa(kat, tipas, pav, JSON.stringify(par)), kategorija: kat, tipas, gamintojas: null, serija: null, pavadinimas: pav, matmenys: null,
    variantai: { parametrai: par }, kainosLygis: null,
    kaina: { eur: k.eur, vienetas: unitNorm(k.vienetas) === 'm² stogo' ? 'm²' : unitNorm(k.vienetas), tipas: k.tikra ? 'rinka' : 'prielaida', pastaba: (pastaba ? pastaba + '. ' : '') + 'Kainyno kodai: ' + sud.map(([c, f]) => c + (f !== 1 ? '×' + f : '')).join(' + ') + (k.tikra ? '' : '; prielaida – tikslinama'), sudetis: sud.map(([kodas, koef]) => ({ kodas, koef })) },
    saltinis: { tipas: 'procedurinis', nuoroda: null, failas: null, eilute: null, parduotuve: null, data: null, patikrinta: k.tikra },
    ispejimai: k.tikra ? [] : ['kaina-prielaida'], vizualas: Object.assign({ gen: L.GEN[kat], spalva: null, pbr: null, modelis: null }, viz), stiliai: stiliai || [],
  };
  if (taik) rec.taikymas = taik;
  visi.push(rec);
  return rec;
}
const sp = (hex) => hex;

/* rėmų spalvos: N.FRAME_COLORS pavadinimai keitėsi (pvz. „RAL 9016 balta“) – standartiniai pavadinimai surandami pagal pabaigą / žodį */
function frameSpalvos() {
  const f = (re) => { const e = N.FRAME_COLORS.find(([, nm]) => re.test(nm.toLowerCase())); return e ? e[0] : null; };
  return { Balta: f(/balta$/) || '#ffffff', Antracitas: f(/antracitas$/) || '#2f3338', Juoda: f(/juoda$/) || '#111214', Riešutas: f(/^riešutas$/) || '#6b4a33', 'Auksinis ąžuolas': f(/auksinis ąžuolas/) || '#a67b52', Sidabrinė: f(/sidabrinė$/) || '#8d9094', 'Tamsiai žalia': f(/žalia$/) || '#3d5244' };
}

/* ---------- A1. LANGAI: N.WIN_FRAMES × N.WIN_STYLES × spalva (kaip programos modelyje: o.frame, o.style, o.color) ---------- */
(function langai() {
  const FS = N.WIN_FRAMES, ST = N.WIN_STYLES, FC = frameSpalvos();
  /* įprasta gamintojų paletė kiekvienam rėmui (prielaida – tikslinama; kaina nuo spalvos nepriklauso) */
  const SP = { pvc: ['Balta'], pvcl: ['Antracitas', 'Juoda', 'Riešutas', 'Auksinis ąžuolas', 'Sidabrinė', 'Tamsiai žalia'], pvc2: ['Balta'], pvcA: ['Balta', 'Sidabrinė'], pvcAnt: ['Antracitas'], wood: ['Balta', 'Riešutas', 'Auksinis ąžuolas', 'Tamsiai žalia'], woodal: ['Antracitas', 'Juoda', 'Balta', 'Auksinis ąžuolas'], alu: ['Antracitas', 'Juoda', 'Balta', 'Sidabrinė', 'Tamsiai žalia'] };
  const STY = { pvc: ['minimal', 'scandi', 'country'], pvcl: ['country', 'farmhouse', 'dark', 'industrial'], pvc2: ['minimal', 'country'], pvcA: ['minimal', 'scandi', 'eco'], pvcAnt: ['minimal', 'dark', 'industrial', 'loft'], wood: ['country', 'farmhouse', 'classic', 'eco', 'scandi'], woodal: ['japandi', 'minimal', 'warm', 'classic'], alu: ['minimal', 'industrial', 'loft', 'dark'] };
  const BIG = ['hst', 'corner', 'band']; // dideli stiklo plotai – tik tvirtiems rėmams
  const BIGFR = ['alu', 'woodal', 'wood', 'pvcA'];
  const SASH = { fixed: [1, 'fixed', 0], single: [1, 'tilt-turn', 0], double: [2, 'tilt-turn', 0], triple: [3, 'tilt-turn', 0], transom: [2, 'tilt-turn', 1], tall: [1, 'tilt-turn', 0], hst: [2, 'lift-slide', 0], corner: [3, 'fixed', 0], narrow: [1, 'fixed', 0], band: [4, 'fixed', 0] };
  Object.keys(FS).filter((k) => SP[k]).forEach((fk) => {
    const fr = FS[fk], fm = { pvc: 'pvc', pvcl: 'pvc', pvc2: 'pvc', pvcA: 'pvc', pvcAnt: 'pvc', wood: 'wood', woodal: 'woodalu', alu: 'alu' }[fk];
    Object.keys(ST).forEach((sk) => {
      if (BIG.includes(sk) && !BIGFR.includes(fk)) return;
      SP[fk].forEach((cn) => {
        if (!SASH[sk]) return; // naujiems programos stiliams (arch, vitrina) katalogo variantai dar neaprašyti – praleidžiami, ne lūžtama
        const [sashes, opening, transom] = SASH[sk], st = ST[sk];
        const kodas = sk === 'hst' ? st.price : fr.price;
        mk('langai', 'Langas', `${fr.name}, ${st.name.toLowerCase()}, ${cn.toLowerCase()}`, { frame: fk, style: sk, spalva: cn }, { spalva: FC[cn], parametrai: { frame: fm, profileMM: { pvc: 70, pvcl: 70, pvc2: 70, pvcA: 82, pvcAnt: 82, wood: 78, woodal: 90, alu: 70 }[fk], sashes, transom: !!transom, opening, glass: fk === 'pvc2' ? 2 : 3, floor: !!st.floor } }, [[kodas, fr.mult || 1]], STY[fk], 'Dydis ir montavimas neįskaičiuoti; spalvų paletė – pagal įprastą gamintojų pasiūlą (prielaida – tikslinama)', { objektas: 'langas', laukai: { frame: fk, style: sk, color: FC[cn] } });
      });
    });
  });
})();

/* ---------- A1b. ARKINIAI LANGAI IR VITRINOS (iki 6 m) ----------
   Arkinė viršaus forma: programos 3D / sienos angoje dar nėra – kol modelyje nėra stiliaus „arch“ (N.WIN_STYLES.arch), taikoma artimiausia stačiakampė forma ir
   variantas pažymėtas „netaikoma“; atsiradus stiliui „arch“ katalogas jį pasiims pats. Dydis (w, h) taikomas, jei telpa į N.WIN_MAX (dabar 400 cm; prašymas I – 600). */
(function arkiniai() {
  const FS = N.WIN_FRAMES, ST = N.WIN_STYLES, FC = frameSpalvos();
  const archSt = Object.keys(ST).find((k) => /arch|arka/i.test(k)) || null;
  const KF = { pvcA: 'pvc', wood: 'wood', woodal: 'woodalu', alu: 'alu', pvcl: 'pvc' };
  [['pvcA', 'Balta'], ['wood', 'Balta'], ['wood', 'Riešutas'], ['wood', 'Auksinis ąžuolas'], ['woodal', 'Antracitas'], ['alu', 'Juoda'], ['pvcl', 'Riešutas'], ['alu', 'Antracitas']].forEach(([fk, cn]) => [[90, 140], [120, 180], [150, 220]].forEach(([w, h]) => {
    const fr = FS[fk]; if (!fr) return;
    mk('langai', 'Arkinis langas', `Arkinis langas ${w}×${h} cm, ${fr.name}, ${cn.toLowerCase()}`, { frame: fk, spalva: cn, arka: true, w, h }, { spalva: FC[cn], parametrai: { frame: KF[fk], arch: true, sashes: w >= 150 ? 2 : 1, profileMM: 78, glass: 3, opening: 'tilt-turn', w, h, color: FC[cn] } }, [[fr.price, fr.mult || 1]], ['classic', 'neoclassic', 'mediterranean', 'country'], 'Pusapvalis viršus; dydis ir montavimas neįskaičiuoti', { objektas: 'langas', laukai: { frame: fk, style: archSt || (w >= 150 ? 'double' : 'single'), color: FC[cn], w, h, sill: 90 }, netaikoma: archSt ? [] : ['arkinė viršaus forma (3D kol kas stačiakampė – laukia „arch“ stiliaus modelyje)'] });
  }));
  /* vitrinos 5–6 m: panoraminė / stumdomi dideli stiklo plotai (kaina €/m²; padalijimas – 3 / 4 dalys) */
  [['alu', 'Juoda', 'corner', 500], ['alu', 'Antracitas', 'corner', 600], ['woodal', 'Antracitas', 'corner', 500], ['wood', 'Riešutas', 'corner', 500], ['alu', 'Juoda', 'band', 600], ['alu', 'Sidabrinė', 'corner', 600], ['pvcA', 'Balta', 'corner', 500], ['woodal', 'Juoda', 'corner', 600]].forEach(([fk, cn, sk, w]) => {
    const fr = FS[fk]; if (!fr) return;
    mk('langai', 'Vitrina', `Vitrina ${w / 100} m, ${fr.name}, ${cn.toLowerCase()}, ${ST[sk].name.toLowerCase()}`, { frame: fk, spalva: cn, style: sk, vitrina: true, w }, { spalva: FC[cn], parametrai: { frame: KF[fk], sashes: ST[sk].cols, transom: false, opening: 'fixed', glass: 3, profileMM: 70, w, h: 250, floor: true, color: FC[cn] } }, [[fr.price, fr.mult || 1]], ['minimal', 'japandi', 'dark', 'industrial'], 'Dydis iki ' + w / 100 + ' m: kaina pagal m²; montavimas neįskaičiuotas', { objektas: 'langas', laukai: { frame: fk, style: sk, color: FC[cn], w, h: 250, sill: 0 }, netaikoma: ['plotis > 400 cm taikomas tik kai programos riba (N.WIN_MAX) ≥ ' + w + ' cm'] });
  });
})();

/* ---------- A1c. ARKINĖS DURYS ---------- */
(function arkinesDurys() {
  const DT = N.DOOR_TYPES, DC = N.DOOR_COLORS, archT = Object.keys(DT).find((k) => /arch|arka/i.test(k));
  [['ext-classic', 'Lauko durys'], ['ext-glass', 'Lauko durys su stiklu'], ['int-panel', 'Vidaus durys']].forEach(([k, n]) => {
    const d = DT[k]; if (!d || !d.price) return;
    DC.slice(0, 6).forEach(([hex, cn]) => mk('durys', n[0] + n.slice(1), `Arkinės ${n.toLowerCase()}, ${cn.toLowerCase()}`, { tipas: k, spalva: cn, arka: true }, { spalva: hex, parametrai: { kind: d.ext ? 'exterior' : 'interior', material: d.style, glazing: /glass/.test(d.style) ? 1 : 0, color: hex, style: d.style, arch: true, w: d.w, h: d.h } }, [[d.price, d.mult || 1]], ['classic', 'neoclassic', 'mediterranean', 'country'], 'Pusapvalis viršus', { objektas: 'durys', laukai: { type: archT || k, color: hex }, netaikoma: archT ? [] : ['arkinė viršaus forma (3D kol kas stačiakampė – laukia arkinių durų tipo modelyje)'] }));
  });
})();

/* ---------- A2. DURYS: N.DOOR_TYPES × N.DOOR_COLORS (kaip modelyje: o.type, o.color; kaina – tipo kainyno kodas × mult) ---------- */
(function durys() {
  const DT = N.DOOR_TYPES, DC = N.DOOR_COLORS;
  const GROUP = (k, d) => (k === 'opening' ? null : /^garage/.test(k) ? 'garažo vartai' : d.ext ? 'lauko durys' : 'vidaus durys');
  const STY = { ext: ['minimal', 'scandi', 'classic', 'dark', 'country'], int: ['minimal', 'scandi', 'classic', 'japandi', 'country'], garage: ['minimal', 'dark', 'country'] };
  Object.keys(DT).forEach((k) => {
    const d = DT[k], g = GROUP(k, d); if (!g || !d.price) return;
    const spalvos = /^garage/.test(k) ? DC.filter((c) => ['Balta', 'Antracitas', 'Pilka', 'Ąžuolas'].includes(c[1])) : DC;
    spalvos.forEach(([hex, cn]) => mk('durys', g[0].toUpperCase() + g.slice(1), `${d.name}, ${cn.toLowerCase()}`, { tipas: k, stilius: d.style, spalva: cn }, { spalva: hex, parametrai: { kind: /^garage/.test(k) ? 'garage' : /sliding/.test(k) ? 'sliding' : d.ext ? (d.style === 'double' ? 'exterior-double' : 'exterior') : 'interior', material: d.style, glazing: /glass|side/.test(d.style) ? 1 : 0, color: hex, style: d.style, w: d.w, h: d.h } }, [[d.price, d.mult || 1]], /^garage/.test(k) ? STY.garage : d.ext ? STY.ext : STY.int, 'Rankena ir spyna – pagal kainyno poziciją; spalvų paletė – N.DOOR_COLORS', { objektas: 'durys', laukai: { type: k, color: hex } }));
  });
})();

/* ---------- A3. STOGAI: N.ROOF_TYPES × stogo dangos medžiagos (N.MAT, grupė „roof“): p.roof.type + p.roof.cover ---------- */
(function stogai() {
  const RT = N.ROOF_TYPES;
  const covers = Object.keys(N.MAT).filter((k) => N.MAT[k].group === 'roof' && N.MAT[k].price && PB.get(N.MAT[k].price));
  const TEX = { rooftile: 'tile', tile: 'tile', seam: 'seam' };
  const ST = (m) => (/seam|zinc/.test(m.tex) || /seam/.test(m.id || '') ? ['minimal', 'dark', 'industrial'] : /green|gravel|pvc|bitumen/.test(m.tex + m.price) ? ['eco', 'minimal'] : ['classic', 'country']);
  Object.keys(RT).forEach((fk) => {
    const f = RT[fk];
    covers.forEach((ck) => {
      const m = N.MAT[ck];
      if (!!m.flat !== !!f.flat) return; // plokščiam stogui – plokščios dangos, šlaitiniam – šlaitinės
      const sud = [[f.price, f.mult || 1], [m.price, m.mult || 1]];
      if (f.terrace) sud.push(['STD-08', 1]);
      mk('stogai', 'Stogas', `${f.name} stogas, ${m.name.toLowerCase()}`, { forma: fk, danga: ck }, { spalva: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : null, parametrai: { shape: fk, covering: m.tex || 'tile', cover: ck, color: m.color, flat: !!f.flat } }, sud, ST(m), 'Kaina m² stogo: konstrukcija (STO-…) + danga; nuolydis pagal projektą', { objektas: 'stogas', laukai: { type: fk, cover: ck } });
    });
  });
})();

/* ---------- A4. LAIPTAI: modelio daiktai (stairs-straight / -l / -u / -spiral) × jų spalvos × turėklo tipas (vizualus) ---------- */
(function laiptai() {
  const FORMOS = [['tiesūs', 'straight', 'stairs-straight', 'straight'], ['L formos su aikštele', 'L-landing', 'stairs-l', 'L'], ['L formos su suktinėmis pakopomis', 'L-winder', 'stairs-l', 'L'], ['U formos', 'U', 'stairs-u', 'U'], ['sraigtiniai', 'spiral', 'stairs-spiral', 'spiral'], ['konsoliniai (laisvai kabantys)', 'floating', 'stairs-straight', 'straight']];
  const ROW = { '#c9a27a': 'LAI-01', '#f2f2ef': 'LAI-01', '#8f8c88': 'LAI-02', '#3b3f45': 'LAI-03' }; // kaip stairs.js MAT_ROW
  const SHAPE = { straight: 1, L: 1.2, U: 1.35, spiral: 1 };   // kaip stairs.js STAIR_SHAPE_MULT
  const RAILS = [['stiklo turėklai', 'glass'], ['vertikalūs strypai', 'vertical-rods'], ['horizontalūs strypai', 'horizontal-rods'], ['mediniai balustrai', 'wood-balusters']];
  const STRUCT = { '#c9a27a': 'wood', '#f2f2ef': 'wood', '#8f8c88': 'concrete', '#3b3f45': 'steel-wood' };
  const ST = { wood: ['scandi', 'country', 'farmhouse', 'eco'], concrete: ['minimal', 'industrial', 'classic'], 'steel-wood': ['loft', 'industrial', 'minimal', 'japandi'] };
  FORMOS.forEach(([fn, fk, item, shape]) => {
    const it = N.ITEMS[item];
    it.colors.forEach(([hex, cn]) => {
      if (fk === 'floating' && STRUCT[hex] === 'wood' && hex === '#f2f2ef') return;
      RAILS.forEach(([rn, rk]) => {
        if (rk === 'wood-balusters' && STRUCT[hex] !== 'wood') return;
        mk('laiptai', 'Laiptai', `Laiptai ${fn}, ${cn.toLowerCase()}, ${rn}`, { forma: fn, spalva: cn, turekliai: rn }, { spalva: hex, parametrai: { type: fk, structure: STRUCT[hex] || 'wood', tread: cn, rail: rk, color: hex } }, [[ROW[hex] || it.price, (fk === 'floating' ? 1.3 : 1) * (SHAPE[shape] || 1) * (it.mult && shape === 'straight' ? 1 : 1)]], ST[STRUCT[hex] || 'wood'], 'Formos koeficientas – pagal stairs.js' + (fk === 'floating' ? '; konsolinių laiptų koeficientas 1,3 – prielaida – tikslinama' : '') + '; turėklai kainyne atskirai (LAI-04)', { objektas: 'laiptai', laukai: { cat: item, color: hex }, netaikoma: ['rail'] });
      });
    });
  });
})();

/* ---------- A5. TURĖKLAI ---------- */
(function turekliai() {
  const T = [['stiklo (rėmo)', 'glass-frame', 1.0], ['stiklas be rėmo (profilis grindyse)', 'glass-frameless', 1.9], ['vertikalūs strypai', 'vertical-rods', 0.9], ['horizontalūs strypai', 'horizontal-rods', 1.0], ['nerūdijančio plieno lynai', 'cables', 1.2], ['mediniai balustrai', 'wood-balusters', 1.1], ['kalto metalo', 'wrought', 1.5], ['perforuotas lakštas', 'perforated', 1.3]];
  const S = [['juodas', '#232323'], ['antracitas', '#3a3d41'], ['nerūdijantis plienas', '#b7b9bb'], ['ąžuolas', '#b08a5a'], ['balta', '#f2f1ed'], ['bronza', '#8a6a3a']];
  const ST = { 'glass-frame': ['minimal', 'classic'], 'glass-frameless': ['minimal', 'japandi', 'dark'], 'vertical-rods': ['scandi', 'minimal', 'industrial'], 'horizontal-rods': ['industrial', 'loft', 'minimal'], cables: ['coastal', 'industrial', 'minimal'], 'wood-balusters': ['country', 'farmhouse', 'classic'], wrought: ['classic', 'neoclassic', 'mediterranean'], perforated: ['industrial', 'loft', 'dark'] };
  T.forEach(([tn, tk, f]) => S.forEach(([sn, hex]) => {
    if (tk === 'wood-balusters' && !['ąžuolas', 'balta'].includes(sn)) return;
    if (tk === 'wrought' && !['juodas', 'bronza'].includes(sn)) return;
    if (tk === 'cables' && !['nerūdijantis plienas', 'juodas', 'antracitas', 'bronza', 'ąžuolas', 'balta'].includes(sn)) return;
    mk('turekliai', 'Turėklai', `Turėklai ${tn}, ${sn}`, { tipas: tn, medziaga: sn }, { spalva: hex, parametrai: { kind: tk, color: hex } }, [['LAI-04', f]], ST[tk], (f !== 1 ? 'Tipo koeficientas ' + f + ' – prielaida – tikslinama' : '') + (f !== 1 ? '. ' : '') + 'Taikoma išoriniams turėklams (p.exterior.railing: stiklas / plienas / mediena / lynai)', { objektas: 'turekliai', laukai: { railing: { 'glass-frame': 'glass', 'glass-frameless': 'glass', 'vertical-rods': 'steel', 'horizontal-rods': 'steel', cables: 'cable', 'wood-balusters': 'wood', wrought: 'steel', perforated: 'steel' }[tk], railColor: hex } });
  }));
})();

/* ---------- A6. VIRTUVĖS ---------- */
(function virtuves() {
  const FAS = [['laminuotas MDP', 'laminate', 0.8, ['minimal', 'country']], ['dažytas MDF, matinis', 'mdf-matt', 1.0, ['scandi', 'minimal', 'japandi']], ['akrilas, blizgus', 'acrylic-gloss', 1.1, ['minimal', 'dark']], ['fanera / ąžuolo lukštas', 'veneer', 1.2, ['japandi', 'warm', 'scandi']], ['„Shaker“ (rėminis) dažytas', 'shaker', 1.3, ['classic', 'farmhouse', 'neoclassic', 'country']], ['masyvo ąžuolas', 'solid-oak', 1.6, ['country', 'classic', 'eco']], ['„Fenix“ nesibraižantis matinis', 'fenix', 1.5, ['minimal', 'dark', 'japandi']], ['betono imitacija', 'concrete-look', 1.2, ['industrial', 'loft', 'dark']]];
  const SP = [['balta', '#f2f1ed'], ['šviesiai pilka', '#b9bbbd'], ['grafito', '#3a3d41'], ['šalavijų žalia', '#8a9a7a'], ['šviesus ąžuolas', '#c9a679'], ['tamsiai mėlyna', '#2f3f57']];
  const TOP = [['laminuotas stalviršis', 'laminate', 1.0], ['kvarcinis akmuo', 'quartz', 2.2], ['natūralus granitas', 'granite', 2.4], ['ąžuolo masyvas', 'oak', 1.7], ['nerūdijantis plienas', 'steel', 2.0], ['mikrocementas / betonas', 'concrete', 1.8]];
  const PL = [['tiesi', 'straight'], ['L formos', 'L'], ['U formos', 'U'], ['dviejų eilių (galera)', 'galley'], ['su sala', 'island'], ['su pusiasale', 'peninsula']];
  const palette = { laminate: ['balta', 'šviesus ąžuolas', 'grafito'], 'mdf-matt': ['balta', 'šviesiai pilka', 'šalavijų žalia', 'tamsiai mėlyna', 'grafito'], 'acrylic-gloss': ['balta', 'grafito', 'šviesiai pilka'], veneer: ['šviesus ąžuolas'], shaker: ['balta', 'šalavijų žalia', 'tamsiai mėlyna', 'šviesiai pilka'], 'solid-oak': ['šviesus ąžuolas'], fenix: ['grafito', 'balta', 'šalavijų žalia'], 'concrete-look': ['šviesiai pilka', 'grafito'] };
  const hexOf = Object.fromEntries(SP);
  const TOPMAP = { laminate: ['laminuotas stalviršis', 'ąžuolo masyvas'], 'mdf-matt': ['kvarcinis akmuo', 'ąžuolo masyvas', 'laminuotas stalviršis'], 'acrylic-gloss': ['kvarcinis akmuo', 'natūralus granitas'], veneer: ['kvarcinis akmuo', 'ąžuolo masyvas'], shaker: ['kvarcinis akmuo', 'natūralus granitas', 'ąžuolo masyvas'], 'solid-oak': ['natūralus granitas', 'ąžuolo masyvas'], fenix: ['kvarcinis akmuo', 'mikrocementas / betonas', 'nerūdijantis plienas'], 'concrete-look': ['mikrocementas / betonas', 'nerūdijantis plienas', 'kvarcinis akmuo'] };
  FAS.forEach(([fn, fk, ff, st]) => palette[fk].forEach((sn) => TOPMAP[fk].forEach((tn) => {
    const top = TOP.find((t) => t[0] === tn);
    PL.forEach(([pn, pk]) => {
      if (pk === 'island' && !['mdf-matt', 'shaker', 'fenix', 'veneer'].includes(fk)) return;
      if (pk === 'peninsula' && !['laminate', 'mdf-matt', 'shaker'].includes(fk)) return;
      if (pk === 'galley' && !['laminate', 'acrylic-gloss', 'concrete-look'].includes(fk)) return;
      const sud = [['VIR-01', ff], ['VIR-02', top[2]]];
      const dark = ['grafito', 'tamsiai mėlyna'].includes(sn), WT = { laminate: dark ? 'wt-lam-black' : sn === 'šviesus ąžuolas' ? 'wt-lam-oak' : 'wt-lam-white', quartz: dark ? 'wt-quartz-grey' : 'wt-quartz-white', granite: 'wt-granite-black', oak: 'wt-wood-oak', steel: 'wt-steel', concrete: 'wt-lam-concrete' }[top[1]];
      const SH = { straight: 'line', L: 'L', U: 'U', galley: 'par', island: 'island', peninsula: 'L' }[pk];
      mk('virtuves', 'Virtuvės baldai', `Virtuvė ${pn}, fasadai – ${fn}, ${sn}; stalviršis – ${tn}`, { planas: pn, fasadas: fn, spalva: sn, stalviršis: tn }, { spalva: hexOf[sn], parametrai: { layout: pk, front: fk, worktop: top[1], color: hexOf[sn] } }, sud, st, 'Kaina eilės metrui (be technikos); fasado ir stalviršio koeficientai – prielaida – tikslinama' + (pk === 'island' ? '; sala (VIR-04) – atskira kainyno pozicija, neįskaičiuota' : '') + '; programoje kaina skaičiuojama pagal modulius', { objektas: 'virtuve', laukai: { shape: SH, front: hexOf[sn], top: WT }, netaikoma: pk === 'peninsula' ? ['planas (pusiasalis → L forma)'] : [] });
    });
  })));
})();

/* ---------- A7. VONIOS ---------- */
(function vonios() {
  const DUSAS = [['dušo zona su stikline sienele', 'walk-in', ['VON-03', 1]], ['dušo zona „walk-in“ be durų, juodu rėmu', 'walk-in-black', ['VON-03', 1]], ['vonia su maišytuvu', 'bath', ['VON-04', 1]], ['laisvai pastatoma vonia', 'freestanding', ['VON-04', 1.8]], ['dušas + vonia (abu)', 'both', null]];
  const PRAUS = [['praustuvas su spintele', 'vanity', 'VON-02', 1], ['aukšta spintelė + praustuvas', 'tall', 'VON-22', 1]];
  const ARM = [['chromas', '#c9cacc'], ['juoda matinė', '#232323'], ['šlifuotas auksas', '#c8a24a'], ['šlifuotas nikelis', '#a9abae'], ['bronza', '#8a6a3a']];
  const WC = [['pakabinamas unitazas su rėmu', 'wall-hung', 'VON-01', 1], ['pakabinamas unitazas + bidė', 'wall-hung-bidet', 'VON-01', 1]];
  const ST = { chromas: ['minimal', 'classic', 'scandi'], 'juoda matinė': ['industrial', 'dark', 'minimal', 'loft'], 'šlifuotas auksas': ['neoclassic', 'classic', 'dark'], 'šlifuotas nikelis': ['minimal', 'scandi', 'japandi'], bronza: ['classic', 'country', 'farmhouse'] };
  DUSAS.forEach(([dn, dk, dsud]) => PRAUS.forEach(([pn, pk, pc, pf]) => ARM.forEach(([an, hex]) => WC.forEach(([wn, wk, wc, wf]) => {
    const sud = [[wc, wf], [pc, pf]];
    if (dsud) sud.push(dsud); else { sud.push(['VON-03', 1], ['VON-04', 1]); }
    if (wk === 'wall-hung-bidet') sud.push(['VON-21', 1]);
    if (dk === 'walk-in-black' && an !== 'juoda matinė') return;
    if (dk === 'freestanding' && !['juoda matinė', 'šlifuotas auksas', 'chromas', 'bronza'].includes(an)) return;
    const KOMPL = [wk === 'wall-hung-bidet' ? 'toilet' : 'toilet'].concat(wk === 'wall-hung-bidet' ? ['bidet'] : [], 'sink', dk === 'walk-in' || dk === 'walk-in-black' ? ['shower-walkin'] : dk === 'bath' ? ['bathtub'] : dk === 'freestanding' ? ['bath-free'] : ['shower', 'bathtub']);
    mk('vonios', 'Vonios įranga', `Vonios komplektas: ${wn}; ${pn}; ${dn}; armatūra – ${an}`, { unitazas: wn, praustuvas: pn, dusas: dn, armatura: an }, { spalva: hex, parametrai: { wc: wk, basin: pk, shower: dk, tapColor: hex } }, sud, ST[an], 'Komplektas be plytelių ir hidroizoliacijos' + (dk === 'freestanding' ? '; laisvai pastatomos vonios koeficientas 1,8 – prielaida – tikslinama' : ''), { objektas: 'vonia', laukai: { items: KOMPL } });
  }))));
})();

/* ---------- A8. LUBOS (nauji procedūriniai; esamos medžiagos – B dalyje) ---------- */
(function lubos() {
  const V = [
    ['gipso kartono, dažytos baltai', 'gk-white', '#f6f1e8', [['LUB-01', 1]], ['minimal', 'scandi', 'classic']], ['gipso kartono su šešėline siūle', 'gk-shadow-gap', '#f3efe6', [['LUB-01', 1.15]], ['minimal', 'japandi']], ['gipso kartono daugiapakopės su LED juostomis', 'gk-coffer-led', '#f6f1e8', [['LUB-01', 1.5]], ['neoclassic', 'classic', 'warm']],
    ['įtempiamos, matinės baltos', 'stretch-matt', '#f4f4f2', [['LUB-02', 1]], ['minimal']], ['įtempiamos, satino', 'stretch-satin', '#eeeeea', [['LUB-02', 1.1]], ['minimal', 'neoclassic']], ['įtempiamos, blizgios juodos', 'stretch-gloss-black', '#1c1c1e', [['LUB-02', 1.3]], ['dark', 'neoclassic']],
    ['medinės dailylentės, pušis', 'wood-pine', '#d6b273', [['LUB-03', 1]], ['country', 'farmhouse', 'scandi']], ['medinės dailylentės, balintos', 'wood-white', '#e8dfcf', [['LUB-03', 1.05]], ['scandi', 'coastal', 'japandi']], ['medinės dailylentės, tamsios', 'wood-dark', '#4b3324', [['LUB-03', 1.2]], ['dark', 'country', 'loft']],
    ['kasetinės (moduliai 60×60)', 'tiles-60', '#f2f2ef', [['LUB-01', 0.9]], ['minimal', 'industrial']], ['atviras betonas', 'concrete', '#9a9b9c', [['LUB-01', 0.8]], ['industrial', 'loft', 'minimal']],
    ['su ekspozicinėmis medinėmis sijomis', 'beams', '#e8dfcf', [['LUB-01', 1], ['LUB-03', 0.35]], ['country', 'farmhouse', 'eco', 'loft']], ['akustinės lamelių plokštės', 'acoustic-slats', '#b08a5a', [['LUB-03', 1.4]], ['japandi', 'warm', 'minimal']], ['kesoninės su moldingais', 'coffered', '#f6f1e8', [['LUB-01', 1.7]], ['classic', 'neoclassic']],
  ];
  V.forEach(([n, pk, hex, sud, st]) => mk('lubos', 'Lubos', 'Lubos – ' + n, { sprendimas: n }, { gen: 'medziaga', spalva: hex, paviršius: pk, parametrai: { pattern: pk } }, sud, st, sud.some(([, f]) => f !== 1) ? 'Artimiausias kainyno kodas × koeficientas – prielaida – tikslinama' : null));
})();

/* ---------- A8b. LUBŲ PAPILDYMAI (VISKAS-NAMUOSE: daugiapakopės, skliautai, nišos) ----------
   Programoje lubų forma kol kas lygi: pritaikoma spalva (N.MAT „vk-ceil-…“, tex plaster) ir kaina (LUB-01 × koeficientas – prielaida – tikslinama);
   forma aprašyta „netaikoma“ (3D rodo lygias lubas). */
(function lubosPapildymai() {
  const SP = [['balta', '#f6f1e8'], ['šilta balta', '#f1e8d6'], ['šviesiai pilka', '#d9d9d6'], ['kreminė', '#eadfc4'], ['pilkšvai mėlyna', '#cfd8de'], ['grafito', '#4a4a4c']];
  const T = [['daugiapakopės su LED juostomis', 'dp', 1.5, 'gk-coffer-led', ['neoclassic', 'classic', 'warm']], ['skliautinės (cilindrinis skliautas)', 'sk', 2.1, 'vault', ['mediterranean', 'classic', 'country']], ['su nišomis užuolaidoms ir apšvietimu', 'ni', 1.25, 'gk-shadow-gap', ['minimal', 'scandi', 'japandi']]];
  T.forEach(([tn, tk, f, pat, st]) => SP.forEach(([cn, hex], i) => {
    const m = { id: 'vk-ceil-' + tk + '-' + i, name: 'Lubos – ' + tn + ', ' + cn, short: tn, group: 'ceil', tex: 'plaster', color: hex, price: 'LUB-01', mult: f };
    if (!N.MAT[m.id]) Object.defineProperty(N.MAT, m.id, { enumerable: false, configurable: true, writable: true, value: Object.assign({}, m) });
    mk('lubos', 'Lubos', m.name, { sprendimas: tn, spalva: cn, medziaga: m.id }, { gen: 'medziaga', medziaga: m.id, spalva: hex, paviršius: pat, pbr: null, apibr: m, parametrai: { pattern: pat, color: hex } }, [['LUB-01', f]], st, 'Artimiausias kainyno kodas × koeficientas – prielaida – tikslinama', { objektas: 'medziaga', laukai: { mat: m.id, lizdai: ['ceiling'] }, netaikoma: ['lubų forma (3D rodo lygias lubas; pritaikoma spalva ir kaina)'] });
  }));
})();

/* ---------- A9. APLINKA: tvoros, vartai, pavėsinės ---------- */
(function aplinka() {
  const TV = [['medinė horizontali (lentos)', 'wood-horizontal', 1.2, '#b08a5a', ['scandi', 'japandi', 'eco', 'country']], ['medinė vertikali (lentos)', 'wood-vertical', 1.0, '#a8784a', ['country', 'farmhouse', 'scandi']], ['profiliuotos skardos', 'steel-sheet', 0.8, '#6c6f73', ['industrial']], ['tinklinė (3D sekcijos)', 'wire-mesh', 0.7, '#3a3d41', ['minimal', 'industrial']], ['metaliniai štaketai', 'steel-pickets', 1.3, '#232323', ['classic', 'neoclassic', 'minimal']], ['betoninės sekcijos', 'concrete', 1.6, '#9a9b9c', ['industrial', 'minimal']], ['medinė su betoniniais stulpais', 'wood-concrete', 1.8, '#9a8a70', ['dark', 'minimal']], ['gabionai', 'gabion', 2.4, '#7c7a72', ['industrial', 'eco', 'mediterranean']]];
  const TC = [['natūrali / lazūra', null], ['juoda', '#232323'], ['balta', '#f2f1ed'], ['antracitas', '#3a3d41']];
  TV.forEach(([n, k, f, hex, st]) => TC.forEach(([cn, ch]) => {
    if ((k === 'gabion') && cn !== 'natūrali / lazūra') return;
    if ((k === 'concrete') && !['natūrali / lazūra', 'balta'].includes(cn)) return;
    const FK = { 'wood-horizontal': 'fence-wood', 'wood-vertical': 'fence-wood', 'steel-sheet': 'fence-panel', 'wire-mesh': 'fence-panel', 'steel-pickets': 'fence-slat', 'wood-concrete': 'fence-wood' }[k];
    mk('aplinka', 'Tvora', `Tvora ${n}, ${cn === 'natūrali / lazūra' ? (['steel-sheet', 'wire-mesh', 'steel-pickets'].includes(k) ? 'cinkuota' : 'natūrali') : cn}`, { elementas: 'tvora', tipas: n, spalva: cn }, { gen: 'garden', spalva: ch || hex, paviršius: k, parametrai: { kind: 'fence', style: k } }, [['APL-01', f]], st, f !== 1 ? 'Tipo koeficientas ' + f + ' – prielaida – tikslinama' : null, FK ? { objektas: 'tvora', laukai: { fence: FK }, netaikoma: ['tikslus tipas ir spalva (modelyje 4 tvorų rūšys su nustatyta spalva)'] } : null);
  }));
  /* kiekviena programos modelio tvora (N.FENCES) – automatiškai: kai modelyje atsiras daugiau rūšių, jos pačios pateks į katalogą */
  Object.keys(N.FENCES).filter((k) => k !== 'none' && N.FENCES[k].price && PB.get(N.FENCES[k].price)).forEach((k) => {
    const f = N.FENCES[k];
    mk('aplinka', 'Tvora', 'Tvora – ' + f.name.toLowerCase() + ' (modelio rūšis)', { elementas: 'tvora', modelis: k }, { gen: 'garden', spalva: f.color, paviršius: f.style || k, parametrai: { kind: 'fence', style: f.style || k } }, [[f.price, f.mult || 1]], ['minimal', 'country'], 'Programos modelio tvora ' + k, { objektas: 'tvora', laukai: { fence: k } });
  });
  [['stumdomi su automatika, juodi', '#232323', 'sliding-black'], ['stumdomi su automatika, antracito', '#3a3d41', 'sliding-anthracite'], ['stumdomi su automatika, medinės apdailos', '#a8784a', 'sliding-wood'], ['dvivėriai su automatika, juodi', '#232323', 'swing-black'], ['dvivėriai su automatika, kalto metalo', '#2a2a2a', 'swing-wrought'], ['dvivėriai su automatika, medinės apdailos', '#8a6a46', 'swing-wood']].forEach(([n, hex, k]) => mk('aplinka', 'Vartai', 'Įvažiavimo vartai ' + n, { elementas: 'vartai', tipas: n }, { gen: 'garden', spalva: hex, paviršius: k, parametrai: { kind: 'gate', style: k } }, [['APL-02', 1]], ['minimal', 'dark', 'classic']));
  [['pavėsinė', 'APL-10', 'gazebo'], ['pergolė', 'APL-47', 'pergola']].forEach(([n, kodas, k]) => [['medinė natūrali', '#b08a5a'], ['medinė balta', '#f2f1ed'], ['medinė tamsi', '#4b3324'], ['aliuminio antracito', '#3a3d41']].forEach(([cn, hex]) => mk('aplinka', 'Lauko statinys', `${n[0].toUpperCase() + n.slice(1)}, ${cn}`, { elementas: n, spalva: cn }, { gen: 'garden', spalva: hex, paviršius: k, parametrai: { kind: k } }, [[kodas, 1]], ['scandi', 'country', 'coastal', 'minimal'])));
})();

/* ---------- A10. DAIKTAI iš programos katalogo (N.ITEMS): baldai, šviestuvai, vonios įranga – cat + spalva (3D ir kaina seka iš modelio) ---------- */
(function daiktai() {
  const I = N.ITEMS, dm = (i) => `${Math.round(i.w * 10)}×${Math.round(i.d * 10)}×${Math.round((i.h || 0) * 10) || Math.round(i.d * 10)}`;
  const STY = [['scandi', 'minimal'], ['classic', 'neoclassic'], ['industrial', 'loft'], ['japandi', 'warm'], ['country', 'farmhouse']];
  const add = (kat, key, maxCol, tipas, kat_ok) => {
    const i = I[key]; if (!i || i.hidden || !i.price || !PB.get(i.price) || (/^KAT-/.test(key) && !kat_ok)) return;
    const cols = (i.colors && i.colors.length ? i.colors : [[null, '']]).slice(0, maxCol);
    cols.forEach(([hex, cn], ci) => {
      const rec = mk(kat, tipas || i.grp, cn ? `${i.name}, ${cn.toLowerCase()}` : i.name, { cat: key, spalva: cn || null }, { spalva: hex, parametrai: { cat: key, w: i.w, d: i.d, h: i.h } }, [[i.price, i.mult || 1]], STY[(key.length + ci) % STY.length], 'Kaina pagal programos katalogą (' + i.price + (i.perM ? ', €/m' : '') + ')', { objektas: 'daiktas', laukai: Object.assign({ cat: key }, hex ? { color: hex } : {}) });
      rec.matmenys = { raw: dm(i), mm: [Math.round(i.w * 10), Math.round(i.d * 10)] };
    });
  };
  ['Svetainė', 'Valgomasis', 'Miegamasis', 'Prieškambaris', 'Kabinetas', 'Vaikų kambarys'].forEach((g) => Object.keys(I).filter((k) => I[k].grp === g && !/^lamp-/.test(k)).forEach((k) => add('baldai', k, 4)));
  ['ceiling-light', 'pendant', 'spotlight', 'wall-light', 'track-light', 'chandelier', 'lamp-floor', 'lamp-table'].forEach((k) => add('sviestuvai', k, 3, 'Šviestuvas'));
  ['rug', 'rug-runner', 'curtain', 'mirror-floor', 'plant-small', 'art', 'art-wide', 'art-set', 'shelf-deco'].forEach((k) => add('dekoras', k, 4, 'Dekoras'));
  ['fridge', 'fridge-side', 'wine-cooler', 'KAT-VIR-043', 'KAT-VIR-045', 'KAT-VIR-047', 'KAT-VIR-039', 'KAT-VIR-040', 'KAT-VIR-049', 'KAT-VIR-050', 'KAT-VIR-052', 'KAT-VIR-054'].forEach((k) => add('virtuves-priedai', k, 2, 'Virtuvės technika', true));
  ['heatpump-in'].forEach((k) => add('sildymas', k, 3, 'Šilumos siurblys / katilas (vidinis blokas)'));
  ['toilet', 'toilet-floor', 'bidet', 'sink', 'sink2', 'shower', 'shower-walkin', 'bathtub', 'bath-free', 'bath-corner'].forEach((k) => add('vonios', k, 3, 'Vonios įranga'));
})();

/* ---------- A11. PAPILDOMI KLINKERIO / PLYTŲ ATSPALVIAI (N.MAT, tex 'brick'; data/katalogas/medziagos-papildomos.json) ---------- */
(function klinkeris() {
  const j = JSON.parse(fs.readFileSync(path.join(OUT, 'medziagos-papildomos.json'), 'utf8'));
  j.medziagos.forEach((m) => {
    if (!N.MAT[m.id]) Object.defineProperty(N.MAT, m.id, { enumerable: false, configurable: true, writable: true, value: Object.assign({}, m) });
    const kat = m.kat || 'fasadai', slot = m.group === 'floor' ? 'floor' : 'facade';
    mk(kat, m.tipas || 'Klinkeris', m.name, { medziaga: m.id, lizdai: [slot] }, { gen: 'medziaga', medziaga: m.id, spalva: m.color, pbr: null, paviršius: m.tex === 'brick' ? 'brick' : 'plain', apibr: m }, [[m.price, m.mult]], m.stiliai || ['classic', 'country', 'neoclassic'], m.group === 'floor' ? 'Tipinis epoksido atspalvis; kaina – NAM kodas × koeficientas (prielaida – tikslinama); 3D – lygus paviršius šia spalva' : 'Tipinis klinkerio atspalvis; 3D – procedūrinės plytos šia spalva', { objektas: 'medziaga', laukai: { mat: m.id, lizdai: [slot] } });
  });
})();

const plantRows = () => { const vm = require('vm'), ctx = {}; ctx.window = ctx; vm.createContext(ctx); ['plants-growth.js', 'plants-extra.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(R, 'app/js', f), 'utf8'), ctx)); return ctx.SHEET_PLANTS || []; };
const window_plants = () => { const rows = Object.fromEntries(plantRows().map((r) => [r.id, r])); return Object.values(N.ITEMS).filter((i) => i.species && /^AUG-/.test(i.id) && rows[i.id]).map((i) => Object.assign({}, i, { latin: rows[i.id].latin, group: rows[i.id].group, size: rows[i.id].size, h0: rows[i.id].h0 })); };
/* ---------- A13. KIEMAS: baseinai, kubilai, trinkelės, terasinės lentos, gultai, lauko šviestuvai ----------
   Elementų id – iš Aplinkos (core/site.js: p.site.objects { kind: pool | paving | deck, cfg }) ir FABLE (N.FableData: medžiagos fable-<id>-<variantas>-<lygis>, daiktai fable-<id>-<lygis>);
   kainos – kainyno kodai (NAM-… su K koeficientu; baseino – BAS-01 × tipas × plotas, prielaida – tikslinama: tikslią sąmatą skaičiuoja Aplinka pagal plotą, gylį ir įrangą).
   Pritaikymas – N.Kiemas.change (EKRANAS) arba N.Kiemas.add; tik faktai, jokių parduotuvių nuotraukų ir aprašų. */
(function kiemas() {
  const LYG = ['', 'ekonominė', 'optimali', 'premium'];
  let F = null; try { F = require('./materials-gen.js').loadApp(['fable-data.js']).FableData; } catch (e) { F = null; }
  // baseinai: tipas × dydis × šildymas
  const TIPAI = [['betoninis', 'concrete', 1.25, '#9a9a96', ['industrial', 'minimal'], null], ['kompozitinis', 'composite', 1, '#e9e4da', ['minimal', 'scandi'], null], ['karkasinis (pastatomas)', 'composite', 0.45, '#8f9aa3', ['country', 'minimal'], 'karkasinis baseinas modelyje rodomas kaip kompozitinis (kitos rūšies nėra)']];
  [[600, 300], [800, 400], [1000, 500], [1200, 600]].forEach(([w, h]) => TIPAI.forEach(([tn, tk, f, rim, st, note]) => [false, true].forEach((heat) => {
    const A = (w * h) / 1e4, koef = Math.round(f * (A / 32) * (heat ? 1.12 : 1) * 1000) / 1000;
    mk('kiemas', 'Baseinas', `Baseinas ${tn}, ${w / 100} × ${h / 100} m${heat ? ', su šildymu' : ''}`, { tipas: tn, plotis: w, ilgis: h, sildymas: heat }, { gen: 'garden', spalva: rim, parametrai: { kind: 'pool', w, h, type: tk, heat } }, [['BAS-01', koef]], st, 'Kortelės kaina – BAS-01 × tipas × plotas (prielaida – tikslinama); sąmata – pagal plotą, gylį ir įrangą', { objektas: 'kiemas', laukai: { how: 'pool', cfg: { type: tk, depth: 150, heat }, size: [w, h] }, netaikoma: note ? [note] : [] });
  })));
  if (!F) return;
  const LAUKAS = new Set(['lauko-trinkeles', 'grindys-terasa-termomediena']);
  // paviršiai: trinkelės, terasinės lentos (visi variantai × 3 lygiai)
  F.pavirsiai.filter((e) => e.g === 'out' && /trinkel|plyt|akmen|granit/i.test(e.id + e.pav) || /terasa/.test(e.id)).forEach((e) => e.v.forEach((v, vi) => [1, 2, 3].forEach((l) => {
    const deck = /terasa/.test(e.id), id = 'fable-' + e.id + '-' + (vi + 1) + '-' + l;
    mk('kiemas', deck ? 'Terasinės lentos' : 'Trinkelės ir dangos', `${e.pav} – ${v[0].toLowerCase()} (${LYG[l]})`, { elementas: e.id, variantas: v[0], lygis: l }, { gen: 'medziaga', medziaga: id, spalva: v[1], paviršius: deck ? 'boards' : 'paving', pbr: null }, [[e.kodai[l - 1], e.koef[l - 1]]], deck ? ['scandi', 'country', 'japandi'] : ['minimal', 'classic'], 'FABLE „Viskas namuose“ – preliminari kaina (' + e.eur[l - 1] + ' €/m², rinkos orientyras); 3D – procedūrinė tekstūra', { objektas: 'kiemas', laukai: { how: deck ? 'deck' : 'paving', mat: id } });
  })));
  // daiktai: kubilai, pirtys, lauko virtuvė, lauko dušas, baseinai (FABLE) – spalvų variantai × 3 lygiai
  F.daiktai.filter((e) => e.outdoor && /kubil|pirtis|(^|-)dusas|virtuv|baseyn|gult|sviest|pavesin|pergol/i.test(e.id)).forEach((e) => e.v.forEach((v, vi) => [1, 2, 3].forEach((l) => {
    mk('kiemas', e.pav, `${e.pav} – ${v[0].toLowerCase()} (${LYG[l]})`, { elementas: e.id, variantas: v[0], lygis: l }, { gen: 'garden', spalva: v[1], parametrai: { kind: e.id, w: e.w, d: e.d } }, [[e.kodai[l - 1], e.koef[l - 1]]], ['country', 'scandi', 'minimal'], 'FABLE „Viskas namuose“ – preliminari kaina (' + e.eur[l - 1] + ' €/vnt., rinkos orientyras)', { objektas: 'kiemas', laukai: { how: 'item', cat: 'fable-' + e.id + '-' + l, color: v[1] } });
  })));
  // gultai ir lauko šviestuvai – tipiniai variantai (medžiaga / tipas × spalva); 3D – artimiausias programos daiktas
  const GM = [['medinis', 'LBA-02', 1, 0.8], ['aliuminio su tekstilene', 'LBA-02', 1.4, 0.9], ['ratano imitacijos (polirotangas)', 'LBA-02', 1.7, 1.0], ['kompozitinis (WPC)', 'LBA-02', 2.0, 1.0]];
  [['#b08a5a', 'natūrali mediena'], ['#3a3d41', 'antracitas'], ['#f2f1ed', 'balta'], ['#7b7b78', 'pilka']].forEach(([hex, cn]) => GM.forEach(([mn, kodas, f]) => {
    if (!PB.get(kodas)) return;
    mk('kiemas', 'Gultai', `Gultas ${mn}, ${cn}`, { elementas: 'lounger', medziaga: mn, spalva: cn }, { gen: 'garden', spalva: hex, parametrai: { kind: 'lounger', w: 70, d: 200 } }, [[kodas, f * 0.6]], ['scandi', 'country', 'coastal'], 'Kainyno kodas × koeficientas – prielaida – tikslinama; 3D – programos gultas (spalva)', { objektas: 'kiemas', laukai: { how: 'item', cat: 'lounger', color: hex }, netaikoma: ['medžiaga (3D rodo gultą pasirinkta spalva)'] });
  }));
  [['stulpelis (pastatomas)', 'LAP-01', 'lamp-out'], ['sieninis', 'LAP-02', 'lamp-out'], ['saulės energijos', 'LAP-01', 'solar-lamp'], ['įleidžiamas į dangą', 'LAP-01', 'lamp-out']].forEach(([tn, kodas, cat]) => [['#232426', 'juoda'], ['#3a3d41', 'antracitas'], ['#f2f1ed', 'balta'], ['#b8a066', 'žalvaris'], ['#b7b9bb', 'nerūdijantis plienas']].forEach(([hex, cn]) => {
    if (!PB.get(kodas)) return;
    mk('kiemas', 'Lauko šviestuvai', `Lauko šviestuvas ${tn}, ${cn}`, { elementas: cat, tipas: tn, spalva: cn }, { gen: 'lights', spalva: hex, parametrai: { kind: 'outdoor-light', style: tn } }, [[kodas, 1]], ['minimal', 'industrial', 'country'], 'Programos kainyno kodas ' + kodas, { objektas: 'kiemas', laukai: { how: 'item', cat }, netaikoma: ['tipas ir spalva (3D rodo programos lauko šviestuvą)'] });
  }));
  // augalai: kiekviena „Augalų augimo“ lapo rūšis (Aplinka: window.SHEET_PLANTS → N.ITEMS AUG-…, kaina – sodinukas + sodinimas, 3D pagal grupę); sodinimo aukštis ir augimas – Aplinkos modelis
  (window_plants()).forEach((i) => {
    if (!PB.get(i.price)) return;
    const gr = i.group || 'Augalas';
    mk('kiemas', 'Augalai ir veja – ' + gr, i.name + (i.size ? ' (' + i.size + ')' : ''), { elementas: i.id, rusis: i.latin || null }, { gen: 'garden', spalva: i.sym === 'tree' ? '#5f8a46' : i.sym === 'conifer' ? '#2f5a3a' : '#4f7a3a', parametrai: { kind: 'plant', model: i.model, w: i.w, h: i.h } }, [[i.price, 1]], ['country', 'classic', 'scandi'], 'Augalas iš Aplinkos lapo „Augalų augimas“ (' + (i.latin || '') + '); kaina – sodinukas + sodinimas (lapo šaltinis), 3D ir augimas – Aplinkos modelis', { objektas: 'kiemas', laukai: { how: 'item', cat: i.id } });
  });
  // esami programos daiktai: kubilas, šaltas kubilas, pirtis-statinė, gultai, lauko šviestuvai
  [['hot-tub', 'Kubilas / SPA'], ['carport', 'Stoginė automobiliui'], ['cold-plunge', 'Kubilas / SPA'], ['barrel-sauna', 'Kubilas / SPA'], ['lounger', 'Gultai'], ['KAT-LAU-004', 'Gultai'], ['out-sofa', 'Gultai'], ['lamp-out', 'Lauko šviestuvai'], ['solar-lamp', 'Lauko šviestuvai']].forEach(([k, tp]) => {
    const i = N.ITEMS[k]; if (!i || !i.price || !PB.get(i.price)) return;
    (i.colors && i.colors.length ? i.colors : [[null, '']]).forEach(([hex, cn]) => mk('kiemas', tp, cn ? `${i.name}, ${cn.toLowerCase()}` : i.name, { elementas: k, spalva: cn || null }, { gen: 'garden', spalva: hex, parametrai: { kind: k, w: i.w, d: i.d } }, [[i.price, i.mult || 1]], ['country', 'scandi', 'minimal'], 'Programos katalogo daiktas (' + i.price + ')', { objektas: 'kiemas', laukai: Object.assign({ how: 'item', cat: k }, hex ? { color: hex } : {}) }));
  });
})();

/* ---------- B. NUORODOS Į ESAMAS MEDŽIAGAS (data/materials) ---------- */
(function medziagos() {
  const SLOT = { floor: 'grindys', 'wall.in': 'sienos', ceiling: 'lubos', facade: 'fasadai', 'roof.cover': 'stogai', paving: 'aplinka', deck: 'aplinka', lawn: 'aplinka', worktop: 'virtuves' };
  /* stilius pagal paletes: MAT id → PAL-*.json stiliai (PACK-* pagal atitikmenis) */
  const PACKSTYLE = { skandinaviskas: 'scandi', 'modernus-minimalistinis': 'minimal', 'modernus-klasikinis': 'neoclassic', industrinis: 'industrial', japandi: 'japandi', kaimo: 'country', 'siuolaikinis-tamsus': 'dark', vidurzemio: 'mediterranean' };
  const stilius = {};
  fs.readdirSync(path.join(R, 'data/palettes')).filter((f) => f.endsWith('.json')).forEach((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(R, 'data/palettes', f), 'utf8'));
    const key = j.kind === 'style' ? j.style : PACKSTYLE[j.pack];
    if (!key) return;
    (JSON.stringify(j).match(/MAT-[A-Za-z0-9-]+/g) || []).forEach((id) => { (stilius[id] = stilius[id] || new Set()).add(key); });
  });
  MD.materials.forEach((m) => {
    if (!m.build || !m.build.price || !m.slots || !m.slots.length) return;
    const kat = SLOT[m.slots[0]] || SLOT[m.slots.find((s) => SLOT[s])];
    if (!kat) return;
    const code = m.build.price.code, mult = m.build.price.mult;
    if (!PB.get(code)) return;
    const rec = mk(kat, m.group || m.slots[0], m.name, { medziaga: m.id, lizdai: m.slots }, { gen: 'medziaga', medziaga: m.id, spalva: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : null, pbr: m.pbr && m.pbr.set ? m.pbr.set : null, paviršius: (m.pattern && m.pattern.type) || (m.pbr && m.pbr.tex) || 'plain' }, [[code, mult]], Array.from(stilius[m.id] || []).sort(), 'Esama medžiaga ' + m.id + ' (kaina iš medžiagos build.price)', m.legacyId ? { objektas: 'medziaga', laukai: { mat: m.legacyId, lizdai: m.slots } } : null);
    rec.vizualas.paviršius = String(rec.vizualas.paviršius);
  });
})();

/* ---------- lygiai (tercilės kategorijoje ir mato vienete), įrašymas ---------- */
function lygiai(recs) {
  const g = {};
  recs.forEach((r) => (g[r.kategorija + '|' + r.kaina.vienetas] = g[r.kategorija + '|' + r.kaina.vienetas] || []).push(r));
  Object.values(g).forEach((a) => {
    const f = L.lygiuFunkcija(a.map((r) => r.kaina.eur));
    a.forEach((r) => (r.kainosLygis = f(r.kaina.eur)));
  });
}
/* Tikro gaminio 3D medžiaga iš FAKTŲ (spalva, plytos / plokštės / lentos matmenys, tinko grūdelis): kopija artimiausio atitikmens medžiagos + gaminio parametrai,
   kad produktai atrodytų atpažįstamai (ne vienodai balti). Kaina – ta pati (atitikmens kainyno kodas × koef.). Nėra fakto – paliekama atitikmens vertė (spalva „tipinė“). */
function gaminioMedziaga(q, c) {
  const lc = q.taikymas && q.taikymas.laukai || {};
  const baseId = q.kategorija === 'stogai' ? lc.cover : lc.mat, base = baseId && N.MAT[baseId];
  if (!base || !['fasadai', 'stogai'].includes(q.kategorija)) return null;
  const raw = (q.matmenys && q.matmenys.raw) || '', nums = (raw.replace(/(\d),(\d)/g, '$1.$2').match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const m = Object.assign({}, base, { id: 'vp-' + q.id.toLowerCase().replace(/^pk-/, ''), name: q.pavadinimas, short: q.pavadinimas.slice(0, 40), group: base.group });
  const fakt = [];
  if (q.vizualas.spalva && /^#[0-9a-f]{6}$/i.test(q.vizualas.spalva) && !/balta bazė|bazė/i.test((q.variantai.spalvos || []).join(' '))) { m.color = q.vizualas.spalva; fakt.push('spalva'); }
  const vk = {};
  if (q.kategorija === 'fasadai') {
    if (base.tex === 'brick') { const L = Math.max(nums[0] || 0, nums[1] || 0); if (L >= 100 && L <= 400) { m.tile = Math.round(L / 10); fakt.push('plytos ilgis ' + L + ' mm'); } }
    else if (base.tex === 'plaster') { const g = /mm/.test(raw) ? nums.filter((x) => x > 0 && x < 8) : []; if (g.length) { vk.grain = g[Math.min(1, g.length - 1)]; fakt.push('grūdelis ' + vk.grain + ' mm'); } }
    else if (base.tex === 'panel' && nums.length >= 2 && nums[0] >= 150 && nums[1] >= 150) { vk.pat = { type: 'panels', w: Math.max(nums[0], nums[1]), h: Math.min(nums[0], nums[1]), joint: 3 }; fakt.push('plokštės ' + nums[0] + '×' + nums[1] + ' mm'); }
    else if (/^siding/.test(base.tex) && nums.length >= 2) { const w = nums.length >= 3 ? nums[1] : nums[0]; if (w >= 40 && w <= 400) { vk.board = w; fakt.push('lentos plotis ' + w + ' mm'); } }
  }
  if (Object.keys(vk).length) m.vk = vk;
  if (!fakt.length) return null;     // nėra fakto, kuriuo gaminys skirtųsi nuo atitikmens
  m.fakt = fakt;
  return m;
}
/* Tikri produktai (data/katalogas/<kat>.json, `tikras: true`) + artimiausias procedūrinis atitikmuo (3D ir modelio kainos kodai).
   Be atitikmens – produktas programoje nerodomas (pasilieka data/katalogas/<kat>.json). */
function tikri() {
  const E = require('./variantai-ekvivalentai.js'), out = [], stat = {};
  const pool = visi.filter((r) => r.taikymas);
  /* FABLE įrašai (app/data/katalogas/fable-<kat>.json) – atitikmenų šaltinis kategorijoms, kurių procedūrinių variantų nėra (iranga) */
  try { const fj = path.join(R, 'app/data/katalogas/fable-iranga.json'); if (fs.existsSync(fj)) JSON.parse(fs.readFileSync(fj, 'utf8')).irasai.filter((x) => x.taikymas).forEach((x) => pool.push(x)); } catch (e) { /* nėra */ }
  L.KATEGORIJOS.forEach((k) => {
    const f = path.join(OUT, k + '.json'); if (!fs.existsSync(f)) return;
    JSON.parse(fs.readFileSync(f, 'utf8')).irasai.filter((r) => r.tikras).forEach((r) => {
      const c = E.susiek(r, pool, N);
      const st = (stat[k] = stat[k] || { tikri: 0, rodomi: 0 }); st.tikri++;
      if (!c) return;
      st.rodomi++;
      const q = JSON.parse(JSON.stringify(r));
      /* tik faktai: be laisvo teksto iš pardavėjų aprašų (kita), trumpos spalvos / medžiagos reikšmės */
      delete q.variantai.kita; q.variantai.spalvos = (q.variantai.spalvos || []).filter((x) => x.length <= 40); q.variantai.medziagos = (q.variantai.medziagos || []).filter((x) => x.length <= 40);
      q.kaina.pastaba = q.kaina.pastaba && q.kaina.pastaba.length > 90 ? q.kaina.pastaba.slice(0, 90).replace(/[;,(]?[^;,()]*$/, '') : q.kaina.pastaba;
      q.taikymas = JSON.parse(JSON.stringify(c.taikymas));
      q.vizualas = Object.assign({}, q.vizualas, { gen: c.vizualas.gen, parametrai: c.vizualas.parametrai, paviršius: c.vizualas.paviršius, medziaga: c.vizualas.medziaga, ekvivalentas: c.id });
      q.kaina.sudetis = JSON.parse(JSON.stringify(c.kaina.sudetis));
      q.kaina.pastaba = (q.kaina.pastaba ? q.kaina.pastaba + '. ' : '') + 'Programoje kaina skaičiuojama pagal artimiausią modelio variantą (' + c.kaina.sudetis.map((x) => x.kodas).join(' + ') + ')';
      q.stiliai = c.stiliai || [];
      const gm = gaminioMedziaga(q, c);
      if (gm) {   // 3D medžiaga iš gaminio faktų
        if (q.kategorija === 'stogai') q.taikymas.laukai.cover = gm.id; else q.taikymas.laukai.mat = gm.id;
        q.vizualas.medziaga = gm.id; q.vizualas.apibr = gm; q.vizualas.spalva = gm.color || q.vizualas.spalva;
        q.kaina.pastaba += '; 3D: ' + gm.fakt.join(', ') + ' (iš gaminio duomenų)';
      }
      out.push(q);
    });
  });
  return { recs: out, stat };
}
/** opts.procedurinis – tik procedūriniai (data/katalogas/<kat>-variantai.json); kitaip programai: + tikri produktai su atitikmeniu */
function sukurk(opts) {
  lygiai(visi);
  const kat = {};
  visi.concat(opts && opts.procedurinis ? [] : tikri().recs).forEach((r) => (kat[r.kategorija] = kat[r.kategorija] || []).push(r));
  const out = {};
  Object.keys(kat).sort().forEach((k) => {
    const ids = new Set(); const a = kat[k].filter((r) => (ids.has(r.id) ? false : (ids.add(r.id), true))).sort((x, y) => (x.id < y.id ? -1 : 1));
    out[k] = L.serializuok({ versija: 1, kategorija: k, irasai: a });
  });
  return out;
}
/** Programos duomenys app/data/katalogas/<kat>-variantai.json (procedūriniai + tikri produktai su atitikmeniu) ir indeksas.json
    (kitų sričių failų – fable-* – neliečia). check=true: nieko nerašo, grąžina pasenusių failų sąrašą. */
function rasykProgramai(check) {
  const D = path.join(R, 'app/data/katalogas'), out = sukurk(), pasenes = [];
  fs.mkdirSync(D, { recursive: true });
  const put = (f, txt) => { const p = path.join(D, f); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== txt) { pasenes.push(f); if (!check) fs.writeFileSync(p, txt); } };
  Object.keys(out).forEach((k) => put(k + '-variantai.json', out[k]));
  const ip = path.join(D, 'indeksas.json'), old = fs.existsSync(ip) ? JSON.parse(fs.readFileSync(ip, 'utf8')) : { versija: 1, failai: [] };
  /* rodoma = kiek kortelių mato vartotojas dialoge (unikalūs vaizdai) – mygtuko skaičius turi jam sutapti */
  const V = require('../app/js/variantai-katalogas.js');
  /* kitų sričių (FABLE) failai tai pačiai kategorijai prisijungia dialoge (fable-indeksas.json) – skaičius turi juos apimti */
  const kiti = {};
  try { const fi = JSON.parse(fs.readFileSync(path.join(D, 'fable-indeksas.json'), 'utf8')); (fi.failai || []).forEach((x) => { const f = path.join(D, x.failas); if (fs.existsSync(f)) (kiti[x.kategorija] = kiti[x.kategorija] || []).push([x.failas, JSON.parse(fs.readFileSync(f, 'utf8'))]); }); } catch (e) { /* nėra */ }
  const mano = Object.keys(out).sort().map((k) => { const d = JSON.parse(out[k]); const docs = { [k + '-variantai.json']: d }; (kiti[k] || []).forEach(([fn, fd]) => (docs[fn] = fd)); V.init(docs); return { failas: k + '-variantai.json', kategorija: k, tipas: 'variantai', irasai: d.irasai.length, rodoma: V.filter(k, { unikalus: true }).length }; });
  const mf = new Set(mano.map((x) => x.failas));
  const idx = Object.assign({}, old, { versija: 1, pastaba: 'Programos katalogas: procedūriniai variantai + tikri produktai su 3D atitikmeniu (tools/variantai-gen.js)', failai: mano.concat((old.failai || []).filter((x) => !mf.has(x.failas) && fs.existsSync(path.join(D, x.failas)))) });
  put('indeksas.json', JSON.stringify(idx, null, 1) + '\n');
  return pasenes;
}
module.exports = { sukurk, visi, tikri, rasykProgramai };
if (require.main === module) {
  const out = sukurk({ procedurinis: true });
  const schema = JSON.parse(fs.readFileSync(path.join(OUT, 'schema.json'), 'utf8'));
  let klaidos = 0, pasenes = 0;
  Object.keys(out).forEach((k) => {
    const e = validate(schema, JSON.parse(out[k]));
    if (e.length) { klaidos += e.length; console.error(k + ': ' + e.slice(0, 3).join(' | ')); }
    const f = path.join(OUT, k + '-variantai.json');
    if (process.argv.includes('--check')) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== out[k]) { pasenes++; console.error('pasenęs: ' + path.relative(R, f)); } } else fs.writeFileSync(f, out[k]);
  });
  if (!process.argv.includes('--check')) { L.rasykIndeksa(OUT); rasykProgramai(false); } else { const ps = rasykProgramai(true); if (ps.length) { pasenes += ps.length; console.error('pasenę app/data/katalogas: ' + ps.join(', ')); } }
  const T = tikri().stat; console.log('Tikri produktai programoje: ' + Object.keys(T).map((k) => k + ' ' + T[k].rodomi + '/' + T[k].tikri).join(', '));
  console.log('Variantai: ' + Object.keys(out).map((k) => k + ' ' + JSON.parse(out[k]).irasai.length).join(', ') + '; schemos klaidų ' + klaidos);
  process.exit(klaidos || pasenes ? 1 : 0);
}
