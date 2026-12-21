/* Pagrindiniai baldai po „Apstatyti visą namą“: kiekvienas kambarys pagal paskirtį gauna bent pagrindinius baldus
   (virtuvė – modulius, svetainė – sofą, miegamasis – lovą, vonia/WC – klozetą, valgomasis – valgomojo stalą, kabinetas – stalą).
   Tikrinami visi šablonai (N.TEMPLATES ∪ N.TplPlus.all()); numatyta – kas 6-as, visi: PILNAI=1. Priimtinos tik mažos patalpos (< ribos).
   Paleidimas: node tests/interjeras-pagrindiniai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const step = process.env.PILNAI ? 1 : 6;
  const r = await pg.evaluate((step) => {
    const ids = [], seen = new Set();
    N.TEMPLATES.concat(N.TplPlus.all()).forEach((t) => { if (!seen.has(t.id)) { seen.add(t.id); ids.push(t.id); } });
    // [tipas, kokio daikto reikia, mažiausias plotas m²]
    const NEED = { kitchen: [/^kit-|^island/, 6], living: [/^sofa/, 12], bedroom: [/^bed/, 6], wc: [/^toilet/, 1.2], bath: [/^(toilet|shower|bathtub|sink|basin)/, 3], dining: [/^dining|^table/, 8], office: [/^desk/, 6], kids: [/^bed/, 7] };
    const out = { tpl: 0, rooms: 0, fail: {}, ex: [], empty: 0 };
    for (let i = 0; i < ids.length; i += step) {
      N.App.newFromTemplate(ids[i]); const p = N.App.p; out.tpl++;
      p.items = p.items.filter((it) => { const c = N.ITEMS[it.cat]; return !c || c.outdoor; });
      N.furnishHouse(p, { userItems: 'replace' });
      for (const r of p.rooms) {
        const nd = NEED[r.type]; if (!nd || !N.canFurnish(r)) continue; const a = N.roomArea(r); if (a < nd[1]) continue;
        out.rooms++;
        if (!N.roomItems(p, r).some((it) => nd[0].test(it.cat))) { out.fail[r.type] = (out.fail[r.type] || 0) + 1; if (out.ex.length < 14) out.ex.push(ids[i] + ':' + r.type + ':' + a.toFixed(1) + ' m²'); }
      }
    }
    return out;
  }, step);
  const total = Object.values(r.fail).reduce((a, v) => a + v, 0);
  console.log(`${total ? 'FAIL' : 'OK  '} ${r.tpl} šablonai, ${r.rooms} kambariai su paskirtimi: be pagrindinių baldų ${total} ${JSON.stringify(r.fail)}${r.ex.length ? '\n     ' + r.ex.join('\n     ') : ''}`);
  if (errs.length) console.log(errs.join('\n'));
  await b.close(); srv.close();
  const bad = total + errs.length;
  console.log(bad ? 'PAGRINDINIAI: ' + bad + ' KLAIDOS' : 'OK: pagrindiniai baldai');
  process.exit(bad ? 1 : 0);
})();
