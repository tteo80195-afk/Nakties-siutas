#!/usr/bin/env node
/* K3: 29 bazinių šablonų (N.TEMPLATES, app/js/templates.js) pataisos – kad atsidarytų be normų ir konstrukcijų įspėjimų:
   plieninės sąramos didelėms angoms, energinė klasė A++, gegnių žingsnis / gulekšniai, perdangų atramos (laikanti siena, sija,
   kolona), langai (evakuacinis, šviesa). Apskaičiuojama naršyklėje (tools/sablonai-lib.js polishOne) ir įrašoma
   app/js/p-sablonai-baziniai.js (N.TPL_BASE_FIX[id]) – templates.js build() jas pritaiko (N.TplPlus.applyFix).
   Išveda lentelę: šablonas | pataisos | sąmata prieš → po (docs/golden-changes.md); likę įspėjimai – geometrija (taisyti templates.js).
   Paleidimas: node tools/sablonai-baziniai.js   (po jo – node tools/sablonai-kainos.js, node tests/golden.js --check / --write) */
const fs = require('fs'), path = require('path');
const L = require('./sablonai-lib');

(async () => {
  const { b, pg, srv, errs } = await L.openApp();
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const FIX = {}, rows = [];
  for (const id of ids) {
    const r = await pg.evaluate(`(${L.polishOne.toString()})({ base: ${JSON.stringify(id)} })`);
    if (r.d.fix) FIX[id] = r.d.fix;
    const cost = await pg.evaluate(({ id, fix }) => {
      const t = N.TEMPLATES.find((x) => x.id === id), f0 = N.TPL_BASE_FIX;
      const tot = (f) => { N.TPL_BASE_FIX = Object.assign({}, f0 || {}); if (f) N.TPL_BASE_FIX[id] = f; else delete N.TPL_BASE_FIX[id]; const p = N.normalize(t.build()); if (N.furnCheckFix) { N.furnCheckFix(p, { any: true }); if (f && f.items) { const g = N.TPL_BASE_FIX[id]; N.TplPlus.afterFurn(p, id); void g; } } p._rev = (p._rev || 0) + 1; return N.Core.derive(p).cost.total; };
      try { return [tot(null), tot(fix)]; } finally { N.TPL_BASE_FIX = f0; }
    }, { id, fix: r.d.fix || null });
    const f = r.d.fix || {}, what = [];
    if (f.open) what.push('plieninės sąramos didelėms angoms');
    if (f.ex || f.ut || f.frame) what.push('A++: ' + Object.keys(Object.assign({}, f.ex, f.ut)).concat(f.frame ? ['langai ' + f.frame] : []).join(', '));
    if (f.roof) what.push('stogas ' + JSON.stringify(f.roof));
    if (f.bear) what.push(f.bear.length + ' sienos laikančios');
    if (f.sup) what.push(f.sup.filter((s) => s.kind === 'beam').length + ' sijos, ' + f.sup.filter((s) => s.kind === 'column').length + ' kolonos');
    if (f.ops) what.push(f.ops.length + ' langų pakeitimai');
    if (f.rwin) what.push('stoglangiai / frontonėliai');
    if (f.items) what.push(f.items.length + ' mansardos baldai patraukti / žemesni / pašalinti');
    rows.push({ id, what: what.join('; ') || '–', c0: cost[0], c1: cost[1], left: r.left });
    console.log(`${id} | ${what.join('; ') || '–'} | ${Math.round(cost[0])} → ${Math.round(cost[1])} € (${cost[1] - cost[0] >= 0 ? '+' : ''}${Math.round(cost[1] - cost[0])})${r.left.length ? ' | LIEKA: ' + r.left.join('; ') : ''}`);
  }
  if (errs.length) console.log('PAGEERROR: ' + errs.slice(0, 5).join(' | '));
  const txt = `/* K3: bazinių šablonų (app/js/templates.js) pataisos – kad atsidarytų be normų ir konstrukcijų įspėjimų (N.TplPlus.applyFix).\n   Sugeneruota tools/sablonai-baziniai.js – ranka nekeisti. */\nwindow.N = window.N || {};\nN.TPL_BASE_FIX = {\n${Object.keys(FIX).map((k) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(FIX[k]) + ',').join('\n')}\n};\n`;
  fs.writeFileSync(path.join(L.ROOT, 'app/js/p-sablonai-baziniai.js'), txt);
  fs.writeFileSync(path.join(L.ROOT, 'docs/reports/k3-baziniai-po.txt'), rows.map((r) => `${r.id} | ${r.what} | ${Math.round(r.c0)} → ${Math.round(r.c1)} € (${r.c1 - r.c0 >= 0 ? '+' : ''}${Math.round(r.c1 - r.c0)})${r.left.length ? ' | lieka: ' + r.left.join('; ') : ''}`).join('\n') + '\n');
  console.log(`ĮRAŠYTA app/js/p-sablonai-baziniai.js: ${Object.keys(FIX).length} šablonų pataisos; be įspėjimų ${rows.filter((r) => !r.left.length).length}/${rows.length}`);
  await b.close(); srv.close();
})();
