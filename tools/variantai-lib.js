/* VARIANTAI: katalogo importo biblioteka (be priklausomybių). Naudoja tools/variantai-import.js ir tests/variantai-*.js.
   Informatorių CSV → data/katalogas/<kategorija>.json pagal data/katalogas/schema.json.
   Kainų niekada negalvojame: nėra kainos šaltinyje → kaina.tipas = 'nera' ir įspėjimas. Kainos senesnės nei 90 d. – 'kaina-sena'. */
'use strict';
const crypto = require('crypto');

const STALE_DAYS = 90;
const KATEGORIJOS = ['langai', 'durys', 'stogai', 'fasadai', 'grindys', 'sienos', 'lubos', 'laiptai', 'turekliai', 'virtuves', 'vonios', 'sviestuvai', 'baldai', 'aplinka', 'dekoras', 'medziagos', 'langu-priedai', 'laiptu-priedai', 'vonios-priedai', 'virtuves-priedai', 'iranga', 'inzinerija', 'kiemas', 'sildymas'];
const PREFIKSAS = { langai: 'LNG', durys: 'DUR', stogai: 'STG', fasadai: 'FSD', grindys: 'GRN', sienos: 'SIE', lubos: 'LUB', laiptai: 'LPT', turekliai: 'TRK', virtuves: 'VRT', vonios: 'VON', sviestuvai: 'SVS', baldai: 'BLD', aplinka: 'APL', dekoras: 'DEK', medziagos: 'MED', 'langu-priedai': 'LNP', 'laiptu-priedai': 'LPP', 'vonios-priedai': 'VNP', 'virtuves-priedai': 'VRP', iranga: 'IRA', inzinerija: 'INZ', kiemas: 'KIE', sildymas: 'SLD' };
/* KatGfx generatorius kiekvienai kategorijai (app/js/katgfx/*.js) */
const GEN = { langai: 'windows', durys: 'doors', stogai: 'roofing', fasadai: 'medziaga', grindys: 'floor', sienos: 'paint', lubos: 'paint', laiptai: 'stairs', turekliai: 'railings', virtuves: 'furniture', vonios: 'sanitary', sviestuvai: 'lights', baldai: 'furniture', aplinka: 'garden', dekoras: 'textile', medziagos: 'medziaga', 'langu-priedai': 'windows', 'laiptu-priedai': 'stairs', 'vonios-priedai': 'sanitary', 'virtuves-priedai': 'furniture', iranga: 'furniture', inzinerija: 'medziaga', kiemas: 'garden', sildymas: 'furniture' };

/* ---------- CSV (RFC 4180: kabutės, "" – kabutė, BOM) ---------- */
function parseCsv(text, delim) {
  text = String(text).replace(/^\uFEFF/, '');
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = []; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.length > 1 || (r[0] || '').trim() !== '');
}
function detectDelim(text) {
  const first = String(text).replace(/^\uFEFF/, '').split(/\r?\n/)[0] || '';
  return (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',';
}
/* CSV → [{antraštė: reikšmė, _eil: n}] (n – eilutės numeris faile, antraštė = 1) */
function csvObjects(text) {
  const rows = parseCsv(text, detectDelim(text));
  if (!rows.length) return { cols: [], rows: [] };
  const cols = rows[0].map((s) => s.trim());
  return { cols, rows: rows.slice(1).map((r, i) => { const o = { _eil: i + 2, _ilgis: r.length }; cols.forEach((c, k) => (o[c] = (r[k] || '').trim())); return o; }) };
}

/* ---------- laukų skaitytuvai ---------- */
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ė/g, 'e').replace(/\s+/g, ' ').trim();
function parseNum(s) {
  if (s == null) return null;
  const t = String(s).replace(/\s/g, '').replace(/€/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return +t;
}
function parseDate(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return { data: null, neaiski: /\d{4}/.test(String(s || '')) };
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (isNaN(d) || d.getUTCMonth() !== +m[2] - 1) return { data: null, neaiski: true };
  return { data: m[0], neaiski: String(s).trim() !== m[0] };
}
function daysBetween(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
/* „1200×1500×82“, „600x1200“, „9 (vienas matmuo…)“ → {mm:[…], raw} (skaičiai kaip šaltinyje, be ašių spėjimo) */
function parseDims(raw) {
  raw = String(raw || '').trim();
  if (!raw) return null;
  const nums = (raw.match(/\d+(?:[.,]\d+)?(?:\s*[×x*]\s*\d+(?:[.,]\d+)?){0,2}/) || [''])[0].split(/[×x*]/).map((s) => parseNum(s)).filter((n) => n != null && n > 0);
  const o = { raw };
  if (nums.length) o.mm = nums.slice(0, 3);
  return o;
}
function parseUnit(s) {
  s = String(s || '');
  const m = s.match(/€\s*\/\s*(2 vnt\.? ?komplekt\w*|komplekt\w*|kompl\.?|m²|m2|vnt\.?|pak\.?|m\b|l\b)/i) || s.match(/EUR\s*\/\s*(vnt|m2|m²|kompl|m|l|kg|t|pak)/i);
  if (!m) return { vienetas: null, pastaba: s || null };
  let u = m[1].toLowerCase();
  if (/^2 vnt/.test(u)) u = 'kompl. (2 vnt.)'; else if (/^komplekt|^kompl/.test(u)) u = 'kompl.'; else if (u === 'm2') u = 'm²'; else if (/^vnt/.test(u)) u = 'vnt.'; else if (/^pak/.test(u)) u = 'pak.';
  return { vienetas: u, pastaba: s.replace(/^\s*€\/[^(]*\(?/, '').replace(/\)\s*$/, '').trim() || null };
}
function host(url) { const m = String(url || '').match(/^https?:\/\/(?:www\.)?([^/]+)/i); return m ? m[1].toLowerCase() : null; }

/* LT spalvų žodžiai → HEX (tik vizualizacijai; ne šaltinio duomuo) */
const SPALVOS = [['balta', '#f2f1ed'], ['baltas', '#f2f1ed'], ['juoda', '#232323'], ['juodas', '#232323'], ['antracit', '#3a3d41'], ['pilka', '#8d8f91'], ['pilkas', '#8d8f91'], ['sidabr', '#bfc1c4'], ['grafit', '#46484b'], ['smėl', '#d9c9a3'], ['smel', '#d9c9a3'], ['kreminė', '#eadfc4'], ['kreminis', '#eadfc4'], ['smiltin', '#cbb88e'], ['bež', '#d7c7a8'], ['šviesiai ruda', '#a88561'], ['šviesus ąžuol', '#c9a679'], ['ąžuol', '#b08a5a'], ['uosis', '#c8aa80'], ['uosio', '#c8aa80'], ['riešut', '#6d4a31'], ['tamsiai ruda', '#4b3324'], ['ruda', '#7a5636'], ['ruda', '#7a5636'], ['rudas', '#7a5636'], ['pušis', '#d6b273'], ['pušies', '#d6b273'], ['bukas', '#cfa171'], ['buko', '#cfa171'], ['klevas', '#e0c9a0'], ['klevo', '#e0c9a0'], ['vyšni', '#8a4a35'], ['raud', '#a73a2f'], ['žalia', '#4f7a4a'], ['žalias', '#4f7a4a'], ['mėlyn', '#3f5f8a'], ['geltona', '#e0c040'], ['auksin', '#c8a24a'], ['nerūd', '#b7b9bb'], ['chrom', '#c9cacc'], ['bronz', '#8a6a3a'], ['varin', '#b0673e'], ['bordo', '#6e2e2a'], ['čili', '#a73a2f'], ['chili', '#a73a2f'], ['rožin', '#d3a29a'], ['rozin', '#d3a29a'], ['oranž', '#d9822b']];
/* angliški spalvų žodžiai (gaminių pavadinimuose, pvz. „Timbela H-GREY“) – tik kaip atskiri žodžiai */
const SPALVOS_EN = [['grey', '#8d8f91'], ['gray', '#8d8f91'], ['green', '#4f7a4a'], ['brown', '#7a5636'], ['black', '#232323'], ['white', '#f2f1ed'], ['red', '#a73a2f'], ['blue', '#3f5f8a']];
function spalvaHex(...tekstai) {
  const t = tekstai.join(' ').toLowerCase();
  const hex = t.match(/#[0-9a-f]{6}\b/i);
  if (hex) return hex[0].toLowerCase();
  for (const [k, h] of SPALVOS) if (t.indexOf(k) >= 0) return h;
  for (const [k, h] of SPALVOS_EN) if (new RegExp('(^|[^a-z])' + k + '($|[^a-z])').test(t)) return h;
  return null;
}

/* ---------- failo formatas pagal antraštę (importas nepriklauso nuo failo vardo – informatoriai prideda naujų failų) ----------
   A = 13 stulpelių parduotuvių lentelė (sritis;kategorija;pavadinimas;…), S = šviestuvai, M = medžiagos (grupe,medziaga,…),
   B = trinkelės / borteliai (kategorija,gamintojas,modelis,tipas,…,parduotuve,nuoroda,…). Kiti failai (darbai, šablonai, etalonai…) – ne prekės. */
function formatas(cols) {
  const c = cols.map((x) => x.trim());
  const has = (...k) => k.every((x) => c.includes(x));
  if (has('sritis', 'kategorija', 'pavadinimas', 'kaina €')) return 'A';
  if (has('sritis', 'tipas', 'potipis', 'pavadinimas', 'kaina €')) return 'S';
  if (has('grupe', 'medziaga', 'kaina_su_pvm', 'nuoroda') && !c.includes('darbas')) return 'M';
  if (has('kategorija', 'gamintojas', 'modelis', 'kaina_su_pvm', 'parduotuve', 'nuoroda')) return 'B';
  if (has('kategorija', 'tipas', 'gamintojas', 'modelis', 'medziaga', 'kaina_nuo', 'kaina_iki', 'nuoroda', 'data')) return 'P';   // šablonas stogams / fasadams / laiptams (kainos intervalas)
  return null;
}

/* ---------- eilutė → kategorija ---------- */
/* Priedai (palangės, pakopų lentos, maišytuvai, buitinė technika) – ne pats gaminys: atskiros „-priedai“ kategorijos, kad langų / laiptų / vonių / virtuvių sąraše matytųsi gaminiai */
const PRIEDAI = { langai: /palang|antgal|stiklo paketas|profilis|tunelio priedas/, laiptai: /pakop|pastog|kopec|sulankst/, vonios: /maisytuv|potinkin/, virtuves: /maisytuv|technika/ };
function klasifikuok(fmt, r) {
  const k = klasifikuok0(fmt, r);
  if (k && PRIEDAI[k.kategorija] && PRIEDAI[k.kategorija].test(norm(k.tipas))) k.kategorija = { langai: 'langu', laiptai: 'laiptu', vonios: 'vonios', virtuves: 'virtuves' }[k.kategorija] + '-priedai';
  return k;
}
const P_KATEGORIJOS = ['stogai', 'fasadai', 'laiptai', 'turekliai', 'kiemas', 'virtuves', 'vonios', 'sildymas'];
/* leidžiami `tipas` žodžiai kiekvienai šablono kategorijai (normalizuoti; nežinomas tipas – importuojamas, bet įrašomas į ataskaitą `nezinomiTipai`) */
const P_TIPAI = {
  stogai: /betonin|keramin|molio|bitumin|plieni|metalin|falc|profiliuot|skalun|membran/, fasadai: /tink|klinker|plyt|dailylent|mediena|fibrocement|kasetes|akmen|kompozit|wpc/, laiptai: /sraigt|tiesus|l formos|u formos|plaukiojan|konsolin|vedykl|modulin/, turekliai: /stikl|lyn|strypu|balust|medin|metal/,
  kiemas: /basein|kubil|spa|pirtis|pergol|siltnam|gult|dus|virtuv|terasin|trinkel|sviestuv/,
  virtuves: /komplekt|serij|fasad|durel|stalvir|sala|pusiasal|technik|maisytuv|kriauk|spintel/,
  vonios: /klozet|unitaz|praustuv|dus|vonia|bide|vonios baldai|spintel|maisytuv|dusas|santechnik/,
  sildymas: /siurbl|katil|radiator|grindin|kolektor|termostat|valdikl|kaupikl|boiler|sildytuv/,
};
/* kiemo gaminiai (baseinai, kubilai, pergolės, šiltnamiai, gultai, vejapjovės…) iš A formato lentelių: pagal kategorijos žodžius, nepriklausomai nuo srities pavadinimo */
const KIEMO_ZODZIAI = /basein|baseyn|kubil|\bspa\b|lauko pirtis|pergol|siltnam|vejapjov|robotas vejai|gult|lauko dus|kepsin|terasines lentos|terasine lenta|trinkel|lauko virtuv|sodo baldai|lauko baldai|batutas|lauko apsvietimas|vejos|laistym/;
function klasifikuok0(fmt, r) {
  if (fmt === 'P') { const k = norm(r['kategorija']); return P_KATEGORIJOS.includes(k) ? { kategorija: k, tipas: r['tipas'] } : null; }
  if (fmt === 'S') return { kategorija: 'sviestuvai', tipas: r['tipas'] };
  if (fmt === 'B') {
    const inz = /^inzinerija/.test(norm(r['kategorija'])), tp = r['tipas'] || r['kategorija'];
    if (!inz) {   // kiemo elementai (terasos, trinkelės / bortai, lauko šviestuvai, vejos ir augalai) – į `kiemas`; tvoros, vartai, atraminės sienos lieka `aplinka`
      const kt = norm(r['kategorija']);
      if (/terasos/.test(kt)) return { kategorija: 'kiemas', tipas: 'Terasinės lentos ir plytelės – ' + tp };
      if (/trinkel|bortai|borteliai/.test(kt)) return { kategorija: 'kiemas', tipas: 'Trinkelės ir bortai – ' + tp };
      if (/lauko sviestuv/.test(kt)) return { kategorija: 'kiemas', tipas: 'Lauko šviestuvai – ' + tp };
      if (/vejos|augalai/.test(kt)) return { kategorija: 'kiemas', tipas: 'Augalai ir veja – ' + tp };
    }
    return { kategorija: inz ? (/oras-vanduo|oras-oras|gruntas-vanduo|geoterm|sildymo|kolektor|termostat|katil|radiator|hibridin|kaupikl/.test(norm(tp + ' ' + r['kategorija'])) && !/rekuperat|nuotek|valymo|ziedas|septik|saules|dangtis|siurbline/.test(norm(tp)) ? 'sildymas' : 'inzinerija') : 'aplinka', tipas: tp };
  }
  if (fmt === 'M') return /stogo danga/.test(norm(r['grupe'])) ? { kategorija: 'stogai', tipas: r['grupe'] } : { kategorija: 'medziagos', tipas: r['grupe'] };
  const sr = norm(r['sritis']), k = norm(r['kategorija']);
  if (sr === 'kiemas' || ((sr === 'aplinka' || sr === 'sodas' || sr === 'lauko irenginiai') && KIEMO_ZODZIAI.test(k))) return { kategorija: 'kiemas', tipas: r['kategorija'] };
  if (sr === 'garazo vartai') return { kategorija: 'durys', tipas: r['kategorija'] };
  if (sr === 'architektura') {
    if (/turekl/.test(k)) return { kategorija: 'turekliai', tipas: r['kategorija'] };
    if (/stogine|pergol|zieman|veranda|stiklinta pavesine|sodas/.test(k)) return { kategorija: 'kiemas', tipas: r['kategorija'] };
    if (/^stogo danga|plokscio stogo danga/.test(k)) return { kategorija: 'stogai', tipas: r['kategorija'] };
    if (/^fasado siltin/.test(k)) return { kategorija: 'medziagos', tipas: r['kategorija'] };   // šilumos izoliacija – ne matomas fasado variantas
    if (/^fasado/.test(k)) return { kategorija: 'fasadai', tipas: r['kategorija'] };
    if (/^laiptai/.test(k)) return { kategorija: 'laiptai', tipas: r['kategorija'] };
    return { kategorija: 'langai', tipas: r['kategorija'] };   // stogo langai, liukai, šviesos tuneliai, panoraminiai langai ir stiklinimas
  }
  if (sr === 'iranga') return { kategorija: 'iranga', tipas: r['kategorija'] };
  if (sr === 'langai') return { kategorija: 'langai', tipas: r['kategorija'] };
  if (sr === 'durys') return { kategorija: 'durys', tipas: r['kategorija'] };
  if (sr === 'grindys') return { kategorija: 'grindys', tipas: r['kategorija'], gen: /plytel/.test(k) ? 'tiles' : 'floor' };
  if (sr === 'lubos') return { kategorija: 'lubos', tipas: r['kategorija'] };
  if (sr === 'santechnika') return { kategorija: 'vonios', tipas: r['kategorija'] };
  if (/^sienu/.test(sr)) return { kategorija: 'sienos', tipas: r['kategorija'], gen: /plytel/.test(k) ? 'tiles' : 'paint' };
  if (sr === 'virtuve') return { kategorija: 'virtuves', tipas: r['kategorija'] };
  if (sr === 'dekoras') return { kategorija: 'dekoras', tipas: r['kategorija'], gen: /kilim/.test(k) ? 'decor' : 'textile' };
  if (sr === 'baldai') {
    if (/vonios|duso|dusas/.test(k)) return { kategorija: 'vonios', tipas: r['kategorija'] };
    if (/virtuves technika/.test(k)) return { kategorija: 'virtuves', tipas: r['kategorija'] };
    return { kategorija: 'baldai', tipas: r['kategorija'] };
  }
  if (sr === 'apdaila') {
    if (/palang/.test(k)) return { kategorija: 'langai', tipas: r['kategorija'] };
    if (/balustr/.test(k)) return { kategorija: 'turekliai', tipas: r['kategorija'] };
    if (/laipt/.test(k)) return { kategorija: 'laiptai', tipas: r['kategorija'] };
    return { kategorija: 'medziagos', tipas: r['kategorija'] };
  }
  return null;
}

function gaukLaukus(fmt, r) {
  if (fmt === 'P') {
    const nuo = parseNum(r['kaina_nuo']), iki = parseNum(r['kaina_iki']), a = nuo != null ? nuo : iki, b = iki != null ? iki : nuo;
    const kaina = a == null ? '' : String(Math.round(((a + b) / 2) * 100) / 100), vnt = r['vienetas'] || '';
    const CORE = ['kategorija', 'tipas', 'gamintojas', 'modelis', 'medziaga', 'spalva', 'matmenys', 'matmenys (mm)', 'kaina_nuo', 'kaina_iki', 'vienetas', 'nuoroda', 'data', 'patikrinta', 'patikrinta (taip/ne)', 'pastaba', '_eil', '_ilgis'], param = {};
    Object.keys(r).forEach((c) => { const v = String(r[c] == null ? '' : r[c]).trim(); if (CORE.includes(c) || !v || v.length > 40) return; const n = parseNum(v); param[c.replace(/\s+/g, '_')] = n != null && /^[\d.,\s]+$/.test(v) ? n : v; });   // šablono papildomi (kategorijos) stulpeliai – faktai: galia_kw, fasadas, montavimas…
    return { param: Object.keys(param).length ? param : null, pav: [r['gamintojas'], r['modelis'], r['tipas'], r['medziaga']].filter(Boolean).join(' '), gam: r['gamintojas'], serija: r['modelis'], dim: r['matmenys'] || r['matmenys (mm)'] || '', spalva: r['spalva'], med: r['medziaga'], kaina, vienetas: /€/.test(vnt) ? vnt : (vnt ? '€/' + vnt : ''), nuoroda: r['nuoroda'], data: r['data'], pat: r['patikrinta'] || r['patikrinta (taip/ne)'], kita: [a != null && b != null && a !== b ? 'kainos intervalas ' + a + '–' + b + ' €' : '', r['pastaba']].filter(Boolean).join('; '), intervalas: a != null && b != null && a !== b ? { nuo: Math.min(a, b), iki: Math.max(a, b) } : null };
  }
  if (fmt === 'M') {
    return { pav: [r['medziaga'], r['specifikacija']].filter(Boolean).join(' '), gam: '', serija: '', dim: /\d/.test(r['specifikacija']) ? r['specifikacija'] : '', spalva: '', med: '', kaina: r['kaina_su_pvm'], vienetas: r['vienetas'], nuoroda: r['nuoroda'], data: r['data'], pat: r['patikrinta'], kita: r['pastaba'] };
  }
  if (fmt === 'B') {
    return { pav: [r['gamintojas'], r['modelis'], r['tipas'], r['matmenys_galia'], r['spalvos_variantai']].filter(Boolean).join(' '), gam: r['gamintojas'], serija: r['modelis'], dim: r['matmenys_galia'], spalva: r['spalvos_variantai'], med: '', kaina: r['kaina_su_pvm'], vienetas: r['vienetas'], nuoroda: r['nuoroda'], data: r['data'], pat: r['patikrinta'], kita: [r['lojalumo_kaina'] && 'lojalumo kaina ' + r['lojalumo_kaina'] + ' €', r['kaina_uz_m2_su_pvm'] && r['kaina_uz_m2_su_pvm'] + ' €/m²', r['pastaba']].filter(Boolean).join('; ') };
  }
  if (fmt === 'S') {
    const kita = [r['IP'] && 'IP ' + r['IP'].replace(/^IP/i, '').trim(), r['cokolis'] && 'cokolis ' + r['cokolis'], r['galia W viso (apskaičiuota)'] && r['galia W viso (apskaičiuota)'] + ' W', r['srautas lm'] && r['srautas lm'] + ' lm', r['spalvos temperatūra K'] && r['spalvos temperatūra K'] + ' K'].filter(Boolean).join('; ');
    return { pav: r['pavadinimas'], gam: r['gamintojas'], serija: r['serija'], dim: r['matmenys (mm)'], spalva: r['spalva'], med: r['medžiaga'], kaina: r['kaina €'], vienetas: r['vienetas'], nuoroda: r['nuoroda'], data: r['data'], pat: r['patikrinta (taip/ne)'], kita };
  }
  return { pav: r['pavadinimas'], gam: r['gamintojas'], serija: r['serija'], dim: r['matmenys (mm)'], spalva: r['spalva/variantai'], med: r['medžiaga'], kaina: r['kaina €'], vienetas: r['vienetas'], nuoroda: r['nuoroda'], data: r['data'], pat: r['patikrinta (taip/ne)'], kita: '' };
}

function maisa(...dalys) { return crypto.createHash('sha1').update(dalys.map((x) => norm(x)).join('|')).digest('hex').slice(0, 8); }

/* Viena eilutė → įrašas (arba null + priežastis). ctx = {now: 'YYYY-MM-DD'} */
function eilute(failas, fmt, r, ctx) {
  const kl = klasifikuok(fmt, r);
  if (!kl) return { praleista: 'nezinoma-kategorija' };
  const f = gaukLaukus(fmt, r);
  if (!f.pav || f.pav.length < 2) return { praleista: 'nera-pavadinimo' };
  const ispejimai = [];
  /* „nuoroda“ be http(s) (pvz. „paslaugos.lt (…nuoroda neišsaugota)“, „-“) – ne nuoroda: tekstas pereina į pastabas */
  let nuorodosTekstas = null;
  if (f.nuoroda && !/^https?:\/\//i.test(f.nuoroda)) { nuorodosTekstas = f.nuoroda === '-' ? null : f.nuoroda; f.nuoroda = ''; }
  const kaina = parseNum(f.kaina);
  const u = parseUnit(f.vienetas);
  const d = parseDate(f.data);
  if (kaina == null) ispejimai.push('nera-kainos');
  if (!d.data) ispejimai.push('nera-datos'); else {
    if (d.neaiski) ispejimai.push('data-neaiski');
    if (daysBetween(d.data, ctx.now) > STALE_DAYS) ispejimai.push('kaina-sena');
  }
  const sena = !!(d.data ? daysBetween(d.data, ctx.now) > STALE_DAYS : f.nuoroda);   // senesnė nei 90 d. arba nuoroda be datos – „patikrinta: pasenę“ (negalima patikrinti šviežumo)
  const pat = /^taip$/i.test(f.pat || '') && !sena;   // pasenęs įrašas nebelaikomas patikrintu (patikrinta: pasenę)
  if (!pat) ispejimai.push('nepatikrinta');
  if (!f.nuoroda) ispejimai.push('nera-nuorodos');
  const dm = parseDims(f.dim);
  if (!dm || !dm.mm) ispejimai.push('nera-matmenu');
  const sp = (f.spalva || '').split(';').map((s) => s.trim()).filter((s) => s && !/matmenų tvarka|su montavimo/i.test(s));
  const kita = ((f.kita ? f.kita + ';' : '') + (nuorodosTekstas ? 'šaltinis be nuorodos: ' + nuorodosTekstas + ';' : '') + sp.slice(1).join(';')).split(';').map((s) => s.trim()).filter(Boolean);
  const spalvos = sp.length ? [sp[0]] : [];
  const rec = {
    id: null, kategorija: kl.kategorija, tipas: kl.tipas || null, gamintojas: f.gam && !/^nenurodyta$/i.test(f.gam) ? f.gam : null, serija: f.serija || null, pavadinimas: f.pav,
    matmenys: dm, variantai: Object.assign({ spalvos }, f.med ? { medziagos: [f.med] } : {}, kita.length ? { kita } : {}), kainosLygis: null,
    kaina: { eur: kaina, vienetas: u.vienetas, tipas: kaina == null ? 'nera' : 'rinka', pastaba: u.pastaba },
    saltinis: { tipas: 'informatorius', nuoroda: f.nuoroda || null, failas: failas, eilute: r._eil, parduotuve: host(f.nuoroda), data: d.data, patikrinta: pat, patikrintaBusena: sena ? 'pasene' : (/^taip$/i.test(f.pat || '') ? 'taip' : 'ne') },
    ispejimai, vizualas: { gen: kl.gen || GEN[kl.kategorija], spalva: spalvaHex(f.spalva, f.pav), pbr: null, modelis: null },
  };
  if (d.neaiski && d.data) rec.saltinis.dataNeaiski = true;
  if (f.intervalas) rec.kaina.intervalas = f.intervalas;
  if (f.param) rec.variantai.parametrai = f.param;
  if (fmt === 'P' && P_TIPAI[kl.kategorija] && !P_TIPAI[kl.kategorija].test(norm(kl.tipas)) && ctx.nezinomi) ctx.nezinomi.push(kl.kategorija + ': ' + kl.tipas);
  rec.id = 'PK-' + PREFIKSAS[kl.kategorija] + '-' + maisa(kl.kategorija, kl.tipas, f.gam, f.pav, f.dim, host(f.nuoroda) || f.nuoroda);
  return { rec };
}

function dublikatoRaktas(rec) { return [rec.kategorija, rec.tipas, rec.gamintojas, rec.pavadinimas, rec.matmenys && rec.matmenys.raw, (rec.variantai.spalvos || [])[0], rec.saltinis.parduotuve].map(norm).join('|'); }

/* „Tikras gaminys“: kai yra gamintojas, modelis, matmenys, kaina €, šaltinio nuoroda ir data (≤ 90 d.), įrašas praėjo validaciją, nėra dublikatas ir kaina
   nėra išskirtis savo grupėje (kategorija | tipas | vienetas; kaina ≥ 1/8 ir ≤ 8 × grupės mediana). Kitu atveju – `tikras: false` + įspėjimai (neatrodomas programoje). */
/* kategorijos, kuriose matmenys neapsprendžia 3D atitikmens (šviestuvai, buitinė technika, maišytuvai) – „nera-matmenu“ netrukdo būti tikru gaminiu (koordinatoriaus sprendimas, galima atšaukti čia) */
const MATMENYS_NEBUTINI = ['sviestuvai', 'virtuves-priedai', 'vonios-priedai', 'stogai'];   // stogai: dangos 3D atitikmuo (tipas + spalva) nuo čerpės matmenų nepriklauso; kainos vienetai (m² / vnt. / pak.) rodomi kaip šaltinyje
function pazymekTikrus(recs) {
  const g = {};
  recs.forEach((r) => { if (r.kaina.eur > 0 && r.kaina.tipas === 'rinka') (g[r.kategorija + '|' + norm(r.tipas) + '|' + r.kaina.vienetas] = g[r.kategorija + '|' + norm(r.tipas) + '|' + r.kaina.vienetas] || []).push(r.kaina.eur); });
  const med = {}, cnt = {}; Object.keys(g).forEach((k) => { const a = g[k].sort((x, y) => x - y); med[k] = a[Math.floor(a.length / 2)]; cnt[k] = a.length; });
  recs.forEach((r) => {
    const bad = [];
    if (!r.gamintojas) bad.push('nera-gamintojo');
    if (!(r.serija || (r.pavadinimas && r.pavadinimas.length >= 8))) bad.push('nera-modelio');
    [MATMENYS_NEBUTINI.includes(r.kategorija) ? null : 'nera-matmenu', 'nera-kainos', 'nera-nuorodos', 'nera-datos', 'data-neaiski', 'kaina-sena', 'nepatikrinta'].forEach((w) => { if (w && r.ispejimai.includes(w)) bad.push(w); });
    const gk = r.kategorija + '|' + norm(r.tipas) + '|' + r.kaina.vienetas, m = med[gk], patv = (r.variantai.kita || []).some((x) => /kaina patvirtinta/i.test(x));   // informatorius gali patvirtinti: „kaina patvirtinta“ pastabose
    if (r.kaina.eur > 0 && m && (cnt[gk] || 0) >= 8 && !patv && (r.kaina.eur > 3 * m || r.kaina.eur < m / 3)) { bad.push('kaina-itartina'); if (r.kaina.eur > 8 * m || r.kaina.eur < m / 8) bad.push('neprasta-kaina'); }
    bad.filter((w) => !r.ispejimai.includes(w)).forEach((w) => r.ispejimai.push(w));
    r.tikras = bad.length === 0;
  });
}

/* Tercilės su lygiomis kainomis: vienodos kainos visada tame pačiame lygyje (pagal serijos vidurio vietą rūšiuotame sąraše) */
function lygiuFunkcija(vals) {
  const k = vals.slice().sort((a, b) => a - b), n = k.length, m = new Map();
  for (let i = 0, j; i < n; i = j) { j = i; while (j < n && k[j] === k[i]) j++; const c = (i + j) / 2 / n; m.set(k[i], c < 1 / 3 ? 1 : c < 2 / 3 ? 2 : 3); }
  return (v) => m.get(v);
}

/* Kainos lygiai: tercilės (kategorija|tipas|vienetas, jei ≥ 9 įrašų; kitaip kategorija|vienetas; kitaip null) */
function priskirkLygius(recs) {
  const grupes = (key) => { const g = {}; recs.forEach((r) => { if (r.kaina.eur == null || r.kaina.tipas !== 'rinka') return; const k = key(r); (g[k] = g[k] || []).push(r); }); return g; };
  const MIN = 9;
  const gT = grupes((r) => r.kategorija + '|' + norm(r.tipas) + '|' + r.kaina.vienetas), gK = grupes((r) => r.kategorija + '|' + r.kaina.vienetas);
  recs.forEach((r) => {
    r.kainosLygis = null;
    if (r.kaina.eur == null || r.kaina.tipas !== 'rinka') return;
    let g = gT[r.kategorija + '|' + norm(r.tipas) + '|' + r.kaina.vienetas];
    if (!g || g.length < MIN) g = gK[r.kategorija + '|' + r.kaina.vienetas];
    if (!g || g.length < MIN) { r.ispejimai.push('lygis-neapskaiciuotas'); return; }
    r.kainosLygis = lygiuFunkcija(g.map((x) => x.kaina.eur))(r.kaina.eur);
  });
}

/* failai: {'langai.csv': tekstas, …} → {kategorijos: {kat: [įrašai]}, ataskaita} */
function importuok(failai, opts) {
  const ctx = { now: opts.now, nezinomi: [] };
  const ataskaita = { data: ctx.now, failai: {}, praleista: {}, dublikatai: 0, kategorijos: {} };
  const visi = [];
  Object.keys(failai).sort().forEach((fn) => {
    if (!/\.csv$/i.test(fn)) return;
    const { cols, rows } = csvObjects(failai[fn]);
    const fmt = formatas(cols);
    if (!fmt) { (ataskaita.praleistiFailai = ataskaita.praleistiFailai || []).push(fn); return; }
    const rep = (ataskaita.failai[fn] = { eilutes: rows.length, importuota: 0, praleista: 0, stulpeliuNeatitikimas: 0 });
    rows.forEach((r) => {
      if (r._ilgis !== cols.length) { rep.stulpeliuNeatitikimas++; }
      const o = eilute(fn, fmt, r, ctx);
      if (o.praleista) { rep.praleista++; ataskaita.praleista[o.praleista] = (ataskaita.praleista[o.praleista] || 0) + 1; return; }
      visi.push(o.rec); rep.importuota++;
    });
  });
  /* dublikatai: tas pats produktas toje pačioje parduotuvėje – paliekama naujausia data */
  const pagal = {};
  visi.forEach((r) => {
    const k = dublikatoRaktas(r), a = pagal[k];
    if (!a) { pagal[k] = r; return; }
    ataskaita.dublikatai++;
    const naujesnis = (r.saltinis.data || '') > (a.saltinis.data || '') ? r : a;
    const senas = naujesnis === r ? a : r;
    naujesnis.ispejimai.push('dublikatas-pasalintas');
    pagal[k] = naujesnis; senas._pasalintas = true;
  });
  /* tas pats gaminys skirtingose parduotuvėse (gamintojas + pavadinimas be kodų + matmenys + spalva): paliekamas naujausios datos (lygiai – pigesnis), kiti – dublikatas */
  const pagal2 = {};
  visi.filter((r) => !r._pasalintas && r.gamintojas).forEach((r) => {
    const k = [r.kategorija, norm(r.gamintojas), norm(r.pavadinimas).replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]/g, ''), r.matmenys && r.matmenys.raw, (r.variantai.spalvos || [])[0]].map((x) => norm(x || '')).join('|'), a = pagal2[k];
    if (!a) { pagal2[k] = r; return; }
    const nauj = (r.saltinis.data || '') !== (a.saltinis.data || '') ? ((r.saltinis.data || '') > (a.saltinis.data || '') ? r : a) : ((r.kaina.eur || 9e9) < (a.kaina.eur || 9e9) ? r : a);
    const sen = nauj === r ? a : r; sen._pasalintas = true; nauj.ispejimai.push('dublikatas-pasalintas'); ataskaita.dublikatai++; ataskaita.dublikataiPaGaminiui = (ataskaita.dublikataiPaGaminiui || 0) + 1; pagal2[k] = nauj;
  });
  const likę = visi.filter((r) => !r._pasalintas);
  /* tas pats id (maiša) – išskiriama papildomu numeriu nereikia: id turi parduotuvę ir matmenis; jei vis tiek sutampa – dublikatas */
  const ids = {};
  likę.forEach((r) => { if (ids[r.id]) { r.id = 'PK-' + PREFIKSAS[r.kategorija] + '-' + maisa(r.id, r.saltinis.failas, String(r.saltinis.eilute)); r.ispejimai.push('dublikatas-pasalintas'); ataskaita.idKolizijos = (ataskaita.idKolizijos || 0) + 1; } ids[r.id] = 1; });
  priskirkLygius(likę);
  pazymekTikrus(likę);
  const kat = {};
  likę.forEach((r) => { r.ispejimai = Array.from(new Set(r.ispejimai)); (kat[r.kategorija] = kat[r.kategorija] || []).push(r); });
  Object.keys(kat).forEach((k) => {
    kat[k].sort((a, b) => (a.id < b.id ? -1 : 1));
    const c = { irasai: kat[k].length, tikri: kat[k].filter((r) => r.tikras).length, sena: 0, neraKainos: 0, nepatikrinta: 0, lygiai: [0, 0, 0] };
    kat[k].forEach((r) => { if (r.ispejimai.includes('kaina-sena')) c.sena++; if (r.ispejimai.includes('nera-kainos')) c.neraKainos++; if (r.ispejimai.includes('nepatikrinta')) c.nepatikrinta++; if (r.kainosLygis) c.lygiai[r.kainosLygis - 1]++; });
    ataskaita.kategorijos[k] = c;
  });
  if (ctx.nezinomi.length) ataskaita.nezinomiTipai = Array.from(new Set(ctx.nezinomi)).sort();
  return { kategorijos: kat, ataskaita };
}

/* Runtime pagalba: ar įrašo kaina sena (skaičiuojama nuo šiandien, ne nuo importo) */
function arSena(rec, now) { const d = rec.saltinis && rec.saltinis.data; return !d || daysBetween(d, now) > STALE_DAYS; }

/* data/katalogas/indeksas.json – failų sąrašas klientui (generuojamas; importas ir generatorius kviečia po rašymo) */
function rasykIndeksa(dir) {
  const fs = require('fs'), path = require('path');
  const failai = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !['schema.json', 'indeksas.json', 'import-ataskaita.json', 'medziagos-papildomos.json'].includes(f)).sort();
  const idx = { versija: 1, failai: failai.map((f) => { const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); return { failas: f, kategorija: j.kategorija, tipas: f.endsWith('-variantai.json') ? 'variantai' : 'produktai', irasai: j.irasai.length }; }) };
  fs.writeFileSync(path.join(dir, 'indeksas.json'), JSON.stringify(idx, null, 1) + '\n');
  return idx;
}

/* Kompaktiškas, diff'ams patogus JSON: vienas įrašas – viena eilutė */
function serializuok(doc) {
  const { irasai, ...kiti } = doc;
  const galva = JSON.stringify(kiti).slice(0, -1);
  return galva + ',"irasai":[\n' + irasai.map((r) => JSON.stringify(r)).join(',\n') + '\n]}\n';
}

module.exports = { P_TIPAI, P_KATEGORIJOS, MATMENYS_NEBUTINI, pazymekTikrus, lygiuFunkcija, serializuok, rasykIndeksa, STALE_DAYS, KATEGORIJOS, PREFIKSAS, GEN, formatas, parseCsv, csvObjects, parseNum, parseDate, parseDims, parseUnit, spalvaHex, norm, maisa, eilute, importuok, priskirkLygius, arSena, daysBetween, host };
