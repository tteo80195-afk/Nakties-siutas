// Programa anglų kalba (nk-lang = en): įkeliama neužstringant, atidaromi 3 šablonai ir pagrindinės skiltys, konsolėje klaidų nėra.
// Anksčiau EN užstrigdavo: i18n.js MutationObserver tapatų vertimą („m²“ → „m²“) rašydavo iš naujo ir sukeldavo begalinį mutacijų ciklą.
// Naudojimas: node tests/i18n-en-ikelimas.js   (laisvas prievadas)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };
// puslapio užstrigimą atpažįstame iš to, kad evaluate negrąžina atsakymo per nustatytą laiką
const within = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('UŽSTRIGO: ' + what + ' > ' + ms + ' ms')), ms))]);
const TPL = ['seimos-100', 'barn-90', 'kubas-160'];
const STEPS = ['plan', 'finish', 'ext', 'cost', 'build'];
const HANG = 60000; // ilgiau – laikome, kad puslapis užstrigo

(async () => {
  await new Promise((r) => srv.listen(PORT, () => { PORT = srv.address().port; r(); }));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.addInitScript(() => { try { localStorage.setItem('nk-lang', 'en'); } catch (e) {} });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  const res = { loads: [] };
  try {
    const t0 = Date.now();
    await pg.goto(`http://localhost:${PORT}/`, { timeout: HANG });
    const loadMs = Date.now() - t0;
    await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: HANG }); // E1.3: šablonų sąrašas – atskiras pradžios ekrano vaizdas (kortelės DOM, paspaudžiamos per DOM)
    const st = await within(pg.evaluate(() => ({ lang: N.LANG, dict: Object.keys((N.I18N && N.I18N.en) || {}).length, dcl: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd), load: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd), html: document.documentElement.lang })), HANG, 'pradžios ekranas');
    res.loads.push({ what: 'pradžia', loadMs, ...st });
    chk(st.lang === 'en' && st.html === 'en' && st.dict > 100, `EN įkelta: žodyne ${st.dict} tekstų, DOMContentLoaded ${st.dcl} ms, load ${st.load} ms (goto ${loadMs} ms)`);
    for (const id of TPL) {
      await within(pg.evaluate(() => document.getElementById('home').click()), HANG, 'pradžios ekranas');
      await pg.waitForTimeout(400);
      const t1 = Date.now();
      // spaudžiame per DOM: Playwright click laukia kadrų, o pirmas 3D atvaizdavimas su swiftshader užima kelias sekundes (ir LT kalba)
      await within(pg.evaluate((t) => document.querySelector(`[data-tpl="${t}"]`).click(), id), HANG, 'šablono paspaudimas ' + id);
      await within(pg.waitForFunction(() => N.App.p && document.getElementById('start').hidden, null, { timeout: HANG, polling: 200 }), HANG + 5000, 'šablonas ' + id);
      const openMs = Date.now() - t1;
      const steps = [];
      for (const s of STEPS) {
        const t2 = Date.now();
        const r = await within(pg.evaluate((st) => { document.querySelector(`#steps li[data-step="${st}"]`).click(); return { len: document.getElementById('pb').textContent.length }; }, s), HANG, `${id} → ${s}`);
        steps.push(`${s} ${Date.now() - t2} ms`);
        if (!(r.len > 20)) chk(false, `${id} → ${s}: tuščias skydelis`);
      }
      await pg.waitForTimeout(300);
      const tr = await within(pg.evaluate(() => {
        const txt = document.body.innerText;
        return { start: /Start construction/.test(txt), steps: [...document.querySelectorAll('#steps li')].map((li) => li.textContent.trim()).join(' | ') };
      }), HANG, id + ' vertimas');
      res.loads.push({ what: id, openMs, steps });
      chk(tr.start, `${id}: atidarytas per ${openMs} ms, skiltys ${steps.join(', ')}; „Statyba“ išversta (Start construction); juosta: ${tr.steps}`);
    }
    // išversto teksto pakeitimas vėl verčiamas, o tapatūs vertimai nesukelia ciklo
    const loop = await within(pg.evaluate(async () => {
      const el = document.createElement('div');
      document.body.appendChild(el);
      let n = 0;
      const mo = new MutationObserver((ms) => { n += ms.length; });
      mo.observe(el, { childList: true, subtree: true, characterData: true, attributes: true });
      el.innerHTML = '<span title="m²">m²</span><span>PDF</span><span>Pauzė</span>';
      await new Promise((r) => setTimeout(r, 300));
      const after = n, txt0 = el.textContent;
      el.lastChild.firstChild.nodeValue = 'Tęsti';
      await new Promise((r) => setTimeout(r, 300));
      mo.disconnect();
      const out = { n: after, n2: n, txt0, txt: el.textContent };
      el.remove();
      return out;
    }), HANG, 'mutacijų ciklas');
    chk(loop.n < 20 && loop.n2 < 20 && /Pause/.test(loop.txt0) && /Continue/.test(loop.txt), `tapatūs vertimai ciklo nesukelia (${loop.n} / ${loop.n2} mutacijos); „${loop.txt0}“, pakeitus tekstą – „${loop.txt}“`);
  } catch (e) {
    chk(false, e.message);
  }
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 5).join(' | '));
  await b.close().catch(() => {});
  srv.close();
  console.log(JSON.stringify(res));
  console.log(`I18N EN ĮKĖLIMAS: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''}`);
  process.exit(bad ? 1 : 0);
})();
