// Architektūros peržiūros B / C radinių regresija (agentas E3; docs/CEDREO.md „B/C peržiūros būsena“).
//  C5   price-summary: atidarytas ir neatidarytas projektas – tie patys priedai, P50 / P90; suvestinė nekeičia projekto (p.schedule nekuriamas).
//  B10  tests/etalonai.js: žinomas radinys be savininko – naujas nukrypimas; žinomų skaičius > tests/etalonai/known-max.json – krenta;
//       visi esami known turi owner; ataskaitoje – 10 didžiausių pagal € poveikį.
//  C4   docs/golden-changes.md: laikas – commit'o laikas, ne „~“.
//  A3   docs/golden-changes.md suvestinė „Suma nuo E0“ (tools/golden-summary.js) atitinka dabartinius tests/golden/*.json.
//  B (09:35) / C (10:20): N.Core.money (viena valiutos funkcija), p.supports schemoje, N.Core.Price = N.Price.
// Naudojimas: node tests/bc-perziura.js   (serveris listen(0); etalonų paleidiklis – vaikinis procesas su laikinais moduliais)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = path.join(APP, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); });
});
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };

function staticChecks() {
  console.log('C4 / B10 (statiškai)');
  const gc = fs.readFileSync(path.join(ROOT, 'docs/golden-changes.md'), 'utf8');
  const approx = gc.split('\n').filter((l) => /^\|\s*\d{4}-\d{2}-\d{2}\s*~/.test(l));
  chk(!approx.length, `golden-changes.md: eilučių su apytiksliu laiku („~“) – ${approx.length}`);
  // A3: suvestinė „Suma nuo E0“ – blokas yra ir atitinka dabartinius auksinius vaizdus (perrašius vaizdus – node tools/golden-summary.js)
  const A0 = gc.indexOf('<!-- SUMA-NUO-E0:pradžia -->'), Z0 = gc.indexOf('<!-- SUMA-NUO-E0:pabaiga -->');
  const blk = A0 >= 0 && Z0 > A0 ? gc.slice(A0, Z0) : '';
  const GD = path.join(ROOT, 'tests/golden'), gids = fs.readdirSync(GD).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  const num = (t) => +String(t).replace(/[\s\u00a0]/g, '').replace(',', '.');
  const rowsA3 = {}; blk.split('\n').forEach((l) => { const m = /^\| ([a-z0-9-]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/.exec(l); if (m && m[1] !== 'Šablonas') rowsA3[m[1]] = { was: m[2].trim(), now: num(m[3]), d: m[4].trim(), sh: m[5].trim() }; });
  const stale = gids.filter((id) => !rowsA3[id] || Math.abs(rowsA3[id].now - Math.round(JSON.parse(fs.readFileSync(path.join(GD, id + '.json'), 'utf8')).total)) > 1);
  chk(blk && /node tools\/golden-summary\.js/.test(blk) && /Suma nuo E0/.test(blk) && !stale.length && gids.every((id) => /%$/.test(rowsA3[id].sh)),
    `golden-changes.md „Suma nuo E0“: ${Object.keys(rowsA3).length} šablonų, „Dabar“ = tests/golden suma, est dalis, komanda antraštėje ${stale.length ? 'PASENĘ: ' + stale.join(', ') : ''}`);
  chk(/pakilo daugiau nei 3 %/.test(blk) === (num((/\*\*([+−][\d,]+) %\*\*/.exec(blk) || [])[1] ? (/\*\*([+−][\d,]+) %\*\*/.exec(blk)[1]).replace('−', '-') : 0) > 3), 'įspėjimas rodomas tada ir tik tada, kai bendra suma nuo E0 pakilo > 3 %');
  const EDIR = path.join(ROOT, 'tests/etalonai');
  const mods = fs.readdirSync(EDIR).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => require(path.join(EDIR, f)));
  const known = mods.flatMap((m) => m.checks.filter((c) => c.known).map((c) => ({ m: m.id, k: c.k, known: c.known, owner: c.owner })));
  const kmax = JSON.parse(fs.readFileSync(path.join(EDIR, 'known-max.json'), 'utf8')).max;
  chk(known.every((c) => c.owner) && known.length <= kmax, /* TIKSLUMAS: visi radiniai ištaisyti – known gali būti 0 */ `etalonų known įrašai – visi su savininku (${known.length}: ${[...new Set(known.map((c) => c.known + '→' + c.owner))].join(', ')})`);
  chk(Number.isInteger(kmax) && kmax >= 0 && kmax <= 10, `tests/etalonai/known-max.json riba ${kmax}`);
}

// etalonų paleidiklis su laikinu modulių aplanku (projektas l-virtuve iš tests/golden/projects)
function runEtalonai(check, max) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-etal-'));
  fs.writeFileSync(path.join(dir, 'l-virtuve.js'), 'module.exports = ' + JSON.stringify({ id: 'l-virtuve', title: 'B10 bandymas', checks: [check] }) + ';\n');
  if (max != null) fs.writeFileSync(path.join(dir, 'known-max.json'), JSON.stringify({ max }));
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tests/etalonai.js')], { env: Object.assign({}, process.env, { EDIR: dir, REP: path.join(dir, 'rep') }), encoding: 'utf8', timeout: 300000 });
  const rep = fs.existsSync(path.join(dir, 'rep', 'etalonai.md')) ? fs.readFileSync(path.join(dir, 'rep', 'etalonai.md'), 'utf8') : '';
  return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), rep };
}

(async () => {
  staticChecks();
  console.log('B10 (etalonų paleidiklis)');
  const base = { k: 'GRI-01', label: 'B10 bandymas: grindų pagrindas', v: 1, unit: 'm²', get: "L['GRI-01']", known: 'TK-X' }; // tyčia neteisinga rankinė reikšmė
  const a = runEtalonai(base, null);
  chk(a.code === 1 && /be savininko/.test(a.out), `žinomas be savininko – naujas nukrypimas (exit ${a.code}) ${a.code === 1 ? '' : a.out.slice(-300)}`);
  const b = runEtalonai(Object.assign({ owner: 'E3' }, base), 0);
  chk(b.code === 1 && /riba 0/.test(b.out), `žinomų 1 > riba 0 – krenta (exit ${b.code})`);
  const c = runEtalonai(Object.assign({ owner: 'E3' }, base), 1);
  chk(c.code === 0 && /10 didžiausių nukrypimų pagal € poveikį/.test(c.rep) && /\| l-virtuve \| B10 bandymas: grindų pagrindas \| [−\d]/.test(c.rep) && /savininkas E3/.test(c.rep), `su savininku ir riboje – žalia (exit ${c.code}); ataskaitoje € poveikis ir savininkas`);

  await new Promise((r) => srv.listen(0, r));
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Core && N.Core.Price, null, { timeout: 90000 });

  console.log('C5 (kainos suvestinė be UI kelio)');
  const P = await pg.evaluate(() => {
    const A = N.App;
    A.newFromTemplate('seimos-100');
    delete A.p.schedule; A.p._rev++;
    const q = N.clone(A.p); q._rev = A.p._rev + 1000;
    const pick = (S) => S ? JSON.stringify({ total: +S.total.toFixed(4), p50: S.p50, p90: S.p90, adds: S.adds.map((x) => x.key + ':' + x.amount.toFixed(4)) }) : null;
    const s1 = N.Core.Price.summary(A.p), s2 = N.Core.Price.summary(q);
    return { same: pick(s1) === pick(s2), s1: pick(s1), s2: pick(s2), pure: !('schedule' in A.p) && !('schedule' in q), alias: N.Price === N.Core.Price, money: typeof N.Core.money === 'function' && /€/.test(N.Core.money(1234.5, 'doc')) };
  });
  chk(P.same && P.s1, `atidarytas (N.App.p) ir neatidarytas projektas – ta pati suvestinė ${P.s1 && P.s1.slice(0, 120)}… ${P.same ? '' : P.s2}`);
  chk(P.pure, 'suvestinė nekeičia projekto (p.schedule nesukuriamas – UI simOpts nebekviečiamas)');
  console.log('B (09:35) / C (10:20)');
  const V = await pg.evaluate(() => {
    const C = N.Core, p = N.normalize(N.TEMPLATES[0].build());
    const q = N.clone(p); q.supports = [{ id: 's1', kind: 'pole', level: 0 }];
    return { field: !!(C.schema.fields.supports), bad: C.validate(q).errors.some((e) => /supports\[0\]/.test(e)), ok: C.validate(p).ok };
  });
  chk(P.alias && P.money, 'N.Core.Price = N.Price; N.Core.money(v, "doc") – viena valiutos funkcija (€)');
  chk(V.field && V.bad && V.ok, 'p.supports – schemos 2 laukas, validate tikrina kind (beam | column)');
  chk(!errs.length, 'klaidų puslapyje nėra ' + errs.slice(0, 2).join(' | '));
  await br.close(); srv.close();
  console.log(`\nB/C PERŽIŪRA: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
