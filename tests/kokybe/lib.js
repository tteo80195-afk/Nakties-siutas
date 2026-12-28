/* KOKYBĖ: bendri testų įrankiai (serveris su listen(0), naršyklė, šablonų atidarymas, konsolės gaudymas).
   Naudoja tests/kokybe-*.js. Greita versija – numatyta; visa – KOKYBE_VISI=1. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const APP = process.env.APP_ROOT || path.join(ROOT, 'app'); // APP_ROOT – kita programos kopija (pvz. ankstesnio commit'o kadrams „prieš“)
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream', '.woff2': 'font/woff2' };
const VISI = process.env.KOKYBE_VISI === '1' || process.argv.includes('--visi');
const GREITAI = !VISI && process.env.KOKYBE_GREITAI === '1'; // npm run test:kokybe – mažiausia imtis (≤ 3 min visiems)
// konsolės triukšmas, kuris nėra programos klaida (programinis WebGL, favicon)
const NOISE = /GPU stall|GL Driver|GPU state invalid|swiftshader|SwiftShader|WebGL: too many|favicon|Automatic fallback to software WebGL|\[\.WebGL-/i;

function server() {
  const srv = http.createServer((q, s) => {
    let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
    if (!p.startsWith(APP)) { s.writeHead(403); return s.end(); }
    if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
  }).listen(0);
  return srv;
}

/** Atidaro programą; grąžina { b, pg, srv, log, url, close }. log.err / log.warn – konsolės klaidos ir įspėjimai. */
async function open(opts = {}) {
  const srv = server();
  await new Promise((r) => srv.listening ? r() : srv.once('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'].concat(opts.args || []) });
  const pg = await b.newPage({ viewport: opts.viewport || { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const log = { err: [], warn: [], ctx: '' };
  pg.on('pageerror', (e) => log.err.push(`[${log.ctx}] PAGEERR ${e.message} @ ${String(e.stack || '').split('\n').slice(1, 3).join(' | ').trim()}`));
  pg.on('console', (m) => {
    const t = m.text();
    if (NOISE.test(t)) return;
    if (m.type() === 'error') log.err.push(`[${log.ctx}] ${t.slice(0, 400)}`);
    else if (m.type() === 'warning') log.warn.push(`[${log.ctx}] ${t.slice(0, 400)}`);
  });
  pg.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) log.err.push(`[${log.ctx}] HTTP ${r.status()} ${r.url()}`); });
  const url = 'http://localhost:' + srv.address().port + '/';
  if (opts.fixedTime) await pg.clock.setFixedTime(new Date(opts.fixedTime)); // Date.now fiksuotas (sezonas, saulė), laikmačiai veikia
  await pg.goto(url, { timeout: 120000 });
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload({ timeout: 120000 });
  await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TplPlus.all, null, { timeout: 120000 });
  await pg.waitForTimeout(800);
  return { b, pg, srv, log, url, close: async () => { await b.close(); srv.close(); } };
}

/** Atidaro šabloną ir laukia, kol 3D scena pastatyta (vaikščiojimo duomenys, be kompiliavimo). */
async function openTpl(pg, id, timeout = 60000) {
  // be šios patikros dingęs šablonas tyliai palikdavo ankstesnį namą ir testas matuodavo ne tai
  if (!(await pg.evaluate((id) => N.TEMPLATES.concat(N.TplPlus.all()).some((t) => t.id === id), id))) throw new Error('openTpl: šablono kataloge nėra: ' + id);
  await pg.evaluate((id) => { N.App.newFromTemplate(id); }, id);
  await pg.waitForFunction((id) => N.App.p && N.App.p.template === id && N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0) && !N.App.v3._busy && !N.App.v3._compiling, id, { timeout, polling: 50 }).catch(() => {});
  await pg.waitForTimeout(60);
}

/** Šablonų sąrašas; greitai – kas n-tasis + visi su ypatybėmis (laiptai, rūsys, mansarda, nuovaža). */
async function templates(pg, quickN) {
  const all = await pg.evaluate(() => N.TplPlus.all().map((t) => ({ id: t.id, name: t.name || t.title || t.id })));
  if (VISI || !quickN || quickN >= all.length) return all;
  const step = all.length / quickN, out = [];
  for (let i = 0; i < quickN; i++) out.push(all[Math.floor(i * step)]);
  return out;
}

/** Paprastas tikrintojas: chk(sąlyga, pavadinimas, sritis, detalės). Pabaigoje – summary(). */
function checker(name) {
  const R = { ok: 0, fail: [], name };
  R.chk = (c, msg, area, extra) => {
    if (c) { R.ok++; if (process.env.KOKYBE_V) console.log('OK   ' + msg); return true; }
    R.fail.push({ msg, area: area || '?', extra: extra == null ? '' : String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 600) });
    console.log(`KRENTA [${area || '?'}] ${msg}${extra != null ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 300) : ''}`);
    return false;
  };
  R.summary = () => {
    const out = process.env.OUT || path.join(require('os').tmpdir(), 'namas-test-out'); fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, name + '.json'), JSON.stringify({ name, ok: R.ok, fail: R.fail, visi: VISI, at: new Date().toISOString() }, null, 1));
    const by = {}; R.fail.forEach((f) => { by[f.area] = (by[f.area] || 0) + 1; });
    console.log(`${name.toUpperCase()}: ${R.fail.length ? 'KRENTA' : 'OK'} ${R.ok}/${R.ok + R.fail.length}` + (R.fail.length ? ' (' + Object.entries(by).map(([k, v]) => k + ' ' + v).join(', ') + ')' : ''));
    process.exitCode = R.fail.length ? 1 : 0;
  };
  return R;
}

module.exports = { open, openTpl, templates, checker, server, VISI, GREITAI, ROOT, APP };
