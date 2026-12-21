/* KOKYBĖ 14: namas matomas 3D „Iš viršaus“ ir „Išorė“ (koordinatoriaus SKUBU: kadre tik dangus ir rudas rūkas).
   Tikras langas 1440 × 900 ir 1600 × 900, kaip vartotojas: šablonas atidaromas, 3D – „Iš viršaus“ (numatytasis vaizdas po atidarymo)
   ir žingsnis „Išorė“ (N.App.setStep('out')); kadras nuskaitomas iš tikros drobės po įprasto kadro.
   (1) Geometrija: 24 × 15 spindulių tinklelis per drobę – kiek pataiko į namą (sienos, stogas, fasadas, angos, pamatai). Riba: „Išorė“ ≥ 15 %, „Iš viršaus“ (visas sklypas) ≥ 4 %.
   (2) Vaizdas: tuose taškuose spalva turi skirtis nuo rūko / dangaus spalvos (scene.fog.color) – ΔRGB > 30 ≥ 60 % namo taškų
       (kitaip namas „paskendęs“ rūke). (3) Visoje drobėje ne dangus / rūkas ≥ 25 % taškų.
   Šablonai: jaukus-80, dviaukstis-180, vila-220. Trukmė ~1,5 min. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-namas-matomas');
const HOUSE = /^(shell|roof|facade|openings|found|slab)/;

const MEASURE = async () => {
  const v = N.App.v3, T = THREE, r = v.renderer, c = r.domElement;
  v.dirty = true; for (let i = 0; i < 6; i++) await new Promise((res) => requestAnimationFrame(res));
  // kadras – tas pats, kaip įprastas (su vaizdo poslinkiu, jei atvertas 2D langelis)
  const fs = v._fsOn ? v._fsOn() : null;
  if (fs) v.cam.setViewOffset(c.width, c.height, -fs.dx * c.width / fs.W, -fs.dy * c.height / fs.H, c.width, c.height);
  r.render(v.scene, v.cam);
  const W = 240, H = Math.round(W * c.height / c.width), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); x.drawImage(c, 0, 0, W, H); const px = x.getImageData(0, 0, W, H).data;
  const fog = v.scene.fog ? v.scene.fog.color : new T.Color('#dfe9f2'), f = [fog.r * 255, fog.g * 255, fog.b * 255];
  const rc = new T.Raycaster(); let n = 0, house = 0, distinct = 0, notSky = 0;
  const vis = (o) => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; };
  const objs = v.root.children.filter((o) => o.visible);
  for (let i = 0; i < 24; i++) for (let j = 0; j < 15; j++) {
    const u = (i + 0.5) / 24, w = (j + 0.5) / 15; n++;
    rc.setFromCamera(new T.Vector2(u * 2 - 1, -(w * 2 - 1)), v.cam);
    const h = rc.intersectObjects(objs, true).find((q) => vis(q.object) && !(q.object.material && q.object.material.transparent && q.object.material.opacity < 0.3));
    const k = (Math.floor(w * H) * W + Math.floor(u * W)) * 4, dc = Math.max(Math.abs(px[k] - f[0]), Math.abs(px[k + 1] - f[1]), Math.abs(px[k + 2] - f[2]));
    if (dc > 30) notSky++;
    if (!h) continue;
    let st = ''; for (let q = h.object; q && q !== v.root; q = q.parent) if (q.userData && q.userData.stage) { st = String(q.userData.stage); break; }
    if (/^(shell|roof|facade|openings|found|slab)/.test(st)) { house++; if (dc > 30) distinct++; }
  }
  if (fs) v.cam.clearViewOffset();
  return { house: +(house / n).toFixed(3), distinct: house ? +(distinct / house).toFixed(2) : 0, notSky: +(notSky / n).toFixed(2), fog: '#' + fog.getHexString(), fogFar: v.scene.fog ? v.scene.fog.far : null, cam: v.cam.position.toArray().map((q) => +q.toFixed(1)) };
};

(async () => {
  const t0 = Date.now();
  for (const vp of [{ width: 1440, height: 900 }, { width: 1600, height: 900 }]) {
    const A = await L.open({ viewport: vp });
    for (const id of ['jaukus-80', 'dviaukstis-180', 'vila-220']) {
      await L.openTpl(A.pg, id);
      await A.pg.waitForTimeout(1200);
      for (const [vn, fn] of [['Iš viršaus', () => { N.App.setStep && N.App.setStep('plan'); N.App.setCamType('top'); }], ['Išorė', () => { N.App.setStep('out'); N.App.setCamType && N.App.setCamType('top'); }]]) {
        await A.pg.evaluate(`(${fn.toString()})()`);
        await A.pg.waitForFunction(() => !N.App.v3._tw && !N.App.v3._busy, null, { timeout: 15000 }).catch(() => {});
        await A.pg.waitForTimeout(1500);
        const r = await A.pg.evaluate(MEASURE);
        const tag = `${vp.width}×${vp.height} ${id} „${vn}“`;
        const minH = vn === 'Išorė' ? 0.15 : 0.04; // „Iš viršaus“ rodomas visas sklypas – namas mažesnis
        R.chk(r.house >= minH, `(1) ${tag}: namas kadre ${Math.round(r.house * 100)} % (≥ ${minH * 100} %)`, 'P', r);
        R.chk(r.house < 0.02 || r.distinct >= 0.6, `(2) ${tag}: namas neskendi rūke – ${Math.round(r.distinct * 100)} % namo taškų skiriasi nuo rūko ${r.fog}`, 'GRAFIKA LAUKAS', r);
        R.chk(r.notSky >= 0.25, `(3) ${tag}: ne dangus / rūkas ${Math.round(r.notSky * 100)} % kadro (≥ 25 %)`, 'P', r);
        if (process.env.KOKYBE_V) console.log(tag, JSON.stringify(r));
      }
    }
    await A.close();
  }
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
})().catch((e) => { console.log('KOKYBE-NAMAS-MATOMAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
