/* KOKYBĖ (e1230): GREITI VARTAI – ≤ 30 min, dalys ≤ 10 min, lygiagrečiai pagal branduolius.
   node tests/kokybe/vartai.js --greiti [--ref=<commit>] [--baze=<paskelbtas commit>] [--tik=sweep,golden]
   – ref (numatyta origin/naktis-cedreo) ir bazė (numatyta – paskelbta versija, docs/reports/vartai-baze/paskelbta.txt) įdedami į
     atskirus git medžius; testai į abu kopijuojami iš ŠIOS šakos (tas pats matuoklis), golden vaizdai – savo commit'o.
   – bazės rezultatas matuojamas vieną kartą ir įrašomas docs/reports/vartai-baze/<sha>.json; ne pirmas kartas – tik dabartinė versija.
   – naujai raudona eilutė pakartojama viena (be apkrovos) prieš verdiktą.
   Lentelė – docs/reports/vartai.md (eilutė | prieš (paskelbta) | dabar | naujai raudona), verdiktas GALIMA / NEGALIMA. */
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), REP = path.join(ROOT, 'docs', 'reports'), BAZE = path.join(REP, 'vartai-baze');
const WORK = process.env.VARTAI_DIR || path.join(os.tmpdir(), 'namas-vartai-greiti');
const PART_MIN = 10, N_PAR = Math.max(2, +process.env.VARTAI_N || os.cpus().length);
const arg = (k) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 26 }).toString().trim();
/* Aruodo 10 namų imtis (nekeičiama): 01, 07, 10, 16, 21, 33, 34, 36 (žemiausi ir 3c80 sprendęs 21) + 15, 44 */
const ARUODAS10 = '01-split-level,07-sublokuotas,10-dvibutis,15-barnhouse-antresole,16-miesto-3a,21-trobele-priestatai,33-sala-pravaziavimas-pirtis,34-zemos-lubos-195,36-ribos-ilgi-siauri-smailus,44-vila-bokstelis';

/* ---------- dalys: [vardas, [argumentai], env, apytikslė trukmė s] – ilgiausios pirmos ---------- */
const T = (name, s, args, env) => ({ name, s, cmd: ['tests/' + name + '.js'].concat(args || []), env: env || {} });
const JOBS = [
  { name: 'aruodas10', s: 700, cmd: ['tests/kokybe-aruodo-kopija.js', ARUODAS10], env: { ARUODAS_N: '2' }, limit: 20 },
  T('kokybe-vaikscioti', 530),
  ...[0, 1, 2, 3].map((i) => ({ name: 'sweep' + i, s: 450, cmd: ['tests/kokybe/sweep.js', i + '/4'], env: {} })),
  T('kokybe-variantai', 320), T('kokybe-aruodas', 290), T('kokybe-namas-matomas', 285), T('kokybe-katalogas-dialogas', 280), T('kokybe-garazas', 240),
  T('kokybe-baseinas-epoksidas', 215), T('kokybe-architektura', 215), { name: 'golden', s: 200, cmd: ['tests/golden.js', '--check'], env: {} },
  T('kritika-plikas-muras', 160, ['8']), T('kokybe-kliutys', 155), T('kokybe-telefonas', 150), T('kokybe-kritika31', 140), T('kokybe-kritika-langai', 130, ['12']),
  T('kokybe-statybininkas', 115), T('kritika-apdaila-kambario', 115, ['8']), T('kokybe-importas', 60), T('kokybe-sablonu-galerija', 20), T('kokybe-kritika-lietvamzdziai', 15),
  { name: 'core', s: 10, cmd: ['tests/core.node.js'], env: {} },
];

/* ---------- git medis commit'ui: programa iš commit'o, testai – iš šios šakos ---------- */
function tree(ref) {
  const sha = git('rev-parse', ref + '^{commit}'), dir = path.join(WORK, 'medis-' + sha.slice(0, 8));
  if (!fs.existsSync(path.join(dir, 'app'))) { try { git('worktree', 'prune'); } catch (e) { /* nėra ko */ } git('worktree', 'add', '-f', '--detach', dir, sha); }
  const tests = path.join(ROOT, 'tests');
  fs.cpSync(path.join(tests, 'kokybe'), path.join(dir, 'tests', 'kokybe'), { recursive: true });
  for (const f of fs.readdirSync(tests)) if (/^(kokybe|kritika)-.*\.js$/.test(f)) fs.copyFileSync(path.join(tests, f), path.join(dir, 'tests', f));
  const nm = path.join(dir, 'node_modules'); if (!fs.existsSync(nm)) fs.symlinkSync(path.join(ROOT, 'node_modules'), nm);
  return { sha, dir };
}

function runJob(tr, job, outDir) {
  return new Promise((res) => {
    const out = path.join(outDir, job.name); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
    const env = Object.assign({}, process.env, { OUT: out, KOKYBE_GREITAI: '1', KOKYBE_VISI: '' }, job.env);
    const t0 = Date.now(); let txt = '', killed = false;
    const c = spawn(process.execPath, job.cmd, { cwd: tr.dir, env, detached: true });
    c.stdout.on('data', (d) => (txt += d)); c.stderr.on('data', (d) => (txt += d));
    const kill = setTimeout(() => { killed = true; try { process.kill(-c.pid, 'SIGKILL'); } catch (e) { /* jau baigė */ } }, (job.limit || PART_MIN) * 60000);
    c.on('close', (code) => { clearTimeout(kill); fs.writeFileSync(path.join(out, 'log.txt'), txt); res({ name: job.name, code, killed, sec: Math.round((Date.now() - t0) / 1000), txt, out }); });
  });
}

/* ---------- rezultato nuskaitymas į skaičius ---------- */
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
function parse(tr, r) {
  const x = { sec: r.sec, code: r.code };
  if (r.killed) x.lost = `nutraukta ties ${r.sec} s riba`;
  if (r.name.startsWith('sweep')) { x.tpl = readJ(path.join(r.out, `sweep-${r.name.slice(5)}.json`)) || {}; if (!/SWEEP \d+:/.test(r.txt)) x.lost = x.lost || 'praėjimas nebaigtas: ' + r.txt.trim().split('\n').pop(); return x; }
  if (r.name === 'golden') { const m = r.txt.match(/AUKSINIAI VAIZDAI: (\d+)\/(\d+) be skirtumų/); if (!m) x.lost = x.lost || 'nėra suvestinės'; else { x.ok = +m[1]; x.n = +m[2]; x.fails = r.txt.split('\n').filter((l) => /skirtumų;|nėra auksinio/.test(l)).map((l) => l.slice(0, 120)); if (/klaidų puslapyje/.test(r.txt)) x.fails.push('klaidų puslapyje'); } return x; }
  if (r.name === 'core') { const m = r.txt.match(/CORE \(node\): \S+ (\d+)\/(\d+)/); if (!m) x.lost = x.lost || 'nėra suvestinės'; else { x.ok = +m[1]; x.n = +m[2]; x.fails = x.ok === x.n ? [] : r.txt.split('\n').filter((l) => /^KRENTA|^FAIL/.test(l)).slice(0, 5); } return x; }
  if (r.name === 'aruodas10') {
    const j = readJ(path.join(tr.dir, 'docs', 'reports', 'aruodo-kopija.json'));
    if (!j || j.namai.length < 10) { x.lost = x.lost || 'ne visi namai (' + (j ? j.namai.length : 0) + '/10)'; return x; }
    x.namai = Object.fromEntries(j.namai.map((h) => [h.id, { pct: Math.round((h.pctA != null ? h.pctA : h.pct) * 10) / 10, bad: h.bad, imp: h.imp || 0, err: h.err || null }])); x.pct = Math.round(j.pct * 100) / 100; return x;
  }
  const j = readJ(path.join(r.out, r.name + '.json')) || readJ(path.join(r.out, r.name.toUpperCase() + '.json'));
  if (!j) { x.lost = x.lost || 'nėra rezultato: ' + (r.txt.trim().split('\n').pop() || '').slice(0, 160); return x; }
  x.ok = j.ok; x.n = j.ok + j.fail.length; x.fails = j.fail.map((f) => f.msg.slice(0, 240)); return x;
}
const sweepAll = (res) => Object.assign({}, ...[0, 1, 2, 3].map((i) => (res['sweep' + i] || {}).tpl || {}));

async function pool(tr, jobs, outDir, res) {
  const q = jobs.slice().sort((a, b) => b.s - a.s);
  await Promise.all(Array.from({ length: N_PAR }, async () => {
    while (q.length) { const job = q.shift(); const r = await runJob(tr, job, outDir); res[job.name] = parse(tr, r); console.log(`  ${tr.sha.slice(0, 8)} ${job.name}: ${r.sec} s, kodas ${r.code}${res[job.name].lost ? ' – ' + res[job.name].lost : ''}`); }
  }));
  return res;
}
async function measure(ref, only) {
  const tr = tree(ref), outDir = path.join(WORK, 'out-' + tr.sha.slice(0, 8)), t0 = Date.now();
  const res = {};
  // view3d.js = cat parts3d/*.js
  const parts = fs.readdirSync(path.join(tr.dir, 'parts3d')).filter((f) => f.endsWith('.js')).sort();
  res.view3d = { sutampa: Buffer.concat(parts.map((f) => fs.readFileSync(path.join(tr.dir, 'parts3d', f)))).equals(fs.readFileSync(path.join(tr.dir, 'app', 'js', 'view3d.js'))) };
  await pool(tr, JOBS.filter((j) => !only || only.some((o) => j.name.includes(o))), outDir, res);
  return { sha: tr.sha, at: new Date().toISOString(), min: Math.round((Date.now() - t0) / 6000) / 10, res, tr, outDir };
}

/* ---------- lentelė ---------- */
const short = (a, n) => a.slice(0, n || 4).join(' · ') + (a.length > (n || 4) ? ` … (+${a.length - (n || 4)})` : '');
function rows(m) {
  const R = [], res = m.res, S = sweepAll(res), ids = Object.keys(S), lostS = [0, 1, 2, 3].map((i) => (res['sweep' + i] || { lost: 'nepaleista' }).lost).filter(Boolean);
  const put = (id, name, val, bad, detail, keys, job) => R.push({ id, name, val, bad, detail: detail || '', keys: keys || [], job });
  put('V3D', 'view3d.js = cat parts3d/*.js', res.view3d.sutampa ? 'sutampa' : 'NESUTAMPA', res.view3d.sutampa ? 0 : 1, '', res.view3d.sutampa ? [] : ['nesutampa']);
  const list = (f) => ids.filter(f);
  const sw = (id, name, f, val, det) => { const b = list(f); if (lostS.length) return put(id, name, 'nematuota: ' + lostS[0], 1, lostS.join('; '), ['lost'], 'sweep'); put(id, name, val(b), b.length, short(b.map((k) => (det ? det(k) : k))), b, 'sweep'); };
  const rooms = ids.reduce((a, k) => a + (S[k].rooms || 0), 0), nm = ids.reduce((a, k) => a + ((S[k].miss || []).length), 0), nmP = ids.reduce((a, k) => a + ((S[k].missNoFurn || []).length), 0);
  sw('ŠA', 'šablonai atsidaro (nelūžta, yra lauko durys)', (k) => S[k].crash || !S[k].start, (b) => `${ids.length - b.length}/${ids.length}`, (k) => `${k}: ${S[k].crash || 'be lauko durų'}`);
  sw('NP', 'nepasiekiami kambariai (su baldais)', (k) => (S[k].miss || []).length, () => `${nm} iš ${rooms} (be baldų ${nmP})`, (k) => `${k}: ${S[k].miss.join(', ')}`);
  R[R.length - 1].bad = nm; R[R.length - 1].keys = [].concat(...ids.map((k) => (S[k].miss || []).map((n) => k + ':' + n)));
  sw('KN', 'kaina: skydelis = viršus = sąmata', (k) => S[k].pb == null || S[k].pb !== S[k].top || S[k].top !== S[k].est, (b) => `${ids.length - b.length}/${ids.length}`, (k) => `${k}: ${S[k].pb} / ${S[k].top} / ${S[k].est}`);
  sw('KL', 'šablonai: konsolės klaidos', (k) => (S[k].err || []).length, (b) => `${b.length} šabl.`, (k) => `${k}: ${S[k].err[0]}`);
  sw('KĮ', 'šablonai: konsolės įspėjimai', (k) => (S[k].warn || []).length, (b) => `${b.length} šabl.`, (k) => `${k}: ${S[k].warn[0]}`);
  const simple = (id, name, job) => { const x = res[job]; if (!x) return; if (x.lost) return put(id, name, 'nematuota', 1, x.lost, ['lost'], job); put(id, name, `${x.ok}/${x.n}`, x.n - x.ok, short(x.fails || [], 3), (x.fails || []).map((s) => s.replace(/[0-9.,%]+/g, '#').slice(0, 90)), job); };
  simple('GO', 'golden (sąmata, plotai, klasė, konstrukcijos)', 'golden');
  simple('CORE', 'test:core', 'core');
  simple('IMP', 'importas (svetimas / sugadintas projektas)', 'kokybe-importas');
  const ar = res.aruodas10;
  if (ar) { if (ar.lost) put('AR', 'Aruodas, 10 namų imtis (%)', 'nematuota', 1, ar.lost, ['lost'], 'aruodas10'); else { const e = Object.entries(ar.namai); put('AR', 'Aruodas, 10 namų imtis (%)', `${ar.pct} % (${e.map(([k, v]) => k.slice(0, 2) + ' ' + v.pct).join(', ')})`, e.reduce((a, [, v]) => a + v.bad + v.imp * 100 + (v.err ? 1 : 0), 0), '', [], 'aruodas10'); R[R.length - 1].namai = ar.namai; } }
  for (const [id, name, job] of [['V', 'vaikščiojimas: kiaurai sienas, spustelėk ir eik, durys, figūra, laiptai', 'kokybe-vaikscioti'], ['KLI', 'kiaurai baldų / laiptų / tvorų', 'kokybe-kliutys'], ['TEL', 'telefonas 390 px', 'kokybe-telefonas'], ['KAT', 'katalogo langas neblokuoja', 'kokybe-katalogas-dialogas'], ['GAL', 'šablonų galerija: visi rodomi, derinių ≥ 5', 'kokybe-sablonu-galerija'], ['VAR', 'variantai programoje', 'kokybe-variantai'], ['NM', 'namas matomas 3D', 'kokybe-namas-matomas'], ['GAR', 'garažo grindys ir vartai', 'kokybe-garazas'], ['ARX', 'architektūra: yra / kuriama', 'kokybe-architektura'], ['ARU', 'Aruodo radiniai (fasadas, stogas, vonia)', 'kokybe-aruodas'], ['BE', 'baseinas ir epoksidinės grindys', 'kokybe-baseinas-epoksidas'], ['K31', 'kritika 31 (slaptos durys, 0 m², trikampis)', 'kokybe-kritika31'], ['LANG', 'langai ir lauko durys matomi', 'kokybe-kritika-langai'], ['PM', 'nėra pliko mūro / GK', 'kritika-plikas-muras'], ['APD', 'sienų apdaila – savo kambario', 'kritika-apdaila-kambario'], ['LV', 'lietvamzdžiai ne per angas', 'kokybe-kritika-lietvamzdziai'], ['STB', 'statybininko versija', 'kokybe-statybininkas']]) simple(id, name, job);
  return R;
}
/* naujai raudona: buvo gerai – dabar blogai; arba blogų daugiau / naujų raktų; Aruodas – bent vieno namo % žemiau */
function cmp(b, d) {
  if (d.id === 'AR') {
    if (d.keys.includes('lost')) return 'nematuota';
    if (!b || !b.namai) return '';
    const dn = Object.entries(d.namai).filter(([k, v]) => b.namai[k] && v.pct < b.namai[k].pct - 0.05).map(([k, v]) => `${k} ${b.namai[k].pct} → ${v.pct}`);
    return dn.length ? 'žemiau: ' + dn.join(', ') : '';
  }
  if (d.keys.includes('lost')) return 'nematuota';
  if (!d.bad) return '';
  if (!b) return `raudona, bazėje nematuota`;
  if (b.keys.includes('lost')) return 'bazė nematuota – palyginti ranka';
  const nw = d.keys.filter((k) => !b.keys.includes(k));
  if (nw.length) return 'nauji: ' + short(nw, 3);
  return d.bad > b.bad ? `daugiau (${b.bad} → ${d.bad})` : '';
}
/* sąmatos sumų pokyčiai prieš bazę – informacija (tyčiniai – docs/golden-changes.md) */
function prices(bm, dm) {
  const a = sweepAll(bm.res), b = sweepAll(dm.res), ids = Object.keys(b).filter((k) => a[k] && a[k].est !== b[k].est);
  return { n: ids.length, sum: ids.reduce((s, k) => s + b[k].est - a[k].est, 0), ex: ids.slice(0, 6).map((k) => `${k} ${a[k].est} → ${b[k].est}`), new: Object.keys(b).filter((k) => !a[k]).length, gone: Object.keys(a).filter((k) => !b[k]).length, total: Object.keys(b).length };
}

(async () => {
  const T0 = Date.now();
  fs.mkdirSync(WORK, { recursive: true }); fs.mkdirSync(BAZE, { recursive: true });
  if (!process.argv.includes('--be-fetch')) try { git('fetch', '-q', 'origin', '+refs/heads/*:refs/remotes/origin/*'); } catch (e) { console.log('git fetch nepavyko: ' + e.message.slice(0, 120)); }
  const only = arg('tik') ? arg('tik').split(',') : null;
  const bazeRef = arg('baze') || fs.readFileSync(path.join(BAZE, 'paskelbta.txt'), 'utf8').trim().split(/\s/)[0];
  const bazeSha = git('rev-parse', bazeRef + '^{commit}'), bazeFile = path.join(BAZE, bazeSha.slice(0, 8) + '.json');
  let bm = readJ(bazeFile);
  if (!bm) {
    console.log(`Matuojama bazė (paskelbta) ${bazeSha.slice(0, 8)}…`);
    bm = await measure(bazeSha, only);
    const keep = { sha: bm.sha, at: bm.at, min: bm.min, res: bm.res };
    if (!only) fs.writeFileSync(bazeFile, JSON.stringify(keep) + '\n');
    bm = keep;
  }
  if (process.argv.includes('--tik-baze')) { console.log(`bazė ${bazeSha.slice(0, 8)}: ${bm.min} min`); return; }
  const dRef = arg('ref') || 'origin/naktis-cedreo', t1 = Date.now();
  console.log(`Matuojama dabartinė ${dRef}…`);
  const dm = await measure(dRef, only);
  const B = rows(bm), D = rows(dm), byB = Object.fromEntries(B.map((r) => [r.id, r]));
  let red = D.map((d) => ({ d, why: cmp(byB[d.id], d) })).filter((x) => x.why);
  // naujai raudona pakartojama viena, be lygiagrečios apkrovos
  const again = [...new Set(red.map((x) => x.d.job).filter((j) => j && j !== 'sweep'))];
  for (const name of again) {
    if (Date.now() - t1 > 40 * 60000) break;
    const job = JOBS.find((j) => j.name === name); if (!job) continue;
    console.log('  kartojama viena: ' + name);
    const r = await runJob(dm.tr, job, dm.outDir); dm.res[name] = parse(dm.tr, r);
  }
  const D2 = rows(dm); red = D2.map((d) => ({ d, why: cmp(byB[d.id], d) })).filter((x) => x.why);
  const pr = prices(bm, dm), min = Math.round((Date.now() - t1) / 6000) / 10;
  const head = (() => { try { return git('log', '-1', '--format=%h %s', dm.sha); } catch (e) { return dm.sha.slice(0, 8); } })();
  const verdict = red.length ? 'NEGALIMA' : 'GALIMA';
  const esc = (s) => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
  const md = [`# Greiti vartai (KOKYBĖ)`, ``,
    `**VERDIKTAS: ${verdict}** – dabar \`${head.slice(0, 120)}\`, prieš – paskelbta \`${bm.sha.slice(0, 8)}\`. ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC, ${min} min (${N_PAR} lygiagrečiai).`, ``,
    red.length ? `**Naujai raudona (${red.length}):**\n${red.map((x) => `- ${x.d.id} ${x.d.name}: ${esc(x.why)}`).join('\n')}` : 'Naujai raudonų eilučių nėra.', ``,
    again.length ? `Pakartota viena: ${again.join(', ')}.` : '',
    `Sąmatos sumos prieš paskelbtą: pasikeitė ${pr.n} iš ${pr.total} šablonų${pr.n ? ` (suma ${pr.sum > 0 ? '+' : ''}${pr.sum} €; ${pr.ex.join('; ')})` : ''}${pr.new ? `, naujų ${pr.new}` : ''}${pr.gone ? `, dingo ${pr.gone}` : ''}.`, ``,
    `| Eilutė | Kriterijus | Prieš (paskelbta) | Dabar | Naujai raudona | Kas krenta dabar |`, `|---|---|---|---|---|---|`,
    ...D2.map((d) => { const b = byB[d.id], w = cmp(b, d); return `| ${d.id} | ${d.name} | ${esc(b ? b.val : '–')} | ${esc(d.val)}${d.bad ? ' ❌' : ' ✅'} | ${w ? '**taip**' : 'ne'} | ${esc(d.detail).slice(0, 260)} |`; }), ``,
    `Trukmės (s): ${JOBS.filter((j) => dm.res[j.name]).map((j) => `${j.name.replace('kokybe-', '')} ${dm.res[j.name].sec}`).join(', ')}.`].join('\n');
  if (!only) fs.writeFileSync(path.join(REP, 'vartai.md'), md + '\n');
  fs.writeFileSync(path.join(dm.outDir, 'vartai.md'), md + '\n');
  fs.writeFileSync(path.join(dm.outDir, 'res.json'), JSON.stringify({ sha: dm.sha, at: dm.at, min: dm.min, res: dm.res }) + '\n');
  console.log(md);
  console.log(`VARTAI GREITI: ${verdict} (${min} min, viso ${Math.round((Date.now() - T0) / 60000)} min)`);
  process.exit(red.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
