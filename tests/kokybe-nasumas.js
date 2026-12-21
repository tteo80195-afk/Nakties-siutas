/* KOKYBĖ 4: našumas – FPS, kadro laikas, draw calls, trikampiai, atmintis per šablonus ir kokybės lygius.
   Matuojama sukant orbitinę kamerą 2,5 s ir 2 s einant trečiu asmeniu name; kokybė „įprasta“ ir „aukšta“ (v3.setHighQuality);
   kompiuteris „vidutinis“ (be lėtinimo) ir „silpnas“ (CDP Emulation.setCPUThrottlingRate ×4).
   Ribos (testas krenta viršijus):
     – FPS vidurkis ≥ 60 vidutiniame, ≥ 30 silpname; 1 % lėčiausių kadrų ≤ 50 ms (strigimas) vidutiniame;
       FPS tikrinamas tik su tikru GPU. Programinis GPU (SwiftShader, llvmpipe – konteineris, CI) FPS neatspindi:
       tada FPS tik išvedamas, o krenta – pagal CPU dalį ir biudžetus žemiau. Priverstinai: KOKYBE_FPS_GRIEZTAI=1.
     – CPU dalis (renderer.render JS laikas, p95): ≤ 8 ms vidutiniame, ≤ 16 ms silpname (kitaip 60 / 30 FPS nepasiekiami jokiu GPU);
     – draw calls ≤ 800, trikampiai ≤ 1 500 000 per kadrą; JS atmintis ≤ 400 MB; geometrijų ≤ 4000, tekstūrų ≤ 400;
     – šablono atidarymas (3D pastatymas) ≤ 4 s vidutiniame (tik su tikru GPU);
     – nutekėjimas: tas pats šablonų ratas 3 kartus – geometrijų / tekstūrų / JS atminties neturi daugėti.
   Greitai: 4 šablonai (~2 min). Visi: KOKYBE_VISI=1 (kas 12-as šablonas). Lentelė – $OUT/kokybe-nasumas.json. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-nasumas');
const LIM = { fpsMid: 60, fpsLow: 30, p99Mid: 50, cpuMid: 8, cpuLow: 16, calls: 800, tris: 1.5e6, heapMB: 400, geos: 4000, texs: 400, openMs: 4000 };
const QUICK = L.GREITAI ? ['jaukus-80', 'vila-220'] : ['cabin-40', 'jaukus-80', 'dviaukstis-180', 'vila-220'];

const MEASURE = async (o) => {
  const v = N.App.v3, r = v.renderer;
  if (!v._kokR) { const orig = r.render.bind(r); v._kokR = []; r.render = (s, c) => { const t = performance.now(); orig(s, c); v._kokR.push(performance.now() - t); }; }
  const frames = [], cpu = v._kokR; cpu.length = 0;
  let calls = 0, tris = 0;
  await new Promise((done) => {
    let last = 0; const t0 = performance.now(), warm = 600; // pirmos 0,6 s – įšilimas (šešėliuoklių kompiliavimas), nematuojama
    const step = (t) => {
      if (t - t0 < warm) { cpu.length = 0; last = t; }
      else { if (last) frames.push(t - last); last = t; }
      if (o.walk) { const w = v.walk; w.yaw += 0.03; v.dirty = true; }
      else { v.orbit.theta += 0.025; v._applyOrbit(); v.dirty = true; }
      if (r.info.render.calls) { calls = Math.max(calls, r.info.render.calls); tris = Math.max(tris, r.info.render.triangles); }
      if (t - t0 < o.ms + warm) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
  const s = frames.slice().sort((a, b) => a - b), q = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0;
  const cs = cpu.slice().sort((a, b) => a - b);
  const avg = frames.reduce((a, b) => a + b, 0) / (frames.length || 1);
  return { fps: +(1000 / avg).toFixed(1), p99: +q(s, 0.99).toFixed(1), cpu95: +q(cs, 0.95).toFixed(2), frames: frames.length, calls, tris,
    heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, geos: r.info.memory.geometries, texs: r.info.memory.textures };
};

(async () => {
  const t0 = Date.now();
  const A = await L.open({ viewport: { width: 1600, height: 900 } });
  const pg = A.pg;
  const cdp = await pg.context().newCDPSession(pg);
  const gpu = await pg.evaluate(() => { const gl = N.App && N.App.v3 && N.App.v3.renderer ? N.App.v3.renderer.getContext() : document.createElement('canvas').getContext('webgl2'); const e = gl && gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'nežinomas'; });
  const soft = /SwiftShader|llvmpipe|Software/i.test(gpu);
  const strictFps = !soft || process.env.KOKYBE_FPS_GRIEZTAI === '1';
  console.log(`GPU: ${gpu}${soft ? ' – programinis, FPS tik informacijai' : ''}`);
  const all = await pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  const list = L.VISI ? all.filter((_, i) => i % 12 === 0) : QUICK;
  const rows = [];
  for (const id of list) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const s0 = Date.now();
    await L.openTpl(pg, id, 90000);
    const openMs = Date.now() - s0;
    if (strictFps) R.chk(openMs <= LIM.openMs, `${id}: atidarymas ${openMs} ms ≤ ${LIM.openMs}`, 'P'); else console.log(`${id}: atidarymas ${openMs} ms (programinis GPU – tik informacijai)`);
    for (const hq of (L.GREITAI && id !== list[0] ? [false] : [false, true])) {
      await pg.evaluate((hq) => N.App.v3.setHighQuality(hq), hq);
      await pg.evaluate(() => { N.App.setCamType('top'); N.App.v3.fitView(); });
      await pg.waitForTimeout(600);
      for (const cpu of [1, 4]) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
        const orb = await pg.evaluate(MEASURE, { ms: L.GREITAI ? 1500 : 2500 });
        await pg.evaluate(() => N.App.setCamType('third')); await pg.waitForTimeout(400);
        const wk = await pg.evaluate(MEASURE, { ms: L.GREITAI ? 1200 : 2000, walk: true });
        await pg.evaluate(() => N.App.setCamType('top'));
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const tag = `${id} ${hq ? 'aukšta' : 'įprasta'} ${cpu === 1 ? 'vidutinis' : 'silpnas ×4'}`;
        rows.push(Object.assign({ id, hq, cpu, openMs }, { orb, wk }));
        console.log(`${tag}: orbita ${orb.fps} FPS (1 % ${orb.p99} ms, CPU p95 ${orb.cpu95} ms), viduje ${wk.fps} FPS (CPU p95 ${wk.cpu95} ms), ${orb.calls} draw calls, ${Math.round(Math.max(orb.tris, wk.tris) / 1000)} k trikampių, JS ${orb.heapMB} MB, ${orb.geos} geom., ${orb.texs} tekst.`);
        const fpsLim = cpu === 1 ? LIM.fpsMid : LIM.fpsLow, cpuLim = cpu === 1 ? LIM.cpuMid : LIM.cpuLow;
        const fps = Math.min(orb.fps, wk.fps), cpuMs = Math.max(orb.cpu95, wk.cpu95);
        if (strictFps) R.chk(fps >= fpsLim, `${tag}: FPS ${fps} ≥ ${fpsLim}`, 'P');
        if (strictFps && cpu === 1) R.chk(orb.p99 <= LIM.p99Mid, `${tag}: 1 % lėčiausių kadrų ${orb.p99} ms ≤ ${LIM.p99Mid}`, 'P');
        R.chk(cpuMs <= cpuLim, `${tag}: CPU dalis p95 ${cpuMs} ms ≤ ${cpuLim}`, 'P');
        if (cpu === 1) {
          R.chk(Math.max(orb.calls, wk.calls) <= LIM.calls, `${tag}: draw calls ${Math.max(orb.calls, wk.calls)} ≤ ${LIM.calls}`, 'P');
          R.chk(Math.max(orb.tris, wk.tris) <= LIM.tris, `${tag}: trikampiai ${Math.max(orb.tris, wk.tris)} ≤ ${LIM.tris}`, 'P');
          R.chk(orb.heapMB == null || orb.heapMB <= LIM.heapMB, `${tag}: JS atmintis ${orb.heapMB} MB ≤ ${LIM.heapMB}`, 'P');
          R.chk(orb.geos <= LIM.geos && orb.texs <= LIM.texs, `${tag}: geometrijos ${orb.geos} ≤ ${LIM.geos}, tekstūros ${orb.texs} ≤ ${LIM.texs}`, 'P');
        }
      }
    }
  }
  // atminties nutekėjimas: tas pats šablonų ratas du kartus – po antro rato GPU objektų ir JS atminties neturi būti daugiau
  // nei po pirmo (pirmas ratas gali užpildyti talpyklas: baldų geometrijos, medžiagos)
  const cnt = () => pg.evaluate(() => { const r = N.App.v3.renderer; if (window.gc) window.gc(); return { heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, geos: r.info.memory.geometries, texs: r.info.memory.textures }; });
  const ring = async () => { for (const id of list) await L.openTpl(pg, id); await pg.waitForTimeout(800); return cnt(); };
  await pg.evaluate(() => N.App.v3.setHighQuality(false));
  const c1 = await ring(), c2 = await ring(), c3 = await ring();
  const end = { c1, c2, c3 };
  R.chk(c3.geos <= c1.geos * 1.05 + 20 && c3.texs <= c1.texs * 1.05 + 5, `nutekėjimas: po 1/2/3 šablonų ratų geometrijų ${c1.geos}/${c2.geos}/${c3.geos}, tekstūrų ${c1.texs}/${c2.texs}/${c3.texs} (neturi augti)`, 'P');
  R.chk(c3.heapMB == null || c3.heapMB <= c1.heapMB * 1.15 + 20, `nutekėjimas: JS atmintis po ratų ${c1.heapMB}/${c2.heapMB}/${c3.heapMB} MB (neturi augti > 15 %)`, 'P');
  if (!strictFps) console.log('FPS ribos (≥ 60 / ≥ 30) NEPATIKRINTOS: programinis GPU. Paleiskite kompiuteryje su GPU arba KOKYBE_FPS_GRIEZTAI=1.');
  require('fs').writeFileSync(require('path').join(process.env.OUT || require('path').join(require('os').tmpdir(), 'namas-test-out'), 'kokybe-nasumas-lentele.json'), JSON.stringify({ gpu, soft, LIM, rows, end }, null, 1));
  console.log(`šablonų ${list.length}, ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-NASUMAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
