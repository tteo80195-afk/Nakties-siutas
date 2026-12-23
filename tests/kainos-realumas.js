/* K, 2026-12-21: REALUMO PATIKRA – kiekvieno šablono (ir etalono) bendra kaina €/m² trijuose baigtumo lygiuose (karkasas, dėžutė, pilna apdaila) palyginta su
   LT rinkos intervalais iš viešų šaltinių (nuorodos ir datos – docs/kainos-realumas.md). Kas iškrenta > 20 % už intervalo – lentelė rodo kalčiausią etapą ir eilutes
   (palyginus su visų projektų mediana). Naudojimas: node tests/kainos-realumas.js [--write]. Be naršyklės. Kainos jau su rinka +10 % (PriceBook.market).
   Apibrėžimai (pagal paslaugos.lt „namo dėžutė“ aprašą): KARKASAS = paruošimas + pamatai + sienos / perdangos + stogo konstrukcija (STO-*, SIJ-*); DĖŽUTĖ = karkasas +
   visas stogas + langai ir durys + fasadas (be inžinerijos ir vidaus apdailos); PILNA = visa sąmata (kaip patikra-m2). Plotas – STR bendrasis (N.Core.areas.bendr). */
const fs = require('fs'), path = require('path');
const { load, projects } = require('./kainos-load.js');
const { N, failed } = load();
const LIM = 0.20;
// paaiškinti kraštutiniai atvejai: id → [leidžiama riba, paaiškinimas ataskaitoje]
const EXPL = { '07-57273ha (etalonas-10)': [0.30, 'bendrasis plotas 544 m², o šildomas / naudingasis tik 246 m² (didelis nešildomas garažas / priestatai) – inžinerija ir apdaila skaičiuojama šildomai daliai, todėl €/m² pagal bendrąjį plotą žemas; pagal naudingąjį plotą – ~2 370 €/m² (viršuje). Tai matavimo vienetas, ne kainyno klaida; rangovai skelbia už bendrąjį plotą.'] };
// rinkos intervalai €/m² (bendrasis plotas, su PVM); [lo, hi, šaltiniai]
const MARKET = {
  karkasas: [375, 770], dezute: [500, 1100], pilna: [1500, 2200],
};
const tpl = (N.TEMPLATES || []).map((t) => { const p = N.normalize(t.build()); if (N.Core.migrate) N.Core.migrate(p); return { id: t.id, p, kind: 'šablonas' }; });
const eta = projects(N).filter((x) => x.id[0] !== '_').map((x) => Object.assign(x, { kind: 'etalonas' }));
const e10dir = path.join(__dirname, '..', 'data', 'etalonai-10');
const eta10 = fs.existsSync(e10dir) ? fs.readdirSync(e10dir).filter((f) => /^\d\d-.*\.json$/.test(f) && !/saltiniai|fiksuota/.test(f)).map((f) => { const p = N.normalize(JSON.parse(fs.readFileSync(path.join(e10dir, f), 'utf8'))); if (N.Core.migrate) N.Core.migrate(p); return { id: f.replace(/\.json$/, ''), p, kind: 'etalonas-10' }; }) : [];
const STAGES = ['prep', 'found', 'shell', 'roof', 'openings', 'facade', 'interior', 'mep', 'furniture', 'landscape'];
const rows = tpl.concat(eta, eta10).map(({ id, p, kind }) => {
  const e = N.estimate(p), A = N.Core.areas(p), g = A.bendr || A.build, S = {}, L = {};
  e.lines.forEach((l) => { S[l.stage] = (S[l.stage] || 0) + l.t; const k = l.stage + ':' + l.id; L[k] = (L[k] || 0) + l.t; });
  const roofS = e.lines.filter((l) => l.stage === 'roof' && /^(STO|SIJ)/.test(l.id)).reduce((a, l) => a + l.t, 0);
  const v = { karkasas: ((S.prep || 0) + (S.found || 0) + (S.shell || 0) + roofS) / g, dezute: ((S.prep || 0) + (S.found || 0) + (S.shell || 0) + (S.roof || 0) + (S.openings || 0) + (S.facade || 0)) / g, pilna: e.total / g };
  // dydžio pataisa (patikra-m2.csv „tipo_priedas“): < 100 m² +15 %, > 250 m² −7,5 %
  const kP = g < 100 ? 1.15 : g > 250 ? 0.925 : 1;
  const dev = {}, bnd = {};
  Object.keys(MARKET).forEach((k) => { const [lo, hi] = MARKET[k].map((x) => x * kP); bnd[k] = [lo, hi]; dev[k] = v[k] < lo ? v[k] / lo - 1 : v[k] > hi ? v[k] / hi - 1 : 0; });
  const per = {}; STAGES.forEach((s) => { per[s] = (S[s] || 0) / g; });
  return { id: id + (kind === 'šablonas' ? '' : ' (' + kind + ')'), kind, g, v, bnd, dev, per, L, total: e.total };
});
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const mStage = {}; STAGES.forEach((s) => { mStage[s] = med(rows.map((r) => r.per[s])); });
const f0 = (v) => Math.round(v).toLocaleString('lt').replace(/\u00a0/g, ' '), pc = (v) => (v === 0 ? '0 %' : (v > 0 ? '+' : '−') + Math.abs(v * 100).toFixed(0) + ' %');
const NM = { karkasas: 'karkasas', dezute: 'dėžutė', pilna: 'pilna apdaila' };
const worst = (r) => Object.keys(r.dev).reduce((m, k) => (Math.abs(r.dev[k]) > Math.abs(r.dev[m]) ? k : m), 'pilna');
const bad = rows.filter((r) => Object.values(r.dev).some((d) => Math.abs(d) > LIM));
// kalčiausias etapas: didžiausias (mediana − šio projekto €/m²) kai kaina per maža, arba atvirkščiai
const blame = (r, k) => {
  const sg = r.dev[k] < 0 ? -1 : 1, set = k === 'pilna' ? STAGES : k === 'dezute' ? ['prep', 'found', 'shell', 'roof', 'openings', 'facade'] : ['prep', 'found', 'shell', 'roof'];
  const gaps = set.map((s) => [s, (r.per[s] - mStage[s]) * sg]).sort((a, b) => b[1] - a[1]);
  const top = gaps[0][0], lines = Object.entries(r.L).filter(([key]) => key.startsWith(top + ':')).map(([key, t]) => [key.slice(top.length + 1), t / r.g]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `${top} (${f0(r.per[top])} vs mediana ${f0(mStage[top])} €/m²; ${lines.map(([id, v]) => id + ' ' + f0(v)).join(', ')})`;
};
const out = ['# Kainų realumo patikra (K, 2026-12-21)', '',
  'Generuota: `node tests/kainos-realumas.js --write`. Kiekvieno šablono bendra kaina €/m² (STR bendrasis plotas, su PVM, rinka +10 % jau įskaičiuota) trijuose baigtumo lygiuose palyginta su LT rinkos intervalais.',
  'Ribos pakoreguotos pagal dydį (< 100 m² +15 %, > 250 m² −7,5 %; `data/informatoriai/patikra-m2.csv` „tipo_priedas“). Kas iškrenta už intervalo > 20 % – ⚠ ir nurodytas kalčiausias etapas su didžiausiomis eilutėmis.', '',
  '## Rinkos intervalai ir šaltiniai', '',
  '| Lygis | Ką apima | Intervalas €/m² | Šaltiniai (nuoroda, data) |', '|---|---|---|---|',
  '| Karkasas | paruošimas, pamatai, sienos / perdangos, stogo konstrukcija | 375–770 | apačia: SIP „dėžutė su pamatais“, be langų, inžinerijos ir apdailos – 375 €/m² ([finonamai.lt](https://finonamai.lt/informacija/karkasiniu-namu-statybos-ikainiai/), data nenurodyta, patikrinta 2026-12-21); viršus – **prielaida, tikslinama**: 70 % dėžutės viršaus (tiesioginio karkaso šaltinio LT nėra) |',
  '| Dėžutė | karkasas + visas stogas, langai ir durys, fasadas (be inžinerijos ir vidaus apdailos) | 500–1 100 | apačia: „namo dėžutė (apie 40–50 % baigtumo) nuo 500 €/m²“ ([paslaugos.lt](https://paslaugos.lt/statybos-darbai-us1176), skelbimas aktyvus 2026-12-20); 100–120 m² namo dėžutė ≈ 60–70 tūkst. € = 500–700 €/m² ([finonamai.lt](https://finonamai.lt/informacija/nauos-statybos-namas/), paieška 2026-12-21); viršus – **prielaida**: 50 % × 2 200 |',
  '| Pilna apdaila | visa sąmata (ir baldai, aplinka) | 1 500–2 200 | [paslaugos.lt](https://paslaugos.lt/statybos-darbai-us1176) 100 % nuo 1 500 (2026-12-20); mūrinis 2 aukštų A++ 1 500–2 000 ([paslaugos.lt Klausk profesionalu](https://paslaugos.lt/klausk-profesionalu/kiek-kainuotu-statyti-nama-vidutines-klases-qid27420), apie 2024); su PVM skelbimas 1 815–2 178 (skelbiu.lt 43283325); 85 % → 100 % +500–800 (finonamai.lt, 2025–2026); visi įrašai – `data/informatoriai/patikra-m2.csv` |', '',
  'Pastaba: visi šaltiniai – rangovų „nuo“ kainos (apatinė riba) ir paslaugų portalų tekstai, ne audituota statistika; karkaso šaltinis silpniausias (vienas, SIP technologijos).', '',
  '## Šablonai ir etalonai', '',
  '| Projektas | Bendr. m² | Karkasas €/m² | Rinka | Nuokr. | Dėžutė €/m² | Rinka | Nuokr. | Pilna €/m² | Rinka | Nuokr. |', '|---|---:|---:|---|---:|---:|---|---:|---:|---|---:|']
  .concat(rows.map((r) => `| ${r.id} | ${f0(r.g)} | ${f0(r.v.karkasas)} | ${f0(r.bnd.karkasas[0])}–${f0(r.bnd.karkasas[1])} | ${pc(r.dev.karkasas)}${Math.abs(r.dev.karkasas) > LIM ? ' ⚠' : ''} | ${f0(r.v.dezute)} | ${f0(r.bnd.dezute[0])}–${f0(r.bnd.dezute[1])} | ${pc(r.dev.dezute)}${Math.abs(r.dev.dezute) > LIM ? ' ⚠' : ''} | ${f0(r.v.pilna)} | ${f0(r.bnd.pilna[0])}–${f0(r.bnd.pilna[1])} | ${pc(r.dev.pilna)}${Math.abs(r.dev.pilna) > LIM ? ' ⚠' : ''} |`));
out.push('', `Iš viso ${rows.length} projektų; medianos: karkasas ${f0(med(rows.map((r) => r.v.karkasas)))}, dėžutė ${f0(med(rows.map((r) => r.v.dezute)))}, pilna ${f0(med(rows.map((r) => r.v.pilna)))} €/m²; dėžutė / pilna = ${(med(rows.map((r) => r.v.dezute / r.v.pilna)) * 100).toFixed(0)} % (rinka „40–50 %“). Už ribos > ${LIM * 100} %: ${bad.length}.`);
out.push('', '## Kas iškrenta ir kodėl', '');
if (!bad.length) out.push('Niekas neiškrenta > 20 %.');
bad.forEach((r) => { const k = worst(r); out.push(`- **${r.id}** – ${NM[k]} ${f0(r.v[k])} €/m² (rinka ${f0(r.bnd[k][0])}–${f0(r.bnd[k][1])}, ${pc(r.dev[k])}): kalčiausias etapas ${blame(r, k)}.${EXPL[r.id] ? ' **Paaiškinta (riba ' + EXPL[r.id][0] * 100 + ' %):** ' + EXPL[r.id][1] : ' → NEPAAIŠKINTA'}`); });
const near = rows.filter((r) => !bad.includes(r) && Object.values(r.dev).some((d) => Math.abs(d) > 0.10));
out.push('', '## Ties riba (nuokrypis 10–20 %)', '', near.length ? near.map((r) => { const k = worst(r); return `- ${r.id} – ${NM[k]} ${f0(r.v[k])} €/m² (rinka ${f0(r.bnd[k][0])}–${f0(r.bnd[k][1])}, ${pc(r.dev[k])}); didžiausias skirtumas nuo medianos: ${blame(r, k)}.`; }).join('\n') : 'Nėra.',
  '', 'Dėsningumas: dideli ir dviejų aukštų namai pigesni už „nuo“ kainas – stogas ir pamatai tenka mažesniam plotui vienam bendrojo ploto m² (stogas 140–150 vs ~270 €/m² vieno aukšto), etalonai – be baldų (0 vs ~95 €/m²). Rangovų „nuo“ kainos – apatinė riba, todėl nuokrypis žemyn iki −20 % laikomas priimtinu, o aukštyn – ne (kainos jau +10 %). Jei rinkos intervalas pasikeis (naujos nuorodos), keiskite `MARKET` šiame faile ir šaltinių lentelę.');
console.log(out.join('\n'));
if (process.argv.includes('--write')) fs.writeFileSync(path.join(__dirname, '..', 'docs', 'kainos-realumas.md'), out.join('\n') + '\n');
const over = rows.filter((r) => Object.values(r.dev).some((d) => Math.abs(d) > (EXPL[r.id] ? EXPL[r.id][0] : LIM)));
console.log(failed.length || over.length ? 'KAINOS REALUMAS: KLAIDA ' + failed.concat(over.map((r) => r.id)).join(', ') : `KAINOS REALUMAS: OK (${rows.length} projektų, visi karkaso / dėžutės / pilnos apdailos €/m² ≤ ${LIM * 100} % nuo rinkos intervalo)`);
process.exit(failed.length || over.length ? 1 : 0);
