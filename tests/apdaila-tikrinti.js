/* VIDUS 3: „N tikrinti“ ką tik atidarytame šablone – paspaudus ženklelį aišku, ko trūksta, ir VIENAS mygtukas tai sutvarko.
   Šablonai (imtis; APD_KAS=10 – kas 10-tas, APD_VISI=1 – visi): spaudžiamas zonos ženklelis, tada eilutės mygtukas; tikrinama, kad zonos ženklelis dingsta
   (Vidus, Aplinka) arba atveria reikiamą lauką (Išorė: aukščio riba). Naršyklėje, tikrais paspaudimais. node tests/apdaila-tikrinti.js */
const L = require('./kokybe/lib.js');
const R = L.checker('apdaila-tikrinti');
(async () => {
  const A = await L.open();
  const pg = A.pg;
  const all = await pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  const ids = process.env.APD_KAS ? all.filter((_, i) => i % +process.env.APD_KAS === 0) : process.env.APD_VISI ? all : ['cabin-40', 'seimos-100', 'barn-15', 'mansarda-130', 'su-rusiu', 'inf-1a-0r-5m-02'].filter((i) => all.includes(i));
  const count = (z) => pg.evaluate((z) => { const b = document.querySelector(`#steps .zc[data-zc="${z}"]`); return b && b.offsetParent !== null ? parseInt(b.textContent, 10) || 0 : 0; }, z);
  const openList = async (z) => { await pg.click(`#steps .zc[data-zc="${z}"]`); await pg.waitForSelector('#pb .zi-u', { timeout: 5000 }); };
  const bad = { in: [], site: [], reg: [], cost: [] };
  let n = 0, strLeft = 0;
  for (const id of ids) {
    await pg.evaluate((id) => { N.App.newFromTemplate(id); }, id);
    await pg.waitForTimeout(400);
    n++;
    const t0 = await pg.evaluate(() => N.estimate(N.App.p).total);
    for (const [z, rule] of [['in', 'lux'], ['site', 'fire']]) {
      if (!(await count(z))) continue;
      try {
        await openList(z);
        await pg.click(`#pb .zi-u[data-zirule="${rule}"] button`, { timeout: 5000 });
        await pg.waitForTimeout(350);
        const left = await count(z);
        if (left) bad[z].push(`${id}: po paspaudimo liko ${left}`);
      } catch (e) { bad[z].push(`${id}: ${e.message.split('\n')[0]}`); }
    }
    const t1 = await pg.evaluate(() => N.estimate(N.App.p).total);
    if (Math.abs(t1 - t0) > 1) bad.cost.push(`${id}: ${Math.round(t0)} → ${Math.round(t1)}`);
    const h8 = await pg.evaluate(() => N.Norms.checklist(N.App.p).some((c) => c.state === 'nepatikrinta' && c.codes[0] === 'height8'));
    if (h8) {
      try {
        await openList('out');
        await pg.click('#pb .zi-u[data-zirule="height8"] button', { timeout: 5000 });
        await pg.waitForTimeout(350);
        const foc = await pg.evaluate(() => { const el = document.activeElement; if (!el || el.id !== 'f-rg-hRidge' || el.offsetParent === null) return false; const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
        if (!foc) bad.reg.push(`${id}: aukščio ribos laukas neparodytas`);
        else {
          await pg.fill('#f-rg-hRidge', '12'); await pg.press('#f-rg-hRidge', 'Tab'); await pg.waitForTimeout(350);
          const still = await pg.evaluate(() => N.Norms.checklist(N.App.p).some((c) => c.state === 'nepatikrinta' && c.codes[0] === 'height8'));
          if (still) bad.reg.push(`${id}: įvedus ribą liko „nepatikrinta“`);
        }
      } catch (e) { bad.reg.push(`${id}: ${e.message.split('\n')[0]}`); }
    }
    strLeft += await pg.evaluate(() => (N.Norms.checklist(N.App.p).some((c) => c.state === 'nepatikrinta' && /^str-/.test(c.codes[0])) ? 1 : 0));
  }
  R.chk(n === ids.length, `atidaryta šablonų: ${n}`, 'APDAILA');
  R.chk(!bad.in.length, `Vidus: vienas mygtukas nuima visus „tikrinti“ (nepavyko ${bad.in.length} iš ${n})`, 'APDAILA', bad.in.slice(0, 4).join(' | '));
  R.chk(!bad.site.length, `Aplinka: vienas mygtukas nuima „tikrinti“ (nepavyko ${bad.site.length} iš ${n})`, 'APDAILA', bad.site.slice(0, 4).join(' | '));
  R.chk(!bad.reg.length, `Išorė: „aukščio riba“ mygtukas atveria lauką ir įvedus pastaba dingsta (nepavyko ${bad.reg.length})`, 'APDAILA', bad.reg.slice(0, 4).join(' | '));
  R.chk(!bad.cost.length, `mygtukai nekeičia sąmatos sumos (${bad.cost.length} pakito)`, 'APDAILA', bad.cost.slice(0, 4).join(' | '));
  R.chk(!A.log.err.length, `konsolėje klaidų: ${A.log.err.length}`, 'APDAILA', A.log.err.slice(0, 3).join(' | '));
  console.log(`(informacija) „perdangos klojimo kryptis“ (str) liko ${strLeft} šablonuose – reikia core/structure.js pataisos (→ PAGRINDINIS)`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('APDAILA-TIKRINTI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
