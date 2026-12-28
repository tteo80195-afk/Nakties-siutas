#!/usr/bin/env node
/* E5: šablonų kainos kortelėms – iš anksto apskaičiuotos, kad šablonų langas nelauktų sąmatos.
   Naršyklėje (playwright) kiekvienam šablonui (29 esami + N.TEMPLATES_PLUS) apskaičiuoja kainą taip, kaip ją rodys kainos
   juostelė atidarius šabloną (N.TplPlus.computePrice: build → furnCheckFix / „Nuimti baldus“ → N.Core.derive(p).cost.total,
   be rezervo GRK-06): [su baldais, be baldų]. Įrašo app/js/p-sablonai-kainos.js: N.TPL_PRICES = { key, p }, kur key – kainų
   versija (N.PRICES_REV + N.PRICES maiša, N.TplPlus.pricesKey). Pasikeitus kainoms ar kodui – kortelės perskaičiuoja tingiai.
   Paleidimas: node tools/sablonai-kainos.js   (po sablonai-import.js / sablonai-gen.js arba pakeitus kainas; ~2–4 min) */
const fs = require('fs'), path = require('path');
const L = require('./sablonai-lib');

(async () => {
  const { b, pg, srv, errs } = await L.openApp();
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id).concat(N.TEMPLATES_PLUS.map((t) => t.id)));
  // raktas – kaip ką tik atidarytoje programoje (N.PRICES_REV 1): kainų maiša prieš skaičiavimą, nes kuriant namus sąrašas papildomas (e1228: buvo keyOk false)
  const hash = (await pg.evaluate(() => N.TplPlus.pricesKey())).split('|')[1], key = '1|' + hash;
  const out = {};
  const t0 = Date.now();
  for (let i = 0; i < ids.length; i += 10) {
    const part = await pg.evaluate((ids) => {
      const r = {};
      ids.forEach((id) => {
        const t = N.TEMPLATES.find((x) => x.id === id) || N.TplPlus.find(id);
        try { r[id] = [N.TplPlus.computePrice(t, 'keep'), N.TplPlus.computePrice(t, 'off')]; } catch (e) { r[id] = null; }
      });
      return r;
    }, ids.slice(i, i + 10));
    Object.assign(out, part);
    if ((i + 10) % 50 === 0) console.log(`  … ${Math.min(i + 10, ids.length)}/${ids.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  const bad = ids.filter((id) => !out[id] || !(out[id][0] > 0));
  bad.forEach((id) => { console.log('  ✗ ' + id); delete out[id]; });
  const lines = Object.keys(out).map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(out[id])},`);
  fs.writeFileSync(path.join(L.ROOT, 'app', 'js', 'p-sablonai-kainos.js'),
    `/* E5: šablonų kainos kortelėms (id → [su baldais, be baldų], €, be rezervo) – tools/sablonai-kainos.js, ranka nekeisti.\n   key – kainų versija (N.TplPlus.pricesKey); nesutapus kortelės kainas perskaičiuoja fone. */\nwindow.N = window.N || {};\nN.TPL_PRICES = { key: ${JSON.stringify(key)}, p: {\n${lines.join('\n')}\n} };\n`);
  console.log(`KAINOS: ${Object.keys(out).length}/${ids.length}` + (errs.length ? ' · pageerror: ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  process.exit(bad.length ? 1 : 0);
})();
