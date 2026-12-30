#!/usr/bin/env node
/* KOKYBĖ – vartai: greitas BAIGTA patikrinimas po kiekvieno P suliejimo (tikslas ≤ 15 min).
   Paleidžia BAIGTA testus greita imtimi (KOKYBE_GREITAI=1, 3 lygiagrečiai), susieja kiekvieną kritimą su BAIGTA eilute,
   palygina su ankstesniu paleidimu (docs/reports/vartai.json) ir išveda:
     – lentelę „eilutė | žalia / raudona | kas krenta“ → docs/reports/vartai-pilni.md (su bazės commit'u);
     – „PARAUDO: <eilutė> … (buvo žalia)“ – tada → P: NESKELBTI.
   Naudojimas: node tests/kokybe/vartai.js   (pilnai: KOKYBE_VISI=1 node tests/kokybe/vartai.js – ~30 min, galutinei versijai) */
/* e1230: greiti vartai (≤ 30 min, palyginimas su paskelbta) – atskiras failas */
if (process.argv.includes('--greiti')) { require('./greiti.js'); return; }
const { spawn, execSync } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), T = path.join(ROOT, 'tests');
const OUT = process.env.OUT || path.join(os.tmpdir(), 'namas-vartai');
fs.mkdirSync(OUT, { recursive: true });
const env = Object.assign({}, process.env, { OUT }, process.env.KOKYBE_VISI === '1' ? {} : { KOKYBE_GREITAI: '1' });
const FULL = process.env.KOKYBE_VISI === '1';
// pilnai (13:50 galutinis): ilgiausi pirmi; vaikščiojimas – vidutinė imtis (8 šablonai; pilna – ~40 min)
const TESTS = FULL ? [['kokybe-fuzz', '33', '500'], ['kokybe-pasiekiamumas'], ['kokybe-sablonai'], ['kokybe-kliutys'], ['kokybe-vaikscioti', { KOKYBE_VISI: '' }], ['kokybe-kritika31'], ['kokybe-ribos'], ['kokybe-kolonos'], ['kokybe-sprintas'], ['kokybe-variantai'], ['kokybe-katalogas-dialogas'], ['kokybe-namas-matomas'], ['kokybe-telefonas'], ['kokybe-sablonu-galerija'], ['kokybe-statybininkas'], ['kokybe-architektura'], ['kokybe-garazas'], ['kokybe-aruodas'], ['kokybe-baseinas-epoksidas'], ['kokybe-orai-eiga'], ['kokybe-pilnumas'], ['kokybe-kritika-k1'], ['kokybe-kritika-k2'], ['kritika-plikas-muras', '8'], ['kokybe-kritika-langai', '12'], ['kritika-apdaila-kambario', '8'], ['kokybe-kritika-lietvamzdziai'], ['kritika-virtuve-pilna'], ['kritika-kopija-apstatyta', 'PROJEKTAI'], ['kokybe-golden']] : [['kokybe-vaikscioti'], ['kokybe-sablonai'], ['kokybe-pasiekiamumas'], ['kokybe-fuzz', '33', process.env.KOKYBE_VISI === '1' ? '500' : '60'], ['kokybe-kliutys'], ['kokybe-sprintas'], ['kokybe-kolonos'], ['kokybe-ribos'], ['kokybe-kritika31'], ['kokybe-variantai'], ['kokybe-telefonas'], ['kokybe-namas-matomas'], ['kokybe-katalogas-dialogas'], ['kokybe-sablonu-galerija'], ['kokybe-statybininkas'], ['kokybe-architektura'], ['kokybe-garazas'], ['kokybe-aruodas'], ['kokybe-baseinas-epoksidas'], ['kokybe-orai-eiga'], ['kokybe-pilnumas'], ['kokybe-kritika-k1'], ['kokybe-kritika-k2'], ['kritika-plikas-muras', '8'], ['kokybe-kritika-langai', '12'], ['kritika-apdaila-kambario', '8'], ['kokybe-kritika-lietvamzdziai'], ['kritika-virtuve-pilna'], ['kritika-kopija-apstatyta', 'PROJEKTAI'], ['kokybe-golden']];
// BAIGTA eilutė → [testas, kritimo pranešimo šablonas]
const ROWS = [
  ['1', 'V1 kiaurai sienas', 'kokybe-vaikscioti', /^\(1\)/], ['2', 'N1 slaptos durys', 'kokybe-kritika31', /^\(N1\)/], ['2a', 'N2 pro slaptas duris', 'kokybe-pasiekiamumas', /^\(2\)/],
  ['3', 'V2 figūra ekrane', 'kokybe-vaikscioti', /^\(3\)/], ['4', 'V3 spustelėk ir eik / durys', 'kokybe-vaikscioti', /^\((5|2)\)/], ['5', 'kiaurai baldų / laiptų / tvorų', 'kokybe-kliutys', /./],
  ['5a', 'pasiekiamumas', 'kokybe-pasiekiamumas', /^\(1\)|įėjimas/], ['6', 'šablonai: konsolė, baldai per stogą', 'kokybe-sablonai', /įkėlimas|^\((a|b|d|e|f)\)/], ['7', 'fuzz', 'kokybe-fuzz', /./],
  ['7a', 'Greitas namas', 'kokybe-ribos', /^\(C\)/], ['8', 'siena už sklypo', 'kokybe-ribos', /^\((A|B|D)\)/], ['9', 'laiptai', 'kokybe-vaikscioti', /^\(4\)/], ['10', 'z-fighting', 'kokybe-sablonai', /^\(g\)/],
  ['10a', 'kolonos ant baldų / durų', 'kokybe-kolonos', /^\((1|2)\) /], ['10b', 'kolonos laiptuose', 'kokybe-kolonos', /^\(1a\)/], ['12', 'telefonas', 'kokybe-telefonas', /./],
  ['16', 'variantai programoje', 'kokybe-variantai', /^\((A|B)\)/], ['17', 'ėjimas: animacija, inercija, pėdos', 'kokybe-sprintas', /^\(E/], ['18', 'kamera', 'kokybe-sprintas', /^\(K/],
  ['19', 'E durys', 'kokybe-sprintas', /^\(D1/], ['20', 'garsas', 'kokybe-sprintas', /^\(S/], ['21', 'grafika vidus', 'kokybe-sprintas', /^\(G/],
  ['22', 'namas matomas 3D iš viršaus ir lauke', 'kokybe-namas-matomas', /./],
  ['23', 'katalogo langas uždarius neblokuoja (kaip yra)', 'kokybe-katalogas-dialogas', /^\[kaip yra\]/],
  ['23b', 'katalogo langas – be Fable CSS', 'kokybe-katalogas-dialogas', /^\[be Fable CSS\]/],
  ['24', 'šablonai rodomi visi, derinių ≥ 5', 'kokybe-sablonu-galerija', /./],
  ['25', 'architektūra: yra / kuriama / 3D / kaina', 'kokybe-architektura', /./],
  ['26', 'variantai: visos kategorijos ≥ 10 skirtingų', 'kokybe-variantai', /^\(C\)/],
  ['28', 'garažo grindys ir vartai žemės lygyje', 'kokybe-garazas', /./],
  ['A', 'Aruodas: fasado plotas ≤ perimetras × aukštis', 'kokybe-aruodas', /^\(A\)/], ['B', 'Aruodas: priestato stogas ≤ kraigas', 'kokybe-aruodas', /^\(B\)/],
  ['D', 'Aruodas: vonios plotas nedeformuoja kaimyno', 'kokybe-aruodas', /^\(D\)/], ['E', 'Aruodas: ištrynus kambarį nelieka baldų', 'kokybe-aruodas', /^\(E\)/], ['H', 'Aruodas: arkinis langas, vitrinos > 4 m', 'kokybe-aruodas', /^\(V\)/],
  ['31', 'lauko baseinas', 'kokybe-baseinas-epoksidas', /^\(P/], ['32', 'epoksidinės grindys', 'kokybe-baseinas-epoksidas', /^\(E/], ['33', 'orai ir paros laikas', 'kokybe-orai-eiga', /^\(W/], ['S8', 'statybos eiga 3D', 'kokybe-orai-eiga', /^\(S8/], ['PL', 'pilnumas: apdaila 3D ir sąmatoje, plytelės, staktos, šviesa, 0 € eilutės', 'kokybe-pilnumas', /^\(F/], ['PM', 'kritikas: kambariuose nėra pliko mūro / betono / GK', 'kritika-plikas-muras', /pliko mūro/], ['KV', 'kritikas: virtuvės spintelės neuždengia lango', 'kokybe-kritika-k1', /^\(V\)/], ['KS', 'kritikas: niekas nekyšo virš stogo', 'kokybe-kritika-k1', /^\(S\)/], ['KL', 'kritikas: siena lygi (be SSAO juostų)', 'kokybe-kritika-k2', /^\(L\)/], ['KA', 'kritikas 2: langai ir lauko durys matomi 3D (iš lauko, vidaus, ne virš stogo)', 'kokybe-kritika-langai', /./], ['KP', 'kritikas 2: kiekviena siena – savo kambario apdaila (pastogė)', 'kritika-apdaila-kambario', /./], ['KD', 'kritikas 2: lietvamzdžiai neina per angas', 'kokybe-kritika-lietvamzdziai', /./], ['KVP', 'kritikas: virtuvė pilna (kaitlentė, kriauklė, rozetės ne ant angų)', 'kritika-virtuve-pilna', /./], ['KAP', 'kritikas: Aruodo kopija apstatoma (kiekvienas kambarys veikia)', 'kritika-kopija-apstatyta', /./],
  ['SV', 'statybininkas: Paprasta ↔ Statybininkams', 'kokybe-statybininkas', /^\(V\)/],
  ['S1-7', 'statybininko bruožai 1–7', 'kokybe-statybininkas', /^S\d/],
  ['k31', 'kritika 31: 0 m², ant kito, aukšto trynimas, trikampis', 'kokybe-kritika31', /^\((Z|A|T)\)/], ['g', 'auksiniai vaizdai', 'kokybe-golden', /./],
];
const run = (a) => new Promise((res) => {
  const t0 = Date.now(); let out = '';
  const extra = a.find((x) => typeof x === 'object') || {}, args = a.slice(1).filter((x) => typeof x === 'string').map((x) => x === 'PROJEKTAI' ? (() => { const d = path.join(ROOT, 'docs', 'aruodas', 'projektai'); try { return fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => path.join(d, f)).join(','); } catch (e) { return ''; } })() : x);
  const c = spawn(process.execPath, [path.join(T, a[0] + '.js')].concat(args), { env: Object.assign({}, env, extra), cwd: ROOT });
  c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
  const kill = setTimeout(() => c.kill('SIGKILL'), (FULL ? 45 : 20) * 60000); // pilnai – ilgesnė riba (fuzz 500, visi šablonai)
  c.on('close', (code) => { clearTimeout(kill); res({ t: a[0], code, s: Math.round((Date.now() - t0) / 1000), last: (out.trim().split('\n').pop() || '').slice(0, 160) }); });
});
/* kito savininko testas (pvz. kritika-*.js) – tik kai jau suliejas į šaką */
const exists = (a) => fs.existsSync(path.join(T, a[0] + '.js'));
const pool = async (list, n) => { const q = list.slice(), out = []; await Promise.all(Array.from({ length: n }, async () => { while (q.length) out.push(await run(q.shift())); })); return out; };
(async () => {
  const t0 = Date.now();
  let base = '?'; try { execSync('git fetch -q origin naktis-cedreo', { cwd: ROOT }); base = execSync('git merge-base HEAD origin/naktis-cedreo', { cwd: ROOT }).toString().trim().slice(0, 7); } catch (e) { /* be tinklo */ }
  const head = (() => { try { return execSync('git log -1 --format=%h origin/naktis-cedreo', { cwd: ROOT }).toString().trim(); } catch (e) { return '?'; } })();
  for (const a of TESTS) for (const nm of [a[0], a[0].toUpperCase()]) try { fs.unlinkSync(path.join(OUT, nm + '.json')); } catch (e) { /* nebuvo */ }
  const res = await pool(TESTS.filter(exists), FULL ? Math.max(1, os.cpus().length) : Math.max(1, Math.min(3, os.cpus().length - 1)));
  const rdJ = (t) => { for (const nm of [t, t.toUpperCase()]) { try { return JSON.parse(fs.readFileSync(path.join(OUT, nm + '.json'), 'utf8')); } catch (e) { /* kitas vardas */ } } return null; }; /* kritiko testai rašo DIDŽIOSIOMIS */
  const J = {}; for (const a of TESTS) J[a[0]] = rdJ(a[0]);
  const prevF = path.join(ROOT, 'docs', 'reports', 'vartai-pilni.json');
  let prev = {}; try { prev = JSON.parse(fs.readFileSync(prevF, 'utf8')).rows || {}; } catch (e) { /* pirmas kartas */ }
  /* P 17:50: kritimas kartojamas prieš „PARAUDO“ – paraudusios / pablogėjusios eilutės testas paleidžiamas dar kartą vienas (be lygiagrečios apkrovos); lieka tik pasikartojęs */
  const calc = () => { const rows = {}, red = [], bad = new Set();
  for (const [id, name, t, re] of ROWS) {
    const j = J[t];
    if (!j) { rows[id] = exists([t]) ? { s: 'lūžo', why: (res.find((r) => r.t === t) || {}).last || 'nėra rezultato' } : { s: 'nėra', why: 'testas dar nesulietas į šaką' }; continue; }
    const f = j.fail.filter((x) => re.test(x.msg));
    const keys = f.map((x) => x.msg.replace(/[0-9.,%]+/g, '#').slice(0, 90));
    rows[id] = f.length ? { s: 'raudona', why: f.map((x) => x.msg).join(' · ').slice(0, 300), keys } : { s: 'žalia', why: '', keys: [] };
    if (rows[id].s !== 'žalia' && prev[id] && prev[id].s === 'žalia') bad.add(t), red.push(`${id} ${name}: ${rows[id].why || rows[id].s}`);
    else if (prev[id] && prev[id].keys && rows[id].s === 'raudona') { const nw = f.filter((x, i) => !prev[id].keys.includes(keys[i])); if (nw.length) bad.add(t), red.push(`${id} ${name} – PABLOGĖJO (naujas kritimas): ${nw.map((x) => x.msg).join(' · ').slice(0, 250)}`); }
  }
  return { rows, red, bad }; };
  let { rows, red, bad } = calc();
  const again = [];
  if (bad.size) { for (const t of bad) { const a = TESTS.find((x) => x[0] === t); if (!a) continue; again.push(t); try { fs.unlinkSync(path.join(OUT, t + '.json')); } catch (e) { /* nebuvo */ } const r2 = await run(a); const i = res.findIndex((r) => r.t === t); if (i >= 0) res[i] = Object.assign(r2, { t: t + ' (pakartota)' }); J[t] = rdJ(t); } ({ rows, red } = calc()); }
  const md = [`# Vartai (KOKYBĖ) – greitas BAIGTA`, ``, `naktis-cedreo **${head}** (bazė šakoje ${base}) · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · ${Math.round((Date.now() - t0) / 60000)} min · imtis: ${env.KOKYBE_GREITAI ? 'greita' : 'pilna'}`, ``,
    (again.length ? `Pakartota viena (kritimas lygiagrečiai): ${again.join(', ')}.\n` : ''),
    red.length ? `**PARAUDO (buvo žalia) – → P: NESKELBTI:**\n${red.map((x) => '- ' + x).join('\n')}\n` : `Naujai paraudusių eilučių nėra.\n`,
    `| BAIGTA | Kriterijus | Būsena | Kas krenta |`, `|---|---|---|---|`,
    ...ROWS.map(([id, name]) => `| ${id} | ${name} | ${rows[id].s === 'žalia' ? '✅' : rows[id].s === 'lūžo' ? '💥 lūžo' : rows[id].s === 'nėra' ? '➖' : '❌'} | ${String(rows[id].why).replace(/\|/g, '/')} |`), ``,
    `Testai: ${res.map((r) => `${r.t.replace('kokybe-', '')} ${r.code === 0 ? 'OK' : 'KRENTA'} (${r.s} s)`).join(', ')}.`].join('\n');
  fs.writeFileSync(path.join(ROOT, 'docs', 'reports', 'vartai-pilni.md'), md + '\n');
  fs.writeFileSync(prevF, JSON.stringify({ head, base, at: new Date().toISOString(), rows }, null, 1) + '\n');
  console.log(md);
  console.log(red.length ? `VARTAI: PARAUDO ${red.length} – NESKELBTI` : `VARTAI: naujai paraudusių nėra (${Object.values(rows).filter((r) => r.s === 'žalia').length}/${ROWS.length} žalia)`);
  process.exit(red.length ? 1 : 0);
})();
