// ĖJIMAS 33 → KOKYBĖ: pasiekiamumas VISIEMS N.TplPlus šablonams (gyventojų / „spustelėk ir eik“ maršrutų ieškikliu, N.Ejimas.reachReport).
// Dalimis (lygiagrečiai ≤ 2):  node tests/ejimas-pasiekiamumas-visi.js 0 2  ir  node tests/ejimas-pasiekiamumas-visi.js 1 2
//   → docs/reports/ejimas33/pasiekiamumas-visi-<i>.json;  sujungti:  node tests/ejimas-pasiekiamumas-visi.js --sujungti 2
//   → docs/reports/pasiekiamumas.md (šablonas – nepasiekiami kambariai – priežastis – kam).
// Priežastys: baldas užstoja (koks), laiptai (užstoja kelią), laiptų pabaiga (nepasiekiama laiptų apačia / viršus), nėra durų,
// durys per siauros, ieškiklis (platyn per _collide pasiekiama, maršrutas – ne: ĖJIMAS / P klaida), planas.
const fs = require('fs'), path = require('path');
const OUTD = path.join(__dirname, '..', 'docs', 'reports', 'ejimas33'), MD = path.join(__dirname, '..', 'docs', 'reports', 'pasiekiamumas.md');
const shard = (i) => path.join(OUTD, 'pasiekiamumas-visi-' + i + '.json');

if (process.argv[2] === '--sujungti') {
  const n = +process.argv[3] || 2, res = [];
  for (let i = 0; i < n; i++) res.push(...JSON.parse(fs.readFileSync(shard(i), 'utf8')));
  res.sort((a, b) => a.idx - b.idx);
  // senesni įrašai be priežasties (ankstyvas išėjimas) – priežastis pagal aprašą
  for (const q of res) for (const r of q.rooms || []) if (!r.ok && !r.cause) { r.cause = /lauko durų/.test(r.why) ? 'nėra lauko durų' : 'planas'; r.owner = 'P'; }
  const ok = res.filter((q) => !q.error), rooms = ok.flatMap((q) => q.rooms.map((r) => ({ ...r, tpl: q.id })));
  const bad = rooms.filter((r) => !r.ok), tplBad = ok.filter((q) => q.rooms.some((r) => !r.ok) || q.life.some((r) => !r.ok));
  const by = {}, own = {};
  bad.forEach((r) => { by[r.cause || 'kita'] = (by[r.cause || 'kita'] || 0) + 1; own[r.owner || '?'] = (own[r.owner || '?'] || 0) + 1; });
  const lifeN = ok.reduce((a, q) => a + q.life.length, 0), lifeB = ok.reduce((a, q) => a + q.life.filter((r) => !r.ok).length, 0);
  const md = ['# Pasiekiamumas: visi šablonai (gyventojų maršrutų ieškiklis)', '',
    'Generuoja `tests/ejimas-pasiekiamumas-visi.js` (ĖJIMAS 33; dalimis ≤ 2 lygiagrečiai, tada `--sujungti`). Kiekvienam `N.TplPlus.all()` šablonui (su baldais, kaip atidaro vartotojas): nuo lauko durų iki laisvos vietos kiekviename vidaus kambaryje tuo pačiu maršrutų ieškikliu, kuriuo eina gyventojai ir „spustelėk ir eik“ (P `_routeIn` / `_gridRoute`, atkarpos – `_clearPath`, kiti aukštai – laiptais). Nepasiekiama → priežastis:',
    '- **baldas užstoja** – be to vieno baldo pasiekiama (→ Interjeras, autofurnish); „keli baldai“ – tik be visų;',
    '- **laiptai** – kelią (koridorių, duris) užstoja laiptų plotas; **laiptų pabaiga** – nepasiekiama laiptų apačia ar viršus (→ P);',
    '- **nėra durų**, **durys per siauros** (< 70 cm), **planas** – ir be baldų nėra kelio (→ P);',
    '- **ieškiklis** – platyn (15 cm, `_collide`) pasiekiama, o maršrutu – ne (→ ĖJIMAS / P ieškiklis); **nėra lauko durų** – šablone nėra įėjimo (→ P).', 'Laiptai: dažniausiai durys į laiptų angą (2 a. – anga su turėklu prieš duris) arba U laiptai užima visą koridorių; „kelią užstoja laiptai“ – per laiptų plotą būtų pasiekiama.', '',
    `Šablonų: ${ok.length} (klaidų atidarant: ${res.length - ok.length}); kambarių: ${rooms.length - bad.length}/${rooms.length} pasiekiami; šablonų su nepasiekiamais: ${tplBad.length}; gyventojų rato maršrutų: ${lifeN - lifeB}/${lifeN}.`, '',
    'Priežastys: ' + (Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || '–') + '. Kam: ' + (Object.entries(own).map(([k, v]) => `${k} ${v}`).join(', ') || '–') + '.', '',
    '| Šablonas | Nepasiekiami kambariai | Priežastis | Kam |', '|---|---|---|---|'];
  for (const q of res) {
    if (q.error) { md.push(`| ${q.id} | – | atidaryti nepavyko: ${q.error} | ? |`); continue; }
    for (const r of q.rooms.filter((x) => !x.ok)) md.push(`| ${q.id} | ${r.name} (${r.level + 1} a.) | ${r.cause || 'kita'}${r.item ? ': ' + r.item.name + ' (' + (r.item.cat || r.item.id) + (r.item.at ? ' @ ' + r.item.at.join(', ') : '') + ')' : ''} – ${r.why} | ${r.owner || '?'} |`);
    for (const r of q.life.filter((x) => !x.ok)) md.push(`| ${q.id} | gyventojų ratas: ${r.who} ${r.from} → ${r.to} | ${r.why} | ${q.rooms.some((x) => !x.ok) ? 'žr. kambarius' : 'ĖJIMAS'} |`);
  }
  md.push('', `Visi kiti šablonai (${ok.length - tplBad.length}) – visi kambariai ir gyventojų ratas pasiekiami.`);
  fs.writeFileSync(MD, md.join('\n') + '\n');
  console.log('PASIEKIAMUMAS: ' + (rooms.length - bad.length) + '/' + rooms.length + ' kambarių, ' + tplBad.length + ' šablonų su nepasiekiamais; ' + JSON.stringify(by) + ' ' + JSON.stringify(own));
  process.exit(0);
}

const { chromium } = require('playwright');
const http = require('http');
const root = path.join(__dirname, '..', 'app');
const part = +process.argv[2] || 0, parts = +process.argv[3] || 1;
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  let pg = null;
  const fresh = async () => {
    if (pg) await pg.close().catch(() => {});
    pg = await b.newPage({ viewport: { width: 480, height: 400 }, deviceScaleFactor: 1 });
    await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 120000 });
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload({ timeout: 120000 });
    await pg.waitForFunction(() => window.N && N.App && N.TplPlus && N.TplPlus.all, null, { timeout: 120000 });
    await pg.waitForTimeout(600);
  };
  await fresh();
  const all = await pg.evaluate(() => N.TplPlus.all().map((t) => ({ id: t.id, name: t.name || t.title || t.id })));
  const mine = all.map((t, idx) => ({ ...t, idx })).filter((t) => t.idx % parts === part);
  const res = [], t0 = Date.now();
  for (let k = 0; k < mine.length; k++) {
    const t = mine[k];
    if (k && k % 30 === 0) await fresh(); // atmintis
    const t1 = Date.now();
    try {
      await pg.evaluate((id) => N.App.newFromTemplate(id), t.id);
      await pg.waitForFunction((id) => N.App.p && N.App.v3 && N.App.v3.ctx && N.App.v3.wd && N.App.v3.wd.get(0) && !N.App.v3._busy, t.id, { timeout: 90000 });
      await pg.evaluate(() => N.App.setCamType('third'));
      await pg.waitForFunction(() => N.App.v3.mode === 'walk' && N.App.v3.walk.placed, null, { timeout: 60000 });
      const r = await pg.evaluate(() => N.Ejimas.reachReport(N.App.v3));
      res.push({ idx: t.idx, id: t.id, name: t.name, ms: Date.now() - t1, entry: r.entry, rooms: r.rooms, life: r.life });
      const bad = r.rooms.filter((q) => !q.ok);
      console.log(`[${part}] ${k + 1}/${mine.length} ${t.id}: ${r.rooms.length - bad.length}/${r.rooms.length}` + (bad.length ? ' – ' + bad.map((q) => q.name + ': ' + (q.cause || '?') + (q.item ? ' ' + q.item.cat : '')).join('; ') : '') + (r.life.some((q) => !q.ok) ? ' | ratas: ' + r.life.filter((q) => !q.ok).length : '') + ` (${Date.now() - t1} ms)`);
    } catch (e) {
      res.push({ idx: t.idx, id: t.id, name: t.name, error: String(e.message || e).split('\n')[0].slice(0, 160) });
      console.log(`[${part}] ${t.id}: KLAIDA ${String(e.message || e).split('\n')[0].slice(0, 160)}`);
      await fresh().catch(() => {});
    }
    fs.writeFileSync(shard(part), JSON.stringify(res));
  }
  console.log(`[${part}] baigta: ${res.length} šablonų per ${Math.round((Date.now() - t0) / 1000)} s`);
  await b.close(); srv.close();
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
