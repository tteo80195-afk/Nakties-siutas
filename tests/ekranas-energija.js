// EKRANAS – „Energija“ langas (saulės elektrinė, poreikis, klasė prieš/po, sąnaudos), 1600×900 ir 390×844.
//  Įėjimai: Išorės skydelis (kompiuteryje) ir meniu „Energija ir saulės elektrinė“; kWp mygtukai keičia p.utilities.solar ir skaičius;
//  ženklas „skaičiavimas apytikslis“, prielaida su šaltiniu (PVGIS), klasė be elektrinės / dabar, sąnaudos; atšaukti grąžina; langas telpa ekrane.
// Paleidimas: node tests/ekranas-energija.js [kadrai]   (paskutinė eilutė „EKRANAS ENERGIJA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'energija');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const ORDER = ['A++', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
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
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !N.App.v3._busy, null, { timeout: 45000 }).catch(() => {});
    await pg.evaluate(() => { N.App.p.utilities = Object.assign({}, N.App.p.utilities, { solar: 0 }); N.App.commit(); N.App.setStep('out'); }); await pg.waitForTimeout(1200);
    if (!phone) {
      const en = await pg.evaluate(() => { const e = document.querySelector('#pb > .ek-eent'); return e && e.offsetParent ? e.textContent : null; });
      chk(en && /Energija/.test(en), `${tag}: Išorės skydelyje – „Energija“`, en);
      await pg.click('#pb > .ek-eent [data-eopen]');
    } else {
      chk(await pg.evaluate(() => !!document.querySelector('#menu [data-ekm="energy"]')), `${tag}: meniu – „Energija ir saulės elektrinė“`);
      await pg.click('#mbtn'); await pg.waitForTimeout(300);
      await pg.click('#menu [data-ekm="energy"]');
    }
    await pg.waitForTimeout(600);
    const D0 = await pg.evaluate(() => {
      const d = document.querySelector('#ekEnergy'), bx = d && d.querySelector('.ek-ebox'), r = bx && bx.getBoundingClientRect();
      const txt = d ? d.textContent : '';
      return { open: !!(d && !d.hidden && bx.offsetParent), apx: !!d.querySelector('.ek-eapx') && /skaičiavimas apytikslis/.test(d.querySelector('.ek-eapx').textContent),
        chips: [...d.querySelectorAll('[data-ekw]')].map((b) => +b.dataset.ekw), on: (d.querySelector('[data-ekw].on') || {}).dataset,
        src: /PVGIS/.test(txt) && /950 kWh\/kWp/.test(txt), note: /ne pažadas/.test(txt), need: /Šildymas/.test(txt) && /Karštas vanduo/.test(txt) && /Elektra/.test(txt) && /Šildymo galia/.test(txt),
        fitsW: r && r.left >= -1 && r.right <= innerWidth + 1, hscroll: bx.scrollWidth > bx.clientWidth + 2, cls: [...d.querySelectorAll('.ek-ecmp tbody tr:first-child td')].slice(1).map((td) => td.textContent.trim()) };
    });
    chk(D0.open, `${tag}: „Energija“ langas atsidaro`);
    chk(D0.apx, `${tag}: ženklas „skaičiavimas apytikslis“`);
    chk(D0.src, `${tag}: metinės gamybos prielaida su šaltiniu (950 kWh/kWp, PVGIS)`);
    chk(D0.note, `${tag}: be pažadų – pastaba „ne pažadas“`);
    chk(D0.need, `${tag}: poreikis – šildymas, karštas vanduo, elektra, šildymo galia`);
    chk(D0.chips.join(',') === '0,3,5,8,10' && D0.on && D0.on.ekw === '0', `${tag}: kWp mygtukai 0/3/5/8/10, pažymėta „Nėra“`, JSON.stringify(D0));
    chk(await pg.evaluate(() => { const bx = document.querySelector('#ekEnergy .ek-ebox'), n = bx.querySelector('.ek-enote'); return bx.getBoundingClientRect().bottom >= n.getBoundingClientRect().bottom - 1; }), `${tag}: lango fonas apima visą turinį (ilgas langas slenkamas)`);
    chk(D0.fitsW && !D0.hscroll, `${tag}: langas telpa į plotį, be horizontalios slinkties`, JSON.stringify(D0));
    const c0 = await pg.evaluate(() => { const x = N.EkEnergija.data(N.App.p); return { kW: x.kW, cost: x.now.costYear, base: x.base.costYear, cls: x.now.cls, bcls: x.base.cls, inv: x.inv, tot: N.estimate(N.App.p).total }; });
    chk(c0.kW === 0 && c0.cost === c0.base && c0.cls === c0.bcls && !c0.inv, `${tag}: be elektrinės – „prieš“ = „dabar“, investicijos nėra`, JSON.stringify(c0));
    await pg.click('#ekEnergy [data-ekw="5"]'); await pg.waitForTimeout(700);
    const c5 = await pg.evaluate(() => { const x = N.EkEnergija.data(N.App.p), d = document.querySelector('#ekEnergy'); return { sol: N.App.p.utilities.solar, ext: !!(N.App.p.exterior && N.App.p.exterior.solar && N.App.p.exterior.solar.on), kW: x.kW, y: x.yieldKWh, cost: x.now.costYear, base: x.base.costYear, cls: x.now.cls, bcls: x.base.cls, inv: x.inv, tot: N.estimate(N.App.p).total, on: (d.querySelector('[data-ekw].on') || {}).dataset.ekw, txt: d.querySelector('.ek-ekpi').textContent, open: !d.hidden }; });
    chk(c5.sol === 5 && c5.kW === 5 && c5.on === '5' && c5.open, `${tag}: 5 kWp – p.utilities.solar = 5, mygtukas pažymėtas, langas lieka`, JSON.stringify(c5));
    chk(!c5.ext, `${tag}: stogo modulių (Išorė) nejungia`, JSON.stringify(c5));
    chk(c5.y === 4750 && /4\s?750 kWh/.test(c5.txt), `${tag}: metinė gamyba ≈ 4 750 kWh`, c5.txt);
    chk(c5.inv > 0 && Math.abs(c5.tot - c0.tot - c5.inv) < 2, `${tag}: investicija = sąmatos skirtumas (${c5.inv} €)`, JSON.stringify([c0.tot, c5.tot, c5.inv]));
    const pv = await pg.evaluate(() => { const d = document.querySelector('#ekEnergy'); return { pre: !!d.querySelector('.ek-ekpi .ek-kpre'), rng: /intervalas/.test(d.querySelector('.ek-ekpi').textContent), note: !!d.querySelector('[data-pvnote]') && /tik informacija/.test(d.querySelector('[data-pvnote]').textContent), data: (({ prelim, invR }) => ({ prelim, invR }))(N.EkEnergija.data(N.App.p)) }; });
    chk(pv.data.prelim ? pv.pre && pv.rng : !pv.pre, `${tag}: investicija – „preliminari“ ir intervalas, kai Kainų kaina nepatikrinta`, JSON.stringify(pv));
    chk(pv.note, `${tag}: Kainų paramos pastaba (tik informacija, sąmatos nemažina)`, JSON.stringify(pv));
    chk(c5.cost < c5.base && c5.base === c0.base, `${tag}: sąnaudos su elektrine mažesnės (${c5.base} → ${c5.cost} €)`, JSON.stringify(c5));
    chk(ORDER.indexOf(c5.cls) <= ORDER.indexOf(c5.bcls), `${tag}: klasė prieš/po (${c5.bcls} → ${c5.cls}) ne blogesnė`);
    const shown = await pg.evaluate(() => [...document.querySelectorAll('#ekEnergy .ek-ecmp tbody tr:first-child td')].slice(1).map((td) => td.textContent.trim()));
    chk(shown[0] === c5.bcls && shown[1] === c5.cls, `${tag}: lentelėje rodoma klasė prieš/po`, JSON.stringify(shown));
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-energija.png`) });
    if (phone && shots) { await pg.evaluate(() => { const o = document.querySelector('#ekEnergy'); o.scrollTop = o.scrollHeight; }); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-energija-apacia.png`) }); }
    await pg.evaluate(() => { const d = document.querySelector('#ekEnergy details'); if (d) d.open = true; });
    chk(await pg.evaluate(() => document.querySelectorAll('#ekEnergy details tbody tr').length >= 2), `${tag}: šildymo šaltinių palyginimas (Kainos / normos)`);
    const gap = await pg.evaluate(() => { const g = document.querySelector('#ekEnergy .ek-egap'); return g ? g.textContent : null; });
    chk(gap && /A\+\+/.test(gap), `${tag}: ko trūksta iki A++ (Statybininko N.Statyb.energy)`, gap);
    await pg.click('#ekEnergy [data-estat]'); await pg.waitForTimeout(800);
    chk(await pg.evaluate(() => document.querySelector('#ekEnergy').hidden && !!document.querySelector('#dlg[open] .statyb')), `${tag}: „Išsamiai – Statybininkas“ atidaro energijos skirtuką`);
    await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d && d.open) d.close(); }); await pg.waitForTimeout(300);
    await pg.evaluate(() => N.EkEnergija.open()); await pg.waitForTimeout(400);
    await pg.click('#ekEnergy .ek-kx'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => document.querySelector('#ekEnergy').hidden), `${tag}: „Uždaryti“`);
    await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(500);
    chk(await pg.evaluate(() => !(N.App.p.utilities || {}).solar), `${tag}: atšaukti – elektrinė vėl 0`);
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS ENERGIJA: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
