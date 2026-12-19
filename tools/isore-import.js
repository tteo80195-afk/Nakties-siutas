#!/usr/bin/env node
/* Išorės gaminių importas: data/isore/src/<failas>-raw.json (interneto paieškos rezultatas, šaltinis + data kiekvienai eilutei)
   → data/isore/<failas>.json (vieninga schema). Paskui: node tools/isore-gen.js.
   Naudojimas: node tools/isore-import.js [fasadai|stogai-dangos|lauko-dangos]  (be argumento – visi, kurių žaliavinis failas yra).
   Taisyklės: skaičių nekuriame – tik pervadiname laukus; installed = medžiaga + įrengimas, tik kai abu turi šaltinį; patikrinta=false → „prielaida – tikslinama“. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SRC = path.join(root, 'data/isore/src'), OUT = path.join(root, 'data/isore');
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
const pvmOf = (r) => { const t = [r.irengtos_sistemos_pastaba, r.kaina_pakuote_pastaba, r.pastaba].filter(Boolean).join(' '); return /su PVM/i.test(t) && !/(VAT|PVM)\s+(NEAISKUS|neaiškus)|be PVM|nenurod/i.test(t) ? 'su PVM' : 'nenurodyta'; };
const installed = (m, i) => (num(m) != null && num(i) != null ? Math.round((m + i) * 100) / 100 : null);

const TEX = { plaster: 'plaster', clinker: 'brick', wood: 'sidingH', thermowood: 'sidingH', 'fibre-cement': 'panel', stone: 'stone', metal: 'seam', hpl: 'panel' };
function facade(raw) {
  const rows = raw.eilutes.map((r) => ({
    id: r.id, kind: r.kategorija, name: r.pavadinimas, maker: r.gamintojas, series: r.serija || null,
    dims: r.matmenys || null, colors: (r.spalvos || []).map((c) => ({ name: c.pavadinimas, code: c.kodas || null, hex: c.hex || null })),
    texture: r.tekstura_realus_mastelis_mm || null, ventilated: r.ventiliuojamas == null ? null : !!r.ventiliuojamas,
    price: {
      unit: '€/m²', material: num(r.kaina_medziaga_eur_m2), materialRange: r.kaina_medziaga_eur_m2_intervalas || null,
      install: num(r.kaina_irengimas_eur_m2), installRange: r.kaina_irengimas_intervalas_eur_m2 || null, installSource: r.kaina_irengimas_saltinis || null,
      installed: installed(r.kaina_medziaga_eur_m2, r.kaina_irengimas_eur_m2),
      pack: r.kaina_pakuote_eur != null ? { eur: r.kaina_pakuote_eur, what: r.pakuote || null, note: r.kaina_pakuote_pastaba || null } : null,
      consumption: r.sanaudos_kg_m2 != null ? { kgPerM2: r.sanaudos_kg_m2, source: r.sanaudos_saltinis || null, verified: !!r.sanaudos_patikrinta } : null,
      pvm: pvmOf(r), source: r.kaina_salt || null, date: r.kaina_data || null, verified: !!r.patikrinta,
    },
    note: r.irengtos_sistemos_pastaba || null,
    render: { tex: TEX[r.kategorija] || 'plaster' },
  }));
  return { _apie: 'Fasado apdailos gaminiai (X / Išorė). Šaltinis – interneto paieška 2026-12-19; žaliavinis failas data/isore/src/fasadai-raw.json; konvertuota tools/isore-import.js. Tinko, klinkerio ir akmens eilutės – tik medžiaga be šiltinimo (šiltinimas sąmatoje atskirai). verified=false → „prielaida – tikslinama“. Kaina €/m² (PVM – žr. price.pvm).', version: 1, date: raw.sukurta, vatNote: raw.pastaba_apie_PVM, laborSources: raw.darbo_kainos_saltiniai, notFound: raw.neradau, rows };
}

/* ---------- Stogo dangos ---------- */
const urlOf = (t) => { const m = String(t || '').match(/https?:\/\/[^\s"”]+/); return m ? m[0].replace(/[).,;]+$/, '') : null; };
const quoteOf = (t) => { const u = urlOf(t); return u ? String(t).replace(u, '').replace(/^[\s—–-]+/, '').trim() || null : null; };
const VAT = 1.21;
const r2 = (v) => Math.round(v * 100) / 100;
// Sprendimas dėl mažiausio nuolydžio (X / Išorė, 2026-12-19): kieta riba (blokuoja) ir „saugus“ nuolydis (informacija). Kodas – app/js/roofgeo.js COVER_MIN.
const PITCH_DECISION = {
  concrete: { code: 'STD-01', min: 16, safe: 22, why: 'Mūsų 16° yra virš visų gamintojų minimumų (7–15°, žemesni – tik su vientisu pagrindu ir papildoma hidroizoliacija); architekto 22° atitinka gamintojų „saugų“ nuolydį be papildomų priemonių. Kieta riba 16° paliekama, žemiau 22° – tik su papildomomis priemonėmis.' },
  ceramic: { code: 'STD-02', min: 22, safe: 22, why: 'Gamintojų minimumai 10–17° tik su speciale plėvele ir gamintojo schema; saugus 22° (pardavėjas Röben 22–25°). Paliekama 22°.' },
  'standing-seam': { code: 'STD-03', min: 8, safe: 8, why: 'Plieninė falcinė (Ruukki, Pruszyński, Plannja) – 8° (mūsų kodas teisingas). Architekto 5° įmanomas tik aliuminio / cinko dvigubam falcui (Prefalz, Rheinzink 3° su sandarikliu), todėl galioja ne visai falcinei skardai.' },
  profile: { code: 'STD-04', min: 10, safe: 10, why: 'Trapecinė / klasikinė profiliuota skarda – 10° (Plannja Pannplåt 10°; Pruszyński 4–9°). Architekto 14° taikytinas plieninėms čerpėms (STD-12), ne trapecinei skardai.' },
  'metal-tile': { code: 'STD-12', min: 14, safe: 14, why: 'Čerpinė plieninė (Ruukki Finnera, Plannja Royal / Regent / Sinus) – 14°; pardavėjų modulinės čerpės – 15°. Kodo 14° teisingas.' },
  'bitumen-shingle': { code: 'STD-11', min: 12, safe: 18, why: 'Katepal – 12° (12–18° su pamatine danga visame plote), IKO – 15°. Paliekama 12°.' },
  'fibre-cement': { code: 'STD-13', min: 25, safe: 30, why: 'Cedral / Eternit Dacora 25–30° (Cedral Baltics brošiūra). Ankstesnė 20° riba be šaltinio pakeista į 25°.' },
  membrane: { code: 'STD-05/06', min: 1.5, safe: 2, why: 'Protan SE (SINTEF) – 1:40 (≈ 1,4°); bitumo dangų gamintojų reikšmių nerasta; Lietuvos STR nepatikrinta (e-tar.lt nepasiekta). Variklis naudoja 2 % (FALL_PCT).' },
};
function roofCovers(raw) {
  const generic = {}, rows = [];
  raw.eilutes.forEach((r) => {
    if (/GENERIC/.test(r.id)) {
      generic[r.kategorija] = { material: r.kaina_medziaga_eur_m2 != null ? [r.kaina_medziaga_eur_m2, r.kaina_medziaga_eur_m2_max != null ? r.kaina_medziaga_eur_m2_max : r.kaina_medziaga_eur_m2] : null, installNet: r.kaina_irengimas_eur_m2 != null ? r.kaina_irengimas_eur_m2 : null, installNetRange: r.kaina_irengimas_eur_m2_min != null ? [r.kaina_irengimas_eur_m2_min, r.kaina_irengimas_eur_m2_max] : null, source: r.kaina_irengimas_salt || r.kaina_salt || null, date: r.kaina_data || null, note: r.pastaba || null, verified: !!r.patikrinta };
    }
  });
  raw.eilutes.filter((r) => !/GENERIC/.test(r.id)).forEach((r) => {
    const g = generic[r.kategorija] || null;
    const kind = r.kategorija === 'metal-tile' && /SIMPLA|T18/.test(r.id) ? 'profile' : r.kategorija;
    const gg = generic[kind] || g || {}, gi = gg.installNet;
    const material = num(r.kaina_medziaga_eur_m2);
    const install = gi != null ? r2(gi * VAT) : null; // darbas – kategorijos orientacija, perskaičiuota į kainą su PVM
    rows.push({
      id: r.id, kind, name: r.pavadinimas, maker: r.gamintojas || 'gamintojas nenurodytas (pardavėjo gaminys)', series: r.serija || null, dims: r.matmenys || null,
      colors: (r.spalvos || []).map((c) => ({ name: c.pavadinimas, code: c.kodas || null, hex: c.hex || null })),
      minPitch: r.min_nuolydis_laipsniai != null ? { deg: r.min_nuolydis_laipsniai, source: urlOf(r.min_nuolydis_salt), quote: quoteOf(r.min_nuolydis_salt), note: r.min_nuolydis_pastaba || null } : null,
      maxPitchDeg: r.maks_nuolydis != null ? r.maks_nuolydis : null,
      price: { unit: '€/m²', material, materialMax: num(r.kaina_medziaga_eur_m2_max), install, installSource: install != null ? gg.source : null, installDate: install != null ? gg.date : null, installBasis: install != null ? 'kategorijos orientacija (skaiciuokle24.lt, statybuapzvalga.lt, statykprotingai.lt, paslaugos.lt), ne gaminiui' : null, installed: material != null && install != null ? r2(material + install) : null, pvm: 'su PVM', source: r.kaina_salt || null, date: r.kaina_data || null, verified: !!r.patikrinta && material != null },
      note: r.pastaba || null,
      render: { tex: ({ ceramic: 'rooftile', concrete: 'rooftile', 'metal-tile': 'rooftile', profile: 'seam', 'standing-seam': 'seam', 'bitumen-shingle': 'rooftile', membrane: 'plaster', green: 'grass', 'fibre-cement': 'rooftile' })[kind] || 'rooftile' },
    });
  });
  const pitchTable = raw.nuolydziu_sutikrinimas.map((e) => ({ cover: e.danga, codeDeg: e.musu_kodas_laipsniai, architectDeg: e.architekto_dokumentas_laipsniai, manufacturers: e.gamintoju_min_nuolydziai.map((m) => ({ maker: m.gamintojas, minDeg: m.min, safeDeg: m.saugus_standartinis, source: m.nuoroda, quote: m.citata })), agentNote: e.rekomenduojama_saugi_reiksme || null }));
  return { _apie: 'Stogo dangų gaminiai (X / Išorė). Šaltinis – interneto paieška 2026-12-19; žaliavinis failas data/isore/src/stogai-dangos-raw.json; konvertuota tools/isore-import.js. Medžiagos kaina – gaminio puslapyje (€/m² su PVM, jei nenurodyta kitaip), įrengimas – kategorijos orientacija (be PVM × 1,21), ne gaminiui. Mažiausias nuolydis – gamintojų instrukcijos / katalogai (price.verified = kaina matyta puslapyje; minPitch.source – dokumentas). verified=false → „prielaida – tikslinama“.', version: 1, date: raw.sukurta, vatNote: raw.pastaba, decision: PITCH_DECISION, pitchTable, categoryPrices: generic, notFound: raw.neradau, rows };
}

/* ---------- Lauko dangos ---------- */
const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
function outdoor(raw) {
  const rows = raw.eilutes.map((r) => {
    const edge = r.kategorija === 'edge';
    const material = num(edge ? r.kaina_medziaga_eur_m : r.kaina_medziaga_eur_m2);
    const src = arr(r.kaina_salt);
    const o = {
      id: r.id, kind: r.kategorija, name: r.pavadinimas, maker: r.gamintojas, series: r.serija || null, dims: r.matmenys_mm || null,
      patterns: (r.rastas_ar_forma || []).map((x) => x.pavadinimas || x).filter(Boolean), patternSources: arr(r.rastu_saltinis),
      colors: (r.spalvos || []).map((c) => ({ name: c.pavadinimas, code: c.kodas || null, hex: c.hex || null })),
      texture: r.tekstura_realus_mastelis_mm || null,
      price: {
        unit: edge ? '€/m' : '€/m²', material, materialVariants: r.kainos_variantai_eur_m || r.kainos_variantai_eur_m2_su_pvm || null,
        install: num(r.kaina_irengimas_eur_m2), base: num(r.pagrindas_eur_m2), installed: num(edge ? r.irengta_eur_m : r.irengta_eur_m2),
        installedCalc: r.irengta_skaiciavimas || null, baseNote: r.pagrindas_paaiskinimas || null, installNote: r.irengimas_paaiskinimas || null,
        pack: r.pakuote || null, pvm: 'su PVM', source: src[0] || null, sources: src, date: r.kaina_data || null, docDate: r.saltinio_dokumento_data || null, verified: !!r.patikrinta && material != null,
      },
      note: r.pastabos || null,
      render: { tex: ({ paver: 'paving', 'stone-paver': 'paving', slab: 'tile', tile: 'tile', 'deck-wood': 'deck', 'deck-composite': 'deck', gravel: 'gravel', grid: 'grass', edge: 'concrete' })[r.kategorija] || 'paving' },
    };
    return o;
  });
  return { _apie: 'Lauko dangos kaip gaminiai (X / Išorė): trinkelės, plokštės, plytelės, terasų lentos, skalda, bordiūrai. Šaltinis – interneto paieška 2026-12-19; žaliavinis failas data/isore/src/lauko-dangos-raw.json; konvertuota tools/isore-import.js. price.installed = medžiaga + klojimas + pagrindas (kur tie skaičiai turi šaltinius); bordiūrams – €/m. verified=false → „prielaida – tikslinama“.', version: 1, date: raw.sukurta, vatNote: raw.pvm_pastaba, paverPriceCheck: raw.trinkeliu_kainu_sutikrinimas, baseConstructions: raw.pagrindo_konstrukcijos, layingPatterns: raw.klojimo_rastai_trumpai, notFound: raw.neradau, rows };
}

/* ---------- Tvoros, vartai, turėklai ---------- */
function fences(raw) {
  const rows = raw.eilutes.map((r) => ({
    id: r.id, kind: r.kategorija, name: r.pavadinimas, maker: r.gamintojas || 'gamintojas nenurodytas (pardavėjo gaminys)', series: r.serija || null, dims: r.matmenys || null,
    colors: (r.spalvos || []).map((c) => ({ name: c.pavadinimas, code: c.kodas || null, hex: c.hex || null })),
    price: { unit: r.vienetas, material: num(r.kaina_medziaga_eur), install: num(r.kaina_irengimas_eur), installed: num(r.irengta_eur), pvm: r.pvm || 'nenurodyta', source: Array.isArray(r.kaina_salt) ? r.kaina_salt[0] : r.kaina_salt || null, date: r.kaina_data || null, verified: !!r.patikrinta && num(r.kaina_medziaga_eur) != null },
    note: r.pastaba || null,
  }));
  return { _apie: 'Tvoros, vartai, vartelės ir turėklai kaip gaminiai (X / Išorė). Šaltinis – interneto paieška 2026-12-19; žaliavinis failas data/isore/src/tvoros-raw.json; konvertuota tools/isore-import.js. Vienetas – price.unit (€/m, €/m², €/vnt, €/kompl.). verified=false → „prielaida – tikslinama“.', version: 1, date: raw.sukurta, priceCheck: raw.tvoru_kainu_sutikrinimas, notFound: raw.neradau, rows };
}

/* ---------- Stogo ir fasado priedai (latakai, palangės, stoglangiai, kaminai, ...) ---------- */
function accessories(raw) {
  const rows = raw.eilutes.map((r) => ({
    id: r.id, kind: r.kategorija, name: r.pavadinimas, maker: r.gamintojas || 'gamintojas nenurodytas (pardavėjo gaminys)', series: r.serija || null, dims: r.matmenys || null,
    colors: (r.spalvos || []).map((c) => ({ name: c.pavadinimas, code: c.kodas || null, hex: c.hex || null })),
    price: { unit: r.vienetas, material: num(r.kaina_eur), perM: num(r.kaina_eur_per_m_isvesta), install: num(r.kaina_irengimas_eur), pvm: r.pvm || 'nenurodyta', source: Array.isArray(r.kaina_salt) ? r.kaina_salt[0] : r.kaina_salt || null, seenAt: r.kainos_matymo_vieta || null, date: r.kaina_data || null, verified: !!r.patikrinta && num(r.kaina_eur) != null },
    note: r.pastaba || null,
  }));
  return { _apie: 'Stogo ir fasado priedai (X / Išorė): latakai, lietvamzdžiai, palangės, stoglangiai, kaminai, sniego užtvarai, kraigo ir vėjalenčių elementai. Šaltinis – interneto paieška 2026-12-19; žaliavinis failas data/isore/src/stogo-priedai-raw.json. perM – €/m, išvesta iš vieneto kainos ir ilgio. verified=false → „prielaida – tikslinama“.', version: 1, date: raw.sukurta, notFound: raw.neradau, rows };
}

const JOBS = { fasadai: facade, 'stogai-dangos': roofCovers, 'lauko-dangos': outdoor, tvoros: fences, turekliai: fences, 'garazo-vartai': fences, 'stogo-priedai': accessories };
const only = process.argv[2];
for (const k of Object.keys(JOBS)) {
  if (only && only !== k) continue;
  const f = path.join(SRC, k + '-raw.json');
  if (!fs.existsSync(f)) { console.log('praleista (nėra ' + path.basename(f) + ')'); continue; }
  const out = JOBS[k](JSON.parse(fs.readFileSync(f, 'utf8')));
  const ABOUT = { turekliai: 'Balkonų ir terasų turėklai kaip gaminiai (X / Išorė): stiklo, nerūdijančio plieno, plieno, aliuminio, medžio, kompozito.', 'garazo-vartai': 'Garažo vartai kaip gaminiai (X / Išorė): segmentiniai, ritininiai, atverčiami, šoniniai, pasukami, pavaros.' };
  if (ABOUT[k]) out._apie = ABOUT[k] + ' Šaltinis – interneto paieška 2026-12-19; žaliavinis failas data/isore/src/' + k + '-raw.json; konvertuota tools/isore-import.js; visos kainos – su šaltiniu ir data, verified=false – prielaida, tikslinama.';
  fs.writeFileSync(path.join(OUT, k + '.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(k + ': ' + out.rows.length + ' eilučių');
}
