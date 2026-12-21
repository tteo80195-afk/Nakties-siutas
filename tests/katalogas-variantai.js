/* Katalogo dydis (vertinimo sritis 7): parametriniai variantai (dydžiai, spalvos), baldų katalogas su LT kainomis (KAT rev 9, 462 eil.),
   T37: prekės (su šaltiniu), variantai ir parametriniai baldai skaičiuojami atskirai; parametriniai dydžiai – ne prekės (žr. tests/t37-katalogas.js),
   paieška per visus variantus, parduotuvių nuorodos, 3D greitis su daug skirtingų dydžių.
   Patikra: įrašų skaičius, kiekvienas įrašas turi kainos šaltinį, paieška veikia (tikras įvedimas ir paspaudimai), konsolėje klaidų nėra.
   Paleidimas: node tests/katalogas-variantai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || path.join(__dirname, '..', 'docs', 'reports');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  // 1. Dydis ir kainų šaltiniai
  const st = await pg.evaluate(() => {
    const S = N.catalogStats(), E = N.catalogEntries();
    const noSrc = E.filter((e) => !['sheet', 'kat', 'est'].includes(e.src) && !(e.src === 'none' && N.ITEMS[e.cat].noPrice));
    const keys = new Set(E.map((e) => e.key));
    const kat = N.KAT.stats();
    const badKat = E.filter((e) => e.src === 'kat' && !(e.price > 0));
    return { S, noSrc: noSrc.map((e) => e.key), dupKeys: E.length - keys.size, kat, katRev: window.KAT_DATA.rev, badKat: badKat.length, katGeneric: E.filter((e) => e.src === 'kat' && e.kind === 'generic').length, none: E.filter((e) => e.src === 'none').map((e) => e.key + ' (' + N.ITEMS[e.cat].noPrice + ')') };
  });
  console.log('Katalogas:', JSON.stringify(st.S), 'KAT:', JSON.stringify(st.kat));
  // T37: anksčiau tikrinta „≥ 1 150 įrašų“ – skaičių pūtė sugeneruoti dydžiai su proporcinga kaina. Dabar prekės, variantai ir parametriniai baldai
  // skaičiuojami atskirai (tests/t37-katalogas.js), o parametriniai dydžiai prekėmis nelaikomi.
  ok(st.S.products >= 90 && st.S.products + st.S.variants + st.S.options + st.katGeneric === st.kat.byKind.item && st.S.generic >= 250, `katalogas: ${st.S.products} tikrų prekių (su šaltiniu) · ${st.S.variants} variantų · ${st.S.generic} parametrinių baldų; atskirai ${st.S.sizes} parametrinių dydžių (apytikslė kaina) ir ${st.S.mats} medžiagų`);
  ok(st.katRev >= 9 && st.kat.rows >= 462 && st.kat.unmapped <= 2, `baldų katalogas (LT kainos) rev ${st.katRev}: ${st.kat.rows} eil., prijungta ${st.kat.mapped}, neprijungta ${st.kat.unmapped}`);
  ok(st.noSrc.length === 0 && st.dupKeys === 0 && st.badKat === 0, `kiekvienas įrašas turi kainos šaltinį (lentelė ${st.S.bySrc.sheet || 0}, KAT ${st.S.bySrc.kat || 0}, įvertinimas ${st.S.bySrc.est || 0}, be kainos su priežastimi ${st.S.bySrc.none || 0})${st.noSrc.length ? ': ' + st.noSrc.slice(0, 5).join(', ') : ''}`);

  // 2. Paieška – tikras įvedimas
  await pg.click('#start [data-act="newblank"]'); await pg.waitForTimeout(600);
  await pg.click('#dock [data-tool="furniture"]'); await pg.waitForTimeout(300);
  const search = async (q) => {
    await pg.evaluate(() => { const c = document.querySelector('#pb .cat'); if (c) c.dataset.old = '1'; });
    await pg.fill('#f-cq', q);
    // skydelis perpiešiamas po 150 ms (įvedimo pauzė); apkrautoje mašinoje – vėliau: laukiama, kol sąrašas bus perpieštas pagal įvestą tekstą
    await pg.waitForFunction((q) => { const c = document.querySelector('#pb .cat'), m = document.querySelector('#pb p.mu'); return N.App.catQuery === q && c && !c.dataset.old && m && /^Rasta:/.test(m.textContent.trim()); }, q, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(250);
    return pg.evaluate(() => ({ n: document.querySelectorAll('#pb .cat [data-cat]').length, txt: (document.querySelector('#pb p.mu') || {}).textContent || '', first: [...document.querySelectorAll('#pb .cat [data-cat]')].slice(0, 4).map((b) => b.title.split(' · ')[0]) })); };
  const s1 = await search('lova 140');
  ok(s1.n >= 3 && s1.first.every((t) => /lova|lovos/i.test(t) && /140/.test(t)), `paieška „lova 140“: ${s1.txt} – ${s1.first.join('; ')}`);
  const s2 = await search('sofa');
  // T37: be skaičiaus užklausoje parametriniai dydžiai nerodomi (anksčiau „sofa“ rodė ≥ 30 įrašų su dydžiais) – lieka tikros prekės ir parametriniai baldai
  ok(s2.n >= 20 && /su šaltiniu [1-9]/.test(s2.txt), `paieška „sofa“: ${s2.txt}`);
  const s3 = await search('kilimas 200');
  ok(s3.n >= 3, `paieška „kilimas 200“: ${s3.txt}`);
  const s4 = await search('qwertyzx');
  ok(s4.n === 0 && /Pabandykite/.test(s4.txt), `nieko nerandant – patarimas („${s4.txt.trim()}“)`);
  // varianto dėjimas: „lova 140“ → pirmas įrašas → spustelėjimas plane
  await search('lova 140');
  const pick = await pg.evaluate(() => { const b = [...document.querySelectorAll('#pb .cat [data-isz]')][0]; return b ? { cat: b.dataset.cat, isz: b.dataset.isz, t: b.title } : null; });
  await pg.click(`#pb .cat [data-cat="${pick.cat}"][data-isz="${pick.isz}"]`); await pg.waitForTimeout(300);
  const box = await pg.$eval('#svg', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await pg.mouse.click(box[0], box[1]); await pg.waitForTimeout(400);
  const placed = await pg.evaluate((pick) => { const it = N.App.p.items[N.App.p.items.length - 1]; const s = N.ITEMS[pick.cat].sizes.find((x) => x.k === pick.isz); return it ? { cat: it.cat, size: it.size, w: it.w, d: it.d, sw: s.w, sd: s.d, panel: !!document.querySelector(`#pb [data-isize="${pick.isz}"].on`), price: N.estimate(N.App.p).lines.filter((l) => l.stage === 'furniture' || /BAL|KAT/.test(l.id)).length } : null; }, pick);
  ok(placed && placed.cat === pick.cat && placed.size === pick.isz && placed.w === placed.sw && placed.d === placed.sd && placed.panel, `paieškos įrašas „${pick.t.split(' · ')[0]}“ padėtas: ${placed && placed.w}×${placed && placed.d} cm, skydelyje pažymėtas tas dydis`);
  // KAT spalvos variantas su parduotuvės nuoroda
  await pg.keyboard.press('Escape');
  await pg.click('#dock [data-tool="furniture"]'); await pg.waitForTimeout(300);
  await search('aksominė sofa');
  const kpick = await pg.evaluate(() => { const b = document.querySelector('#pb .cat [data-icol][data-cat^="KAT-"]') || document.querySelector('#pb .cat [data-icol]'); return b ? { cat: b.dataset.cat, col: b.dataset.icol } : null; });
  ok(!!kpick, 'KAT spalvos variantas randamas paieška („aksominė sofa“)');
  if (kpick) {
    await pg.click(`#pb .cat [data-cat="${kpick.cat}"][data-icol="${kpick.col}"]`); await pg.waitForTimeout(300);
    await pg.mouse.click(box[0] + 10, box[1] - 10); await pg.waitForTimeout(400);
    const k = await pg.evaluate(() => { const it = N.App.p.items[N.App.p.items.length - 1]; const links = [...document.querySelectorAll('#pb .kat-shops a')].map((a) => a.textContent + ' ' + a.href); return { cat: it.cat, color: it.color, links }; });
    ok(k.cat === kpick.cat && k.color === kpick.col && k.links.some((l) => /ikea\.com\/lt\/lt\/search\/\?q=/.test(l)), `KAT variantas padėtas su spalva ${k.color}; parduotuvių nuorodos: ${k.links.join(' | ')}`);
  }
  await pg.screenshot({ path: path.join(OUT, 'katalogas-variantai.png') });

  // 3. 3D greitis: 300 baldų – vienodų ir skirtingų dydžių (InstancedMesh vienodiems)
  const perf = await pg.evaluate(async () => {
    const A = N.App;
    A.newFromTemplate('vila-220'); await new Promise((r) => setTimeout(r, 1200));
    const base = A.p.items.slice();
    const room = A.p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).sort((a, b) => Math.abs(N.G.area(b.pts)) - Math.abs(N.G.area(a.pts)))[0];
    const bb = N.G.bbox(room.pts);
    const cats = Object.values(N.ITEMS).filter((it) => it.sizes && it.autoSizes && !it.outdoor && !it.ceiling).slice(0, 60);
    const fill = (varied) => { A.p.items = base.slice(); for (let i = 0; i < 300; i++) { const c = cats[i % cats.length]; const s = varied ? c.sizes[i % c.sizes.length] : c.sizes[0]; A.p.items.push({ id: 'pf' + i, level: 0, cat: c.id, x: bb.x0 + 40 + (i % 20) * ((bb.w - 80) / 20), y: bb.y0 + 40 + Math.floor(i / 20) * ((bb.h - 80) / 15), rot: 0, size: s.k, w: s.w, d: s.d }); } A.p._rev++; };
    const t = () => { A.v3.rebuild(); const a = A.v3.buildMs; A.v3.rebuild(); return Math.min(a, A.v3.buildMs); };
    fill(false); const same = t();
    let draws = 0; A.v3.root.traverse((o) => { if (o.isMesh) draws++; });
    fill(true); const varied = t();
    let draws2 = 0; A.v3.root.traverse((o) => { if (o.isMesh) draws2++; });
    A.p.items = base; A.p._rev++; A.v3.rebuild();
    return { same: Math.round(same), varied: Math.round(varied), draws, draws2 };
  });
  console.log('3D:', JSON.stringify(perf));
  ok(perf.varied < Math.max(1500, perf.same * 3), `3D perstatymas su 300 baldų: vienodi dydžiai ${perf.same} ms (${perf.draws} tinklų), skirtingi ${perf.varied} ms (${perf.draws2} tinklų), programinis WebGL`);
  ok(!errs.length, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(process.env.TMPJ || '/tmp', 'katalogas-variantai.json'), JSON.stringify({ st, s1, s2, s3, perf }, null, 1));
  console.log(fails.length ? `KATALOGAS: ${fails.length} KLAIDOS` : `KATALOGAS: OK (${st.S.products} tikrų prekių · ${st.S.variants} variantų · ${st.S.generic} parametrinių baldų; ${st.S.sizes} parametrinių dydžių, ${st.S.mats} medžiagų)`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
});
