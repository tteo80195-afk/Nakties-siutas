/* TIKSLUMAS: 6 rankiniai auksiniai projektai (ARCHITEKTURA-v2 testų strategija, 1 dalis).
   Kiekvienas projektas: tests/golden/projects/<id>.json (ne šablonas – nesikeičia kartu su šablonais) ir
   tests/etalonai/<id>.js – NEPRIKLAUSOMAS rankinis skaičiavimas Node aplinkoje (nenaudoja app/ kodo; tik duomenys:
   kainos ir medžiagų lentelės įrašomos modulyje rankomis, su šaltiniu).
   Modulis eksportuoja { id, title, checks: [ { k, label, v (rankinė reikšmė), unit, tol (santykinė, numatyta 0,01 = 1 %),
     abs (absoliuti tolerancija, nebūtina), get: '<JS išraiška naršyklėje>', f: 'formulė žodžiais', known: 'T48' (žinomas radinys) } ] }.
   get išraiškoje prieinama: p (projektas), E = N.estimate(p), L = {kodas: Σ qty}, LS = {etapas:kodas: Σ qty}, LT = {kodas: Σ €},
   A = N.Core.areas(p), En = N.Norms.energy(p), N.
   Nukrypimas > tol – KLAIDA (exit 1), išskyrus pažymėtus known (rodomi ataskaitoje kaip „žinomas radinys – laukia taisymo“).
   Paleidimas: node tests/etalonai.js [--only=id1,id2]   Ataskaita: docs/reports/etalonai.md ir .json */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT || path.join(__dirname, '..', 'app');
const PDIR = path.join(__dirname, 'golden', 'projects');
const EDIR = path.join(__dirname, 'etalonai');
const REP = process.env.REP || path.join(__dirname, '..', 'docs', 'reports');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
}).listen(0);
const fmt = (v, d = 2) => (v == null || !isFinite(v) ? String(v) : (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('lt-LT', { maximumFractionDigits: d }));

(async () => {
  const mods = fs.readdirSync(EDIR).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => require(path.join(EDIR, f)))
    .filter((m) => !ONLY.length || ONLY.includes(m.id)).sort((a, b) => (a.order || 9) - (b.order || 9));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  const out = []; let bad = 0, known = 0, ok = 0;
  for (const m of mods) {
    const json = JSON.parse(fs.readFileSync(path.join(PDIR, m.id + '.json'), 'utf8'));
    const res = await pg.evaluate(({ json, checks }) => {
      N.App.setProject(N.normalize(JSON.parse(JSON.stringify(json))), true);
      const p = N.App.p;
      const E = N.estimate(p);
      const L = {}, LS = {}, LT = {};
      E.lines.forEach((l) => { L[l.id] = (L[l.id] || 0) + l.qty; LS[l.stage + ':' + l.id] = (LS[l.stage + ':' + l.id] || 0) + l.qty; LT[l.id] = (LT[l.id] || 0) + l.t; });
      let A = null, En = null; try { A = N.Core.areas(p); } catch (e) {} try { En = N.Norms.energy(p); } catch (e) {}
      return checks.map((c) => { try { const v = new Function('p', 'E', 'L', 'LS', 'LT', 'A', 'En', 'N', 'return (' + c.get + ');')(p, E, L, LS, LT, A, En, N); return { v: typeof v === 'number' ? v : v == null ? null : v }; } catch (e) { return { err: String(e.message || e) }; } });
    }, { json, checks: m.checks.map((c) => ({ get: c.get })) });
    const rows = m.checks.map((c, i) => {
      const r = res[i], a = r.v;
      let dev = null, pass;
      if (r.err) pass = false;
      else if (typeof c.v === 'number') {
        const tol = c.tol == null ? 0.01 : c.tol;
        dev = c.v === 0 ? (a === 0 ? 0 : Infinity) : (a - c.v) / Math.abs(c.v);
        pass = typeof a === 'number' && (Math.abs(a - c.v) <= (c.abs || 0) + 1e-9 || Math.abs(dev) <= tol + 1e-9);
      } else pass = JSON.stringify(a) === JSON.stringify(c.v);
      const st = pass ? 'ok' : c.known ? 'known' : 'bad';
      if (st === 'ok') ok++; else if (st === 'known') known++; else bad++;
      return { k: c.k, label: c.label, unit: c.unit || '', hand: c.v, prog: r.err ? 'KLAIDA: ' + r.err : a, dev, st, f: c.f || '', known: c.known || '' };
    });
    out.push({ id: m.id, title: m.title, notes: m.notes || [], rows });
  }
  await b.close(); srv.close();
  // ataskaita
  const md = ['# Rankiniai etalonai: programa ir nepriklausomas skaičiavimas', '', `Sugeneruota ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC (\`node tests/etalonai.js\`). Riba – 1 % (jei nenurodyta kitaip).`, '',
    `**Suvestinė:** ${ok} sutampa, ${known} žinomų radinių (laukia taisymo), ${bad} naujų nukrypimų.`, ''];
  out.forEach((P) => {
    md.push(`## ${P.title} (\`${P.id}\`)`, '');
    P.notes.forEach((n) => md.push('- ' + n)); if (P.notes.length) md.push('');
    md.push('| Dydis | Rankinis | Programa | Nukrypimas | Būsena | Formulė |', '|---|---:|---:|---:|---|---|');
    P.rows.forEach((r) => md.push(`| ${r.label} | ${typeof r.hand === 'number' ? fmt(r.hand) : JSON.stringify(r.hand)} ${r.unit} | ${typeof r.prog === 'number' ? fmt(r.prog) : JSON.stringify(r.prog)} ${r.unit} | ${r.dev == null ? '–' : !isFinite(r.dev) ? '∞' : fmt(r.dev * 100, 2) + ' %'} | ${r.st === 'ok' ? 'sutampa' : r.st === 'known' ? 'žinomas radinys ' + r.known : '**KLAIDA**'} | ${r.f.replace(/\|/g, '/')} |`));
    md.push('');
  });
  fs.mkdirSync(REP, { recursive: true });
  fs.writeFileSync(path.join(REP, 'etalonai.md'), md.join('\n'));
  fs.writeFileSync(path.join(REP, 'etalonai.json'), JSON.stringify(out, null, 1));
  out.forEach((P) => P.rows.filter((r) => r.st !== 'ok').forEach((r) => console.log(`${r.st === 'bad' ? 'KLAIDA' : 'žinomas ' + r.known}: ${P.id} · ${r.label}: rankinis ${fmt(r.hand)} ≠ programa ${typeof r.prog === 'number' ? fmt(r.prog) : r.prog}${r.dev != null && isFinite(r.dev) ? ` (${fmt(r.dev * 100)} %)` : ''}`)));
  console.log(`ETALONAI: ${out.length} projektai, ${ok} sutampa, ${known} žinomi radiniai, ${bad} nauji nukrypimai${errs.length ? ` · puslapio klaidų ${errs.length}: ${errs[0]}` : ''}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
