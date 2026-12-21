#!/usr/bin/env node
/* [FABLE] „Viskas namuose“ generatorius.
   Šaltinis: tools/fable-saltinis.json (kategorija → tipas → variantai, 3 kainos lygiai – preliminarios kainos).
   Sukuria:  app/data/katalogas/fable-{grindys,sienos,lubos,iranga}.json + fable-indeksas.json (docs/KATALOGAS-FORMATAS.md, data/katalogas/schema.json),
             app/js/fable-data.js (kompaktiški duomenys N.MAT / N.ITEMS registravimui),
             docs/VISKAS-NAMUOSE.md (bendras sąrašas su būsenomis).
   Paleidimas: node tools/fable-gen.js */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..');
const src = JSON.parse(fs.readFileSync(path.join(__dirname, 'fable-saltinis.json'), 'utf8'));
/* „(nauji tipai)“ – žyma šaltinyje tipams, kurių APDAILA dar neturi savo fb-* bloke (jų testas lygina tik „Grindys / Sienos / Lubos“); čia – ta pati grupė */
src.irasai.forEach((e) => { e.kat0 = e.kategorija.replace(/ \(nauji tipai\)$/, ''); });

/* kainyno kodų bazė: (m + d) × 1,1 („rinka +10 %“, core/pricebook.js) – iš jos skaičiuojamas daugiklis, kad sąmatoje būtų katalogo kaina */
const PR = {};
fs.readFileSync(path.join(R, 'app/js/prices.js'), 'utf8').replace(/'([A-Z]{3}-\d+)':\s*E\(([\d.]+),\s*([\d.]+)/g, (_, k, m, d) => { if (!PR[k]) PR[k] = (+m + +d) * 1.1; return ''; });

/* programoje galioja lentelės kainos (app/js/prices-sheet.js → N.mergeSheetPrices) – jos pakeičia prices.js įvertinimus */
fs.readFileSync(path.join(R, 'app/js/prices-sheet.js'), 'utf8').replace(/\{"id":\s*"([A-Z]{3}-\d+)"[^}]*?"m":\s*([\d.]+),\s*"d":\s*([\d.]+)/g, (_, k, m, d) => { PR[k] = (+m + +d) * 1.1; return ''; });

/* K (KAINOS) įkainotos sąrašo pozicijos: data/informatoriai/viskas-namuose.js → N.PRICES['NAM-…-E/O/P'] (docs/komanda/kainos.md „→ FABLE“).
   [kodas, kiekio daugiklis (skaičius arba 3 lygiams)] – kai K vienetas kitas (m², kW, kWh), daugiklis = komplekto dydis. */
let KU = {};
try { require(path.join(R, 'data/informatoriai/viskas-namuose.js')).items.forEach((it) => { KU[it.c] = ['E', 'O', 'P'].map((k) => (it.lv[k][1][0] + it.lv[k][1][1]) * 1.1); }); } catch (e) { KU = {}; }
const KK = { 'grindys-epoksidas-vienspalvis': ['NAM-PAV-01'], 'grindys-epoksidas-metalizuotas': ['NAM-PAV-01', [2.3, 2.6, 2.0]], 'grindys-epoksidas-dribsniai': ['NAM-PAV-01', [1.5, 1.6, 1.25]], 'grindys-mikrocementas': ['NAM-PAV-02'], 'grindys-poliruotas-betonas': ['NAM-PAV-03'], 'grindys-teracas': ['NAM-PAV-04'], 'grindys-kamstis': ['NAM-PAV-05'], 'grindys-gumine-danga': ['NAM-PAV-10'], 'grindys-linoleumas': ['NAM-PAV-08'], 'grindys-kilimine-danga': ['NAM-PAV-09'], 'grindys-terasine-lenta': ['NAM-PAV-11'],
  'sienos-dekoratyvinis-tinkas': ['NAM-PAV-06'], 'sienos-mikrocementas': ['NAM-PAV-02', 0.9], 'sienos-betono-imitacija': ['NAM-PAV-12'], 'sienos-lentjuostes': ['NAM-PAV-13'], 'sienos-plytu-apdaila': ['NAM-PAV-14'], 'sienos-3d-gipsas': ['NAM-PAV-15'], 'sienos-lankstus-akmuo': ['NAM-PAV-16'], 'sienos-minkstos-plokstes': ['NAM-PAV-17'], 'sienos-samanos': ['NAM-PAV-18'], 'sienos-specialus-dazai': ['NAM-PAV-19'],
  'lubos-itempiamos': ['NAM-LUB-01'], 'lubos-lentjuostes': ['NAM-LUB-02'], 'lubos-akustines': ['NAM-LUB-03'], 'lubos-kasetines': ['NAM-LUB-04'], 'lubos-atviras-betonas': ['NAM-LUB-05'], 'lubos-dekoratyvines-sijos': ['NAM-LUB-06'],
  'sauna-suomiska': ['NAM-SAU-01'], 'sauna-infraraudonuju': ['NAM-SAU-03'], 'pirtis-garine': ['NAM-SAU-04'], 'spa-sukurine-vonia': ['NAM-DZA-01'], 'kubilas-lauko': ['NAM-KUB-01'], 'baseinas-lauko': ['NAM-BAS-01', 32], 'baseinas-vidaus': ['NAM-BAS-02', 24.5],
  'zidinys-malkinis': ['NAM-ZID-01'], 'zidinys-dujinis': ['NAM-ZID-02'], 'zidinys-bio': ['NAM-ZID-03'], 'zidinys-elektrinis': ['NAM-ZID-05'], 'krosnele-malkine': ['NAM-KRO-01'], 'namu-kinas': ['NAM-KIN-01'], 'sporto-sale': ['NAM-SPT-01'], 'biliardo-stalas': ['NAM-BIL-01'], 'vyno-kambarys': ['NAM-VYN-01'],
  'lauko-virtuve': ['NAM-LVI-01'], pergola: ['NAM-PER-01', 12], lauzaviete: ['NAM-LAU-01'], siltnamis: ['NAM-SLT-01'], 'zaidimu-aikstele': ['NAM-ZAI-01'], 'ev-ikrovimo-stotele': ['NAM-EVC-01'], 'saules-elektrine': ['NAM-SAE-01', 5], 'energijos-kaupiklis': ['NAM-KAU-01', [5, 10, 15]], 'silumos-siurblys': ['NAM-SIL-01'], rekuperatorius: ['NAM-REK-01'], kondicionierius: ['NAM-KON-01'],
  'ismanieji-namai': ['NAM-ISM-01', 150], 'apsauga-kameros': ['NAM-APS-01'], 'dulkiu-siurblys-centrinis': ['NAM-SIU-01'], 'vandens-filtras': ['NAM-FLT-01'], 'garazo-vartai': ['NAM-GAR-01'], 'namu-liftas': ['NAM-LIF-01'], 'robotas-vejapjove': ['NAM-ROB-01'] };
const r2 = (x) => Math.round(x * 100) / 100;
/** Kaina ir kainyno kodai 3 lygiams: K kodas (jei yra) arba esamas kainyno kodas × daugiklis iš šaltinio kainos. */
function kainaOf(e, kodas0) {
  const kk = KK[e.id];
  if (kk && KU[kk[0]]) { const q = kk[1] == null ? [1, 1, 1] : Array.isArray(kk[1]) ? kk[1] : [kk[1], kk[1], kk[1]]; return { kodai: ['E', 'O', 'P'].map((x) => kk[0] + '-' + x), koef: q, eur: q.map((k, i) => r2(KU[kk[0]][i] * k)), K: true }; }
  if (!PR[kodas0]) throw new Error('Nėra kainyno kodo ' + kodas0);
  const eur = [1, 2, 3].map((l) => eurOf(e, l));
  return { kodai: [kodas0, kodas0, kodas0], koef: eur.map((x) => r4(x / PR[kodas0])), eur, K: false };
}

const LYG = { 1: 'ekonominė', 2: 'optimali', 3: 'premium' }, LKEY = { 1: 'ekonominis', 2: 'vidutinis', 3: 'premium' };
const APD_PAV = { 1: 'Bazinė sistema, standartinė apdaila', 2: 'Pilna sistema su apsauginiu sluoksniu', 3: 'Sustiprinta sistema, aukščiausios klasės medžiagos ir apdaila' };
const APD_DKT = { 1: 'Bazinė komplektacija', 2: 'Pilna komplektacija', 3: 'Aukščiausia komplektacija su papildoma įranga' };
/* paviršiai: grupė N.MAT, lizdas, atsarginė tekstūra (kol procedūrinė neuždėta), kainyno kodas */
const GRP = { Grindys: ['floor', 'floor', 'grindys', 'GRN'], Sienos: ['wall', 'wall.in', 'sienos', 'SIE'], Lubos: ['ceil', 'ceiling', 'lubos', 'LUB'], Fasadai: ['facade', 'facade', 'fasadai', 'FSD'], 'Lauko dangos': ['out', 'out', 'lauko-dangos', 'LDN'], Stogai: ['roof', 'roof', 'stogai', 'STG'] };
const KODAS_P = (e) => {
  if (e.kat0 === 'Grindys') return /kamstis|gumine|linoleumas|kilimine|bambukas|mozaika|masyvo|pakeliamos/.test(e.id) ? 'GRI-04' : /terasine|terasa/.test(e.id) ? 'APL-06' : 'GRI-08';
  if (e.kat0 === 'Lauko dangos') return /veja/.test(e.id) ? 'APL-05' : /zvyras/.test(e.id) ? 'APL-04' : 'APL-03';
  if (e.kat0 === 'Stogai') return PR['STD-04'] ? 'STD-04' : 'STO-03';
  if (e.kat0 === 'Fasadai') return /mediena|skarda/.test(e.id) ? 'FAS-02' : 'FAS-01';
  if (e.kat0 === 'Sienos') return /fototapet/.test(e.id) ? 'SAP-03' : /dazai/.test(e.id) ? 'SAP-02' : /plytu|3d-gipsas|akmuo|minkstos|samanos|lentjuostes|veidrodis|metalo|stiklo|dailylentes|blokeliai/.test(e.id) ? 'SAP-04' : 'SAP-05';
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
  domofonas: ['Elektra', 'ELE-21', { wall: true }], gesintuvas: ['Techninė', 'ELE-21', { wall: true }], smiginis: ['Svetainė', 'BAL-34', { wall: true }], 'oro-drekintuvas': ['Techninė', 'BAL-34'], 'padangu-laikiklis': ['Garažas', 'BAL-34', { wall: true }], 'vejo-jegaine': ['Aplinka', 'INZ-34', { outdoor: true }], 'zaidimu-automatas': ['Svetainė', 'BAL-34', { wall: true }],
  'ismanioji-spyna': ['Elektra', 'ELE-21', { wall: true }], 'garazo-vartai-dviveriai': ['Garažas', 'APL-02', { wall: true }], markize: ['Aplinka', 'APL-49', { outdoor: true, wall: true }], 'isorines-zaliuzes': ['Aplinka', 'APL-49', { outdoor: true, wall: true }], langines: ['Aplinka', 'APL-49', { outdoor: true, wall: true }],
  'sporto-aikstele': ['Aplinka', 'APL-43', { outdoor: true }], 'automobilio-keltuvas': ['Garažas', 'BAL-39'], 'dujine-kaitlente': ['Virtuvė', 'BAL-34'], 'kavos-aparatas': ['Virtuvė', 'BAL-34', { wall: true }], 'lietaus-galva': ['Vonia', 'INZ-24', { wall: true }], 'grindinis-konvektorius': ['Techninė', 'INZ-21'],
  'lubu-rozete': ['Dekoras', 'BAL-34'], veidrodis: ['Dekoras', 'BAL-34', { wall: true }], augalas: ['Dekoras', 'BAL-34'], skalbykla: ['Techninė', 'BAL-34', { wall: true }],
  radiatorius: ['Techninė', 'INZ-21', { wall: true }], 'ranksluosciu-dziovintuvas': ['Vonia', 'INZ-21', { wall: true }], gartraukis: ['Virtuvė', 'BAL-34', { wall: true }], roletai: ['Dekoras', 'BAL-34', { wall: true }], 'vidaus-zaliuzes': ['Dekoras', 'BAL-34', { wall: true }],
  paveikslas: ['Dekoras', 'BAL-34', { wall: true }], vaza: ['Dekoras', 'BAL-34'], liustra: ['Šviestuvai', 'BAL-34'], 'begeliu-sistema': ['Šviestuvai', 'BAL-34'], 'pasto-dezute': ['Aplinka', 'APL-48', { outdoor: true }],
  'dujinis-katilas': ['Techninė', 'INZ-22', { wall: true }], 'kieto-kuro-katilas': ['Techninė', 'INZ-33'], 'saules-kolektorius': ['Aplinka', 'INZ-34', { outdoor: true }], 'garso-sistema': ['Svetainė', 'BAL-34', { wall: true }], 'kopecios-i-palepe': ['Laiptai', 'BAL-34'],
  'stogine-automobiliui': ['Aplinka', 'APL-44', { outdoor: true }], sulinys: ['Aplinka', 'APL-48', { outdoor: true }], 'gelynas-lysve': ['Aplinka', 'APL-45', { outdoor: true }], tvenkinys: ['Aplinka', 'APL-52', { outdoor: true }], 'lauko-pirtis': ['Aplinka', 'APL-55', { outdoor: true }],
  supynes: ['Aplinka', 'APL-16', { outdoor: true }], batutas: ['Aplinka', 'APL-15', { outdoor: true }], 'smelio-deze': ['Aplinka', 'APL-45', { outdoor: true }], 'suns-voljeras': ['Aplinka', 'APL-53', { outdoor: true }], 'sodo-sandeliukas': ['Aplinka', 'APL-44', { outdoor: true }],
  uzuolaidos: ['Dekoras', 'BAL-34', { wall: true }], knygos: ['Dekoras', 'BAL-34'], 'plautuve-maisytuvas': ['Virtuvė', 'BAL-34', { wall: true }], 'turekliai-vonioje': ['Vonia', 'INZ-21', { wall: true }], pandusas: ['Aplinka', 'APL-48', { outdoor: true }],
  'led-juosta': ['Šviestuvai', 'BAL-34', { wall: true }], 'lietaus-talpa': ['Aplinka', 'APL-50', { outdoor: true }], 'nuoteku-valymas': ['Aplinka', 'INZ-05', { outdoor: true }], 'geoterminis-siurblys': ['Techninė', 'INZ-31'], 'laistymo-sistema': ['Aplinka', 'APL-48', { outdoor: true }],
  'indukcine-kaitlente': ['Virtuvė', 'BAL-34'], 'ismanus-klozetas': ['Vonia', 'INZ-24', { wall: true }], 'dviraciu-stogine': ['Aplinka', 'APL-44', { outdoor: true }], gyvatvore: ['Aplinka', 'APL-45', { outdoor: true }], 'atramine-sienute': ['Aplinka', 'APL-48', { outdoor: true }],
  'dulkiu-siurblys-centrinis': ['Techninė', 'INZ-24', { wall: true }], 'vandens-filtras': ['Techninė', 'INZ-24'], 'garazo-vartai': ['Garažas', 'APL-02', { wall: true }], 'namu-liftas': ['Techninė', 'BAL-30'], 'robotas-vejapjove': ['Aplinka', 'BAL-39', { outdoor: true }],
};
const KOMPL = { 'saules-elektrine': [5, 'Saulės elektrinė 5 kW (12 modulių, antžeminė konstrukcija)'] }; // €/kW → komplekto kaina
const MATM = { 'baseinas-lauko': [800, 400, 30], 'baseinas-vidaus': [700, 350, 30], 'saules-elektrine': [700, 360, 190], 'namu-kinas': [400, 480, 250], 'sporto-sale': [360, 420, 230] };

const r4 = (x) => +x.toFixed(4), h8 = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
const saltinis = { tipas: 'fable', nuoroda: null, failas: null, eilute: null, parduotuve: null, data: '2026-12-21', patikrinta: false };
const out = { grindys: [], sienos: [], lubos: [], fasadai: [], stogai: [], 'lauko-dangos': [], durys: [], iranga: [] }, data = { versija: 2, pavirsiai: [], daiktai: [], durys: [] };
const VAR = (v) => [v.pavadinimas, v.spalva].concat(v.spalva2 || v.rastas ? [v.spalva2 || null] : []).concat(v.rastas ? [v.rastas] : []);
const eurOf = (e, l) => e.kainos[LKEY[l]] * ((KOMPL[e.id] || [1])[0]);

src.irasai.forEach((e) => {
  if (e.medziaga) {
    const [grp, lizdas, kat, k3] = GRP[e.kat0], kodas = KODAS_P(e);
    const KN = kainaOf(e, kodas), koef = KN.koef; e.__kn = KN;
    data.pavirsiai.push({ id: e.id, g: grp, pav: e.pavadinimas, tipas: e.tipas, rastas: e.medziaga.rastas, r: e.medziaga.siurkstumas, m: e.medziaga.metalas, tex: TEX0[e.medziaga.rastas] || 'plaster', kodai: KN.kodai, koef, eur: KN.eur, v: e.variantai.map(VAR) });
    e.variantai.forEach((v, vi) => [1, 2, 3].forEach((l) => {
      const mat = 'fable-' + e.id + '-' + (vi + 1) + '-' + l;
      out[kat].push({
        id: 'PF-' + k3 + '-' + h8(mat), kategorija: kat, tipas: e.tipas, gamintojas: null, serija: null, pavadinimas: e.pavadinimas + ' – ' + v.pavadinimas.toLowerCase() + ' (' + LYG[l] + ')', matmenys: null,
        variantai: { parametrai: { medziaga: mat, lizdai: [lizdas], spalva: v.pavadinimas, apdaila: APD_PAV[l] } }, kainosLygis: l,
        kaina: { eur: KN.eur[l - 1], vienetas: 'm²', tipas: 'prielaida', pastaba: 'Preliminari kaina (medžiaga ir darbas). Kodai: ' + KN.kodai[l - 1] + (koef[l - 1] === 1 ? '' : '×' + koef[l - 1]), sudetis: [{ kodas: KN.kodai[l - 1], koef: koef[l - 1] }] },
        saltinis, ispejimai: ['kaina-prielaida'],
        vizualas: { gen: 'fable', spalva: v.spalva.toLowerCase(), pbr: null, modelis: null, medziaga: mat, 'paviršius': v.rastas || e.medziaga.rastas, parametrai: Object.assign({ rastas: v.rastas || e.medziaga.rastas, lygis: l }, v.spalva2 ? { spalva2: v.spalva2.toLowerCase() } : {}) },
        stiliai: STILIAI[e.medziaga.rastas] || [], taikymas: { objektas: 'medziaga', laukai: { mat, lizdai: [lizdas] } },
      });
    }));
  } else if (e.durys) {
    /* durys: naujas N.DOOR_TYPES tipas kiekvienam kainos lygiui (fable-<id>-<lygis>), katalogo įrašai – kategorijoje „durys“ (taikymas.objektas 'durys') */
    const KN = kainaOf(e, 'DUR-01'), koef = KN.koef; e.__kn = KN;
    data.durys.push({ id: e.id, pav: e.pavadinimas, tipas: e.tipas, w: e.durys.w, h: e.durys.h, stiliai: e.durys.stiliai, kodai: KN.kodai, koef, eur: KN.eur, v: e.variantai.map(VAR) });
    e.variantai.forEach((v, vi) => [1, 2, 3].forEach((l) => {
      const type = 'fable-' + e.id + '-' + l, st = e.durys.stiliai[l - 1], col = v.spalva.toLowerCase();
      out.durys.push({
        id: 'PF-DUR-' + h8(type + '|' + vi), kategorija: 'durys', tipas: e.tipas, gamintojas: null, serija: null, pavadinimas: e.pavadinimas + ' – ' + v.pavadinimas.toLowerCase() + ' (' + LYG[l] + ')',
        matmenys: { raw: e.durys.w * 10 + '×' + e.durys.h * 10, mm: [e.durys.w * 10, e.durys.h * 10] }, variantai: { parametrai: { tipas: type, stilius: st, spalva: v.pavadinimas, komplektacija: APD_DKT[l] } }, kainosLygis: l,
        kaina: { eur: KN.eur[l - 1], vienetas: 'vnt', tipas: 'prielaida', pastaba: 'Preliminari kaina (durys su montavimu). Kodai: ' + KN.kodai[l - 1] + (koef[l - 1] === 1 ? '' : '×' + koef[l - 1]), sudetis: [{ kodas: KN.kodai[l - 1], koef: koef[l - 1] }] },
        saltinis, ispejimai: ['kaina-prielaida'],
        vizualas: { gen: 'doors', spalva: col, pbr: null, modelis: null, parametrai: { kind: 'exterior', material: st, glazing: 0, color: col, style: st, w: e.durys.w, h: e.durys.h, lygis: l } },
        stiliai: [], taikymas: { objektas: 'durys', laukai: { type, color: col } },
      });
    }));
  } else {
    const [grp, kodas, fl] = DKT[e.id];
    const KN = kainaOf(e, kodas), koef = KN.koef; e.__kn = KN;
    const mm = MATM[e.id] || e.modelis.matmenys_m.map((x) => Math.round(x * 100)), pav = (KOMPL[e.id] || [0, e.pavadinimas])[1];
    data.daiktai.push(Object.assign({ id: e.id, pav, tipas: e.tipas, grp, w: mm[0], d: mm[1], h: mm[2], kodai: KN.kodai, koef, eur: KN.eur, v: e.variantai.map(VAR) }, fl || {}, e.pastaba ? { pastaba: e.pastaba } : {}));
    e.variantai.forEach((v, vi) => [1, 2, 3].forEach((l) => {
      const cat = 'fable-' + e.id + '-' + l;
      out.iranga.push({
        id: 'PF-IRA-' + h8(cat + '|' + vi), kategorija: 'iranga', tipas: pav, gamintojas: null, serija: null, pavadinimas: pav + ' – ' + v.pavadinimas.toLowerCase() + ' (' + LYG[l] + ')',
        matmenys: { raw: mm[0] * 10 + '×' + mm[1] * 10 + '×' + mm[2] * 10, mm: [mm[0] * 10, mm[1] * 10] },
        variantai: { parametrai: Object.assign({ cat, spalva: v.pavadinimas, komplektacija: APD_DKT[l] }, e.pastaba ? { pastaba: e.pastaba } : {}) }, kainosLygis: l,
        kaina: { eur: KN.eur[l - 1], vienetas: 'vnt', tipas: 'prielaida', pastaba: 'Preliminari kaina (įranga ir montavimas). Kodai: ' + KN.kodai[l - 1] + (koef[l - 1] === 1 ? '' : '×' + koef[l - 1]), sudetis: [{ kodas: KN.kodai[l - 1], koef: koef[l - 1] }] },
        saltinis, ispejimai: ['kaina-prielaida'],
        vizualas: { gen: 'fable', spalva: v.spalva.toLowerCase(), pbr: null, modelis: null, parametrai: Object.assign({ cat, lygis: l, w: mm[0], d: mm[1], h: mm[2] }, v.spalva2 ? { spalva2: v.spalva2.toLowerCase() } : {}) },
        stiliai: [], taikymas: { objektas: 'daiktas', laukai: { cat, color: v.spalva.toLowerCase() } },
      });
    }));
  }
});

const KATD = path.join(R, 'app/data/katalogas');
/* failų dydis: tušti (null / []) neprivalomi laukai nerašomi – schema jų nereikalauja, katalogo kodas juos skaito su numatytomis reikšmėmis */
const plonas = (r) => { const o = {}; Object.keys(r).forEach((k) => { let v = r[k]; if (v === null || (Array.isArray(v) && !v.length)) return; if (k === 'vizualas' || k === 'saltinis') { const q = {}; Object.keys(v).forEach((x) => { if (v[x] !== null) q[x] = v[x]; }); v = q; } o[k] = v; }); return o; };
Object.keys(out).forEach((k) => { out[k] = out[k].map(plonas); fs.writeFileSync(path.join(KATD, 'fable-' + k + '.json'), JSON.stringify({ versija: 1, kategorija: k, irasai: out[k] })); });
fs.writeFileSync(path.join(KATD, 'fable-indeksas.json'), JSON.stringify({ versija: 1, pastaba: 'FABLE „Viskas namuose“ – sugeneruota tools/fable-gen.js; kainos preliminarios', failai: Object.keys(out).map((k) => ({ failas: 'fable-' + k + '.json', kategorija: k, irasai: out[k].length })) }, null, 1));
fs.writeFileSync(path.join(R, 'app/js/fable-data.js'), '/* [FABLE] SUGENERUOTA: node tools/fable-gen.js (šaltinis tools/fable-saltinis.json). Ranka neredaguoti. */\n(function () { const N = (window.N = window.N || {}); N.FableData = ' + JSON.stringify(data) + '; })();\n');

/* ---------- docs/VISKAS-NAMUOSE.md ---------- */
const VN = { m2: '€/m²', vnt: '€/vnt.', kW: '€/kW' };
/* kitų sričių įgyvendinimai pagal šį sąrašą (docs/komanda/{apdaila,aplinka,isore,interjeras}.md) */
const SK = { 'baseinas-lauko': 'sk-baseinas', pergola: 'sk-pergola', 'lauko-virtuve': 'sk-virtuve', 'ev-ikrovimo-stotele': 'sk-ev', 'kubilas-lauko': 'sk-kubilas', lauzaviete: 'sk-lauzaviete', siltnamis: 'sk-siltnamis', 'zaidimu-aikstele': 'sk-aikstele', 'robotas-vejapjove': 'sk-robotas' };
const ISORE = ['garazo-vartai', 'saules-elektrine', 'silumos-siurblys', 'kondicionierius', 'apsauga-kameros'];
const IK = ['sauna-suomiska', 'sauna-infraraudonuju', 'pirtis-garine', 'spa-sukurine-vonia', 'baseinas-vidaus', 'zidinys-malkinis', 'zidinys-dujinis', 'zidinys-bio', 'zidinys-elektrinis', 'krosnele-malkine', 'namu-kinas', 'sporto-sale', 'biliardo-stalas', 'vyno-kambarys', 'kondicionierius', 'dulkiu-siurblys-centrinis', 'vandens-filtras', 'ismanieji-namai'];
const kitur = (e) => [e.medziaga && KK[e.id] ? 'APDAILA: N.MAT fb-' + e.id + '-… (medžiagų sąraše)' : '', e.id === 'grindys-terasine-lenta' ? 'APLINKA: out-deck-fb…' : '', SK[e.id] ? 'APLINKA: ' + SK[e.id] + ' (sklype)' : '', ISORE.includes(e.id) ? 'IŠORĖ: ant namo (N.IsoreFable)' : '', IK.includes(e.id) ? 'INTERJERAS: baldų katalogas N.IK (ik-…)' : '', e.esama ? 'iki FABLE: ' + e.esama : ''].filter(Boolean).join('; ') || '–';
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
const NERA = [ ['Langai ir durys', 'Stoglangiai', 'Šviesos tuneliai (švieslangiai)', 'IŠORĖ'],
  ['Inžinerija', 'Vanduo', 'Vandens gręžinys', 'APLINKA'], ['Inžinerija', 'Energija', 'Saulės elektrinė ant stogo (moduliai pagal stogo plokštumą)', 'IŠORĖ'],
  ['Inžinerija', 'Automatika', 'Kiemo vartų automatika (stumdomi, varstomi vartai)', 'FABLE'], ['Inžinerija', 'Šildymas', 'Šildomos lauko dangos, sniego tirpdymas', 'APLINKA'], ['Inžinerija', 'Klimatas', 'Sausintuvas, centrinis kondicionavimas', 'FABLE'],
  ['Pramogos', 'Žaidimų kambarys', 'Boulingo takelis, pokerio stalas', 'FABLE'], ['Pramogos', 'Muzika', 'Muzikos kambarys, garso izoliacija, įrašų studija', 'INTERJERAS'], ['Pramogos', 'Biblioteka', 'Biblioteka su kopėčiomis', 'INTERJERAS'],
  ['Lauko erdvės', 'Sportas', 'Lauko treniruokliai', 'APLINKA'], ['Lauko erdvės', 'Vanduo', 'Maudymosi tvenkinys, upelis, kriokliai', 'APLINKA'], ['Lauko erdvės', 'Ūkis', 'Kompostinė', 'APLINKA'], ['Lauko erdvės', 'Gyvūnai', 'Vištidė, bičių aviliai', 'APLINKA'],
  ['Saugumas', 'Priešgaisrinė', 'Sprinkleriai, dūmų šalinimas', 'FABLE'], ['Saugumas', 'Saugykla', 'Saugus kambarys, slėptuvė', 'FABLE'], ['Pagalbinės patalpos', 'Garažas', 'Dviračių laikikliai', 'FABLE'], ['Pagalbinės patalpos', 'Sandėlis', 'Sandėliuko lentynos, rūsys, šaltasis sandėlis', 'INTERJERAS'],
  ['Prieinamumas', 'Judėjimas', 'Laiptų keltuvas (neįgaliesiems)', 'P'],
];
const yra = src.irasai.length;
const L = ['# Viskas namuose', '',
  'Bendras visų sesijų sąrašas: kategorija → tipas → variantai. Savininko reikalavimas – limito nėra: viskas, kas būna namuose, turi atsirasti produkte.', '',
  'Būsena: **yra** – kataloge, ≥ 5 variantai, kaina, matosi 3D (tikrina `node tests/fable-viskas.js`); **iš dalies** – trūksta variantų, kainos ar 3D; **nėra** – programoje dar nėra.',
  'Kainos – preliminarios (rinkos orientyras su darbais, 2026 m. gruodis); 3 lygiai: ekonominė / optimali / premium. Stulpelis „Taip pat programoje“ – kitų sričių įgyvendinimai pagal šį sąrašą ir kas buvo iki FABLE.',
  'Kainyno kodas: „(K)“ – KAINOS sesijos įkainota pozicija `NAM-…-E/O/P` (`data/informatoriai/viskas-namuose.js`, sąmatoje su rinkos +10 %); kitur – esamas kainyno kodas × daugiklis iš orientacinės kainos (laukia K įkainojimo).',
  'Sritys pasiima savo „nėra“ ir „iš dalies“ eilutes; naujas eilutes prideda į `tools/fable-saltinis.json` (FABLE) arba rašo prašymą `docs/komanda/fable.md`.', '',
  '<!-- SUGENERUOTA: node tools/fable-gen.js – ranka neredaguoti -->', ''];
let kat = null;
const katEile = [...new Set(src.irasai.map((e) => e.kategorija))];
src.irasai.slice().sort((x, y) => katEile.indexOf(x.kategorija) - katEile.indexOf(y.kategorija)).forEach((e) => {
  if (e.kategorija !== kat) { kat = e.kategorija; L.push('', '## ' + kat, '', '| Tipas | Pavadinimas | Katalogo id | Variantai | Kaina (ekon. / vid. / prem.), preliminari | Kainyno kodas | Taip pat programoje (kitos sritys, iki FABLE) | Būsena |', '|---|---|---|---|---|---|---|---|'); }
  const kn = e.__kn, kd = kn.K ? kn.kodai[0].replace(/-E$/, '') + '-E/O/P' + (kn.koef.every((x) => x === 1) ? '' : ' × ' + (new Set(kn.koef).size === 1 ? kn.koef[0] : kn.koef.join(' / '))) + ' (K)' : kn.kodai[0] + ' × daugiklis';
  L.push(`| ${e.tipas} | ${(KOMPL[e.id] || [0, e.pavadinimas])[1]} | \`${e.id}\` | ${e.variantai.map((v) => v.pavadinimas).join(', ')} | ${kn.eur.join(' / ')} ${e.medziaga ? '€/m²' : '€/vnt.'} | ${kd} | ${kitur(e)} | yra |`);
});
L.push('', '## Kitų sričių katalogai (buvo programoje iki FABLE)', '', '| Kategorija | Tipas | Pavadinimas | Katalogo id | Variantų | Būsena |', '|---|---|---|---|---|---|');
KITI.forEach(([ka, tp, pv, f, re]) => {
  const d = JSON.parse(fs.readFileSync(path.join(KATD, f + '-variantai.json'), 'utf8')), rx = new RegExp(re, 'i');
  const n = d.irasai.filter((r) => rx.test(r.pavadinimas + ' ' + r.tipas) && r.kaina && r.kaina.eur != null).length;
  L.push(`| ${ka} | ${tp} | ${pv} | \`kat:${f}/${re.split('|').join(',')}\` | ${n} | ${n >= 5 ? 'yra' : n ? 'iš dalies' : 'nėra'} |`);
});
/* ---------- Koordinatoriaus pradžios sąrašas (2026-12-21 13:31): kiekviena pozicija ieškoma kataloguose automatiškai ----------
   'Pavadinimas=paieškos šaknis (be diakritikų, regex)'. yra – tos srities kataloge ≥ 5 variantai su kaina; iš dalies – 1–4 variantai, kita katalogo
   kategorija arba tik programos duomenyse (app/js); nėra – niekur nerasta. */
const SAR = [
  ['Grindys', 'grindys|fable-grindys', 'Epoksidinės vienspalvės=epoksidin.*vienspalv; Epoksidinės metalizuotos=metalizuot; Epoksidinės su dribsniais=dribsni; Epoksidinės 3D (su piešiniu)=epoksid.*3d; Mikrocementas=mikrocement; Poliruotas betonas=poliruotas beton; Teracas=terac|terrazzo; Parketas – eglutė=eglut; Parketas – prancūziška eglutė=prancuz|chevron; Parketlentės=parketlent; Parketo mozaika=parket.*mozaik; Meniškas parketas=menisk|rumu parket; Masyvo lentos=masyv; Laminatas=laminat; Vinilas SPC / LVT=vinil|spc|lvt; Linoleumas=linoleum; Kamštis=kamst; Bambukas=bambuk; Keraminės plytelės=keramik|plytel; Akmens masė=akmens mas; Klinkerio plytelės=klinker; Mozaika=mozaik; Marmuras=marmur; Granitas=granit; Travertinas=travertin; Kiliminė danga=kilimin; Guminė sporto danga=gumin; Terasinės lentos WPC=wpc; Terasinės lentos – maumedis=maumed; Terasinės lentos – termomediena=termo; Pakeliamos grindys=pakeliam'],
  ['Sienos', 'sienos|fable-sienos', 'Dažai matiniai=dazai; Dažai plaunami=plaunam; Dažai magnetiniai=magnetin; Lentos (kreidiniai) dažai=kreidin; Tapetai fliz.=tapet; Tapetai tekstiliniai=tekstilin; Fototapetai=fototapet; Venecijietiškas tinkas=venecij; Travertino tinkas=travertin; Betono imitacija=betono imitac|betono efekt; Sienų plytelės=plytel; Klinkeris ir sendintos plytos=klinker|plyt.* apdail|senovin; Akmuo=akmuo|akmens|skalun; Medinės lamelės (lentjuostės)=lentjuost|lamel; Dailylentės=dailylent; 3D gipso plokštės=3d gips; Akustinės plokštės=akustin; Veidrodinė siena=veidrodin; Stiklo blokeliai=stiklo blok; Samanų siena=saman; Minkštos sienos=minkst; Nišos=nisa|nisos; Karnizai ir moldingai=karniz|molding; Grindjuostės=grindjuost'],
  ['Lubos', 'lubos|fable-lubos|fable-iranga', 'Gipso kartono lygios=gipso karton|gk ; Daugiapakopės=daugiapakop|pakop; Su LED nišomis=led nis|nisa; Įtempiamos matinės=itempiam.*matin; Įtempiamos blizgios=itempiam.*blizg; Įtempiamos šviečiančios=svieciant|sviesos lub|zvaigzdet; Medinės lubos=medin|dailylent; Dekoratyvinės ir atviros sijos=sijos|sija; Kasetinės=kasetin; Lamelės (lentjuostės)=lentjuos|lamel; Betoninės loft=beton; Skliautai=skliaut; Lubų rozetės=lubu rozet'],
  ['Langai', 'langai', 'PVC langai=pvc; Mediniai langai=medin; Aliuminio langai=aliumin; Arkiniai=arkin; Apvalūs=apval; Trikampiai=trikamp; Panoraminiai=panoramin; Kampiniai=kampin; Stoglangiai=stoglang; Švieslangiai=svieslang; Stumdomos HS sistemos=hst|stumdom; Sulankstomos sistemos=sulankstom|harmonik; Prancūziški balkonai=prancuzisk; Langinės=langin@fable-iranga; Žaliuzės=zaliuz@fable-iranga|dekoras; Roletai=rolet@fable-iranga|dekoras; Išorinės žaliuzės=isorin.*zaliuz|fasadin.*zaliuz@fable-iranga; Tinkleliai=tinklel; Palangės=palang'],
  ['Durys', 'durys|fable-durys|fable-iranga', 'Lauko durys=lauko; Vidaus varstomos=vidaus; Stumdomos durys=stumdom; Paslėptos durys=paslept|slapt; Sulankstomos durys=sulankstom; Stiklinės durys=stiklin; Šarvuotos durys=sarvuot|sarvo; Garažo vartai segmentiniai=segmentin|garazo vart; Garažo vartai dvivėriai=dviveriai garaz|garaz.*dviver; Rankenos=ranken; Išmanios spynos=isman.*spyn|spyna; Domofonas=domofon'],
  ['Laiptai', 'laiptai|laiptu-priedai|turekliai|fable-iranga', 'Tiesūs=ties; L formos=l formos; U formos=u formos; Sraigtiniai=sraigtin; Konsoliniai=konsolin; Su pakopų apšvietimu=pakop.*apsviet|led pakop; Turėklai – stiklas=stikl; Turėklai – metalas=metal|stryp; Turėklai – medis=medin|balustr; Turėklai – lynai=lynai|lynu |trosai; Liftas=liftas; Kopėčios į palėpę=kopec'],
  ['Virtuvė', 'virtuves|virtuves-priedai|baldai|fable-iranga', 'Fasadai=fasad|virtuv; Stalviršis – kvarcas=kvarc; Stalviršis – granitas=granit; Stalviršis – medis=stalvirs.*(azuol|medzio|medis)|medzio masyvo stalvirs; Stalviršis – HPL=hpl|laminuot; Stalviršis – nerūdijantis plienas=nerudijan; Stalviršis – betonas=beton; Sala=sala|su sala; Baras=baras|baro; Orkaitė=orkait; Indukcinė kaitlentė=indukcin; Dujinė kaitlentė=dujin.*kaitlent; Gartraukis=gartrauk; Šaldytuvas=saldytuv; Vyno šaldytuvas=vyno; Indaplovė=indaplov; Įmontuojamas kavos aparatas=kavos apar; Plautuvės=plautuv; Maišytuvai=maisytuv; Sienelė (virtuvės skydas)=sienel|stiklo plokst@fable-sienos|virtuves; Sandėliukas=sandeliuk'],
  ['Vonia', 'vonios|vonios-priedai|fable-iranga', 'Vonia įmontuojama=vonia; Vonia laisvai stovinti=laisvai pastatom|laisvai stov; Sūkurinė vonia=sukurin; Dušo kabina=dus; Walk-in dušas=walk|be padeklo; Lietaus galva=lietaus galv; Pakabinamas klozetas=pakabinamas unitaz; Bidė=bide; Išmanus klozetas=ismanus klozet|ismanusis unitaz; Praustuvai=praustuv; Veidrodžiai su LED=veidrod; Rankšluosčių džiovintuvai=dziovintuv|gyvatuk; Sauna suomiška=suomisk; Sauna infraraudonųjų=infraraudon; Garų pirtis=garin; SPA=spa |spa$|sukurin|kubil; Skalbykla=skalb'],
  ['Baldai', 'baldai', 'Sofos=sofa; Foteliai=fotel; Staliukai=staliuk; TV baldai=tv ; Lentynos=lentyn; Lovos=lova; Spintos=spinta; Drabužinių sistemos=drabuzin|pax; Vaikų (dviaukštės lovos)=dviaukst|vaik; Biuro baldai=darbo stal|biuro; Valgomojo baldai=valgom; Prieškambario baldai=prieskambar|batu|kabykl; Lauko baldai=lauko'],
  ['Židiniai', 'fable-iranga|baldai', 'Malkinis=zidinys.*malkin|malkinis zidin; Dujinis=dujinis zidin; Elektrinis=elektrinis zidin; Bio=biozidin; Krosnis / krosnelė=krosn'],
  ['Šviestuvai', 'sviestuvai', 'Lubiniai=lubin|plafon; Pakabinami=pakabin; Sieniniai=sienin|bra; Toršerai=torser; Įleidžiami=ileidziam|taskin; Bėgelių ir magnetinės sistemos=begel|magnetin@sviestuvai|fable-iranga; LED juostos=led juost@sviestuvai|fable-iranga; Liustros=liustr|sietyn@sviestuvai|fable-iranga; Lauko šviestuvai=lauko; Jungikliai ir rozetės=jungikl|rozet|kistukin'],
  ['Dekoras', 'baldai|dekoras|fable-iranga', 'Užuolaidos=uzuolaid; Kilimai=kilim; Paveikslai=paveiksl; Veidrodžiai=veidrod; Augalai=augal; Akvariumas=akvarium; Knygos=knygos ir|knygu rinkin; Vazos=vaza|vazos'],
  ['Inžinerija', 'fable-iranga', 'Šilumos siurblys oras–vanduo=silumos siurbl; Šilumos siurblys geoterminis=geotermin; Dujinis katilas=dujinis.*katil; Kieto kuro katilas=kieto kuro|granuliu katil|granulinis; Grindinis šildymas=grindinis sildym; Radiatoriai=radiator; Grindiniai konvektoriai=konvektor; Rekuperatorius=rekuperator; Kondicionieriai=kondicion; Saulės elektrinė su baterija=saules elektrin; Energijos kaupiklis=kaupikl; Saulės kolektoriai=kolektor; Vandens filtrai=filtr; Nuotekų valymas=nuotek; Lietaus vandens surinkimas=lietaus vand; Elektromobilio stotelė=elektromobil; Generatorius=generator; Vėjo jėgainė=vejo; Išmanus namas=ismani; Signalizacija ir kameros=signalizac|kamer; Centrinis dulkių siurblys=dulkiu siurbl; Garso sistema=garso sistem|kolonel|garsiakalb'],
  ['Specialios patalpos', 'fable-iranga|baldai', 'Sporto salė=sporto sal; Namų kinas=kino; Vyno rūsys=vyno; Biliardo kambarys=biliard; Žaidimų kambarys=stalo futbol|stalo tenis|smigin|zaidimu automat; Dirbtuvės=dirbtuv; Katilinė=katil; Drabužinė=drabuzin|pax; Biuras=darbo stal|biuro; Vaikų žaidimų kambarys=zaisl|vaiku; Vidaus baseinas=vidaus basein; Žiemos sodas=ziemos sod; Seifas=seif; Slaptas kambarys=slapt; Garažo lentynos=garaz.*lentyn|padangu; Automobilio keltuvas=keltuv; Antresolė=antresol; Namų baras=namu baras'],
  ['Išorė – fasadai', 'fasadai|fable-fasadai', 'Fasadas – tinkas=tink; Fasadas – klinkeris=klinker; Fasadas – mediena=medin|dailylent|medzio; Fasadas – fibrocementas=fibrocement; Fasadas – skarda=skard; Fasadas – akmuo=akmuo|akmens; Fasadas – HPL=hpl; Žalias fasadas=zalias fasad|vertikalus sod'],
  ['Išorė – stogai', 'stogai|fable-stogai', 'Stogas – čerpės=cerp; Stogas – klasikinė skarda=profiliuot|plienin.*cerp; Stogas – falcinė skarda=klotin|falc|stacios; Stogas – bituminės=bitumin; Stogas – šiferis=sifer; Stogas – nendrės=nendr; Žalias stogas=zalias stog|apzeldint; Plokščias stogas su terasa=plokscias|eksploatuojam; Lietaus sistema=lietvamzd|latak; Kaminai=kamin; Stogo langai=stoglang|stogo lang'],
  ['Išorė – kita', 'fable-iranga|aplinka', 'Balkonai=balkon; Terasos=teras; Pergolės=pergol; Stoginės automobiliui=stogin; Markizės=markiz; Erkeriai=erker'],
  ['Sklypas', 'aplinka|fable-iranga|fable-lauko-dangos', 'Tvora segmentinė=tvora.*segment|segmentin.*tvor; Tvora medinė=tvora.*medin|medin.*tvor; Tvora mūro=tvora.*mur|murin.*tvor|muryta tvor; Tvora – gabionai=tvora.*gabion; Gyvatvorė=gyvatvor; Vartai stumdomi=vartai.*stumdom|stumdom.*vart; Vartai automatiniai=automatin; Takai – trinkelės=trinkel; Takai – asfaltas=asfalt; Takai – žvyras=zvyr|skald; Guminė aikštelių danga=gumin; Atraminės sienutės=atramin; Veja=veja |veja$|vejos; Gėlynai=gelyn; Pakeltos lysvės=lysv; Šiltnamis=siltnam; Tvenkinys=tvenkin; Fontanas=fontan; Baseinas=lauko basein; Kubilas=kubil; Lauko pirtis=pirtis-statin|lauko pirt; Pavėsinė=pavesin|pergol; Lauko virtuvė ir grilis=lauko virtuv|gril; Laužavietė=lauzaviet; Vaikų aikštelė=zaidimu aikstel; Sūpynės=supyn; Batutas=batut; Smėlio dėžė=smelio dez; Sporto aikštelė=sporto aikstel|krepsin; Šuns voljeras=voljer|suns; Malkinė=malkin[e ]; Sandėliukas=sandeliuk; Apšvietimas=lauko sviestuv|apsviet|lauko@sviestuvai|aplinka; Laistymo sistema=laistym; Robotas vejapjovė=vejapjov; Pašto dėžutė=pasto dez; Dviračių stoginė=dviraci; Šulinys=sulin|grezin'],
  ['Prieinamumas', 'fable-iranga', 'Pandusai=pandus; Platesnės durys=platesn.*dur|neigal; Turėklai vonioje=ranktur|turekl.*vonio'],
];
const nrm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const KATF = {};
fs.readdirSync(KATD).filter((f) => /-variantai\.json$/.test(f) || /^fable-(grindys|sienos|lubos|fasadai|stogai|lauko-dangos|durys|iranga)\.json$/.test(f)).forEach((f) => { KATF[f.replace(/-variantai\.json$|\.json$/g, '')] = JSON.parse(fs.readFileSync(path.join(KATD, f), 'utf8')).irasai.filter((r) => r.kaina && r.kaina.eur != null).map((r) => nrm(r.pavadinimas + ' ' + r.tipas)); });
const JSD = path.join(R, 'app/js');
const JSC = nrm(fs.readdirSync(JSD).filter((f) => /\.js$/.test(f) && !/^(view3d|i18n|fable-|variantai-|ik-data-|prices|schedule|norms|glossary|reglament)/.test(f)).map((f) => { const t = fs.readFileSync(path.join(JSD, f), 'utf8'); return t.length > 3e6 ? '' : t; }).join('\n'));
let sarN = 0;
L.push('', '## Koordinatoriaus pradžios sąrašas – kas jau yra programoje (automatinė paieška)', '',
  'Kiekviena pozicija ieškoma pagal žodžio šaknį: **yra** – tos srities kataloge ≥ 5 variantai su kaina (tikrina testas); **iš dalies** – kataloge 1–4 variantai, rasta tik kitos srities kataloge arba tik programos duomenyse (baldų paletė, medžiagos, skydeliai – be ≥ 5 katalogo variantų su kaina); **nėra** – nerasta niekur. Paieška automatinė – „iš dalies“ eilutes sritys turi patikslinti.');
SAR.forEach(([ka, failai, txt]) => {
  L.push('', '### ' + ka, '', '| Pozicija | Katalogo id | Rasta | Būsena |', '|---|---|---|---|');
  const fr0 = new RegExp('^(' + failai + ')$');
  txt.split(';').map((x) => x.trim()).filter(Boolean).forEach((x) => {
    const i = x.lastIndexOf('='), pav = x.slice(0, i).trim(), st0 = x.slice(i + 1).trim(), ja = st0.indexOf('@'), st = ja >= 0 ? st0.slice(0, ja) : st0, fr = ja >= 0 ? new RegExp('^(' + st0.slice(ja + 1) + ')$') : fr0, rx = new RegExp(st);
    const cnt = Object.keys(KATF).map((f) => [f, KATF[f].filter((t) => rx.test(t)).length]).filter((q) => q[1] > 0).sort((a2, b2) => b2[1] - a2[1]);
    const sava = cnt.filter((q) => fr.test(q[0])), kita = cnt.filter((q) => !fr.test(q[0]));
    let id = '', rasta, bus;
    if (sava.length && sava[0][1] >= 5) { id = '`kat:' + sava[0][0] + '/' + st.split('|').join(',') + '`'; rasta = sava.map((q) => q[0] + ' ' + q[1]).join(', '); bus = 'yra'; }
    else if (sava.length) { rasta = 'kataloge tik ' + sava.map((q) => q[0] + ' ' + q[1]).join(', '); bus = 'iš dalies'; }
    else if (kita.length) { rasta = 'kitos srities kataloge: ' + kita.slice(0, 2).map((q) => q[0] + ' ' + q[1]).join(', '); bus = 'iš dalies'; }
    else if (rx.test(JSC)) { rasta = 'programos duomenyse (ne kataloge)'; bus = 'iš dalies'; }
    else { rasta = '–'; bus = 'nėra'; }
    L.push(`| ${pav} | ${id || '–'} | ${rasta} | ${bus} |`); sarN++;
  });
});
L.push('', '## Dar nėra', '', '| Kategorija | Tipas | Pavadinimas | Kam siūloma | Būsena |', '|---|---|---|---|---|');
NERA.forEach(([ka, tp, pv, kam]) => L.push(`| ${ka} | ${tp} | ${pv} | ${kam} | nėra |`));
/* kitų sričių ranka rašyti skyriai (pvz. P „## Architektūra“) – išsaugomi: viskas nuo žymos KITU-SRICIU iki failo galo */
const MDF = path.join(R, 'docs/VISKAS-NAMUOSE.md'), ZYMA = '<!-- KITU-SRICIU-SKYRIAI: žemiau – kitų sričių ranka pildomi skyriai; tools/fable-gen.js jų nekeičia -->';
let kitu = '';
if (fs.existsSync(MDF)) { const sen = fs.readFileSync(MDF, 'utf8'); const iz = sen.indexOf(ZYMA); if (iz >= 0) kitu = sen.slice(iz + ZYMA.length).replace(/^\n+/, ''); else { const ia = sen.indexOf('\n## Architektūra'); if (ia >= 0) kitu = sen.slice(ia + 1); }
  const id2 = kitu.indexOf('\n## Dar nėra'); if (id2 >= 0) kitu = kitu.slice(0, id2); } // „Dar nėra“ – generuojamas skyrius
fs.writeFileSync(MDF, L.join('\n') + '\n\n' + ZYMA + '\n\n' + kitu.replace(/\n+$/, '') + '\n');
console.log(`FABLE gen: paviršių tipų ${data.pavirsiai.length}, daiktų tipų ${data.daiktai.length}, durų tipų ${data.durys.length}; katalogo įrašų: ` + Object.keys(out).map((k) => k + ' ' + out[k].length).join(', ') + `; sąraše ${yra + KITI.length + NERA.length + sarN} eilučių`);
