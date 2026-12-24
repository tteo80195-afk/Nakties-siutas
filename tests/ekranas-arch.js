// EKRANAS – „Architektūra“ (Išorės bruožų įrankis, duomenys / 3D / kaina – IŠORĖ N.IsoreArch), 1600×900 ir 390×844:
//  įėjimas Išorės skydelyje; kortelės (erkeris, balkonas, prancūziškas balkonas, prieangis, pergolė, stoginė, žiemos sodas, kampinis langas, stoglangis)
//  su peržiūra, variantu, puse ir „+X €“; „Pridėti“ – elementas prie pasirinktos pusės, kaina = kortelės; perkelti į kitą pusę; pašalinti;
//  atšaukti grąžina; „Stoglangis“ – plano įrankis „roofwin“; langas telpa ekrane.
// Paleidimas: node tests/ekranas-arch.js [kadrai]   (paskutinė eilutė „EKRANAS ARCH: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'arch');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const num = (s) => parseFloat(String(s || '').replace(/[^\d,]/g, '').replace(',', '.'));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1600, 900], [390, 844]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(2000);
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180')); await pg.waitForTimeout(3000);
    await pg.evaluate(() => N.App.setStep('out')); await pg.waitForTimeout(900);
    if (phone) { await pg.evaluate(() => N.Screens.sheet('info')); await pg.waitForTimeout(400); }
    chk(await pg.evaluate(() => !!document.querySelector('#pb [data-aopen]')), `${tag}: Išorės skydelyje – „Architektūra“`);
    await pg.evaluate(() => document.querySelector('#pb [data-aopen]').click()); await pg.waitForTimeout(1500);
    const cards = await pg.evaluate(() => [...document.querySelectorAll('#ekArch .ek-ac')].map((c) => ({ t: c.dataset.atype || 'roofwin', pv: !!c.querySelector('.ek-kpv svg'), pr: c.querySelector('.ek-kp').textContent })));
    chk(cards.length >= 9 && cards.every((c) => c.pv), `${tag}: ${cards.length} kortelės su peržiūra`, JSON.stringify(cards));
    chk(cards.filter((c) => c.t !== 'roofwin').every((c) => /^\+[\d\s  ]+€$/.test(c.pr.trim())), `${tag}: kiekviena (išskyrus stoglangį) – „+X €“`, JSON.stringify(cards.map((c) => c.pr)));
    const F = await pg.evaluate(() => { const d = document.querySelector('#ekArch .ek-kbox'), r = d.getBoundingClientRect(); return { out: [...d.querySelectorAll('*')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 1 && (q.right > Math.min(innerWidth, r.right) + 1 || q.left < Math.max(0, r.left) - 1); }).length, doc: document.documentElement.scrollWidth > innerWidth + 1 }; });
    chk(!F.out && !F.doc, `${tag}: langas telpa ekrane`, JSON.stringify(F));
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-architektura.png`) });
    // erkeris – rytuose (kitas variantas)
    await pg.evaluate(() => { const s = document.querySelector('#ekArch [data-avar="bay"]'); s.value = s.options[2].value; s.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForTimeout(500);
    await pg.click('#ekArch [data-aside="bay:E"]'); await pg.waitForTimeout(700);
    const shown = await pg.evaluate(() => document.querySelector('#ekArch [data-atype="bay"] .ek-kp').textContent);
    const p0 = await pg.evaluate(() => Math.round(N.estimate(N.App.p).total));
    await pg.click('#ekArch [data-aadd="bay"]'); await pg.waitForTimeout(1200);
    const r1 = await pg.evaluate((p0) => { const L = N.IsoreArch.list(N.App.p), r = L.find((q) => q.type === 'bay'); return { n: L.length, n_: r && r.n, variant: r && r.variant, d: Math.round(N.estimate(N.App.p).total) - p0, banner: document.querySelector('#ekArch .ek-kdone').innerText }; }, p0);
    chk(r1.n === 1 && r1.n_ && r1.n_[0] > 0.7 && Math.abs(r1.d - num(shown)) <= 2 && /Pridėta/.test(r1.banner), `${tag}: erkeris pridėtas rytuose, kaina +${r1.d} € (kortelėje ${shown.trim()})`, JSON.stringify(r1));
    chk(await pg.evaluate(() => document.querySelector('#ekArch').hidden), `${tag}: pridėjus langas užsiveria (neuždengia skydelio, nereikia Esc)`);
    await pg.evaluate(() => N.EkArch.open()); await pg.waitForTimeout(500);
    // perkelti į pietus
    await pg.evaluate(() => { const id = N.IsoreArch.list(N.App.p)[0].id; document.querySelector(`#ekArch [data-amove="${id}:S"]`).click(); }); await pg.waitForTimeout(1200);
    const r2 = await pg.evaluate(() => { const r = N.IsoreArch.list(N.App.p)[0]; return { n: N.IsoreArch.list(N.App.p).length, n_: r.n, variant: r.variant }; });
    chk(r2.n === 1 && r2.n_[1] > 0.7 && r2.variant === r1.variant, `${tag}: perkelta į pietus, variantas tas pats`, JSON.stringify(r2));
    // atšaukti (perkėlimas → atgal į rytus)
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(800);
    chk(await pg.evaluate(() => { const r = N.IsoreArch.list(N.App.p)[0]; return r && r.n[0] > 0.7; }), `${tag}: atšaukus – vėl rytuose`);
    await pg.evaluate(() => N.App.redo()); await pg.waitForTimeout(600);
    // pašalinti
    await pg.evaluate(() => { const d = document.querySelector('#ekArch'); if (d.hidden) N.EkArch.open(); }); await pg.waitForTimeout(500);
    await pg.evaluate(() => document.querySelector('#ekArch [data-arm]').click()); await pg.waitForTimeout(900);
    chk(await pg.evaluate((p0) => N.IsoreArch.list(N.App.p).length === 0 && Math.abs(Math.round(N.estimate(N.App.p).total) - p0) <= 1, p0), `${tag}: pašalinta, kaina grįžo`);
    // balkonas + prieangis – 3D kadras
    await pg.click('#ekArch [data-aadd="balcony"]'); await pg.waitForTimeout(900);
    await pg.evaluate(() => N.EkArch.open()); await pg.waitForTimeout(500);
    await pg.click('#ekArch [data-aadd="porch"]'); await pg.waitForTimeout(900);
    // stoglangis – plano įrankis
    await pg.evaluate(() => document.querySelector('#ekArch [data-aroof]').click()); await pg.waitForTimeout(800);
    chk(await pg.evaluate(() => (N.App.plan.tool === 'roofwin' || N.App.toolUi === 'roofwin') && document.querySelector('#ekArch').hidden && (N.Screens.phone() ? N.Screens.cur() === 'plan' : !N.Shell.ins.off)), `${tag}: „Stoglangis“ – įjungtas plano įrankis, 2D planas atidarytas, langas uždarytas`);
    if (shots) { await pg.evaluate(() => { N.App.setTool('select'); const v = N.App.v3; v.fitView(); }); await pg.waitForTimeout(2500); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-3d.png`) }); }
    // tikslūs matmenys be stogo žymėjimo 3D: Išorė → Architektūra → Matmenys (≤ 3 paspaudimai)
    if (W >= 1000) {
      await pg.evaluate(() => { N.App.setTool('select'); N.App.setStep('plan'); N.App.select(null); }); await pg.waitForTimeout(500);
      const ar0 = await pg.evaluate(() => N.IsoreArch.list(N.App.p).map((r) => r.id));
      await pg.click('#steps [data-step="out"], [data-zone="out"]').catch(() => pg.evaluate(() => N.App.setStep('out'))); await pg.waitForTimeout(700);
      await pg.click('#pb [data-aopen]'); await pg.waitForTimeout(500);
      const rid = ar0[ar0.length - 1];
      await pg.click(`#ekArch [data-adim="${rid}"]`); await pg.waitForTimeout(400);
      chk(await pg.evaluate(() => !!document.querySelector('#ekArch [data-adimk="w"]') && !!document.querySelector('#ekArch [data-adimk="d"]')), `${tag}: Išorė → Architektūra → Matmenys – plotis / gylis (3 paspaudimai, be stogo 3D)`);
      chk(await pg.evaluate(() => !!document.querySelector('#ekArch [data-atype="colonnade"]')), `${tag}: kolonada (portikas) – tarp tipų`);
      await pg.fill('#ekArch [data-adimk="w"]', '420'); await pg.press('#ekArch [data-adimk="w"]', 'Enter'); await pg.waitForTimeout(600);
      const w1 = await pg.evaluate((id) => (N.IsoreArch.list(N.App.p).find((r) => r.id === id) || {}).w, rid);
      chk(w1 === 420 && await pg.evaluate(() => !!document.querySelector('#ekArch [data-adimk="w"]')), `${tag}: plotis 420 cm įrašytas, laukai lieka atidaryti`, w1);
      await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
      chk(await pg.evaluate((id) => (N.IsoreArch.list(N.App.p).find((r) => r.id === id) || {}).w !== 420, rid), `${tag}: Ctrl+Z – plotis grįžta`);
      await pg.evaluate(() => N.EkArch.close());
    }
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS ARCH: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
