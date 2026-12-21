// EKRANAS – variantų palyginimas A / B / C (js/ekranas-palyginimas.js; duomenys – P N.Pro p.variants), 1600×900, 1280×800 ir 390×844.
//  B – kitos sienos, saulės elektrinė 5 kWp ir juoda keraminė čerpė (matoma 3D).
//  Įėjimai: meniu „Variantų palyginimas (A / B / C)“, Dokumentai; „Išsaugoti kaip A / B / C“ (perrašyti / pašalinti – du žingsniai);
//  lentelė: kaina, €/m², bendrasis plotas, energinė klasė, šildymo ir KV išlaidos, trukmė (P50), sprendimai; skirtumai paryškinti (geriau / blogiau),
//  „Tik skirtumai“; 3D juosta A / B – vienu paspaudimu, kamera ta pati; „Dabar“ grąžina neišsaugotą darbinę būseną; „Atšaukti“; PDF; telefone – be horizontalios slinkties.
// Paleidimas: node tests/ekranas-palyginimas.js [kadrai]   (paskutinė eilutė „EKRANAS PALYGINIMAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'palyginimas');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
const CAM = () => { const o = N.App.v3.orbit; return [o.theta, o.phi, o.radius, o.target.x, o.target.y, o.target.z].map((x) => +x.toFixed(4)).join(','); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1600, 900], [1280, 800], [390, 844]]) {
    const tag = W + '×' + H, phone = W <= 700, full = W !== 1280;
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, acceptDownloads: true });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(1500);
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !N.App.v3._busy, null, { timeout: 45000 }).catch(() => {});
    await pg.evaluate(() => N.App.setStep('out')); await pg.waitForTimeout(1200);
    // įėjimai
    chk(await pg.evaluate(() => !!document.querySelector('#menu [data-ekm="cmp"]')), `${tag}: meniu – „Variantų palyginimas (A / B / C)“`);
    chk(await pg.evaluate(() => { const b = document.querySelector('#ekVarBar'); return !b || b.hidden; }), `${tag}: be išsaugotų variantų 3D juostos nėra`);
    await pg.click('#mbtn'); await pg.waitForTimeout(250); await pg.click('#menu [data-ekm="cmp"]'); await pg.waitForTimeout(500);
    const E = await pg.evaluate(() => { const d = document.querySelector('#ekCmp'); return { open: !d.hidden, empty: d.querySelectorAll('.ek-cslot:not(.has)').length, save: [...d.querySelectorAll('[data-cact="save"]')].map((b) => b.dataset.slot).join(''), note: !!d.querySelector('.ek-cnote') && !d.querySelector('.ek-ct') }; });
    chk(E.open && E.empty === 3 && E.save === 'ABC' && E.note, `${tag}: tuščias – trys vietos „Išsaugoti kaip A / B / C“, paaiškinimas`, JSON.stringify(E));
    if (shots && full) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-tuscias.png`) });
    // A
    await pg.click('#ekCmp [data-cact="save"][data-slot="A"]'); await pg.waitForTimeout(700);
    const sA = await pg.evaluate(() => ({ v: N.App.p.variants.map((v) => v.slot + ':' + v.name).join(','), pro: N.Pro.compare(N.App.p).length, cols: document.querySelectorAll('#ekCmp .ek-ct thead th').length }));
    chk(sA.v === 'A:A variantas' && sA.pro === 2 && sA.cols === 3, `${tag}: „Išsaugoti kaip A“ – p.variants (tas pats N.Pro formatas, statybininko „Variantai“ mato)`, JSON.stringify(sA));
    await pg.click('#ekCmp .ek-kx'); await pg.waitForTimeout(200);
    // pakeičiamas namas: sienos, saulės elektrinė, stogas – ir B
    await pg.evaluate(() => { const p = N.App.p, cur = (p.exterior || {}).structure || 'SIE-01'; p.exterior = Object.assign({}, p.exterior, { structure: Object.keys(N.STRUCTURES).find((k) => k !== cur) }); p.utilities = Object.assign({}, p.utilities, { solar: 5 }); p.roof = Object.assign({}, p.roof, { cover: p.roof.cover === 'roof-ceramic-black' ? 'roof-concrete-red' : 'roof-ceramic-black' }); N.App.commit(); });
    await pg.waitForTimeout(800);
    await pg.evaluate(() => N.EkPalyginimas.open()); await pg.waitForTimeout(400);
    await pg.click('#ekCmp [data-cact="save"][data-slot="B"]'); await pg.waitForTimeout(900);
    const T = await pg.evaluate(() => {
      const d = document.querySelector('#ekCmp'), heads = [...d.querySelectorAll('.ek-ct thead th')].map((h) => h.textContent.trim()), rows = [...d.querySelectorAll('.ek-ct tbody tr')];
      const row = (k) => { const r = d.querySelector(`.ek-ct tr[data-crow="${k}"]`); return r ? [...r.querySelectorAll('td')].map((td) => ({ t: td.textContent.trim(), c: td.className })) : null; };
      return { heads, n: rows.length, names: rows.map((r) => r.querySelector('th').textContent.trim()), total: row('total'), wall: row('wall'), roof: row('roof'), heat: row('heat'), area: row('area'), same: d.querySelectorAll('.ek-ct tr.same').length, M: N.EkPalyginimas.metrics('B') };
    });
    chk(T.n === 10 && /Kaina/.test(T.names[0]) && T.names.some((x) => /m²/.test(x)) && T.names.some((x) => /plotas/.test(x)) && T.names.some((x) => /Energinė klasė/.test(x)) && T.names.some((x) => /Šildymas ir karštas vanduo/.test(x)) && T.names.some((x) => /trukmė/.test(x)), `${tag}: lentelė – kaina, €/m², plotas, energinė klasė, šildymo išlaidos, trukmė + sprendimai`, JSON.stringify(T.names));
    chk(T.M && T.M.total > 50000 && T.M.area > 50 && Math.abs(T.M.eur - T.M.total / T.M.area) < 0.01 && !!T.M.cls && T.M.heat > 0 && T.M.months > 3, `${tag}: B rodikliai (${Math.round(T.M && T.M.total)} €, ${T.M && T.M.cls}, ${T.M && T.M.months && T.M.months.toFixed(1)} mėn.)`, JSON.stringify(T.M));
    chk(T.wall && T.wall.length === 3 && !/diff/.test(T.wall[2].c), `${tag}: „Dabar“ = B – sienos B stulpelyje nepažymėtos`, JSON.stringify(T.wall));
    chk(T.wall && /diff/.test(T.wall[1].c), `${tag}: A sienos skiriasi nuo dabartinių – paryškinta`, JSON.stringify(T.wall));
    chk(T.heat && /diff/.test(T.heat[1].c) && /bad|good/.test(T.heat[1].c) && /[+−]/.test(T.heat[1].t), `${tag}: šildymo išlaidos A – skirtumas su ženklu ir spalva (geriau / blogiau)`, JSON.stringify(T.heat));
    chk(T.roof && /diff/.test(T.roof[1].c), `${tag}: stogo danga A ≠ dabartinė – paryškinta`, JSON.stringify(T.roof));
    chk(T.area && !/diff/.test(T.area.map((x) => x.c).join(' ')) && T.same >= 1, `${tag}: vienodos eilutės (plotas) – nepažymėtos, prislopintos`, JSON.stringify(T.area));
    await pg.click('#ekCmp .ek-conly'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => document.querySelectorAll('#ekCmp .ek-ct tbody tr').length < 10 && !document.querySelector('#ekCmp .ek-ct tr.same')), `${tag}: „Tik skirtumai“ – vienodos eilutės paslėptos`);
    await pg.click('#ekCmp .ek-conly'); await pg.waitForTimeout(300);
    const fit = await pg.evaluate(() => { const d = document.querySelector('#ekCmp'), bx = d.querySelector('.ek-kbox').getBoundingClientRect(); return { hs: d.scrollWidth > d.clientWidth + 1 || d.querySelector('.ek-kbox').scrollWidth > d.querySelector('.ek-kbox').clientWidth + 1, l: bx.left, r: bx.right }; });
    chk(!fit.hs && fit.l >= -1 && fit.r <= W + 1, `${tag}: langas telpa, be horizontalios slinkties`, JSON.stringify(fit));
    if (shots) { await pg.evaluate(() => { const t = document.querySelector('#ekCmp .ek-ctw'); if (t && innerWidth <= 700) t.scrollIntoView(); }); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-lentele.png`) }); }
    // PDF
    const dlP = pg.waitForEvent('download', { timeout: 30000 }).catch(() => null);
    await pg.click('#ekCmp [data-cact="pdf"]');
    const dl = await dlP; let pdf = null;
    if (dl) { const fp = await dl.path(); const buf = fs.readFileSync(fp); pdf = { size: buf.length, head: buf.slice(0, 4).toString(), name: dl.suggestedFilename() }; }
    const last = await pg.evaluate(() => N.EkPalyginimas.pdf.last);
    chk(pdf && pdf.head === '%PDF' && pdf.size > 3000 && last && last.rows === 10 && last.cols === 3, `${tag}: PDF atsisiunčiamas (${pdf && pdf.size} B, ${last && last.cols} stulpeliai)`, JSON.stringify([pdf, last]));
    // perrašyti / pašalinti – du žingsniai (C)
    await pg.click('#ekCmp [data-cact="save"][data-slot="C"]'); await pg.waitForTimeout(700);
    await pg.click('#ekCmp [data-cact="del"][data-slot="C"]'); await pg.waitForTimeout(200);
    const del1 = await pg.evaluate(() => N.App.p.variants.length);
    await pg.click('#ekCmp [data-cact="del"][data-slot="C"]'); await pg.waitForTimeout(600);
    chk(del1 === 3 && await pg.evaluate(() => N.App.p.variants.length === 2 && !N.App.p.variants.some((v) => v.slot === 'C')), `${tag}: „Pašalinti“ – pirmas paspaudimas tik klausia, antras pašalina`, del1);
    await pg.click('#ekCmp .ek-kx'); await pg.waitForTimeout(200);
    // neišsaugotas pakeitimas – „Dabar“ turi jį grąžinti
    await pg.evaluate(() => { N.App.p.utilities = Object.assign({}, N.App.p.utilities, { solar: 8 }); N.App.commit(); }); await pg.waitForTimeout(900);
    // 3D juosta
    const BAR = await pg.evaluate(() => { const r = (q) => { const e = document.querySelector(q); return e && !e.hidden && e.offsetParent ? e.getBoundingClientRect().toJSON() : null; }; const b = document.querySelector('#ekVarBar'); return { vis: !!(b && !b.hidden && b.offsetParent), txt: b && b.textContent, bar: r('#ekVarBar'), v3: r('#v3'), cv: r('#cv'), clk: r('#v3clock'), wx: r('#ekWx'), tb: r('#v3 .v3bar') }; });
    chk(BAR.vis && /A/.test(BAR.txt) && /B/.test(BAR.txt) && /Palyginti/.test(BAR.txt), `${tag}: 3D juosta – A, B, „Palyginti“`, JSON.stringify(BAR.txt));
    chk(BAR.bar && BAR.v3 && BAR.bar.left >= BAR.v3.left - 1 && BAR.bar.right <= BAR.v3.right + 1 && !ov(BAR.bar, BAR.cv) && !ov(BAR.bar, BAR.clk) && !ov(BAR.bar, BAR.wx) && !ov(BAR.bar, BAR.tb), `${tag}: juosta 3D vaizde ir nepersidengia su 2D langeliu, laikrodžiu, „Orai“, 3D įrankiais`, JSON.stringify(BAR));
    await pg.evaluate(() => { const v = N.App.v3; v.fitView(); }); await pg.waitForTimeout(800);
    await pg.evaluate(() => { const v = N.App.v3; v.orbit.theta += 0.5; v.orbit.phi = Math.min(v.orbit.phi, 1.0); v._applyOrbit(); v.dirty = true; }); await pg.waitForTimeout(400);
    const cam0 = await pg.evaluate(CAM);
    if (shots && full) { await pg.waitForTimeout(1200); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-3d-dabar.png`) }); }
    await pg.click('#ekVarBar [data-vb="A"]'); await pg.waitForTimeout(800);
    await pg.waitForFunction(() => !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(600);
    const vA = await pg.evaluate((C) => ({ cam: (C = N.App.v3.orbit, [C.theta, C.phi, C.radius, C.target.x, C.target.y, C.target.z].map((x) => +x.toFixed(4)).join(',')), sol: +(N.App.p.utilities || {}).solar || 0, st: N.EkPalyginimas.state(), on: (document.querySelector('#ekVarBar .on') || {}).textContent, now: !!document.querySelector('#ekVarBar [data-vb="now"]'), vars: N.App.p.variants.length }));
    chk(vA.st.viewing === 'A' && vA.on === 'A' && vA.sol !== 8 && vA.sol !== 5 && vA.vars === 2, `${tag}: vienu paspaudimu – 3D rodomas A (projektas = A, variantai išlieka)`, JSON.stringify(vA));
    chk(await pg.evaluate(() => { const b = document.querySelector('#ekVarBar [data-vb="B"]'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === b || b.contains(e); }), `${tag}: po perjungimo B mygtukas iškart paspaudžiamas (niekas neuždengia)`);
    chk(vA.cam === cam0, `${tag}: kamera ta pati (${cam0})`, vA.cam);
    chk(vA.now && vA.st.stash, `${tag}: neišsaugota darbinė būsena išlaikyta – juostoje „Dabar“`, JSON.stringify(vA));
    if (shots && full) { await pg.waitForTimeout(1200); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-3d-A.png`) }); }
    await pg.click('#ekVarBar [data-vb="B"]'); await pg.waitForTimeout(800);
    await pg.waitForFunction(() => !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(600);
    const vB = await pg.evaluate(() => ({ cam: (() => { const o = N.App.v3.orbit; return [o.theta, o.phi, o.radius, o.target.x, o.target.y, o.target.z].map((x) => +x.toFixed(4)).join(','); })(), sol: +(N.App.p.utilities || {}).solar || 0, st: N.EkPalyginimas.state() }));
    chk(vB.st.viewing === 'B' && vB.sol === 5 && vB.cam === cam0, `${tag}: A → B vienu paspaudimu, kamera ta pati`, JSON.stringify(vB));
    if (shots && full) { await pg.waitForTimeout(1200); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-3d-B.png`) }); }
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(800);
    chk(await pg.evaluate(() => N.App.p.utilities.solar !== 5), `${tag}: „Atšaukti“ grąžina ankstesnį (A)`);
    await pg.evaluate(() => N.App.redo()); await pg.waitForTimeout(600);
    await pg.click('#ekVarBar [data-vb="now"]'); await pg.waitForTimeout(1200);
    chk(await pg.evaluate(() => N.App.p.utilities.solar === 8 && !N.EkPalyginimas.state().stash && !N.EkPalyginimas.state().viewing && N.App.p.variants.length === 2), `${tag}: „Dabar“ – grąžinta neišsaugota darbinė būsena (8 kWp)`);
    // perkrovus variantai lieka (projekte)
    if (!phone) {
      await pg.evaluate(() => N.Store && N.Store.save && N.Store.save(N.App.p)); await pg.waitForTimeout(1000);
      await pg.reload(); await pg.waitForTimeout(2500);
      await pg.evaluate(() => { const c = document.querySelector('.ek-cont'); if (c && c.offsetParent) c.click(); }); await pg.waitForTimeout(1500);
      chk(await pg.evaluate(() => N.App.p.variants && N.App.p.variants.map((v) => v.slot).join('') === 'AB'), `${tag}: perkrovus variantai A ir B išlieka (projekte)`);
    }
    // Dokumentai – įėjimas
    if (!phone) {
      await pg.evaluate(() => N.App.setStep('docs')); await pg.waitForTimeout(1200);
      chk(await pg.evaluate(() => { const e = document.querySelector('#pb .ek-cent'); return !!(e && e.offsetParent); }), `${tag}: Dokumentuose – „Variantų palyginimas“`);
    }
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS PALYGINIMAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
