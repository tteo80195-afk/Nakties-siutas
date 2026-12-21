/* KOKYBĖ 16: šablonų galerija (BAIGTA 24; KELIONE 3: kiekvienam filtrų deriniui ≥ 5 labai skirtingų šablonų).
   (1) Rodoma visi 323: N.TEMPLATES + N.TplPlus.all(); paslėpti (meta.bad) išvardijami.
   (2) Deriniai aukštai {1 (su 1,5), 2, 3} × rūsiai {0, 1, 2} × miegamieji {≤ 2, 3, 4, 5+} = 36 – kiekviename ≥ 5 rodomų šablonų.
   Trukmė ~30 s. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-sablonu-galerija');

(async () => {
  const A = await L.open();
  const r = await A.pg.evaluate(() => {
    const raw = (N.TPL_INF || []).concat(N.TPL_GEN || []), bad = raw.filter((d) => !d || !d.meta || d.meta.bad);
    const shown = N.TEMPLATES.concat(N.TplPlus.all());
    const cnt = {};
    for (const t of shown) {
      let m = null; try { m = t.meta || (N.TplPlus.metaOfProject ? N.TplPlus.metaOfProject(N.normalize(t.build())) : null); } catch (e) { m = null; }
      if (!m) continue;
      const fl = String(m.fl) === '1.5' ? '1' : String(m.fl), b = +m.bed || 0, bed = b <= 2 ? '≤2' : b >= 5 ? '5+' : String(b), k = `${fl}a/${+m.bas || 0}r/${bed}m`;
      cnt[k] = (cnt[k] || 0) + 1;
    }
    const combos = [];
    for (const fl of ['1', '2', '3']) for (const bas of [0, 1, 2]) for (const bed of ['≤2', '3', '4', '5+']) { const k = `${fl}a/${bas}r/${bed}m`; combos.push([k, cnt[k] || 0]); }
    return { total: N.TEMPLATES.length + raw.length, shown: shown.length, hidden: bad.map((d) => (d && (d.id || d.name)) || '?'), hiddenWhy: bad.map((d) => (d && d.meta && (d.meta.badWhy || d.meta.why || d.meta.bad)) || '').slice(0, 12), few: combos.filter((c) => c[1] < 5) };
  });
  console.log(`šablonų rodoma ${r.shown} iš ${r.total}; paslėpti ${r.hidden.length}: ${r.hidden.join(', ')}`);
  console.log(`derinių < 5: ${r.few.length} iš 36 – ${r.few.map((c) => c[0] + ' ' + c[1]).join(', ')}`);
  R.chk(!r.hidden.length && r.shown >= 323, `(1) rodoma ${r.shown} iš ${r.total}, paslėpta ${r.hidden.length}`, 'P', r.hidden.join(', '));
  R.chk(!r.few.length, `(2) derinių su < 5 šablonų: ${r.few.length} iš 36`, 'P', r.few.map((c) => c[0] + ' ' + c[1]).join(', '));
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-SABLONU-GALERIJA: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
