#!/usr/bin/env node
/* GRAFIKA-L: pigūs pagerinimai – kiekvienas įjungiamas / išjungiamas toje pačioje sesijoje (A/B, kaitaliojant 3 kartus) → piešimo trukmė,
   kvietimai, kadrai „be / su“ 1600 × 900. Kriterijus (savininkas): trukmė ≤ +3 %, kvietimai ~0 (≤ +1).
   Naudojimas: [KOKYBE=med|low] node tests/grafika-laukas-pigus.js [žyma=po-pigus] */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'po-pigus', Q = process.env.KOKYBE || 'med', SUF = Q === 'med' ? '' : '-' + Q;
const DIR = path.join(L.ROOT, 'docs', 'reports', 'kadrai', 'grafika-laukas', tag);
// pagerinimas: vėliavėlė (N.<flag> = true – išjungta), kadras: orbitos kamera { t, th, ph, r } ir valanda
const FEAT = [
  ['stiklas', 'GL_STIKLAS_OFF', { t: [6, 2.2, 9], th: 0.35, ph: 1.32, r: 14 }, 15],
  ['kontaktai', 'GL_KONTAKTAI_OFF', { t: [4, 0.6, 12.5], th: 0.9, ph: 1.0, r: 9 }, 12],
  ['nic', 'GL_NIEKO_OFF', { t: [6, 2.2, 9], th: 0.35, ph: 1.32, r: 14 }, 15], // triukšmo matas: vėliavėlė nieko nekeičia
  ['laukai', 'GL_LAUKAI_OFF', { t: [9, 0, -80], th: 0.25, ph: 1.5, r: 70 }, 14], // tolimi laukai prie horizonto
  ['debesu-seseliai', 'GL_DEBESU_SESELIAI_OFF', { t: [9, 0, -80], th: 0.25, ph: 1.47, r: 70 }, 13],
  ['vidaus-ao', 'GL_VIDAUS_AO_OFF', { walk: [80, 980, -0.5] }, 14], // Žema: svetainė pirmu asmeniu
  ['namo-seselis', 'GL_NAMO_SESELIS_OFF', { t: [9, 1.5, 5.3], th: 0.7, ph: 1.2, r: 26 }, 9], // Žema (Vid. / Aukšta – tikri šešėliai)
];
const res = []; const ok = (c, m, d) => { res.push(!!c); console.log((c ? 'OK   ' : 'FAIL ') + m + (d ? ' – ' + d : '')); };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const A = await L.open({ viewport: { width: 1600, height: 900 }, fixedTime: '2026-07-10T12:00:00+03:00' });
  const pg = A.pg, out = {};
  await L.openTpl(pg, 'dviaukstis-180');
  await pg.evaluate((q) => N.App.v3.setQuality(q), Q);
  await pg.waitForTimeout(1200);
  for (const [name, flag, cam, hour] of FEAT.filter((f) => !process.env.TIK || f[0] === process.env.TIK)) {
    const r = await pg.evaluate(async ([flag, cam, hour]) => {
      const v = N.App.v3, raf = () => new Promise((res) => requestAnimationFrame(res));
      N.App.setCamType('top'); v.setDaylight({ hour, month: 7 });
      if (cam.walk) { N.App.setCamType('first', [cam.walk[0], cam.walk[1]]); const w = v.walk; w.x = cam.walk[0]; w.y = cam.walk[1]; w.level = 0; w.path = null; const f = v._floorAt(w.x, w.y, 0); w.fy = f.y; w.tfy = f.y; w.yaw = Math.atan2(507 - 980, 367 - 80) + cam.walk[2]; w.pitch = -0.12; v._applyWalkCam(); }
      else { v.orbit.target.set(cam.t[0], cam.t[1], cam.t[2]); v.orbit.theta = cam.th; v.orbit.phi = cam.ph; v.orbit.radius = cam.r; v._applyOrbit(); }
      const R = v.renderer, W = 1600, H = 900, gl = R.getContext(), px = new Uint8Array(4);
      const set = async (off) => { N[flag] = off; if (flag === 'GL_KONTAKTAI_OFF' && N.GL.pigus) N.GL.pigus.contacts(v); if (flag === 'GL_NAMO_SESELIS_OFF' && N.GL.pigus) N.GL.pigus.houseShadow(v); if (flag === 'GL_VIDAUS_AO_OFF' && N.GL.pigus) N.GL.pigus.interiorAo(v); v._glGlassCk = null; for (let i = 0; i < 4; i++) { v.dirty = true; await raf(); } };
      const old = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
      const shot = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; v._renderMain(); v._renderMain(); c.getContext('2d').drawImage(R.domElement, 0, 0); const st = v._gfxStats || {}; return { url: c.toDataURL('image/jpeg', 0.86), calls: st.calls, tris: st.tris }; };
      const time = () => { const t0 = performance.now(); for (let i = 0; i < 3; i++) { v._renderMain(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t0) / 3; };
      const o = { off: [], on: [] }; let sOff, sOn;
      try {
        for (let k = 0; k < 8; k++) for (const off of (k % 2 ? [false, true] : [true, false])) {
          await set(off);
          R.setPixelRatio(1); R.setSize(W, H, false); v.cam.aspect = W / H; v.cam.updateProjectionMatrix(); v.sky.position.copy(v.cam.position);
          if (k === 0) { if (off) sOff = shot(); else sOn = shot(); }
          v._renderMain(); (off ? o.off : o.on).push(time());
          R.setPixelRatio(pr); R.setSize(old.x, old.y, false); v.cam.aspect = old.x / old.y; v.cam.updateProjectionMatrix();
        }
      } finally { N[flag] = false; await set(false); }
      const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
      const rat = o.on.map((x, i) => x / o.off[i]); // poromis (kaimyniniai matavimai) – mažiau dreifo
      if (cam.walk) N.App.setCamType('top');
      return { off: sOff, on: sOn, msOff: +med(o.off).toFixed(1), msOn: +med(o.on).toFixed(1), ratio: med(rat) };
    }, [flag, cam, hour]);
    fs.writeFileSync(path.join(DIR, `pigus-${name}-be${SUF}.jpg`), Buffer.from(r.off.url.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(DIR, `pigus-${name}-su${SUF}.jpg`), Buffer.from(r.on.url.split(',')[1], 'base64'));
    const d = { callsBe: r.off.calls, callsSu: r.on.calls, trisBe: r.off.tris, trisSu: r.on.tris, msBe: r.msOff, msSu: r.msOn, proc: +((r.ratio - 1) * 100).toFixed(1) };
    out[name] = d;
    ok(d.callsSu - d.callsBe <= 1, name + ': kvietimai ~0', d.callsBe + ' → ' + d.callsSu);
    console.log('     ' + name + ': trukmė ' + d.msBe + ' → ' + d.msSu + ' ms (porų mediana ' + d.proc + ' %), tris ' + d.trisBe + ' → ' + d.trisSu);
  }
  out.errors = A.log.err.slice(0, 10);
  ok(!out.errors.length, 'konsolėje klaidų nėra', out.errors.join(' | '));
  const jf = path.join(DIR, 'pigus' + SUF + '.json'), prev = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf, 'utf8')) : {};
  fs.writeFileSync(jf, JSON.stringify(Object.assign(prev, out), null, 1));
  await A.close();
  const n = res.filter(Boolean).length; console.log(`PIGUS: ${n === res.length ? 'OK' : 'FAIL'} ${n}/${res.length} (${tag}, ${Q})`); process.exit(n === res.length ? 0 : 1);
})().catch((e) => { console.log('PIGUS: lūžo – ' + e.message); process.exit(1); });
