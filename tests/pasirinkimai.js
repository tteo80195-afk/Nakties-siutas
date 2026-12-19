// GRK-11 kliento pasirinkimai (agentas F): „pasirinkti iki“ = etapo pradžia iš simuliacijos − tiekimo laikas iš data/ (atsinaujina keičiant
// grafiką), patvirtinimas vardu ir data (užrakinama, sukuriama versija), pakeitimas po patvirtinimo → pakeitimų nurodymas su kainos skirtumu,
// PDF „Pasirinkimų aktas“ (nuotraukos / spalvos, kodai, kainos, parašų vietos).
// Naudojimas: node tests/pasirinkimai.js   (serveris listen(0); pdftotext – PDF tekstui)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); });
let ok = 0, bad = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m); } };

(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push(m.text()); });
  await pg.goto(`http://localhost:${srv.address().port}/`, { timeout: 90000 });
  await pg.waitForSelector('[data-tpl]', { state: 'attached', timeout: 90000 });
  await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await pg.evaluate(() => document.querySelector('[data-tpl="seimos-100"]').click());
  await pg.waitForFunction(() => N.App.p && document.getElementById('start').hidden, null, { timeout: 60000 });

  console.log('1. Pasirinkimai ir terminai');
  const t1 = await pg.evaluate(() => {
    const A = N.App, S = N.Schedule, sl = N.Selections.slots(A);
    const M = A.simModel(A.simStartDate()), byKey = {}; M.plan.stages.forEach((s) => { byKey[s.key] = s; });
    const sys = M.ctx.system, bad = [];
    sl.forEach((s) => {
      const c = N.SELECTIONS_DATA.categories.find((x) => x.id === s.cat), st = byKey[c.stages[sys]];
      const exp = S.wdDate(M.plan.startDate, Math.max(0, Math.round(st.start - c.leadWorkdays))).getTime();
      if (s.deadline !== exp) bad.push(s.key);
    });
    const cats = [...new Set(sl.map((s) => s.cat))];
    return { n: sl.length, cats, bad, sample: sl.filter((s) => ['langai', 'fasadas'].includes(s.cat)).map((s) => [s.cat, new Date(s.deadline).toISOString().slice(0, 10), new Date(s.stageStart).toISOString().slice(0, 10), s.lead]) };
  });
  chk(['grindys', 'plyteles', 'santechnika', 'langai', 'durys', 'fasadas'].every((c) => t1.cats.includes(c)), `${t1.n} pasirinkimai, kategorijos: ${t1.cats.join(', ')}`);
  chk(!t1.bad.length, `terminas = etapo pradžia − tiekimo laikas visiems (${t1.sample.map((x) => `${x[0]} ${x[1]} = ${x[2]} − ${x[3]} d. d.`).join('; ')})`);
  // grafikui pasikeitus (kitas pradžios mėnuo ir žiemos priemonės) terminai atsinaujina
  const t2 = await pg.evaluate(() => {
    const A = N.App, d0 = N.Selections.slots(A).find((s) => s.cat === 'fasadas').deadline;
    A.simMon = 6; A.simOptsSave(); // birželio pradžia (gruodžio ir kovo pradžios abi laukia šilumos iki balandžio)
    const d1 = N.Selections.slots(A).find((s) => s.cat === 'fasadas').deadline;
    A.simMon = 0; const o = A.simOpts(); o.mit = Object.assign({}, o.mit, { winter: true }); A.simOptsSave(); // vėl gruodis, bet su žiemos priemonėmis
    const d2 = N.Selections.slots(A).find((s) => s.cat === 'fasadas').deadline;
    o.mit = Object.assign({}, o.mit, { winter: false }); A.simMon = 0; A.simOptsSave();
    return { d0, d1, d2 };
  });
  chk(t2.d1 !== t2.d0 && t2.d2 < t2.d0, `grafikui pasikeitus terminas atsinaujina (gruodis → birželis → gruodis su žiemos priemonėmis): ${[t2.d0, t2.d1, t2.d2].map((d) => new Date(d).toISOString().slice(0, 10)).join(' → ')}`);

  console.log('2. Patvirtinimas, užrakinimas, versija');
  await pg.click('#steps li[data-step="cost"]'); await pg.waitForTimeout(800);
  await pg.click('#pb [data-grk="sel"]'); await pg.waitForSelector('#dlgf .grk-t');
  const k1 = await pg.evaluate(() => { const r = [...document.querySelectorAll('#dlgf [data-grksel]')]; return [r[0].dataset.grksel, r.find((x) => x.dataset.grksel === 'langai').dataset.grksel]; });
  for (const k of k1) await pg.check(`#dlgf [data-grksel="${k}"]`);
  await pg.fill('#grk-who', 'Jonas Jonaitis');
  await pg.click('#dlgf [data-grk="confirm"]'); await pg.waitForTimeout(800);
  const c1 = await pg.evaluate(async (k1) => {
    const A = N.App, st = A.p.selections.items;
    const locks = [...document.querySelectorAll('#dlgf .grk-lock')].map((x) => x.textContent);
    const vers = (await N.Store.listVersions(A.p.id)).map((v) => v.label);
    return { by: k1.map((k) => st[k] && st[k].by), at: k1.map((k) => st[k] && st[k].at), locks, vers, left: document.querySelectorAll('#dlgf [data-grksel]').length };
  }, k1);
  chk(c1.by.every((x) => x === 'Jonas Jonaitis') && c1.at.every((x) => x > 0) && c1.locks.length === 2 && c1.locks.every((x) => /Jonas Jonaitis/.test(x)), `patvirtinta vardu ir data, užrakinta: ${c1.locks.join(' | ')}`);
  chk(c1.vers.some((v) => /Pasirinkimai patvirtinti \(2\) – Jonas Jonaitis/.test(v)), `sukurta versija: ${c1.vers.find((v) => /Pasirinkimai/.test(v))}`);
  await pg.click('#dlgf [value="no"]'); await pg.waitForTimeout(300);

  console.log('3. Pakeitimas po patvirtinimo → pakeitimų nurodymas');
  const ch = await pg.evaluate((key) => {
    const A = N.App, rid = key.split('|')[1], r = A.p.rooms.find((x) => x.id === rid);
    const before = N.Selections.slots(A).find((s) => s.key === key);
    let toast = ''; const ot = A.toast.bind(A); A.toast = (m, ...x) => { toast = m; return ot(m, ...x); };
    const alt = Object.keys(N.MAT).find((id) => N.MAT[id].group === 'floor' && N.MAT[id].price && N.MAT[id].price !== before.code && id !== before.choice && N.MAT[id].tex !== before.choice);
    r.floor = alt; A.commit();
    const after = N.Selections.slots(A).find((s) => s.key === key);
    const co = A.p.selections.changes.slice(-1)[0];
    // be pakeitimo – naujo nurodymo nėra
    A.commit();
    const n2 = A.p.selections.changes.length;
    return { toast, co, before: Math.round(before.total), after: Math.round(after.total), alt, n2 };
  }, k1[0]);
  chk(ch.co && ch.co.n === 1 && ch.co.diff === ch.after - ch.before && /pakeitimų nurodymas Nr. 1/.test(ch.toast), `pakeitimų nurodymas Nr. ${ch.co && ch.co.n}: ${ch.co && ch.co.fromLabel} → ${ch.co && ch.co.toLabel}, ${ch.co && (ch.co.diff >= 0 ? '+' : '')}${ch.co && ch.co.diff} T (${ch.before} → ${ch.after})`);
  chk(ch.n2 === 1, 'kitas išsaugojimas be pakeitimo naujo nurodymo nesukuria');
  // nepatvirtinto pasirinkimo pakeitimas – nurodymo nėra
  const free = await pg.evaluate((keys) => {
    const A = N.App, s = N.Selections.slots(A).find((x) => x.cat === 'grindys' && !keys.includes(x.key));
    const r = A.p.rooms.find((x) => x.id === s.key.split('|')[1]);
    r.floor = Object.keys(N.MAT).find((id) => N.MAT[id].group === 'floor' && N.MAT[id].price && id !== s.choice);
    A.commit();
    return A.p.selections.changes.length;
  }, k1);
  chk(free === 1, 'nepatvirtinto pasirinkimo pakeitimas pakeitimų nurodymo nesukuria');

  console.log('4. PDF „Pasirinkimų aktas“');
  const pdf = await pg.evaluate(async () => {
    const bl = await N.Selections.pdf(N.App);
    const buf = new Uint8Array(await bl.arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 65536) s += String.fromCharCode.apply(null, buf.subarray(i, i + 65536));
    return { b64: btoa(s), images: (s.match(/\/Subtype \/Image/g) || []).length, kb: Math.round(buf.length / 1024) };
  });
  const f = path.join(os.tmpdir(), 'pasirinkimu-aktas.pdf');
  fs.writeFileSync(f, Buffer.from(pdf.b64, 'base64'));
  let txt = '';
  try { txt = execSync(`pdftotext -layout "${f}" -`).toString(); execSync(`pdftoppm -png -r 50 -f 1 -l 1 "${f}" "${path.join(ROOT, 'docs/reports/pasirinkimu-aktas')}"`); } catch (e) { txt = ''; }
  chk(/Pasirinkimų aktas/.test(txt) && /GRI-0\d/.test(txt) && /Jonas Jonaitis/.test(txt) && /Pakeitimų nurodymai/.test(txt) && /Užsakovas \(vardas, pavardė, parašas, data\)/.test(txt) && /Rangovas/.test(txt), `PDF: antraštė, kodai, kainos, patvirtinimas, pakeitimų nurodymai, parašų vietos (${pdf.kb} KB)`);
  chk(pdf.images >= 1, `PDF nuotraukos: santechnikos 3D miniatiūros ${pdf.images}, medžiagoms – spalvų pavyzdžiai`);
  chk(!errs.length, 'konsolėje klaidų nėra ' + errs.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(ROOT, 'docs/reports/pasirinkimai.json'), JSON.stringify({ t1, t2, c1, ch }, null, 1));
  await b.close(); srv.close();
  console.log(`PASIRINKIMAI: ${ok}/${ok + bad} patikrų OK${bad ? ' – YRA KLAIDŲ' : ''}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(2); });
