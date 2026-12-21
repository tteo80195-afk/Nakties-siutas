// EKRANAS: nauji skydeliai (Katalogas „Rinktis iš katalogo“, FABLE „Viskas namuose“) 1280×800, 1440×900, 1920×1080, 390×844:
//  skydelio dalis nenukirsta ir be horizontalios slinkties, katalogo langas telpa ekrane, uždaromas, po jo 3D juosta – vienoje eilutėje.
// Paleidimas: node tests/ekranas-skydeliai.js [kadrai]  (kadrai → docs/reports/kadrai/ekranas/po-<ekranas>-katalogas*.png)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas');
const shots = process.argv[2] === 'kadrai';
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const PANEL = () => {
  const pb = document.querySelector('#pb');
  const cut = [...pb.querySelectorAll('.vkpan button, .vkpan h2, .fable-pan button')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent.trim().slice(0, 40));
  const out = [...pb.querySelectorAll('.vkpan *, .fable-pan *')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.right > pb.getBoundingClientRect().right + 1).length;
  return { has: !!pb.querySelector('.vkpan'), n: pb.querySelectorAll('[data-vk],[data-fable]').length, cut, out, hscroll: pb.scrollWidth > pb.clientWidth + 1, docScroll: document.documentElement.scrollWidth > innerWidth + 1 };
};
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
    for (const [k, how] of [['virtuve', () => { N.App.setStep('finish'); const r = N.App.p.rooms.find((q) => /Virtuv/.test(q.name)); N.App.select({ kind: 'room', id: r.id }); }],
      ['baldas', () => { // FABLE „Viskas namuose“ daiktas virtuvėje
        N.App.setStep('finish'); const A = N.App, r = A.p.rooms.find((q) => /Virtuv/.test(q.name)), cat = Object.keys(N.ITEMS).find((k) => N.ITEMS[k].fable && !N.ITEMS[k].outdoor);
        const n = r.pts.length, o = { id: N.uid('i'), level: r.level, cat, x: Math.round(r.pts.reduce((s, q) => s + q[0], 0) / n), y: Math.round(r.pts.reduce((s, q) => s + q[1], 0) / n), rot: 0 };
        A.p.items.push(o); A.commit(); A.select({ kind: 'item', id: o.id }); }]]) {
      await pg.evaluate(how); await pg.waitForTimeout(900);
      if (phone) { await pg.evaluate(() => N.Screens && N.Screens.sheet('info')); await pg.waitForTimeout(400); }
      if (!phone) { const f = await pg.evaluate(() => ({ off: N.Shell.ins.off, z: document.body.dataset.zone, user: N.Shell._ekUser || null })); chk(f.off, `${tag} ${k}: Viduje 2D langelis suskleistas`, JSON.stringify(f)); }
      const P = await pg.evaluate(PANEL);
      chk(P.has && P.n >= 1, `${tag} ${k}: skydelyje „Rinktis iš katalogo“ (${P.n})`, JSON.stringify(P));
      chk(!P.cut.length && !P.out && !P.hscroll && !P.docScroll, `${tag} ${k}: katalogo skydelio dalis nenukirsta, be horizontalios slinkties`, JSON.stringify(P));
      if (shots) { await pg.evaluate(() => { const v = document.querySelector('#pb .vkpan'); if (v) v.scrollIntoView({ block: 'center' }); }); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-katalogas-${k}.png`) }); }
      if (!P.n) continue;
      await pg.evaluate(() => document.querySelector('#pb [data-vk], #pb [data-fable]').click()); await pg.waitForTimeout(3000);
      const Dg = await pg.evaluate(() => {
        const d = [...document.querySelectorAll('#vkdlg, .vk-dlg')].find((e) => getComputedStyle(e).display !== 'none' && !e.hidden), bx = d && (d.querySelector('.vkbox') || d.firstElementChild), x = d && [...d.querySelectorAll('button')].find((q) => /uždaryti|×|✕/i.test((q.getAttribute('aria-label') || '') + q.title + q.textContent));
        if (!d) return { none: 1 };
        const r = bx.getBoundingClientRect(), xr = x ? x.getBoundingClientRect() : null;
        const wide = [...bx.querySelectorAll('*')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName).slice(0, 5);
        return { vis: getComputedStyle(d).display !== 'none', l: Math.round(r.left), r: Math.round(r.right), xVis: !!(xr && xr.top >= 0 && xr.right <= innerWidth && xr.width > 0), wide, docScroll: document.documentElement.scrollWidth > innerWidth + 1, cards: bx.querySelectorAll('button, .card, [data-id]').length };
      });
      chk(Dg.vis && Dg.l >= 0 && Dg.r <= W && Dg.xVis && !Dg.wide.length && !Dg.docScroll, `${tag} ${k}: katalogo langas telpa ekrane, „×“ matomas`, JSON.stringify(Dg));
      if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-katalogas-${k}-langas.png`) });
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
      chk(await pg.evaluate(() => { return ![...document.querySelectorAll('#vkdlg, .vk-dlg')].some((e) => e.isConnected && getComputedStyle(e).display !== 'none' && !e.hidden); }), `${tag} ${k}: Esc uždaro katalogo langą`);
      if (phone) await pg.evaluate(() => N.Screens && N.Screens.sheet(null));
    }
    // visi skydeliai: Planas, Vidus (patalpa, FABLE daiktas), Išorė (stogas, fasadas, inžinerija), Aplinka (sklypas, reljefas), Sąmata, Statyba, Dokumentai
    const SCAN = () => {
      const pb = document.querySelector('#pb'), P = pb.getBoundingClientRect();
      const vis = [...pb.querySelectorAll('*')].filter((e) => e.offsetParent && e.getClientRects().length);
      const out = vis.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.right > P.right + 2 && getComputedStyle(e).position !== 'fixed'; }).map((e) => (e.className || e.tagName).toString().slice(0, 30)).slice(0, 4);
      const cut = vis.filter((e) => e.matches('button, h2, h3, .btn') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && !e.closest('select')).map((e) => e.textContent.trim().slice(0, 30)).slice(0, 4);
      const lv = document.querySelector('#ekLv'), L = lv && !lv.hidden && lv.offsetParent ? lv.getBoundingClientRect() : null, pan = document.querySelector('#panel').getBoundingClientRect();
      const hdr = [...document.querySelectorAll('#hdr button, #hdr input')].filter((e) => e.offsetParent).filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length;
      return { out, cut, hscroll: pb.scrollWidth > pb.clientWidth + 1, doc: document.documentElement.scrollWidth > innerWidth + 1, lvOv: L && pan.width ? Math.max(0, L.bottom - pan.top) > 1 && L.left < pan.right && L.right > pan.left : false, hdr };
    };
    const STATES = [['planas', () => N.App.setStep('plan')], ['vidus', () => N.App.setStep('finish')],
      ['stogas', () => { N.App._outTab = 'roof'; N.App.setStep('out'); }], ['fasadas', () => { N.App._outTab = 'fac'; N.App.setStep('out'); }], ['inzinerija', () => { N.App._outTab = 'eng'; N.App.setStep('out'); }],
      ['sklypas', () => { N.App._siteTab = 'site'; N.App.setStep('site'); }], ['reljefas', () => { N.App._siteTab = 'relief'; N.App.setStep('site'); }],
      ['samata', () => N.App.setStep('cost')], ['statyba', () => N.App.setStep('build')], ['dokumentai', () => N.App.setStep('docs')]];
    if (!phone) { // stalčiaus atsiradimo animacija neturi sukelti horizontalios slinkties nė vienam kadrui (anksčiau – atsitiktinis kritimas ties Sąmata)
      await pg.evaluate(() => N.App.setStep('plan')); await pg.waitForTimeout(500);
      const ov = await pg.evaluate(() => new Promise((res) => { const out = []; const t0 = performance.now(); const f = () => { const sw = document.documentElement.scrollWidth; if (sw > innerWidth + 1) out.push(Math.round(performance.now() - t0) + 'ms:' + sw); if (performance.now() - t0 < 2500) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); N.App.setStep('cost'); }));
      chk(!ov.length, `${tag}: atsirandant Sąmatos stalčiui – jokios horizontalios slinkties`, ov.slice(0, 4).join(', '));
    }
    for (const [k, fn] of STATES) {
      await pg.evaluate(fn); await pg.waitForTimeout(k === 'samata' || k === 'dokumentai' ? 1800 : 900);
      if (phone) { await pg.evaluate(() => N.Screens.sheet('info')); await pg.waitForTimeout(300); }
      const r = await pg.evaluate(SCAN);
      chk(!r.out.length && !r.cut.length && !r.hscroll && !r.doc && !r.lvOv && !r.hdr, `${tag} ${k}: skydelis telpa (be išlindimų, nukirpimų, persidengimų)`, JSON.stringify(r));
      if (shots && ['vidus', 'inzinerija', 'reljefas'].includes(k)) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-skydelis-${k}.png`) });
      if (phone) await pg.evaluate(() => N.Screens.sheet(null));
    }
    if (!phone) {
      const one = await pg.evaluate(() => { const t = [...document.querySelector('#v3 .v3bar').children].filter((e) => e.offsetParent && getComputedStyle(e).display !== 'none').map((e) => Math.round(e.getBoundingClientRect().top)); return Math.max(...t) - Math.min(...t) <= 2; });
      chk(one, `${tag}: su skydeliu 3D mygtukai vienoje eilutėje`);
    }
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS SKYDELIAI: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
