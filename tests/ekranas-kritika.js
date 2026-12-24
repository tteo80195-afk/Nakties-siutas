// EKRANAS – kritikos (docs/kritika, šaka darbas/kritika) EKRANAS punktai: S34 viena statybos trukmė, S35 kaina intervale, S37 sijos tik statybininkams, S38 telefone viena antraštė, S54 „Įrankiai“ telefone ne tuščias.
// Paleidimas: node tests/ekranas-kritika.js   (paskutinė eilutė „EKRANAS KRITIKA: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const errs = [];
  const open = async (W, H, tpl) => { const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); }); await pg.reload(); await pg.waitForTimeout(1500); await pg.evaluate((t) => N.App.newFromTemplate(t), tpl); await pg.waitForTimeout(2500); return pg; };
  /* S34 + S35 – kompiuteryje */
  for (const tpl of ['seimos-100', 'dviaukstis-180']) {
    const pg = await open(1440, 900, tpl);
    await pg.waitForFunction(() => document.querySelector('#pdur') && /mėn/.test(document.querySelector('#pdur').textContent), null, { timeout: 15000 }).catch(() => {});
    const strip1 = await pg.evaluate(() => document.querySelector('#pdur').textContent.trim());
    await pg.evaluate(() => N.App.setStep('cost')); await pg.waitForTimeout(1500);
    const kpi = await pg.evaluate(() => { const e = document.querySelector('#pb .kpi-dur b'); return e ? e.textContent.trim() : null; });
    await pg.evaluate(() => N.App.setStep('build')); await pg.waitForTimeout(1500);
    const strip2 = await pg.evaluate(() => document.querySelector('#pdur').textContent.trim());
    const num = (s) => { const m = /(\d+[,.]\d)/.exec(s || ''); return m ? m[1] : null; };
    chk(num(strip1) && num(strip1) === num(kpi) && num(strip2) === num(kpi), `${tpl}: S34 – viena trukmė: juosta ${strip1}, Sąmata ${kpi}, po Sąmatos juosta ${strip2}`, JSON.stringify({ strip1, kpi, strip2 }));
    await pg.evaluate(() => N.App.setStep('docs')); await pg.waitForTimeout(1800);
    const P = await pg.evaluate(() => { const e = document.querySelector('#pb .ek-k-pr b'), tx = e ? e.textContent : ''; const nums = (tx.match(/\d[\d\s\u00a0]*\d/g) || []).map((x) => +x.replace(/[\s\u00a0]/g, '')); return { tx, nums, est: Math.round(N.App.est().total), dp: Math.round((N.Core.derive(N.App.p).price || {}).total || 0) }; });
    const inI = (v) => P.nums.length === 2 ? v >= P.nums[0] && v <= P.nums[1] : P.nums.length === 1 && Math.abs(P.nums[0] - v) <= 1;
    chk(inI(P.est) && inI(P.dp), `${tpl}: S35 – sąmata ${P.est} € ir kaina ${P.dp} € – santraukos intervale „${P.tx.trim()}“`, JSON.stringify(P));
    /* S37 – sijos paprastoje versijoje nerodomos, statybininkui – rodomos */
    await pg.evaluate(() => N.App.setStep('plan')); await pg.waitForTimeout(800);
    const S7 = await pg.evaluate(async () => {
      // tarpatramis.js piešia sijas g.t34 (linija #7a2e8e + užrašas „S-1 HEB160“) – tikrinama, ar paprastoje versijoje jie paslėpti
      const svg = document.querySelector('#svg'), NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g'); g.setAttribute('class', 't34 ek-test');
      g.innerHTML = '<line x1="0" y1="0" x2="100" y2="0" stroke="#7a2e8e"/><text x="50" y="-5">S-1 HEB160</text>'; svg.appendChild(g);
      const vis = () => [...g.querySelectorAll('text, line')].filter((t) => getComputedStyle(t).display !== 'none').length;
      N.UIStart.setVersion('simple', true); await new Promise((r) => setTimeout(r, 200)); const simple = vis();
      N.UIStart.setVersion('builder', true); await new Promise((r) => setTimeout(r, 200)); const builder = vis();
      N.UIStart.setVersion('simple', true); g.remove();
      return { all: 2, simple, builder };
    });
    chk(S7.all === 0 || (S7.simple === 0 && S7.builder > 0), `${tpl}: S37 – sijų užrašai paprastoje versijoje nerodomi (${S7.simple}), statybininkui – rodomi (${S7.builder})`, JSON.stringify(S7));
    await pg.close();
  }
  /* S38 – telefone viena antraštė */
  {
    const pg = await open(390, 844, 'seimos-100');
    for (const st of ['cost', 'build', 'docs']) {
      await pg.evaluate((st) => N.App.setStep(st), st); await pg.waitForTimeout(1200);
      const R = await pg.evaluate(() => { const v = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.height > 0 && r.width > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && e.getClientRects().length > 0; }; return { ms: v(document.querySelector('#mshead')), dbar: v(document.querySelector('#dbar')), x: [...document.querySelectorAll('#msclose, #dclose')].filter(v).length }; });
      chk(R.ms && !R.dbar && R.x === 1, `390: S38 – ${st}: viena antraštė ir vienas ✕`, JSON.stringify(R));
    }
    // S54: Sąmatoje / Statyboje / Dokumentuose „Įrankiai“ – ne tuščias lapas (stalčius užsidaro, rodomi plano įrankiai)
    for (const st of ['cost', 'build', 'docs']) {
      await pg.evaluate((st) => N.App.setStep(st), st); await pg.waitForTimeout(1000);
      await pg.click('[data-ms="tools"]'); await pg.waitForTimeout(700);
      const R = await pg.evaluate(() => ({ ms: document.body.dataset.ms, drawer: document.body.dataset.drawer || null, n: [...document.querySelectorAll('#dock button')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height > 0).length }));
      chk(R.ms === 'tools' && !R.drawer && R.n >= 5, `390: S54 – ${st} → „Įrankiai“: lapas ne tuščias (${R.n} įrankių)`, JSON.stringify(R));
      if (st === 'cost') await pg.screenshot({ path: require('path').join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 's54-irankiai-390.png') });
    }
    await pg.evaluate(() => N.App.setStep('cost')); await pg.waitForTimeout(1000);
    await pg.click('#msclose'); await pg.waitForTimeout(800);
    chk(await pg.evaluate(() => !document.body.dataset.drawer && !document.body.dataset.ms), '390: S38 – ✕ uždaro lapą ir stalčių (kaip stalčiaus „Uždaryti“)');
    await pg.close();
  }
  /* kompiuteryje stalčiaus juosta lieka */
  {
    const pg = await open(1440, 900, 'seimos-100');
    await pg.evaluate(() => N.App.setStep('cost')); await pg.waitForTimeout(1200);
    chk(await pg.evaluate(() => { const e = document.querySelector('#dbar'); return !!(e && e.offsetParent); }), '1440: stalčiaus antraštė su „Uždaryti“ – kaip buvo');
    await pg.close();
  }
  chk(!errs.length, 'be klaidų', errs.join(' | '));
  await b.close(); srv.close();
  console.log(`EKRANAS KRITIKA: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
