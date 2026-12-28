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
    // naujokas R10: „Viduje“ apsisukus aplink kamera neįsiremia į sieną (žvilgsnio kryptimi iki kambario krašto ≥ 80 cm; anksčiau 21–87 cm)
    const lk = await pg.evaluate(async () => {
      const v = N.App.v3, p = N.App.p, G = N.G, out = [];
      for (const r of p.rooms.filter((x) => !N.isOutdoor(x) && x.level === 0 && x.pts.length > 3)) {
        v.insideView(r, 167); await new Promise((q) => setTimeout(q, 700));
        const el = v.renderer.domElement, R0 = el.getBoundingClientRect(), ev = (t, x) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: R0.left + x, clientY: R0.top + 300, button: 0, buttons: t === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'mouse' }));
        let min = 1e9; const X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        ev('pointerdown', 100);
        for (let k = 1; k <= 60; k++) {
          ev('pointermove', 100 + k * 25);
          const c = v.cam.position, d = v.cam.getWorldDirection(new THREE.Vector3()), h = Math.hypot(d.x, d.z) || 1, q = [c.x * 100, c.z * 100], e = [q[0] + d.x / h * 3000, q[1] + d.z / h * 3000];
          r.pts.forEach((a, i) => { const b = r.pts[(i + 1) % r.pts.length], s1 = X(a, b, q), s2 = X(a, b, e); if (s1 * s2 < 0 && X(q, e, a) * X(q, e, b) < 0) min = Math.min(min, 3000 * s1 / (s1 - s2)); });
        }
        ev('pointerup', 1600); out.push([r.name || r.type, Math.round(min)]);
      }
      return out;
    });
    const arti = lk.filter((x) => x[1] < 80);
    R.chk(lk.length > 0 && !arti.length, `${id}: „Viduje“ apsisukus iki sienos ≥ 80 cm (${lk.length} kambariai, mažiausiai ${Math.min(...lk.map((x) => x[1]))} cm)`, 'P', JSON.stringify(arti));
    const q = ['a', 'b', 'c', 'd', 'e'], bad = q.filter((k) => r[k].head !== r[k].exp || r[k].sh !== r[k].exp);
    R.chk(!bad.length, `${id}: juostelės kaina = sąmata po keitimo, „Atšaukti“, „Grąžinti“ (${q.map((k) => r[k].head).join(' → ')})`, 'P', bad.map((k) => k + ': ' + r[k].head + ' / ' + r[k].sh + ' ≠ ' + r[k].exp).join(', '));
    R.chk(r.a.exp === r.c.exp && r.a.it === r.c.it, `${id}: „Atšaukti“ grąžina pradinę būseną (${r.a.exp} → ${r.c.exp})`, 'P');
    R.chk(r.a.dur === r.e.dur, `${id}: atidarius „Sąmatą“ trukmė nesikeičia (${r.a.dur} → ${r.e.dur})`, 'P');
    R.chk(r.on[1] > 0 && r.on[0] === r.on[1], `${id}: be stogo iš viršaus matomi vidaus daiktai: ${r.on.join(' iš ')} (su stogu piešiama ${r.off[0]})`, 'P');
  }
  await A.close(); R.summary();
})().catch((e) => { console.log('P-ATSAUKIMAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
