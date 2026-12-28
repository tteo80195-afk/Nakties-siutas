/* PAGRINDINIS (naujokas R2, R37, R42): (a) gido „Parodyk už mane“ paruošto namo nekeičia (patalpos, angos, kaina), o žingsnį galima tęsti; tuščiame lape –
   kambarį nubrėžia; (b) statybos pradžioje (8 diena) ir „be stogo“ apatiniame aukšte nepiešiama nė viena paslėpta dalis (langai ir durys nekabo ore).
   Paleidimas: node tests/p-gidas-statyba.js [šablonai per kablelį] */
const L = require('./kokybe/lib.js');
const R = L.checker('p-gidas-statyba');
(async () => {
  const A = await L.open({ viewport: { width: 1440, height: 900 } }), pg = A.pg, W = (t) => pg.waitForTimeout(t);
  const sum = () => pg.evaluate(() => { const p = N.App.p; return { r: p.rooms.length, o: p.openings.length, c: Math.round(N.Core.derive(p).cost.total) }; });
  await L.openTpl(pg, 'seimos-100'); await W(800);
  const a = await sum(); const bus = [];
  for (const id of ['walls', 'openings']) {
    await pg.evaluate((id) => { const M = N.Mission; if (!M.state()) M.start(true); const st = M.state(); st.on = true; st.chosen = true; st.i = M.STEPS.findIndex((s) => s.id === id) - 1; st.ready = true; M.next(); }, id); await W(900);
    const b = await pg.$('[data-ms="demo"]'); if (b) await pg.evaluate(() => document.querySelector('[data-ms="demo"]').click());
    await W(2600);
    bus.push([id, !!b, await pg.evaluate(() => { const e = document.querySelector('[data-ms="ok"]'); return !!e && !e.disabled; })]);
  }
  const b = await sum();
  R.chk(JSON.stringify(a) === JSON.stringify(b), `gidas „Parodyk už mane“ paruošto namo nekeičia: ${JSON.stringify(a)} → ${JSON.stringify(b)}`, 'P');
  R.chk(bus.every((x) => x[1] && x[2]), 'po parodymo galima tęsti („Toliau“)', 'P', JSON.stringify(bus));
  await pg.evaluate(() => { N.Mission.stop && N.Mission.stop(); });
  // iki 10 s laukiama, kol vaizdas perpiešiamas (suliejimų matomumas atnaujinamas piešiant kadrą); sena klaida nepraeina ir po to
  const bad = async () => { let n = 0; for (let k = 0; k < 20; k++) { n = await bad0(); if (!n) break; await pg.evaluate(() => { N.App.v3.dirty = true; }); await W(500); } return n; };
  const bad0 = () => pg.evaluate(() => (N.App.v3._glMerged || []).filter((m) => m.visible).reduce((s, m) => s + (m.userData.srcList || []).filter((o) => (o.userData.glTop || o).userData.viewVis === false).length, 0));
  for (const id of (process.argv[2] || 'su-rusiu,dviaukstis-180').split(',')) {
    await L.openTpl(pg, id); await W(2500);
    let n = 0; for (let k = 0; k < 24 && !n; k++) { n = await pg.evaluate(() => { N.App.v3.dirty = true; return (N.App.v3._glMSrc || []).length; }); await W(500); }
    await pg.evaluate(() => { const v = N.App.v3; v.setFocusLevel(Math.min(...N.App.p.levels.map((l) => l.idx))); v.setCutaway(true); v.dirty = true; }); await W(1800);
    const x = await bad(); await pg.evaluate(() => { N.App.v3.setCutaway(false); N.App.setStep('build'); }); await W(700);
    await pg.evaluate(() => document.querySelector('[data-act="simstart"]').click()); await W(1500);
    await pg.evaluate(() => { const s = N.App.p.sim; s.day = 8; s.status = 'paused'; N.App.applyStage(); }); await W(1800);
    const y = await bad();
    R.chk(n > 0 && x === 0 && y === 0, `${id}: paslėptų dalių piešiama – be stogo ${x}, statybos 8 dieną ${y} (sulieta ${n})`, 'P');
  }
  await A.close(); R.summary();
})().catch((e) => { console.log('P-GIDAS-STATYBA: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
