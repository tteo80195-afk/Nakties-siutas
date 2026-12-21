/* STATYB: sluoksniai kiekvienai sienai atskirai (statyb-sienos.js). Sienos ir raktai – P branduolio (N.levelGeom, core/walls.js); čia tikrinama:
   sąrašas = plano sienos; be savų sluoksnių išorinė siena = viso namo sprendimas, vidinė – P rinkinys su „prielaida“ ten, kur P duomenyse nėra λ;
   savi sluoksniai keičia TIK tos sienos U energijos skaičiavime (Δ U·A sutampa su ranka suskaičiuotu), kainos nekeičia; perjungus versiją niekas nepametama;
   redaktorius (sienos pasirinkimas, „Taikyti visoms“), plano skydelio mygtukas, 3D pjūvis ir dokumentai. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.walls && N.View3D, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.root.children.length > 20, null, { timeout: 60000 }); await pg.waitForTimeout(600);
  const snap = () => pg.evaluate(() => { const p = N.App.p, e = N.Norms.energy(p), q = JSON.parse(JSON.stringify(p)); delete q.ui; delete q._rev; delete q.sim; delete q.updated; return { ua: e.el.walls.ua, a: e.el.walls.a, c1: e.C1, cls: e.cls, uWall: e.uWall, est: N.estimate(p, { extras: false }).total, json: JSON.stringify(q), w: p.statyb && p.statyb.w ? Object.keys(p.statyb.w).length : 0 }; });
  // 1) sąrašas
  const L = await pg.evaluate(() => { const p = N.App.p, W = N.Statyb.walls(p), g = N.levelGeom(p, 0).walls.filter((w) => w.kind !== 'fence'); const house = N.Statyb.calc(N.Statyb.get(p, 'wall').layers, 'wall').U;
    return { n: W.length, ng: g.length, ext: W.filter((w) => w.ext).map((w) => ({ src: w.src, U: w.U, label: w.label, assume: w.assume })), int: W.filter((w) => !w.ext).map((w) => ({ src: w.src, bearing: w.bearing, mats: w.layers.map((l) => l.m), assume: w.layers.map((l) => !!l.assume), names: w.layers.map((l) => l.name), U: w.U, label: w.label })), house, statyb: !!p.statyb }; });
  chk(L.n === L.ng && L.ext.length === 4 && L.int.length === L.n - 4 && !L.statyb, `sienų sąrašas = plano sienos (${L.n}: 4 išorinės, ${L.int.length} vidinės); p.statyb nekuriamas`, [L.n, L.ng]);
  chk(L.ext.every((w) => w.src === 'house' && Math.abs(w.U - L.house) < 1e-12 && !w.assume) && new Set(L.ext.map((w) => (w.label.match(/\((.+?) pusė\)/) || [])[1])).size === 4, 'išorinės sienos be savų sluoksnių = viso namo sprendimas; etiketėse – keturios skirtingos pusės', L.ext.map((w) => w.label));
  const gk = L.int.find((w) => w.mats.includes('gk')), sil = L.int.find((w) => w.mats.includes('silikat'));
  chk(L.int.every((w) => w.src === 'asm') && gk && sil && sil.bearing && gk.assume.every(Boolean) && /karkas/i.test(gk.names.join(' ')) && L.int.every((w) => w.U > 0.2), 'vidinės sienos – iš P sienų rinkinio (GK pertvara, silikatas 175); λ, kurios P duomenyse nėra, pažymėta „prielaida“', [gk, sil]);
  // 2) savi sluoksniai vienai išorinei sienai: tik jos U keičiasi; Δ(U·A) = ilgis × aukštis × ΔU
  const S0 = await snap();
  const X = await pg.evaluate(() => { const A = N.App, p = A.p, W = N.Statyb.walls(p).filter((w) => w.ext).sort((a, b) => b.len - a.len), w = W[0], other = W[1]; const ls = N.Statyb.wallGet(p, w).layers.map((l) => Object.assign({}, l)); ls.find((l) => l.main).t = 100;
    N.Statyb.wallSet(p, w, ls); A.commit(); const g = N.levelGeom(p, 0), Lv = N.getLevel(p, 0), h = (Lv.height + Lv.slab) / 100; const segs = g.raw.filter((s) => s.ext && w.keys.includes(s.key)), len = segs.reduce((s, x) => s + N.G.dist(x.a, x.b) / 100, 0);
    const uH = N.Norms.energy(p).uWall, uW = N.Statyb.uAdjWall(p, segs[0], uH), oseg = g.raw.find((s) => s.ext && other.keys.includes(s.key)); const W2 = N.Statyb.walls(p);
    return { key: w.key, keys: w.keys.length, stored: Object.keys(p.statyb.w).length, len, wlen: w.len, h, uH, uW, uOther: N.Statyb.uAdjWall(p, oseg, uH), exp: len * h * (uW - uH), custom: W2.filter((x) => x.custom).map((x) => x.key), Uw: W2.find((x) => x.key === w.key).U, Uo: W2.find((x) => x.key === other.key).U, okey: other.key, insWall: p.exterior.insWall }; });
  const S1 = await snap();
  chk(X.stored === X.keys && X.custom.length === 1 && X.custom[0] === X.key && Math.abs(X.len - X.wlen) < 0.01, `savi sluoksniai įrašyti vienai sienai (visiems ${X.keys} jos atkarpų raktams)`, X);
  chk(X.uW > X.uH * 1.5 && X.uOther === X.uH && Math.abs(S1.uWall - S0.uWall) < 1e-12 && X.Uw > X.Uo * 1.5, `tos sienos U ${X.uH.toFixed(3)} → ${X.uW.toFixed(3)}; kitų sienų ir viso namo sprendimo U nepakito`, X);
  chk(Math.abs((S1.ua - S0.ua) - X.exp) < 1e-6 && S1.c1 > S0.c1 && Math.abs(S1.a - S0.a) < 1e-9, `energijos skaičiavime Δ(U·A) = ${(S1.ua - S0.ua).toFixed(3)} W/K = ilgis ${X.len.toFixed(1)} m × aukštis ${X.h.toFixed(2)} m × ΔU (ranka: ${X.exp.toFixed(3)}); C1 didėja`, [S1.ua - S0.ua, X.exp]);
  chk(S1.est === S0.est, 'sąmata nepakito (vienos sienos sluoksniai kainos nekeičia)', [S0.est, S1.est]);
  // 3) versijos: perjungus – tas pats projektas, kaina, energija
  await pg.evaluate(() => N.UIStart.setVersion('simple', true)); await pg.waitForTimeout(600);
  const S2 = await snap();
  chk(S2.json === S1.json && S2.est === S1.est && S2.ua === S1.ua && S2.w === S1.w, 'paprastoje versijoje – tas pats projektas (su sienos sluoksniais), kaina ir energija');
  await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(600);
  // 4) pakeitus namo konstrukciją – sienos sluoksniai nebegalioja; grąžinus – vėl galioja
  const St = await pg.evaluate(() => { const p = N.App.p, k = Object.keys(p.statyb.w)[0], f = () => N.Statyb.wallFind(p, k).custom; const a = f(); p.exterior.structure = 'SIE-02'; p._rev++; const b2 = f(); p.exterior.structure = 'SIE-01'; delete p.exterior.structure; p._rev++; return [a, b2, f()]; });
  chk(St[0] && !St[1] && St[2], 'pakeitus namo sienų konstrukciją sienos savi sluoksniai nebetaikomi, grąžinus – vėl taikomi (niekas neprarasta)', St);
  // 5) redaktorius: sienos pasirinkimas, laukai, „Taikyti visoms“, „Grąžinti“
  await pg.evaluate((k) => N.Statyb.open(N.App, 'wall', { wall: k }), X.key); await pg.waitForTimeout(500);
  const D0 = await pg.evaluate(() => ({ sel: document.querySelector('.statyb [data-st="scope"]').value, opts: document.querySelectorAll('.statyb [data-st="scope"] option').length, own: [...document.querySelectorAll('.statyb [data-st="scope"] option')].filter((o) => /savi sluoksniai/.test(o.textContent)).length, note: document.querySelector('.statyb [data-wscope]').textContent, wnote: !!document.querySelector('.statyb [data-wnote]'), toAll: !!document.querySelector('.statyb [data-st="toAll"]'), u: parseFloat(document.getElementById('st-uval').textContent.replace(',', '.')) }));
  chk(D0.sel === X.key && D0.opts === L.n + 1 && D0.own === 1 && /Redaguojama viena siena/.test(D0.note) && D0.wnote && D0.toAll && Math.abs(D0.u - X.Uw) < 0.001, `lange pasirinkta ta siena (sąraše ${D0.opts - 1} sienos + „Visos išorinės“), jos U = ${D0.u}`, D0);
  const setField = async (sel, val) => { await pg.fill(sel, val); await pg.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), sel); await pg.waitForTimeout(800); };
  const iMain = await pg.evaluate((k) => N.Statyb.wallGet(N.App.p, N.Statyb.wallFind(N.App.p, k)).layers.findIndex((l) => l.main), X.key);
  await setField(`.statyb [data-st="t"][data-i="${iMain}"]`, '350');
  const E1 = await pg.evaluate((k) => { const p = N.App.p, w = N.Statyb.wallFind(p, k); return { t: N.Statyb.wallGet(p, w).layers.find((l) => l.main).t, ins: p.exterior.insWall, house: N.Statyb.get(p, 'wall').layers.find((l) => l.main).t, sel: document.querySelector('.statyb [data-st="scope"]').value }; }, X.key);
  chk(E1.t === 350 && E1.house !== 350 && E1.ins === X.insWall && E1.sel === X.key, 'lauke pakeitus storį – keičiasi tik tos sienos sluoksnis (350 mm), viso namo šiltinimo storis lieka', E1);
  await pg.click('.statyb [data-st="toAll"]'); await pg.waitForTimeout(900);
  const E2 = await pg.evaluate(() => { const p = N.App.p; return { house: N.Statyb.get(p, 'wall').layers.find((l) => l.main).t, ins: p.exterior.insWall, w: p.statyb.w ? Object.keys(p.statyb.w).length : 0, sel: document.querySelector('.statyb [data-st="scope"]').value, custom: N.Statyb.walls(p).filter((w) => w.custom).length }; });
  chk(E2.house === 350 && E2.ins === 35 && E2.w === 0 && E2.sel === '' && E2.custom === 0, '„Taikyti visoms išorinėms sienoms“: 350 mm tampa viso namo sprendimu (p.exterior.insWall = 35), sienos savi sluoksniai nuimti', E2);
  // 6) vidinė siena: savi sprendimai, „prielaida“, energija nesikeičia
  const ik = await pg.evaluate(() => N.Statyb.walls(N.App.p).find((w) => !w.ext && !w.bearing).key);
  await pg.selectOption('.statyb [data-st="scope"]', ik); await pg.waitForTimeout(400);
  const I0 = await pg.evaluate(() => ({ presets: [...document.querySelectorAll('.statyb [data-st="preset"] option')].map((o) => o.value), assume: document.querySelectorAll('.statyb [data-assume]').length, ref: /atskaitinė U\(A\+\+\)/.test(document.querySelector('.statyb .st-u').textContent), note: document.querySelector('.statyb [data-wscope]').textContent }));
  chk(I0.presets[0] === '' && ['gk100', 'silik175', 'keram120', 'gb200'].every((x) => I0.presets.includes(x)) && I0.assume >= 2 && !I0.ref && /iš sienų rinkinio/.test(I0.note), `pertvara: sluoksniai iš P rinkinio, ${I0.assume} λ pažymėtos „prielaida“, vidinių sienų sprendimai, be U(A++) palyginimo`, I0);
  const Sb = await snap();
  await pg.selectOption('.statyb [data-st="preset"]', 'keram120'); await pg.waitForTimeout(900);
  const I1 = await pg.evaluate((k) => { const p = N.App.p, w = N.Statyb.wallFind(p, k); return { custom: w.custom, mats: w.layers.map((l) => l.m), reset: document.querySelector('.statyb [data-st="reset"]').textContent, assume: document.querySelectorAll('.statyb [data-assume]').length }; }, ik);
  const Sc = await snap();
  chk(I1.custom && I1.mats.includes('keram-blok') && /rinkinio/.test(I1.reset) && I1.assume === 0 && Sc.ua === Sb.ua && Sc.c1 === Sb.c1 && Sc.est === Sb.est, 'pertvarai parinkus „Keraminiai blokeliai 120 mm“ – įrašyta tik jai; energija ir kaina nesikeičia', I1);
  await pg.click('.statyb [data-st="reset"]'); await pg.waitForTimeout(800);
  chk(await pg.evaluate((k) => !N.Statyb.wallFind(N.App.p, k).custom && !(N.App.p.statyb && N.App.p.statyb.w), ik), '„Grąžinti rinkinio sluoksnius“ – savi sluoksniai pašalinti, p.statyb.w nebėra');
  // 7) plane pažymėta siena → skydelyje mygtukas (tik statybininko versijoje)
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); });
  const P1 = await pg.evaluate(async () => { const A = N.App, w = N.levelGeom(A.p, 0).walls.find((x) => x.ext); await new Promise((r) => setTimeout(r, 100)); A.select({ kind: 'wall', key: N.wallKey(w), wall: w }); await new Promise((r) => setTimeout(r, 500)); const btn = document.querySelector('#panel [data-statyb][data-wall]'); const r = { has: !!btn, key: btn && btn.dataset.wall, wkey: w.key, vis: btn && getComputedStyle(btn.parentNode).display !== 'none' }; if (btn) btn.click(); await new Promise((q) => setTimeout(q, 500)); r.open = document.getElementById('dlg').open; r.sel = (document.querySelector('.statyb [data-st="scope"]') || {}).value; return r; });
  chk(P1.has && P1.key === P1.wkey && P1.vis && P1.open && P1.sel === P1.wkey, 'plane pažymėjus sieną – mygtukas „Šios sienos sluoksniai“ atidaro redaktorių su ta siena', P1);
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('simple', true); }); await pg.waitForTimeout(500);
  const P2 = await pg.evaluate(async () => { const A = N.App, w = N.levelGeom(A.p, 0).walls.find((x) => x.ext); A.select({ kind: 'wall', key: N.wallKey(w), wall: w }); await new Promise((r) => setTimeout(r, 500)); const btn = document.querySelector('#panel [data-statyb][data-wall]'); return !btn || getComputedStyle(btn.parentNode).display === 'none'; });
  chk(P2, 'paprastoje versijoje pažymėjus sieną mygtuko nematyti');
  await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(500);
  // 8) 3D pjūvis: viena siena storesnė, vidinės sienos irgi piešiamos; dokumentai
  const V = await pg.evaluate(async () => { const A = N.App, p = A.p, v = A.v3; const W = N.Statyb.walls(p).filter((w) => w.ext && Math.abs(w.a[1] - w.b[1]) < 1).sort((a, b) => a.a[1] - b.a[1]); const w = W[0]; const ls = N.Statyb.wallGet(p, w).layers.map((l) => Object.assign({}, l)); ls.find((l) => l.m === 'keram-blok').t = 440; N.Statyb.wallSet(p, w, ls); A.commit(); await new Promise((r) => setTimeout(r, 900));
    const st = v.statybSet({ cut: true, axis: 'x', pos: 0.45 }); const by = {}; v._statyb.grp.children.filter((o) => o.isMesh && o.userData.statyb && o.userData.statyb.kind === 'wall').forEach((o) => { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, k = o.position.z < v.orbit.target.z ? 'a' : 'b'; by[k] = (by[k] || 0) + (bb.max.z - bb.min.z); });
    const sum = (ls2) => ls2.reduce((s, l) => s + (+l.t || 0), 0) / 1000; v.statybSet({ cut: false, open: false });
    return { count: st.info.count, by, own: sum(N.Statyb.wallGet(p, N.Statyb.wallFind(p, w.key)).layers), house: sum(N.Statyb.get(p, 'wall').layers), csv: /"Siena: /.test(N.Statyb.layersCSV(p)), kinds: N.Statyb.summary(p).length }; });
  const th = [V.by.a, V.by.b].sort((a, b) => a - b);
  chk(V.count.iwall >= 3 && Math.abs(th[0] - V.house) < 0.003 && Math.abs(th[1] - V.own) < 0.003 && V.own > V.house + 0.15, `3D pjūvyje: siena su savais sluoksniais ${V.own.toFixed(3)} m, kita – ${V.house.toFixed(3)} m; nupieštos ir vidinės sienos (${V.count.iwall} sluoksnių)`, V);
  chk(V.csv && V.kinds === 5, 'dokumentuose (CSV / PDF) siena su savais sluoksniais – atskira lentelė „Siena: …“');
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB SIENOS: KLAIDA ${bad}` : `STATYB SIENOS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
