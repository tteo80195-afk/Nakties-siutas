/* STATYB: stogo konstrukcija – gegnių skerspjūvis, žingsnis, ilgis, kiekiai (vnt., m³), sluoksniai stogo pjūvyje su U ir gegnių įtaka, sniego prielaida su nuoroda
   (statyb-stogas.js; duomenys – N.RoofGeo.structure, N.STRUCT_RULES.loads). Tikrinama: reikšmės = stogo modelio; žingsnis keičia tą patį projekto lauką ir
   sąmatą; U su gegnėmis – ranka suskaičiuotas jungtinis metodas; 3D pjūvyje gegnės nupieštos tikru skerspjūviu; plokščiam stogui gegnių nėra. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.roofStruct && N.RoofGeo && N.View3D, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && N.App.v3.root.children.length > 20, null, { timeout: 60000 }); await pg.waitForTimeout(600);
  const snap = () => pg.evaluate(() => { const p = N.App.p, e = N.Norms.energy(p); return { est: N.estimate(p, { extras: false }).total, uRoof: e.uRoof, c1: e.C1, ins: N.insulOf(p).roof, step: p.roof.rafterStep }; });
  const R = await pg.evaluate(() => { const p = N.App.p, R = N.Statyb.roofStruct(p), st = N.RoofGeo.structure(p), r0 = st.roofs[0]; const all = []; st.roofs.forEach((r) => r.faces.forEach((f) => f.rafters.forEach((q) => all.push(q.len)))); const stk = N.estimate(p, { extras: false }).lines.find((l) => l.id === 'STK-01');
    return { R, st: { step: st.step, n: st.total.n, len: st.total.len, m3: st.total.m3, sec: r0.sec.name, b: r0.sec.b, h: r0.sec.h, lenMax: Math.max(...all) / 100, battens: st.total.battens, counter: st.total.counter }, stk: stk && stk.qty, snow: N.STRUCT_RULES.loads.pitchedRoof.snow }; });
  chk(!R.R.flat && R.R.sec.name === R.st.sec && R.R.step === R.st.step && R.R.n === R.st.n && Math.abs(R.R.len - R.st.len) < 1e-9 && Math.abs(R.R.lenMax - R.st.lenMax) < 1e-9, `gegnės ${R.R.sec.name} mm kas ${R.R.step} cm: ${R.R.n} vnt, ${R.R.len.toFixed(1)} m, ilgiausia ${R.R.lenMax.toFixed(2)} m – kaip stogo modelyje (N.RoofGeo.structure)`, R.st);
  chk(Math.abs(R.R.m3 - R.R.len * R.st.b * R.st.h / 1e6) < 1e-6 && Math.abs(R.R.m3All - R.st.m3) < 1e-9 && Math.abs(R.stk - +R.st.m3.toFixed(2)) < 0.006, `tūris = ilgis × b × h = ${R.R.m3.toFixed(2)} m³; stogo mediena iš viso ${R.R.m3All.toFixed(2)} m³ = sąmatos eilutė STK-01 (${R.stk} m³)`, [R.R.m3, R.stk]);
  chk(R.R.battens === R.st.battens && R.R.counter === R.st.counter && R.R.faces.length === 2 && R.R.faces.every((f) => f.pitch === 30 && f.n === 23 && f.lenMax > 6), 'grebėstai, kontrlotos ir gegnės pagal šlaitus (2 šlaitai po 23 gegnes, nuolydis 30°)', R.R.faces);
  chk(R.R.snow.s === R.snow && Math.abs(R.R.snow.mu * R.R.snow.sk - R.R.snow.s) < 1e-9 && /LST EN 1991-1-3/.test(R.R.snow.src) && !/TODO/.test(R.R.snow.src), `sniego apkrova – prielaida iš konstrukcijų taisyklių: ${R.R.snow.mu} × ${R.R.snow.sk} = ${R.R.snow.s} kN/m², su nuoroda į LST EN 1991-1-3`, R.R.snow);
  // U su gegnėmis – ranka: jungtinis metodas tam pačiam sluoksnių rinkiniui
  const U = await pg.evaluate(() => { const p = N.App.p, R = N.Statyb.roofStruct(p), g = N.Statyb.get(p, 'roof'), main = g.layers.find((l) => l.main), others = g.layers.filter((l) => !l.main), C = N.Statyb.calc(g.layers, 'roof');
    const Ro = C.Rsi + C.Rse + C.rows.filter((r) => !r.main && r.counted).reduce((s, r) => s + r.R, 0), lam = N.Statyb.MATS[main.m].lam, T = main.t / 1000, h = Math.min(R.sec.h, main.t) / 1000, f = R.sec.b / (R.step * 10);
    const Rc = (T - h) / lam, Ra = h / lam, Rb = h / 0.13, up = 1 / ((1 - f) / (Ro + Rc + Ra) + f / (Ro + Rc + Rb)), lo = Ro + Rc + 1 / ((1 - f) / Ra + f / Rb);
    return { uHom: R.uHom, uRaf: R.uRaf, hand: 1 / ((up + lo) / 2), f, calcU: C.U, applied: R.applied, t: main.t, h: R.sec.h }; });
  chk(Math.abs(U.uRaf - U.hand) < 1e-9 && U.uRaf > U.uHom * 1.03 && Math.abs(U.uHom - U.calcU) < 1e-12 && !U.applied, `stogo U: be gegnių ${U.uHom.toFixed(3)}, su gegnėmis (medienos ${(U.f * 100).toFixed(1)} % per ${U.h} mm iš ${U.t} mm) ${U.uRaf.toFixed(3)} W/(m²·K) – sutampa su ranka suskaičiuotu jungtiniu metodu`, U);
  // langas
  await pg.evaluate(() => N.Statyb.open(N.App, 'roof', { wall: null })); await pg.waitForTimeout(500);
  const D = await pg.evaluate(() => { const q = (s) => document.querySelector(s), t = q('.statyb .st-body').textContent; return { rows: [...document.querySelectorAll('.statyb [data-roofst] [data-rs]')].map((x) => x.dataset.rs), raf: q('.statyb [data-rs="raf"]').textContent.replace(/\s+/g, ' '), faces: document.querySelectorAll('.statyb [data-roofst-faces] tbody tr').length, snow: q('.statyb [data-snow]').textContent, u: q('.statyb [data-roofu]').textContent, step: q('.statyb [data-kx="step"]').value, pre: /Preliminaru – reikia konstruktoriaus skaičiavimo/.test(t), truss: /Santvarų programa nemodeliuoja/.test(t), final: /galutin/i.test(t), layersU: parseFloat(document.getElementById('st-uval').textContent.replace(',', '.')) }; });
  chk(['raf', 'tot', 'cnt', 'bat', 'mem'].every((k) => D.rows.includes(k)) && D.raf.includes(R.R.sec.name) && D.raf.includes(R.R.n + ' vnt') && /m³/.test(D.raf) && D.faces === 2 && D.step === '80', 'lange (skirtukas „Stogas“): gegnių lentelė – skerspjūvis, vnt., m, m³, žingsnis; kontrlotos, grebėstai, plėvelė; gegnės pagal šlaitus', D.raf);
  chk(/prielaida/.test(D.snow) && /1,28 kN\/m²/.test(D.snow) && /LST EN 1991-1-3/.test(D.snow) && /tikslinti pagal statybos vietos/.test(D.snow) && D.pre && D.truss && !D.final, 'sniego apkrova pažymėta „prielaida“ su nuoroda; „preliminaru – reikia konstruktoriaus skaičiavimo“; santvaros – nemodeliuojamos; nėra žodžio „galutinis“', D.snow);
  chk(/U = 0,09\d/.test(D.u) && /su gegnėmis|Įvertinus gegnes/.test(D.u) && Math.abs(D.layersU - U.uHom) < 0.001, 'stogo sluoksnių U ir U su gegnėmis rodomi kartu', D.u);
  // žingsnis 80 → 60: tas pats projekto laukas, daugiau gegnių, sąmata perskaičiuota
  const S0 = await snap();
  await pg.selectOption('.statyb [data-kx="step"]', '60'); await pg.waitForTimeout(1100);
  const S1 = await snap(), R1 = await pg.evaluate(() => { const R = N.Statyb.roofStruct(N.App.p); return { n: R.n, step: R.step, sec: R.sec.name, m3: R.m3All, open: document.getElementById('dlg').open }; });
  chk(S1.step === 60 && R1.step === 60 && R1.n > R.R.n && R1.open && S1.est !== S0.est && S1.uRoof === S0.uRoof, `žingsnis 60 cm → p.roof.rafterStep; gegnių ${R.R.n} → ${R1.n} (${R1.sec}); sąmata perskaičiuota (${Math.round(S0.est)} → ${Math.round(S1.est)} €)`, [S0, S1, R1]);
  // „Įvertinti gegnes U ir energijos skaičiavime“
  await pg.click('.statyb [data-kx="rafOn"]'); await pg.waitForTimeout(1100);
  const S2 = await snap(), A2 = await pg.evaluate(() => { const p = N.App.p, R = N.Statyb.roofStruct(p), m = N.Statyb.get(p, 'roof').layers.find((l) => l.main); return { applied: R.applied, frac: m.frac, fracT: m.fracT, t: m.t, uNow: R.uNow, uRaf: R.uRaf, exp: R.sec.b / (R.step * 10), btn: !!document.querySelector('.statyb [data-kx="rafOff"]'), shown: parseFloat(document.getElementById('st-uval').textContent.replace(',', '.')), dR: N.Statyb.dR(p, 'roof') }; });
  chk(A2.applied && Math.abs(A2.frac - A2.exp) < 1e-9 && A2.fracT === 200 && Math.abs(A2.uNow - A2.uRaf) < 1e-12 && Math.abs(A2.shown - A2.uRaf) < 0.001 && A2.btn, `gegnės įvertintos sluoksnyje (medienos dalis ${(A2.frac * 100).toFixed(1)} % per ${A2.fracT} mm): sluoksnių U = ${A2.shown}`, A2);
  chk(S2.uRoof > S1.uRoof && S2.c1 > S1.c1 && A2.dR < 0 && S2.est === S1.est && S2.ins === S1.ins, `energijos skaičiavimas naudoja U su gegnėmis (stogo U ${S1.uRoof.toFixed(4)} → ${S2.uRoof.toFixed(4)}, C1 didėja); šiltinimo storis ir sąmata nepakito`, [S1, S2]);
  await pg.click('.statyb [data-kx="rafOff"]'); await pg.waitForTimeout(1000);
  const S3 = await snap();
  chk(Math.abs(S3.uRoof - S1.uRoof) < 1e-12 && Math.abs(S3.c1 - S1.c1) < 1e-12, 'nuėmus – energija kaip prieš tai');
  // 3D pjūvis: gegnės tikru skerspjūviu
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); });
  const V = await pg.evaluate(async () => { const v = N.App.v3; v.rebuild(); const R = N.Statyb.roofStruct(N.App.p); const a = v.statybSet({ cut: true, axis: 'x', pos: 0.45, kind: 'roof' }); const mA = v._statyb.grp.children.find((o) => o.userData.statyb && o.userData.statyb.kind === 'rafter'); const legend = (document.querySelector('.v3statyb [data-sp-raf]') || {}).textContent || '';
    const bx = v.statybSet({ axis: 'y', pos: 0.3 }); const mB = v._statyb.grp.children.find((o) => o.userData.statyb && o.userData.statyb.kind === 'rafter'); let w = null, hgt = null;
    if (mB) { const P = mB.geometry.attributes.position, xs = [], ys = []; for (let i = 0; i < 6; i++) { xs.push(P.getX(i)); ys.push(P.getY(i)); } w = Math.max(...xs) - Math.min(...xs); hgt = Math.max(...ys) - Math.min(...ys); }
    v.statybSet({ cut: false, open: false }); return { a: a.info.rafters, ca: a.info.count.rafter, b: bx.info.rafters, cb: bx.info.count.rafter, nameA: mA && mA.userData.statyb.name, legend, w, hgt, sec: R.sec, step: R.step }; });
  chk(V.a && V.a.along === 2 && V.a.cross === 0 && /Gegnės 63×200|Gegnės \d+×\d+/.test(V.nameA) && /Gegnės .* mm kas 60 cm/.test(V.legend), `skersiniame pjūvyje – gegnė palei kiekvieną šlaitą (2); legendoje „Gegnės ${V.sec.name} mm kas ${V.step} cm“`, V);
  chk(V.b && V.b.cross >= 20 && Math.abs(V.w - V.sec.b / 1000) < 0.002 && Math.abs(V.hgt - (V.sec.h / 1000) / Math.cos(30 * Math.PI / 180)) < 0.004, `išilginiame pjūvyje – ${V.b ? V.b.cross : 0} gegnių skerspjūviai: plotis ${V.sec.b} mm, aukštis ${V.sec.h} mm (statmenai šlaitui)`, V);
  // CSV ir plokščias stogas
  const C = await pg.evaluate(() => { const csv = N.Statyb.layersCSV(N.App.p); return { raf: /"Stogo konstrukcija";"Gegnės C24"/.test(csv), snow: /Sniego apkrova \(prielaida\)/.test(csv) && /reikia konstruktoriaus skaičiavimo/.test(csv) }; });
  chk(C.raf && C.snow, 'sluoksnių CSV papildytas stogo konstrukcija (gegnės, kiekiai, U, sniego prielaida)');
  await pg.evaluate(() => N.App.newFromTemplate('atriumas-170')); await pg.waitForTimeout(1500);
  const F = await pg.evaluate(async () => { const R = N.Statyb.roofStruct(N.App.p); N.Statyb.open(N.App, 'roof'); await new Promise((r) => setTimeout(r, 400)); return { flat: R.flat, n: R.n, txt: document.querySelector('.statyb .st-body').textContent, tbl: !!document.querySelector('.statyb [data-roofst]'), btn: !!document.querySelector('.statyb [data-kx="rafOn"]') }; });
  chk(F.flat && F.n === 0 && !F.tbl && !F.btn && /Stogas plokščias/.test(F.txt) && /gegnių nėra/.test(F.txt), 'plokščiam stogui: gegnių nėra, nurodoma į „Laikantys elementai“');
  // paprasta versija
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1200);
  const eB = await snap(); await pg.evaluate(() => N.UIStart.setVersion('simple', true)); await pg.waitForTimeout(500); const eS = await snap();
  chk(eB.est === eS.est && eB.uRoof === eS.uRoof, 'paprastoje versijoje – ta pati kaina ir stogo U');
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB STOGAS: KLAIDA ${bad}` : `STATYB STOGAS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
