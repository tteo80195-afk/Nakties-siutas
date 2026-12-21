/* STATYB: energinė klasė – ko KONKREČIAI trūksta iki A+ / A++ (kuri atitvara, kiek cm šiltinimo, kokie langai) ir kiek tai kainuoja.
   Paketas išbandomas projekto kopijoje tuo pačiu N.Norms.energy, kaina – N.estimate skirtumas (KAINOS). Tikrinama: geram namui priemonių nereikia;
   prastam – paketas pasiekia klasę, žingsnių kainų suma = sąmatos skirtumas, pritaikius projektas tikrai pasiekia klasę; paprastoje versijoje – tas pats projektas. listen(0). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(d); }); }).listen(0, run);
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function run() {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const pg = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.energyPlan, null, { timeout: 60000 });
  await pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.App.newFromTemplate('seimos-100'); }); await pg.waitForTimeout(1500);
  const show = `(P) => P && ({ ok: P.ok, from: P.from, cls: P.cls, total: P.total, steps: P.steps.map((s) => ({ id: s.id, el: s.el || null, from: s.from, to: s.to, text: s.text, detail: s.detail || '', cost: s.cost, noCost: !!s.noCost })), left: P.left.map((x) => x.id) })`;
  const G = await pg.evaluate(`(() => { const show = ${show}; const p = N.App.p; return { cls: N.Statyb.energy(p).cls, ap: show(N.Statyb.energyPlan(p, 'A+')), app: show(N.Statyb.energyPlan(p, 'A++')) }; })()`);
  chk(G.cls === 'A++' && G.app.ok && !G.app.steps.length && G.app.total === 0 && !G.ap.steps.length, 'A++ namui priemonių nereikia (tuščias paketas, 0 €)', G);
  // prastas namas: ploni sluoksniai, 2 stiklų langai, be rekuperacijos ir saulės elektrinės, dujinis katilas
  const B = await pg.evaluate(`(async () => { const show = ${show}; const A = N.App, p = A.p; p.exterior = Object.assign({}, p.exterior, { insWall: 15, insRoof: 25, insFloor: 15 }); p.utilities = Object.assign({}, p.utilities, { recup: false, solar: 0, heat: 'INZ-22' }); p.openings.forEach((o) => { if (o.kind === 'window') o.frame = 'pvc2'; }); A.commit(); await new Promise((r) => setTimeout(r, 500));
    const e0 = N.estimate(p, { extras: false }).total, E = N.Statyb.energy(p); const out = { cls: E.cls, e0, miss: E.missing['A++'].map((m) => m.id) };
    for (const t of ['A+', 'A++']) { const P = N.Statyb.energyPlan(p, t), q = N.clone(p); P.steps.forEach((s) => s.fns.forEach((fn) => fn(q))); q._rev = (q._rev || 0) + 1; N.Core.derive.invalidate(q); out[t] = Object.assign(show(P), { clsQ: N.Norms.energy(q).cls, dEst: N.estimate(q, { extras: false }).total - e0, peek: !!N.Statyb.energyPlanPeek(p, t) }); }
    out.unchanged = Math.abs(N.estimate(p, { extras: false }).total - e0) < 0.01 && p.exterior.insWall === 15; return out; })()`);
  const rk = (c) => ['A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].indexOf(c);
  chk(rk(B.cls) > rk('A+') && B.miss.length >= 3, `prastas namas: klasė ${B.cls}, iki A++ trūksta: ${B.miss.join(', ')}`);
  chk(B['A+'].ok && rk(B['A+'].cls) <= rk('A+') && B['A+'].clsQ === B['A+'].cls && B['A+'].steps.length >= 1, `paketas iki A+: ${B['A+'].steps.length} priemonės → ${B['A+'].cls} (patikrinta atskirai perskaičiavus)`, B['A+']);
  chk(B['A++'].ok && B['A++'].cls === 'A++' && B['A++'].clsQ === 'A++' && B['A++'].steps.length > B['A+'].steps.length, `paketas iki A++: ${B['A++'].steps.length} priemonės → A++`, B['A++']);
  chk(['A+', 'A++'].every((t) => Math.abs(B[t].total - B[t].dEst) < 0.01 && Math.abs(B[t].steps.reduce((s, x) => s + x.cost, 0) - B[t].total) < 0.01), `kaina = sąmatos skirtumas (KAINOS): A+ ${Math.round(B['A+'].total)} €, A++ ${Math.round(B['A++'].total)} €`, [B['A+'].total, B['A+'].dEst, B['A++'].total, B['A++'].dEst]);
  const st = B['A++'].steps, ins = st.filter((s) => ['wall', 'roof', 'floor'].includes(s.el));
  chk(ins.length >= 2 && ins.every((s) => s.to > s.from && /→ \d+(,\d)? cm \(\+\d+(,\d)? cm\)/.test(s.text) && /U 0,\d{3} → 0,\d{3}/.test(s.detail) && s.cost > 0), 'atitvaros įvardytos konkrečiai: „… šiltinimas: X → Y cm (+Z cm)“, U prieš ir po, kaina', ins);
  chk(st.some((s) => s.id === 'win' && /Langai: \d+ vnt\./.test(s.text) && /Uw 1,2\d+ → 0,7\d+/.test(s.detail) && s.cost > 0), 'langai: kiek vienetų keisti, į kokius ir Uw prieš / po', st.filter((s) => s.id === 'win'));
  chk(st.some((s) => s.id === 'recup') && st.some((s) => s.id === 'heat' || s.id === 'pv'), 'sistemos: rekuperacija ir atsinaujinanti energija (šilumos siurblys / saulės elektrinė)', st.map((s) => s.id));
  chk(B.unchanged && B['A++'].peek, 'skaičiuojant paketą pats projektas ir jo kaina nepakito (bandoma kopijoje)');
  // langas: mygtukas → lentelė su kaina → „Pritaikyti“
  await pg.evaluate(() => { N.App.commit(); N.Statyb.open(N.App, 'energy'); }); await pg.waitForTimeout(500);
  const U0 = await pg.evaluate(() => ({ ask: [...document.querySelectorAll('.statyb [data-st="planCalc"]')].map((x) => x.dataset.target), tbl: document.querySelectorAll('.statyb table[data-plan]').length }));
  chk(U0.ask.join() === 'A+,A++' && U0.tbl === 0, 'lange: mygtukai „Parinkti priemones iki A+ / A++ ir jų kainą“ (skaičiuojama tik paprašius)', U0);
  await pg.click('.statyb [data-st="planCalc"][data-target="A++"]'); await pg.waitForSelector('.statyb table[data-plan="A++"]', { timeout: 30000 });
  const U1 = await pg.evaluate(() => { const t = document.querySelector('.statyb table[data-plan="A++"]'); return { rows: t.querySelectorAll('tbody tr').length, foot: t.querySelector('tfoot').textContent.replace(/\s+/g, ' '), eur: (t.textContent.match(/€/g) || []).length, apply: !!document.querySelector('.statyb [data-st="plan"][data-target="A++"]'), pre: /Preliminaru/.test(document.querySelector('.statyb .st-body').textContent) }; });
  chk(U1.rows === B['A++'].steps.length && /→ A\+\+/.test(U1.foot) && U1.eur >= U1.rows && U1.apply && U1.pre, `lentelė: ${U1.rows} priemonės su kainomis, iš viso ir klasė „→ A++“, pažymėta „preliminaru“`, U1);
  const e0 = B.e0;
  await pg.click('.statyb [data-st="plan"][data-target="A++"]'); await pg.waitForTimeout(1500);
  const AP = await pg.evaluate(() => { const p = N.App.p; return { cls: N.Norms.energy(p).cls, shown: document.getElementById('st-cls').textContent, est: N.estimate(p, { extras: false }).total, ins: [p.exterior.insWall, p.exterior.insRoof, p.exterior.insFloor], recup: p.utilities.recup, win: p.openings.filter((o) => o.kind === 'window').every((o) => o.frame === 'pvcA'), missing: N.Statyb.energy(p).missing['A++'].length }; });
  chk(AP.cls === 'A++' && AP.shown === 'A++' && AP.missing === 0 && AP.recup && AP.win && AP.ins[0] > 15, `pritaikius: projektas pasiekia A++ (šiltinimas ${AP.ins.join(' / ')} cm, langai PVC A++, rekuperacija)`, AP);
  chk(Math.abs(AP.est - e0 - B['A++'].total) < 0.01, `sąmata pasikeitė lygiai paketo suma (${Math.round(e0)} → ${Math.round(AP.est)} €)`, [AP.est - e0, B['A++'].total]);
  // paprasta versija – tas pats projektas, ta pati klasė ir kaina
  await pg.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close('ok'); N.UIStart.setVersion('simple', true); }); await pg.waitForTimeout(600);
  const SM = await pg.evaluate(() => ({ cls: N.Norms.energy(N.App.p).cls, est: N.estimate(N.App.p, { extras: false }).total }));
  chk(SM.cls === 'A++' && Math.abs(SM.est - AP.est) < 0.01, 'paprastoje versijoje – ta pati klasė ir kaina');
  chk(!errs.length, 'be puslapio klaidų', errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(bad ? `STATYB ENERGIJOS PRIEMONĖS: KLAIDA ${bad}` : `STATYB ENERGIJOS PRIEMONĖS: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
}
