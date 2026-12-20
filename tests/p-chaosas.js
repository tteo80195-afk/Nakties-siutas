// E12 (P): „beždžionės“ testas – 2000 atsitiktinių veiksmų su fiksuota sėkla (atkartojama). Veiksmai: piešti kambarį pele
// (stačiakampis ir laisva forma) ir per API (taip pat absurdiški daugiakampiai: susikertantys, dubliuoti taškai, NaN, milžiniški),
// trinti (Delete), tempti viršūnes / sienas / daiktus pele, dukart paspausti (skydelis) ir įvesti absurdiškus skaičius į skydelio
// laukus, dėti daiktus, keisti aukštus (pridėti / trinti / perjungti), atšaukti / grąžinti (Ctrl+Z / Ctrl+Y ir API, serijomis),
// keisti patalpos tipą (ir į „Tuštumą“ / „Pastogę“) bei įvesti absurdišką lubų aukštį, perjungti versiją paprasta / statybininko, 2D / 3D vaizdą, žingsnį „Planas“ / „Išorė“, retkarčiais – kitą šabloną.
// Tikrinama: 0 klaidų konsolėje ir 0 pageerror; kas 100 veiksmų – projekte nėra NaN / Infinity, visi kambariai ≥ 3 taškų,
// N.Core.derive skaičiuoja plotus be klaidų; pabaigoje projektas praeina N.normalize be NaN, išsaugotas projektas po puslapio
// perkrovimo atsidaro ir turi tą patį kambarių skaičių ir plotus.
// Paleidimas: node tests/p-chaosas.js [sėkla=12] [veiksmų=2000]   (paskutinė eilutė „CHAOSAS: OK n/n“). Trukmė: 2000 veiksmų ~13–27 min
// (kiekvienas žingsnis perskaičiuoja sąmatą ir normas; apkrautoje mašinoje lėčiau); greitai patikrai – pvz. „node tests/p-chaosas.js 12 300“.
// Klaidos atveju išvedama veiksmo eilės nr. ir pavadinimas – atkartoti ta pačia sėkla (ir mažesniu veiksmų skaičiumi).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(0);
const SEED = parseInt(process.argv[2], 10) || 12, NACT = parseInt(process.argv[3], 10) || 2000;
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 600) : '')); };
// mulberry32 – atkartojamas atsitiktinių skaičių generatorius
let st = SEED >>> 0;
const rnd = () => { st = (st + 0x6d2b79f5) >>> 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const ABSURD = ['1e309', '-1e309', 'NaN', '-5', '0', '-0', '', ' ', 'abc', '999999999', '1e12', '-99999', '4,5', '3.7', '12,345,6', '0x10', '1/0', '∞', '½', '<b>x</b>', '50', '200', '7e-9', '-0,01', '١٢'];

(async () => {
  const t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: 1 });
  const errs = [];
  let cur = 'paleidimas';
  pg.on('pageerror', (e) => errs.push(`[${cur}] PAGEERR ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join(' ')}`));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(`[${cur}] ${m.text()}`); });
  pg.on('dialog', (d) => d.dismiss().catch(() => {})); // window.confirm / prompt – atmetama
  const url = 'http://localhost:' + srv.address().port + '/';
  await pg.goto(url);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);
  const TPL = await pg.evaluate(() => (N.TEMPLATES || []).map((t) => t.id));
  const SMALL = TPL.filter((id) => /cabin|mini|jaukus|seimos|barn-90|kompakt/.test(id)); // dažniau – maži šablonai (greitesni žingsniai)
  if (!SMALL.length) SMALL.push(...TPL);
  await pg.evaluate((id) => { N.App.newFromTemplate(id); }, pick(SMALL));
  await pg.waitForTimeout(1200);
  await pg.evaluate(() => {
    // pagalbinės funkcijos puslapyje
    window.__C = {
      svgRc() { const r = N.App.plan.svg.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; },
      scr(q) { const v = N.App.plan.view, r = N.App.plan.svg.getBoundingClientRect(); return [r.left + v.x + q[0] * v.s, r.top + v.y + q[1] * v.s]; },
      rooms() { return N.App.p.rooms.filter((r) => r.level === N.App.level && Array.isArray(r.pts) && r.pts.length >= 3); },
      items() { return N.App.p.items.filter((i) => i.level === N.App.level && isFinite(i.x)); },
      bad() {
        const out = [];
        const walk = (o, pth) => {
          if (out.length > 5) return;
          if (typeof o === 'number') { if (!isFinite(o)) out.push(pth); return; }
          if (!o || typeof o !== 'object') return;
          for (const k in o) if (k[0] !== '_') walk(o[k], pth + '.' + k);
        };
        const p = N.App.p;
        ['levels', 'rooms', 'walls', 'openings', 'items', 'site', 'roof', 'settings', 'exterior', 'ramps'].forEach((k) => walk(p[k], k));
        p.rooms.forEach((r) => { if (!Array.isArray(r.pts) || r.pts.length < 3) out.push('room<3 ' + r.id); });
        return out;
      },
      sum(p) {
        p = p || N.App.p;
        const a = p.rooms.map((r) => Math.round(N.G.absArea(r.pts))).sort((x, y) => x - y);
        return { n: p.rooms.length, items: p.items.length, levels: p.levels.length, a: a.join(',') };
      },
    };
  });

  // 2D planas – didelis vaizdas, 3D – langelyje (E2 apkeitimas; veiksmas „view“ kartais grąžina atgal ar suskleidžia langelį)
  await pg.evaluate(() => { if (N.Shell && N.Shell.setSwap) N.Shell.setSwap(true, false); });
  // 3D perpiešiamas rečiau (ne dažniau kaip kas 1,5 s, paskutinis pakeitimas visada nupiešiamas) – kitaip 2000 veiksmų truktų > 20 min
  await pg.evaluate(() => {
    const v3 = N.App.v3; if (!v3 || !v3.rebuild) return;
    const real = v3.rebuild.bind(v3); let last = 0, tm = null;
    v3.rebuild = function () { const now = performance.now(); clearTimeout(tm); if (now - last > 1500) { last = now; return real(); } tm = setTimeout(() => { last = performance.now(); real(); }, 1500); };
  });
  const wait = (ms) => pg.waitForTimeout(ms);
  const ev = (fn, arg) => pg.evaluate(fn, arg);
  const inPlan = async () => { const r = await ev(() => __C.svgRc()); return r.w > 40 && r.h > 40 ? r : null; };
  const rpt = (r) => [r.l + 20 + rnd() * (r.w - 40), r.t + 20 + rnd() * (r.h - 40)];
  const closeDlg = async () => {
    for (let k = 0; k < 3; k++) {
      const open = await ev(() => { const d = document.querySelector('#dlg'); return !!(d && d.open); });
      if (!open) return;
      const btns = await ev(() => [...document.querySelectorAll('#dlg button')].filter((x) => x.offsetParent).length);
      if (btns && rnd() < 0.85) await ev((i) => { const bs = [...document.querySelectorAll('#dlg button')].filter((x) => x.offsetParent); const x = bs[i % bs.length]; if (x) x.click(); }, ri(0, 9));
      else await pg.keyboard.press('Escape');
      await wait(30);
    }
    await ev(() => { const d = document.querySelector('#dlg'); if (d && d.open) d.close(); });
  };

  const A = {
    async drawRect() {
      const r = await inPlan(); if (!r) return;
      await ev(() => N.App.setTool('room'));
      const a = rpt(r), c = rnd() < 0.1 ? [a[0] + ri(-3, 3), a[1] + ri(-3, 3)] : rpt(r);
      await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move((a[0] + c[0]) / 2, (a[1] + c[1]) / 2); await pg.mouse.move(c[0], c[1]); await pg.mouse.up();
      if (rnd() < 0.5) await ev(() => N.App.setTool('select'));
    },
    async drawPoly() {
      const r = await inPlan(); if (!r) return;
      await ev(() => N.App.setTool('poly'));
      const n = ri(2, 7); let q = rpt(r);
      for (let i = 0; i < n; i++) { if (rnd() < 0.8) q = rpt(r); await pg.mouse.click(q[0], q[1]); }
      const e = rnd();
      if (e < 0.4) await pg.keyboard.press('Enter'); else if (e < 0.6) await pg.mouse.dblclick(q[0], q[1]); else if (e < 0.75) await pg.keyboard.press('Escape');
      else { const s = await ev(() => N.App.plan.draft && N.App.plan.draft.pts && N.App.plan.draft.pts[0] ? __C.scr(N.App.plan.draft.pts[0]) : null); if (s) await pg.mouse.click(s[0], s[1]); }
      if (rnd() < 0.5) { await pg.keyboard.press('Escape'); await ev(() => N.App.setTool('select')); }
    },
    async typeDims() { // piešimas su klaviatūros įvestimi (ilgis metrais)
      const r = await inPlan(); if (!r) return;
      await ev(() => N.App.setTool(Math.random() < 0.5 ? 'poly' : 'wall'));
      const q = rpt(r); await pg.mouse.click(q[0], q[1]);
      for (let i = 0; i < ri(1, 4); i++) { await pg.mouse.move(...rpt(r)); await pg.keyboard.type(pick(['5', '4,5', '99999', '0', '-3', '1e9', '12', ',', '.'])); await pg.keyboard.press(pick(['Enter', 'Enter', 'Backspace', 'Escape'])); }
      await pg.keyboard.press('Escape'); await ev(() => N.App.setTool('select'));
    },
    async addRoomApi() {
      const k = ri(0, 9);
      const pts = await ev((k) => {
        const rooms = __C.rooms(), b = rooms.length ? N.G.bbox(rooms.flatMap((r) => r.pts)) : { x: 0, y: 0, w: 1000, h: 800 };
        const R = () => [b.x - 300 + Math.random() * (b.w + 600), b.y - 300 + Math.random() * (b.h + 600)];
        if (k === 0) return [R(), R(), R(), R()]; // gali susikirsti
        if (k === 1) { const a = R(); return [a, a, a]; } // dubliai
        if (k === 2) return [R(), R()];
        if (k === 3) return [[NaN, 0], [100, 100], [0, 200]];
        if (k === 4) return [[0, 0], [1e9, 0], [1e9, 1e9], [0, 1e9]];
        if (k === 5) { const a = R(); return [a, [a[0] + 900, a[1]], [a[0] + 900, a[1] + 100], [a[0], a[1] + 100]]; } // 9 × 1 m koridorius
        if (k === 6) { const a = R(), n = 5 + Math.floor(Math.random() * 6), rr = 150 + Math.random() * 500; return Array.from({ length: n }, (_, i) => [a[0] + rr * Math.cos((i / n) * 6.283), a[1] + rr * Math.sin((i / n) * 6.283)]); }
        if (k === 7) { const a = R(); return [a, [a[0] + 2000, a[1]], [a[0] + 2000, a[1] + 1200], [a[0], a[1] + 1200]]; } // 240 m²
        if (k === 8) { const a = R(); return [a, [a[0] + 80, a[1]], [a[0] + 80, a[1] + 60]]; } // mažytis
        const a = R(); return [a, [a[0] + 300 + Math.random() * 500, a[1]], [a[0] + 300 + Math.random() * 500, a[1] + 300 + Math.random() * 400], [a[0], a[1] + 300]];
      }, k);
      await ev(([pts, out]) => N.App.addRoom(pts, out), [pts, rnd() < 0.1]);
    },
    async addItem() {
      await ev(([u, v, w]) => {
        const cats = Object.keys(N.ITEMS || {}); if (!cats.length) return;
        const cat = cats[Math.floor(u * cats.length)], rooms = __C.rooms();
        let x = 0, y = 0;
        if (rooms.length) { const c = N.G.centroid(rooms[Math.floor(v * rooms.length)].pts); x = c[0]; y = c[1]; }
        if (w < 0.05) x = NaN; else if (w < 0.1) x = 1e8; else if (w < 0.3) { x += (w - 0.2) * 3000; }
        N.App.addItem({ cat, x, y, rot: Math.floor(w * 8) * 45 }, w > 0.9);
      }, [rnd(), rnd(), rnd()]);
    },
    async selectRandom() {
      await ev((u) => {
        const A = N.App, rooms = __C.rooms(), its = __C.items(), ops = A.p.openings.filter((o) => o.level === A.level);
        const all = [...rooms.map((r) => ({ kind: 'room', id: r.id })), ...its.map((i) => ({ kind: 'item', id: i.id })), ...ops.map((o) => ({ kind: 'opening', id: o.id }))];
        if (all.length) A.select(all[Math.floor(u * all.length)]);
      }, rnd());
    },
    async del() { await A.selectRandom(); await pg.keyboard.press(pick(['Delete', 'Backspace'])); },
    async dragVertex() {
      const s = await ev(([u, v]) => { const rs = __C.rooms(); if (!rs.length) return null; const r = rs[Math.floor(u * rs.length)], q = r.pts[Math.floor(v * r.pts.length)]; N.App.setTool('select'); N.App.select({ kind: 'room', id: r.id }); return __C.scr(q); }, [rnd(), rnd()]);
      if (!s) return;
      const r = await inPlan(); if (!r) return;
      const to = rnd() < 0.3 ? rpt(r) : [s[0] + ri(-80, 80), s[1] + ri(-80, 80)];
      await pg.mouse.move(s[0], s[1]); await pg.mouse.down(); await pg.mouse.move((s[0] + to[0]) / 2, (s[1] + to[1]) / 2); await pg.mouse.move(to[0], to[1]); await pg.mouse.up();
    },
    async dragWall() {
      const s = await ev(([u, v]) => { const rs = __C.rooms(); if (!rs.length) return null; const r = rs[Math.floor(u * rs.length)], i = Math.floor(v * r.pts.length), a = r.pts[i], b = r.pts[(i + 1) % r.pts.length]; N.App.setTool('select'); return __C.scr([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }, [rnd(), rnd()]);
      if (!s) return;
      const to = [s[0] + ri(-150, 150), s[1] + ri(-150, 150)];
      await pg.mouse.move(s[0], s[1]); await pg.mouse.down(); await pg.mouse.move(to[0], to[1], { steps: 3 }); await pg.mouse.up();
    },
    async dragItem() {
      const s = await ev((u) => { const its = __C.items(); if (!its.length) return null; const i = its[Math.floor(u * its.length)]; N.App.setTool('select'); return __C.scr([i.x, i.y]); }, rnd());
      if (!s) return;
      const r = await inPlan(); if (!r) return;
      const to = rnd() < 0.2 ? [r.l - 50, r.t + r.h / 2] : [s[0] + ri(-200, 200), s[1] + ri(-200, 200)]; // kartais – už plano krašto
      await pg.mouse.move(s[0], s[1]); await pg.mouse.down(); await pg.mouse.move(to[0], to[1], { steps: 3 }); await pg.mouse.up();
    },
    async dblPanel() { // dukart paspaudus objektą – skydelis; įvedami absurdiški skaičiai
      const r = await inPlan(); if (!r) return;
      const s = await ev((u) => { const rs = __C.rooms(), its = __C.items(); N.App.setTool('select'); if (u < 0.5 && its.length) { const i = its[Math.floor(u * 2 * its.length)]; return __C.scr([i.x, i.y]); } if (!rs.length) return null; const c = N.G.centroid(rs[Math.floor(u * rs.length)].pts); return __C.scr(c); }, rnd());
      const q = s || rpt(r);
      await pg.mouse.click(q[0], q[1]); await pg.mouse.click(q[0], q[1]);
      await wait(20);
      await A.panelInput(true);
    },
    async panelInput(noSel) {
      if (!noSel && rnd() < 0.7) await A.selectRandom();
      const n = ri(1, 3);
      for (let i = 0; i < n; i++) {
        await ev(([u, val, w]) => {
          const ins = [...document.querySelectorAll('#pb input, #pb select, #ipanel input, .ipanel input')].filter((x) => x.offsetParent && !x.disabled && x.type !== 'file' && x.type !== 'color' && x.type !== 'checkbox' && x.type !== 'radio');
          if (!ins.length) return;
          const el = ins[Math.floor(u * ins.length)];
          if (el.tagName === 'SELECT') { if (el.options.length) el.selectedIndex = Math.floor(w * el.options.length); }
          else el.value = el.type === 'range' && w < 0.5 ? String(el.min || 0) : val;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, [rnd(), pick(ABSURD), rnd()]);
      }
    },
    async levels() {
      const k = rnd();
      if (k < 0.35) await ev((up) => N.App.addLevel(up), rnd() < 0.7);
      else if (k < 0.55) await ev((u) => { const ids = N.App.p.levels.map((l) => l.idx).filter((i) => i !== 0); if (ids.length) N.App.deleteLevel(ids[Math.floor(u * ids.length)]); else N.App.deleteLevel(0); }, rnd());
      else await ev((u) => { const ids = N.App.p.levels.map((l) => l.idx); N.App.setLevel(ids[Math.floor(u * ids.length)]); }, rnd());
      await closeDlg();
    },
    async undoRedo() {
      const n = ri(1, 8), viaKey = rnd() < 0.6;
      for (let i = 0; i < n; i++) {
        const u = rnd() < 0.6;
        if (viaKey) { await pg.mouse.move(5, 500); await pg.keyboard.press(u ? 'Control+z' : (rnd() < 0.5 ? 'Control+y' : 'Control+Shift+z')); } else await ev((u) => (u ? N.App.undo() : N.App.redo()), u);
      }
      return n;
    },
    async keys() {
      await pg.mouse.move(...rpt((await inPlan()) || { l: 300, t: 300, w: 400, h: 300 }));
      for (let i = 0; i < ri(1, 4); i++) await pg.keyboard.press(pick(['Escape', 'Enter', 'r', 'f', 'k', 'p', 'v', 'w', 'Delete', 'ArrowLeft', 'Shift+ArrowUp', 'Control+d', 'Control+c', 'Control+v', 'Space']));
      await pg.keyboard.press('Escape');
    },
    async wheel() { const r = await inPlan(); if (!r) return; const q = rpt(r); await pg.mouse.move(q[0], q[1]); await pg.mouse.wheel(0, ri(-800, 800)); },
    async version() { await ev((v) => { if (N.UIStart && N.UIStart.setVersion) N.UIStart.setVersion(v, true); N.App.renderDock(); N.App.renderPanel(); }, pick(['simple', 'builder'])); },
    async view() {
      const k = rnd();
      if (k < 0.25) await ev(() => N.App.toggleBig());
      else if (k < 0.5) await ev(() => { if (N.Shell && N.Shell.setSwap) N.Shell.setSwap(!N.Shell.swapped()); });
      else if (k < 0.8) await ev((s) => N.App.setStep(s), pick(['plan', 'plan', 'ext']));
      else await ev(() => { if (N.App.v3 && N.App.v3.fitView) N.App.v3.fitView(); });
      await closeDlg();
    },
    async roomType() { // E13: patalpos tipo keitimas (dažniau – tuštuma / pastogė) ir absurdiškas lubų aukštis (ceilH)
      await ev(([u, v, w, val]) => {
        const A = N.App, rs = __C.rooms(); if (!rs.length) return;
        const r = rs[Math.floor(u * rs.length)];
        A.setTool('select'); A.select({ kind: 'room', id: r.id }); A.renderPanel();
        const bs = [...document.querySelectorAll('#pb [data-settype]')];
        const sp = bs.filter((b) => b.dataset.settype === 'void' || b.dataset.settype === 'attic');
        const b = (v < 0.5 && sp.length ? sp : bs)[Math.floor(w * (v < 0.5 && sp.length ? sp : bs).length)];
        if (b) b.click(); else { r.type = v < 0.25 ? 'void' : v < 0.5 ? 'attic' : 'room'; A.commit(); }
        const c = document.querySelector('#f-ceilh');
        if (c) { c.value = val; c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (w < 0.3) { r.ceilH = [NaN, -5, 1e9, 'abc', 0, 250][Math.floor(w * 20) % 6]; A.commit(); }
      }, [rnd(), rnd(), rnd(), pick(ABSURD)]);
    },
    async fixToast() { // jei rodomas pranešimas su mygtuku („Pataisyti“ ir pan.) – paspaudžiamas
      const r = await ev(() => { const t = document.querySelector('#toast'), b = t && t.classList.contains('on') && t.querySelector('button'); if (!b) return null; const c = b.getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; });
      if (r) await pg.mouse.click(r[0], r[1]);
    },
    async template() { await ev((id) => N.App.newFromTemplate(id), rnd() < 0.7 ? pick(SMALL) : pick(TPL)); await wait(150); await ev(() => { N.App.setStep('plan'); }); },
  };
  // svoriai
  const W = [['drawRect', 10], ['drawPoly', 7], ['typeDims', 3], ['addRoomApi', 8], ['addItem', 4], ['del', 7], ['dragVertex', 9], ['dragWall', 7], ['dragItem', 5], ['dblPanel', 6], ['panelInput', 8], ['levels', 5], ['undoRedo', 9], ['keys', 4], ['wheel', 2], ['version', 2], ['view', 2], ['fixToast', 5], ['roomType', 4], ['template', 0.3]];
  const TOT = W.reduce((s, w) => s + w[1], 0);
  const choose = () => { let x = rnd() * TOT; for (const [n, w] of W) { x -= w; if (x < 0) return n; } return W[0][0]; };
  const cnt = {}, slow = [];
  let firstErr = -1, badAt = null, deriveErr = null;
  for (let i = 1; i <= NACT; i++) {
    const name = i % 200 === 0 && NACT - i >= 100 ? 'template' : choose(); cur = `${i} ${name}`; // kas 200 veiksmų – naujas šablonas (projektas neauga be galo)
    cnt[name] = (cnt[name] || 0) + 1;
    const ta = Date.now();
    let parts = 1;
    try { parts = (await A[name]()) || 1; } catch (e) { errs.push(`[${cur}] TESTO VEIKSMAS: ${String(e.message || e).split('\n')[0]}`); }
    await closeDlg();
    const dt = (Date.now() - ta) / parts; if (dt > 3000) slow.push({ t: dt, s: `${cur} ${Math.round(dt)} ms` }); // serijose (atšaukti ×n) – vieno žingsnio trukmė
    if (errs.length && firstErr < 0) { firstErr = i; console.log('Pirmoji klaida: ' + errs[0].slice(0, 500)); }
    if (i % 100 === 0) {
      const r = await ev(() => { let d = null; try { const D = N.Core.derive(N.App.p); const a = D.areas; if (!a) d = 'D.areas tuščias'; } catch (e) { d = String(e && e.message); } return { bad: __C.bad(), d, s: __C.sum() }; });
      if (r.bad.length && !badAt) badAt = `${i}: ${r.bad.join(', ')}`;
      if (r.d && !deriveErr) deriveErr = `${i}: ${r.d}`;
      if (i % 500 === 0) console.log(`… ${i}/${NACT} (${Math.round((Date.now() - t0) / 1000)} s) kambarių ${r.s.n}, daiktų ${r.s.items}, aukštų ${r.s.levels}, klaidų ${errs.length}`);
    }
  }
  console.log('Veiksmai: ' + Object.entries(cnt).map(([k, v]) => k + ' ' + v).join(', '));
  chk(!errs.length, `${NACT} veiksmų (sėkla ${SEED}) – 0 klaidų konsolėje ir 0 pageerror`, errs.length + ': ' + errs.slice(0, 6).join(' | '));
  chk(!badAt, 'Projekte niekada nebuvo NaN / Infinity / kambarių su < 3 taškais', badAt);
  chk(!deriveErr, 'N.Core.derive (plotai) visada be klaidų', deriveErr);
  // > 3 s – tik pastaba (apkrautoje mašinoje laikas svyruoja), > 15 s vienam žingsniui – užkabinimas (klaida)
  if (slow.length) console.log(`Lėti žingsniai (> 3 s): ${slow.length} – ` + slow.slice(0, 6).map((x) => x.s).join(' | '));
  chk(!slow.some((x) => x.t > 15000), 'Nė vienas žingsnis neužkabino (> 15 s)', slow.filter((x) => x.t > 15000).map((x) => x.s).slice(0, 5).join(' | '));
  // pabaiga: normalize, išsaugoti, perkrauti, atidaryti
  await ev(() => { N.App.setStep('plan'); const d = document.querySelector('#dlg'); if (d && d.open) d.close(); });
  const fin = await ev(async () => {
    const q = N.normalize(N.clone(N.App.p)), keep = N.App.p; N.App.p = q; const bad = __C.bad(); N.App.p = keep;
    await N.Store.save(N.App.p);
    return { bad, s: __C.sum(), id: N.App.p.id };
  });
  chk(!fin.bad.length, 'Galutinis projektas praeina N.normalize be NaN', fin.bad.join(', '));
  await pg.reload(); await wait(2500);
  const re = await ev(async (id) => {
    if (!N.App.p || N.App.p.id !== id) { const p = await N.Store.load(id); if (p) { N.App.setProject(p); N.App.showStart(false); } }
    return N.App.p ? { id: N.App.p.id } : null;
  }, fin.id).catch((e) => ({ err: String(e) }));
  await pg.evaluate(() => { window.__S = (p) => ({ n: p.rooms.length, items: p.items.length, levels: p.levels.length, a: p.rooms.map((r) => Math.round(N.G.absArea(r.pts))).sort((x, y) => x - y).join(',') }); });
  const s2 = await ev(() => (N.App.p ? __S(N.App.p) : null));
  chk(re && re.id === fin.id && s2 && s2.n === fin.s.n && s2.a === fin.s.a && s2.items === fin.s.items && s2.levels === fin.s.levels, `Išsaugotas projektas atsidaro iš naujo: ${fin.s.n} kambariai, ${fin.s.items} daiktai, ${fin.s.levels} aukštai, plotai sutampa`, JSON.stringify({ re, s2, s1: fin.s }).slice(0, 400));
  chk(!errs.length, 'Po perkrovimo – 0 klaidų', errs.slice(0, 3).join(' | '));
  console.log(`Trukmė ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log(`CHAOSAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  await b.close(); srv.close();
  process.exit(failN ? 1 : 0);
})();
