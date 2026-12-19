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
const JOBS = { fasadai: facade };
const only = process.argv[2];
for (const k of Object.keys(JOBS)) {
  if (only && only !== k) continue;
  const f = path.join(SRC, k + '-raw.json');
  if (!fs.existsSync(f)) { console.log('praleista (nėra ' + path.basename(f) + ')'); continue; }
  const out = JOBS[k](JSON.parse(fs.readFileSync(f, 'utf8')));
  fs.writeFileSync(path.join(OUT, k + '.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(k + ': ' + out.rows.length + ' eilučių');
}
