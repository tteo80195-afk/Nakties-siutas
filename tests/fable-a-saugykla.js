// FABLE-A: krovimas paskelbtame artefakte – kreipiniai į paskyros saugyklą (window.claude.use('db')) starto metu ir šablonų galerijoje.
// Kritikas sonnet 33 (versija 766e): „Pradėti nuo šablono“ – pilka 15–20 s, per ~80 s ~40 db/call užklausų. Lokaliai saugykla kita, todėl
// čia ji imituojama: netikra db su LATENCY ms vėlavimu kiekvienam kreipiniui ir 6 išsaugotais projektais (kaip tikro vartotojo paskyroje).
//   (1) pradžios ekranas nelaukia saugyklos: matomas ≤ 3 s, nors kiekvienas kreipinys trunka 1,5 s;
//   (2) startas: ≤ 4 kreipiniai (piniginė, modeliai, projektų sąrašas, paskutinis projektas);
//   (3) galerija po „Pradėti nuo šablono“ ≤ 3 s ir filtrai / žymos / „Padėsime išsirinkti“ į saugyklą nesikreipia (0 kreipinių);
//   (4) atidarius šabloną: ≤ 4 kreipiniai per 6 s (išsaugojimas + versija), ne po kelis kiekvienam perpiešimui.
// Naudojimas: node tests/fable-a-saugykla.js   (SAUGYKLA_DBG=1 – kreipinių sąrašas)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const APP = process.env.APP_ROOT || path.join(__dirname, '..', 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
const LATENCY = +process.env.DB_MS || 1500;
let ok = 0, bad = 0;
const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, x || ''); } };

const FAKE = (LATENCY) => { // netikra paskyros saugykla (laikoma localStorage 'fake-db', kad išliktų perkrovus)
  const read = () => { try { return JSON.parse(localStorage.getItem('fake-db') || '{}'); } catch (e) { return {}; } };
  const write = (o) => localStorage.setItem('fake-db', JSON.stringify(o));
  window._db = [];
  const call = (op, path, f) => new Promise((res) => { window._db.push({ t: Math.round(performance.now()), op, path }); setTimeout(() => res(f()), LATENCY); });
  const col = (cp) => ({
    get: () => call('list', cp, () => { const o = read(); return { docs: Object.keys(o).filter((k) => k.startsWith(cp + '/') && !k.slice(cp.length + 1).includes('/')).map((k) => ({ id: k.slice(cp.length + 1), data: () => o[k] })) }; }),
    doc: (id) => ({
      get: () => call('get', cp + '/' + id, () => { const v = read()[cp + '/' + id]; return { exists: v != null, data: () => v, metadata: {} }; }),
      set: (v) => call('set', cp + '/' + id, () => { const o = read(); o[cp + '/' + id] = v; write(o); }),
      delete: () => call('del', cp + '/' + id, () => { const o = read(); delete o[cp + '/' + id]; write(o); }),
    }),
  });
  window.claude = { use: async (n) => (n === 'db' ? { collection: col } : n === 'user' ? { id: async () => 'u1' } : null) };
  window._lt = [];
  const seen = () => { const s = document.getElementById('start'); if (window._tStart || !s || s.hidden || !s.querySelector('[data-act="templates"]')) return; requestAnimationFrame(() => { window._tStart = performance.now(); }); };
  new MutationObserver(seen).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
};

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  // paruošimas: 6 išsaugoti projektai paskyroje
  let pg = await ctx.newPage();
  await pg.goto(url, { timeout: 120000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Store && N.Store.ready, null, { timeout: 120000 });
  await pg.evaluate(() => {
    const o = {};
    N.TEMPLATES.slice(0, 6).forEach((t, i) => { const p = N.normalize(t.build()); p.id = 'p' + i; p.name = 'Projektas ' + i; p.updated = Date.now() - i * 1000; const { _rev, ...c } = p; o['data/users/u1/p' + i] = { kind: 'project', name: p.name, updated: p.updated, json: JSON.stringify(c) }; });
    o['data/users/u1/wallet'] = { kind: 'wallet', balance: 100, spent: 0, created: 1 };
    localStorage.clear(); localStorage.setItem('fake-db', JSON.stringify(o)); localStorage.setItem('nk-last', JSON.stringify('p0'));
  });
  await pg.close();
  pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(FAKE, LATENCY);
  await pg.goto(url, { timeout: 120000, waitUntil: 'commit' });
  await pg.waitForFunction(() => window._tStart, null, { timeout: 120000, polling: 50 });
  const tStart = await pg.evaluate(() => Math.round(window._tStart));
  chk(tStart <= 3000, `(1) pradžios ekranas nelaukia saugyklos (kreipinys ${LATENCY} ms): matomas per ${tStart} ms (≤ 3000)`);
  await pg.waitForFunction(() => N.Store && N.Store.mode === 'cloud' && document.querySelectorAll('#start [data-tpl]').length > 100, null, { timeout: 60000 });
  await pg.waitForTimeout(LATENCY * 5 + 1500);
  const dump = async (from) => pg.evaluate((from) => window._db.slice(from).map((c) => c.op + ' ' + c.path.replace('data/users/u1', '~')), from);
  const s1 = await dump(0);
  if (process.env.SAUGYKLA_DBG) console.log('   startas:', s1.join(', '));
  chk(await pg.evaluate(() => N.Store.mode === 'cloud' && !!document.querySelector('#start [data-open]')), 'saugykla – paskyros režimas, „Mano projektai“ rodomi');
  chk(s1.length <= 4, `(2) startas: kreipinių į saugyklą ${s1.length} (≤ 4)`, s1.join(', '));
  // galerija ir filtrai
  let n0 = s1.length;
  await pg.evaluate(() => { window._t2 = performance.now(); document.querySelector('#start [data-act="templates"]').click(); });
  await pg.waitForFunction(() => { const c = document.querySelector('#start [data-tpl]'); return c && c.offsetParent !== null && c.getBoundingClientRect().height > 20; }, null, { timeout: 60000, polling: 30 });
  const tGal = await pg.evaluate(() => Math.round(performance.now() - window._t2));
  chk(tGal <= 3000, `(3) „Pradėti nuo šablono“ – galerija matoma per ${tGal} ms (≤ 3000)`);
  const t3 = Date.now();
  for (const sel of ['#start [data-tag]:nth-of-type(2)', '#start [data-tag]:nth-of-type(3)', '#start [data-tag]:nth-of-type(1)']) {
    await pg.evaluate((sel) => { const b = document.querySelector(sel); if (b) b.click(); }, sel);
    await pg.waitForFunction(() => document.querySelectorAll('#start [data-tpl]').length > 0, null, { timeout: 30000 });
    await pg.waitForTimeout(250);
  }
  const tFlt = Date.now() - t3;
  await pg.waitForTimeout(LATENCY + 500);
  const s2 = await dump(n0);
  if (process.env.SAUGYKLA_DBG) console.log('   galerija ir 3 žymos:', s2.join(', '));
  chk(s2.length === 0, `(3) galerija ir 3 žymų paspaudimai: kreipinių į saugyklą ${s2.length} (0)`, s2.join(', '));
  chk(tFlt <= 3000, `(3) 3 žymų paspaudimai atsako per ${tFlt} ms (≤ 3000; nelaukia saugyklos)`);
  // šablono atidarymas
  n0 += s2.length;
  await pg.evaluate(() => document.querySelector('#start [data-tpl]').click());
  await pg.waitForFunction(() => document.getElementById('start').hidden && N.App.p, null, { timeout: 90000 });
  await pg.waitForTimeout(6000 + LATENCY * 3);
  const s3 = await dump(n0);
  if (process.env.SAUGYKLA_DBG) console.log('   šablonas atidarytas:', s3.join(', '));
  chk(s3.length <= 4, `(4) atidarius šabloną: kreipinių į saugyklą ${s3.length} (≤ 4)`, s3.join(', '));
  chk(!errs.length, 'be pageerror', errs.slice(0, 2).join(' | '));
  console.log(`FABLE-A SAUGYKLA: ${bad ? 'KLAIDA' : 'OK'} ${ok}/${ok + bad} · startas ${s1.length} kreip., pradžia ${tStart} ms, galerija ${tGal} ms, galerijoje ${s2.length} kreip., šablonas ${s3.length} kreip. (kreipinys ${LATENCY} ms)`);
  await b.close(); srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
