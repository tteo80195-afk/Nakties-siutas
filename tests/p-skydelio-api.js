// E1 (P, KELIONE 6): daikto skydelio API N.ItemPanel – sritis registruoja savo skydelio dalį P failų neredaguodama.
// Tikrinama: dalis rodoma dukart paspaudus daiktą (po antraštės ir „Padėtis ir matmenys“), laukai gauna data-ip ir įvykiai
// keliauja tik tos dalies onInput / onClick, N.App.commit() – vienas atšaukimo žingsnis, klaida vienoje dalyje rodoma pastaba,
// o likęs skydelis veikia; stogo pažymėjimas { kind: 'roof', id } rodo antraštę ir dalis.
// Paleidimas: node tests/p-skydelio-api.js  (paskutinė eilutė „SKYDELIO API: OK n/n“)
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
  // tyčinės klaidos testo dalyse (console.error „ItemPanel …“) – laukiamos
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource|ItemPanel test-/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.newFromTemplate('seimos-100'); });
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { N.App.setTool('select'); N.App.plan.fit(); });
  await pg.waitForTimeout(400);
  const wait = (ms) => pg.waitForTimeout(ms);

  chk(await pg.evaluate(() => !!(N.ItemPanel && N.ItemPanel.register && N.ItemPanel.refresh && N.ItemPanel.list)), 'N.ItemPanel: register / refresh / list yra');

  // ---------- registracija: geroji dalis, klaidinga dalis, kambario dalis ----------
  await pg.evaluate(() => {
    window.__ip = { inp: 0, clk: 0, live: 0, seen: [] };
    const esc = N.esc;
    N.ItemPanel.register('test-a', {
      kinds: ['item'], order: 20, title: 'Bandomoji dalis',
      render(sel, p, D) { const it = p.items.find((q) => q.id === sel.id); window.__ip.seen.push(!!D); return `<label class="f">Pastaba<input id="tst-note" type="text" value="${esc(it.tstNote || '')}"></label><button class="btn" id="tst-btn">Pažymėti</button>`; },
      onInput(e, sel, p) { if (e.type === 'input') window.__ip.live++; if (e.target.id !== 'tst-note') return false; window.__ip.inp++; const it = p.items.find((q) => q.id === sel.id); it.tstNote = e.target.value; N.App.commit(); return true; },
      onClick(e, sel, p) { if (!e.target.closest('#tst-btn')) return false; window.__ip.clk++; const it = p.items.find((q) => q.id === sel.id); it.tstMark = (it.tstMark || 0) + 1; N.App.commit(); return true; },
      quote(sel, p, patch) { return { delta: patch && patch.x ? 120 : 0 }; },
    });
    N.ItemPanel.register('test-bad', { kinds: ['item'], order: 10, title: 'Sugedusi dalis', render() { throw new Error('tyčinė klaida'); } });
    N.ItemPanel.register('test-room', { kinds: ['room'], title: 'Kambario dalis', render: () => '<p id="tst-room">kambarys</p>' });
    N.ItemPanel.register('test-roof', { kinds: ['roof'], title: 'Stogo dalis', render: (sel) => `<p id="tst-roof">${sel.id}</p>` });
  });
  const L = await pg.evaluate(() => N.ItemPanel.list().filter((x) => /^test-/.test(x.id)).map((x) => x.id + ':' + x.order).join(',')); // E3: P pačios dalys (p-nuovaza, p-slaptas) – ne šio testo
  chk(L === 'test-bad:10,test-a:20,test-roof:100,test-room:100', 'list() – dalys pagal order, tada id', L);

  // ---------- 2D: dukart paspaudus baldą ----------
  const f = await pg.evaluate(() => {
    const A = N.App, pl = A.plan, r = pl.svg.getBoundingClientRect();
    const S = (x, y) => [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s];
    const its = A.p.items.filter((it) => it.level === A.level && N.ITEMS[it.cat] && !N.ITEMS[it.cat].wall && !N.ITEMS[it.cat].outdoor && N.itemDims(it).w >= 60);
    its.sort((a, b) => { const da = N.itemDims(a), db = N.itemDims(b); return db.w * db.d - da.w * da.d; });
    for (const it of its) {
      const [x, y] = S(it.x, it.y);
      const el = document.elementFromPoint(x, y), k = el && el.closest && el.closest('[data-k]');
      if (k && k.dataset.k === 'i' && k.dataset.id === it.id) return { id: it.id, x, y };
    }
    return null;
  });
  chk(!!f, '2D: rastas baldas plane');
  if (!f) { await b.close(); srv.close(); process.exit(1); }
  await wait(700); await pg.mouse.dblclick(f.x, f.y); await wait(500);
  const P = () => pg.evaluate(() => {
    const pb = document.querySelector('#pb'), kids = [...pb.children];
    const iUi = kids.findIndex((x) => x.classList.contains('ui-item')), iA = kids.findIndex((x) => x.dataset && x.dataset.ip === 'test-a'), iB = kids.findIndex((x) => x.dataset && x.dataset.ip === 'test-bad');
    return { sel: N.App.sel && N.App.sel.kind + ':' + N.App.sel.id, iUi, iA, iB, head: kids.slice(0, Math.max(1, iUi)).some((k) => !!k.querySelector('h2, h3') || /^H[23]$/.test(k.tagName)) /* kitų sričių juostelės (EKRANAS / APDAILA) gali būti prieš antraštę */, ipIn: (pb.querySelector('#tst-note') || {}).dataset ? pb.querySelector('#tst-note').dataset.ip : null, ipBtn: pb.querySelector('#tst-btn') ? pb.querySelector('#tst-btn').dataset.ip : null, err: !!pb.querySelector('[data-ip="test-bad"] .ip-err'), errTxt: (pb.querySelector('.ip-err') || {}).textContent || '', room: !!pb.querySelector('#tst-room'), u: N.App.hist.u.length };
  });
  let s = await P();
  chk(s.sel === 'item:' + f.id, '2D: dukart paspaudus baldas pažymėtas', s.sel);
  chk(s.iA > 0 && s.iUi > 0 && s.iUi < s.iB && s.iB < s.iA && s.head, 'Dalis rodoma po antraštės ir „Padėtis ir matmenys“, pagal order', JSON.stringify(s));
  chk(s.ipIn === 'test-a' && s.ipBtn === 'test-a', 'Dalies laukas ir mygtukas gauna data-ip="test-a"', JSON.stringify(s));
  chk(s.err && /nepavyko/.test(s.errTxt) && !/Error|tyčinė/.test(s.errTxt), 'Klaidinga dalis – matoma pastaba (be techninio teksto)', s.errTxt);
  chk(!s.room, 'Kambario dalis baldo skydelyje nerodoma');
  chk(await pg.evaluate(() => window.__ip.seen.length > 0 && window.__ip.seen.every(Boolean)), 'render gauna D (N.Core.derive)');

  // ---------- įvedimas → onInput, vienas atšaukimo žingsnis ----------
  const u0 = s.u;
  await pg.click('#tst-note'); await pg.keyboard.type('Ąžuolas'); await wait(150);
  const live = await pg.evaluate(() => window.__ip.live);
  await pg.keyboard.press('Tab'); await wait(500);
  s = await P();
  let r = await pg.evaluate((id) => ({ note: N.App.p.items.find((q) => q.id === id).tstNote, inp: window.__ip.inp }), f.id);
  chk(r.note === 'Ąžuolas' && r.inp === 1 && live === 0, 'Įvedimas keliauja į dalies onInput („change“; be live – „input“ nesiunčiamas)', JSON.stringify({ r, live }));
  chk(s.u === u0 + 1, 'N.App.commit() – lygiai vienas atšaukimo žingsnis', JSON.stringify({ u0, u: s.u }));
  chk(s.iA > 0 && (await pg.evaluate(() => document.querySelector('#tst-note').value)) === 'Ąžuolas', 'Po commit skydelis perpieštas su nauja reikšme');
  await pg.evaluate(() => N.App.undo()); await wait(400);
  r = await pg.evaluate((id) => (N.App.p.items.find((q) => q.id === id) || {}).tstNote, f.id);
  chk(r == null, 'Atšaukimas grąžina ankstesnę reikšmę', String(r));
  await pg.evaluate((id) => { if (!N.App.sel) N.App.select({ kind: 'item', id }); }, f.id); await wait(300);

  // ---------- mygtukas → onClick ----------
  const u1 = (await P()).u;
  await pg.click('#tst-btn'); await wait(400);
  r = await pg.evaluate((id) => ({ m: N.App.p.items.find((q) => q.id === id).tstMark, clk: window.__ip.clk, u: N.App.hist.u.length }), f.id);
  chk(r.m === 1 && r.clk === 1 && r.u === u1 + 1, 'Mygtukas keliauja į dalies onClick, vienas atšaukimo žingsnis', JSON.stringify(r));

  // ---------- likęs skydelis veikia, nors viena dalis sugedusi ----------
  const x0 = await pg.evaluate((id) => N.App.p.items.find((q) => q.id === id).x, f.id);
  await pg.fill('#ui-x', String(Math.round(x0) + 25)); await pg.keyboard.press('Tab'); await wait(500);
  const x1 = await pg.evaluate((id) => N.App.p.items.find((q) => q.id === id).x, f.id);
  chk(Math.round(x1) === Math.round(x0) + 25, '„Padėtis X“ veikia šalia sugedusios dalies', JSON.stringify({ x0, x1 }));

  // ---------- klaida onClick – pranešimas, skydelis lieka ----------
  await pg.evaluate(() => N.ItemPanel.register('test-boom', { kinds: ['item'], order: 30, render: () => '<button class="btn" id="tst-boom">Sprogti</button>', onClick() { throw new Error('tyčinė klaida'); } }));
  await wait(300);
  await pg.click('#tst-boom'); await wait(400);
  r = await pg.evaluate(() => ({ a: !!document.querySelector('#pb [data-ip="test-a"]'), toast: [...document.querySelectorAll('.toast, #toast')].map((x) => x.textContent).join(' ') }));
  chk(r.a, 'Klaida dalies onClick skydelio nesugadina', JSON.stringify(r));

  // ---------- quote, for, unregister ----------
  r = await pg.evaluate(() => ({ q: N.ItemPanel.quote('test-a', { x: 1 }), none: N.ItemPanel.quote('test-bad', {}), fr: N.ItemPanel.for().filter((id) => /^test-/.test(id)).join(',') /* kitų sričių dalys – ne šio testo */ }));
  chk(r.q && r.q.delta === 120 && r.none === null && r.fr === 'test-bad,test-a,test-boom', 'quote() grąžina { delta }, for() – dalys šiam pažymėjimui', JSON.stringify(r));
  await pg.evaluate(() => { N.ItemPanel.unregister('test-bad'); N.ItemPanel.unregister('test-boom'); }); await wait(300);
  r = await pg.evaluate(() => ({ bad: !!document.querySelector('#pb [data-ip="test-bad"]'), a: !!document.querySelector('#pb [data-ip="test-a"]') }));
  chk(!r.bad && r.a, 'unregister() – dalis dingsta, kitos lieka', JSON.stringify(r));

  // ---------- kambarys ir stogas ----------
  const rid = await pg.evaluate(() => N.App.p.rooms.find((q) => q.level === N.App.level).id);
  await pg.evaluate((id) => N.App.select({ kind: 'room', id }), rid); await wait(400);
  r = await pg.evaluate(() => ({ room: !!document.querySelector('#pb #tst-room'), a: !!document.querySelector('#pb [data-ip="test-a"]') }));
  chk(r.room && !r.a, 'Kambario pažymėjimas rodo tik kambario dalis', JSON.stringify(r));
  await pg.evaluate(() => N.App.select({ kind: 'roof', id: 'main' })); await wait(400);
  r = await pg.evaluate(() => ({ h: (document.querySelector('#pb h2') || {}).textContent, roof: (document.querySelector('#pb #tst-roof') || {}).textContent }));
  chk(r.h === 'Stogas' && r.roof === 'main', 'Stogas { kind: roof, id: main } – antraštė „Stogas“ ir stogo dalis', JSON.stringify(r));
  await pg.evaluate(() => N.App.select({ kind: 'facadeZone', key: 'm:x', role: 'plinth' })); await wait(300);
  r = await pg.evaluate(() => ({ h: (document.querySelector('#pb h2') || {}).textContent, h3: (document.querySelector('#pb h3') || {}).textContent }));
  chk(r.h === 'Fasadas' && r.h3 === 'Cokolis', 'Fasado zona { kind: facadeZone, key, role } – antraštė „Fasadas · Cokolis“', JSON.stringify(r));
  await pg.evaluate(() => N.App.select(null));

  chk(!errs.length, 'Naršyklės klaidų nėra', errs.slice(0, 3).join(' | '));
  console.log(`SKYDELIO API: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
