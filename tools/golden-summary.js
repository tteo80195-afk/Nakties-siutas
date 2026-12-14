#!/usr/bin/env node
/* A3 (architekto peržiūra 11:05–12:16): suvestinė „Suma nuo E0“ docs/golden-changes.md viršuje – kiek pasikeitė kiekvieno šablono
   sąmatos suma nuo E0 bazės (commit fda8512, pirmieji auksiniai vaizdai) iki dabartinių tests/golden/*.json ir kokia jos dalis
   remiasi preliminariomis kainomis (est.estShare – eilutės be patikrintos kainų lentelės kainos, src ≠ sheet).
   Blokas tarp žymų <!-- SUMA-NUO-E0:pradžia --> … <!-- SUMA-NUO-E0:pabaiga --> perrašomas visas; kiti failo įrašai nekeičiami.
   Naudojimas: node tools/golden-summary.js   (kviečia ir tests/golden.js --write). Įspėjimas, kai bendra suma pakilo > 3 %. */
const fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http');
const ROOT = path.join(__dirname, '..');
const GDIR = path.join(ROOT, 'tests/golden');
const DOC = path.join(ROOT, 'docs/golden-changes.md');
const BASE = process.env.E0 || 'fda8512';
const A = '<!-- SUMA-NUO-E0:pradžia -->', Z = '<!-- SUMA-NUO-E0:pabaiga -->';
const eur = (v) => Math.round(v).toLocaleString('lt-LT').replace(/ /g, ' ');
const pct = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2).replace('.', ',') + ' %';

async function estShares(ids) {
  // preliminarių kainų dalis – iš programos (naršyklėje), tie patys šablonai kaip auksiniuose vaizduose
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { return {}; }
  const APP = path.join(ROOT, 'app');
  const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch();
  try {
    const pg = await b.newPage();
    await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
    return await pg.evaluate((ids) => { const o = {}; ids.forEach((id) => { const t = N.TEMPLATES.find((x) => x.id === id); if (!t) return; N.App.newFromTemplate(id); const e = N.estimate(N.App.p); o[id] = e.estShare; }); return o; }, ids);
  } finally { await b.close(); srv.close(); }
}

async function main() {
  const ids = fs.readdirSync(GDIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
  const rows = [];
  for (const id of ids) {
    const now = JSON.parse(fs.readFileSync(path.join(GDIR, id + '.json'), 'utf8')).total;
    let was = null;
    try { was = JSON.parse(cp.execFileSync('git', ['show', BASE + ':tests/golden/' + id + '.json'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).total; } catch (e) {}
    rows.push({ id, was, now });
  }
  const sh = await estShares(ids);
  const both = rows.filter((r) => r.was != null);
  const W = both.reduce((s, r) => s + r.was, 0), Nw = both.reduce((s, r) => s + r.now, 0);
  const tot = W ? ((Nw - W) / W) * 100 : 0;
  const shares = ids.map((id) => sh[id]).filter((v) => typeof v === 'number');
  const shAvg = shares.length ? (shares.reduce((s, v) => s + v, 0) / shares.length) * 100 : null;
  const rng = both.length ? [Math.min(...both.map((r) => ((r.now - r.was) / r.was) * 100)), Math.max(...both.map((r) => ((r.now - r.was) / r.was) * 100))] : [0, 0];
  const lines = [A,
    `## Suma nuo E0 (bazė – paskelbta versija ff227dd, jos auksiniai vaizdai ${BASE} → dabartiniai tests/golden/*.json)`, '',
    `Generuoja TIK \`node tests/golden.js --write\` (per \`node tools/golden-summary.js\`); ranka neredaguoti. Turinys priklauso tik nuo tests/golden/*.json (be laiko žymos), todėl abi šakos gauna tą patį tekstą ir suliejant konfliktų nėra (B17). Ar blokas atnaujintas, tikrina \`tests/bc-perziura.js\`.`, '',
    `Visų ${both.length} šablonų sumų suma: ${eur(W)} → ${eur(Nw)} € (**${pct(tot)}**; šablonų pokytis ${pct(rng[0])} … ${pct(rng[1])}).` +
      (shAvg != null ? ` Preliminarių kainų (src ≠ lentelė) dalis vidutiniškai ${shAvg.toFixed(1).replace('.', ',')} %.` : '') +
      (tot > 3 ? ' **Įspėjimas: bendra suma nuo E0 pakilo daugiau nei 3 % – savininkui ir kainų pokalbiui.**' : ''), '',
    '| Šablonas | E0, € | Dabar, € | Pokytis | Preliminarių kainų dalis |', '|---|---:|---:|---:|---:|',
    ...rows.map((r) => `| ${r.id} | ${r.was == null ? '–' : eur(r.was)} | ${eur(r.now)} | ${r.was == null ? 'naujas' : pct(((r.now - r.was) / r.was) * 100)} | ${typeof sh[r.id] === 'number' ? (sh[r.id] * 100).toFixed(1).replace('.', ',') + ' %' : '–'} |`),
    '', 'Atskirų pokyčių priežastys – lentelėje žemiau.', Z];
  let doc = fs.readFileSync(DOC, 'utf8');
  const block = lines.join('\n');
  if (doc.includes(A) && doc.includes(Z)) doc = doc.slice(0, doc.indexOf(A)) + block + doc.slice(doc.indexOf(Z) + Z.length);
  else { const i = doc.indexOf('\n\n') + 2; doc = doc.slice(0, i) + block + '\n\n' + doc.slice(i); }
  fs.writeFileSync(DOC, doc);
  console.log(`SUMA NUO E0: ${both.length} šablonų ${pct(tot)}${tot > 3 ? ' – ĮSPĖJIMAS (> 3 %)' : ''}${shAvg != null ? `, preliminarių kainų dalis ${shAvg.toFixed(1)} %` : ''} → docs/golden-changes.md`);
}
if (require.main === module) main().catch((e) => { console.error(e); process.exit(2); });
module.exports = { main };
