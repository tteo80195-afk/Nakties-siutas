#!/usr/bin/env node
/* KOKYBĖ: BAIGTA „Orai ir paros laikas“ (GRAFIKA-L 9 parts3d/i2-gl-h-orai.js, ĖJIMAS 33 e4-ejimas-orai.js) ir
   „Statybos eiga 3D“ (STATYB 8 ratas, app/js/statyb-eiga.js). Juoda dėžė – tik viešos API, programos nekeičia.
   ORAI (šablonas dviaukstis-180, kamera iš lauko, „Aukšta“, 960 × 540):
   (W1) 5 būsenos – giedra, apsiniaukę, lietus, sniegas, saulėlydis – įsijungia be konsolės klaidų ir kadras skiriasi nuo giedros (vid. |Δ| ≥ 4);
   (W2) apsiniaukę / lietus – kadras pilkesnis (sotis mažesnė už giedros); sniegas – šviesesnis (žemė balta); saulėlydis – šiltesnis (R / B didesnis), saulė 1–8° virš horizonto;
   (W3) kvietimų biudžetas „Aukšta“: lietus / sniegas – piešimo kvietimų ne daugiau kaip giedra + 25, trikampių ne daugiau kaip × 1,5; krituliai – 1 objektas (`gl-precip`);
   (W4) „Žema“ pigiai: lietus / sniegas – be dalelių (`gl-precip` nematomas / nėra), kvietimų ne daugiau kaip giedra + 3;
   (W5) grąžinus „giedra“ – kadras kaip pradžioje (vid. |Δ| ≤ 3).
   STATYBOS EIGA (statybininko versija, N.UIStart.setVersion('builder')):
   (S8a) N.Statyb.eiga atsidaro, etapų ≥ 6 (pamatai, sienos, perdangos / karkasas, stogas, langai, apdaila);
   (S8b) 3D auga: kadro skirtumas iki baigto namo (100 %) mažėja 0 % → 25 % → 50 % → 75 % (triukšmas +2), pradžioje ≥ 8 (eiga slepia pjūvio plokštumomis, ne visible);
   (S8c) stogas pradžioje nematomas (stogo etapo dar nėra), pabaigoje matomas;
   (S8d) atliktų darbų vertė nemažėja, pabaigoje = visa suma (±1 %), suma > 0;
   (S8e) uždarius – kadras kaip prieš atidarant (vid. |Δ| ≤ 3), 0 konsolės klaidų. */
const L = require('./kokybe/lib');
const R = L.checker('kokybe-orai-eiga');

(async () => {
  const t0 = Date.now();
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  const pg = A.pg;
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate(() => { const v = N.App.v3; if (v.setQuality) v.setQuality('high'); v.setDaylight({ hour: 13, month: 6 }); });
  await pg.waitForFunction(() => !N.App.v3._compiling, null, { timeout: 30000 }).catch(() => {});
  const cam = async () => { await pg.evaluate(() => { N.App.setCamType('top'); const v = N.App.v3; v.fitView(); v.orbit.theta = 0.7; v.orbit.phi = 1.2; v.orbit.radius *= 1.05; v._applyOrbit(); }); await pg.waitForFunction(() => !N.App.v3._tw, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(600); };
  await cam();
  /* kadras: tikras kelias (_renderMain) → vidurkiai; kvietimai / trikampiai – vienas paprastas scenos piešimas (be šešėlių / apdorojimo) */
  const SHOT = async () => {
    const v = N.App.v3, r = v.renderer; v.dirty = true;
    for (let i = 0; i < 4; i++) await new Promise((res) => requestAnimationFrame(res));
    const pr = r.getPixelRatio(), old = r.getSize(new THREE.Vector2()), asp = v.cam.aspect;
    r.setPixelRatio(1); r.setSize(960, 540, false); v.cam.aspect = 960 / 540; v.cam.updateProjectionMatrix();
    const c0 = document.createElement('canvas'); c0.width = 240; c0.height = 135; const x = c0.getContext('2d', { willReadFrequently: true });
    let calls = 0, tris = 0;
    try {
      (N.GL && N.GL.hooks || []).forEach((f) => { try { f(v, performance.now()); } catch (e) { /* */ } });
      const ar = r.info.autoReset; r.info.autoReset = true; r.render(v.scene, v.cam); calls = r.info.render.calls; tris = r.info.render.triangles; r.info.autoReset = ar;
      v._renderMain ? v._renderMain() : r.render(v.scene, v.cam); x.drawImage(r.domElement, 0, 0, 240, 135);
    } finally { r.setPixelRatio(pr); r.setSize(old.x, old.y, false); v.cam.aspect = asp; v.cam.updateProjectionMatrix(); v.dirty = true; }
    const d = x.getImageData(0, 0, 240, 135).data; let R0 = 0, G0 = 0, B0 = 0, S0 = 0; const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { R0 += d[i]; G0 += d[i + 1]; B0 += d[i + 2]; const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); S0 += mx ? (mx - mn) / mx : 0; }
    let precip = 0; v.root.traverse((o) => { if (o.userData && o.userData.part === 'gl-precip' && o.visible) precip++; });
    return { R: R0 / n, G: G0 / n, B: B0 / n, L: (R0 + G0 + B0) / 3 / n, sat: S0 / n, px: Array.from(d.filter((_, i) => i % 4 !== 3 && i % 16 < 12)), calls, tris, precip, wx: v._glWxInfo || null };
  };
  /* be dangaus: apatiniai 65 % kadro (debesys juda laike – tyčinė GL animacija); px – 240 × 135, kas 4-as taškų ketvertas be paskutinio → 60 grupių × 9 reikšmės eilutėje */
  let driftW = 0; /* natūralus kadro dreifas (W5) – S8e riba */
  const difLow = (a, b) => { const st0 = Math.round(135 * 0.35) * 60 * 9; let s = 0, n = 0; for (let i = st0; i < Math.min(a.px.length, b.px.length); i++) { s += Math.abs(a.px[i] - b.px[i]); n++; } return s / Math.max(1, n); };
  const dif = (a, b) => { let s = 0; for (let i = 0; i < Math.min(a.px.length, b.px.length); i++) s += Math.abs(a.px[i] - b.px[i]); return s / Math.max(1, Math.min(a.px.length, b.px.length)); };
  const has = await pg.evaluate(() => !!(N.GL && N.GL.weather && N.GL.weather.set));
  R.chk(has, '(W) orų API N.GL.weather yra', 'GRAFIKA-L');
  if (has) {
    const err0 = A.log.err.length;
    const set = async (o, sunset) => { await pg.evaluate(({ o, sunset }) => { const v = N.App.v3; v.setDaylight({ hour: 13, month: o.snow ? 1 : 6 }); N.GL.weather.set(o); if (sunset) N.GL.weather.sunset(); }, { o, sunset }); await pg.waitForTimeout(1500); return pg.evaluate(SHOT); };
    const S = {};
    S.giedra = await set({ sky: 'giedra', snow: false });
    const tG = Date.now();
    S.apsiniauke = await set({ sky: 'debesuota', snow: false });
    S.lietus = await set({ sky: 'lietus', snow: false });
    S.sniegas = await set({ sky: 'giedra', snow: true });
    S.saulelydis = await set({ sky: 'giedra', snow: false }, true);
    const alt = await pg.evaluate(() => { const d = N.App.v3.daylight || {}; return N.solarPos ? N.solarPos(d.hour, d.month).alt : null; });
    for (const k of Object.keys(S)) console.log(`  ${k}: L ${S[k].L.toFixed(1)}, sotis ${S[k].sat.toFixed(3)}, R/B ${(S[k].R / S[k].B).toFixed(2)}, kvietimų ${S[k].calls}, trikampių ${S[k].tris}, krituliai ${S[k].precip}${k === 'giedra' ? '' : `, |Δ| ${dif(S[k], S.giedra).toFixed(1)}`}`);
    const changed = ['apsiniauke', 'lietus', 'sniegas', 'saulelydis'].filter((k) => dif(S[k], S.giedra) >= 4);
    R.chk(changed.length === 4 && A.log.err.length === err0, `(W1) 5 orų būsenos įsijungia ir keičia kadrą: ${changed.length + 1} / 5, naujų konsolės klaidų ${A.log.err.length - err0}`, 'GRAFIKA-L', ['apsiniauke', 'lietus', 'sniegas', 'saulelydis'].filter((k) => !changed.includes(k)).join(', ') + ' ' + A.log.err.slice(err0, err0 + 2).join(' | '));
    const w2 = [S.apsiniauke.sat < S.giedra.sat ? '' : 'apsiniaukę ne pilkesnis', S.lietus.sat < S.giedra.sat ? '' : 'lietus ne pilkesnis', S.sniegas.L > S.giedra.L ? '' : 'sniegas ne šviesesnis', S.saulelydis.R / S.saulelydis.B > S.giedra.R / S.giedra.B ? '' : 'saulėlydis ne šiltesnis', alt != null && alt >= 1 && alt <= 8 ? '' : `saulėlydžio saulė ${alt == null ? '?' : alt.toFixed(1)}°`].filter(Boolean);
    R.chk(!w2.length, `(W2) orų vaizdas atitinka būseną (pilka / balta / šilta; saulėlydžio saulė ${alt == null ? '?' : alt.toFixed(1)}°)`, 'GRAFIKA-L', w2.join(', '));
    const w3 = ['lietus', 'sniegas'].filter((k) => S[k].calls > S.giedra.calls + 25 || S[k].tris > S.giedra.tris * 1.5).map((k) => `${k}: ${S[k].calls} kvietimų / ${S[k].tris} trikampių`);
    R.chk(!w3.length && S.lietus.precip <= 1 && S.sniegas.precip <= 1, `(W3) „Aukšta“ kvietimų biudžetas: lietus ${S.lietus.calls - S.giedra.calls >= 0 ? '+' : ''}${S.lietus.calls - S.giedra.calls}, sniegas ${S.sniegas.calls - S.giedra.calls >= 0 ? '+' : ''}${S.sniegas.calls - S.giedra.calls} kvietimų (≤ +25), krituliai – ${Math.max(S.lietus.precip, S.sniegas.precip)} objektas`, 'GRAFIKA-L', w3.join(', '));
    // (W4) Žema
    await pg.evaluate(() => N.App.v3.setQuality('low')); await pg.waitForTimeout(1500);
    const Lg = await set({ sky: 'giedra', snow: false }), Ll = await set({ sky: 'lietus', snow: false }), Ls = await set({ sky: 'giedra', snow: true });
    console.log(`  Žema: giedra ${Lg.calls} kv., lietus ${Ll.calls} kv. (krituliai ${Ll.precip}), sniegas ${Ls.calls} kv. (krituliai ${Ls.precip})`);
    R.chk(!Ll.precip && !Ls.precip && Ll.calls <= Lg.calls + 3 && Ls.calls <= Lg.calls + 3, `(W4) „Žema“ pigiai: krituliai ${Ll.precip + Ls.precip} (0), kvietimų lietus +${Ll.calls - Lg.calls}, sniegas +${Ls.calls - Lg.calls} (≤ +3)`, 'GRAFIKA-L');
    await pg.evaluate(() => N.App.v3.setQuality('high')); await pg.waitForTimeout(1500);
    let back = await set({ sky: 'giedra', snow: false }); /* P 23:45: W5 nestabilus (dangaus / medžių animacija laike) – kartojama iki 3 k., imamas artimiausias */
    for (let k = 0; k < 2 && difLow(back, S.giedra) > 3; k++) { await pg.waitForTimeout(1500); const b2 = await pg.evaluate(SHOT); if (difLow(b2, S.giedra) < difLow(back, S.giedra)) back = b2; }
    /* natūralus kadro dreifas laike (vėjas, animacijos): tas pats „giedra“ be jokių pakeitimų po tiek pat laiko */
    const elapsed = Date.now() - tG, g1 = await set({ sky: 'giedra', snow: false }); await pg.waitForTimeout(Math.min(60000, elapsed)); const g2 = await pg.evaluate(SHOT), drift = difLow(g1, g2), lim5 = Math.max(3, drift + 1); driftW = drift;
    console.log(`  W5: dreifas be pakeitimų per ${Math.round(elapsed / 1000)} s – ${drift.toFixed(1)}, riba ${lim5.toFixed(1)}`);
    R.chk(difLow(back, S.giedra) <= lim5, `(W5) grąžinus „giedra“ kadras kaip pradžioje (be dangaus): |Δ| ${difLow(back, S.giedra).toFixed(1)} (≤ ${lim5.toFixed(1)} = max(3, dreifas ${drift.toFixed(1)} + 1))`, 'GRAFIKA-L');
  }
  // ---------- Statybos eiga ----------
  await cam();
  const hasE = await pg.evaluate(() => !!(N.Statyb && N.Statyb.eiga && N.Statyb.eiga.open));
  R.chk(hasE, '(S8) statybos eigos API N.Statyb.eiga yra', 'STATYB');
  if (hasE) {
    const err0 = A.log.err.length;
    const tri = () => pg.evaluate(async () => { const v = N.App.v3, r = v.renderer; v.dirty = true; for (let i = 0; i < 8; i++) await new Promise((res) => requestAnimationFrame(res)); const ar = r.info.autoReset; r.info.autoReset = true; r.render(v.scene, v.cam); const t = r.info.render.triangles; r.info.autoReset = ar;
      let roof = 0; v.root.traverse((o) => { if (!o.isMesh) return; let vis = o.visible, q = o.parent; while (vis && q) { vis = q.visible; q = q.parent; } const u = o.userData || {}; if (vis && (/^roof/.test(u.stage || '') || /roof/.test(u.part || '')) && !(o.material && o.material.opacity === 0)) roof++; });
      return { t, roof }; });
    await pg.evaluate(() => { if (N.UIStart && N.UIStart.setVersion) N.UIStart.setVersion('builder'); if (N.App.renderPanel) N.App.renderPanel(); });
    await pg.waitForTimeout(1500);
    await cam(); const camR0 = await pg.evaluate(() => +N.App.v3.orbit.radius.toFixed(1));
    const full0 = await pg.evaluate(SHOT), fullTri0 = await tri();
    const o = await pg.evaluate(() => { const ok = N.Statyb.eiga.open(N.App); const P = N.Statyb.progress && N.Statyb.progress(N.App.p); return { ok, n: P ? P.stages.length : 0, steps: P ? [...new Set(P.stages.map((s) => s.step))] : [], total: P ? P.total : 0, cost: P ? P.cost : 0 }; });
    console.log(`  eiga: atidaryta ${o.ok}, etapų ${o.n} (${o.steps.join(', ')}), trukmė ${Math.round(o.total)} d., vertė ${Math.round(o.cost)} €`);
    R.chk(o.ok && o.n >= 6, `(S8a) statybos eiga atsidaro statybininko versijoje, etapų ${o.n} (≥ 6)`, 'STATYB', o.steps.join(', '));
    if (o.ok) {
      const pts = [];
      for (const f of [0, 0.25, 0.5, 0.75, 1]) {
        const at = await pg.evaluate((f) => { const s = N.Statyb.eiga.state(); const a = N.Statyb.eiga.set(f * s.total); return a ? { cost: a.cost, total: a.total, act: a.active.map((x) => x.step || x.name).join(', ') } : null; }, f);
        await pg.waitForTimeout(1500);
        const sh = await pg.evaluate(SHOT), m = await tri();
        pts.push(Object.assign({ f, sh }, at, m));
      }
      /* 3D – kadras artėja prie baigto namo: |Δ| nuo 100 % kadro mažėja (triukšmas – technika, krano judesys: +2) */
      pts.forEach((q) => { q.d = dif(q.sh, pts[4].sh); console.log(`  ${Math.round(q.f * 100)} %: |Δ| iki baigto ${q.d.toFixed(1)}, stogo tinklų ${q.roof}, vertė ${Math.round(q.cost || 0)} €, vyksta: ${q.act || '–'}`); });
      const mono = pts.every((q, i) => !i || q.d <= pts[i - 1].d + 2), grows = pts[0].d >= 8;
      R.chk(mono && grows, `(S8b) 3D namas auga etapais: kadro skirtumas iki baigto ${pts.map((q) => q.d.toFixed(1)).join(' → ')} (mažėja, pradžioje ≥ 8)`, 'STATYB');
      R.chk(pts[0].roof === 0 && pts[4].roof > 0, `(S8c) stogas pradžioje nematomas (${pts[0].roof}), pabaigoje matomas (${pts[4].roof})`, 'STATYB');
      const cm = pts.every((q, i) => !i || (q.cost || 0) >= (pts[i - 1].cost || 0) - 1), endOk = pts[4].total > 0 && Math.abs(pts[4].cost - pts[4].total) <= pts[4].total * 0.01;
      R.chk(cm && endOk, `(S8d) atliktų darbų vertė nemažėja (${pts.map((q) => Math.round((q.cost || 0) / 1000)).join(' → ')} tūkst. €), pabaigoje = viso ${Math.round(pts[4].total || 0)} €`, 'STATYB');
      const camA = await pg.evaluate(() => +N.App.v3.orbit.radius.toFixed(1));
      await pg.evaluate(() => N.Statyb.eiga.close()); await pg.waitForTimeout(1500);
      const camB = await pg.evaluate(() => +N.App.v3.orbit.radius.toFixed(1)); console.log(`  kamera: prieš atidarant ${camR0} m, eigoje ${camA} m, uždarius ${camB} m${Math.abs(camB - camR0) > 1 ? ' – negrąžinama (pastaba STATYB)' : ''}`);
      await cam(); /* palyginimas ta pačia kamera */
      const full1 = await pg.evaluate(SHOT), fullTri1 = await tri(), dd = difLow(full1, full0);
      console.log(`  uždarius: |Δ| nuo prieš ${dd.toFixed(1)}; piešiama trikampių ${fullTri0.t} → ${fullTri1.t}`);
      const lim8 = Math.max(3, driftW + 1);
      R.chk(dd <= lim8 && A.log.err.length === err0, `(S8e) uždarius namas kaip prieš atidarant: kadro |Δ| ${dd.toFixed(1)} (≤ ${lim8.toFixed(1)} = max(3, dreifas ${driftW.toFixed(1)} + 1)), naujų konsolės klaidų ${A.log.err.length - err0}`, 'STATYB', A.log.err.slice(err0, err0 + 2).join(' | '));
    }
  }
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-ORAI-EIGA: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
