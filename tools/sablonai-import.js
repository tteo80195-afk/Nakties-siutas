#!/usr/bin/env node
/* E5: informatorių šablonų importas.
   1) Nuskaito data/informatoriai/sablonai-*.csv – iš šios šakos arba, jei jų nėra, iš git šakos
      origin/duomenys/informatoriai (git show) ir nukopijuoja į data/informatoriai/.
   2) Kiekvieną eilutę (realus namas: aukštai, rūsys, miegamieji, naudingas plotas, plano forma, stogas, kambariai)
      paverčia šablono aprašu N.TplPlus kūrėjui (app/js/p-sablonai.js).
   3) Naršyklėje parenka mastelį pagal naudingąjį plotą (±15 %), patikrina normas ir įrašo app/js/p-sablonai-inf.js.
   Paleidimas: node tools/sablonai-import.js [--no-git] [--no-fetch]   (CSV pakeitus – paleisti iš naujo; patikra – node tests/p-sablonai.js) */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const L = require('./sablonai-lib');
const X = require('../app/js/p-sablonai-isore.js'); // K4: išorės paletės (fasadas, rėmai, stogo danga)
const DIR = path.join(L.ROOT, 'data', 'informatoriai');
const BRANCH = 'origin/duomenys/informatoriai';

function parseCSV(txt) {
  txt = txt.replace(/^\uFEFF/, '');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
    if (c === '"') q = true;
    else if (c === ';') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((x) => x !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift().map((h) => h.trim());
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}

function loadCSV() {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
  let files = fs.readdirSync(DIR).filter((f) => /^sablonai-.*\.csv$/.test(f));
  if (!process.argv.includes('--no-git')) {
    // naujausi informatorių CSV: šaka origin/duomenys/informatoriai (fetch – jei pasiekiama; nepavykus naudojama vietinė kopija)
    if (!process.argv.includes('--no-fetch')) { try { cp.execSync('git fetch -q origin duomenys/informatoriai', { cwd: L.ROOT, stdio: 'ignore', timeout: 60000 }); } catch (e) { console.log('git fetch nepavyko – naudojama turima šakos kopija'); } }
    try {
      const ls = cp.execSync(`git ls-tree --name-only ${BRANCH} data/informatoriai/`, { cwd: L.ROOT, encoding: 'utf8' }).split('\n').filter((f) => /sablonai-.*\.csv$/.test(f));
      ls.forEach((f) => {
        const txt = cp.execSync(`git show ${BRANCH}:${f}`, { cwd: L.ROOT, encoding: 'utf8', maxBuffer: 1 << 24 });
        const dst = path.join(DIR, path.basename(f));
        if (!fs.existsSync(dst) || fs.readFileSync(dst, 'utf8') !== txt) { fs.writeFileSync(dst, txt); console.log('nukopijuota ' + f); }
      });
      files = fs.readdirSync(DIR).filter((f) => /^sablonai-.*\.csv$/.test(f));
    } catch (e) { console.log('šaka ' + BRANCH + ' nepasiekiama – naudojami vietiniai CSV (' + files.length + ')'); }
  }
  return files.sort().flatMap((f) => parseCSV(fs.readFileSync(path.join(DIR, f), 'utf8')).map((r) => Object.assign(r, { _file: f })));
}

const num = (s) => { const m = String(s || '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : NaN; };

const UNSPEC = {}, USED = {}, EXT_N = {}; // K4: derinio skaitikliai (stogo tipas, paletės)
/** CSV eilutė → šablono aprašas. */
function toDesc(r, i) {
  const fl = /mansard/i.test(r.aukstai) ? '1.5' : String(Math.round(num(r.aukstai)) || 1);
  const bas = Math.round(num(r.rusys)) || 0;
  const bed = Math.round(num(r.miegamieji)) || 2;
  const area = num(r.naudingas_plotas_m2);
  const pf = (r.plano_forma || '').toLowerCase();
  const form = /atrium|vidin/.test(pf) ? (/^l\b/.test(pf) ? 'U' : 'atrium') : /l arba t|iškyšul|ryzalit/.test(pf) ? 'T' : /^l\b|\bl \(/.test(pf) ? 'L' : /pailg|2:1/.test(pf) ? 'row' : 'rect';
  const st = (r.stogas || '').toLowerCase();
  const pitch = num((st.match(/(\d+(?:[.,]\d+)?)\s*°/) || [])[1]);
  let roof;
  if (/plokšč/.test(st)) roof = { type: 'flat', pitch: 2 };
  else if (/vienšlait/.test(st)) roof = { type: 'shed', pitch: Math.max(5, Math.min(20, pitch || 10)) };
  else if (/keturšlait/.test(st)) roof = { type: 'hip', pitch: Math.max(18, Math.min(45, pitch || 30)) };
  else if (/mansardin|laužt/.test(st)) roof = { type: 'mansard', pitch: Math.max(35, Math.min(60, pitch || 45)) };
  else if (/pusvalm/.test(st)) roof = { type: 'gable', pitch: Math.max(25, Math.min(50, pitch || 38)), ends: 'half' };
  else roof = { type: 'gable', pitch: Math.max(18, Math.min(50, pitch || 35)) };
  // K4: „šlaitinis (tipas nenurodytas)“ / „nenurodyta“ – CSV tipo nenurodo: derinyje pakaitomis dvišlaitis, keturšlaitis, pusvalminis
  // (nuolydis – iš CSV); nurodytas tipas (dvišlaitis, keturšlaitis, plokščias…) taikomas toks, koks nurodytas
  const key = fl + '|' + bas + '|' + bed;
  if (roof.type === 'gable' && !roof.ends && !/dvišlait/.test(st) && (/šlaitinis|nenurodyt/.test(st) || !st)) {
    const n = (UNSPEC[key] = (UNSPEC[key] || 0) + 1) - 1;
    const alt = (fl === '1.5' ? ['gable', 'half'] : ['gable', 'hip', 'half'])[n % (fl === '1.5' ? 2 : 3)]; // mansardai keturšlaitis per daug sumažina pastogę
    if (alt === 'hip') roof = { type: 'hip', pitch: Math.max(18, Math.min(45, roof.pitch)) };
    else if (alt === 'half') roof = { type: 'gable', pitch: Math.max(25, roof.pitch), ends: 'half' };
    if (alt !== 'gable') roof.guess = true; // tipas parinktas (CSV nenurodo) – netikus plotui ar normoms grąžinamas dvišlaitis
  }
  if (/keramin/.test(st)) roof.cover = 'roof-ceramic-red';
  if (fl === '1.5' && roof.type !== 'gable' && roof.type !== 'mansard' && roof.type !== 'hip') roof = { type: 'gable', pitch: 40 };
  const rooms = [r.kambariai_1_aukstas, r.kambariai_2_aukstas_ar_mansarda, r.kambariai_rusys].join(';');
  const feat = (r.ypatybes || '').toLowerCase();
  const garage = /be garažo/.test(feat) || !/garaž/.test(feat + rooms.toLowerCase()) ? 0 : /dviviet|2 aut/.test(feat) ? 2 : 1;
  const separateKitchen = /(^|;)\s*virtuvė\s*:/i.test(rooms) && /svetainė/i.test(rooms);
  const office = /kabinet|darbo kambar/i.test(rooms);
  const bath = Math.max(1, Math.min(3, (rooms.match(/vonia|wc|dušas|sanmazg/gi) || []).length || (bed >= 3 ? 2 : 1)));
  const style = roof.type === 'flat' || roof.type === 'shed' ? 'modern' : roof.type === 'hip' ? 'classic' : ['scandi', 'classic', 'modern'][i % 3];
  const site = (r.saltinis || '').replace(/\s*\(.*\)$/, '');
  // K4: fasadas – jei CSV aprašyme minima medžiaga (medinis, klinkeris…), tos grupės paletė; kitaip – derinyje dar nenaudotos grupės
  const txt = [r.pavadinimas, r.ypatybes, r.kuo_skiriasi, r.stogas].join(' ').toLowerCase();
  const pref = /medin|rąst|dailylent/.test(txt) ? 'medis' : /klinker|plyt/.test(txt) ? 'klinkeris' : /fibrocement/.test(txt) ? 'fibrocementas' : /tinkuot|tinkas/.test(txt) ? 'tinkas' : null;
  const used = (USED[key] = USED[key] || { ids: [], fams: [] });
  const ext = X.pick(X.roofKind(roof), i * 5, used.ids, used.fams.length >= 4 ? [] : used.fams, pref, EXT_N);
  used.ids.push(ext); used.fams.push(X.EXT[ext].fam); EXT_N[ext] = (EXT_N[ext] || 0) + 1;
  return {
    id: 'inf-' + r.id.toLowerCase(), name: r.pavadinimas, desc: (r.kuo_skiriasi || '').replace(/\s+/g, ' ').slice(0, 220),
    src: { site, url: r.nuoroda, csv: r._file, row: r.id, dims: r.isoriniai_matmenys_m || '' },
    fl, bas, bed, area, form, roof, ext, style, garage, open: !separateKitchen, office, bath, v: i % 3, tol: 0.15,
  };
}

/** Atsarginiai variantai, jei plotas ar normos netinka: paprastesnė programa, kita forma. */
function fallbacks(d) {
  const f = [];
  if (d.roof && d.roof.guess) { // K4: pirmiausia – CSV stogas be parinkto tipo (dvišlaitis)
    const g = Object.assign({}, d, { roof: { type: 'gable', pitch: d.roof.pitch } });
    return [g].concat(fallbacks(g)).slice(0, 4);
  }
  f.push(Object.assign({}, d, { utility: false, office: false }));
  f.push(Object.assign({}, d, { utility: false, office: false, bath: 1, open: true }));
  if (d.form !== 'rect') f.push(Object.assign({}, d, { form: 'rect', utility: false, office: false }));
  f.push(Object.assign({}, d, { form: 'rect', utility: false, office: false, bath: 1, open: true, garage: 0 }));
  return f;
}

(async () => {
  const rows = loadCSV();
  console.log('CSV eilučių: ' + rows.length);
  let descs = rows.filter((r) => r.id && num(r.naudingas_plotas_m2) > 0).map(toDesc);
  let res = await L.calibrate(descs);
  for (let pass = 0; pass < 4; pass++) {
    const bad = res.filter((d) => d.meta.bad);
    if (!bad.length) break;
    console.log(`atsarginis variantas ${pass + 1}: ${bad.length}`);
    const alt = await L.calibrate(bad.map((d) => { const x = fallbacks(Object.assign({}, d, { meta: undefined }))[pass]; if (x) { delete x.meta; delete x.s; delete x.compact; delete x.knee; } return x; }).filter(Boolean), () => {});
    alt.forEach((a) => { if (!a.meta.bad) { const i = res.findIndex((d) => d.id === a.id); res[i] = a; } });
  }
  const bad = res.filter((d) => d.meta.bad);
  bad.forEach((d) => console.log('NETINKA ' + d.id + ': ' + d.meta.bad));
  res.forEach((d) => { delete d.tol; });
  L.writeData('app/js/p-sablonai-inf.js', 'TPL_INF', res, 'E5: realūs namai iš informatorių CSV (data/informatoriai/sablonai-*.csv): tik skaičiai iš viešų projektų puslapių\n   (plotas, aukštai, rūsys, miegamieji, forma, stogas). Šaltiniai – docs/licencijos.md.');
  console.log(`ĮRAŠYTA app/js/p-sablonai-inf.js: ${res.length} (tinka ${res.length - bad.length})`);
})();
