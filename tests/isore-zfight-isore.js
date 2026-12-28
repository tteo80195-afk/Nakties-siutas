/* IŠORĖ (BAIGTA 10): IŠORĖS geometrijoje (kaimynų namai, kampinės lentos × langų apvadai) nėra sutampančių plokštumų.
   Detektorius – tas pats KOKYBĖS (g) blokas iš tests/kokybe-sablonai.js.  node tests/isore-zfight-isore.js   („ISORE ZFIGHT: OK n/n“) */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'kokybe-sablonai.js'), 'utf8');
const body = (src.slice(src.indexOf('  // (g) z-fighting'), src.indexOf('out.zfTri = tri;')) + '\n }')
  .replace("s = (u.stage || '') + '/' + (u.part || '');", "s = (u.stage || '') + '/' + (u.part || '') + (u.zone ? '/' + u.zone : '');");
const IDS = ['mansarda-130', 'g-1-0-2-3', 'g-1-1-3-2', 'g-1-1-5-2', 'inf-1a-0r-3m-01'];
let okN = 0, failN = 0;
(async () => {
  const A = await L.open();
  for (const id of IDS) {
    await L.openTpl(A.pg, id);
    const r = await A.pg.evaluate((b) => { const out = { zf: [] }; new Function('out', 'v', 'T', 'zf', 'N', b)(out, N.App.v3, window.THREE, true, N); return out.zf; }, body);
    const mine = r.filter((s) => /env-neighbors|cornerboard|\/trim/.test(s));
    if (mine.length) { failN++; console.log(`KLAIDA ${id}: ${mine.slice(0, 3).join(' | ')}`); } else { okN++; console.log(`OK   ${id}`); }
  }
  if (A.log.err.length) { failN++; console.log('KLAIDA konsolė: ' + A.log.err.slice(0, 3).join(' | ')); }
  await A.close();
  console.log(`ISORE ZFIGHT: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${IDS.length}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
