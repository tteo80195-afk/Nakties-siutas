/* ARUODO KOPIJUOTOJAS: kiekvieną docs/aruodas/namai/<id>.json namą bando sukurti PER SĄSAJĄ – tik tikri spustelėjimai, tempimai ir laukų
   pildymas (kaip tests/scenarijai.js; N.* naudojamas tik būsenai skaityti ir plano koordinatėms paversti ekrano taškais).
   Skaičiuoja veiksmus (paspaudimus) ir kiekvieną elementą žymi: ok / netikslu (didžiausias nuokrypis cm) / neimanoma / nebandyta.
   Rezultatai: docs/aruodas/rezultatai.json ir docs/aruodas/rezultatai.md (+ ekrano kadrai docs/aruodas/kadrai/<id>.png).
   Paleidimas: node tools/aruodas-kopija.js [id,id…]   (be argumentų – visi) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), APP = path.join(ROOT, 'app'), DIR = path.join(ROOT, 'docs', 'aruodas');
const ONLY = (process.argv[2] || '').split(',').filter(Boolean);
const srv = http.createServer((q, s) => { let p = path.join(APP, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.json') ? 'application/json' : 'text/html' }); s.end(d); }); }).listen(0);
const TOL = 10;
const RT_TOOL = ['living', 'kitchen', 'bedroom', 'bath', 'wc', 'hall', 'corridor', 'office', 'kids', 'wardrobe', 'tech', 'garage', 'room'];
const DT_TOOL = ['int-flat', 'int-panel', 'int-glass', 'int-sliding', 'int-double', 'int-hidden', 'opening', 'arka', 'ext-classic', 'ext-glass', 'ext-alu-side', 'ext-pivot', 'garage'];
const DW_TOOL = [70, 80, 90, 100, 120];

async function copyHouse(b, spec) {
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const H = { id: spec.id, name: spec.name, type: spec.type, clicks: 0, log: [], items: [], errors: [], console: [] };
  pg.on('pageerror', (e) => H.console.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) H.console.push(m.text().slice(0, 200)); });
  const pause = (ms) => pg.waitForTimeout(ms);
  const act = (label) => { H.clicks++; H.log.push(H.clicks + '. ' + label); };
  const item = (kind, id, status, o) => H.items.push(Object.assign({ kind, id, status }, o || {}));
  const vis = (sel) => pg.evaluate((s) => { const e = document.querySelector(s); return !!e && !!(e.offsetParent || e.getClientRects().length); }, sel);
  const click = async (sel, label, o = {}) => { if (!(await vis(sel))) { if (o.optional) return false; throw new Error('nėra valdiklio ' + sel + ' (' + label + ')'); } await pg.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'nearest' }), sel); try { await pg.click(sel, { timeout: 4000 }); } catch (e) { await pause(600); if (!(await vis(sel))) { /* elementas dingo – paspaudimas suveikė (dialogas užsidarė) */ } else { try { await pg.click(sel, { timeout: 3000, force: true }); } catch (e2) { const okDom = await pg.evaluate((q) => { const el = document.querySelector(q); if (el) el.click(); return !!el; }, sel); if (okDom) H.errors.push('spustelėta per DOM (elementas nestabilus): ' + label); } } } act(label); await pause(o.wait || 220); return true; };
  const fill = async (sel, v, label) => { if (!(await vis(sel))) throw new Error('nėra lauko ' + sel + ' (' + label + ')'); await pg.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'nearest' }), sel); const isRange = await pg.evaluate((q) => document.querySelector(q).type === 'range', sel);
    if (isRange) { // slankiklis: vertė nustatoma kaip tempiant (ribojama min / max)
      const got = await pg.evaluate(([q, val]) => { const e = document.querySelector(q), x = Math.max(+e.min || -1e9, Math.min(+e.max || 1e9, +val)); e.value = String(x); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return { x, min: e.min, max: e.max }; }, [sel, v]);
      if (+got.x !== +v) H.errors.push(`${label}: slankiklis leidžia tik ${got.min}–${got.max}, norėta ${v}`);
    } else { await pg.fill(sel, String(v)); await pg.press(sel, 'Enter'); }
    act(label + ' = ' + v); await pause(260); };
  const key = async (k, label) => { await pg.keyboard.press(k); act(label || k); await pause(200); };
  const toast = () => pg.evaluate(() => { const t = document.querySelector('#toast, .toast'); return t && (t.offsetParent || t.getClientRects().length) ? t.textContent.trim().slice(0, 160) : ''; });
  const st = (fn, arg) => pg.evaluate(fn, arg);
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pause(1800);
    await pg.waitForSelector('[data-act="newblank"]', { state: 'visible', timeout: 30000 });
    await click('[data-act="newblank"]', 'Pradžia: Tuščias lapas', { wait: 1500 });
    await click('#inSwap', 'Apkeisti 2D ir 3D (planas – didelis)', { wait: 600, optional: true });
    // ---- sklypas ir koordinačių poslinkis ----
    const all = [].concat(...spec.rooms.map((r) => r.pts)), fx = spec.features.filter((f) => f.kind === 'porch').map((f) => [f.x - f.w / 2, f.y]);
    const xs = all.concat(fx).map((q) => q[0]), ys = all.concat(fx).map((q) => q[1]);
    const bb = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
    let site = await st(() => { const s = N.App.p.site; return { x: s.x, y: s.y, w: s.w, d: s.d }; });
    const needW = bb.x1 - bb.x0 + 800, needD = bb.y1 - bb.y0 + 800;
    if (needW > site.w || needD > site.d) {
      try {
        await click('[data-step="ext"]', 'Zona: Aplinka (sklypo dydis)', { wait: 900 });
        await click('[data-extab="site"]', 'Skirtukas: Sklypas', { optional: true });
        if (needW > site.w) await fill('#f-sw', Math.ceil(needW / 100), 'Sklypo plotis, m');
        if (needD > site.d) await fill('#f-sd', Math.ceil(needD / 100), 'Sklypo ilgis, m');
        await click('[data-step="plan"]', 'Zona: Planas', { wait: 700 });
      } catch (e) { H.errors.push('sklypo dydis: ' + e.message); await click('[data-step="plan"]', 'Zona: Planas', { optional: true }); }
      site = await st(() => { const s = N.App.p.site; return { x: s.x, y: s.y, w: s.w, d: s.d }; });
    }
    const R10 = (v) => Math.round(v / 10) * 10;
    const O = [R10(site.x + (site.w - (bb.x1 - bb.x0)) / 2 - bb.x0), R10(site.y + (site.d - (bb.y1 - bb.y0)) / 2 - bb.y0)];
    H.offset = O; H.site = site;
    const W = (q) => [q[0] + O[0], q[1] + O[1]];
    // vaizdas: visas namas telpa plane (priartinimas – ne veiksmas, kaip e2e-planas.js)
    const fit = () => st(([bb, O]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(), I = N.App.insets || { l: 0, r: 0, t: 0, b: 0 }; const w = r.width - (I.l || 0) - (I.r || 0) - 80, h = r.height - (I.t || 0) - (I.b || 0) - 80; const s = Math.min(w / (bb.x1 - bb.x0 + 500), h / (bb.y1 - bb.y0 + 500)); pl.view.s = s; pl.view.x = (I.l || 0) + 40 + (w - (bb.x1 - bb.x0) * s) / 2 - (bb.x0 + O[0]) * s; pl.view.y = (I.t || 0) + 40 + (h - (bb.y1 - bb.y0) * s) / 2 - (bb.y0 + O[1]) * s; pl.render(); return s; }, [bb, O]);
    H.scale = await fit();
    const scr = (w) => st(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, w);
    const covered = (xy) => st(([x, y]) => { const t = document.elementFromPoint(x, y); return t && t.closest('#svg') ? '' : (t ? (t.id ? '#' + t.id : t.className && t.className.baseVal == null ? '.' + String(t.className).split(' ')[0] : t.tagName) : 'nieko'); }, xy);
    const clickAt = async (w, label, mods = []) => { const A = await scr(w); const c = await covered(A); if (c) H.errors.push(`${label}: vietą uždengia ${c}`); for (const m of mods) await pg.keyboard.down(m); await pg.mouse.click(A[0], A[1]); for (const m of mods) await pg.keyboard.up(m); act(label); await pause(200); };
    const drag = async (a, c, label) => { const A = await scr(a), B = await scr(c); const cv = (await covered(A)) || (await covered(B)); if (cv) H.errors.push(`${label}: vietą uždengia ${cv}`); await pg.mouse.move(A[0], A[1]); await pg.mouse.down(); await pg.mouse.move((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, { steps: 4 }); await pg.mouse.move(B[0], B[1], { steps: 6 }); await pg.mouse.up(); act(label); await pause(300); };
    const tool = async (t) => { if ((await st(() => N.App.plan.tool)) !== t) await click(`#dock [data-tool="${t}"]`, 'Įrankis: ' + t); };
    const roomsNow = () => st(() => N.App.p.rooms.map((r) => ({ id: r.id, level: r.level, type: r.type, pts: r.pts, floorOff: r.floorOff || 0, ceilH: r.ceilH || null })));
    const devPts = (A, B) => { if (!B) return 1e9; let d = 0; for (const a of A) d = Math.max(d, Math.min(...B.map((q) => Math.hypot(q[0] - a[0], q[1] - a[1])))); for (const q of B) d = Math.max(d, Math.min(...A.map((a) => Math.hypot(q[0] - a[0], q[1] - a[1])))); return d; };
    const idMap = {}; // spec room id → programos kambario id

    // ---- aukštai ----
    const order = spec.levels.map((l) => l.idx).sort((a, b) => (a >= 0 && b >= 0 ? a - b : a < 0 && b < 0 ? b - a : a >= 0 ? -1 : 1));
    for (const li of order) {
      const L = spec.levels.find((l) => l.idx === li);
      try {
        if (li > 0) await click('#addUp', `+ aukštas (${li + 1} a.)`, { wait: 700 });
        if (li < 0) await click('#addDn', `+ rūsys (${li})`, { wait: 700 });
        if (li !== 0 && (await vis('dialog[open] button[value="no"]'))) await click('dialog[open] button[value="no"]', 'Dialogas: Pradėti tuščią', { wait: 500 });
        if ((await st(() => N.App.level)) !== li) await click(`[data-lv="${li}"]`, `Aukštas ${li}`, { wait: 500 });
        await key('Escape', 'Esc (nieko nepažymėta – aukšto skydelis)');
        const cur = await st((li) => { const l = N.getLevel(N.App.p, li); return l ? { h: l.height, s: l.slab } : null; }, li);
        if (!cur) throw new Error('aukštas nesukurtas');
        if (cur.h !== L.height) await fill('#f-lh', L.height, 'Lubų aukštis, cm');
        if (cur.s !== L.slab && (await vis('#f-ls'))) await fill('#f-ls', L.slab, 'Perdangos storis, cm');
      } catch (e) { H.errors.push(`aukštas ${li}: ${e.message}`); }
      await fit();
      // ---- kambariai ----
      const rooms = spec.rooms.filter((r) => r.level === li && !r.outdoor);
      for (const r of rooms) {
        const before = (await roomsNow()).map((x) => x.id);
        const P = r.pts.map(W), xs2 = P.map((q) => q[0]), ys2 = P.map((q) => q[1]);
        const rect = P.length === 4 && P.every((q) => (q[0] === Math.min(...xs2) || q[0] === Math.max(...xs2)) && (q[1] === Math.min(...ys2) || q[1] === Math.max(...ys2)));
        try {
          await tool(rect ? 'room' : 'poly');
          const t0 = r.type; // tipas nustatomas po nubraižymo skydelyje (nubraižius kambarys pažymimas ir įrankio parinktys dingsta)
          if (rect) await drag([Math.min(...xs2), Math.min(...ys2)], [Math.max(...xs2), Math.max(...ys2)], `Kambarys „${r.name}“ tempiant`);
          else {
            for (let i = 0; i < P.length; i++) {
              const a = P[i], pr = P[(i + P.length - 1) % P.length], dx = a[0] - pr[0], dy = a[1] - pr[1];
              const diag = i > 0 && Math.abs(dx) > 1 && Math.abs(dy) > 1, ang = (Math.atan2(dy, dx) * 180) / Math.PI, a15 = Math.abs(ang / 15 - Math.round(ang / 15)) < 0.02;
              await clickAt(a, `„${r.name}“ viršūnė ${i + 1}${diag ? (a15 ? ' (Shift – kampas)' : ' (Alt – laisvai)') : ''}`, diag ? [a15 ? 'Shift' : 'Alt'] : []);
            }
            const lastDiag = Math.abs(P[0][0] - P[P.length - 1][0]) > 1 && Math.abs(P[0][1] - P[P.length - 1][1]) > 1;
            await key('Enter', 'Enter – užbaigti formą' + (lastDiag ? ' (paskutinė kraštinė įstriža)' : ''));
          }
          await pause(250);
          const now = await roomsNow(), nw = now.filter((x) => !before.includes(x.id) && x.level === li);
          if (!nw.length) { const tt = await toast(); item('room', r.id, 'neimanoma', { name: r.name, why: 'kambarys nesukurtas' + (tt ? ': ' + tt : '') }); continue; }
          const me = nw.sort((x, y) => devPts(P, x.pts) - devPts(P, y.pts))[0];
          idMap[r.id] = me.id;
          if (me.type !== r.type) {
            if ((await st(() => (N.App.sel || {}).id)) !== me.id) { const c = P.reduce((q, v) => [q[0] + v[0] / P.length, q[1] + v[1] / P.length], [0, 0]); await key('Escape', 'Esc'); await clickAt([c[0] + 30, c[1] + 30], `Pažymėti „${r.name}“`); }
            if (await vis(`[data-settype="${r.type}"]`)) await click(`[data-settype="${r.type}"]`, 'Tipas skydelyje: ' + r.type);
            else H.errors.push(`„${r.name}“: tipo „${r.type}“ skydelyje nėra`);
          }
          // tikslinimas laukais, jei tempiant netikslu (tik stačiakampiams)
          let d = devPts(P, (await roomsNow()).find((x) => x.id === me.id).pts);
          if (d > TOL && rect && (await vis('#f-rw'))) {
            const w0 = Math.max(...xs2) - Math.min(...xs2), h0 = Math.max(...ys2) - Math.min(...ys2);
            await fill('#f-rw', (w0 / 100).toFixed(2), 'Plotis, m'); await fill('#f-rh', (h0 / 100).toFixed(2), 'Ilgis, m');
            if (await vis('#ui-x')) { await fill('#ui-x', ((Math.min(...xs2)) / 100).toFixed(2), 'X, m'); await fill('#ui-y', ((Math.min(...ys2)) / 100).toFixed(2), 'Y, m'); }
            d = devPts(P, (await roomsNow()).find((x) => x.id === me.id).pts);
          }
          const fin = (await roomsNow()).find((x) => x.id === me.id);
          const tt = await toast();
          item('room', r.id, !fin ? 'neimanoma' : d <= TOL ? 'ok' : 'netikslu', { name: r.name, devCm: Math.round(d), typeOk: fin && fin.type === r.type, note: tt && /nesukurt|per maž|perkelt|sutrump|sumažint|negali/i.test(tt) ? tt : undefined });
          if (fin && fin.type !== r.type) item('room-type', r.id, 'netikslu', { name: r.name, want: r.type, got: fin.type });
        } catch (e) { item('room', r.id, 'neimanoma', { name: r.name, why: e.message.slice(0, 160) }); await pg.keyboard.press('Escape'); }
      }
    }
    await key('Escape', 'Esc (baigti braižyti)');

    // ---- grindų lygiai (split-level, garažas) ir lubų aukščiai ----
    for (const r of spec.rooms.filter((x) => !x.outdoor && (x.floorZ != null || x.ceilH != null))) {
      if (!idMap[r.id]) continue;
      const lvZ = await st((li) => N.levelZ(N.App.p, li), r.level), L = spec.levels.find((l) => l.idx === r.level);
      const wantOff = r.floorZ != null ? r.floorZ - lvZ : null;
      try {
        if ((await st(() => N.App.level)) !== r.level) await click(`[data-lv="${r.level}"]`, `Aukštas ${r.level}`, { wait: 500 });
        await tool('select');
        const c = r.pts.reduce((s, q) => [s[0] + q[0] / r.pts.length, s[1] + q[1] / r.pts.length], [0, 0]);
        await clickAt(W([c[0] + 40, c[1] + 40]), `Pažymėti „${r.name}“`);
        if ((await st(() => (N.App.sel || {}).id)) !== idMap[r.id]) { await clickAt(W([c[0] - 60, c[1] - 30]), `Pažymėti „${r.name}“ (2 bandymas)`); }
        if (wantOff != null) {
          const cur = await st((id) => { const p = N.App.p, r = p.rooms.find((x) => x.id === id); return N.Arch && N.Arch.floorOff ? N.Arch.floorOff(p, r) : 0; }, idMap[r.id]);
          if (Math.abs(cur - wantOff) > 0.5) {
            if (await vis('#f-flooroff')) await fill('#f-flooroff', wantOff, 'Grindų lygis, cm');
            const got = await st((id) => { const p = N.App.p, r = p.rooms.find((x) => x.id === id); return N.Arch.floorOff(p, r); }, idMap[r.id]);
            item('floor-level', r.id, Math.abs(got - wantOff) <= TOL ? 'ok' : (await vis('#f-flooroff')) ? 'netikslu' : 'neimanoma', { name: r.name, wantZ: r.floorZ, gotZ: lvZ + got, devCm: Math.round(Math.abs(got - wantOff)), note: (await toast()) || undefined });
          } else item('floor-level', r.id, 'ok', { name: r.name, wantZ: r.floorZ, gotZ: lvZ + cur, devCm: 0 });
        }
        if (r.ceilH != null && L && r.ceilH !== L.height) {
          if (r.ceilH > L.height) {
            // antra šviesa: lubos aukštesnės už aukštą – per „Tuštumą (antresolę)“ viršutiniame aukšte virš šio kambario
            const v = spec.rooms.filter((x) => x.level === r.level + 1 && (x.type === 'void' || x.void) && idMap[x.id]);
            const made = await st((ids) => N.App.p.rooms.filter((x) => ids.includes(x.id)).map((x) => x.type), v.map((x) => idMap[x.id]));
            const A = (P) => Math.abs(P.reduce((s2, q, i) => s2 + q[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * q[1], 0)) / 2, part = v.reduce((s2, x) => s2 + A(x.pts), 0) / A(r.pts);
            item('ceil-height', r.id, made.length && made.every((t) => t === 'void') ? 'ok' : 'neimanoma', { name: r.name, want: r.ceilH, note: made.length ? `per „Tuštumą“ viršutiniame aukšte (${Math.round(part * 100)} % kambario ploto)` : undefined, why: made.length ? undefined : `lubos aukštesnės už aukštą (${L.height}) – „Tuštumos“ kambarys viršuje nesukurtas` });
          } else {
            if (!(await vis('#f-ceilh'))) { await click('[data-usver="builder"]', 'Versija: Statybininkams (lubų aukščio laukas)', { optional: true, wait: 600 }); }
            if (await vis('#f-ceilh')) { await fill('#f-ceilh', r.ceilH, 'Lubų aukštis patalpoje, cm'); const got = await st((id) => { const p = N.App.p, r = p.rooms.find((x) => x.id === id); return N.roomCeilH ? N.roomCeilH(p, r) : r.ceilH; }, idMap[r.id]); item('ceil-height', r.id, Math.abs(got - r.ceilH) <= TOL ? 'ok' : 'netikslu', { name: r.name, want: r.ceilH, got, devCm: Math.round(Math.abs(got - r.ceilH)) }); }
            else item('ceil-height', r.id, 'neimanoma', { name: r.name, want: r.ceilH, why: 'lauko „Lubų aukštis“ nėra' });
          }
        }
      } catch (e) { item('floor-level', r.id, 'neimanoma', { name: r.name, why: e.message.slice(0, 160) }); }
    }

    // ---- reljefas: šlaitas (Aplinka → Reljefas) – prieš angas, kad cokolinio aukšto langai būtų dedami jau šlaite ----
    if (spec.site && spec.site.slope) {
      const SL = spec.site.slope, DIR = { north: 0, east: 90, south: 180, west: 270 }[SL.dir];
      try {
        await click('[data-step="ext"]', 'Zona: Aplinka', { wait: 1200 });
        await click('[data-extab="relief"]', 'Skirtukas: Reljefas', { wait: 600 });
        await click('[data-sslope="slope"]', 'Reljefas: šlaitas', { wait: 700 });
        await fill('#f-rdzn', (SL.dz / 100).toFixed(1), 'Aukščių skirtumas, m');
        if (await vis(`[data-rdir="${DIR}"]`)) await click(`[data-rdir="${DIR}"]`, 'Žemė leidžiasi į: ' + SL.dir, { wait: 600 });
        const wo = spec.features.find((f) => f.kind === 'walkout-basement');
        if (wo && (await vis('#f-swo')) && !(await pg.isChecked('#f-swo'))) await click('#f-swo', 'Rūsio išėjimas į kiemą', { wait: 800 });
        const g = await st(([bb, O]) => { const T = N.Terrain, p = N.App.p, mx = (bb.x0 + bb.x1) / 2 + O[0]; return { north: Math.round(T.ground(p, mx, bb.y0 + O[1] - 60)), south: Math.round(T.ground(p, mx, bb.y1 + O[1] + 60)), relief: p.site.relief, walkout: !!p.site.walkout, added: p.openings.filter((o) => o.auto === 'walkout').length }; }, [bb, O]);
        H.terrain = g;
        if (wo) {
          const b = spec.levels.find((l) => l.idx === -1), bz = -(b.height + b.slab);
          const okS = g.south <= bz + 30, okN = g.north >= -60; // pietuose žemė ties rūsio grindimis, šiaurėje – ties 1 a. grindimis
          item('walkout-basement', wo.id, okS && okN ? 'ok' : okS ? 'netikslu' : 'neimanoma', { want: `žemė šiaurėje ~−15, pietuose ~${bz - 15} (rūsio grindys ${bz})`, got: `šiaurėje ${g.north}, pietuose ${g.south}; rūsio išėjimas ${g.walkout ? 'įjungtas' : 'ne'}, automatiškai pridėta angų ${g.added}`, devCm: okN ? 0 : Math.abs(g.north + 15), why: okS && !okN ? 'aukštesnėje pusėje žemė prie sienos nepaliekama – nukasama iki aikštelės' : undefined });
        }
        await click('[data-step="plan"]', 'Zona: Planas', { wait: 700 });
      } catch (e) { item('terrain', 'slope', 'neimanoma', { why: e.message.slice(0, 200) }); await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 700 }); }
    }

    // ---- angos ----
    const presets = await st(() => N.WIN_PRESETS.map((q, i) => ({ i, style: q.style, w: q.w, h: q.h, sill: q.sill })));
    const opsNow = () => st(() => N.App.p.openings.map((o) => ({ id: o.id, level: o.level, kind: o.kind, type: o.type, style: o.style, x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill || 0 })));
    for (const li of order) {
      const ops = spec.openings.filter((o) => o.level === li);
      if (!ops.length) continue;
      if ((await st(() => N.App.level)) !== li) await click(`[data-lv="${li}"]`, `Aukštas ${li}`, { wait: 500 });
      await fit();
      for (const o of ops) {
        const before = (await opsNow()).map((x) => x.id), q = W([o.x, o.y]);
        try {
          if (o.kind === 'window') {
            await tool('window');
            const wl = o.wall ? Math.hypot(o.wall[1][0] - o.wall[0][0], o.wall[1][1] - o.wall[0][1]) : 1e9, fit1 = presets.filter((a) => a.w <= o.w + 10 && a.w <= wl - 20), fitP = fit1.length ? fit1 : presets.filter((a) => a.w <= wl - 20);
            const pr = (fitP.length ? fitP : presets).slice().sort((a, b) => (a.style === o.style ? 0 : 500) + Math.abs(a.w - o.w) + Math.abs(a.h - o.h) + Math.abs(a.sill - o.sill) - ((b.style === o.style ? 0 : 500) + Math.abs(b.w - o.w) + Math.abs(b.h - o.h) + Math.abs(b.sill - o.sill)))[0];
            if ((await st(() => N.App.winPreset)) !== pr.i || !(await st(() => N.App.winPicked))) { if (!(await vis(`[data-wp="${pr.i}"]`))) await click('#dock [data-tool="window"]', 'Įrankis: Langas (parinktims)'); await click(`[data-wp="${pr.i}"]`, `Lango dydis: ${pr.w}×${pr.h}`); }
          } else {
            await tool('door');
            const base = DT_TOOL.includes(o.type) ? o.type : o.type === 'garage-double' ? 'garage' : /^ext/.test(o.type) ? 'ext-classic' : 'int-flat';
            const dw = DW_TOOL.includes(o.w) ? o.w : 0, needT = (await st(() => N.App.doorType)) !== base, needW = (await st(() => N.App.doorW || 0)) !== dw;
            if ((needT || needW) && !(await vis(`[data-dt="${base}"]`))) await click('#dock [data-tool="door"]', 'Įrankis: Durys (parinktims)');
            if (needT) await click(`[data-dt="${base}"]`, 'Durų tipas: ' + base);
            if (needW && (await vis(`[data-dw="${dw}"]`))) await click(`[data-dw="${dw}"]`, 'Durų plotis: ' + (dw || 'standartinis'));
          }
          await clickAt(q, `${o.kind === 'window' ? 'Langas' : 'Durys'} ${o.id} sienoje`);
          const placeMsg = await toast();
          let now = await opsNow(), nw = now.filter((x) => !before.includes(x.id));
          if (!nw.length) { item('opening', o.id, 'neimanoma', { kind: o.kind, at: [o.x, o.y], why: 'anga nepadėta' + ((await toast()) ? ': ' + (await toast()) : '') }); continue; }
          let me = nw[0];
          const dev = (m) => Math.max(Math.hypot(m.x - q[0], m.y - q[1]), Math.abs(m.w - o.w), Math.abs(m.h - o.h), Math.abs((m.sill || 0) - (o.sill || 0)));
          const typeBad = (m) => (o.kind === 'door' ? m.type !== o.type : m.style !== o.style);
          if (dev(me) > TOL || typeBad(me)) {
            await key('Escape', 'Esc (žymėjimo įrankis)');
            if ((await st(() => (N.App.sel || {}).id)) !== me.id) await clickAt([me.x, me.y], 'Pažymėti angą ' + o.id);
            if ((await st(() => (N.App.sel || {}).id)) === me.id) {
              if (o.kind === 'door' && me.type !== o.type && (await vis(`[data-dtype="${o.type}"]`))) await click(`[data-dtype="${o.type}"]`, 'Durų tipas skydelyje: ' + o.type);
              if (o.kind === 'window' && me.style !== o.style && (await vis(`[data-wstyle="${o.style}"]`))) await click(`[data-wstyle="${o.style}"]`, 'Lango tipas skydelyje: ' + o.style);
              me = (await opsNow()).find((x) => x.id === me.id);
              if (Math.abs(me.w - o.w) > 1 && (await vis('#f-ow'))) await fill('#f-ow', o.w, 'Angos plotis, cm');
              if (Math.abs(me.h - o.h) > 1 && (await vis('#f-oh'))) await fill('#f-oh', o.h, 'Angos aukštis, cm');
              if (Math.abs((me.sill || 0) - (o.sill || 0)) > 1 && (await vis('#f-os'))) await fill('#f-os', o.sill, 'Palangė, cm');
              me = (await opsNow()).find((x) => x.id === me.id) || me;
              if (Math.hypot(me.x - q[0], me.y - q[1]) > TOL && (await vis('#ui-off'))) {
                const cur = +(await pg.inputValue('#ui-off')), along = await st(([id, q]) => { const p = N.App.p, o = p.openings.find((x) => x.id === id), g = N.levelGeom(p, o.level), at = g.openings.find((x) => x.o.id === id); if (!at || !at.wall) return null; const w = at.wall, L = N.G.dist(w.a, w.b), u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L]; return { now: at.along, want: (q[0] - w.a[0]) * u[0] + (q[1] - w.a[1]) * u[1] }; }, [me.id, q]);
                if (along) await fill('#ui-off', Math.round(cur + (along.want - along.now)), 'Atstumas nuo sienos pradžios, cm');
              }
              me = (await opsNow()).find((x) => x.id === me.id) || me;
            }
          }
          const d = dev(me), tb = typeBad(me);
          item('opening', o.id, d <= TOL && !tb ? 'ok' : 'netikslu', { kind: o.kind, at: [o.x, o.y], devCm: Math.round(d), want: `${o.kind === 'door' ? o.type : o.style} ${o.w}×${o.h}/${o.sill || 0}`, got: `${me.type || me.style} ${me.w}×${me.h}/${me.sill || 0}`, typeOk: !tb, note: [o.note, d > TOL && placeMsg && /[Ll]ang|[Dd]ur|ang[aoų]|perstum|sustabdyt|siena/.test(placeMsg) ? 'programa: ' + placeMsg : ''].filter(Boolean).join('; ') || undefined, gotAt: d > TOL ? [Math.round(me.x - O[0]), Math.round(me.y - O[1])] : undefined });
        } catch (e) { item('opening', o.id, 'neimanoma', { kind: o.kind, at: [o.x, o.y], why: e.message.slice(0, 160) }); await pg.keyboard.press('Escape'); }
      }
    }
    await key('Escape', 'Esc');

    // ---- laiptai ----
    for (const s of spec.stairs) {
      try {
        if ((await st(() => N.App.level)) !== s.level) await click(`[data-lv="${s.level}"]`, `Aukštas ${s.level}`, { wait: 500 });
        const before = await st(() => N.App.p.items.map((i) => i.id));
        await click('#dock [data-tool="stairs"]', 'Įrankis: Laiptai', { wait: 500 });
        await click(`[data-cat="${s.cat}"]`, 'Laiptų tipas: ' + s.cat, { wait: 400 });
        await clickAt(W([s.x, s.y]), 'Padėti laiptus');
        let me = await st((b) => { const it = N.App.p.items.find((i) => !b.includes(i.id) && (N.ITEMS[i.cat] || {}).stairs); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, before);
        if (!me) { item('stairs', s.id, 'neimanoma', { cat: s.cat, why: 'laiptai nepadėti' + ((await toast()) ? ': ' + (await toast()) : '') }); await pg.keyboard.press('Escape'); continue; }
        await key('Escape', 'Esc');
        // posūkis: mygtukas „Pasukti“ (90° žingsniais)
        let guard = 0;
        while (s.cat !== 'stairs-spiral' && (((Math.round(me.rot) % 360) + 360) % 360) !== (((s.rot % 360) + 360) % 360) && guard++ < 4) {
          if ((await st(() => (N.App.sel || {}).id)) !== me.id) await clickAt([me.x, me.y], 'Pažymėti laiptus');
          if ((await st(() => (N.App.sel || {}).id)) !== me.id) { H.errors.push('laiptų nepavyko pažymėti spustelėjus – posūkis nepakeistas'); break; }
          if (!(await click('[data-mini="rot"]', 'Pasukti laiptus 90°', { optional: true }))) break;
          me = await st((id) => { const it = N.App.p.items.find((i) => i.id === id); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, me.id); if (!me) break;
        }
        if (!me) { item('stairs', s.id, 'neimanoma', { cat: s.cat, why: 'laiptai dingo pasukus' }); continue; }
        // matmenys: laukai „Plotis“ / „Ilgis“ pažymėjus laiptus
        if (Math.abs(me.w - s.w) > TOL || Math.abs(me.d - s.d) > TOL) {
          if ((await st(() => (N.App.sel || {}).id)) !== me.id) await clickAt([me.x, me.y], 'Pažymėti laiptus');
          const selOk = (await st(() => (N.App.sel || {}).id)) === me.id;
          if (!selOk) H.errors.push('laiptų nepavyko pažymėti spustelėjus – matmenys nepakeisti');
          if (selOk && Math.abs(me.w - s.w) > TOL && (await vis('#f-iw'))) await fill('#f-iw', s.w, 'Laiptų plotis, cm');
          if (selOk && Math.abs(me.d - s.d) > TOL && (await vis('#f-id'))) await fill('#f-id', s.d, 'Laiptų ilgis, cm');
          me = (await st((id) => { const it = N.App.p.items.find((i) => i.id === id); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, me.id)) || me;
        }
        // pusaukščio laiptai (split-level): laukai „aukštis“ / „pradžia“ laiptų skydelyje (P 0c7b6b71: it.rise, it.z0)
        if (s.fromZ != null) {
          if ((await st(() => (N.App.sel || {}).id)) !== me.id) await clickAt([me.x, me.y], 'Pažymėti laiptus');
          const lvZ = await st((li) => N.levelZ(N.App.p, li), s.level), rise = Math.abs(s.toZ - s.fromZ), z0 = Math.min(s.fromZ, s.toZ) - lvZ;
          if ((await st(() => (N.App.sel || {}).id)) === me.id && (await vis('[data-pz="rise"]'))) {
            await fill('[data-pz="rise"]', rise, 'Laiptų aukštis (pakilimas), cm');
            if (await vis('[data-pz="z0"]')) await fill('[data-pz="z0"]', z0, 'Laiptų pradžia nuo aukšto grindų, cm');
            const g = await st((id) => { const it = N.App.p.items.find((i) => i.id === id); return it ? { rise: it.rise, z0: it.z0 || 0 } : null; }, me.id);
            item('stairs-rise', s.id, g && Math.abs((g.rise || 0) - rise) <= TOL && Math.abs(g.z0 - z0) <= TOL ? 'ok' : 'netikslu', { want: `pakilimas ${rise}, pradžia ${z0}`, got: g ? `pakilimas ${g.rise}, pradžia ${g.z0}` : '', note: (await toast()) || undefined });
            me = (await st((id) => { const it = N.App.p.items.find((i) => i.id === id); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, me.id)) || me;
          } else item('stairs-rise', s.id, 'neimanoma', { want: `pakilimas ${rise} cm (pusaukštis)`, why: 'laiptų skydelyje nėra pakilimo aukščio lauko arba laiptų nepavyko pažymėti' });
        }
        // vietos laukais X / Y netaisome: įvedus tik X laiptai trumpam atsiduria negalimoje vietoje ir programa juos grąžina
        const q = W([s.x, s.y]), dpos = Math.hypot(me.x - q[0], me.y - q[1]), dsz = Math.max(Math.abs(me.w - s.w), Math.abs(me.d - s.d)), rotOk = s.cat === 'stairs-spiral' || (((Math.round(me.rot) - s.rot) % 360) + 360) % 360 === 0;
        const rise = s.fromZ != null ? ` (pakilimas ${s.toZ - s.fromZ} cm)` : '';
        item('stairs', s.id, dpos <= TOL && dsz <= TOL && rotOk && me.cat === s.cat ? 'ok' : 'netikslu', { cat: s.cat, got: `${me.cat} ${me.w}×${me.d} rot ${me.rot}`, want: `${s.w}×${s.d} rot ${s.rot}${rise}`, devCm: Math.round(Math.max(dpos, dsz)), rotOk, note: ((t) => (/[Ll]aipt/.test(t) ? t : undefined))(await toast()) });
      } catch (e) { item('stairs', s.id, 'neimanoma', { cat: s.cat, why: e.message.slice(0, 160) }); await pg.keyboard.press('Escape'); }
    }

    // ---- pastogės sienelė ----
    for (const L of spec.levels.filter((l) => l.knee != null)) {
      try {
        if ((await st(() => N.App.level)) !== L.idx) await click(`[data-lv="${L.idx}"]`, `Aukštas ${L.idx}`, { wait: 500 });
        await tool('select'); await key('Escape', 'Esc (aukšto skydelis)');
        if (!(await vis('#f-knee-on'))) throw new Error('pastogės jungiklio nėra (stogo tipas?)');
        if (!(await pg.isChecked('#f-knee-on'))) await click('#f-knee-on', 'Pastogė: pusiau aukštas', { wait: 500 });
        await fill('#f-knee', L.knee, 'Pastogės sienelė, cm');
        const got = await st((li) => { const l = N.getLevel(N.App.p, li); return l.knee0 ? 0 : l.knee; }, L.idx);
        item('knee', 'L' + L.idx, Math.abs(got - L.knee) <= 1 ? 'ok' : 'netikslu', { want: L.knee, got });
      } catch (e) { H.pendingKnee = L; H.kneeErr = e.message; }
    }

    // ---- lauko zonos žemės lygyje (terasos, atviros verandos): Aplinka → „Zona“ / „Laisva zona“ ----
    const outs = spec.rooms.filter((r) => r.outdoor);
    for (const r of outs) {
      if (r.onRoof || r.level !== 0) { item('room', r.id, 'nebandyta', { name: r.name, outdoor: true, why: 'terasa ne žemės lygyje (ant stogo / virš kito aukšto): zonų įrankis braižo tik 1 a. lygyje; tikrinama per ypatybę „roof-terrace“' }); continue; }
      try {
        if (!(await vis('#dock [data-tool="zone"]'))) await click('[data-step="ext"]', 'Zona: Aplinka', { wait: 1200 });
        await fit();
        const before = (await roomsNow()).map((x) => x.id), P = r.pts.map(W), xs2 = P.map((q) => q[0]), ys2 = P.map((q) => q[1]);
        const rect = P.length === 4 && P.every((q) => (q[0] === Math.min(...xs2) || q[0] === Math.max(...xs2)) && (q[1] === Math.min(...ys2) || q[1] === Math.max(...ys2)));
        await click(`#dock [data-tool="${rect ? 'zone' : 'zonepoly'}"]`, 'Įrankis: ' + (rect ? 'Zona' : 'Laisva zona'), { wait: 400 });
        const zt = r.type === 'terrace' ? 'terrace' : r.type;
        if ((await st(() => N.App.zoneType)) !== zt && (await vis(`[data-zt="${zt}"]`))) await click(`[data-zt="${zt}"]`, 'Zonos tipas: ' + zt);
        if (rect) await drag([Math.min(...xs2), Math.min(...ys2)], [Math.max(...xs2), Math.max(...ys2)], `Zona „${r.name}“ tempiant`);
        else { for (let i = 0; i < P.length; i++) await clickAt(P[i], `„${r.name}“ viršūnė ${i + 1}`); await key('Enter', 'Enter – užbaigti zoną'); }
        await pause(300);
        const nw = (await roomsNow()).filter((x) => !before.includes(x.id));
        if (!nw.length) { item('room', r.id, 'neimanoma', { name: r.name, outdoor: true, why: 'zona nesukurta' + ((await toast()) ? ': ' + (await toast()) : '') }); await pg.keyboard.press('Escape'); continue; }
        const me = nw.sort((x, y) => devPts(P, x.pts) - devPts(P, y.pts))[0]; idMap[r.id] = me.id;
        const d = devPts(P, me.pts), tt = await toast();
        item('room', r.id, d <= TOL ? 'ok' : 'netikslu', { name: r.name, outdoor: true, devCm: Math.round(d), typeOk: me.type === r.type, note: tt && /perkelt|negali|už sklypo|dengti/i.test(tt) ? tt : undefined });
        await key('Escape', 'Esc');
      } catch (e) { item('room', r.id, 'neimanoma', { name: r.name, outdoor: true, why: e.message.slice(0, 160) }); await pg.keyboard.press('Escape'); }
    }
    if (outs.length) await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 });

    // ---- stogas ----
    if (spec.roof) {
      try {
        await click('[data-step="out"]', 'Zona: Išorė', { wait: 1500 });
        await click('[data-extab="roof"]', 'Skirtukas: Stogas', { optional: true, wait: 500 });
        const R = spec.roof;
        if ((await st(() => N.App.p.roof.type)) !== R.type) await click(`[data-roof="${R.type}"]`, 'Stogo tipas: ' + R.type, { wait: 800 });
        if (R.pitch != null && (await vis('#f-pitch')) && +(await pg.inputValue('#f-pitch')) !== R.pitch) await fill('#f-pitch', R.pitch, 'Nuolydis, °');
        if (R.overhang != null && (await vis('#f-over')) && +(await pg.inputValue('#f-over')) !== R.overhang) await fill('#f-over', R.overhang, 'Karnizas, cm');
        const g = await st(() => { const p = N.App.p, r = p.roof; let ax = null; try { const m = N.RoofGeo.model(p), mr = m.roofs.find((x) => x.id === 'main'); const rd = mr && mr.lines && mr.lines.ridge && mr.lines.ridge[0]; if (rd) ax = Math.abs(rd.b[0] - rd.a[0]) >= Math.abs(rd.b[1] - rd.a[1]) ? 'x' : 'y'; } catch (e) {} return { type: r.type, pitch: r.pitch, overhang: r.overhang, ridge: r.ridge || 'auto', ax }; });
        let ridgeOk = !R.ridge || !g.ax || g.ax === R.ridge, ridgeNote = '';
        if (R.ridge && g.ax && g.ax !== R.ridge) {
          const want = g.ridge === 'across' ? 'along' : 'across';
          if (!(await vis(`[data-act="ridge-dir"][data-id="${want}"]`))) { // stogo skydelis atsiranda pažymėjus stogą 3D vaizde
            const pt = await st(() => { try { const v = N.App.v3, cam = v.cam || v.camera, m = N.RoofGeo.model(N.App.p), mr = m.roofs.find((x) => x.id === 'main'), f = mr.faces && mr.faces[0]; if (!f || !cam) return null; const c = f.pts.reduce((s2, q) => [s2[0] + q[0] / f.pts.length, s2[1] + q[1] / f.pts.length, s2[2] + q[2] / f.pts.length], [0, 0, 0]); const V = new THREE.Vector3(c[0] / 100, c[2] / 100, c[1] / 100).project(cam), r = v.renderer.domElement.getBoundingClientRect(); return [r.left + (V.x + 1) / 2 * r.width, r.top + (1 - V.y) / 2 * r.height]; } catch (e) { return null; } });
            if (pt) { await pg.mouse.dblclick(pt[0], pt[1]); act('Dukart spustelėti stogą 3D vaizde (pažymėti)'); await pause(700); }
          }
          if (await vis(`[data-act="ridge-dir"][data-id="${want}"]`)) { await click(`[data-act="ridge-dir"][data-id="${want}"]`, 'Kraigo kryptis: ' + want, { wait: 700 }); }
          else ridgeNote = 'kraigo krypties valdiklio nematyti';
          const g2 = await st(() => { try { const m = N.RoofGeo.model(N.App.p), mr = m.roofs.find((x) => x.id === 'main'); const rd = mr.lines.ridge[0]; return Math.abs(rd.b[0] - rd.a[0]) >= Math.abs(rd.b[1] - rd.a[1]) ? 'x' : 'y'; } catch (e) { return null; } });
          ridgeOk = g2 === R.ridge;
        }
        const g3 = await st(() => { const r = N.App.p.roof; return { type: r.type, pitch: r.pitch, overhang: r.overhang }; });
        const ok = g3.type === R.type && (R.pitch == null || Math.abs(g3.pitch - R.pitch) <= 1) && (R.overhang == null || Math.abs((g3.overhang || 0) - R.overhang) <= TOL);
        item('roof', 'main', ok && ridgeOk ? 'ok' : 'netikslu', { want: `${R.type} ${R.pitch || ''}° karnizas ${R.overhang || 0} kraigas ${R.ridge || '-'}`, got: `${g3.type} ${g3.pitch}° karnizas ${g3.overhang} kraigas ${ridgeOk ? R.ridge || '-' : 'kitas'}`, note: ridgeNote || (await toast()) || undefined });
        if (R.eaveZ != null) item('roof-eave-height', 'main', 'nebandyta', { want: R.eaveZ, why: 'stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma' });
        // atskiri stogai
        for (const [k, P] of (spec.roofs || []).entries()) {
          try {
            if (!(await vis('[data-rpadd="1"]'))) { // pažymėjus stogą 3D vaizde Esc jo neatžymi ir skirtukai dingsta – grįžtama per kitą zoną
              await key('Escape', 'Esc (atžymėti stogą)');
              if (!(await vis('[data-rpadd="1"]'))) { if (!H.roofTrap) { H.roofTrap = true; H.errors.push('Išorė: pažymėjus stogą 3D vaizde Esc jo neatžymi, skirtukai (Stogas / Fasadas) dingsta – grįžta tik išėjus į kitą zoną (+2 veiksmai)'); } await click('[data-step="plan"]', 'Zona: Planas (atžymėti stogą)', { wait: 600 }); await click('[data-step="out"]', 'Zona: Išorė', { wait: 1200 }); await click('[data-extab="roof"]', 'Skirtukas: Stogas', { optional: true, wait: 500 }); }
            }
            const ids = P.rooms.map((nm) => { const r = spec.rooms.find((x) => x.name === nm); return r && idMap[r.id]; }).filter(Boolean);
            if (ids.length !== P.rooms.length) { item('roof-part', 'part' + (k + 1), 'neimanoma', { want: P.type, why: 'ne visi dalies kambariai sukurti' }); continue; }
            const outdoor = P.rooms.some((nm) => (spec.rooms.find((x) => x.name === nm) || {}).outdoor);
            await click('[data-rpadd="1"]', 'Pridėti atskirą stogą', { wait: 600 });
            const boxes = await pg.$$eval('dialog[open] input[name="rr"]', (els) => els.map((e) => ({ v: e.value, c: e.checked })));
            for (const id of ids) if (!boxes.some((x) => x.v === id)) throw new Error('dialoge nėra patalpos (programa leidžia tik patalpas, virš kurių nėra kito aukšto)');
            for (const bx of boxes) if (bx.c !== ids.includes(bx.v)) await click(`dialog[open] input[name="rr"][value="${bx.v}"]`, (ids.includes(bx.v) ? 'Pažymėti' : 'Atžymėti') + ' patalpą dialoge');
            const tsel = 'select[name="rt"]';
            if (await vis(tsel)) { const opts = await pg.$$eval(tsel + ' option', (os) => os.map((o) => o.value)); if (opts.includes(P.type)) { await pg.selectOption(tsel, P.type); act('Atskiro stogo tipas: ' + P.type); } else throw new Error(`atskiro stogo tipo „${P.type}“ nėra (yra: ${opts.join(', ')})`); }
            await click('dialog[open] button[value="ok"]', 'Sukurti atskirą stogą', { wait: 900 });
            if (P.pitch != null && (await vis('#f-rppitch'))) await fill('#f-rppitch', P.pitch, 'Atskiro stogo nuolydis');
            if (P.overhang != null && (await vis('#f-rpov'))) await fill('#f-rpov', P.overhang, 'Atskiro stogo karnizas');
            if (P.ridgeDrop && (await vis('[data-act="ridge-drop"]'))) await fill('[data-act="ridge-drop"]', P.ridgeDrop, 'Kraigas žemesnis, cm');
            const got = await st((ids) => { const R = (N.App.p.roofs || []).find((r) => ids.every((i) => r.rooms.includes(i))); return R ? { type: R.type, pitch: R.pitch, overhang: R.overhang, ridgeDrop: R.ridgeDrop || 0, parapet: R.parapet } : null; }, ids);
            const ok2 = got && got.type === P.type && (P.pitch == null || Math.abs(got.pitch - P.pitch) <= 1) && (P.overhang == null || Math.abs(got.overhang - P.overhang) <= TOL) && (!P.ridgeDrop || Math.abs(got.ridgeDrop - P.ridgeDrop) <= TOL);
            item('roof-part', 'part' + (k + 1), !got ? 'neimanoma' : ok2 ? 'ok' : 'netikslu', { want: `${P.type} ${P.pitch || ''}° ${P.ridgeDrop ? 'kraigas −' + P.ridgeDrop : ''}`, got: got ? `${got.type} ${got.pitch}° −${got.ridgeDrop}` : '', note: P.note });
          } catch (e) { item('roof-part', 'part' + (k + 1), 'neimanoma', { want: P.type, why: e.message.slice(0, 200) }); const no = 'dialog[open] button[value="no"]'; if (await vis(no)) await pg.click(no); else await pg.keyboard.press('Escape'); }
        }
      } catch (e) { item('roof', 'main', 'neimanoma', { why: e.message.slice(0, 200) }); }
    }
    // ---- ypatybės (išorės architektūra, stogo langai, bendra siena) ----
    const SIDE = { north: 'N', south: 'S', west: 'W', east: 'E' }, ARCH = { bay: 'bay', balcony: 'balcony', 'french-balcony': 'juliet', porch: 'porch', carport: 'carport', 'veranda-glazed': 'conservatory', conservatory: 'conservatory', 'corner-window': 'cornerwin', pergola: 'pergola' };
    const top = Math.max(...spec.levels.map((l) => l.idx));
    for (const F of spec.features) {
      try {
        if (F.kind === 'skylight' || F.kind === 'dormer') {
          if (!(await vis('[data-act="tool-roofwin"]'))) { await click('[data-step="out"]', 'Zona: Išorė', { wait: 900, optional: true }); await click('[data-extab="roof"]', 'Skirtukas: Stogas', { optional: true }); }
          const before = await st(() => (N.roofWindows ? N.roofWindows(N.App.p) : []).map((q) => q.id));
          await click('[data-act="tool-roofwin"]', 'Pridėti stogo langą', { wait: 500 });
          const pres = await st(() => [...document.querySelectorAll('[data-rwpre]')].map((e) => { const k = e.dataset.rwpre, d = N.ROOF_WIN[k] || {}; return { k, kind: d.kind, w: d.w, h: d.h || 0 }; }));
          const cand = pres.filter((x) => (F.kind === 'skylight' ? x.kind === 'skylight' : x.kind === 'dormer' && new RegExp('^dormer-' + (F.roof || 'gable')).test(x.k)));
          const pre = (cand.sort((a, b) => Math.abs(a.w - F.w) + (F.kind === 'skylight' ? Math.abs(a.h - F.h) : 0) - (Math.abs(b.w - F.w) + (F.kind === 'skylight' ? Math.abs(b.h - F.h) : 0)))[0] || {}).k;
          if (!pre) throw new Error('nėra tinkamo stogo lango ruošinio');
          await click(`[data-rwpre="${pre}"]`, 'Stogo lango ruošinys: ' + pre);
          if ((await st(() => N.App.level)) !== top && (await vis(`[data-lv="${top}"]`))) await click(`[data-lv="${top}"]`, 'Aukštas ' + top, { wait: 400 });
          await clickAt(W([F.x, F.y]), `${F.kind === 'skylight' ? 'Stoglangis' : 'Stogo langas su iškyša'} plane`);
          const me = await st((b) => { const q = (N.roofWindows ? N.roofWindows(N.App.p) : []).find((x) => !b.includes(x.id)), d = q ? N.ROOF_WIN[q.preset] || {} : {}; return q ? { id: q.id, x: q.x, y: q.y, w: d.w, h: d.h || 0, kind: d.kind || '' } : null; }, before);
          await key('Escape', 'Esc');
          if (!me) { item(F.kind, F.id, 'neimanoma', { why: 'stogo langas nepadėtas' + ((await toast()) ? ': ' + (await toast()) : '') }); continue; }
          const q = W([F.x, F.y]), d = Math.max(Math.hypot(me.x - q[0], me.y - q[1]), Math.abs((me.w || 0) - F.w), F.kind === 'skylight' ? Math.abs((me.h || 0) - F.h) : 0);
          item(F.kind, F.id, d <= TOL ? 'ok' : 'netikslu', { want: `${F.w}×${F.h} @${F.x},${F.y}`, got: `${me.w}×${me.h} @${Math.round(me.x - O[0])},${Math.round(me.y - O[1])} ${me.kind}`, devCm: Math.round(d), preset: pre, why: d > TOL ? 'stogo langai – tik paruošti dydžiai (laisvo pločio / aukščio lauko nėra)' : undefined });
        } else if ({ bay: 1, balcony: 1, 'french-balcony': 1, porch: 1 }[F.kind] && (await st(() => Object.keys(N.ITEMS).some((k) => N.ITEMS[k].arch)))) {
          // erkeris / balkonas / prancūziškas balkonas / prieangis – kaip plano daiktas iš katalogo grupės „Architektūra“ (dedamas ten, kur spustelėta; matmenys – daikto laukai)
          const tp = { bay: 'bay', balcony: 'balcony', 'french-balcony': 'juliet', porch: 'porch' }[F.kind], lv = F.level || 0;
          await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 });
          if ((await st(() => N.App.level)) !== lv) await click(`[data-lv="${lv}"]`, `Aukštas ${lv}`, { wait: 500 });
          await fit();
          const cats = await st((tp) => Object.keys(N.ITEMS).filter((k) => N.ITEMS[k].arch && N.ITEMS[k].arch.type === tp).map((k) => ({ k, w: N.ITEMS[k].w, d: N.ITEMS[k].d, name: N.ITEMS[k].name })), tp);
          const wantD = F.depth != null ? F.depth : F.d, sh = F.shape === 'trapezoid' ? /trap/ : F.columns ? /kolon|stulp/ : null;
          const pick = cats.slice().sort((a, b) => { const sc = (c) => (sh && !sh.test(c.k) ? 300 : 0) + Math.abs(c.w - (F.w || c.w)) + Math.abs(c.d - (wantD || c.d)); return sc(a) - sc(b); })[0];
          if (!pick) throw new Error('kataloge nėra „Architektūra“ daikto tipui ' + tp);
          const before = await st(() => N.App.p.items.map((i) => i.id));
          await click('#dock [data-tool="furniture"]', 'Įrankis: Baldai (katalogas)', { wait: 600 });
          if (await vis('#f-cq')) await fill('#f-cq', pick.name.split(' – ')[0], 'Katalogo paieška');
          if (!(await vis(`[data-cat="${pick.k}"]`))) throw new Error('katalogo sąraše nerastas daiktas ' + pick.k);
          await click(`[data-cat="${pick.k}"]`, 'Katalogas: ' + pick.name.slice(0, 40), { wait: 400 });
          await clickAt(W([F.x, F.y]), `${F.kind}: padėti plane`);
          const msg = await toast();
          let it = await st((b) => { const i = N.App.p.items.find((x) => !b.includes(x.id)); return i ? { id: i.id, x: i.x, y: i.y, cat: i.cat } : null; }, before);
          if (!it) { item(F.kind, F.id, 'neimanoma', { why: 'daiktas nepadėtas' + (msg ? ': ' + msg : '') }); await pg.keyboard.press('Escape'); continue; }
          await key('Escape', 'Esc');
          const dimsNow = () => st((id) => { const i = N.App.p.items.find((x) => x.id === id); if (!i) return null; const d = N.itemDims(i), a = N.IsoreArch.list(N.App.p).find((q) => q.id === id || q.item === id); return { w: d.w, d: d.d, x: i.x, y: i.y, level: i.level, arch: a ? { w: a.w, d: a.d, c: [a.a[0] + (a.u[0] * a.w) / 2, a.a[1] + (a.u[1] * a.w) / 2], u: a.u, level: a.level, variant: a.variant } : null }; }, it.id);
          let g = await dimsNow();
          if (g && ((F.w && Math.abs(g.w - F.w) > TOL) || (wantD && Math.abs(g.d - wantD) > TOL))) {
            if ((await st(() => (N.App.sel || {}).id)) !== it.id) await clickAt([g.x, g.y], `Pažymėti ${F.kind}`);
            if ((await st(() => (N.App.sel || {}).id)) === it.id) { if (F.w && Math.abs(g.w - F.w) > TOL && (await vis('#f-iw'))) await fill('#f-iw', F.w, `${F.kind}: plotis, cm`); if (wantD && Math.abs(g.d - wantD) > TOL && (await vis('#f-id'))) await fill('#f-id', wantD, `${F.kind}: gylis, cm`); }
            else H.errors.push(`${F.kind}: padėto elemento nepavyko pažymėti spustelėjus – matmenys nepakeisti`);
            g = (await dimsNow()) || g;
          }
          const A2 = g && g.arch, q = W([F.x, F.y]);
          if (!A2) { item(F.kind, F.id, 'netikslu', { want: `${F.w || '-'}×${wantD || '-'} @${F.x},${F.y}`, got: 'daiktas padėtas, bet fasado elementas nesusidarė (neprisitraukė prie išorinės sienos)', devCm: 999 }); continue; }
          const along = Math.abs((A2.c[0] - q[0]) * A2.u[0] + (A2.c[1] - q[1]) * A2.u[1]), perp = Math.abs((A2.c[0] - q[0]) * -A2.u[1] + (A2.c[1] - q[1]) * A2.u[0]);
          const dv = [F.kind === 'porch' ? 0 : Math.max(along, perp > 45 ? perp : 0)]; if (F.w) dv.push(Math.abs(A2.w - F.w)); if (wantD) dv.push(Math.abs(A2.d - wantD)); if (A2.level !== lv) dv.push(999);
          const d = Math.max(...dv);
          item(F.kind, F.id, d <= TOL ? 'ok' : 'netikslu', { want: `${F.w || '-'}×${wantD || '-'} @${F.x},${F.y} a.${lv}${F.shape ? ' ' + F.shape : ''}`, got: `${A2.w}×${A2.d} @${Math.round(A2.c[0] - O[0])},${Math.round(A2.c[1] - O[1])} a.${A2.level} (${A2.variant})`, devCm: Math.round(d), via: 'plano daiktas „Architektūra“' });
        } else if (ARCH[F.kind]) {
          const ty = ARCH[F.kind];
          if (!(await vis('[data-aopen="1"]'))) await click('[data-step="out"]', 'Zona: Išorė', { wait: 900, optional: true });
          if (!(await vis(`[data-aadd="${ty}"]`))) await click('[data-aopen="1"]', 'Architektūra (erkeris, balkonas…)', { wait: 600 });
          // pusė: iš ypatybės „wall“ arba pagal artimiausią namo kraštą
          let side = SIDE[F.wall || F.side];
          if (!side && F.x != null) { const dN = F.y - bb.y0, dS = bb.y1 - F.y, dW = F.x - bb.x0, dE = bb.x1 - F.x, m = Math.min(dN, dS, dW, dE); side = m === dN ? 'N' : m === dS ? 'S' : m === dW ? 'W' : 'E'; }
          if (!side && F.corner) side = 'N';
          if (!side) side = 'S';
          const before = await st(() => N.IsoreArch.list(N.App.p).map((a) => a.id));
          await click(`[data-aside="${ty}:${side}"]`, `${F.kind}: pusė ${side}`);
          await click(`[data-aadd="${ty}"]`, `${F.kind}: Pridėti`, { wait: 800 });
          const me = await st((b) => { const a = N.IsoreArch.list(N.App.p).find((x) => !b.includes(x.id)); if (!a) return null; return { id: a.id, type: a.type, variant: a.variant, level: a.level, w: a.w, d: a.d, c: [a.a[0] + a.u[0] * a.w / 2, a.a[1] + a.u[1] * a.w / 2], n: a.n, u: a.u }; }, before);
          const msg = await toast();
          if (!me) { item(F.kind, F.id, 'neimanoma', { why: 'elementas nepridėtas' + (msg ? ': ' + msg : '') }); continue; }
          const dv = [];
          if (F.x != null && F.y != null && F.kind !== 'porch') { const q2 = W([F.x, F.y]), al = Math.abs((me.c[0] - q2[0]) * me.u[0] + (me.c[1] - q2[1]) * me.u[1]), pp = Math.abs((me.c[0] - q2[0]) * -me.u[1] + (me.c[1] - q2[1]) * me.u[0]); dv.push(Math.max(al, pp > 45 + (F.depth || 0) / 2 ? pp : 0)); }
          if (F.w != null) dv.push(Math.abs(me.w - F.w));
          if (F.depth != null || F.d != null) dv.push(Math.abs(me.d - (F.depth != null ? F.depth : F.d)));
          if (F.level != null && me.level !== F.level) dv.push(999);
          const d = dv.length ? Math.max(...dv) : 0;
          const ctl = await vis('[data-apar], [data-aw], [data-ad], #f-aw, #f-ad');
          item(F.kind, F.id, d <= TOL ? 'ok' : 'netikslu', { want: `${F.w || '-'}×${F.depth || F.d || '-'} @${F.x},${F.y} a.${F.level}`, got: `${me.w}×${me.d} @${Math.round(me.c[0] - O[0])},${Math.round(me.c[1] - O[1])} a.${me.level} (${me.variant})`, devCm: Math.round(d), why: d > TOL ? (ctl ? 'matmenų laukai yra, bet nepritaikyti' : 'pridėjus nėra laukų pločiui / gyliui / vietai – tik pusė ir variantas') : undefined });
        } else if (F.kind === 'roof-terrace' && spec.roof && spec.roof.type === 'terrace') {
          const rt = await st(() => N.App.p.roof.type);
          item(F.kind, F.id, rt === 'terrace' ? 'ok' : 'netikslu', { want: 'visas stogas – terasa', got: 'stogo tipas ' + rt });
        } else if (F.kind === 'roof-terrace') {
          // Išorė → Stogas → „Atviros žemesnių aukštų dalys: Terasa ant stogo“ (viena parinktis visam namui)
          if (!(await vis('[data-exposed="terrace"]'))) { await click('[data-step="out"]', 'Zona: Išorė', { wait: 900, optional: true }); await key('Escape', 'Esc'); await click('[data-extab="roof"]', 'Skirtukas: Stogas', { optional: true, wait: 500 }); }
          if (!(await vis('[data-exposed="terrace"]'))) { item(F.kind, F.id, 'neimanoma', { why: 'parinkties „Terasa ant stogo“ nematyti (nėra atvirų žemesnio aukšto dalių arba stogo tipas kitas)' }); continue; }
          await click('[data-exposed="terrace"]', 'Atviros žemesnių aukštų dalys: Terasa ant stogo', { wait: 800 });
          const ex = await st(() => { const p = N.App.p, E = (N.RoofGeo.exposed ? N.RoofGeo.exposed(p) : []).filter((e) => !e.ground); return { mode: p.roof.exposed, n: E.length, area: Math.round(E.reduce((s2, e) => s2 + (e.area || 0), 0) * 10) / 10, levels: E.map((e) => e.level) }; });
          const wantA = F.area || null;
          item(F.kind, F.id, ex.mode === 'terrace' && ex.n > 0 && (!wantA || Math.abs(ex.area - wantA) <= wantA * 0.15) ? 'ok' : ex.n ? 'netikslu' : 'neimanoma', { want: wantA ? wantA + ' m²' : 'terasa ant žemesnio aukšto stogo', got: `atvirų dalių ${ex.n}, ${ex.area} m², aukštai ${ex.levels.join(',')}`, why: ex.n ? (ex.mode === 'terrace' ? 'terasa – visoms atviroms dalims iš karto (atskirai dydžio / turėklo nenustatysi)' : 'parinktis neįsijungė') : 'atvirų žemesnio aukšto dalių nėra' });
        } else if (F.kind === 'party-wall') {
          await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 });
          let n = 0;
          for (const li of F.levels || [0]) {
            if ((await st(() => N.App.level)) !== li) await click(`[data-lv="${li}"]`, `Aukštas ${li}`, { wait: 500 });
            await tool('select');
            // spustelima kiekviena išorinė siena, gulinti ant bendros sienos linijos
            const mids = await st(([a, b, li]) => { const G = N.G; return N.levelGeom(N.App.p, li).walls.filter((w) => w.ext && G.proj(a, b, w.a).d < 12 && G.proj(a, b, w.b).d < 12).map((w) => [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]); }, [W(F.a), W(F.b), li]);
            for (const m of mids.slice(0, 1)) { await clickAt(m, 'Pažymėti bendrą sieną'); if (await vis('#f-party')) { if (!(await pg.isChecked('#f-party'))) await click('#f-party', 'Bendra siena su kaimynu', { wait: 600 }); n++; } }
          }
          const walls = await st(() => (N.Party ? N.Party.walls(N.App.p).length : 0)), nb = await st(() => (N.Party ? N.Party.neighbors(N.App.p).length : 0));
          item(F.kind, F.id, walls >= (F.levels || [0]).length ? 'ok' : n ? 'netikslu' : 'neimanoma', { got: `bendrų sienų ${walls}, kaimyno tūrių ${nb}` });
        }
      } catch (e) { item(F.kind, F.id, 'neimanoma', { why: e.message.slice(0, 200) }); await pg.keyboard.press('Escape'); }
    }
    // pastogės sienelė, jei jungiklis atsirado tik pasirinkus stogą
    if (H.pendingKnee) {
      const L = H.pendingKnee;
      try {
        await click('[data-step="plan"]', 'Zona: Planas', { wait: 700 });
        if ((await st(() => N.App.level)) !== L.idx) await click(`[data-lv="${L.idx}"]`, `Aukštas ${L.idx}`, { wait: 500 });
        await key('Escape', 'Esc (aukšto skydelis)');
        if (!(await vis('#f-knee-on'))) throw new Error('pastogės jungiklio nėra');
        if (!(await pg.isChecked('#f-knee-on'))) await click('#f-knee-on', 'Pastogė: pusiau aukštas', { wait: 600 });
        await fill('#f-knee', L.knee, 'Pastogės sienelė, cm');
        const got = await st((li) => { const l = N.getLevel(N.App.p, li); return l.knee0 ? 0 : l.knee; }, L.idx);
        item('knee', 'L' + L.idx, Math.abs(got - L.knee) <= 1 ? 'ok' : 'netikslu', { want: L.knee, got });
      } catch (e) { item('knee', 'L' + L.idx, 'neimanoma', { want: L.knee, why: e.message.slice(0, 160) }); }
    }
    // ---- aukštų suvestinė ----
    for (const L of spec.levels) { const g = await st((li) => { const l = N.getLevel(N.App.p, li); return l ? { h: l.height, s: l.slab } : null; }, L.idx); item('level', 'L' + L.idx, !g ? 'neimanoma' : g.h === L.height && g.s === L.slab ? 'ok' : 'netikslu', { want: `${L.height}/${L.slab}`, got: g ? `${g.h}/${g.s}` : '' }); }
    // ---- galutinė kambarių patikra (kiti veiksmai galėjo juos pakeisti) ----
    const fin = await roomsNow();
    for (const it of H.items.filter((x) => x.kind === 'room' && x.status !== 'neimanoma' && x.status !== 'nebandyta')) {
      const r = spec.rooms.find((x) => x.id === it.id), me = fin.find((x) => x.id === idMap[r.id]);
      if (!me) { it.status = 'neimanoma'; it.why = 'kambarys vėliau dingo (programa jį pašalino)'; continue; }
      const d = devPts(r.pts.map(W), me.pts); if (Math.round(d) !== it.devCm) { it.devCm = Math.round(d); it.status = d <= TOL ? 'ok' : 'netikslu'; it.note = (it.note || '') + ' (pasikeitė po vėlesnių veiksmų)'; }
    }
    H.project = await st(() => ({ rooms: N.App.p.rooms.length, openings: N.App.p.openings.length, items: N.App.p.items.length, roofs: (N.App.p.roofs || []).length, apsaugos: N.Apsaugos.check(N.App.p).map((i) => i.msg).slice(0, 6) }));
    H.idMap = idMap;
    await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 });
    await st(() => N.App.plan.fit && N.App.plan.fit()); await pause(500);
    fs.mkdirSync(path.join(DIR, 'kadrai'), { recursive: true });
    await pg.screenshot({ path: path.join(DIR, 'kadrai', spec.id + '.jpg'), type: 'jpeg', quality: 60 });
  } catch (e) { H.errors.push('NUTRŪKO: ' + e.message.slice(0, 300)); }
  try { await pg.close(); } catch (e) { H.errors.push('naršyklės langas užsidarė pats: ' + e.message.slice(0, 80)); }
  return H;
}

module.exports = { copyHouse, srv, DIR };
if (require.main === module) (async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const idx = JSON.parse(fs.readFileSync((fs.existsSync(path.join(DIR, 'indeksas.json')) ? path.join(DIR, 'indeksas.json') : path.join(DIR, 'namai', 'indeksas.json')), 'utf8')).map((x) => x.id).filter((id) => !ONLY.length || ONLY.some((o) => id.startsWith(o)));
  const outD = path.join(DIR, 'rezultatai'); fs.mkdirSync(outD, { recursive: true });
  for (const id of idx) {
    const spec = JSON.parse(fs.readFileSync(path.join(DIR, 'namai', id + '.json'), 'utf8'));
    const t0 = Date.now(), H = await copyHouse(b, spec);
    H.sec = Math.round((Date.now() - t0) / 1000);
    const c = (s) => H.items.filter((x) => x.status === s).length;
    console.log(`${id}: veiksmų ${H.clicks}, ok ${c('ok')}, netikslu ${c('netikslu')}, neįmanoma ${c('neimanoma')}, nebandyta ${c('nebandyta')}; klaidų ${H.errors.length}; ${H.sec} s`);
    if (process.env.AK_V) { H.items.filter((x) => x.status !== 'ok').forEach((x) => console.log('   ', JSON.stringify(x).slice(0, 300))); H.errors.slice(0, 12).forEach((x) => console.log('   !', x.slice(0, 240))); }
    fs.writeFileSync(path.join(outD, id + '.json'), JSON.stringify(H, null, 1) + '\n');
  }
  await b.close(); srv.close();
})();
