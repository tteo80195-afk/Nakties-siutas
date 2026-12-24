#!/usr/bin/env node
// P (Aruodas 13 – apvalus bokštelis, pusapvalis erkeris): braižant daugiakampį pelė
// (1) apskritimo 16 kraštinių (po 11°) nebeištiesinamos – ortogonalus pritraukimas tik iki ~6°, artimos ašiai kraštinės vis dar ištiesinamos;
// (2) nutolinus daugiakampis neužsidaro anksčiau laiko – uždaroma tik ≤ 30 cm nuo pirmo taško;
// (3) naujas kambarys, ≤ 1 m išsikišęs už paprasto (ne kadastro) sklypo – slenkamas sklypas, kambarys lieka ten, kur nubraižytas.
// Naudojimas: node tests/p-plan-apskritimas.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } const ext = path.extname(p); s.writeHead(200, { 'Content-Type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }[ext] || 'application/octet-stream' }); s.end(d); }); });
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: true })); });
    await pg.reload(); await pg.waitForTimeout(1200);
    await pg.evaluate(() => N.App.newFromTemplate('jaukus-80'));
    await pg.waitForFunction(() => N.App.p && N.App.p.rooms.length > 2, null, { timeout: 60000 });
    const C = [1290, -540], R = 180, circ = [];
    for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; circ.push([Math.round(C[0] + R * Math.cos(a)), Math.round(C[1] + R * Math.sin(a))]); }
    await pg.evaluate(() => { const A = N.App, p = A.p; p.rooms.length = 0; p.openings.length = 0; p.items.length = 0; p.levels = p.levels.filter((l) => l.idx === 0); p.site = { x: -900, y: -700, w: 3000, d: 3500 }; A.commit();
      A.roomType = 'hall'; A.addRoom([[700, -400], [1150, -400], [1150, 0], [700, 0]], false);
      const pl = A.plan, r = pl.svg.getBoundingClientRect(); pl.view.s = 0.17; pl.view.x = r.width / 2 - 1100 * 0.17; pl.view.y = r.height / 2 + 300 * 0.17; pl.render(); });
    await pg.click('#dock [data-tool="poly"]'); await pg.waitForTimeout(300);
    const scr = (w) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
    const draw = async (pts) => { for (const q of pts) { const S = await scr(q); await pg.mouse.click(S[0], S[1]); await pg.waitForTimeout(120); } await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); };
    const n0 = await pg.evaluate(() => N.App.p.rooms.length);
    await draw(circ);
    const r1 = await pg.evaluate(([n0, sp]) => { const p = N.App.p, nw = p.rooms.slice(n0); if (nw.length !== 1) return { n: nw.length }; const r = nw[0]; const d = Math.max(...sp.map((q) => Math.min(...r.pts.map((v) => Math.hypot(v[0] - q[0], v[1] - q[1]))))); return { n: 1, k: r.pts.length, d: Math.round(d), site: [p.site.x, p.site.y], toast: ((document.querySelector('#toast') || {}).textContent || '').slice(0, 160) }; }, [n0, circ]);
    chk(r1.n === 1 && r1.k === 16 && r1.d <= 10, 'apskritimas (16 kampų, nutolinta) – visi kampai ±10 cm, neužsidaro anksčiau', JSON.stringify(r1));
    chk(r1.site && r1.site[1] <= -720 && r1.site[1] >= -820 && /Sklypas paslinktas/.test(r1.toast), 'sklypas paslinktas (bokštelis 20 cm už ribos) – kambarys nepajudintas', JSON.stringify(r1));
    // artima ašiai kraštinė (2°) vis dar ištiesinama
    const n1 = await pg.evaluate(() => N.App.p.rooms.length);
    await pg.evaluate(() => { const t = document.querySelector('#toast'); if (t) t.classList.remove('on'), (t.style.display = 'none'); }); await pg.waitForTimeout(200);
    await draw([[1500, -300], [1900, -290], [1900, 0], [1500, 0]]);
    const r2 = await pg.evaluate((n1) => { const r = N.App.p.rooms[n1]; return r ? r.pts : { n: N.App.p.rooms.length, n1, tool: N.App.plan.tool, dr: N.App.plan.draft, t: ((document.querySelector('#toast') || {}).textContent || '').slice(0, 160) }; }, n1);
    chk(Array.isArray(r2) && r2.filter((v) => v[1] === -300).length >= 2, 'beveik horizontali kraštinė (1,4°) – ištiesinama', JSON.stringify(r2));
    // toli už sklypo – kambarys perkeliamas (K1 lieka)
    const r3 = await pg.evaluate(() => { const A = N.App, p = A.p, s0 = [p.site.x, p.site.y]; A.roomType = 'hall'; A.addRoom([[5000, 0], [5400, 0], [5400, 400], [5000, 400]], false); const r = p.rooms[p.rooms.length - 1]; return { s0, s1: [p.site.x, p.site.y], x: Math.max(...r.pts.map((v) => v[0])) }; });
    const r4 = await pg.evaluate(() => { const A = N.App, p = A.p; p.rooms = p.rooms.filter((r) => r.level !== 0 || r.type === 'hall'); p.rooms = p.rooms.filter((r, i, a) => r.type !== 'hall' || a.findIndex((q) => q.type === 'hall') === i); A.commit(); const s0 = [p.site.x, p.site.y]; const hall = p.rooms.find((r) => r.level === 0 && r.type === 'hall'); const b = N.G.bbox(hall.pts); A.roomType = 'storage'; A.addRoom([[b.x0, b.y0], [b.x0, b.y1], [s0[0] - 400, b.y1], [s0[0] - 400, b.y0]], false); const r = p.rooms[p.rooms.length - 1]; return { s0, s1: [p.site.x, p.site.y], x0: Math.min(...r.pts.map((v) => v[0])), want: s0[0] - 400 }; });
    chk(r4.x0 === r4.want && r4.s1[0] <= r4.want, 'kambarys prie namo 4 m už sklypo – slenkamas sklypas, kambarys lieka (naujas 38: oficina)', JSON.stringify(r4));
    chk(r3.s0[0] === r3.s1[0] && r3.s0[1] === r3.s1[1] && r3.x <= 2200, 'toli (> 1 m) už sklypo – sklypas nejuda, kambarys perkeliamas į sklypą', JSON.stringify(r3));
    chk(!errs.length, 'be pageerror', errs.join(' | '));
  } catch (e) { chk(false, 'vykdymas', e.stack); }
  await b.close(); srv.close();
  console.log(`PLANAS-APSKRITIMAS: ${failN ? 'KLAIDOS' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
});
