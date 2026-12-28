/* KOKYBĖ 18: statybininko versija (BAIGTA skyrius „Statybininko versija“; savininkas 2026-12-21 „Padaryk ir statybininko versiją“).
   (V) Perjungus Paprasta ↔ Statybininkams (N.UIStart.setVersion) projektas ir kaina tie patys, niekas nepametama;
       paprastoje statybininko dalykų (.builder-only) nesimato, statybininko – matosi.
   Bruožai 1–7 – „yra / iš dalies / nėra“ pagal tai, ką programa iš tikrųjų pateikia (duomenys D, registrai, 3D, dokumentai):
     1 konstrukcijų sluoksniai ir U vertės (sienos, perdangos, stogas, grindys ant grunto, pamatai) + 3D pjūvis;
     2 laikantys elementai (sijos, sąramos, kolonos, tarpatramiai, „reikia konstruktoriaus“);
     3 inžinerija plane ir 3D (šildymas, vėdinimas, vanduo / nuotekos, elektra);
     4 energinė klasė (A+ / A++);
     5 kiekiai, darbo valandos, Ganto grafikas, pirkimai, savikaina;
     6 STR normos su formulėmis;
     7 dokumentai su konstrukcijų ir inžinerijos lapais.
   Trukmė ~1 min. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-statybininkas');

(async () => {
  const A = await L.open();
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  // (V) versijų perjungimas
  const v = await pg.evaluate(async () => {
    const strip = (p) => { const q = JSON.parse(JSON.stringify(p)); delete q.ui; delete q._rev; delete q.updated; delete q.saved; return JSON.stringify(q); };
    const vis = () => [...document.querySelectorAll('.builder-only')].filter((e) => e.offsetParent || e.getClientRects().length).length;
    const st = async (ver) => { N.UIStart.setVersion(ver); await new Promise((r) => setTimeout(r, 600)); if (N.App.renderPanel) N.App.renderPanel(); await new Promise((r) => setTimeout(r, 300)); return { p: strip(N.App.p), price: Math.round(N.Shell.price().total), vis: vis(), all: document.querySelectorAll('.builder-only').length }; };
    const out = [];
    for (const step of ['plan', 'cost']) {
      if (N.App.setStep) N.App.setStep(step); await new Promise((r) => setTimeout(r, 500));
      const s0 = await st('simple'), b = await st('builder'), s1 = await st('simple');
      out.push({ step, sameP: s0.p === b.p && b.p === s1.p, price: [s0.price, b.price, s1.price], simpleVis: s0.vis, builderVis: b.vis, all: b.all });
    }
    return out;
  });
  for (const x of v) {
    R.chk(x.sameP, `(V) „${x.step}“: perjungus Paprasta ↔ Statybininkams projektas nepakinta`, 'P', x);
    R.chk(x.price[0] === x.price[1] && x.price[1] === x.price[2], `(V) „${x.step}“: kaina ta pati (${x.price.join(' / ')} €)`, 'P', x);
    R.chk(x.simpleVis === 0, `(V) „${x.step}“: paprastoje statybininko dalykų nesimato (matomų .builder-only ${x.simpleVis})`, 'P', x);
  }
  R.chk(v.some((x) => x.builderVis > 0), `(V) statybininko versijoje statybininko dalys matosi (${v.map((x) => x.step + ' ' + x.builderVis).join(', ')})`, 'P', v);
  // 1–7 bruožai (statybininko versijoje)
  const f = await pg.evaluate(async () => {
    N.UIStart.setVersion('builder'); await new Promise((r) => setTimeout(r, 500));
    const p = N.App.p, D = N.Core.derive(p), o = {};
    // 1: sluoksniai ir U – iš D (sienos D.walls[].layers, perdangos D.slabs, stogai D.roofs, pamatai / grindys D.struct)
    const js = (x) => JSON.stringify(x || '').toLowerCase();
    const lay = (x) => /"layers"|sluoks/.test(js(x)), uv = (x) => /"u"\s*:|"uval|"u_|w\/m²k|w\/\(m²k\)/.test(js(x));
    const W = Object.values(D.walls || {}), SL = D.slabs || [], RF = D.roofs || [], ST = D.struct || {};
    const txt = js(N.STRUCT_RULES);
    /* 2026-12-28: grindys ant grunto ir pamatai yra D.constructions.floor / .found (statyb-derive.js), ne D.struct – D.struct jų niekada neturėjo,
       todėl ankstesnis matas rodė „nėra“, nors programoje jos yra (dviaukstis-180: floor 6 sluoksniai U 0,133; found 4 sluoksniai U 0,316). */
    const C1 = D.constructions || {};
    const elem = (k) => !!(C1[k] && Array.isArray(C1[k].layers) && C1[k].layers.length >= 2 && C1[k].layers.every((l) => l.name && l.t != null) && Number.isFinite(C1[k].u) && C1[k].u > 0 && C1[k].u < 3);
    o[1] = { sienos: W.some((w) => w.layers) && uv(W.map((w) => w.layers)) && elem('wall'), perdangos: lay(SL) && uv(SL) && elem('slab'), stogas: lay(RF) && uv(RF) && elem('roof'), grindys: elem('floor'), pamatai: elem('found'), pjuvis: !!N.PerspSection, sienuSluoksniai: W.some((w) => w.layers) };
    const slabs = D.slabs || [];
    let nr = []; try { nr = N.Norms.check(p) || []; } catch (e) { /* */ }
    o[2] = { sijos: !!(N.STRUCT_RULES && N.STRUCT_RULES.beam), kolonos: !!(N.STRUCT_RULES && N.STRUCT_RULES.column), saramos: /sąram|lintel/.test(txt + JSON.stringify(N.STRUCT_RULES || {}).toLowerCase()), tarpatramiai: slabs.some((s) => s.maxSpan != null && s.limit != null), konstruktorius: JSON.stringify(N.Norms.RULE_LIST || nr).includes('konstruktori') };
    const E = N.Eng || {}, et = (Object.keys(E).join(' ') + ' ' + JSON.stringify(Object.keys(N.ITEMS).filter((k) => /rad|boiler|heatpump|recup|vent|sink|wc|toilet|socket|switch|lizd|jungikl|elec/i.test(k)))).toLowerCase();
    o[3] = { sildymas: /heat|šild|rad|boiler|heatpump/.test(et), vedinimas: /vent|recup|rekup/.test(et), vanduo: /water|vand|sink|wc|toilet|drain|nuotek/.test(et), elektra: /elec|socket|switch|lizd|jungikl/.test(et), mep3d: !!(N.App.v3 && N.App.v3.mep) };
    o[4] = { klase: D.energy && D.energy.cls, klasiu: N.ENERGY_CLASSES ? Object.keys(N.ENERGY_CLASSES).join('/') : '' };
    const C = D.cost || {};
    o[5] = { kiekiai: !!(D.takeoff && D.takeoff.lines && D.takeoff.lines.length), valandos: C.hours != null, ganto: !!(N.Schedule && (N.Schedule.plan || N.Schedule.animPlan)), pirkimai: !!N.Orders, savikaina: C.net != null || C.base != null };
    /* 2026-12-28: N.Norms.check() grąžina tik radinius (pažeidimus), ne taisykles – formulės yra D.norms.rules[i].formula (šaltinis – .ref).
       „yra“ tik jei KIEKVIENA taisyklė turi formulę ir šaltinį. */
    const rules = (D.norms && D.norms.rules) || [];
    const noF = rules.filter((r) => !String(r.formula || '').trim()).length, noR = rules.filter((r) => !String(r.ref || '').trim()).length;
    o[6] = { normu: rules.length, be_formules: noF, be_saltinio: noR, formules: rules.length >= 20 && !noF && !noR };
    const Dr = N.Drawings || {}, dt = (JSON.stringify(Object.keys(Dr)) + JSON.stringify(Dr.SHEETS || Dr.sheets || Dr.LIST || '')).toLowerCase();
    o[7] = { brezinys: !!N.Drawings, pdf: !!N.exportPDF, konstrukcijos: /konstruk|struct|pjūv|section|mazg|detal/.test(dt), inzinerija: /inžiner|eng|mep|šild|elektr|vand|vėdin/.test(dt), raw: dt.slice(0, 200) };
    return o;
  });
  const lvl = (o, keys) => { const ok = keys.filter((k) => o[k]).length; return ok === keys.length ? 'yra' : ok ? 'iš dalies' : 'nėra'; };
  const rows = [
    [1, 'konstrukcijų sluoksniai ir U vertės, 3D pjūvis', lvl(f[1], ['sienos', 'perdangos', 'stogas', 'grindys', 'pamatai', 'pjuvis']), f[1]],
    [2, 'laikantys elementai (sijos, sąramos, kolonos, tarpatramiai, „reikia konstruktoriaus“)', lvl(f[2], ['sijos', 'saramos', 'kolonos', 'tarpatramiai', 'konstruktorius']), f[2]],
    [3, 'inžinerija plane ir 3D (šildymas, vėdinimas, vanduo / nuotekos, elektra)', lvl(f[3], ['sildymas', 'vedinimas', 'vanduo', 'elektra', 'mep3d']), f[3]],
    [4, 'energinė klasė A+ / A++', f[4].klase ? (/A\+/.test(f[4].klase) ? 'yra' : 'iš dalies') : 'nėra', f[4]],
    [5, 'kiekiai, darbo valandos, Ganto grafikas, pirkimai, savikaina', lvl(f[5], ['kiekiai', 'valandos', 'ganto', 'pirkimai', 'savikaina']), f[5]],
    [6, 'STR normos su formulėmis ir šaltiniu', f[6].formules ? 'yra' : f[6].normu > f[6].be_formules ? 'iš dalies' : 'nėra', f[6]],
    [7, 'dokumentai su konstrukcijų ir inžinerijos lapais', lvl(f[7], ['brezinys', 'pdf', 'konstrukcijos', 'inzinerija']), f[7]],
  ];
  for (const [n, name, st, d] of rows) { console.log(`S${n} ${st}: ${name} – ${JSON.stringify(d).slice(0, 220)}`); R.chk(st === 'yra', `S${n} ${name}: ${st}`, n === 1 || n === 4 ? 'STATYBININKAS' : n === 5 ? 'K' : 'P', d); }
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-STATYBININKAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
