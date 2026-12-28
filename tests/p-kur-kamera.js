#!/usr/bin/env node
/* P (e1228 6): „Viduje / Lauke“ atitinka tikrą kameros vietą; išėjus iš vaikščiojimo į kitą žingsnį – viso namo vaizdas.
   Etalonas skaičiuojamas testo pusėje: kamera viduje, jei ji patalpos kontūre ir tarp grindų bei lubų.
   node tests/p-kur-kamera.js [šablonas,…] – lygiagrečiam paleidimui po vieną */
const L = require('./kokybe/lib.js'), R = L.checker('p-kur-kamera');
const STATE = () => {
  const A = N.App, v = A.v3, c = v.cam.position, G = N.G, T = THREE;
  const r = A.p.rooms.find((q) => !N.isOutdoor(q) && G.inPoly([c.x * 100, c.z * 100], q.pts) && c.y * 100 > N.levelZ(A.p, q.level) && c.y * 100 < N.levelZ(A.p, q.level) + N.getLevel(A.p, q.level).height);
  v.cam.updateMatrixWorld(); let n = 0, m = 0;
  A.p.rooms.filter((q) => !N.isOutdoor(q)).forEach((q) => q.pts.forEach((p) => { const z = new T.Vector3(p[0] / 100, N.levelZ(A.p, q.level) / 100, p[1] / 100).project(v.cam); n++; if (Math.abs(z.x) <= 1 && Math.abs(z.y) <= 1 && z.z < 1) m++; }));
  return { io: document.querySelector('#whereIO').textContent, crumb: document.querySelector('#whereCrumb').textContent, tikra: r ? 'Viduje' : 'Lauke', namas: Math.round(m / n * 100), mode: v.mode, tw: !!v._tw };
};
(async () => {
  const A = await L.open({ viewport: { width: 900, height: 560 } }), pg = A.pg;
  for (const id of process.argv[2] ? process.argv[2].split(',') : ['seimos-100', 'dviaukstis-180']) {
    await L.openTpl(pg, id); await pg.waitForTimeout(900);
    const st = async (vard, f, visas) => {
      await pg.evaluate(f); await pg.waitForFunction(() => !N.App.v3._tw, null, { timeout: 15000, polling: 100 }).catch(() => {}); await pg.waitForTimeout(400);
      const s = await pg.evaluate(STATE);
      R.chk(s.io === s.tikra, `${id} ${vard}: žyma „${s.io}“ = kameros vieta „${s.tikra}“`, 'P', s);
      if (visas) R.chk(s.namas >= 95 && s.mode === 'orbit', `${id} ${vard}: matomas visas namas (${s.namas} % kampų)`, 'P', s);
    };
    await st('planas iš viršaus', () => {}, true);
    await st('Vidus', () => N.App.setStep('finish'));
    await st('Vidus → rodyti visą namą', () => N.App.v3.fitView(), true);
    await st('Išorė', () => N.App.setStep('out'));
    for (const [z, n] of [['cost', 'Sąmata'], ['plan', 'Planas'], ['out', 'Išorė']]) {
      await st('vaikščioti prie durų', () => N.App.startWalkAt(null, 'first'));
      await st(`vaikščioti → ${n}`, `N.App.setStep('${z}')`, true);
    }
  }
  R.chk(!A.log.err.length, 'konsolėje klaidų nėra', 'P', A.log.err.slice(0, 3).join(' | '));
  await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
