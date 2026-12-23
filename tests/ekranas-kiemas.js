// EKRANAS: „Kiemas“, „Epoksidinės grindys“ ir statybininko ekranas, 1600×900 ir 390×844.
//  – Kiemas: įėjimas Aplinkos skydelyje; skirtukai Baseinai ir kubilai / Dangos / Poilsis / Šviestuvai; kortelės su peržiūra ir „+X €“;
//    „Pridėti“ baseiną → Aplinkos objektas laisvoje vietoje (ne ant namo), kaina padidėja tiek, kiek rodė kortelė; danga „Visoms“ keičia medžiagą;
//    gultas – lauko daiktas; langas telpa ekrane, Esc uždaro;
//  – Epoksidas: įėjimas Vidaus skydelyje; 4 grupės; „Taikyti“ pažymėtai patalpai keičia r.floor ir kainą;
//  – Statybininkas: sluoksnių lentelė ir kitos lentelės neišlenda už lango; telefone grafikas slenkamas (.ek-gs).
// Paleidimas: node tests/ekranas-kiemas.js [kadrai]   (paskutinė eilutė „EKRANAS KIEMAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'kiemas');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const FIT = () => {
  const d = document.querySelector('#ekKiemas .ek-kbox'), r = d.getBoundingClientRect();
  const out = [...d.querySelectorAll('*')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 1 && (q.right > Math.min(innerWidth, r.right) + 1 || q.left < Math.max(0, r.left) - 1); }).length;
  const cut = [...d.querySelectorAll('button')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent.trim()).slice(0, 4);
  return { out, cut, l: r.left, rr: r.right, doc: document.documentElement.scrollWidth > innerWidth + 1 };
};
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
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForTimeout(3000);

    // Kiemas
    await pg.evaluate(() => N.App.setStep('site')); await pg.waitForTimeout(900);
    if (phone) { await pg.evaluate(() => N.Screens.sheet('info')); await pg.waitForTimeout(400); }
    chk(await pg.evaluate(() => !!document.querySelector('#pb .ek-kent [data-kopen="pools"]')), `${tag}: Aplinkos skydelyje – „Kiemas“`);
    await pg.evaluate(() => document.querySelector('#pb [data-kopen="pools"]').click()); await pg.waitForTimeout(800);
    const tabs = await pg.evaluate(() => [...document.querySelectorAll('#ekKiemas [data-ktab]')].map((x) => x.dataset.ktab));
    chk(['pools', 'paving', 'rest', 'lights'].every((k) => tabs.includes(k)), `${tag}: Kiemo skirtukai ${tabs.join(', ')}`);
    const counts = {};
    for (const k of ['pools', 'paving', 'rest', 'lights']) {
      await pg.click(`#ekKiemas [data-ktab="${k}"]`); await pg.waitForTimeout(400);
      await pg.waitForFunction(() => !/Įkeliamas katalogas/.test(document.querySelector('#ekKiemas').textContent), null, { timeout: 30000 }).catch(() => {});
      counts[k] = await pg.evaluate(() => { const c = [...document.querySelectorAll('#ekKiemas .ek-kc:not(.off):not(.ek-kcat)')]; return { n: c.length, pv: c.filter((x) => x.querySelector('.ek-kpv svg')).length, pr: c.filter((x) => /[+−]\s?[\d\s ]+\s?€/.test(x.querySelector('.ek-kp').textContent)).length }; });
      const KC = await pg.evaluate(() => { const c = [...document.querySelectorAll('#ekKiemas .ek-kcat')]; return { n: c.length, pv: c.filter((x) => x.querySelector('.ek-kpv svg, .ek-kpv canvas:not([hidden])')).length, rng: c.filter((x) => /nuo .+ iki .+/.test(x.querySelector('.ek-kr').textContent)).length, pre: c.filter((x) => x.querySelector('.ek-kpre')).length }; });
      chk(KC.n >= 1 && KC.pv === KC.n && KC.rng === KC.n, `${tag} ${k}: katalogas – ${KC.n} variantų su peržiūra ir kaina intervalu (${KC.pre} „preliminari“)`, JSON.stringify(KC));
      const F = await pg.evaluate(FIT);
      chk(!F.out && !F.cut.length && !F.doc, `${tag} ${k}: langas telpa, mygtukai nenukirsti`, JSON.stringify(F));
      if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-kiemas-${k}.png`) });
    }
    chk(counts.pools.n >= 4 && counts.paving.n >= 12 && counts.rest.n >= 8 && counts.lights.n >= 4, `${tag}: pasirinkimų – baseinai ${counts.pools.n}, dangos ${counts.paving.n}, poilsis ${counts.rest.n}, šviestuvai ${counts.lights.n}`, JSON.stringify(counts));
    chk(Object.values(counts).every((c) => c.pv === c.n && c.pr === c.n), `${tag}: kiekviena kortelė – su peržiūra ir kaina „+X €“`, JSON.stringify(counts));
    const honest = await pg.evaluate(() => { const bad = []; document.querySelectorAll('#ekKiemas .ek-kcat').forEach((c) => { const r = N.Variantai.all('kiemas').find((x) => x.id === c.dataset.kat); const prel = !(r.saltinis && r.saltinis.patikrinta) || (r.ispejimai || []).includes('kaina-prielaida'); if (prel !== !!c.querySelector('.ek-kpre')) bad.push(r.id); }); return bad; });
    chk(!honest.length, `${tag}: nepatikrintos kainos – su ženkleliu „preliminari“, patikrintos – be jo`, honest.join(','));
    // katalogo įrašas → kieme
    const kc0 = await pg.evaluate(() => (N.App.p.site.objects || []).length + N.App.p.items.length);
    await pg.evaluate(() => document.querySelector('#ekKiemas [data-kcat]').click()); await pg.waitForTimeout(900);
    chk(await pg.evaluate((n) => (N.App.p.site.objects || []).length + N.App.p.items.length === n + 1, kc0), `${tag}: katalogo variantas pridėtas į kiemą`);
    // baseinas
    await pg.click('#ekKiemas [data-ktab="pools"]'); await pg.waitForTimeout(300);
    const shown = await pg.evaluate(() => { const c = document.querySelector('#ekKiemas [data-kopt="pool-comp"] .ek-kp').textContent; return parseFloat(c.replace(/[^\d,]/g, '').replace(',', '.')); });
    const p0 = await pg.evaluate(() => N.estimate(N.App.p).total);
    await pg.click('#ekKiemas [data-kadd="pool-comp"]'); await pg.waitForTimeout(1200);
    const pool = await pg.evaluate((p0) => {
      const p = N.App.p, it = p.items.filter((x) => /^sk-baseinas/.test(x.cat)).pop(), c = N.ITEMS[it.cat], w = it.w || c.w, d = it.d || c.d;
      const R = { x0: it.x - w / 2, x1: it.x + w / 2, y0: it.y - d / 2, y1: it.y + d / 2 };
      const onHouse = p.rooms.filter((r) => !N.isOutdoor(r) && (r.level || 0) === 0).some((r) => r.pts.some((q) => q[0] > R.x0 && q[0] < R.x1 && q[1] > R.y0 && q[1] < R.y1) || (() => { const c = [(R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2]; return N.G.inPoly(c, r.pts); })());
      const s = p.site, inSite = R.x0 >= s.x && R.y0 >= s.y && R.x1 <= s.x + s.w && R.y1 <= s.y + s.d;
      return { d: Math.round(N.estimate(p).total - p0), onHouse, inSite };
    }, p0);
    chk(pool.d > 1000 && Math.abs(pool.d - shown) <= 2 && !pool.onHouse && pool.inSite, `${tag}: baseinas pridėtas sklype, ne ant namo; kaina +${pool.d} € (kortelėje ${shown} €)`, JSON.stringify(pool));
    // danga „Visoms“
    await pg.click('#ekKiemas [data-ktab="paving"]'); await pg.waitForTimeout(300);
    const rs = await pg.evaluate(() => { const b = document.querySelector('#ekKiemas [data-kmode="restyle"]'); return b ? b.dataset.kadd : null; });
    if (rs) {
      await pg.click(`#ekKiemas [data-kmode="restyle"][data-kadd="${rs}"]`); await pg.waitForTimeout(900);
      chk(await pg.evaluate((id) => { const o = N.Kiemas.TABS().flatMap((x) => x.opts).find((x) => x.id === id); return N.App.p.site.objects.filter((x) => !x.ref && (x.kind === 'paving' || x.kind === 'deck')).some((x) => x.cfg && x.cfg.mat === o.mat) || N.App.p.rooms.some((r) => N.isOutdoor(r) && r.floor === o.mat); }, rs), `${tag}: „Visoms“ – esamoms dangoms nauja medžiaga`);
    }
    // gultas
    await pg.click('#ekKiemas [data-ktab="rest"]'); await pg.waitForTimeout(300);
    const n0 = await pg.evaluate(() => N.App.p.items.filter((i) => i.cat === 'lounger').length);
    await pg.click('#ekKiemas [data-kadd="lounger"]'); await pg.waitForTimeout(900);
    chk(await pg.evaluate((n0) => N.App.p.items.filter((i) => i.cat === 'lounger').length === n0 + 1, n0), `${tag}: gultas pridėtas kaip lauko daiktas`);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
    chk(await pg.evaluate(() => document.querySelector('#ekKiemas').hidden), `${tag}: Esc uždaro Kiemo langą`);
    if (phone) await pg.evaluate(() => N.Screens.sheet(null));

    // Epoksidas
    await pg.evaluate(() => { N.App.setStep('finish'); const r = N.App.p.rooms.find((q) => /Techn/.test(q.name)); N.App.select({ kind: 'room', id: r.id }); }); await pg.waitForTimeout(900);
    if (phone) { await pg.evaluate(() => N.Screens.sheet('info')); await pg.waitForTimeout(400); }
    chk(await pg.evaluate(() => !!document.querySelector('#pb .ek-kent [data-kopen="epoxy"]')), `${tag}: Vidaus skydelyje – „Epoksidinės grindys“`);
    await pg.evaluate(() => document.querySelector('#pb [data-kopen="epoxy"]').click()); await pg.waitForTimeout(700);
    const ep = await pg.evaluate(() => ({ tabs: document.querySelectorAll('#ekKiemas [data-ktab]').length, n: document.querySelectorAll('#ekKiemas .ek-kc').length, room: document.querySelectorAll('#ekKiemas [data-kroom].on').length }));
    chk(ep.tabs === 4 && ep.n >= 5 && ep.room === 1, `${tag}: epoksidas – 4 grupės, ${ep.n} spalvos, pažymėta patalpa`, JSON.stringify(ep));
    const F2 = await pg.evaluate(FIT);
    chk(!F2.out && !F2.doc, `${tag}: epoksido langas telpa`, JSON.stringify(F2));
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-epoksidas.png`) });
    await pg.click('#ekKiemas [data-ktab="metalizuotas"]'); await pg.waitForTimeout(400);
    const e0 = await pg.evaluate(() => N.estimate(N.App.p).total);
    await pg.click('#ekKiemas .ek-kc [data-kadd]'); await pg.waitForTimeout(900);
    const ea = await pg.evaluate((e0) => { const r = N.App.p.rooms.find((q) => /Techn/.test(q.name)); return { floor: r.floor, d: Math.round(N.estimate(N.App.p).total - e0) }; }, e0);
    chk(/epoksidas-metalizuotas/.test(ea.floor) && ea.d !== 0, `${tag}: „Taikyti“ – patalpos grindys ${ea.floor}, kaina ${ea.d > 0 ? '+' : ''}${ea.d} €`, JSON.stringify(ea));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    if (phone) await pg.evaluate(() => N.Screens.sheet(null));

    // Statybininkas
    await pg.evaluate(() => N.UIStart.setVersion('builder', true)); await pg.waitForTimeout(800);
    for (const tb of ['wall', 'energy', 'mep', 'bear']) {
      await pg.evaluate((tb) => N.Statyb && N.Statyb.open(N.App, tb), tb); await pg.waitForTimeout(900);
      const s = await pg.evaluate(() => {
        const d = document.querySelector('#dlg'); if (!d || !d.open) return { none: 1 };
        const B = d.getBoundingClientRect(), root = d.querySelector('.statyb');
        const out = [...root.querySelectorAll('input, select, button, td, th')].filter((e) => e.offsetParent && !e.closest('.ek-ts') && e.getBoundingClientRect().right > B.right + 2).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 15)).slice(0, 4);
        const ts = [...root.querySelectorAll('.ek-ts')].filter((w) => w.getBoundingClientRect().right > B.right + 2).length; // slenkamas rėmelis pats telpa
        return { out, ts, doc: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      chk(!s.none && !s.out.length && !s.ts && !s.doc, `${tag}: statybininko „${tb}“ – laukai ir lentelės neišlenda`, JSON.stringify(s));
      if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-statyb-${tb}.png`) });
    }
    await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d && d.open) d.close(); });
    await pg.evaluate(() => N.App.setStep('build')); await pg.waitForTimeout(2500);
    if (phone) { await pg.evaluate(() => N.Screens.sheet('info')); await pg.waitForTimeout(500); }
    const g = await pg.evaluate(() => { const s = document.querySelector('#pb svg.gantt'); if (!s) return { none: 1 }; const w = s.closest('.ek-gs'), r = s.getBoundingClientRect(); return { wrapped: !!w, w: Math.round(r.width), scroll: w ? getComputedStyle(w).overflowX : '' }; });
    chk(!g.none && g.wrapped && (phone ? g.w >= 470 && g.scroll === 'auto' : true), `${tag}: grafikas ${phone ? 'slenkamas, ' + g.w + ' px pločio' : 'skydelyje'}`, JSON.stringify(g));
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS KIEMAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
