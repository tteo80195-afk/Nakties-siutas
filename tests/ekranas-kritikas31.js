// EKRANAS – kritikas 31 (Aruodo testas), 1280×800, 1440×900, 1920×1080, 390×844:
//  1) apkeistas vaizdas (2D didelis, 3D langelyje): 3D langelis numatytai nedengia namo plane, yra „Suskleisti 3D“ ir tempimo rankenėlė;
//  2) grįžus iš „Pirmu asmeniu“ / „Trečiu asmeniu“ – + / − ir „Rodyti visą planą“ vėl matomi (telefone – vėl atidarytas 2D plano lapas);
//  3) 2 aukštas be laiptų: įspėjimas kainos juostoje atskiroje eilutėje, neišlenda, kaina pilna; lygio juostelė ir skydelis nepersidengia.
// Paleidimas: node tests/ekranas-kritikas31.js [kadrai]   (paskutinė eilutė „EKRANAS K31: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas');
const shots = process.argv[2] === 'kadrai';
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const ZOOM = () => { const z = document.querySelector('#cv .zoomw'); const b = z ? [...z.querySelectorAll('button')].filter((x) => { const r = x.getBoundingClientRect(); return x.offsetParent && r.width > 10 && r.bottom <= innerHeight && r.top >= 0; }) : []; return b.map((x) => x.id); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1280, 800], [1440, 900], [1920, 1080], [390, 844]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(2000);
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(3000);

    // 2) grįžimas iš pirmo / trečio asmens
    if (phone) { await pg.click('#mbar [data-ms="plan"]'); await pg.waitForTimeout(500); }
    const z0 = await pg.evaluate(ZOOM);
    for (const c of ['first', 'third']) {
      await pg.click(`#v3cam [data-cam="${c}"]`); await pg.waitForTimeout(1500);
      await pg.click('#v3cam [data-cam="top"]'); await pg.waitForTimeout(1200);
      const z1 = await pg.evaluate(ZOOM);
      chk(z0.length === 3 && z1.length === 3, `${tag}: grįžus iš „${c === 'first' ? 'Pirmu' : 'Trečiu'} asmeniu“ – + / − ir „Rodyti visą planą“ matomi`, JSON.stringify({ z0, z1, ms: await pg.evaluate(() => document.body.dataset.ms || '') }));
    }
    if (phone) { await pg.evaluate(() => N.Screens.sheet(null)); await pg.waitForTimeout(300); }

    // 1) apkeistas vaizdas: 3D langelis nedengia namo, suskleidžiamas, tempiamas
    if (!phone) {
      await pg.evaluate(() => N.Shell.setSwap(true)); await pg.waitForTimeout(1500);
      const cov = () => pg.evaluate(() => {
        const v = document.querySelector('#v3').getBoundingClientRect();
        const rooms = [...document.querySelectorAll('#svg .room')].map((r) => r.getBoundingClientRect()).filter((r) => r.width > 2);
        const ov = (a) => Math.max(0, Math.min(a.right, v.right) - Math.max(a.left, v.left)) * Math.max(0, Math.min(a.bottom, v.bottom) - Math.max(a.top, v.top));
        const area = rooms.reduce((s, r) => s + r.width * r.height, 0), cov = rooms.reduce((s, r) => s + ov(r), 0);
        const f = document.querySelector('#ekSwFold'), rs = document.querySelector('#ekSwRs');
        return { n: rooms.length, frac: area ? cov / area : 1, fold: !!(f && f.offsetParent), rs: !!(rs && getComputedStyle(rs).display !== 'none'), v: [v.width, v.height].map(Math.round) };
      });
      const c0 = await cov();
      chk(c0.n > 3 && c0.frac < 0.02, `${tag}: apkeistame vaizde 3D langelis nedengia namo (${(c0.frac * 100).toFixed(1)} %)`, JSON.stringify(c0));
      chk(c0.fold && c0.rs, `${tag}: 3D langelyje – „Suskleisti 3D“ ir tempimo rankenėlė`, JSON.stringify(c0));
      if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-k31-apkeista.png`) });
      await pg.click('#ekSwFold'); await pg.waitForTimeout(700);
      const c1 = await cov();
      chk(c1.v[1] <= 48 && c1.fold, `${tag}: „Suskleisti 3D“ – langelis juostelė ${c1.v.join('×')}, mygtukas išskleisti matomas`, JSON.stringify(c1));
      await pg.click('#ekSwFold'); await pg.waitForTimeout(700);
      const rr = await pg.evaluate(() => { const r = document.querySelector('#ekSwRs').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: document.querySelector('#v3').getBoundingClientRect().width }; });
      await pg.mouse.move(rr.x, rr.y); await pg.mouse.down(); await pg.mouse.move(rr.x + 80, rr.y - 40, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(500);
      const w2 = await pg.evaluate(() => document.querySelector('#v3').getBoundingClientRect().width);
      chk(w2 > rr.w + 40, `${tag}: tempiant rankenėlę 3D langelis didėja (${Math.round(rr.w)} → ${Math.round(w2)})`);
      await pg.evaluate(() => N.Shell.setSwap(false)); await pg.waitForTimeout(600);
    }

    // 3) 2 aukštas be laiptų – įspėjimas kainos juostoje
    await pg.evaluate(() => N.App.newFromTemplate('dviaukstis-180')); await pg.waitForTimeout(3000);
    await pg.evaluate(() => { const A = N.App; A.p.items = A.p.items.filter((it) => !(N.ITEMS[it.cat] || {}).stairs); A.commit(); });
    await pg.waitForTimeout(1500);
    const pw = await pg.evaluate(() => {
      const ps = document.querySelector('#pstrip'), w = document.querySelector('#pwarn'), sum = document.querySelector('#psum');
      if (!w || !ps.offsetParent) return { none: !w, hidden: !ps.offsetParent };
      const P = ps.getBoundingClientRect(), Wr = w.getBoundingClientRect(), S = sum.getBoundingClientRect();
      const lv = document.querySelector('#ekLv'), L = lv && !lv.hidden ? lv.getBoundingClientRect() : null, pan = document.querySelector('#panel').getBoundingClientRect();
      return { txt: w.textContent, inside: Wr.left >= P.left - 1 && Wr.right <= P.right + 1 && Wr.bottom <= P.bottom + 1, ownRow: Wr.top >= S.bottom - 1, sumFull: sum.scrollWidth <= sum.clientWidth + 1 && !/…/.test(sum.textContent) && S.right <= P.right, sum: sum.textContent, lvOk: !L || (L.top >= P.bottom && pan.top >= L.bottom), panOk: pan.top >= P.bottom };
    });
    if (phone) chk(!pw.none || pw.hidden, `${tag}: telefone kainos juosta – apatinėje juostoje (įspėjimas nerodomas juostelėje)`, JSON.stringify(pw));
    else {
      chk(/laipt/.test(pw.txt || '') && pw.inside && pw.ownRow, `${tag}: įspėjimas „${pw.txt}“ atskiroje eilutėje, neišlenda`, JSON.stringify(pw));
      chk(pw.sumFull, `${tag}: kaina pilna „${pw.sum}“`, JSON.stringify(pw));
      chk(pw.lvOk && pw.panOk, `${tag}: lygio juostelė ir skydelis po kainos juosta – nepersidengia`, JSON.stringify(pw));
      if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-k31-be-laiptu.png`) });
    }
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS K31: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
