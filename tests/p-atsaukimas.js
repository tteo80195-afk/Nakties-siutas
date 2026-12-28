/* PAGRINDINIS (naujokas R1, R3): „Atšaukti“ ir „Grąžinti“ – ta pati kaina visur; nuėmus stogą vaizde iš viršaus matomi baldai.
   (a) atidarius šabloną, pakeitus stogą, atšaukus ir grąžinus: juostelės kaina = N.Core.derive(p).cost.total kiekvienu žingsniu;
   (b) po „Atšaukti“ kaina ir baldai – tokie kaip atidarius;  (c) trukmė juostelėje nepasikeičia vien atidarius „Sąmatą“;
   (d) nuėmus stogą (vaizdas iš viršaus) vidaus daiktai piešiami, stogą grąžinus – vėl nepiešiami (našumas).
   Paleidimas: node tests/p-atsaukimas.js [šablonai per kablelį] */
const L = require('./kokybe/lib.js');
const R = L.checker('p-atsaukimas');
(async () => {
  const A = await L.open({}), pg = A.pg;
  for (const id of (process.argv[2] || 'seimos-100,su-rusiu').split(',')) {
    await L.openTpl(pg, id); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async () => {
      const W = (t) => new Promise((q) => setTimeout(q, t)), key = () => JSON.stringify(N.App.p.items.map((i) => [i.cat, i.x, i.y, i.rot || 0]));
      // laukiama, kol juostelė suskaičiuoja kainą ir trukmę dabartinei projekto versijai
      const st = async () => { await W(1200); for (let k = 0; k < 60; k++) { await W(150); const S = N.Shell, e = document.querySelector('#pstrip'); if (e && +e.dataset.rev === (N.App.p._rev || 0) && S._price && S._price.durKey === S._price.key) break; } const c = N.Core.derive(N.App.p).cost.total; return { exp: N.Core.money(c), sh: N.Core.money(N.Shell.price().total), head: document.querySelector('#psum').textContent, dur: document.querySelector('#pdur').textContent, it: key(), roof: N.App.p.roof.type }; };
      const a = await st(); N.App.p.roof.type = a.roof === 'hip' ? 'gable' : 'hip'; N.App.commit();
      const b = await st(); N.App.undo(); const c = await st(); N.App.redo(); const d = await st(); N.App.undo(); await st();
      N.App.setStep('cost'); const e = await st(); N.App.setStep('interior');
      const v = N.App.v3; v.setMode && v.mode === 'walk' && v.setMode('orbit'); await W(600);
      const vis = () => { let n = 0, m = 0; v.root.children.forEach((o) => { const u = o.userData || {}; if (u.part === 'item' && (u.stage === 'furniture' || u.stage === 'interior') && u.viewVis !== false && !(o.isInstancedMesh && o.count === 0)) { n++; if (o.visible && o.layers.test(v.cam.layers) || u.glMerged && !(v._glCulled || []).includes(o)) m++; } }); return [m, n]; };
      const cut = async (on) => { v.setCutaway(on); v.dirty = true; await W(1500); return vis(); };
      return { a, b, c, d, e, on: await cut(true), off: await cut(false) };
    });
    const q = ['a', 'b', 'c', 'd', 'e'], bad = q.filter((k) => r[k].head !== r[k].exp || r[k].sh !== r[k].exp);
    R.chk(!bad.length, `${id}: juostelės kaina = sąmata po keitimo, „Atšaukti“, „Grąžinti“ (${q.map((k) => r[k].head).join(' → ')})`, 'P', bad.map((k) => k + ': ' + r[k].head + ' / ' + r[k].sh + ' ≠ ' + r[k].exp).join(', '));
    R.chk(r.a.exp === r.c.exp && r.a.it === r.c.it, `${id}: „Atšaukti“ grąžina pradinę būseną (${r.a.exp} → ${r.c.exp})`, 'P');
    R.chk(r.a.dur === r.e.dur, `${id}: atidarius „Sąmatą“ trukmė nesikeičia (${r.a.dur} → ${r.e.dur})`, 'P');
    R.chk(r.on[1] > 0 && r.on[0] === r.on[1], `${id}: be stogo iš viršaus matomi vidaus daiktai: ${r.on.join(' iš ')} (su stogu piešiama ${r.off[0]})`, 'P');
  }
  await A.close(); R.summary();
})().catch((e) => { console.log('P-ATSAUKIMAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
