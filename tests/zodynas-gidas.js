/* Žodynas (86 terminai) ir pirmo paleidimo gidas (10 žingsnių).
   Tikrina:
   – N.GLOSSARY: 86 terminai, unikalūs ID, apibrėžimų skaičiai iš kodo konstantų ({c1}, {c2}, {n50}, {vat});
   – kiekvienam terminui „?“ ženklas pirmoje jo „Kur rodoma“ skiltyje (atidaroma tikra skiltis, skaičiuojami ženklai);
   – paaiškinimas užvedus pelę ir sufokusavus klaviatūra;
   – „Pagalba“ → „Žodynas“: paieška be lietuviškų raidžių („uzstatymo“ → „Užstatymo …“);
   – gidas tik klaviatūra: Enter – toliau, kiekvienas žingsnis pats atidaro savo skiltį, 4–6 žingsniuose
     „Toliau“ neaktyvus iki veiksmo, „Parodyk už mane“ veiksmą atlieka; aria-live; Esc – praleisti; „Nebeberodyti“ išsaugoma;
   – konsolės klaidų nėra.
   Paleidimas: node tests/zodynas-gidas.js  (OUT=katalogas – nuotraukos; numatyta /tmp/zodynas-gidas) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const OUT = process.env.OUT || '/tmp/zodynas-gidas';
fs.mkdirSync(OUT, { recursive: true });
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(PORT, () => { PORT = srv.address().port; });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload();
  await pg.waitForTimeout(1500);
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const W = (ms) => pg.waitForTimeout(ms);

  /* ---------- 1. Duomenys ---------- */
  const D = await pg.evaluate(() => {
    const G = N.GLOSSARY, E = N.STR_ENERGY;
    const ids = new Set(G.map((g) => g.id));
    const defs = G.map((g) => N.Glossary.def(g));
    return {
      n: G.length, uniq: ids.size, seq: G.every((g, i) => g.id === 'G' + String(i + 1).padStart(2, '0')),
      full: G.every((g) => g.term && g.def && Array.isArray(g.where)), unresolved: defs.filter((d) => /\{\w+\}/.test(d)).length,
      c1: defs[59].includes(N.fmtN(E.C1['A++'], 2)) && defs[59].includes(N.fmtN(E.C2['A++'], 2)), n50: defs[60].includes(N.fmtN(E.n50['A++'], 1)),
      vat: defs[77].includes(Math.round(N.VAT_RATE * 100) + ' %'), noWhere: G.filter((g) => !g.where.length).map((g) => g.id + ' ' + g.term),
      secs: Object.keys(N.Glossary.SECTIONS), badWhere: G.flatMap((g) => g.where.filter((w) => !N.Glossary.SECTIONS[w]).map((w) => g.id + ':' + w)),
    };
  });
  ok(D.n === 86 && D.uniq === 86 && D.seq && D.full, `žodyne ${D.n} terminai (G01–G86), visi su terminu, apibrėžimu ir vieta`);
  ok(D.unresolved === 0 && D.c1 && D.n50 && D.vat, 'skaičiai apibrėžimuose iš kodo: C1/C2 ir n50 – N.STR_ENERGY, PVM – N.VAT_RATE');
  ok(!D.badWhere.length, `„Kur rodoma“ – tik tikros skiltys (${D.secs.length})` + (D.badWhere.length ? ': ' + D.badWhere.join(', ') : ''));
  console.log('     be vietos sąsajoje: ' + (D.noWhere.join('; ') || '–'));

  /* ---------- 2. „?“ ženklai kiekvienoje skiltyje ---------- */
  console.log('— „?“ ženklai pagal skiltis');
  await pg.evaluate(() => { const A = N.App; const t = N.TEMPLATES.find((x) => x.id === 'dviaukstis-180'); A.setProject(N.normalize(t.build()), true); A.showStart(false); });
  const per = {}, missing = [];
  for (const k of D.secs) {
    await pg.evaluate((k) => { const d = document.querySelector('#dlg'); if (d.open) d.close(); const w = document.querySelector('#drw'); if (w && !w.hidden && N.DrawingsUI.close) N.DrawingsUI.close(); N.Glossary.SECTIONS[k].open(); }, k);
    await W(900);
    const r = await pg.evaluate((k) => {
      const conts = N.Glossary.SECTIONS[k].find();
      const ids = N.GLOSSARY.filter((g) => g.where[0] === k).map((g) => g.id);
      const cnt = Object.fromEntries(ids.map((id) => [id, conts.reduce((s, c) => s + c.querySelectorAll(`.gq[data-g="${id}"]`).length, 0)]));
      const inline = conts.reduce((s, c) => s + [...c.querySelectorAll('.gq')].filter((b) => !b.closest('.gterms')).length, 0);
      return { ids, cnt, inline, all: conts.reduce((s, c) => s + c.querySelectorAll('.gq').length, 0) };
    }, k);
    per[k] = r;
    r.ids.filter((id) => !r.cnt[id]).forEach((id) => missing.push(k + ' ' + id));
    console.log(`     ${k}: ${r.ids.filter((id) => r.cnt[id]).length}/${r.ids.length} terminų, „?“ iš viso ${r.all} (prie antraščių ir užrašų ${r.inline})`);
    if (/Sklypas$|Normos|PDF/.test(k)) await pg.screenshot({ path: path.join(OUT, 'zenklai-' + k.split(' › ').pop().replace(/[^\p{L}\d]+/gu, '-') + '.png') });
  }
  const covered = Object.values(per).reduce((s, r) => s + r.ids.filter((id) => r.cnt[id]).length, 0);
  ok(!missing.length && covered === 86 - D.noWhere.length, `„?“ yra prie ${covered} iš ${86 - D.noWhere.length} terminų, kurių skiltis yra sąsajoje` + (missing.length ? ' – trūksta: ' + missing.join(', ') : ''));
  fs.writeFileSync(path.join(OUT, 'zenklai.json'), JSON.stringify(per, null, 1));

  /* ---------- 3. Paaiškinimas ---------- */
  await pg.evaluate(() => { const d = document.querySelector('#dlg'); if (d.open) d.close(); const w = document.querySelector('#drw'); if (w && !w.hidden) N.DrawingsUI.close(); N.Glossary.SECTIONS['Išorė ir aplinka › Sklypas'].open(); });
  await W(700);
  const q = await pg.$('#pb .gq[data-g="G01"]');
  await q.scrollIntoViewIfNeeded(); await q.hover(); await W(150);
  const tipH = await pg.evaluate(() => { const t = document.querySelector('#gtip'); return t && !t.hidden ? t.textContent : ''; });
  ok(/Sklypas/.test(tipH) && /Registrų centre/.test(tipH), 'užvedus pelę ant „?“ – paaiškinimas: „' + tipH.slice(0, 60) + '…“');
  await pg.mouse.move(5, 5); await W(100);
  await pg.evaluate(() => document.querySelector('#pb .gq[data-g="G04"]').focus());
  const tipF = await pg.evaluate(() => { const t = document.querySelector('#gtip'); return t && !t.hidden ? t.textContent : ''; });
  ok(/Užstatymo tankis/.test(tipF), 'sufokusavus „?“ klaviatūra – paaiškinimas rodomas');
  const aria = await pg.$eval('#pb .gq[data-g="G04"]', (e) => [e.getAttribute('aria-label'), e.getAttribute('aria-describedby'), e.textContent]);
  ok(/Užstatymo tankis/.test(aria[0]) && aria[1] === 'gtip' && aria[2] === '', '„?“ – mygtukas su aria-label, aria-describedby, be teksto (antraštės tekstas nesikeičia)');

  /* ---------- 4. Žodynas ir paieška ---------- */
  await pg.evaluate(() => document.activeElement && document.activeElement.blur());
  await pg.keyboard.press('Shift+Slash'); // „?“ – Pagalba
  await W(300);
  const helpOk = await pg.$('#dlg[open] [data-help="gloss"]');
  ok(!!helpOk, '„?“ klavišas atidaro „Pagalba“ su „Žodynas“ ir „Pirmo paleidimo gidas“');
  await pg.focus('#dlg [data-help="gloss"]'); await pg.keyboard.press('Enter'); await W(300);
  const all = await pg.$$eval('#gdlg .gi', (x) => x.length);
  ok(all === 86, `žodyno lange ${all} terminai`);
  const search = async (s) => { await pg.fill('#gq', s); await W(120); return pg.$$eval('#gdlg .gi dt', (x) => x.map((e) => e.textContent)); };
  const s1 = await search('uzstatymo');
  ok(s1.includes('Užstatymo tankis') && s1.includes('Užstatymo intensyvumas') && s1.includes('Užstatymo plotas'), '„uzstatymo“ randa: ' + s1.join(', '));
  const s2 = await search('silumos siurblys');
  ok(s2.includes('Šilumos siurblys'), '„silumos siurblys“ randa: ' + s2.join(', '));
  const s3 = await search('ZIEMOS');
  ok(s3.includes('Žiemos priemonės'), '„ZIEMOS“ randa: ' + s3.join(', '));
  const s4 = await search('qqqzz');
  ok(!s4.length && (await pg.$('#gdlg .gn')), 'nieko neradus – pranešimas');
  await search('uzstatymo');
  await pg.screenshot({ path: path.join(OUT, 'zodynas.png') });
  await pg.keyboard.press('Escape'); await W(200);
  ok(!(await pg.evaluate(() => document.querySelector('#gdlg').open)), 'Esc uždaro žodyną');

  /* ---------- 5. Gidas tik klaviatūra ---------- */
  console.log('— pirmo paleidimo gidas (tik klaviatūra)');
  const ctx2 = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errs.push('PAGEERR(gidas): ' + e.message));
  p2.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated/.test(m.text())) errs.push('gidas: ' + m.text()); });
  await p2.goto(`http://localhost:${PORT}/`); await p2.evaluate(() => localStorage.clear()); await p2.reload(); await p2.waitForTimeout(1500);
  const press = async (k, ms = 500) => { await p2.keyboard.press(k); await p2.waitForTimeout(ms); };
  // Tab iki pasiūlymo „Pradėti“ pradžios ekrane
  let tabs = 0;
  while (tabs < 80 && !(await p2.evaluate(() => document.activeElement && document.activeElement.matches('[data-msgo="start"]')))) { await p2.keyboard.press('Tab'); tabs++; }
  ok(tabs < 80, `pasiūlymas „Pradėti“ pasiekiamas Tab klavišu (${tabs} kartai)`);
  await press('Enter', 900);
  const G = () => p2.evaluate(() => {
    const A = N.App, st = N.Mission.state(), c = document.querySelector('#mission'), m = document.querySelector('#menu');
    const live = c && c.querySelector('[aria-live="polite"]');
    const ok = c && c.querySelector('[data-ms="ok"]');
    return { i: st ? st.i : null, id: st && N.Mission.STEPS[st.i] ? N.Mission.STEPS[st.i].id : null, on: !!(st && st.on), step: A.step, tab: A.extTab, norms: !!A.normsOpen, tool: A.plan && A.plan.tool,
      start: !document.querySelector('#start').hidden, tpl: !!document.querySelector('#st-tpl') && !document.querySelector('#start').hidden, menu: !!(m && !m.hidden), rt: !!document.querySelector('#pb .rt'),
      live: !!(live && live.querySelector('h3') && live.querySelector('p')), title: live ? live.querySelector('h3').textContent : '', okDis: ok ? ok.disabled : null,
      focus: document.activeElement ? (document.activeElement.dataset.ms || document.activeElement.id || document.activeElement.tagName) : null,
      demo: !!(c && c.querySelector('[data-ms="demo"]')), rooms: A.p ? A.p.rooms.filter((r) => !N.isOutdoor(r)).length : 0, ops: A.p ? A.p.openings.length : 0, sel: A.sel && A.sel.kind };
  });
  const OPEN = {
    welcome: (g) => g.on,
    start: (g) => g.tpl,
    site: (g) => g.step === 'ext' && g.tab === 'site' && !g.start,
    walls: (g) => g.step === 'plan' && g.tool === 'room',
    rooms: (g) => g.step === 'plan' && g.tool === 'select',
    openings: (g) => g.step === 'plan' && g.tool === 'window',
    roof: (g) => g.step === 'ext' && g.tab === 'roof' && g.rt,
    warnings: (g) => g.step === 'cost' && g.norms,
    price: (g) => g.step === 'cost' && !g.norms,
    pdf: (g) => g.menu,
  };
  const rows = [];
  let live = true;
  // laukiama būsenos (kompiuteris gali būti apkrautas): iki 8 s
  const until = async (pred) => { let g = await G(); for (let n = 0; n < 40 && !pred(g); n++) { await p2.waitForTimeout(200); g = await G(); } return g; };
  for (let k = 0; k < 10; k++) {
    let g = await until((x) => x.i !== k - 1 || x.i == null);
    g = await until((x) => x.i !== k || (OPEN[x.id] && OPEN[x.id](x) && x.focus !== 'BODY'));
    live = live && g.live;
    const row = { k: k + 1, id: g.id, title: g.title, opened: !!(OPEN[g.id] && OPEN[g.id](g)), focus: g.focus };
    if (g.i !== k) { rows.push(Object.assign(row, { err: `žingsnis ${g.i}, laukta ${k}` })); break; }
    if (k === 0) await p2.screenshot({ path: path.join(OUT, 'gidas-1.png') });
    if (g.id === 'start') { // pasirinkimas: „Tuščias lapas“ (fokusas – ant jo)
      row.wait = g.okDis === true;
      await press('Enter', 200);
    } else if (['walls', 'rooms', 'openings'].includes(g.id)) {
      row.wait = g.okDis === true && g.focus === 'demo';
      const before = { rooms: g.rooms, ops: g.ops };
      await press('Enter', 200); // „Parodyk už mane“
      const g2 = await until((x) => x.okDis === false && x.focus === 'ok');
      row.demo = g.id === 'walls' ? g2.rooms > before.rooms : g.id === 'rooms' ? g2.sel === 'room' : g2.ops > before.ops;
      row.enabled = g2.okDis === false && g2.focus === 'ok';
      if (g.id === 'walls') await p2.screenshot({ path: path.join(OUT, 'gidas-4-parodyk.png') });
      await press('Enter', 200);
    } else {
      if (g.id === 'roof') await p2.screenshot({ path: path.join(OUT, 'gidas-7.png') });
      await press('Enter', 200);
    }
    rows.push(row);
  }
  await until((x) => x.i == null || x.i >= 10);
  rows.forEach((r) => console.log(`     ${r.k}. ${r.id} „${r.title}“ – skiltis atidaryta: ${r.opened ? "taip" : "NE"} [${r.focus}]${r.wait != null ? `, laukia veiksmo: ${r.wait ? 'taip' : 'NE'}` : ''}${r.demo != null ? `, „Parodyk už mane“: ${r.demo ? 'atliko' : 'NE'}, „Toliau“ aktyvus: ${r.enabled ? 'taip' : 'NE'}` : ''}${r.err ? ' – ' + r.err : ''}`));
  ok(rows.length === 10 && rows.every((r) => r.opened && !r.err), 'kiekvienas iš 10 žingsnių pats atidarė savo skiltį');
  const dm = rows.filter((r) => r.demo != null);
  ok(dm.length === 3 && dm.every((r) => r.wait && r.demo && r.enabled), '4–6 žingsniai laukia veiksmo, „Parodyk už mane“ jį atlieka, tada „Toliau“ aktyvus');
  const fin = await p2.evaluate(() => { const s = N.Mission.state(); return { fin: !!(s && s.finished), card: (document.querySelector('#mission') || {}).innerText || '' }; });
  ok(fin.fin && /paruoštas/.test(fin.card), 'gidas baigtas tik klaviatūra (Enter)');
  ok(live, 'žingsnio antraštė ir tekstas – aria-live="polite" srityje');
  await p2.screenshot({ path: path.join(OUT, 'gidas-pabaiga.png') });
  await press('Enter', 300);
  ok(!(await p2.$('#mission')), 'Enter paskutinėje kortelėje ją uždaro');

  // Esc ir „Nebeberodyti“: iš naujo per „Pagalba“, pažymima varnelė, Esc
  await p2.evaluate(() => document.activeElement && document.activeElement.blur());
  await press('Shift+Slash', 300);
  await p2.focus('#dlg [data-help="guide"]'); await press('Enter', 900);
  const r1 = await G();
  ok(r1.on && r1.i === 0, 'gidas paleidžiamas iš naujo meniu „Pagalba“');
  await press('Tab', 100);
  let t2 = 0;
  while (t2 < 12 && !(await p2.evaluate(() => document.activeElement && document.activeElement.id === 'ms-off'))) { await press('Tab', 50); t2++; }
  await press('Space', 200);
  await press('Escape', 400);
  const off = await p2.evaluate(() => ({ card: !!document.querySelector('#mission'), st: N.Mission.state(), off: localStorage.getItem('nk-mission-off') }));
  ok(!off.card && !off.st && off.off === '1', 'Esc – gidas praleistas, „Nebeberodyti“ išsaugota (nk-mission-off)');
  await p2.reload(); await p2.waitForTimeout(1500);
  const offer = await p2.evaluate(() => !!document.querySelector('#start .ms-offer'));
  ok(!offer, 'po perkrovimo pasiūlymas pradžios ekrane nebe rodomas');
  await p2.evaluate(() => N.Mission.rerun()); await p2.waitForTimeout(500);
  const rr = await p2.evaluate(() => ({ on: !!(N.Mission.state() && N.Mission.state().on), off: localStorage.getItem('nk-mission-off') }));
  ok(rr.on && rr.off === null, 'paleidus iš „Pagalba“ žymė „Nebeberodyti“ panaikinama');

  // EN: žodynas, gido ir virtuvės tekstai i18n-en.js
  const ctx3 = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p3 = await ctx3.newPage();
  p3.on('pageerror', (e) => errs.push('PAGEERR(en): ' + e.message));
  await p3.goto(`http://localhost:${PORT}/`, { timeout: 90000 }); await p3.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-lang', 'en'); }); await p3.reload({ timeout: 90000 }); await p3.waitForTimeout(1500);
  const en = await p3.evaluate(() => {
    const d = N.I18N.en, miss = [];
    N.GLOSSARY.forEach((g) => { if (!d[g.term]) miss.push(g.id + ' term'); if (!d[g.def]) miss.push(g.id + ' def'); });
    N.Mission.STEPS.forEach((s) => { if (!d[s.title]) miss.push(s.id + ' title'); if (!d[s.text]) miss.push(s.id + ' text'); });
    ['Virtuvės planuotojas', 'Suplanuoti virtuvę', 'Darbo trikampis: trūksta {x}.', 'Parodyk už mane', 'Praleisti gidą', 'Toliau'].forEach((k) => { if (!d[k]) miss.push(k); });
    N.Glossary.open('uzstat');
    const first = [...document.querySelectorAll('#gdlg .gi dt')].map((e) => e.textContent);
    return { miss, first, def60: N.Glossary.def(N.GLOSSARY[59]) };
  });
  ok(!en.miss.length && en.first.length >= 3 && /C1 < 0\.30|C1 < 0,30/.test(en.def60) && /requires/.test(en.def60), `EN: visi 86 terminai, apibrėžimai, 10 gido žingsnių ir virtuvės tekstai išversti; paieška „uzstat“ EN režime: ${en.first.join(', ')}` + (en.miss.length ? ' – trūksta: ' + en.miss.slice(0, 6).join(', ') : ''));
  await p3.screenshot({ path: path.join(OUT, 'zodynas-en.png') });

  ok(errs.length === 0, 'konsolės klaidų: ' + errs.length + (errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(OUT, 'gidas.json'), JSON.stringify(rows, null, 1));
  await b.close(); srv.close();
  console.log(fails.length ? `ŽODYNAS IR GIDAS: ${fails.length} KLAIDOS` : 'ŽODYNAS IR GIDAS: OK (86 terminai, 10 žingsnių)');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
