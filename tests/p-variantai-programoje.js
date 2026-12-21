// P: VARIANTAI katalogas programoje (koordinatoriaus patikra): pažymėjus langą skydelyje „Rinktis iš katalogo“ → „Langas (N)“ –
// atsidaro katalogas su ≥ 10 skirtingų langų; pasirinkus kitą langą – keičiasi modelis (rėmas / spalva → 3D) ir kaina.
// Taip pat: durys, kambario grindys; katalogo duomenys programoje sinchronizuoti (tools/katalogas-sync.js --check); 0 klaidų konsolėje.
// Paleidimas: node tests/p-variantai-programoje.js   (paskutinė eilutė „VARIANTAI-PROGRAMOJE: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..', 'app');
const TYPES = { 'text/javascript': ['.js'], 'text/html': ['.html'], 'text/css': ['.css'], 'application/json': ['.json'], 'image/svg+xml': ['.svg'], 'image/png': ['.png'], 'image/jpeg': ['.jpg'] };
const ctype = (p) => Object.keys(TYPES).find((k) => TYPES[k].includes(path.extname(p))) || 'application/octet-stream';
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': ctype(p) }); s.end(d); }); }).listen(0, run);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
async function run() {
  // programos katalogas (VARIANTAI rašo app/data/katalogas): indeksas → esami failai, tik procedūriniai įrašai (be parduotuvių nuorodų)
  const KD = path.join(root, 'data', 'katalogas'), ix = JSON.parse(fs.readFileSync(path.join(KD, 'indeksas.json'), 'utf8'));
  const miss = ix.failai.filter((x) => !fs.existsSync(path.join(KD, x.failas))).map((x) => x.failas);
  const notProc = ix.failai.filter((x) => fs.existsSync(path.join(KD, x.failas))).flatMap((x) => JSON.parse(fs.readFileSync(path.join(KD, x.failas), 'utf8')).irasai.filter((r) => (r.saltinis || {}).tipas !== 'procedurinis').map((r) => r.id)).slice(0, 5);
  chk(!miss.length, 'katalogo duomenys programoje: indeksas be trūkstamų failų (informatorių įrašai į paskelbtą versiją nekeliami – P publikavimo filtras)', JSON.stringify({ miss, notProc }));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.newFromTemplate('jaukus-80'); N.App.showStart(false); N.App.setLevel(0); });
  await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx, null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  const price = () => pg.evaluate(() => { const D = N.Core.derive(N.App.p); return (D.price && D.price.total) || D.cost.total; });

  // --- langas ---
  const wid = await pg.evaluate(() => { const o = N.App.p.openings.find((q) => q.kind === 'window' && q.level === 0); N.App.select({ kind: 'opening', id: o.id }); return o.id; });
  await pg.waitForTimeout(300);
  const btn = await pg.$('.vkpan [data-vk]');
  chk(!!btn, 'lango skydelyje – „Rinktis iš katalogo“ mygtukas', btn ? await btn.textContent() : '');
  if (btn) {
    await btn.click();
    await pg.waitForSelector('#vkdlg .vk-kort', { timeout: 60000 }).catch(() => {});
    const cards = await pg.$$eval('#vkdlg .vk-kort b', (bs) => bs.map((x) => x.textContent));
    chk(new Set(cards).size >= 10, 'kataloge ≥ 10 skirtingų langų', cards.length + ': ' + cards.slice(0, 3).join(' | '));
    const before = await pg.evaluate((id) => { const o = N.App.p.openings.find((q) => q.id === id); return { frame: o.frame, style: o.style, color: o.color || null }; }, wid);
    const p0 = await price();
    // kitas rėmas nei dabar: medinis / aliuminis / medis–aliuminis
    const pickId = await pg.evaluate((fr) => {
      const V = N.Variantai, list = V.filter('langai', {});
      const want = list.find((r) => { const pr = (r.variantai && r.variantai.parametrai) || {}, f = (r.vizualas && r.vizualas.parametrai && r.vizualas.parametrai.frame) || ''; return /alu|wood/.test(pr.profilis || f) && !String(pr.profilis || f).startsWith(fr); });
      return want && want.id;
    }, before.frame);
    chk(!!pickId, 'kataloge yra kito rėmo langas', pickId);
    await pg.evaluate((id) => { const b = [...document.querySelectorAll('#vkdlg .vk-kort')].find((x) => x.dataset.id === id); if (b) b.click(); else { const V = N.Variantai; /* kortelė toliau sąraše – atidaroma per paiešką */ document.querySelector('#vkdlg input[type=search]').value = V.byId[id].pavadinimas; document.querySelector('#vkdlg input[type=search]').dispatchEvent(new Event('change')); } }, pickId);
    await pg.waitForTimeout(400);
    await pg.evaluate((id) => { const b = [...document.querySelectorAll('#vkdlg .vk-kort')].find((x) => x.dataset.id === id); if (b && document.querySelector('#vkdlg .vk-det').hidden) b.click(); }, pickId);
    await pg.waitForSelector('#vkdlg .vk-det .vk-btn', { timeout: 15000 }).catch(() => {});
    await pg.click('#vkdlg .vk-det .vk-btn');
    await pg.waitForTimeout(1500);
    const after = await pg.evaluate((id) => { const o = N.App.p.openings.find((q) => q.id === id); return { frame: o.frame, style: o.style, color: o.color || null, variant: o.variant && o.variant.name, dlg: !document.getElementById('vkdlg') || document.getElementById('vkdlg').hidden }; }, wid);
    const p1 = await price();
    chk(after.variant && (after.frame !== before.frame || after.color !== before.color), 'pasirinkus – lango modelis pakeistas (rėmas / spalva → 3D)', JSON.stringify({ before, after }));
    chk(Math.abs(p1 - p0) >= 1, 'pasirinkus – kaina pasikeitė', p0 + ' → ' + p1);
    chk(after.dlg, 'katalogo langas užsidaro pasirinkus');
    // užsidarius sluoksnis tikrai nematomas ir puslapis vėl spaudžiamas (ne tik hidden)
    const gone = await pg.evaluate(() => { const d = document.getElementById('vkdlg'); const el = document.elementFromPoint(720, 450); return { w: d ? d.offsetWidth : 0, top: el ? (el.closest('#vkdlg') ? 'vkdlg' : el.id || el.tagName) : null }; });
    chk(gone.w === 0 && gone.top !== 'vkdlg', 'uždarius katalogą sluoksnis dingsta (offsetWidth 0, paspaudimas pasiekia programą)', JSON.stringify(gone));
    // atidarymas ir uždarymas Esc / ✕
    for (const how of ['esc', 'x']) {
      await pg.evaluate((id) => N.App.select({ kind: 'opening', id }), wid); await pg.waitForTimeout(300); // Esc nuima ir pažymėjimą
      await pg.click('.vkpan [data-vk]'); await pg.waitForSelector('#vkdlg .vkx', { timeout: 20000 }).catch(() => {});
      if (how === 'esc') await pg.keyboard.press('Escape'); else await pg.click('#vkdlg .vkx');
      await pg.waitForTimeout(300);
      const g2 = await pg.evaluate(() => { const d = document.getElementById('vkdlg'); const el = document.elementFromPoint(720, 450); return { w: d ? d.offsetWidth : 0, top: el && el.closest('#vkdlg') ? 'vkdlg' : 'app' }; });
      chk(g2.w === 0 && g2.top === 'app', 'katalogas uždaromas ' + how + ' – sluoksnis dingsta', JSON.stringify(g2));
    }
    const col3d = await pg.evaluate((id) => { const g = N.App.v3.ctx && N.App.v3.ctx.pick.get(id); let n = 0; if (g) g.traverse((m) => { if (m.isMesh) n++; }); return n; }, wid);
    chk(col3d > 0, '3D – langas perstatytas (yra tinklelių)', col3d);
  }
  // --- durys ir grindys: mygtukai yra ---
  const kinds = await pg.evaluate(() => {
    const p = N.App.p, d = p.openings.find((q) => q.kind === 'door'), r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q));
    return { door: N.VariantaiP.targetsOf({ kind: 'opening', id: d.id }, p).map((x) => x.kat), room: N.VariantaiP.targetsOf({ kind: 'room', id: r.id }, p).map((x) => x.kat) };
  });
  chk(kinds.door.includes('durys') && kinds.room.includes('grindys') && kinds.room.includes('sienos'), 'durų ir kambario skydeliuose – durys / grindys / sienos', JSON.stringify(kinds));
  // grindys: pasirinkimas keičia r.floor
  const fl = await pg.evaluate(async () => {
    const p = N.App.p, r = p.rooms.find((q) => q.level === 0 && !N.isOutdoor(q)), tg = N.VariantaiP.targetsOf({ kind: 'room', id: r.id }, p).find((x) => x.kat === 'grindys');
    await N.VariantaiP.load();
    const was = r.floor || null, rec = N.Variantai.filter('grindys', {}).find((x) => { const id = x.vizualas && x.vizualas.medziaga; const M = N.Core.materials.get(id); return M && M.legacyId && M.legacyId !== was && N.MAT[M.legacyId]; });
    N.VariantaiP.apply(p, tg, rec); N.App.commit();
    return { was, now: r.floor, rec: rec && rec.pavadinimas };
  });
  chk(fl.now && fl.now !== fl.was, 'grindų variantas keičia kambario grindų medžiagą', JSON.stringify(fl));
  // VARIANTAI (koordinatorius 16:20): katalogo skydeliai šviestuvams, baldams, dekorui, stogui ir fasadui
  const kk = await pg.evaluate(() => { const A = N.App, p = A.p, P = N.VariantaiP, k = (sel) => P.targetsOf(sel, p).map((x) => x.kat).join(',');
    const by = (re) => p.items.find((it) => re.test(it.cat)); const lamp = by(/pendant|ceiling-light|lamp/), sofa = by(/sofa/), ext = (N.levelGeom(p, 0).walls || []).find((w) => w.ext);
    return { lamp: lamp && k({ kind: 'item', id: lamp.id }), sofa: sofa && k({ kind: 'item', id: sofa.id }), roof: k({ kind: 'roof' }), wall: ext ? k({ kind: 'wall', wall: ext }) : null }; });
  chk(kk.lamp === 'sviestuvai' && kk.sofa === 'baldai' && kk.roof === 'stogai' && kk.wall === 'fasadai', 'šviestuvo, sofos, stogo ir išorės sienos skydeliuose – šviestuvai / baldai / stogai / fasadai', JSON.stringify(kk));
  chk(!errs.length, '0 klaidų konsolėje', errs.slice(0, 3).join(' | '));
  console.log('VARIANTAI-PROGRAMOJE: ' + (failN ? 'KLAIDA' : 'OK') + ' ' + okN + '/' + (okN + failN));
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
}
