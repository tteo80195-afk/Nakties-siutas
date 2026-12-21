#!/usr/bin/env node
/* [FABLE] „Viskas namuose“ generatorius.
   Šaltinis: app/data/katalogas/fable-saltinis.json (kategorija → tipas → variantai, 3 kainos lygiai – preliminarios kainos).
   Sukuria:  app/data/katalogas/fable-{grindys,sienos,lubos,iranga}-variantai.json (esama katalogo schema, data/katalogas/schema.json),
             app/js/fable-data.js (kompaktiški duomenys N.MAT / N.ITEMS registravimui),
             docs/VISKAS-NAMUOSE.md (bendras sąrašas su būsenomis).
   Paleidimas: node tools/fable-gen.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..');
const src = JSON.parse(fs.readFileSync(path.join(R, 'app/data/katalogas/fable-saltinis.json'), 'utf8'));

/* kainyno kodų bazė: (m + d) × 1,1 („rinka +10 %“, core/pricebook.js) – iš jos skaičiuojamas daugiklis, kad sąmatoje būtų katalogo kaina */
const PR = {};
fs.readFileSync(path.join(R, 'app/js/prices.js'), 'utf8').replace(/'([A-Z]{3}-\d+)':\s*E\(([\d.]+),\s*([\d.]+)/g, (_, k, m, d) => { if (!PR[k]) PR[k] = (+m + +d) * 1.1; return ''; });

/* programoje galioja lentelės kainos (app/js/prices-sheet.js → N.mergeSheetPrices) – jos pakeičia prices.js įvertinimus */
fs.readFileSync(path.join(R, 'app/js/prices-sheet.js'), 'utf8').replace(/\{"id":\s*"([A-Z]{3}-\d+)"[^}]*?"m":\s*([\d.]+),\s*"d":\s*([\d.]+)/g, (_, k, m, d) => { PR[k] = (+m + +d) * 1.1; return ''; });

const LYG = { 1: 'ekonominė', 2: 'optimali', 3: 'premium' }, LKEY = { 1: 'ekonominis', 2: 'vidutinis', 3: 'premium' };
const APD_PAV = { 1: 'Bazinė sistema, standartinė apdaila', 2: 'Pilna sistema su apsauginiu sluoksniu', 3: 'Sustiprinta sistema, aukščiausios klasės medžiagos ir apdaila' };
const APD_DKT = { 1: 'Bazinė komplektacija', 2: 'Pilna komplektacija', 3: 'Aukščiausia komplektacija su papildoma įranga' };
/* paviršiai: grupė N.MAT, lizdas, atsarginė tekstūra (kol procedūrinė neuždėta), kainyno kodas */
const GRP = { Grindys: ['floor', 'floor', 'grindys', 'GRN'], Sienos: ['wall', 'wall.in', 'sienos', 'SIE'], Lubos: ['ceil', 'ceiling', 'lubos', 'LUB'] };
const KODAS_P = (e) => {
  if (e.kategorija === 'Grindys') return /kamstis|gumine|linoleumas|kilimine|bambukas/.test(e.id) ? 'GRI-04' : /terasine/.test(e.id) ? 'APL-06' : 'GRI-08';
  if (e.kategorija === 'Sienos') return /dazai/.test(e.id) ? 'SAP-02' : /plytu|3d-gipsas|akmuo|minkstos|samanos|lentjuostes|veidrodis|metalo|stiklo|dailylentes/.test(e.id) ? 'SAP-04' : 'SAP-05';
  return /itempiamos|betonas/.test(e.id) ? 'LUB-02' : /lentjuostes|sijos/.test(e.id) ? 'LUB-03' : 'LUB-01';
};
const TEX0 = { lygus: 'plaster', metalikas: 'concrete', dribsniai: 'concrete', teracas: 'stone', betonas: 'concrete', mikrocementas: 'concrete', kamstis: 'carpet', guma: 'concrete', tinkas: 'plaster', kilimas: 'carpet', lentos: 'wood', lentjuostes: 'sidingV', plytos: 'brick', kasetes: 'plaster' };
const STILIAI = { metalikas: ['dark', 'loft', 'industrial'], dribsniai: ['industrial', 'loft'], teracas: ['mediterranean', 'classic', 'minimal'], betonas: ['industrial', 'loft', 'minimal'], mikrocementas: ['minimal', 'japandi', 'loft'], kamstis: ['eco', 'scandi'], lentjuostes: ['scandi', 'japandi', 'minimal'], plytos: ['loft', 'industrial', 'country'], tinkas: ['classic', 'mediterranean'], lentos: ['scandi', 'eco', 'country'] };
/* daiktai: [grupė N.ITEM_GROUPS, kainyno kodas, požymiai] */
const DKT = {
  'sauna-suomiska': ['Pirtis', 'INZ-08'], 'sauna-infraraudonuju': ['Pirtis', 'INZ-08'], 'pirtis-garine': ['Pirtis', 'INZ-08'], 'spa-sukurine-vonia': ['Pirtis', 'APL-41'],
  'kubilas-lauko': ['Aplinka', 'APL-41', { outdoor: true }], 'baseinas-lauko': ['Aplinka', 'APL-11', { outdoor: true }], 'baseinas-vidaus': ['Pirtis', 'APL-11'],
  'zidinys-malkinis': ['Svetainė', 'INZ-07', { wall: true }], 'zidinys-dujinis': ['Svetainė', 'INZ-07', { wall: true }], 'zidinys-bio': ['Svetainė', 'INZ-07', { wall: true }], 'zidinys-elektrinis': ['Svetainė', 'INZ-07', { wall: true }], 'krosnele-malkine': ['Svetainė', 'INZ-07'],
  'namu-kinas': ['Svetainė', 'BAL-33'], 'sporto-sale': ['Sportas', 'BAL-39'], 'biliardo-stalas': ['Svetainė', 'BAL-30'], 'vyno-kambarys': ['Virtuvė', 'BAL-34', { wall: true }],
  'lauko-virtuve': ['Aplinka', 'APL-54', { outdoor: true }], pergola: ['Aplinka', 'APL-47', { outdoor: true }], lauzaviete: ['Aplinka', 'APL-48', { outdoor: true }], siltnamis: ['Aplinka', 'APL-44', { outdoor: true }], 'zaidimu-aikstele': ['Aplinka', 'APL-43', { outdoor: true }],
  'ev-ikrovimo-stotele': ['Garažas', 'ELE-22', { wall: true }], 'saules-elektrine': ['Aplinka', 'INZ-34', { outdoor: true }], 'energijos-kaupiklis': ['Techninė', 'INZ-34', { wall: true }], 'silumos-siurblys': ['Aplinka', 'INZ-02', { outdoor: true }],
  rekuperatorius: ['Techninė', 'INZ-70', { wall: true }], kondicionierius: ['Techninė', 'INZ-32', { wall: true }], 'ismanieji-namai': ['Elektra', 'ELE-21', { wall: true }], 'apsauga-kameros': ['Elektra', 'ELE-21', { wall: true }],
  'stalo-tenisas': ['Sportas', 'BAL-39'], 'stalo-futbolas': ['Sportas', 'BAL-39'], 'namu-baras': ['Svetainė', 'BAL-34', { wall: true }], akvariumas: ['Svetainė', 'BAL-34', { wall: true }], seifas: ['Kabinetas', 'BAL-34', { wall: true }],
  generatorius: ['Techninė', 'INZ-34'], 'dirbtuviu-stalas': ['Garažas', 'BAL-34', { wall: true }], 'lauko-dusas': ['Aplinka', 'APL-48', { outdoor: true }], malkine: ['Aplinka', 'APL-44', { outdoor: true }], fontanas: ['Aplinka', 'APL-48', { outdoor: true }],
  'dulkiu-siurblys-centrinis': ['Techninė', 'INZ-24', { wall: true }], 'vandens-filtras': ['Techninė', 'INZ-24'], 'garazo-vartai': ['Garažas', 'APL-02', { wall: true }], 'namu-liftas': ['Techninė', 'BAL-30'], 'robotas-vejapjove': ['Aplinka', 'BAL-39', { outdoor: true }],
};
const KOMPL = { 'saules-elektrine': [5, 'Saulės elektrinė 5 kW (12 modulių, antžeminė konstrukcija)'] }; // €/kW → komplekto kaina
const MATM = { 'baseinas-lauko': [800, 400, 30], 'baseinas-vidaus': [700, 350, 30], 'saules-elektrine': [700, 360, 190], 'namu-kinas': [400, 480, 250], 'sporto-sale': [360, 420, 230] };

const r4 = (x) => +x.toFixed(4), h8 = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
const saltinis = { tipas: 'procedurinis', nuoroda: null, failas: null, eilute: null, parduotuve: null, data: null, patikrinta: false };
const out = { grindys: [], sienos: [], lubos: [], iranga: [] }, data = { versija: 1, pavirsiai: [], daiktai: [] };
const eurOf = (e, l) => e.kainos[LKEY[l]] * ((KOMPL[e.id] || [1])[0]);

src.irasai.forEach((e) => {
  if (e.medziaga) {
    const [grp, lizdas, kat, k3] = GRP[e.kategorija], kodas = KODAS_P(e);
    if (!PR[kodas]) throw new Error('Nėra kainyno kodo ' + kodas);
    const koef = [1, 2, 3].map((l) => r4(eurOf(e, l) / PR[kodas]));
    data.pavirsiai.push({ id: e.id, g: grp, pav: e.pavadinimas, tipas: e.tipas, rastas: e.medziaga.rastas, r: e.medziaga.siurkstumas, m: e.medziaga.metalas, tex: TEX0[e.medziaga.rastas], kodas, koef, eur: [1, 2, 3].map((l) => eurOf(e, l)), v: e.variantai.map((v) => [v.pavadinimas, v.spalva].concat(v.spalva2 ? [v.spalva2] : [])) });
    e.variantai.forEach((v, vi) => [1, 2, 3].forEach((l) => {
      const mat = 'fable-' + e.id + '-' + (vi + 1) + '-' + l;
      out[kat].push({
        id: 'FBL-' + k3 + '-' + h8(mat), kategorija: kat, tipas: e.tipas, gamintojas: null, serija: null, pavadinimas: e.pavadinimas + ' – ' + v.pavadinimas.toLowerCase() + ' (' + LYG[l] + ')', matmenys: null,
        variantai: { parametrai: { medziaga: mat, lizdai: [lizdas], spalva: v.pavadinimas, apdaila: APD_PAV[l] } }, kainosLygis: l,
        kaina: { eur: eurOf(e, l), vienetas: 'm²', tipas: 'prielaida', pastaba: 'Preliminari kaina – rinkos orientyras (medžiaga ir darbas). Kainyno kodai: ' + kodas + '×' + koef[l - 1] + '; prielaida – tikslinama', sudetis: [{ kodas, koef: koef[l - 1] }] },
        saltinis, ispejimai: ['kaina-prielaida'],
        vizualas: { gen: 'fable', spalva: v.spalva.toLowerCase(), pbr: null, modelis: null, medziaga: mat, 'paviršius': e.medziaga.rastas, parametrai: Object.assign({ rastas: e.medziaga.rastas, lygis: l }, v.spalva2 ? { spalva2: v.spalva2.toLowerCase() } : {}) },
        stiliai: STILIAI[e.medziaga.rastas] || [], taikymas: { objektas: 'medziaga', laukai: { mat, lizdai: [lizdas] } },
      });
    }));
  } else {
    const [grp, kodas, fl] = DKT[e.id];
    if (!PR[kodas]) throw new Error('Nėra kainyno kodo ' + kodas);
    const koef = [1, 2, 3].map((l) => r4(eurOf(e, l) / PR[kodas]));
    const mm = MATM[e.id] || e.modelis.matmenys_m.map((x) => Math.round(x * 100)), pav = (KOMPL[e.id] || [0, e.pavadinimas])[1];
    data.daiktai.push(Object.assign({ id: e.id, pav, tipas: e.tipas, grp, w: mm[0], d: mm[1], h: mm[2], kodas, koef, eur: [1, 2, 3].map((l) => eurOf(e, l)), v: e.variantai.map((v) => [v.pavadinimas, v.spalva].concat(v.spalva2 ? [v.spalva2] : [])) }, fl || {}, e.pastaba ? { pastaba: e.pastaba } : {}));
    e.variantai.forEach((v, vi) => [1, 2, 3].forEach((l) => {
      const cat = 'fable-' + e.id + '-' + l;
      out.iranga.push({
        id: 'FBL-IRA-' + h8(cat + '|' + vi), kategorija: 'iranga', tipas: pav, gamintojas: null, serija: null, pavadinimas: pav + ' – ' + v.pavadinimas.toLowerCase() + ' (' + LYG[l] + ')',
        matmenys: { raw: mm[0] * 10 + '×' + mm[1] * 10 + '×' + mm[2] * 10, mm: [mm[0] * 10, mm[1] * 10] },
        variantai: { parametrai: Object.assign({ cat, spalva: v.pavadinimas, komplektacija: APD_DKT[l] }, e.pastaba ? { pastaba: e.pastaba } : {}) }, kainosLygis: l,
        kaina: { eur: eurOf(e, l), vienetas: 'vnt', tipas: 'prielaida', pastaba: 'Preliminari kaina – rinkos orientyras (įranga ir montavimas). Kainyno kodai: ' + kodas + '×' + koef[l - 1] + '; prielaida – tikslinama', sudetis: [{ kodas, koef: koef[l - 1] }] },
        saltinis, ispejimai: ['kaina-prielaida'],
        vizualas: { gen: 'fable', spalva: v.spalva.toLowerCase(), pbr: null, modelis: null, parametrai: Object.assign({ cat, lygis: l, w: mm[0], d: mm[1], h: mm[2] }, v.spalva2 ? { spalva2: v.spalva2.toLowerCase() } : {}) },
        stiliai: [], taikymas: { objektas: 'daiktas', laukai: { cat, color: v.spalva.toLowerCase() } },
      });
    }));
  }
});

const KATD = path.join(R, 'app/data/katalogas');
Object.keys(out).forEach((k) => fs.writeFileSync(path.join(KATD, 'fable-' + k + '-variantai.json'), JSON.stringify({ versija: 1, kategorija: k, pastaba: 'FABLE „Viskas namuose“ – sugeneruota tools/fable-gen.js; kainos preliminarios', irasai: out[k] })));
fs.writeFileSync(path.join(R, 'app/js/fable-data.js'), '/* [FABLE] SUGENERUOTA: node tools/fable-gen.js (šaltinis app/data/katalogas/fable-saltinis.json). Ranka neredaguoti. */\n(function () { const N = (window.N = window.N || {}); N.FableData = ' + JSON.stringify(data) + '; })();\n');

/* ---------- docs/VISKAS-NAMUOSE.md ---------- */
const VN = { m2: '€/m²', vnt: '€/vnt.', kW: '€/kW' };
/* kitų sričių katalogai (jau buvo programoje): [kategorija, tipas, pavadinimas, katalogo failas, paieškos šablonas pavadinime arba tipe] */
const KITI = [
  ['Grindys', 'Parketas', 'Parketlentės, eglutė, masyvas', 'grindys', 'parket|eglut|masyv|lent'], ['Grindys', 'Laminatas', 'Laminatas', 'grindys', 'laminat'], ['Grindys', 'Vinilas', 'Vinilas / SPC / LVT', 'grindys', 'vinil|spc|lvt'], ['Grindys', 'Plytelės', 'Grindų plytelės, akmens masė', 'grindys', 'plytel|akmens'],
  ['Sienos', 'Dažai', 'Dažai (RAL / NCS spalvos)', 'sienos', 'dažai'], ['Sienos', 'Tapetai', 'Tapetai', 'sienos', 'tapet'], ['Sienos', 'Plytelės', 'Sienų plytelės', 'sienos', 'plytel'],
  ['Lubos', 'Lubų sistemos', 'Gipso kartono, plokščių ir medinės lubos', 'lubos', '.'],
  ['Langai ir durys', 'Langai', 'Langai (PVC, medis, aliuminis)', 'langai', '.'], ['Langai ir durys', 'Durys', 'Lauko, vidaus ir garažo durys', 'durys', '.'],
  ['Konstrukcijos', 'Laiptai', 'Laiptai', 'laiptai', '.'], ['Konstrukcijos', 'Turėklai', 'Turėklai', 'turekliai', '.'], ['Konstrukcijos', 'Stogai', 'Stogo dangos', 'stogai', '.'], ['Konstrukcijos', 'Fasadai', 'Fasado apdaila', 'fasadai', '.'],
  ['Virtuvė ir vonia', 'Virtuvės', 'Virtuvės komplektai', 'virtuves', '.'], ['Virtuvė ir vonia', 'Vonios', 'Vonios komplektai ir įranga', 'vonios', '.'],
  ['Baldai ir šviesa', 'Baldai', 'Baldai (svetainė, miegamasis, valgomasis, kabinetas, vaikų)', 'baldai', '.'], ['Baldai ir šviesa', 'Šviestuvai', 'Šviestuvai', 'sviestuvai', '.'],
  ['Lauko erdvės', 'Tvoros', 'Tvoros ir vartai', 'aplinka', 'tvora'],
];
/* dar niekur nėra: [kategorija, tipas, pavadinimas, kam siūloma] */
const NERA = [
  ['Langai ir durys', 'Apsauga nuo saulės', 'Roletai, žaliuzės, lauko žaliuzės, markizės', 'APDAILA / IŠORĖ'], ['Langai ir durys', 'Stoglangiai', 'Stoglangiai ir šviesos tuneliai', 'IŠORĖ'], ['Langai ir durys', 'Užuolaidos', 'Užuolaidos ir karnizai', 'INTERJERAS'],
  ['Inžinerija', 'Vanduo', 'Vandens gręžinys, nuotekų valymo įrenginys (3D)', 'APLINKA'], ['Inžinerija', 'Vanduo', 'Lietaus vandens surinkimas ir laistymo sistema', 'APLINKA'], ['Inžinerija', 'Energija', 'Vėjo jėgainė', 'FABLE'], ['Inžinerija', 'Energija', 'Saulės elektrinė ant stogo (moduliai pagal stogo plokštumą)', 'IŠORĖ'],
  ['Inžinerija', 'Automatika', 'Vartų automatika, domofonas, išmaniosios spynos', 'FABLE'], ['Inžinerija', 'Šildymas', 'Šildomos lauko dangos, sniego tirpdymas', 'APLINKA'], ['Inžinerija', 'Klimatas', 'Oro drėkintuvas, sausintuvas, centrinis kondicionavimas', 'FABLE'],
  ['Pramogos', 'Žaidimų kambarys', 'Smiginis, žaidimų automatai, boulingo takelis', 'FABLE'], ['Pramogos', 'Muzika', 'Muzikos kambarys, garso izoliacija, įrašų studija', 'INTERJERAS'], ['Pramogos', 'Biblioteka', 'Biblioteka su kopėčiomis', 'INTERJERAS'],
  ['Lauko erdvės', 'Sportas', 'Krepšinio aikštelė, teniso kortas, lauko treniruokliai', 'APLINKA'], ['Lauko erdvės', 'Vanduo', 'Maudymosi tvenkinys, upelis, kriokliai', 'APLINKA'], ['Lauko erdvės', 'Ūkis', 'Sodo sandėliukas, kompostinė, daržo lysvės', 'APLINKA'], ['Lauko erdvės', 'Gyvūnai', 'Voljeras, vištidė, bičių aviliai', 'APLINKA'],
  ['Saugumas', 'Priešgaisrinė', 'Gesintuvai, sprinkleriai, dūmų šalinimas', 'FABLE'], ['Saugumas', 'Saugykla', 'Saugus kambarys, slėptuvė', 'FABLE'],
  ['Pagalbinės patalpos', 'Skalbykla', 'Skalbykla su džiovykle, lyginimo vieta', 'INTERJERAS'], ['Pagalbinės patalpos', 'Garažas', 'Padangų laikikliai, automobilio keltuvas, dviračių laikikliai', 'FABLE'], ['Pagalbinės patalpos', 'Sandėlis', 'Sandėliuko lentynos, rūsys, šaltasis sandėlis', 'INTERJERAS'],
  ['Prieinamumas', 'Judėjimas', 'Pandusas, laiptų keltuvas, turėklai vonioje', 'P'],
];
const yra = src.irasai.length;
const L = ['# Viskas namuose', '',
  'Bendras visų sesijų sąrašas: kategorija → tipas → variantai. Savininko reikalavimas – limito nėra: viskas, kas būna namuose, turi atsirasti produkte.', '',
  'Būsena: **yra** – kataloge, ≥ 5 variantai, kaina, matosi 3D (tikrina `node tests/fable-viskas.js`); **iš dalies** – trūksta variantų, kainos ar 3D; **nėra** – programoje dar nėra.',
  'Kainos – preliminarios (rinkos orientyras su darbais, 2026 m. gruodis); 3 lygiai: ekonominė / optimali / premium. Stulpelis „Programoje iki FABLE“ – kas buvo anksčiau.',
  'Sritys pasiima savo „nėra“ ir „iš dalies“ eilutes; naujas eilutes prideda į `app/data/katalogas/fable-saltinis.json` (FABLE) arba rašo prašymą `docs/komanda/fable.md`.', '',
  '<!-- SUGENERUOTA: node tools/fable-gen.js – ranka neredaguoti -->', ''];
let kat = null;
src.irasai.forEach((e) => {
  if (e.kategorija !== kat) { kat = e.kategorija; L.push('', '## ' + kat, '', '| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Programoje iki FABLE | Būsena |', '|---|---|---|---|---|---|---|'); }
  const k = e.kainos;
  L.push(`| ${e.tipas} | ${(KOMPL[e.id] || [0, e.pavadinimas])[1]} | \`${e.id}\` | ${e.variantai.map((v) => v.pavadinimas).join(', ')} | ${k.ekonominis} / ${k.vidutinis} / ${k.premium} ${VN[e.vienetas]} | ${e.esama || '–'} | yra |`);
});
L.push('', '## Kitų sričių katalogai (buvo programoje iki FABLE)', '', '| Kategorija | Tipas | Pavadinimas | Katalogo id | Variantų | Būsena |', '|---|---|---|---|---|---|');
KITI.forEach(([ka, tp, pv, f, re]) => {
  const d = JSON.parse(fs.readFileSync(path.join(KATD, f + '-variantai.json'), 'utf8')), rx = new RegExp(re, 'i');
  const n = d.irasai.filter((r) => rx.test(r.pavadinimas + ' ' + r.tipas) && r.kaina && r.kaina.eur != null).length;
  L.push(`| ${ka} | ${tp} | ${pv} | \`kat:${f}/${re.split('|').join(',')}\` | ${n} | ${n >= 5 ? 'yra' : n ? 'iš dalies' : 'nėra'} |`);
});
L.push('', '## Dar nėra', '', '| Kategorija | Tipas | Pavadinimas | Kam siūloma | Būsena |', '|---|---|---|---|---|');
NERA.forEach(([ka, tp, pv, kam]) => L.push(`| ${ka} | ${tp} | ${pv} | ${kam} | nėra |`));
fs.writeFileSync(path.join(R, 'docs/VISKAS-NAMUOSE.md'), L.join('\n') + '\n');
console.log(`FABLE gen: paviršių tipų ${data.pavirsiai.length}, daiktų tipų ${data.daiktai.length}; katalogo įrašų: ` + Object.keys(out).map((k) => k + ' ' + out[k].length).join(', ') + `; sąraše ${yra + KITI.length + NERA.length} eilučių`);
