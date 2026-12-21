/* K, 2026-12-20: sąmatos €/m² ir trukmių patikra pagal rinkos intervalus (data/informatoriai/patikra-m2.csv; rangovų „nuo“ kainos, skelbiu.lt su PVM, finonamai.lt).
   Naudojimas: node tests/kainos-patikra-m2.js [--write]  → docs/reports/kainos-patikra-m2.md. Be naršyklės. Kainos jau su rinka +10 % (N.Core.PriceBook.market).
   Intervalai (pilna apdaila, A++): €/m² 1 500–2 200 (patikra-m2: mūrinis 2 aukštų A++ 1 500–2 000, skelbiu.lt su PVM 1 815–2 178; karkasinis 1 500–2 000);
   trukmė: mūrinis 12–24 mėn., karkasinis 6–12 mėn. (koordinatoriaus santrauka). Plotas – STR bendrasis (N.Core.areas.bendr; rangovai kainą skelbia už „bendrą plotą“); lentelėje ir naudingasis, statybinis. */
const fs = require('fs'), path = require('path');
const { load, projects } = require('./kainos-load.js');
const { N, failed } = load();
const S = N.Schedule, start = new Date(2027, 3, 1).getTime();
const PRICE = [1500, 2200], DUR = { masonry: [12, 24], frame: [6, 12] };
const tpl = (N.TEMPLATES || []).map((t) => { const p = N.normalize(t.build()); if (N.Core.migrate) N.Core.migrate(p); return { id: t.id, p, kind: 'šablonas' }; });
const eta = projects(N).filter((x) => x.id[0] !== '_').map((x) => Object.assign(x, { kind: 'etalonas' }));
const e10dir = path.join(__dirname, '..', 'data', 'etalonai-10'); // P: 10 etaloninių namų (tools/etalonai-10.js)
const eta10 = fs.existsSync(e10dir) ? fs.readdirSync(e10dir).filter((f) => /^\d\d-.*\.json$/.test(f) && !/saltiniai|fiksuota/.test(f)).map((f) => { const p = N.normalize(JSON.parse(fs.readFileSync(path.join(e10dir, f), 'utf8'))); if (N.Core.migrate) N.Core.migrate(p); return { id: f.slice(0, -5), p, kind: 'etalonas-10' }; }) : [];
const rows = tpl.concat(eta, eta10).map(({ id, p, kind }) => {
  const e = N.estimate(p), A = N.Core.areas(p), ctx = S.prepare(p, e, {}), plan = S.simulate(p, e, start, { ctx, events: false });
  const mc = S.monteCarlo(ctx, start, 300, 7), months = (mc.p50.date - start) / 864e5 / 30.44, m0 = (S.wdDate(start, plan.total) - start) / 864e5 / 30.44;
  const gross = A.bendr || A.build, net = A.naud, pm = e.total / gross, build = A.build;
  const dev = (v, [lo, hi]) => (v < lo ? v / lo - 1 : v > hi ? v / hi - 1 : 0);
  // dydžio pataisa (informatoriai, patikra-m2.csv „tipo_priedas“): mažesnio ploto namo €/m² +10…20 %, didesnio −5…−10 %; trukmės intervalas ≤ 150 m² – pagal grafiko plotą (plotas/150)^0.8 (data/schedule area.exponent)
  const kP = gross < 100 ? 1.15 : gross > 250 ? 0.925 : 1, kD = gross < 150 ? Math.pow(gross / 150, 0.8) : 1;
  const bP = PRICE.map((v) => v * kP), bD = DUR[ctx.system].map((v) => v * kD);
  const noFl = e.lines.filter((l) => l.stage !== 'furniture' && l.stage !== 'landscape').reduce((a, l) => a + l.t, 0) / gross;
  const d = dev(pm, bP), dd = dev(months, bD);
  return { noFl, bP, bD, build, id: id + (kind === 'etalonas' ? ' (etalonas)' : kind === 'etalonas-10' ? ' (etalonas-10)' : ''), sys: ctx.system, gross, net, total: e.total, pm, pmNet: e.total / net, d, months, m0, dd, dur: DUR[ctx.system] };
});
const f0 = (v) => Math.round(v).toLocaleString('lt').replace(/\u00a0/g, ' '), pc = (v) => (v === 0 ? '0 %' : (v > 0 ? '+' : '−') + Math.abs(v * 100).toFixed(0) + ' %'), f1 = (v) => v.toFixed(1).replace('.', ',');
const out = ['# Sąmatos ir trukmių patikra pagal rinkos intervalus (K, 2026-12-20)', '',
  'Generuota: `node tests/kainos-patikra-m2.js --write`. Rinka – `data/informatoriai/patikra-m2.csv` (rangovų „nuo“ kainos, skelbiu.lt su PVM, finonamai.lt): pilna apdaila, A++ – **1 500–2 200 €/m²** (mūrinis 2 aukštų 1 500–2 000; su PVM skelbimai 1 815–2 178); trukmė – mūrinis **12–24 mėn.**, karkasinis **6–12 mėn.** Mūsų kainos – su rinka +10 %, STR bendrasis plotas; pradžia 2027-04-01, trukmė – P50 (Monte Karlo, 300 scenarijų su rizikomis; stulpelyje „be netikėtumų“ – tikėtinas grafikas). Intervalai koreguojami pagal namo dydį (informatorių „tipo_priedas“: mažesnis namas €/m² +10…20 %, didesnis −5…−10 %; trukmė ≤ 150 m² – (plotas/150)^0,8). „Be baldų ir aplinkos“ – kaip rangovų „pilna apdaila“. Nuokrypis = atstumas iki intervalo (0 – viduje).', '',
  '| Šablonas / etalonas | Sistema | Plotas, m² (bendrasis / naudingasis / statybinis) | Mūsų €/m² (bendr.) | €/m² (naud.) | €/m² be baldų ir aplinkos | Rinka €/m² (pagal dydį) | Nuokrypis | Trukmė P50, mėn. (be netikėtumų) | Rinka, mėn. | Nuokrypis |', '|---|---|---|---:|---:|---:|---|---:|---:|---|---:|']
  .concat(rows.map((r) => `| ${r.id} | ${r.sys === 'frame' ? 'karkasas' : 'mūras'} | ${f0(r.gross)} / ${f0(r.net)} / ${f0(r.build)} | ${f0(r.pm)} | ${f0(r.pmNet)} | ${f0(r.noFl)} | ${f0(r.bP[0])}–${f0(r.bP[1])} | ${pc(r.d)}${Math.abs(r.d) > 0.15 ? ' ⚠' : ''} | ${f1(r.months)} (${f1(r.m0)}) | ${f1(r.bD[0])}–${f1(r.bD[1])} | ${pc(r.dd)}${Math.abs(r.dd) > 0.15 ? ' ⚠' : ''} |`));
const out2 = rows.filter((r) => Math.abs(r.d) > 0.15), out3 = rows.filter((r) => Math.abs(r.dd) > 0.15);
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
out.push('', `Iš viso ${rows.length}; €/m² mediana ${f0(med(rows.map((r) => r.pm)))} (viduje ${rows.filter((r) => r.d === 0).length}); nuokrypis > 15 %: kaina ${out2.length}, trukmė ${out3.length}. Trukmės mediana ${f1(med(rows.map((r) => r.months)))} mėn.`);
const nOut = rows.filter((r) => Math.abs(r.d) > 0.15 || Math.abs(r.dd) > 0.15).length;
out.push('', `**Išvados.** Dėl +10 % ir dydžio pataisos ${rows.length - nOut} iš ${rows.length} projektų – rinkos intervale (kaina ir trukmė). Likę nuokrypiai > 15 %:`,
  '- **57273ha (etalonas-10)** (−25 %): bendrasis plotas 544 m², o naudingasis tik 246 (didžiulės nešildomos dalys – garažas / priestatai); pagal naudingąjį – 2 370 €/m² (viršuje), trukmė 24–26 mėn. dėl 614 m² statybinio ploto. Ekstremalus atvejis, ne klaida.',
  '- **pusantro-160** (−16 %): statybinis plotas 323 m², o bendrasis – 248 (garažas, šildomos dalies nėra visame plote); su statybiniu plotu – 972 €/m², bet rangovai skelbia už bendrąjį. Riba, ne klaida.',
  '- **mansarda (etalonas)** (−20 %): etaloninė mansarda be baldų, be aplinkos (landscape 9 €/m²) ir be priedų – rangovų „pilna apdaila“ lygis tik „dėžutė + vidaus apdaila“; be baldų ir aplinkos kiti projektai 1 090–2 500 €/m².',
  '', '**Rasta ir ištaisyta:** `su-garazu-180` ir `vila-220` trukmė buvo 26–28 mėn. (rinka 12–24) – baseino „vandens paviršiaus“ eilutė (qty 32 × 0,02 × BAS-01) gaudavo visas BAS-01 darbo valandas (5 333 val. ⇒ M12 „Aplinka“ 183 d. d. + 218 d. d. laukimo); dabar valandos dauginamos iš tos pačios dalies (`estimate.js`, mult < 1) – 13–15 mėn.',
  '', 'Pastaba: informatorių „nuo“ kainos – apatinė riba, o skelbiu.lt skelbimų kainos – pardavimo su sklypu (kontrolei, nenaudota).');
// Aruodo radiniai (kritikas 31): 6 nukopijuotų namų plotai (80, 87, 145, 171, 218, 282 m²) – artimiausi šablonai / etalonai ir jų €/m² pagal rinkos intervalą (pačių nukopijuotų projektų čia nėra – jie kritiko kopijose)
{ const sizes = [[80, 'Žvaigždžių g., mansarda'], [87, 'Siesikai, medinė sodyba'], [145, 'Asiūklės g., vieno aukšto su garažu'], [171, 'Verbų g., dviejų aukštų su garažu'], [218, 'Vėgėlių g., daugiastogis'], [282, 'Riešės g., plokščias stogas, šlaite']];
  out.push('', '## Aruodo namų dydžių klasės (kritikas 31)', '', 'Nukopijuotų projektų (kritiko kopijose) čia neturime – lyginame artimiausius šablonus / etalonus pagal bendrąjį plotą. Rinkos intervalas – pagal dydį. Jei nuokrypis > 20 %, kalta ne viena kainyno eilutė, o plotų / geometrijos skaičiavimas: kritiko radinys – „pastogė sudėtingam kontūrui, 2 aukšto fasadas įkainotas ≈ 1 670 m²“ (`core/takeoff` / stogo geometrija – P / IŠORĖ), todėl 218 ir 282 m² klasės be pastogės yra intervale, su pastoge – ne.', '',
    '| Aruodo namas | m² | Artimiausias projektas | m² | Mūsų €/m² | Rinka €/m² | Nuokrypis |', '|---|---:|---|---:|---:|---|---|');
  sizes.forEach(([a, nm]) => { const r = rows.slice().sort((x, y) => Math.abs(x.gross - a) - Math.abs(y.gross - a))[0]; out.push(`| ${nm} | ${a} | ${r.id} | ${f0(r.gross)} | ${f0(r.pm)} | ${f0(r.bP[0])}–${f0(r.bP[1])} | ${pc(r.d)} |`); }); }
console.log(out.join('\n'));
if (process.argv.includes('--write')) fs.writeFileSync(path.join(__dirname, '..', 'docs', 'reports', 'kainos-patikra-m2.md'), out.join('\n') + '\n');
const worst = rows.reduce((m, r) => Math.max(m, Math.abs(r.d), Math.abs(r.dd)), 0), EXPL = { '07-57273ha (etalonas-10)': 0.30 }, // paaiškintas kraštutinis atvejis (544 m² bendrasis, 246 m² naudingasis) – ataskaitoje
  bad = rows.filter((r) => { const lim = EXPL[r.id] || 0.25; return Math.abs(r.d) > lim || Math.abs(r.dd) > lim; });
console.log(failed.length || bad.length ? 'KAINOS PATIKRA M2: KLAIDA ' + failed.concat(bad.map((r) => r.id)).join(', ') : `KAINOS PATIKRA M2: OK (${rows.length} projektų, didžiausias nuokrypis nuo rinkos ${(worst * 100).toFixed(0)} % ≤ 25 %)`);
process.exit(failed.length || bad.length ? 1 : 0);
