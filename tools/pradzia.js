#!/usr/bin/env node
/* P (e1230): statinė pradžia index.html faile – kad atidarius iškart matytųsi tikras pradžios ekranas su „Kraunama…“ eiga, o ne pilkas langas.
   Paleidžia programą, paima nupieštą #start .us-home ir tik jam reikalingas CSS taisykles ir įrašo tarp žymų:
     <!-- PRADZIA-CSS --> … <!-- /PRADZIA-CSS -->  (head)     <!-- PRADZIA --> … <!-- /PRADZIA -->  (#start viduje)
   node tools/pradzia.js – perrašyti; node tools/pradzia.js --check – ar sutampa (testui). Leisti pakeitus ui-start.js, genui.js, mission.js pradžios tekstus ar CSS. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app'), F = path.join(APP, 'index.html');
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json' };
const tarp = (h, z, t) => { const a = `<!-- ${z} -->`, b = `<!-- /${z} -->`, i = h.indexOf(a), j = h.indexOf(b); if (i < 0 || j < i) throw new Error('index.html: nėra žymos ' + z); return h.slice(0, i + a.length) + t + h.slice(j); };
async function gauti() {
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.waitForFunction(() => window.N && N.App && N.App.v3 && !document.querySelector('#start [data-pk]') && document.querySelector('#start .us-choices [data-act=genwish]'), null, { timeout: 60000 });
  await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const h = document.querySelector('#start .us-home').cloneNode(true);
    h.querySelectorAll('.us-recent,.us-cont').forEach((x) => x.remove());
    const html = h.outerHTML.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ');
    const S = document.getElementById('start'), E = [document.documentElement, document.body, S, ...S.querySelectorAll('.us-home, .us-home *')], out = [];
    const tinka = (sel) => sel.split(/,(?![^(]*\))/).some((x) => { x = x.replace(/::?(before|after|hover|active|focus-visible|focus|placeholder|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g, '').trim() || '*'; try { return E.some((e) => e.matches(x)); } catch (e) { return false; } });
    const imti = (rs) => { let t = ''; for (const q of rs) { if (q.type === 1) { if (tinka(q.selectorText)) t += q.cssText; } else if (q.type === 4) { const v = imti(q.cssRules); if (v) t += `@media ${q.conditionText}{${v}}`; } } return t; };
    for (const s of document.styleSheets) { if (!s.href || !s.href.startsWith(location.origin)) continue; out.push(imti(s.cssRules)); }
    return { html, klase: S.className, css: out.join('').replace(/url\("\.\.\//g, 'url("').replace(/\s*([{};,])\s*/g, '$1').replace(/;}/g, '}') };
  });
  await b.close(); srv.close(); return r;
}
(async () => {
  const r = await gauti(), h0 = fs.readFileSync(F, 'utf8');
  if (!h0.includes(`<div id="start" class="${r.klase}" `)) throw new Error('index.html #start klasė turi būti „' + r.klase + '“');
  const h1 = tarp(tarp(h0, 'PRADZIA-CSS', `<style>${r.css}</style>`), 'PRADZIA', r.html);
  if (process.argv.includes('--check')) { const ok = h0 === h1; console.log('statinė pradžia ' + (ok ? 'sutampa su programa' : 'PASENUSI – leisti node tools/pradzia.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(F, h1); console.log(`index.html: pradžia ${r.html.length} B, CSS ${r.css.length} B`);
})().catch((e) => { console.error(e); process.exit(1); });
