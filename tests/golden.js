// V2-E0: auksiniai vaizdai – kiekvieno šablono sąmata, plotai, energinė klasė ir konstrukcijų radiniai.
// node tests/golden.js --write   – įrašo tests/golden/<šablonas>.json
// node tests/golden.js [--check] – lygina su įrašytais (tolerancija 0,01); išveda skirtumus
// ROOT=<app aplankas> – kitam programos aplankui (pvz. momentinei kopijai)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..', 'app');
const GDIR = path.join(__dirname, 'golden');
const WRITE = process.argv.includes('--write');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
const r2 = (v) => Math.round((+v || 0) * 100) / 100;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  const ids = await pg.evaluate(() => N.TEMPLATES.map((t) => t.id));
  const list = ONLY.length ? ids.filter((i) => ONLY.includes(i)) : ids;
  if (WRITE) fs.mkdirSync(GDIR, { recursive: true });
  let diffs = 0, checked = 0, missing = 0;
  const report = [];
  for (const id of list) {
    const snap = await pg.evaluate((id) => {
      // deterministiniai id šablono įkėlimo metu – kambariai rakinami pagal room.id (ARCHITEKTURA-v2 testų strategija)
      let c = 0; const uid0 = N.uid; N.uid = (pre = '') => pre + 'g' + (c++).toString(36).padStart(5, '0');
      try { N.App.newFromTemplate(id); } finally { N.uid = uid0; }
      const p = N.App.p;
      const netA = (r) => (N.Core && N.Core.areas && N.Core.areas.netArea ? N.Core.areas.netArea(p, r) : N.roomNetArea(p, r));
      const est = N.estimate(p);
      const stages = {}; est.stages.forEach((s) => (stages[s.key] = s.cost));
      const lines = {}; est.lines.forEach((l) => { const k = l.stage + ':' + l.id; lines[k] = (lines[k] || 0) + l.qty; });
      let A = {}; try { A = (N.Core && N.Core.areas ? N.Core.areas(p) : N.Norms.areas(p)) || {}; } catch (e) {}
      const rooms = {}; (p.rooms || []).forEach((r) => { try { rooms[r.id] = netA(r); } catch (e) {} });
      let cls = null; try { cls = N.Norms.energy(p).cls; } catch (e) {}
      let struct = []; try { struct = (N.Struct ? N.Struct.check(p) : []).map((f) => f.code).sort(); } catch (e) {}
      return { total: est.total, stages, lines, areas: { naud: A.naud, bendr: A.bendr != null ? A.bendr : A.bend, gross: A.gross != null ? A.gross : A.build }, rooms, cls, struct };
    }, id);
    const norm = {
      total: r2(snap.total),
      stages: Object.fromEntries(Object.entries(snap.stages).map(([k, v]) => [k, r2(v)]).sort()),
      lines: Object.fromEntries(Object.entries(snap.lines).map(([k, v]) => [k, r2(v)]).sort()),
      areas: Object.fromEntries(Object.entries(snap.areas).map(([k, v]) => [k, v == null ? null : r2(v)])),
      rooms: Object.fromEntries(Object.entries(snap.rooms).map(([k, v]) => [k, r2(v)]).sort()),
      cls: snap.cls, struct: snap.struct,
    };
    const f = path.join(GDIR, id + '.json');
    if (WRITE) { fs.writeFileSync(f, JSON.stringify(norm, null, 1)); continue; }
    if (!fs.existsSync(f)) { missing++; report.push(id + ': nėra auksinio vaizdo'); continue; }
    checked++;
    const g = JSON.parse(fs.readFileSync(f, 'utf8'));
    const d = [];
    const cmpNum = (key, a, b2) => { if (a == null && b2 == null) return; if (a == null || b2 == null || Math.abs(a - b2) > 0.011) d.push(`${key}: ${b2} → ${a}`); };
    cmpNum('total', norm.total, g.total);
    for (const sec of ['stages', 'lines', 'areas', 'rooms']) {
      const keys = new Set([...Object.keys(norm[sec] || {}), ...Object.keys(g[sec] || {})]);
      keys.forEach((k) => cmpNum(sec + '.' + k, (norm[sec] || {})[k], (g[sec] || {})[k]));
    }
    if (norm.cls !== g.cls) d.push(`cls: ${g.cls} → ${norm.cls}`);
    if (JSON.stringify(norm.struct) !== JSON.stringify(g.struct)) d.push(`struct: ${g.struct.join(',')} → ${norm.struct.join(',')}`);
    if (d.length) { diffs++; report.push(id + ` (${d.length} skirtumų; suma ${g.total} → ${norm.total}, ${g.total ? (((norm.total - g.total) / g.total) * 100).toFixed(2) : '?'} %):\n  ` + d.slice(0, 25).join('\n  ') + (d.length > 25 ? `\n  … dar ${d.length - 25}` : '')); }
  }
  await b.close(); srv.close();
  if (WRITE) {
    console.log(`AUKSINIAI VAIZDAI: įrašyta ${list.length} šablonų → tests/golden/`);
    // A3: suvestinė „Suma nuo E0“ docs/golden-changes.md viršuje (tik visam rinkiniui, ne --only)
    if (!ONLY.length && !process.env.ROOT) { try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'golden-summary.js')], { stdio: 'inherit' }); } catch (e) { console.warn('golden-summary:', e.message); } }
    return;
  }
  if (report.length) console.log(report.join('\n'));
  console.log(`AUKSINIAI VAIZDAI: ${checked - diffs}/${checked} be skirtumų${missing ? `, ${missing} be įrašo` : ''}${errs.length ? ` · klaidų puslapyje ${errs.length}` : ''}`);
  process.exit(diffs || missing ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
