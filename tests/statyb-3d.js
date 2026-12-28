/* STATYB: 3D pjūvis su sluoksniais ir režimas „Tik konstrukcija“ (parts3d/f-statyb-pjuvis.js). Tik statybininko versijoje; perjungus į paprastą – išsijungia,
   projektas ir kaina nesikeičia; pjūvio sluoksnių storis = redaktoriaus sluoksnių storis. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.View3D && N.View3D.prototype.statybSet, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('simple', true); N.App.newFromTemplate('seimos-100'); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.root.children.length > 20, null, { timeout: 60000 }); await pg.waitForTimeout(500);
  const est = () => pg.evaluate(() => Math.round(N.estimate(N.App.p, { extras: false }).total * 100) / 100);
  const e0 = await est();

  // paprasta versija: mygtuko nematyti, režimai neįsijungia
  const s0 = await pg.evaluate(() => { const v = N.App.v3, b = document.getElementById('v3statyb'); const st = v.statybSet({ only: true, cut: true }); return { btn: !!b && getComputedStyle(b).display !== 'none', st, pop: !!document.querySelector('.v3statyb') }; });
  chk(!s0.btn && !s0.st.only && !s0.st.cut && !s0.pop, 'paprastoje versijoje mygtuko „Konstrukcija“ nėra ir režimai neįsijungia', s0);

  await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(600);
  chk(await pg.evaluate(() => { const b = document.getElementById('v3statyb'); return !!b && b.classList.contains('builder-only'); }), 'statybininko versijoje mygtukas „Konstrukcija“ yra 3D juostoje (builder-only)');

  // „Tik konstrukcija“
  const vis = () => pg.evaluate(() => { const r = {}; N.App.v3.root.children.forEach((o) => { if (!o.visible || o.userData.glL) return; /* glL – pagalbinis šešėlių sluoksnis (gl-iao), ne namo dalis: jį parodo bet kuris _updateVisibility */ const k = String(o.userData.stage || '-').split(':')[0]; r[k] = (r[k] || 0) + 1; }); return r; });
  // e1228: baldai ir vidus įkeliami palaipsniui – laukiama, kol namo dalių skaičius nusistovi (3 vienodi matavimai iš eilės, iki 20 s)
  const steady = async () => { let a = '', n = 0; for (let i = 0; i < 40 && n < 3; i++) { const v = await vis(), k = [v.interior, v.roof, v.shell].join(); n = k === a ? n + 1 : 0; a = k; await pg.waitForTimeout(500); } return vis(); };
  const v0 = await steady();
  await pg.evaluate(() => N.App.v3.statybSet({ only: true })); await pg.waitForTimeout(200);
  const v1 = await vis();
  chk(v0.furniture > 0 && v0.interior > 0 && !v1.furniture && !v1.interior && !v1.landscape && !v1.facade && !v1.openings, '„Tik konstrukcija“: baldai, vidaus ir fasado apdaila, angų gaminiai ir aplinka paslėpti', { v0, v1 });
  chk(v1.shell > 0 && v1.roof > 0 && v1.found > 0, 'lieka sienos, stogas ir pamatai', v1);
  await pg.evaluate(() => N.App.commit()); await pg.waitForTimeout(900);
  const v1b = await vis();
  chk(!v1b.furniture && v1b.shell > 0, 'po projekto pakeitimo (perstatymo) režimas išlieka', v1b);
  await pg.evaluate(() => N.App.v3.statybSet({ only: false })); await pg.waitForTimeout(200);
  const v2 = await steady();
  chk(v2.furniture > 0 && v2.interior === v0.interior && v2.roof === v0.roof && v2.shell === v0.shell, 'išjungus – viskas vėl matoma (baldų ir aplinkos objektų skaičius priklauso nuo palaipsnio įkėlimo ir LOD – lyginamos namo dalys)', { v0, v2 });

  // pjūvis su sluoksniais
  const c1 = await pg.evaluate(() => {
    const v = N.App.v3, st = v.statybSet({ cut: true, axis: 'x', pos: 0.45 }), S = v._statyb, g = S.grp;
    let clipped = 0, total = 0; v.root.traverse((o) => { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { total++; if (m.clippingPlanes && m.clippingPlanes[0] === S.plane) clipped++; }); });
    // sienos sluoksnių storis pjūvyje (išilgai plano y; siena statmena pjūviui) = redaktoriaus sluoksnių storis
    const byZ = {}; g.children.filter((o) => o.isMesh && o.userData.statyb && o.userData.statyb.kind === 'wall').forEach((o) => { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, w = bb.max.z - bb.min.z, key = o.position.z < v.orbit.target.z ? 'a' : 'b'; byZ[key] = (byZ[key] || 0) + w; });
    const stack = N.Statyb.get(v.p, 'wall').layers.reduce((s, l) => s + (+l.t || 0), 0) / 1000;
    const names = [...new Set(g.children.filter((o) => o.userData.statyb).map((o) => o.userData.statyb.kind + ':' + o.userData.statyb.name))];
    return { st, clipped, total, local: v.renderer.localClippingEnabled, byZ, stack, names, grpVis: g.visible, inScene: g.parent === v.scene };
  });
  chk(c1.st.cut && c1.st.info && c1.st.info.count.wall >= 2 && c1.st.info.count.floor >= 3 && c1.st.info.count.roof >= 2 && c1.st.info.count.found >= 2, 'pjūvis: nupiešti sienų, grindų, stogo ir pamatų sluoksniai', c1.st.info);
  chk(c1.local && c1.clipped > 20 && c1.clipped === c1.total && c1.grpVis && c1.inScene, `namo medžiagos nupjautos pjūvio plokštuma (${c1.clipped} / ${c1.total}), sluoksniai – atskiroje nepjaunamoje grupėje`, c1);
  chk(Math.abs(c1.byZ.a - c1.stack) < 0.002 && Math.abs(c1.byZ.b - c1.stack) < 0.002, `sienos sluoksnių storis pjūvyje = redaktoriaus storis (${c1.stack.toFixed(3)} m abiejose sienose)`, c1);
  chk(['wall:Keraminiai blokeliai', 'wall:Grafitinis EPS', 'floor:EPS 100 (grindims)', 'roof:Mineralinė vata (stogui)', 'found:Gelžbetonis (monolitas)'].every((n) => c1.names.includes(n)), 'pjūvyje – tos pačios medžiagos kaip redaktoriuje', c1.names);
  // skydelis: legenda ir U
  const pop = await pg.evaluate(() => { const p = document.querySelector('.v3statyb'); return p ? { li: p.querySelectorAll('.v3st-l li').length, u: p.querySelector('.v3st-u').textContent, slider: !!p.querySelector('input[type=range]'), ax: p.querySelectorAll('[data-sp="ax"]').length } : null; });
  chk(pop && pop.li >= 4 && /U = 0,1/.test(pop.u) && pop.slider && pop.ax === 2, 'skydelis: sluoksnių legenda su storiais, U vertė, pjūvio vieta ir kryptis', pop);
  // pakeitus sluoksnį redaktoriuje – pjūvis persipiešia
  const c2 = await pg.evaluate(async () => { const v = N.App.v3, p = N.App.p, g = N.Statyb.get(p, 'wall'); g.layers.find((l) => l.m === 'keram-blok').t = 380; N.Statyb.set(p, 'wall', g.layers); N.App.commit(); await new Promise((r) => setTimeout(r, 900)); let w = 0; v._statyb.grp.children.forEach((o) => { if (o.isMesh && o.userData.statyb && o.userData.statyb.kind === 'wall' && o.userData.statyb.name === 'Keraminiai blokeliai') { o.geometry.computeBoundingBox(); w = Math.max(w, o.geometry.boundingBox.max.z - o.geometry.boundingBox.min.z); } }); return { w, cut: v._statyb.cut }; });
  chk(c2.cut && Math.abs(c2.w - 0.38) < 0.002, 'blokelius pastorinus iki 380 mm – pjūvyje sluoksnis 0,38 m', c2);
  // kita kryptis ir vieta
  const c3 = await pg.evaluate(() => N.App.v3.statybSet({ axis: 'y', pos: 0.3 }).info);
  chk(c3 && c3.axis === 'y' && c3.count.wall >= 2 && c3.count.roof >= 1, 'išilginis pjūvis kitoje vietoje – sluoksniai nupiešti', c3);
  // pusė pagal kamerą
  const side = await pg.evaluate(async () => { const v = N.App.v3; v.statybSet({ axis: 'x', pos: 0.5 }); const a = v._statyb.side; v.orbit.theta += Math.PI; v._applyOrbit(); await new Promise((r) => setTimeout(r, 400)); return [a, v._statyb.side]; });
  chk(side[0] === -side[1], 'apsukus kamerą nupjaunama kita (artimesnė) namo pusė', side);

  // perjungus į paprastą versiją – režimai išsijungia, medžiagos atstatytos, projektas ir kaina tie patys
  const eB = await est();
  await pg.evaluate(() => N.UIStart.setVersion('simple', true)); await pg.waitForTimeout(700);
  const off = await pg.evaluate(() => { const v = N.App.v3, S = v._statyb; let clipped = 0; v.root.traverse((o) => { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.clippingPlanes && m.clippingPlanes[0] === S.plane) clipped++; }); }); return { cut: S.cut, only: S.only, clipped, grp: S.grp.visible, pop: !!document.querySelector('.v3statyb') }; });
  chk(!off.cut && !off.only && off.clipped === 0 && !off.grp && !off.pop, 'paprastoje versijoje pjūvis ir „Tik konstrukcija“ išjungti, medžiagos nebepjaunamos', off);
  chk((await est()) === eB && eB === e0, 'kaina paprastoje versijoje ta pati kaip statybininko; 3D režimai ir nepagrindinio sluoksnio storis sąmatos nekeičia (kaina – KAINŲ kodai)', [e0, eB, await est()]);
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB 3D: KLAIDA ${bad}` : `STATYB 3D: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
