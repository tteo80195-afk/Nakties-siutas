// E12 (P): apsaugos (ribotuvai) – app/js/core/apsaugos.js. Tikrinama: visi šablonai be pranešimų ir be saugiklio pakeitimų;
// kambarys > 150 m² (garažas > 250 m²) ir < 2 m² – švelnus pranešimas su „Pataisyti“, kuris sumažina / ištrina vienu atšaukimo
// žingsniu; penkiakampis ir 9 × 1 m koridorius – be pranešimų; viršutinio aukšto kambarys „ore“ ir kambarys / daiktas už sklypo –
// perkeliami; susikertantis kambarys ištiesinamas; sugadinti duomenys (NaN, < 3 taškai, dubliai) neįsileidžiami; absurdiški
// skaičiai skydelio laukuose neužkabina; 0 klaidų konsolėje.
// Paleidimas: node tests/p-apsaugos.js  (paskutinė eilutė „APSAUGOS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const wait = (ms) => pg.waitForTimeout(ms);

  // 1. šablonai
  const tp = await pg.evaluate(() => {
    const bad = [];
    const ids = (N.TEMPLATES || []).map((t) => t.id);
    ids.forEach((id) => {
      N.App.newFromTemplate(id);
      const iss = N.Apsaugos.check(N.App.p), q = N.clone(N.App.p), n = N.Apsaugos.sanitize(q);
      if (iss.length || n) bad.push(id + ': ' + iss.map((i) => i.code + ' ' + i.msg).join('; ') + (n ? ' sanitize=' + n : ''));
    });
    return { n: ids.length, bad };
  });
  chk(tp.n >= 29 && !tp.bad.length, `Visi ${tp.n} šablonai be apsaugų pranešimų ir saugiklio pakeitimų`, tp.bad.join(' | '));
  // E5: papildomi (informatorių ir generuoti) šablonai – projektas kuriamas be UI, tikrinamos tos pačios ribos
  const tp2 = await pg.evaluate(() => {
    const bad = [], L = N.TplPlus ? N.TplPlus.all() : [];
    L.forEach((t) => {
      try {
        const p = N.normalize(t.build()), iss = N.Apsaugos.check(p), n = N.Apsaugos.sanitize(N.clone(p));
        if (iss.length || n) bad.push(t.id + ': ' + iss.map((i) => i.code + ' ' + i.msg).join('; ') + (n ? ' sanitize=' + n : ''));
      } catch (e) { bad.push(t.id + ' KLAIDA ' + e.message); }
    });
    return { n: L.length, bad };
  });
  chk(!tp2.bad.length, `Papildomi ${tp2.n} šablonai be apsaugų pranešimų`, tp2.bad.length + ': ' + tp2.bad.slice(0, 8).join(' | '));

  // tuščias projektas, didelis sklypas (60 × 60 m), pradžia (0,0)
  await pg.evaluate(() => { N.App.setProject(N.newProject(), true); N.App.showStart(false); Object.assign(N.App.p.site, { x: -1000, y: -1000, w: 6000, d: 6000 }); delete N.App.p.site.poly; N.App.setLevel(0); N.App.commit(); });
  await wait(300);
  const toast = () => pg.evaluate(() => { const t = document.querySelector('#toast'); return { on: t.classList.contains('on'), txt: t.textContent, btn: (t.querySelector('button') || {}).textContent || '' }; });
  const hidden = [];
  const fixClick = async () => { // „Pataisyti“ paspaudžiamas pele, jei jo niekas neuždengia; uždengtas – įrašoma klaida
    await wait(250);
    const r = await pg.evaluate(() => { const b = document.querySelector('#toast button'); if (!b) return null; const c = b.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2, e = document.elementFromPoint(x, y); return { x, y, top: e === b || b.contains(e), what: e ? e.tagName + '#' + e.id + '.' + e.className : '' }; });
    if (r && r.top) await pg.mouse.click(r.x, r.y);
    else { hidden.push(JSON.stringify(r)); await pg.evaluate(() => { const b = document.querySelector('#toast button'); if (b) b.click(); }); }
  };
  const hide = () => pg.evaluate(() => document.querySelector('#toast').classList.remove('on'));
  const add = (pts, type) => pg.evaluate(([pts, type]) => { N.App.roomType = type || 'auto'; N.App.addRoom(pts); N.App.roomType = 'auto'; return N.App.p.rooms[N.App.p.rooms.length - 1].id; }, [pts, type]);
  const area = (id) => pg.evaluate((id) => { const r = N.App.p.rooms.find((x) => x.id === id); return r ? N.G.absArea(r.pts) / 1e4 : null; }, id);
  const R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

  // 2. per didelis kambarys – savininko sprendimas 2026-12-23 (Aruodas 31–36, „įspėjimas vietoj draudimo“; anksčiau kritikas 4 (2) – griežta riba):
  //    162 m² kambarys paliekamas toks, koks nubraižytas, įspėjimas su „Pataisyti“ (padalinti į dalis ≤ 150 m²); vienas atšaukimo žingsnis
  await hide();
  const nU0 = await pg.evaluate(() => N.App.hist.u.length);
  let id = await add(R(0, 0, 1300, 1250), 'living'); await wait(150);
  let t = await toast();
  const a0 = await area(id);
  chk(Math.abs(a0 - 162.5) < 0.5 && t.on && /labai didelis/.test(t.txt), '162 m² kambarys – paliekamas, įspėjimas „labai didelis“', JSON.stringify({ a0, t }));
  chk(await pg.evaluate((n) => N.App.hist.u.length === n + 1, nU0), 'Sukūrimas – vienas atšaukimo žingsnis');
  const nU = await pg.evaluate(() => N.App.hist.u.length);
  await fixClick(); await wait(150);
  const sp = await pg.evaluate(() => N.App.p.rooms.filter((r) => r.level === 0 && r.type === 'living').map((r) => N.G.absArea(r.pts) / 1e4));
  chk(sp.length === 2 && sp.every((x) => x <= 150) && Math.abs(sp[0] + sp[1] - 162.5) < 0.5, '„Padalinti į du“ – du kambariai ≤ 150 m², kartu 162,5 m²', JSON.stringify(sp));
  chk(await pg.evaluate((n) => N.App.hist.u.length === n + 1, nU), 'Padalinimas – vienas atšaukimo žingsnis');
  await pg.evaluate(() => N.App.undo()); await wait(100);
  chk(Math.abs((await area(id)) - a0) < 0.1, 'Atšaukus padalinimą – vėl vienas 162 m² kambarys', await area(id));
  await pg.evaluate(() => { N.App.p.rooms = N.App.p.rooms.filter((r) => r.level !== 0 || r.type !== 'living'); N.App.commit(); });

  // 3. garažas: 200 m² – be pranešimo, 260 m² – paliekamas su įspėjimu (savininkas 2026-12-23)
  await hide();
  id = await add(R(0, 0, 2000, 1000), 'garage'); await wait(150);
  t = await toast();
  chk(!(t.on && /sumažintas|labai didelis/.test(t.txt)) && Math.abs((await area(id)) - 200) < 0.5, 'Garažas 200 m² – be pranešimo (garažo riba 250 m²)', t.txt);
  await pg.evaluate((id) => { N.App.p.rooms = N.App.p.rooms.filter((r) => r.id !== id); N.App.commit(); }, id);
  await hide();
  id = await add(R(0, 0, 2000, 1300), 'garage'); await wait(150);
  t = await toast();
  chk(t.on && /labai didelis/.test(t.txt) && Math.abs((await area(id)) - 260) < 0.5, 'Garažas 260 m² – paliekamas, įspėjimas', t.txt);
  await pg.evaluate((id) => { N.App.p.rooms = N.App.p.rooms.filter((r) => r.id !== id); N.App.commit(); }, id);
  await wait(1200); await hide(); // kitų modulių pranešimai (stogas) praeina

  // 4. per mažas kambarys – ištrinamas (tuščias)
  await hide();
  await pg.evaluate(() => { N.App.p.rooms.push({ id: 'tiny', level: 0, type: 'storage', name: 'Mažylis', pts: [[3000, 0], [3040, 0], [3040, 50], [3000, 50]] }); N.App.commit(); }); // 0,2 m² (savininkas 2026-12-23: sandėliukas / WC nuo 0,25 m²; buvo 0,9 m² < 1 m²)
  await wait(150);
  t = await toast();
  chk(t.on && /labai mažas|per mažas/.test(t.txt), '0,2 m² kambarys – pranešimas', t.txt); // kritika 31 L4: naujas < 2 m² nesukuriamas iškart (su paaiškinimu)
  await fixClick(); await wait(150);
  chk(await pg.evaluate(() => !N.App.p.rooms.some((r) => r.id === 'tiny')), 'Tuščias mažas kambarys ištrintas');

  // 5. laisvos formos: penkiakampis, 9 × 1 m koridorius
  await hide();
  await add([[0, 0], [600, 0], [700, 400], [300, 700], [-100, 400]], 'living'); await wait(150);
  await add(R(0, 700, 900, 100), 'corridor'); await wait(150); // liečiasi su penkiakampiu (atskirtas kambarys – kitas pranešimas)
  t = await toast();
  const isI = await pg.evaluate(() => N.Apsaugos.check(N.App.p).map((i) => i.msg));
  chk(!t.on && !isI.length, 'Penkiakampis ir 9 × 1 m koridorius – be pranešimų', t.txt + ' ' + isI.join(';'));

  // 6. viršutinis aukštas: kambarys „ore“
  await pg.evaluate(() => { N.App.p.levels.push({ idx: 1, height: 270, slab: 30 }); N.sortLevels(N.App.p); N.App.setLevel(1); N.App.commit(); });
  await hide();
  id = await add(R(1500, 1500, 400, 400), 'bedroom'); await wait(150);
  t = await toast();
  chk(t.on && /kabo ore|kabėtų ore/.test(t.txt), 'Antro aukšto kambarys ne virš pirmo – pranešimas', t.txt); // kritika 31 L2: naujas – iškart perkeliamas virš apatinio
  await fixClick(); await wait(200);
  let left = await pg.evaluate((id) => N.Apsaugos.check(N.App.p).filter((i) => i.id === id).map((i) => i.code), id);
  chk(!left.length, '„Pataisyti“ perkelia virš pirmo aukšto', left.join(','));
  await pg.evaluate((id) => { N.App.p.rooms = N.App.p.rooms.filter((r) => r.id !== id); N.App.commit(); }, id); // perkeltas miegamasis – kad kabinetai nebūtų „atskirti“ nuo jo
  await hide();
  await add(R(0, 0, 600, 300), 'office'); await wait(150);
  await add(R(600, 100, 150, 150), 'office'); await wait(150); // ~1 m konsolė už penkiakampio – leidžiama (šalia, ne ant kito kambario)
  t = await toast();
  chk(!t.on, 'Kambarys virš apatinio (ir 1 m konsolė) – be pranešimo', t.txt);
  await pg.evaluate(() => N.App.setLevel(0));

  // 6b. kritikas 4 (3): kambarys atskirtas nuo namo – pranešimas, „Pataisyti“ pritraukia prie namo (plotas nepakinta)
  await hide();
  id = await add(R(2200, 100, 400, 300), 'bedroom'); await wait(150);
  t = await toast();
  chk(t.on && /atskirtas nuo namo/.test(t.txt) && t.btn === 'Pataisyti', 'Atskirtas kambarys – pranešimas su „Pataisyti“', t.txt);
  await fixClick(); await wait(150);
  const ap = await pg.evaluate((id) => { const r = N.App.p.rooms.find((x) => x.id === id); return { left: N.Apsaugos.check(N.App.p).filter((i) => i.id === id).map((i) => i.code), a: N.G.absArea(r.pts) / 1e4, det: N.Apsaugos.detached(N.App.p, r) }; }, id);
  chk(!ap.det && !ap.left.includes('apart') && Math.abs(ap.a - 12) < 0.1, '„Pataisyti“ pritraukia kambarį prie namo (plotas tas pats)', JSON.stringify(ap));
  await pg.evaluate((id) => { N.App.p.rooms = N.App.p.rooms.filter((r) => r.id !== id); N.App.commit(); }, id);

  // 6c. kritikas b5a1 (1): kambarys ant kito kambario – pranešimas, „Pataisyti“ perstumia šalia (nesidengia)
  await hide();
  id = await add(R(100, 100, 300, 300), 'bedroom'); await wait(150);
  t = await toast();
  chk(t.on && /negali persidengti/.test(t.txt) && (t.btn === 'Pataisyti' || /perstumtas šalia/.test(t.txt)), 'Kambarys ant kito kambario – pranešimas su „Pataisyti“ (naujas – perstumiamas iškart)', t.txt); // kritika 31 L6
  await fixClick(); await wait(150);
  const ovx = await pg.evaluate((id) => N.Apsaugos.check(N.App.p).filter((i) => i.id === id).map((i) => i.code), id);
  chk(!ovx.includes('overlap'), '„Pataisyti“ perstumia kambarį šalia – nebesidengia', ovx.join(','));
  await pg.evaluate((id) => { N.App.p.rooms = N.App.p.rooms.filter((r) => r.id !== id); N.App.commit(); }, id);

  // 7. už sklypo: kambarys ir daiktas
  await hide();
  id = await add(R(4500, 0, 800, 500), 'living'); await wait(150); // sklypas iki x = 5000
  t = await toast();
  chk(t.on && /sklypo/.test(t.txt), 'Kambarys už sklypo ribų – pranešimas', t.txt);
  await fixClick(); await wait(150);
  left = await pg.evaluate((id) => N.Apsaugos.check(N.App.p).filter((i) => i.id === id).map((i) => i.code), id);
  chk(!left.length && Math.abs((await area(id)) - 40) < 0.5, 'Kambarys perkeltas į sklypą (plotas nepakito)', left.join(',') + ' ' + (await area(id)));
  await hide();
  await pg.evaluate(() => { N.App.p.items.push({ id: 'itx', level: 0, cat: 'bed180', x: 5050, y: 200, rot: 0 }); N.App.commit(); });
  await wait(150);
  t = await toast();
  chk(t.on && /sklypo/.test(t.txt), 'Daiktas už sklypo – pranešimas', t.txt);
  await fixClick(); await wait(150);
  chk(await pg.evaluate(() => !N.Apsaugos.check(N.App.p).some((i) => i.id === 'itx') && N.App.p.items.some((i) => i.id === 'itx')), 'Daiktas perkeltas į sklypą');

  // 7b. sumažinus / perkėlus sklypą namas atsiduria už jo – „Pataisyti“ perkelia visą namą vienu poslinkiu (formos ir plotai nepakinta)
  await hide(); await wait(250);
  const h0 = await pg.evaluate(() => { const p = N.App.p; Object.assign(p.site, { x: 3000, y: 3000, w: 6000, d: 6000 }); N.App.commit(); return p.rooms.map((r) => Math.round(N.G.absArea(r.pts))).join(','); });
  await wait(150);
  t = await toast();
  chk(t.on && /Namas išeina/.test(t.txt), 'Namas už sklypo – vienas pranešimas apie visą namą', t.txt);
  await fixClick(); await wait(150);
  const h1 = await pg.evaluate(() => ({ a: N.App.p.rooms.map((r) => Math.round(N.G.absArea(r.pts))).join(','), iss: N.Apsaugos.check(N.App.p).filter((i) => i.code === 'site').length }));
  chk(h1.a === h0 && !h1.iss, 'Namas perkeltas į sklypą, plotai nepakito', JSON.stringify(h1));

  // 8. susikertantis kambarys
  await hide(); await wait(250);
  await pg.evaluate(() => { N.App.p.rooms.push({ id: 'bow', level: 0, type: 'room', name: 'Peteliškė', pts: [[0, 2000], [600, 2600], [500, 2000], [0, 2500]] }); N.App.commit(); });
  await wait(150);
  t = await toast();
  chk(t.on && /susikerta/.test(t.txt), 'Susikertantis kambarys – pranešimas', t.txt);
  await fixClick(); await wait(150);
  chk(await pg.evaluate(() => { const r = N.App.p.rooms.find((x) => x.id === 'bow'); return r && !N.Apsaugos.selfCross(r.pts) && N.G.absArea(r.pts) > 10e4; }), 'Forma ištiesinta (be susikirtimų)');

  // 9. saugiklis: sugadinti duomenys
  const san = await pg.evaluate(() => {
    const p = N.App.p, n0 = p.rooms.length;
    p.rooms.push({ id: 'nan', level: 0, type: 'room', pts: [[0, 0], [NaN, 0], [100, 100]] });
    p.rooms.push({ id: 'two', level: 0, type: 'room', pts: [[0, 0], [100, 0]] });
    p.rooms.push({ id: 'dup', level: 0, type: 'room', pts: [[3000, 3000], [3300, 3000], [3300, 3000], [3300, 3300], [3000, 3300], [3000, 3000]] });
    p.rooms.push({ id: 'inf', level: 0, type: 'room', pts: [[0, 0], [Infinity, 0], [1e12, 100], [5, 5]] });
    p.items.push({ id: 'inan', level: 0, cat: 'bed180', x: NaN, y: 0 }, { id: 'iw', level: 0, cat: 'bed180', x: 3100, y: 3100, w: -5, h: Infinity });
    p.levels.find((l) => l.idx === 0).height = NaN;
    N.App.commit();
    const has = (id) => p.rooms.some((r) => r.id === id);
    const dup = p.rooms.find((r) => r.id === 'dup'), iw = p.items.find((i) => i.id === 'iw');
    const nanIn = JSON.stringify(N.App.p, (k, v) => (typeof v === 'number' && !isFinite(v) ? '__NaN__' : v)).includes('__NaN__');
    return { nan: has('nan'), two: has('two'), inf: has('inf'), dup: dup && dup.pts.length, inan: p.items.some((i) => i.id === 'inan'), iw: iw && !('w' in iw) && !('h' in iw), h: p.levels.find((l) => l.idx === 0).height, n: p.rooms.length - n0, nanIn };
  });
  chk(!san.nan && !san.two && !san.inf && san.dup === 4 && !san.inan && san.iw && san.h === 270 && !san.nanIn, 'Saugiklis: NaN / < 3 taškai / Infinity pašalinti, dubliai sutraukti, matmenys atstatyti, NaN projekte nėra', JSON.stringify(san));

  // 10. absurdiški skaičiai skydelio laukuose (kambario plotis / ilgis, aukšto aukštis)
  await pg.evaluate(() => { const r = N.App.p.rooms.find((x) => x.level === 0 && !N.isOutdoor(x) && N.App.rectRoom(x)); N.App.select({ kind: 'room', id: r.id }); N.App.renderPanel(); });
  await wait(200);
  const fields = await pg.evaluate(() => ['#f-rw', '#f-rh', '#f-lh', '#f-ls', '#f-name'].filter((q) => document.querySelector(q)));
  for (const q of fields) for (const v of ['1e309', '-5', 'abc', '', '999999999', '0', 'NaN', '-Infinity', '4,5']) {
    const ok = await pg.evaluate(([q, v]) => { const el = document.querySelector(q); if (!el) return true; el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [q, v]);
    if (!ok) break;
  }
  await wait(200);
  const after = await pg.evaluate(() => { const bad = []; JSON.stringify(N.App.p, (k, v) => { if (typeof v === 'number' && !isFinite(v)) bad.push(k); return v; }); return { bad, iss: N.Apsaugos.check(N.App.p).filter((i) => i.code === 'big').length }; });
  chk(fields.length >= 2 && !after.bad.length, `Absurdiški skaičiai ${fields.length} laukuose – projektas be NaN / Infinity`, JSON.stringify(after) + ' ' + fields.join(','));

  chk(!hidden.length, 'Mygtukas „Pataisyti“ niekada neuždengtas', hidden.join(' | '));
  chk(!errs.length, '0 klaidų konsolėje', errs.slice(0, 5).join(' | '));
  console.log(`APSAUGOS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
