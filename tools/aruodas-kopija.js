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
    const selectAt = async (pt, id, label) => {
      if ((await st(() => (N.App.sel || {}).id)) === id) return true;
      await clickAt(pt, label);
      if ((await st(() => (N.App.sel || {}).id)) === id) return true;
      const A = await scr(pt); await pg.mouse.dblclick(A[0], A[1]); act(label + ' (dukart)'); await pause(350);
      return (await st(() => (N.App.sel || {}).id)) === id;
    };
    const tool = async (t) => { if ((await st(() => N.App.plan.tool)) !== t) await click(`#dock [data-tool="${t}"]`, 'Įrankis: ' + t); };
    const roomsNow = () => st(() => N.App.p.rooms.map((r) => ({ id: r.id, level: r.level, type: r.type, pts: r.pts, floorOff: r.floorOff || 0, ceilH: r.ceilH || null })));
    const devPts = (A, B) => { if (!B) return 1e9; let d = 0; for (const a of A) d = Math.max(d, Math.min(...B.map((q) => Math.hypot(q[0] - a[0], q[1] - a[1])))); for (const q of B) d = Math.max(d, Math.min(...A.map((a) => Math.hypot(q[0] - a[0], q[1] - a[1])))); return d; };
    const idMap = {}; // spec room id → programos kambario id
    const noLevel = new Set(); // aukštai, kurių programa neleido sukurti

    // ---- aukštai ----
    const order = spec.levels.map((l) => l.idx).sort((a, b) => (a >= 0 && b >= 0 ? a - b : a < 0 && b < 0 ? b - a : a >= 0 ? -1 : 1));
    for (const li of order) {
      const L = spec.levels.find((l) => l.idx === li);
      try {
        if (li > 0) await click('#addUp', `+ aukštas (${li + 1} a.)`, { wait: 700 });
        if (li < 0) await click('#addDn', `+ rūsys (${li})`, { wait: 700 });
        if (li !== 0 && (await vis('dialog[open] button[value="no"]'))) {
          if ((await vis('dialog[open] [data-eklvmem]')) && !(await pg.isChecked('dialog[open] [data-eklvmem]').catch(() => true))) await click('dialog[open] [data-eklvmem]', 'Dialogas: Prisiminti pasirinkimą (kitą kartą neklausti)');
          await click('dialog[open] button[value="no"]', 'Dialogas: Pradėti tuščią', { wait: 500 });
        }
        if ((await st(() => N.App.level)) !== li) await click(`[data-lv="${li}"]`, `Aukštas ${li}`, { wait: 500 });
        await key('Escape', 'Esc (nieko nepažymėta – aukšto skydelis)');
        const cur = await st((li) => { const l = N.getLevel(N.App.p, li); return l ? { h: l.height, s: l.slab } : null; }, li);
        if (!cur) throw new Error('aukštas nesukurtas');
        if (cur.h !== L.height) await fill('#f-lh', L.height, 'Lubų aukštis, cm');
        if (cur.s !== L.slab && (await vis('#f-ls'))) await fill('#f-ls', L.slab, 'Perdangos storis, cm');
      } catch (e) { H.errors.push(`aukštas ${li}: ${e.message}`); }
      // aukšto sukurti nepavyko (programos riba: aukštai nuo −2 iki +2, N.LEVEL_RANGE) – jo kambariai, angos ir laiptai neįmanomi
      if (!(await st((li) => !!N.getLevel(N.App.p, li), li))) {
        noLevel.add(li); const rng = await st(() => JSON.stringify(N.LEVEL_RANGE || null));
        const why = `aukšto ${li >= 0 ? li + 1 + ' a.' : li} sukurti negalima – programos aukštų ribos ${rng} (daugiausia 3 antžeminiai aukštai ir 2 rūsiai)`;
        spec.rooms.filter((r) => r.level === li).forEach((r) => item('room', r.id, 'neimanoma', { name: r.name, outdoor: r.outdoor || undefined, why }));
        spec.openings.filter((o) => o.level === li).forEach((o) => item(o.kind, o.id, 'neimanoma', { at: [o.x, o.y], why }));
        spec.stairs.filter((x) => x.level === li).forEach((x) => item('stairs', x.id, 'neimanoma', { cat: x.cat, why }));
        continue;
      }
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
    for (const r of spec.rooms.filter((x) => !x.outdoor && !noLevel.has(x.level) && (x.floorZ != null || x.ceilH != null))) {
      if (!idMap[r.id]) continue;
      const lvZ = await st((li) => N.levelZ(N.App.p, li), r.level), L = spec.levels.find((l) => l.idx === r.level);
      const wantOff = r.floorZ != null ? r.floorZ - lvZ : null;
      try {
        if ((await st(() => N.App.level)) !== r.level) await click(`[data-lv="${r.level}"]`, `Aukštas ${r.level}`, { wait: 500 });
        await tool('select');
        const c = r.pts.reduce((s, q) => [s[0] + q[0] / r.pts.length, s[1] + q[1] / r.pts.length], [0, 0]);
        await clickAt(W([c[0] + 40, c[1] + 40]), `Pažymėti „${r.name}“`);
        if ((await st(() => (N.App.sel || {}).id)) !== idMap[r.id]) { await clickAt(W([c[0] - 60, c[1] - 30]), `Pažymėti „${r.name}“ (2 bandymas)`); }
        if ((await st(() => (N.App.sel || {}).id)) !== idMap[r.id]) { await pause(2500); await fit(); await clickAt(W(c), `Pažymėti „${r.name}“ (3 bandymas – palaukus, kol dings pranešimas)`); }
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
            if (made.length) item('ceil-height', r.id, made.every((t) => t === 'void') ? 'ok' : 'neimanoma', { name: r.name, want: r.ceilH, note: `per „Tuštumą“ viršutiniame aukšte (${Math.round(part * 100)} % kambario ploto)` });
            else { // vieno aukšto name / viršutiniame aukšte: aukštesnės lubos tiesiai kambario skydelyje (P b88452e0 – aukštas pakeliamas, kitų patalpų lubos lieka)
              if (!(await vis('#f-ceilh'))) await click('[data-usver="builder"]', 'Versija: Statybininkams (lubų aukščio laukas)', { optional: true, wait: 600 });
              if (await vis('#f-ceilh')) {
                await fill('#f-ceilh', r.ceilH, 'Lubų aukštis patalpoje, cm');
                const got = await st((id) => { const p = N.App.p, q = p.rooms.find((x) => x.id === id); return { h: N.roomCeilH ? N.roomCeilH(p, q) : q.ceilH, lv: (N.getLevel(p, q.level) || {}).height, others: p.rooms.filter((x) => x.level === q.level && x.id !== id && !(N.isOutdoor && N.isOutdoor(x))).map((x) => (N.roomCeilH ? N.roomCeilH(p, x) : x.ceilH)) }; }, idMap[r.id]);
                const okH = Math.abs((got.h || 0) - r.ceilH) <= TOL;
                item('ceil-height', r.id, okH ? 'ok' : 'neimanoma', { name: r.name, want: r.ceilH, got: got.h, devCm: Math.round(Math.abs((got.h || 0) - r.ceilH)), note: `aukšto aukštis po įvedimo ${got.lv} cm; kitų to aukšto patalpų lubos: ${[...new Set(got.others)].join(', ')}`, why: okH ? undefined : `lubos aukštesnės už aukštą (${L.height}) – laukas priėmė ${got.h}` });
              } else item('ceil-height', r.id, 'neimanoma', { name: r.name, want: r.ceilH, why: `lubos aukštesnės už aukštą (${L.height}) – lauko „Lubų aukštis“ nėra` });
            }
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
        if (wo && !(await st(() => !!N.App.p.site.walkout)) && (await vis('#f-swo')) && !(await pg.isChecked('#f-swo'))) { await pg.check('#f-swo', { timeout: 5000 }).catch(() => {}); act('Rūsio išėjimas į kiemą (pakartota – varnelė neužsidėjo)'); await pause(800); }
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
    const opMap = {}; // spec angos id → programos angos id
    const cuSet = async (w, h, sill, win) => { // „Savas lango / durų dydis“ įrankio skydelyje: kiekviena nauja anga iškart tokio dydžio
      if (!(await vis('#f-ekcw'))) return false;
      const rd = () => st(() => { const v = (id) => { const e = document.querySelector(id); return e ? e.value : null; }; return { w: +v('#f-ekcw') || 0, h: +v('#f-ekch') || 0, s: v('#f-ekcs') }; });
      let cur = await rd();
      if (cur.w !== w) { await fill('#f-ekcw', w, 'Savas plotis, cm'); cur = await rd(); }
      if (h && cur.h !== h && (await vis('#f-ekch'))) { await fill('#f-ekch', h, 'Savas aukštis, cm'); cur = await rd(); }
      if (win && sill != null && String(cur.s) !== String(sill) && (await vis('#f-ekcs'))) { await fill('#f-ekcs', sill, 'Sava palangė, cm'); cur = await rd(); }
      return cur.w === w;
    };
    for (const li of order) {
      const ops = spec.openings.filter((o) => o.level === li);
      if (!ops.length || noLevel.has(li)) continue;
      if ((await st(() => N.App.level)) !== li) await click(`[data-lv="${li}"]`, `Aukštas ${li}`, { wait: 500 });
      await fit();
      for (const o of ops) {
        const before = (await opsNow()).map((x) => x.id), q = W([o.x, o.y]);
        try {
          if (o.kind === 'window') {
            await tool('window');
            const wl = o.wall ? Math.hypot(o.wall[1][0] - o.wall[0][0], o.wall[1][1] - o.wall[0][1]) : 1e9, fit1 = presets.filter((a) => a.w <= o.w + 10 && a.w <= wl - 20), fitP = fit1.length ? fit1 : presets.filter((a) => a.w <= wl - 20);
            const pr = (fitP.length ? fitP : presets).slice().sort((a, b) => (a.style === o.style ? 0 : 500) + Math.abs(a.w - o.w) + Math.abs(a.h - o.h) + Math.abs(a.sill - o.sill) - ((b.style === o.style ? 0 : 500) + Math.abs(b.w - o.w) + Math.abs(b.h - o.h) + Math.abs(b.sill - o.sill)))[0];
            if (await vis('#f-ekcw')) { // savas dydis: ruošinys reikalingas tik lango tipui (stiliui)
              const curI = await st(() => N.App.winPreset), curS = (presets[curI] || {}).style;
              if (curS !== o.style && presets.some((a) => a.style === o.style) && (await vis(`[data-wp="${pr.i}"]`))) await click(`[data-wp="${pr.i}"]`, `Lango tipas (ruošinys): ${pr.style}`);
              await cuSet(o.w, o.h, o.sill || 0, true);
            } else if ((await st(() => N.App.winPreset)) !== pr.i || !(await st(() => N.App.winPicked))) { if (!(await vis(`[data-wp="${pr.i}"]`))) await click('#dock [data-tool="window"]', 'Įrankis: Langas (parinktims)'); await click(`[data-wp="${pr.i}"]`, `Lango dydis: ${pr.w}×${pr.h}`); }
          } else {
            await tool('door');
            const base = DT_TOOL.includes(o.type) ? o.type : o.type === 'garage-double' ? 'garage' : /^ext/.test(o.type) ? 'ext-classic' : 'int-flat';
            const dw = DW_TOOL.includes(o.w) ? o.w : 0, needT = (await st(() => N.App.doorType)) !== base, needW = (await st(() => N.App.doorW || 0)) !== dw;
            if ((needT || needW) && !(await vis(`[data-dt="${base}"]`))) await click('#dock [data-tool="door"]', 'Įrankis: Durys (parinktims)');
            if (needT) await click(`[data-dt="${base}"]`, 'Durų tipas: ' + base);
            if (await vis('#f-ekcw')) { const dh = await st((b) => (N.DOOR_TYPES[b] || {}).h || 210, base); await cuSet(o.w, o.h && o.h !== dh ? o.h : (+(await pg.inputValue('#f-ekch').catch(() => '')) ? o.h : 0), null, false); }
            else if (needW && (await vis(`[data-dw="${dw}"]`))) await click(`[data-dw="${dw}"]`, 'Durų plotis: ' + (dw || 'standartinis'));
          }
          await clickAt(q, `${o.kind === 'window' ? 'Langas' : 'Durys'} ${o.id} sienoje`);
          const placeMsg = await toast();
          let now = await opsNow(), nw = now.filter((x) => !before.includes(x.id));
          if (!nw.length) { item('opening', o.id, 'neimanoma', { kind: o.kind, at: [o.x, o.y], why: 'anga nepadėta' + ((await toast()) ? ': ' + (await toast()) : '') }); continue; }
          let me = nw[0]; opMap[o.id] = me.id; if (nw.length > 1) H.errors.push(`padėjus angą ${o.id} atsirado ${nw.length} angos (viena neprašyta)`);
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
      if (noLevel.has(s.level)) continue;
      try {
        if ((await st(() => N.App.level)) !== s.level) await click(`[data-lv="${s.level}"]`, `Aukštas ${s.level}`, { wait: 500 });
        const lvBefore = await st(() => N.App.p.levels.map((l) => l.idx + ':' + N.App.p.rooms.filter((r) => r.level === l.idx).length).join(' '));
        const before = await st(() => N.App.p.items.map((i) => i.id));
        await click('#dock [data-tool="stairs"]', 'Įrankis: Laiptai', { wait: 500 });
        await click(`[data-cat="${s.cat}"]`, 'Laiptų tipas: ' + s.cat, { wait: 400 });
        await clickAt(W([s.x, s.y]), 'Padėti laiptus');
        let me = await st((b) => { const it = N.App.p.items.find((i) => !b.includes(i.id) && (N.ITEMS[i.cat] || {}).stairs); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, before);
        if (!me) { item('stairs', s.id, 'neimanoma', { cat: s.cat, why: 'laiptai nepadėti' + ((await toast()) ? ': ' + (await toast()) : '') }); await pg.keyboard.press('Escape'); continue; }
        { const lvAfter = await st(() => N.App.p.levels.map((l) => l.idx + ':' + N.App.p.rooms.filter((r) => r.level === l.idx).length).join(' ')); if (lvAfter !== lvBefore) H.errors.push(`padėjus laiptus ${s.id} (${s.cat}, aukštas ${s.level}) pasikeitė aukštai / kambarių skaičius: ${lvBefore} → ${lvAfter}` + ((await toast()) ? ' („' + (await toast()).slice(0, 120) + '“)' : '')); }
        // ką tik padėti laiptai lieka pažymėti – taisoma iš karto; Esc tik jei pažymėti neliko (įrankis dar aktyvus)
        if ((await st(() => (N.App.sel || {}).id)) !== me.id) await key('Escape', 'Esc');
        // posūkis: mygtukas „Pasukti“ (90° žingsniais)
        let guard = 0;
        while (s.cat !== 'stairs-spiral' && (((Math.round(me.rot) % 360) + 360) % 360) !== (((s.rot % 360) + 360) % 360) && guard++ < 4) {
          await selectAt([me.x, me.y], me.id, 'Pažymėti laiptus');
          if ((await st(() => (N.App.sel || {}).id)) !== me.id) { H.errors.push('laiptų nepavyko pažymėti spustelėjus – posūkis nepakeistas'); break; }
          if (!(await click('[data-mini="rot"]', 'Pasukti laiptus 90°', { optional: true }))) break;
          me = await st((id) => { const it = N.App.p.items.find((i) => i.id === id); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, me.id); if (!me) break;
        }
        if (!me) { item('stairs', s.id, 'neimanoma', { cat: s.cat, why: 'laiptai dingo pasukus' }); continue; }
        // matmenys: laukai „Plotis“ / „Ilgis“ pažymėjus laiptus
        if (Math.abs(me.w - s.w) > TOL || Math.abs(me.d - s.d) > TOL) {
          await selectAt([me.x, me.y], me.id, 'Pažymėti laiptus');
          const selOk = (await st(() => (N.App.sel || {}).id)) === me.id;
          if (!selOk) H.errors.push('laiptų nepavyko pažymėti spustelėjus – matmenys nepakeisti');
          if (selOk && Math.abs(me.w - s.w) > TOL && (await vis('#f-iw'))) await fill('#f-iw', s.w, 'Laiptų plotis, cm');
          if (selOk && Math.abs(me.d - s.d) > TOL && (await vis('#f-id'))) await fill('#f-id', s.d, 'Laiptų ilgis, cm');
          me = (await st((id) => { const it = N.App.p.items.find((i) => i.id === id); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, me.id)) || me;
        }
        // pusaukščio laiptai (split-level): laukai „aukštis“ / „pradžia“ laiptų skydelyje (P 0c7b6b71: it.rise, it.z0)
        if (s.fromZ != null) {
          await selectAt([me.x, me.y], me.id, 'Pažymėti laiptus');
          const lvZ = await st((li) => N.levelZ(N.App.p, li), s.level), rise = Math.abs(s.toZ - s.fromZ), z0 = Math.min(s.fromZ, s.toZ) - lvZ;
          if ((await st(() => (N.App.sel || {}).id)) === me.id && (await vis('[data-pz="rise"]'))) {
            await fill('[data-pz="rise"]', rise, 'Laiptų aukštis (pakilimas), cm');
            if (await vis('[data-pz="z0"]')) await fill('[data-pz="z0"]', z0, 'Laiptų pradžia nuo aukšto grindų, cm');
            const g = await st((id) => { const it = N.App.p.items.find((i) => i.id === id); return it ? { rise: it.rise, z0: it.z0 || 0 } : null; }, me.id);
            item('stairs-rise', s.id, g && Math.abs((g.rise || 0) - rise) <= TOL && Math.abs(g.z0 - z0) <= TOL ? 'ok' : 'netikslu', { want: `pakilimas ${rise}, pradžia ${z0}`, got: g ? `pakilimas ${g.rise}, pradžia ${g.z0}` : '', note: (await toast()) || undefined });
            me = (await st((id) => { const it = N.App.p.items.find((i) => i.id === id); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, me.id)) || me;
          } else item('stairs-rise', s.id, 'neimanoma', { want: `pakilimas ${rise} cm (pusaukštis)`, why: 'laiptų skydelyje nėra pakilimo aukščio lauko arba laiptų nepavyko pažymėti' });
        }
        // vieta: laukas „Centras X; Y, cm (abu iš karto)“ (P db19a92d), jei po padėjimo / matmenų keitimo laiptai pasislinko
        { const q0 = W([s.x, s.y]);
          if (Math.hypot(me.x - q0[0], me.y - q0[1]) > 3 && (await selectAt([me.x, me.y], me.id, 'Pažymėti laiptus')) && (await vis('#ui-xy'))) {
            await fill('#ui-xy', `${Math.round(q0[0])}; ${Math.round(q0[1])}`, 'Laiptų centras X; Y, cm');
            me = (await st((id) => { const it = N.App.p.items.find((i) => i.id === id); if (!it) return null; const d = N.itemDims(it); return { id: it.id, cat: it.cat, x: it.x, y: it.y, rot: it.rot || 0, w: d.w, d: d.d, level: it.level }; }, me.id)) || me;
          } }
        if (await st(() => !!N.App.sel)) await key('Escape', 'Esc');
        const q = W([s.x, s.y]), dpos = Math.hypot(me.x - q[0], me.y - q[1]), dsz = Math.max(Math.abs(me.w - s.w), Math.abs(me.d - s.d)), rotOk = s.cat === 'stairs-spiral' || (((Math.round(me.rot) - s.rot) % 360) + 360) % 360 === 0;
        const rise = s.fromZ != null ? ` (pakilimas ${s.toZ - s.fromZ} cm)` : '';
        item('stairs', s.id, dpos <= TOL && dsz <= TOL && rotOk && me.cat === s.cat ? 'ok' : 'netikslu', { cat: s.cat, got: `${me.cat} ${me.w}×${me.d} rot ${me.rot}`, want: `${s.w}×${s.d} rot ${s.rot}${rise}`, devCm: Math.round(Math.max(dpos, dsz)), rotOk, note: ((t) => (/[Ll]aipt/.test(t) ? t : undefined))(await toast()) });
      } catch (e) { item('stairs', s.id, 'neimanoma', { cat: s.cat, why: e.message.slice(0, 160) }); await pg.keyboard.press('Escape'); }
    }

    // ---- pastogės sienelė ----
    for (const L of spec.levels.filter((l) => l.knee != null && !noLevel.has(l.idx))) {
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
    const outs = spec.rooms.filter((r) => r.outdoor && !noLevel.has(r.level));
    for (const r of outs) {
      try {
        if (!(await vis('#dock [data-tool="zone"]'))) await click('[data-step="ext"]', 'Zona: Aplinka', { wait: 1200 });
        // terasa ant garažo / 1 a. stogo – zona viršutiniame aukšte (P 9ffe7003)
        if ((await st(() => N.App.level)) !== r.level) { if (!(await vis(`[data-lv="${r.level}"]`))) { item('room', r.id, 'neimanoma', { name: r.name, outdoor: true, why: `Aplinkoje nėra aukšto ${r.level} mygtuko – zona braižoma tik žemės lygyje` }); continue; } await click(`[data-lv="${r.level}"]`, `Aukštas ${r.level}`, { wait: 500 }); }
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
        item('room', r.id, d <= TOL && me.level === r.level ? 'ok' : 'netikslu', { name: r.name, outdoor: true, devCm: Math.round(d), typeOk: me.type === r.type, level: me.level, why: me.level !== r.level ? `zona sukurta ${me.level} aukšte, norėta ${r.level}` : undefined, note: tt && /perkelt|negali|už sklypo|dengti/i.test(tt) ? tt : undefined });
        await key('Escape', 'Esc');
      } catch (e) { item('room', r.id, 'neimanoma', { name: r.name, outdoor: true, why: e.message.slice(0, 160) }); await pg.keyboard.press('Escape'); }
    }
    if (outs.length) { if ((await st(() => N.App.level)) !== 0 && (await vis('[data-lv="0"]'))) await click('[data-lv="0"]', 'Aukštas 0', { wait: 400 }); await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 }); }

    const roofPt = (fi) => st((fi) => { try { const v = N.App.v3, cam = v.cam || v.camera, m = N.RoofGeo.model(N.App.p), mr = m.roofs.find((x) => x.id === 'main'), f = mr && mr.faces && mr.faces[fi || 0]; if (!cam) return null; let c; if (f) c = f.pts.reduce((s2, q) => [s2[0] + q[0] / f.pts.length, s2[1] + q[1] / f.pts.length, s2[2] + q[2] / f.pts.length], [0, 0, 0]); else { /* plokščias stogas – šlaitų nėra: taškas viršutinio aukšto kontūro viduryje, stogo aukštyje */ const p = N.App.p, top = N.topLevel(p), L = N.getLevel(p, top), rs = p.rooms.filter((r) => r.level === top && !(N.isOutdoor && N.isOutdoor(r))); if (!rs.length || (fi || 0) > 3) return null; const r0 = rs.slice().sort((a, b) => b.pts.length - a.pts.length)[(fi || 0) % rs.length], cx = r0.pts.reduce((t, q) => t + q[0], 0) / r0.pts.length, cy = r0.pts.reduce((t, q) => t + q[1], 0) / r0.pts.length; c = [cx + (fi || 0) * 40, cy + (fi || 0) * 40, N.levelZ(p, top) + L.height + (L.slab || 30) + 5]; } const V = new THREE.Vector3(c[0] / 100, c[2] / 100, c[1] / 100).project(cam), r = v.renderer.domElement.getBoundingClientRect(); return [r.left + (V.x + 1) / 2 * r.width, r.top + (1 - V.y) / 2 * r.height]; } catch (e) { return null; } }, fi);
    // Išorės skydelis su tiksliais laukais (IŠORĖ 10a1dd3e: priestatų ir kukulių „Tikslūs matmenys ir vieta“) atsiranda pažymėjus stogą 3D vaizde
    const roofPanel = async (probe) => {
      if (await vis(probe)) return true;
      if ((await st(() => document.body.dataset.zone)) !== 'out') await click('[data-step="out"]', 'Zona: Išorė', { wait: 1200, optional: true });
      if (await vis(probe)) return true;
      for (let fi = 0; fi < 4; fi++) { // jei pirmas šlaitas iš kameros nematomas (užstoja reljefas / kita namo dalis) – bandomas kitas
        const pt = await roofPt(fi); if (!pt) continue;
        await pg.mouse.dblclick(pt[0], pt[1]); act('Dukart spustelėti stogą 3D vaizde (pažymėti)' + (fi ? ` – ${fi + 1} šlaitas` : '')); await pause(800);
        if (await vis(probe)) return true;
      }
      // antras bandymas: atnaujinti vaizdą (Planas → Išorė) ir vėl spustelėti stogo šlaitus – kitas elementas (pvz. ką tik pridėtas prieangis) gali užstoti
      await click('[data-step="plan"]', 'Zona: Planas (atnaujinti vaizdą)', { optional: true, wait: 600 }); await click('[data-step="out"]', 'Zona: Išorė', { optional: true, wait: 1800 });
      for (let fi = 0; fi < 6; fi++) { const pt = await roofPt(fi); if (!pt) continue; await pg.mouse.dblclick(pt[0], pt[1]); act(`Dukart spustelėti stogą 3D vaizde (pažymėti) – ${fi + 1} šlaitas, 2 bandymas`); await pause(900); if (await vis(probe)) return true; }
      return false;
    };
    const openDetails = async (fieldSel, label) => { // uždaryto <details> turinys turi matmenis, bet nematomas – tikrinamas pats details.open
      const stt = await pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return 'none'; const d = e.closest('details'); return !d || d.open ? 'open' : 'closed'; }, fieldSel);
      if (stt === 'none') return false; if (stt === 'open') return true;
      await pg.evaluate((q) => document.querySelector(q).closest('details').querySelector('summary').scrollIntoView({ block: 'center' }), fieldSel);
      const h = await pg.evaluateHandle((q) => document.querySelector(q).closest('details').querySelector('summary'), fieldSel);
      await h.asElement().click({ timeout: 4000 }).catch(() => pg.evaluate((q) => document.querySelector(q).closest('details').querySelector('summary').click(), fieldSel));
      act(label); await pause(300);
      return pg.evaluate((q) => { const e = document.querySelector(q), d = e && e.closest('details'); return !!(d && d.open); }, fieldSel);
    };
    const setSel = async (sel, val, label) => { if (!(await vis(sel))) return false; if ((await pg.inputValue(sel)) === String(val)) return true; const opts = await pg.$$eval(sel + ' option', (os) => os.map((o) => o.value)); if (!opts.includes(String(val))) return false; await pg.selectOption(sel, String(val)); act(label + ': ' + val); await pause(400); return true; };
    const setNum = async (act0, k, v, label) => { const q = `[data-act="${act0}"][data-k="${k}"]`; if (!(await openDetails(q, 'Išskleisti „Tikslūs matmenys ir vieta“'))) return false; const cur = await pg.inputValue(q); if (cur === String(v == null ? '' : v)) return true; await pg.fill(q, v == null ? '' : String(v)); await pg.press(q, 'Tab'); act(`${label} = ${v == null ? '(tuščia)' : v}`); await pause(200); return true; };
    // ---- stogas ----
    if (spec.roof) {
      try {
        await click('[data-step="out"]', 'Zona: Išorė', { wait: 1500 });
        await click('[data-extab="roof"]', 'Skirtukas: Stogas', { optional: true, wait: 500 });
        const R = spec.roof;
        if ((await st(() => N.App.p.roof.type)) !== R.type) await click(`[data-roof="${R.type}"]`, 'Stogo tipas: ' + R.type, { wait: 800 });
        if (R.pitch != null && (await vis('#f-pitch')) && +(await pg.inputValue('#f-pitch')) !== R.pitch) await fill('#f-pitch', R.pitch, 'Nuolydis, °');
        if (R.overhang != null && (await vis('#f-over')) && +(await pg.inputValue('#f-over')) !== R.overhang) await fill('#f-over', R.overhang, 'Karnizas, cm');
        const g = await st(() => { const p = N.App.p, r = p.roof; let ax = null; try { const m = N.RoofGeo.model(p), mr = m.roofs.find((x) => x.id === 'main'); const rd = mr && mr.lines && mr.lines.ridge && mr.lines.ridge.slice().sort((u, v) => Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]) - Math.hypot(u.b[0] - u.a[0], u.b[1] - u.a[1]))[0]; if (rd && Math.hypot(rd.b[0] - rd.a[0], rd.b[1] - rd.a[1]) >= 100) ax = Math.abs(rd.b[0] - rd.a[0]) >= Math.abs(rd.b[1] - rd.a[1]) ? 'x' : 'y'; } catch (e) {} return { type: r.type, pitch: r.pitch, overhang: r.overhang, ridge: r.ridge || 'auto', ax }; });
        let ridgeOk = !R.ridge || !g.ax || g.ax === R.ridge, ridgeNote = '';
        if (R.ridge && g.ax && g.ax !== R.ridge) {
          const want = g.ridge === 'across' ? 'along' : 'across';
          if (!(await vis(`[data-act="ridge-dir"][data-id="${want}"]`))) { // stogo skydelis atsiranda pažymėjus stogą 3D vaizde
            const pt = await st(() => { try { const v = N.App.v3, cam = v.cam || v.camera, m = N.RoofGeo.model(N.App.p), mr = m.roofs.find((x) => x.id === 'main'), f = mr.faces && mr.faces[0]; if (!f || !cam) return null; const c = f.pts.reduce((s2, q) => [s2[0] + q[0] / f.pts.length, s2[1] + q[1] / f.pts.length, s2[2] + q[2] / f.pts.length], [0, 0, 0]); const V = new THREE.Vector3(c[0] / 100, c[2] / 100, c[1] / 100).project(cam), r = v.renderer.domElement.getBoundingClientRect(); return [r.left + (V.x + 1) / 2 * r.width, r.top + (1 - V.y) / 2 * r.height]; } catch (e) { return null; } });
            if (pt) { await pg.mouse.dblclick(pt[0], pt[1]); act('Dukart spustelėti stogą 3D vaizde (pažymėti)'); await pause(700); }
          }
          if (await vis(`[data-act="ridge-dir"][data-id="${want}"]`)) { await click(`[data-act="ridge-dir"][data-id="${want}"]`, 'Kraigo kryptis: ' + want, { wait: 700 }); }
          else ridgeNote = 'kraigo krypties valdiklio nematyti';
          const g2 = await st(() => { try { const m = N.RoofGeo.model(N.App.p), mr = m.roofs.find((x) => x.id === 'main'); const rd = mr.lines.ridge.slice().sort((u, v) => Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]) - Math.hypot(u.b[0] - u.a[0], u.b[1] - u.a[1]))[0]; if (Math.hypot(rd.b[0] - rd.a[0], rd.b[1] - rd.a[1]) < 100) return null; return Math.abs(rd.b[0] - rd.a[0]) >= Math.abs(rd.b[1] - rd.a[1]) ? 'x' : 'y'; } catch (e) { return null; } });
          ridgeOk = g2 === R.ridge; if (!g2) ridgeNote = 'stogo modelyje kraigo nėra – šlaitinis stogas faktiškai nesudarytas' + (/stog/i.test(await toast()) ? ' („' + (await toast()).replace(/Gerai$/, '') + '“)' : '');
        }
        // mansarda su skirtingais nuolydžiais: paruošti variantai Išorės skydelyje (pažymėjus stogą 3D), kai apatinis nuolydis už slankiklio ribų
        let mansNote = '';
        if (R.type === 'mansard' && (R.pitch > 60 || R.upperPitch != null)) {
          try {
            await pause(1500); // 3D vaizdas po stogo tipo keitimo persibraižo
            if ((await roofPanel('[data-act="mansard-var"]')) || ((await pause(1500)), await roofPanel('[data-act="mansard-var"]'))) {
              const vs = await st(() => N.Isore.roofs.mansardVariants.map((v) => ({ id: v.id, low: v.low, up: v.up, name: v.name })));
              const R0 = { low: R.pitch, up: R.upperPitch != null ? R.upperPitch : 25 }, best = vs.slice().sort((a, b) => Math.abs(a.low - R0.low) + Math.abs(a.up - R0.up) - (Math.abs(b.low - R0.low) + Math.abs(b.up - R0.up)))[0];
              if (best && (await vis(`[data-act="mansard-var"][data-id="${best.id}"]`))) { await click(`[data-act="mansard-var"][data-id="${best.id}"]`, 'Mansardos variantas: ' + best.name, { wait: 800 }); const m2 = await st(() => N.App.p.roof.mansard || null); mansNote = m2 ? `mansardos variantas: apatinis ${m2.low}°, viršutinis ${m2.up}° (norėta ${R.pitch}° / ${R.upperPitch != null ? R.upperPitch : '-'}°); laisvų nuolydžio laukų nėra – tik ${vs.length} variantų` : ''; H.mans = m2; }
            }
            else mansNote = 'mansardos variantų valdiklio nepasiekiau: ' + (await st(() => { const e = document.querySelector('[data-act="mansard-var"]'); return `pažymėta ${JSON.stringify(N.App.sel)}, valdiklis ${e ? 'yra' + (e.offsetParent ? ', matomas' : ', nematomas') : 'nėra'}`; }));
          } catch (e) { mansNote = 'mansardos varianto parinkti nepavyko: ' + e.message.slice(0, 100); }
        }
        const g3 = await st(() => { const r = N.App.p.roof; return { type: r.type, pitch: r.mansard && r.mansard.low ? r.mansard.low : r.pitch, overhang: r.overhang }; });
        const ok = g3.type === R.type && (R.pitch == null || Math.abs(g3.pitch - R.pitch) <= 1) && (R.overhang == null || /^(flat|terrace)$/.test(R.type) || Math.abs((g3.overhang || 0) - R.overhang) <= TOL); // plokščiam stogui karnizo lauko nėra (parapetas) – nelyginama
        const rdDbg = await st(() => { try { const mr = N.RoofGeo.model(N.App.p).roofs.find((x) => x.id === 'main'); return (mr.lines.ridge || []).map((r) => `(${Math.round(r.a[0])},${Math.round(r.a[1])})–(${Math.round(r.b[0])},${Math.round(r.b[1])})`).join(' ') + ' ridge=' + (N.App.p.roof.ridge || 'auto'); } catch (e) { return 'modelio klaida: ' + e.message; } });
        item('roof', 'main', ok && ridgeOk ? 'ok' : 'netikslu', { ridgeLines: ridgeOk ? undefined : rdDbg, want: `${R.type} ${R.pitch || ''}° karnizas ${R.overhang || 0} kraigas ${R.ridge || '-'}`, got: `${g3.type} ${g3.pitch}° karnizas ${g3.overhang} kraigas ${ridgeOk ? R.ridge || '-' : 'kitas'}`, note: ridgeNote || mansNote || (/stog|kraig/i.test(await toast()) && !/Rūsio/.test(await toast()) ? await toast() : undefined), why: ok ? undefined : (g3.pitch !== R.pitch && R.pitch ? 'nuolydžio ribos: ' + (H.errors.filter((e) => /slankiklis/.test(e)).slice(-1)[0] || 'laukas vertę pakeitė') : undefined) });
        if (R.ends === 'half-hip') { // pusvalminis: stogo galų kraštai plane (Išorė) → režimas „Pusvalmis“
          try {
            const ends = await st(() => [...document.querySelectorAll('#svg [data-k="re"]')].map((el, i) => { const e = N.RoofGeo.findEdge(N.App.p, { kind: 'roofedge', roof: el.dataset.roof, dir: el.dataset.dir, at: +el.dataset.at, m: +el.dataset.m }); return { i, roof: el.dataset.roof, mode: e && e.mode, isEnd: e && e.isEnd }; }).filter((x) => x.roof === 'main' && x.mode === 'gable'));
            if (!ends.length) throw new Error('plane nėra spustelimų stogo galų (frontonų) kraštų');
            let n = 0;
            for (const e of ends.slice(0, 2)) {
              const hnd = (await pg.$$('#svg [data-k="re"]'))[e.i]; if (!hnd) continue;
              await hnd.click({ force: true }); act('Stogo galo kraštas plane'); await pause(400);
              if (await vis('[data-remode="half"]')) { await click('[data-remode="half"]', 'Kraštas: Pusvalmis', { wait: 600 }); n++; }
              const again = await st(() => [...document.querySelectorAll('#svg [data-k="re"]')].length); if (!again) break;
            }
            const half = await st(() => N.RoofGeo.edges(N.App.p).filter((x) => x.roof === 'main' && x.mode === 'half').length);
            item('half-hip', 'main', half >= 2 ? 'ok' : half ? 'netikslu' : 'neimanoma', { want: '2 pusvalmiai galuose', got: `pusvalmių kraštų ${half} (spustelėta ${n})` });
          } catch (e) { item('half-hip', 'main', 'neimanoma', { want: '2 pusvalmiai galuose', why: e.message.slice(0, 160) }); }
          await key('Escape', 'Esc');
        }
        if (R.eaveZ != null) item('roof-eave-height', 'main', 'nebandyta', { want: R.eaveZ, why: 'stogo karnizo altitudė išvedama iš aukštų – atskirai nenustatoma' });
        // atskiri stogai
        for (const [k, P] of (spec.roofs || []).entries()) {
          try {
            if (!(await vis('[data-rpadd="1"]'))) { // pažymėjus stogą 3D vaizde Esc jo neatžymi ir skirtukai dingsta – grįžtama per kitą zoną
              await key('Escape', 'Esc (atžymėti stogą)');
              if (!(await vis('[data-rpadd="1"]'))) { if (!H.roofTrap) { H.roofTrap = true; H.errors.push('Išorė: pažymėjus stogą 3D vaizde Esc jo neatžymi, skirtukai (Stogas / Fasadas) dingsta – grįžta tik išėjus į kitą zoną (+2 veiksmai)'); } await click('[data-step="plan"]', 'Zona: Planas (atžymėti stogą)', { wait: 600 }); await click('[data-step="out"]', 'Zona: Išorė', { wait: 1200 }); await click('[data-extab="roof"]', 'Skirtukas: Stogas', { optional: true, wait: 500 }); }
            }
            if (P.rooms.every((nm) => { const r = spec.rooms.find((x) => x.name === nm); return r && r.outdoor && r.onRoof; })) continue; // terasa ant stogo – tikrinama per ypatybę „roof-terrace“
            const ids = P.rooms.map((nm) => { const r = spec.rooms.find((x) => x.name === nm); return r && idMap[r.id]; }).filter(Boolean);
            if (ids.length !== P.rooms.length) { item('roof-part', 'part' + (k + 1), 'neimanoma', { want: P.type, why: 'ne visi dalies kambariai sukurti' }); continue; }
            const outdoor = P.rooms.some((nm) => (spec.rooms.find((x) => x.name === nm) || {}).outdoor);
            const exist = await st((ids) => { const R = (N.App.p.roofs || []).find((r) => ids.length && ids.every((i) => r.rooms.includes(i))); return R ? { id: R.id, type: R.type, n: R.rooms.length } : null; }, ids);
            if (exist && (await vis(`[data-rpsel="${exist.id}"]`))) { // šioms patalpoms atskiras stogas jau yra (programa garažui jį sukuria pati) – pažymimas sąraše ir keičiamas tipas
              await click(`[data-rpsel="${exist.id}"]`, 'Pažymėti esamą atskirą stogą (sukurtas automatiškai)', { wait: 600 });
              if (exist.type !== P.type) { if (await vis(`[data-rptype="${P.type}"]`)) await click(`[data-rptype="${P.type}"]`, 'Atskiro stogo tipas: ' + P.type, { wait: 600 }); else throw new Error(`atskiro stogo tipo „${P.type}“ skydelyje nėra`); }
            } else {
              await click('[data-rpadd="1"]', 'Pridėti atskirą stogą', { wait: 600 });
              const boxes = await pg.$$eval('dialog[open] input[name="rr"]', (els) => els.map((e) => ({ v: e.value, c: e.checked })));
              if (!boxes.length) throw new Error('atskiro stogo dialogas neatsidarė' + ((await toast()) ? ': ' + (await toast()) : ''));
              { const miss = P.rooms.filter((nm, i2) => !boxes.some((x) => x.v === ids[i2])); if (miss.length) { const offered = await pg.$$eval('dialog[open] input[name="rr"]', (els) => els.map((e) => (e.closest('label') || e.parentElement).textContent.trim().replace(/\s+/g, ' ').slice(0, 28) + (e.disabled ? ' (užimta)' : ''))); throw new Error(`dialoge nėra patalpų: ${miss.join(', ')}; siūlomos tik: ${offered.join(' | ')}`); } }
              for (const bx of boxes) if (bx.c !== ids.includes(bx.v)) await click(`dialog[open] input[name="rr"][value="${bx.v}"]`, (ids.includes(bx.v) ? 'Pažymėti' : 'Atžymėti') + ' patalpą dialoge');
              const tsel = 'select[name="rt"]';
              if (await vis(tsel)) { const opts = await pg.$$eval(tsel + ' option', (os) => os.map((o) => o.value)); if (opts.includes(P.type)) { await pg.selectOption(tsel, P.type); act('Atskiro stogo tipas: ' + P.type); } else throw new Error(`atskiro stogo tipo „${P.type}“ nėra (yra: ${opts.join(', ')})`); }
              await click('dialog[open] button[value="ok"]', 'Sukurti atskirą stogą', { wait: 900 });
            }
            if (P.pitch != null && (await vis('#f-rppitch'))) await fill('#f-rppitch', P.pitch, 'Atskiro stogo nuolydis');
            if (P.overhang != null && (await vis('#f-rpov'))) await fill('#f-rpov', P.overhang, 'Atskiro stogo karnizas');
            if (P.ridgeDrop && (await vis('#f-rpdrop'))) await fill('#f-rpdrop', P.ridgeDrop, 'Kraigas žemesnis, cm');
            else if (P.ridgeDrop && (await vis('[data-act="ridge-drop"]'))) await fill('[data-act="ridge-drop"]', P.ridgeDrop, 'Kraigas žemesnis, cm');
            const got = await st((ids) => { const R = (N.App.p.roofs || []).find((r) => ids.every((i) => r.rooms.includes(i))); return R ? { type: R.type, pitch: R.pitch, overhang: R.overhang, ridgeDrop: R.ridgeDrop || 0, parapet: R.parapet } : null; }, ids);
            const ok2 = got && got.type === P.type && (P.pitch == null || Math.abs(got.pitch - P.pitch) <= 1) && (P.overhang == null || Math.abs(got.overhang - P.overhang) <= TOL) && (!P.ridgeDrop || Math.abs(got.ridgeDrop - P.ridgeDrop) <= TOL);
            item('roof-part', 'part' + (k + 1), !got ? 'neimanoma' : ok2 ? 'ok' : 'netikslu', { want: `${P.type} ${P.pitch || ''}° ${P.ridgeDrop ? 'kraigas −' + P.ridgeDrop : ''}`, got: got ? `${got.type} ${got.pitch}° −${got.ridgeDrop}` : '', note: P.note });
          } catch (e) { item('roof-part', 'part' + (k + 1), 'neimanoma', { want: P.type, why: e.message.slice(0, 420) }); const no = 'dialog[open] button[value="no"]'; if (await vis(no)) await pg.click(no); else await pg.keyboard.press('Escape'); }
        }
      } catch (e) { item('roof', 'main', 'neimanoma', { why: e.message.slice(0, 200) }); }
    }
    // ---- išorinių sienų storis (sienos skydelis „Storis“) ----
    if (spec.wallExt) {
      try {
        await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 });
        if ((await st(() => N.App.level)) !== 0) await click('[data-lv="0"]', 'Aukštas 0', { wait: 500 });
        await tool('select'); await fit();
        const mid = await st(() => { const w = N.levelGeom(N.App.p, 0).walls.filter((x) => x.ext).sort((a, b) => N.G.dist(b.a, b.b) - N.G.dist(a.a, a.b))[0]; return w ? [(w.a[0] * 0.3 + w.b[0] * 0.7), (w.a[1] * 0.3 + w.b[1] * 0.7)] : null; });
        if (!mid) throw new Error('nėra išorinės sienos');
        await clickAt(mid, 'Pažymėti išorinę sieną');
        if ((await st(() => (N.App.sel || {}).kind)) !== 'wall') await clickAt([mid[0] + 3, mid[1] + 3], 'Pažymėti išorinę sieną (2 bandymas)');
        if (!(await vis('#ui-wt'))) throw new Error('sienos skydelyje nėra lauko „Storis“ (siena nepažymėta)');
        if (await pg.evaluate(() => { const e = document.querySelector('#ui-wt'); return e.readOnly || e.disabled; })) throw new Error('sienos skydelyje „Storis“ tik rodomas (laukas neredaguojamas) – išorinės sienos storis keičiasi tik su konstrukcijos tipu');
        await fill('#ui-wt', spec.wallExt, 'Sienos storis, cm');
        const g = await st(() => { const ws = N.levelGeom(N.App.p, 0).walls.filter((x) => x.ext); return { n: ws.length, ok: ws.filter((x) => x.t).map((x) => x.t), set: N.App.p.settings.extWall }; });
        const all = g.ok.every((t) => Math.abs(t - spec.wallExt) <= 2);
        item('thick-walls', 'ext', all ? 'ok' : g.ok.some((t) => Math.abs(t - spec.wallExt) <= 2) ? 'netikslu' : 'neimanoma', { want: spec.wallExt + ' cm', got: `išorinių sienų storiai: ${[...new Set(g.ok)].join(', ')} (nustatymas ${g.set})`, why: all ? undefined : 'storis pakeistas ne visoms išorinėms sienoms vienu veiksmu' });
        await key('Escape', 'Esc');
      } catch (e) { item('thick-walls', 'ext', 'neimanoma', { want: spec.wallExt + ' cm', why: e.message.slice(0, 160) }); }
    }

    // ---- kraigo kryptis PO atskirų stogų (KRITIKA K30): pagrindinio stogo kontūras pasikeičia, kai dalis patalpų gauna atskirą stogą –
    // anksčiau kryptį nustatydavau prieš tai, ir „skersai“ visam L kontūrui tapdavo 13 m pločio frontonu likusiam sparnui (namas 02) ----
    if (spec.roof && spec.roof.ridge && !/^(flat|terrace|shed)$/.test(spec.roof.type) && (spec.roofs || []).length) {
      try {
        const axis = () => st(() => { try { const mr = N.RoofGeo.model(N.App.p).roofs.find((x) => x.id === 'main'), rd = mr.lines.ridge.slice().sort((u, v) => Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1]) - Math.hypot(u.b[0] - u.a[0], u.b[1] - u.a[1]))[0]; if (Math.hypot(rd.b[0] - rd.a[0], rd.b[1] - rd.a[1]) < 100) return null; return Math.abs(rd.b[0] - rd.a[0]) >= Math.abs(rd.b[1] - rd.a[1]) ? 'x' : 'y'; } catch (e) { return null; } });
        let ax = await axis(); const ri = H.items.find((x) => x.kind === 'roof' && x.id === 'main');
        if (ax && ax !== spec.roof.ridge) {
          if ((await st(() => document.body.dataset.zone)) !== 'out') await click('[data-step="out"]', 'Zona: Išorė', { wait: 1200, optional: true });
          await click('[data-extab="roof"]', 'Skirtukas: Stogas', { optional: true, wait: 500 });
          for (const opt of ['along', 'across', 'auto']) {
            const q = `[data-act="ridge-dir"][data-id="${opt}"]`;
            if (!(await vis(q)) && !(await roofPanel(q))) break;
            await click(q, 'Kraigo kryptis (po atskirų stogų): ' + opt, { wait: 800 });
            ax = await axis(); if (ax === spec.roof.ridge) break;
          }
        }
        if (ri) { const want = spec.roof.ridge; if (ax && ax !== want) { ri.status = 'netikslu'; ri.got = String(ri.got).replace(/ kraigas .*$/, ' kraigas kitas (po atskirų stogų)'); ri.why = 'pagrindinio stogo kraigas po atskirų stogų pridėjimo – ne ta kryptimi; valdikliais „išilgai / skersai / automatiškai“ nepataisyta'; } else if (ax === want) ri.ridgeAfterParts = ax; }
      } catch (e) { H.errors.push('kraigo krypties po atskirų stogų patikrinti nepavyko: ' + e.message.slice(0, 100)); }
    }

    // ---- ypatybės (išorės architektūra, stogo langai, bendra siena) ----
    const SIDE = { north: 'N', south: 'S', west: 'W', east: 'E' }, ARCH = { bay: 'bay', balcony: 'balcony', 'french-balcony': 'juliet', porch: 'porch', carport: 'carport', 'veranda-glazed': 'conservatory', conservatory: 'conservatory', 'corner-window': 'cornerwin', pergola: 'pergola' };
    const top = Math.max(...spec.levels.map((l) => l.idx));
    for (const F of spec.features) {
      if (F.asRoom) continue; // erkeris nubraižytas kaip kambario kontūro dalis – tikrinamas per kambarį
      // S30 (KRITIKA 22:40): įstiklinta veranda / žiemos sodas, kuris specifikacijoje JAU YRA PATALPA, antrą kartą kaip priestatas nededamas –
      // įstiklinama esama patalpa (jos langais); vertinama pagal pačią patalpą. (Anksčiau prie verandos patalpos būdavo pristatomas dar vienas stiklinis žiemos sodas.)
      if ((F.kind === 'veranda-glazed' || F.kind === 'conservatory') && F.room && spec.rooms.some((r) => r.name === F.room)) {
        const sr = spec.rooms.find((r) => r.name === F.room), ri = H.items.find((x) => x.kind === 'room' && x.id === sr.id), wn = spec.openings.filter((o) => o.kind === 'window' && o.level === sr.level && sr.pts.some((a, i) => { const b = sr.pts[(i + 1) % sr.pts.length], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((o.x - a[0]) * (b[0] - a[0]) + (o.y - a[1]) * (b[1] - a[1])) / L2)); return Math.hypot(o.x - a[0] - (b[0] - a[0]) * t, o.y - a[1] - (b[1] - a[1]) * t) < 2; })).length;
        item(F.kind, F.id, ri && ri.status === 'ok' ? 'ok' : ri ? ri.status : 'nebandyta', { want: `įstiklinta esama patalpa „${F.room}“`, got: `patalpa ${ri ? ri.status : 'nenubraižyta'}; stiklinimas – jos ${wn} langais (atskiras stiklinis priestatas nededamas)`, note: 'stiklinio stogo / sienų patalpai parinkti nebandžiau' });
        continue;
      }
      if (F.kind === 'corner-window' && Array.isArray(F.corner) && F.x == null) { F.x = F.corner[0]; F.y = F.corner[1]; F.w = F.w || (F.legs || [])[0]; } // kampinis langas: vieta = namo kampas, plotis = pirma kraštinė
      try {
        if (F.kind === 'dormer' && (await roofPanel('[data-act="win-add"]')) && (await vis('[data-act="sky"]'))) {
          const before = await st(() => (N.roofWindows ? N.roofWindows(N.App.p) : []).map((q) => q.id)), q0 = W([F.x, F.y]);
          const opts = await pg.$$eval('[data-act="sky"] option', (os) => os.map((o) => o.value));
          const cand = opts.filter((k) => new RegExp('^dormer-' + (F.roof || 'gable')).test(k)).map((k) => ({ k, w: +(k.match(/(\d+)$/) || [0, 0])[1] })).sort((a, b) => Math.abs(a.w - F.w) - Math.abs(b.w - F.w));
          if (!cand.length) throw new Error('skydelyje nėra kukulės ruošinio (yra: ' + opts.slice(0, 6).join(', ') + ')');
          await setSel('[data-act="sky"]', cand[0].k, 'Stogo lango ruošinys');
          if (!((await setNum('win-f', 'x', Math.round(q0[0]), 'Vieta plane x, cm')) && (await setNum('win-f', 'y', Math.round(q0[1]), 'Vieta plane y, cm')))) throw new Error('skydelyje nėra kukulės laukų „Tikslūs matmenys ir vieta“');
          await setNum('win-f', 'w', F.w, 'Kukulės plotis, cm');
          await click('[data-act="win-add"]', 'Kukulė: Pridėti', { wait: 900 });
          const me = await st((b) => { const q = (N.roofWindows ? N.roofWindows(N.App.p) : []).find((x) => !b.includes(x.id)), d = q ? N.ROOF_WIN[q.preset] || {} : {}; return q ? { id: q.id, x: q.x, y: q.y, w: q.w != null ? q.w : d.w, kind: d.kind || '', preset: q.preset } : null; }, before);
          if (!me) { item(F.kind, F.id, 'neimanoma', { why: 'kukulė nepridėta' + ((await toast()) ? ': ' + (await toast()) : ''), via: 'Išorės skydelio tikslūs laukai' }); continue; }
          // vieta: išilgai karnizo – tiksliai; skersai šlaito kukulė pati pastumiama, kol telpa (specifikacijoje – tik karnizo linija)
          const horiz = F.slope === 'north' || F.slope === 'south' || F.slope == null, along = horiz ? Math.abs(me.x - q0[0]) : Math.abs(me.y - q0[1]), d = Math.max(along, Math.abs((me.w || 0) - F.w));
          item(F.kind, F.id, d <= TOL ? 'ok' : 'netikslu', { want: `${F.w}×${F.h} @${F.x},${F.y}`, got: `${me.w} @${Math.round(me.x - O[0])},${Math.round(me.y - O[1])} ${me.preset}`, devCm: Math.round(d), via: 'Išorės skydelio tikslūs laukai (pažymėjus stogą 3D)' });
        } else if (F.kind === 'skylight' || F.kind === 'dormer') {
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
          const rwNew = () => st((b) => { const q = (N.roofWindows ? N.roofWindows(N.App.p) : []).find((x) => !b.includes(x.id)), d = q ? N.ROOF_WIN[q.preset] || {} : {}; return q ? { id: q.id, x: q.x, y: q.y, w: d.w, h: d.h || 0, kind: d.kind || '' } : null; }, before);
          let me = await rwNew(), nudged = false;
          if (!me && /ant namo stogo/.test(await toast())) { // taškas ties pat namo kraštu (karnizo linija) atmetamas – spustelima 30 cm giliau į stogą
            const c = [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2], dx = c[0] - F.x, dy = c[1] - F.y, onX = F.x <= bb.x0 + 1 || F.x >= bb.x1 - 1;
            const p2 = onX ? [F.x + Math.sign(dx) * 30, F.y] : [F.x, F.y + Math.sign(dy) * 30];
            await clickAt(W(p2), `${F.kind === 'skylight' ? 'Stoglangis' : 'Stogo langas su iškyša'} plane (30 cm nuo krašto – ties kraštu atmesta)`);
            me = await rwNew(); nudged = !!me;
          }
          await key('Escape', 'Esc');
          if (!me) { item(F.kind, F.id, 'neimanoma', { why: 'stogo langas nepadėtas' + ((await toast()) ? ': ' + (await toast()) : '') }); continue; }
          const q = W([F.x, F.y]), pos = nudged ? Math.max(0, Math.hypot(me.x - q[0], me.y - q[1]) - 30) : Math.hypot(me.x - q[0], me.y - q[1]), d = Math.max(pos, Math.abs((me.w || 0) - F.w), F.kind === 'skylight' ? Math.abs((me.h || 0) - F.h) : 0);
          item(F.kind, F.id, d <= TOL ? 'ok' : 'netikslu', { want: `${F.w}×${F.h} @${F.x},${F.y}`, got: `${me.w}×${me.h} @${Math.round(me.x - O[0])},${Math.round(me.y - O[1])} ${me.kind}`, devCm: Math.round(d), preset: pre, why: d > TOL ? 'stogo langai – tik paruošti dydžiai (laisvo pločio / aukščio lauko nėra)' : undefined });
        } else if (ARCH[F.kind] && F.x != null && F.y != null && (await roofPanel('[data-act="ar-add"]'))) {
          // tikslūs laukai: tipas, variantas, vieta plane x / y, aukštas, plotis, gylis → „Pridėti“
          const ty = ARCH[F.kind], q0 = W([F.x, F.y]), wantD = F.depth != null ? F.depth : F.d;
          const before = await st(() => N.IsoreArch.list(N.App.p).map((a) => a.id));
          if (!(await setSel('[data-act="ar-type"]', ty, 'Priestato tipas'))) throw new Error('skydelyje nėra priestato tipo ' + ty);
          if (F.shape === 'trapezoid' || F.columns) { const vv = await pg.$$eval('[data-act="ar-var"] option', (os) => os.map((o) => o.value)).catch(() => []), want = vv.find((v) => (F.shape === 'trapezoid' ? /trap/ : /kolon|stulp/).test(v)); if (want) await setSel('[data-act="ar-var"]', want, 'Priestato variantas'); }
          const isCW = F.kind === 'corner-window', ccode = isCW ? (Math.abs(F.y - bb.y0) <= Math.abs(F.y - bb.y1) ? 'N' : 'S') + (Math.abs(F.x - bb.x0) <= Math.abs(F.x - bb.x1) ? 'W' : 'E') : null;
          if (isCW) await setSel('[data-act="ar-corner"]', ccode, 'Kampinio lango kampas');
          const okF = (await setNum('ar-n', 'x', isCW ? null : Math.round(q0[0]), 'Vieta plane x, cm')) && (await setNum('ar-n', 'py', isCW ? null : Math.round(q0[1]), 'Vieta plane y, cm'));
          if (!okF) throw new Error('skydelyje nėra laukų „Tikslūs matmenys ir vieta“');
          await setNum('ar-n', 'level', F.level || 0, 'Aukštas (0 – 1 a.)');
          await setNum('ar-n', 'w', F.w || null, 'Plotis, cm');
          await setNum('ar-n', 'd', wantD || null, 'Gylis, cm');
          await click('[data-act="ar-add"]', `${F.kind}: Pridėti`, { wait: 900 });
          const me = await st((b) => { const a = N.IsoreArch.list(N.App.p).find((x) => !b.includes(x.id)); if (!a) return null; return { id: a.id, type: a.type, variant: a.variant, level: a.level, w: a.w, d: a.d, c: [a.a[0] + a.u[0] * a.w / 2, a.a[1] + a.u[1] * a.w / 2], u: a.u }; }, before);
          if (!me) { item(F.kind, F.id, 'neimanoma', { why: 'elementas nepridėtas' + ((await toast()) ? ': ' + (await toast()) : ''), via: 'Išorės skydelio tikslūs laukai' }); continue; }
          const al = Math.abs((me.c[0] - q0[0]) * me.u[0] + (me.c[1] - q0[1]) * me.u[1]), pp = Math.abs((me.c[0] - q0[0]) * -me.u[1] + (me.c[1] - q0[1]) * me.u[0]);
          const e1 = [me.c[0] - me.u[0] * me.w / 2, me.c[1] - me.u[1] * me.w / 2], e2 = [me.c[0] + me.u[0] * me.w / 2, me.c[1] + me.u[1] * me.w / 2], dEnd = Math.min(Math.hypot(e1[0] - q0[0], e1[1] - q0[1]), Math.hypot(e2[0] - q0[0], e2[1] - q0[1]));
          const dv = [isCW ? (dEnd > 45 ? dEnd : 0) : F.kind === 'porch' && !F.w ? 0 : Math.max(al, pp > 45 + (wantD || 0) ? pp : 0)]; if (isCW && F.legs) dv.push(Math.min(...F.legs.map((l) => Math.abs(me.w - l)))); else if (F.w) dv.push(Math.abs(me.w - F.w)); if (wantD) dv.push(Math.abs(me.d - wantD)); if (F.level != null && me.level !== F.level) dv.push(999);
          const d = Math.max(...dv);
          item(F.kind, F.id, d <= TOL ? 'ok' : 'netikslu', { want: `${F.w || '-'}×${wantD || '-'} @${F.x},${F.y} a.${F.level || 0}${F.shape ? ' ' + F.shape : ''}`, got: `${me.w}×${me.d} @${Math.round(me.c[0] - O[0])},${Math.round(me.c[1] - O[1])} a.${me.level} (${me.variant})`, devCm: Math.round(d), via: 'Išorės skydelio tikslūs laukai (pažymėjus stogą 3D)' });
        } else if ({ bay: 1, balcony: 1, 'french-balcony': 1, porch: 1 }[F.kind] && !(F.level > 0) && (await st(() => Object.keys(N.ITEMS).some((k) => N.ITEMS[k].arch)))) {
          // (2 a. ir aukščiau – tik per langą „Architektūra“: Aplinkoje su aktyviu 2 aukštu katalogo daiktas nepadedamas, išmatuota 19:47)
          // erkeris / balkonas / prancūziškas balkonas / prieangis – kaip plano daiktas iš katalogo grupės „Architektūra“ (dedamas ten, kur spustelėta; matmenys – daikto laukai)
          const tp = { bay: 'bay', balcony: 'balcony', 'french-balcony': 'juliet', porch: 'porch' }[F.kind], lv = F.level || 0;
          // šie daiktai yra tik lauko daiktų kataloge (Aplinka → „Augalai ir kt.“); plano „Baldų“ kataloge paieška „erkeris“ nieko neranda
          if (!(await vis('#dock [data-tool="outdoor"]'))) await click('[data-step="ext"]', 'Zona: Aplinka', { wait: 1200 });
          if ((await st(() => N.App.level)) !== lv) { if (await vis(`[data-lv="${lv}"]`)) await click(`[data-lv="${lv}"]`, `Aukštas ${lv}`, { wait: 500 }); }
          await fit();
          const cats = await st((tp) => Object.keys(N.ITEMS).filter((k) => N.ITEMS[k].arch && N.ITEMS[k].arch.type === tp).map((k) => ({ k, w: N.ITEMS[k].w, d: N.ITEMS[k].d, name: N.ITEMS[k].name })), tp);
          const wantD = F.depth != null ? F.depth : F.d, sh = F.shape === 'trapezoid' ? /trap/ : F.columns ? /kolon|stulp/ : null;
          const pick = cats.slice().sort((a, b) => { const sc = (c) => (sh && !sh.test(c.k) ? 300 : 0) + Math.abs(c.w - (F.w || c.w)) + Math.abs(c.d - (wantD || c.d)); return sc(a) - sc(b); })[0];
          if (!pick) throw new Error('kataloge nėra „Architektūra“ daikto tipui ' + tp);
          const before = await st(() => N.App.p.items.map((i) => i.id));
          await click('#dock [data-tool="outdoor"]', 'Įrankis: Augalai ir kt. (lauko daiktų katalogas)', { wait: 700 });
          if (await vis('#f-cq')) { await fill('#f-cq', pick.name.split(' – ')[0], 'Katalogo paieška'); await pause(500); if (!(await vis(`[data-cat="${pick.k}"]`))) { await fill('#f-cq', pick.name.split(' – ')[1].split(/[ ,(]/)[0], 'Katalogo paieška (variantas)'); await pause(500); } }
          if (!(await vis(`[data-cat="${pick.k}"]`))) throw new Error('katalogo sąraše nerastas daiktas ' + pick.k);
          await click(`[data-cat="${pick.k}"]`, 'Katalogas: ' + pick.name.slice(0, 40), { wait: 400 });
          await clickAt(W([F.x, F.y]), `${F.kind}: padėti plane`);
          const msg = await toast();
          let it = await st((b) => { const i = N.App.p.items.find((x) => !b.includes(x.id)); return i ? { id: i.id, x: i.x, y: i.y, cat: i.cat } : null; }, before);
          if (!it) { item(F.kind, F.id, 'neimanoma', { why: 'daiktas nepadėtas' + (msg ? ': ' + msg : '') }); await pg.keyboard.press('Escape'); continue; }
          const dimsNow = () => st((id) => { const i = N.App.p.items.find((x) => x.id === id); if (!i) return null; const d = N.itemDims(i), a = N.IsoreArch.list(N.App.p).find((q) => q.itemId === id || q.id === 'it-' + id || q.id === id); return { w: d.w, d: d.d, x: i.x, y: i.y, level: i.level, arch: a ? { w: a.w, d: a.d, c: [a.a[0] + (a.u[0] * a.w) / 2, a.a[1] + (a.u[1] * a.w) / 2], u: a.u, level: a.level, variant: a.variant } : null }; }, it.id);
          let g = await dimsNow();
          // ką tik padėtas daiktas lieka pažymėtas – matmenys ir vieta taisomi iš karto (atžymėjus jo plane spustelėjimu nebepažymėsi – išmatuota 19:47)
          const selNow = async () => (await st(() => (N.App.sel || {}).id)) === it.id;
          if (!(await selNow())) H.errors.push(`${F.kind}: padėtas elementas neliko pažymėtas – matmenų ir vietos laukų nėra`);
          else {
            if (g && F.w && Math.abs(g.w - F.w) > TOL && (await vis('#f-iw'))) await fill('#f-iw', F.w, `${F.kind}: plotis, cm`);
            if (g && wantD && Math.abs(g.d - wantD) > TOL && (await selNow()) && (await vis('#f-id'))) await fill('#f-id', wantD, `${F.kind}: gylis, cm`);
            g = (await dimsNow()) || g;
            const q0 = W([F.x, F.y]), off = g && g.arch ? Math.max(Math.abs((g.arch.c[0] - q0[0]) * g.arch.u[0] + (g.arch.c[1] - q0[1]) * g.arch.u[1]), Math.abs((g.arch.c[0] - q0[0]) * -g.arch.u[1] + (g.arch.c[1] - q0[1]) * g.arch.u[0]) > 45 ? 999 : 0) : 999;
            if (F.kind !== 'porch' && off > TOL && (await selNow()) && (await vis('#ui-xy'))) { await fill('#ui-xy', `${Math.round(q0[0])}; ${Math.round(q0[1])}`, `${F.kind}: centras X; Y (ties siena)`); g = (await dimsNow()) || g; if (off > 100) H.errors.push(`${F.kind}: spustelėjus prie sienos elementas prisitraukė prie kitos sienos (${Math.round(off)} cm nuo spustelėtos vietos) – pataisyta lauku „Centras X; Y“`); }
          }
          await key('Escape', 'Esc');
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
          if (await vis(`[data-aadd="${ty}"]`)) await key('Escape', 'Esc (uždaryti langą „Architektūra“ – pridėjus jis lieka atidarytas)');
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
        } else if (F.kind === 'party-wall-internal') {
          // vidinė bendra siena tarp butų (P decd0953): pažymėti vidinę sieną → skydelyje „Bendra siena tarp butų“
          await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 });
          if ((await st(() => N.App.level)) !== 0) await click('[data-lv="0"]', 'Aukštas 0', { wait: 500 });
          await tool('select'); await fit();
          const mid = await st(([a, b]) => { const G = N.G, w = N.levelGeom(N.App.p, 0).walls.filter((q) => !q.ext && G.proj(a, b, q.a).d < 12 && G.proj(a, b, q.b).d < 12).sort((x, y) => G.dist(y.a, y.b) - G.dist(x.a, x.b))[0]; return w ? [w.a[0] * 0.35 + w.b[0] * 0.65, w.a[1] * 0.35 + w.b[1] * 0.65] : null; }, [W(F.a), W(F.b)]);
          if (!mid) throw new Error('plane nėra vidinės sienos toje linijoje');
          await clickAt(mid, 'Pažymėti vidinę sieną tarp butų');
          if (!(await vis('[data-pbs="1"]'))) { item(F.kind, F.id, 'neimanoma', { why: 'sienos skydelyje nėra „Bendra siena tarp butų“ (arba siena nepažymėta)' }); continue; }
          if (!(await pg.isChecked('[data-pbs="1"]').catch(() => false))) await click('[data-pbs="1"]', 'Bendra siena tarp butų', { wait: 700 });
          const g = await st(([a, b]) => { const p = N.App.p, G = N.G; let on = 0, all = 0; const ts = new Set(); (p.levels || []).forEach((L) => N.levelGeom(p, L.idx).walls.forEach((q) => { if (q.ext || !(G.proj(a, b, q.a).d < 12 && G.proj(a, b, q.b).d < 12)) return; all++; if (N.PartyInt && N.PartyInt.isOn(p, q)) on++; ts.add(q.t); })); return { on, all, t: [...ts] }; }, [W(F.a), W(F.b)]);
          item(F.kind, F.id, g.all && g.on === g.all && g.t.every((t) => Math.abs(t - (F.t || 25)) <= 3) ? 'ok' : g.on ? 'netikslu' : 'neimanoma', { want: `bendra siena ${F.t || 25} cm visuose aukštuose`, got: `pažymėta ${g.on} / ${g.all} atkarpų, storis ${g.t.join(', ')} cm`, note: (await toast()) || undefined });
          await key('Escape', 'Esc');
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
    for (const L of spec.levels) { const g = await st((li) => { const l = N.getLevel(N.App.p, li); return l ? { h: l.height, s: l.slab } : null; }, L.idx); const topIdx = Math.max(...spec.levels.map((l) => l.idx)), tall = L.idx === topIdx ? Math.max(0, ...spec.rooms.filter((r) => r.level === L.idx && !r.outdoor && r.ceilH > L.height).map((r) => r.ceilH)) : 0; /* aukštesnės vienos patalpos lubos viršutiniame aukšte pakelia patį aukštą (P b88452e0) – tai ne klaida */ item('level', 'L' + L.idx, !g ? 'neimanoma' : (Math.abs(g.h - L.height) <= TOL || (tall && Math.abs(g.h - tall) <= TOL)) && Math.abs(g.s - L.slab) <= TOL ? 'ok' : 'netikslu', { want: `${L.height}/${L.slab}`, got: g ? `${g.h}/${g.s}` : '', devCm: g ? Math.max(Math.abs(g.h - L.height), Math.abs(g.s - L.slab)) : undefined, why: g && g.h !== L.height ? `aukšto aukščio laukas priima ${g.h} (ribos 200–450 cm)` : undefined }); }
    // ---- ko neprašyta: programos pačios pridėti aukštai / kambariai (pvz. padėjus laiptus viršutiniame aukšte) ----
    { const extra = await st(([lv, ids]) => { const p = N.App.p, out = []; (p.levels || []).forEach((l) => { const rs = p.rooms.filter((r) => r.level === l.idx); if (!lv.includes(l.idx) && rs.length) out.push({ kind: 'extra-level', id: 'L' + l.idx, got: `neprašytas aukštas ${l.idx}: kambarių ${rs.length}, ${(rs.reduce((t, r) => t + Math.abs(r.pts.reduce((q, a, k) => q + a[0] * r.pts[(k + 1) % r.pts.length][1] - r.pts[(k + 1) % r.pts.length][0] * a[1], 0)) / 2, 0) / 1e4).toFixed(1)} m²` }); }); p.rooms.filter((r) => lv.includes(r.level) && !ids.includes(r.id)).forEach((r) => out.push({ kind: 'extra-room', id: r.id, got: `neprašytas kambarys ${r.level} a.: ${r.name || r.type}, ${(Math.abs(r.pts.reduce((q, a, k) => q + a[0] * r.pts[(k + 1) % r.pts.length][1] - r.pts[(k + 1) % r.pts.length][0] * a[1], 0)) / 2e4).toFixed(1)} m²` })); return out; }, [spec.levels.map((l) => l.idx), Object.values(idMap)]);
      extra.forEach((e) => item(e.kind, e.id, 'netikslu', { want: 'specifikacijoje nėra', got: e.got, why: 'programa pridėjo pati – kopija turi daugiau, nei originalas' })); }
    // ---- stogo aprėptis: ar šlaitinis stogas dengia visą namą, ar dalis žemesnio aukšto liko po plokščiu stogu (viršutinio aukšto kontūras siauresnis už namą) ----
    if (spec.roof && !/^(flat|terrace)$/.test(spec.roof.type)) {
      const exp0 = await st(() => { try { const m = N.RoofGeo.model(N.App.p); return (m.exposed || []).filter((r) => !r.ground).map((r) => ({ level: r.level, terrace: !!r.terrace, m2: Math.round((r.rects || []).reduce((t, q) => { const b = q.r || q; return t + (b[2] - b[0]) * (b[3] - b[1]); }, 0) / 1e3) / 10 })); } catch (e) { return null; } });
      const wantTerr = spec.rooms.some((r) => r.outdoor && (r.onRoof || r.level > 0)) || spec.features.some((f) => f.kind === 'roof-terrace');
      // bandymas pataisyti kaip tai darytų vartotojas: Išorės skydelyje (pažymėjus stogą) „Apatinio aukšto stogas (virš viso kontūro)“ – šlaitinis stogas atviroms apatinio aukšto dalims
      const expFn = () => st(() => { try { const m = N.RoofGeo.model(N.App.p); return (m.exposed || []).filter((r) => !r.ground).map((r) => ({ level: r.level, terrace: !!r.terrace, m2: Math.round((r.rects || []).reduce((t, q) => { const b = q.r || q; return t + (b[2] - b[0]) * (b[3] - b[1]); }, 0) / 1e3) / 10 })); } catch (e) { return null; } });
      let exp = exp0, lowerNote = '';
      if (!wantTerr && (exp0 || []).some((e) => e.m2 > 2)) {
        try {
          if (await roofPanel('[data-act="lower"]')) {
            const ks = await pg.$$eval('[data-act="lower"]', (els) => els.map((e) => e.dataset.k).filter((k) => k && k !== 'x'));
            const want = ks.includes(spec.roof.type) ? spec.roof.type : ks.includes('hip') && spec.roof.type === 'hip' ? 'hip' : ks.includes('gable') ? 'gable' : ks[0];
            if (want) { await click(`[data-act="lower"][data-k="${want}"]`, 'Apatinio aukšto stogas (virš viso kontūro): ' + want, { wait: 900 }); exp = await expFn(); lowerNote = `po „Apatinio aukšto stogas: ${want}“ (buvo ${(exp0 || []).map((e) => e.m2 + ' m²').join(', ')})`; }
          } else lowerNote = 'valdiklio „Apatinio aukšto stogas“ nepasiekiau (stogo 3D pažymėti nepavyko arba jo nėra)';
        } catch (e) { lowerNote = 'apatinio aukšto stogo uždėti nepavyko: ' + e.message.slice(0, 100); }
      }
      H.exposed = exp; H.exposedBefore = exp0; H.lowerNote = lowerNote;
      (exp || []).filter((e) => e.m2 > 2 && !(wantTerr && e.terrace)).forEach((e) => item('roof-coverage', 'L' + e.level, 'netikslu', { want: `${spec.roof.type} stogas virš viso namo`, got: `${e.m2} m² ${e.level + 1} aukšto lieka po plokščiu stogu (${e.terrace ? 'terasa' : 'membrana'})`, why: 'šlaitinis stogas dedamas tik virš viršutinio aukšto kambarių kontūro; kur viršutinis aukštas siauresnis už namą – plokščias stogas' + (lowerNote ? '; ' + lowerNote : '') }));
      if (lowerNote && /^po /.test(lowerNote) && !(exp || []).some((e) => e.m2 > 2 && !(wantTerr && e.terrace))) item('roof-coverage', 'lower', 'ok', { want: `${spec.roof.type} stogas virš viso namo`, got: 'atviros apatinio aukšto dalys uždengtos šlaitiniu stogu', note: lowerNote });
    }
    // ---- angos pabaigoje: ar visos padėtos angos išliko savo vietoje ir ar nėra neprašytų (pvz. balkono durų, kurias prideda programa) ----
    { const fin = await st(() => N.App.p.openings.map((o) => ({ id: o.id, level: o.level, kind: o.kind, x: Math.round(o.x), y: Math.round(o.y), w: o.w, h: o.h, auto: o.auto || '' })));
      for (const o of spec.openings) { const id = opMap[o.id]; if (!id) continue; const m = fin.find((x) => x.id === id), q = W([o.x, o.y]); const was = H.items.find((x) => (x.kind === 'window' || x.kind === 'door') && x.id === o.id);
        if (!m) item('opening-lost', o.id, 'netikslu', { want: `${o.kind} ${o.w}×${o.h} @${o.x},${o.y}`, got: 'pabaigoje angos nebėra (pašalino vėlesnis veiksmas)' });
        else if (was && was.status === 'ok' && (Math.hypot(m.x - q[0], m.y - q[1]) > TOL || Math.abs(m.w - o.w) > TOL || Math.abs(m.h - o.h) > TOL)) item('opening-moved', o.id, 'netikslu', { want: `${o.w}×${o.h} @${o.x},${o.y}`, got: `${m.w}×${m.h} @${m.x - O[0]},${m.y - O[1]}`, devCm: Math.round(Math.max(Math.hypot(m.x - q[0], m.y - q[1]), Math.abs(m.w - o.w), Math.abs(m.h - o.h))), why: 'anga pasikeitė po vėlesnių veiksmų' }); }
      const mine = Object.values(opMap), balc = spec.features.filter((f) => f.kind === 'balcony' || f.kind === 'french-balcony').length;
      const ext = fin.filter((x) => !mine.includes(x.id));
      ext.forEach((x) => item('extra-opening', x.id, 'netikslu', { want: 'specifikacijoje nėra', got: `neprašyta anga ${x.level} a.: ${x.kind} ${x.w}×${x.h} @${x.x - O[0]},${x.y - O[1]}${x.auto ? ' (auto: ' + x.auto + ')' : ''}`, why: 'programa pridėjo pati' + (balc ? ' (name yra balkonas – galbūt balkono durys)' : '') })); }
    // ---- galutinė kambarių patikra (kiti veiksmai galėjo juos pakeisti) ----
    const fin = await roomsNow();
    for (const it of H.items.filter((x) => x.kind === 'room' && x.status !== 'neimanoma' && x.status !== 'nebandyta')) {
      const r = spec.rooms.find((x) => x.id === it.id), me = fin.find((x) => x.id === idMap[r.id]);
      if (!me) { it.status = 'neimanoma'; it.why = 'kambarys vėliau dingo (programa jį pašalino)'; continue; }
      const d = devPts(r.pts.map(W), me.pts); if (Math.round(d) !== it.devCm) { it.devCm = Math.round(d); it.status = d <= TOL ? 'ok' : 'netikslu'; it.note = (it.note || '') + ' (pasikeitė po vėlesnių veiksmų)'; }
    }
    H.project = await st(() => ({ rooms: N.App.p.rooms.length, openings: N.App.p.openings.length, items: N.App.p.items.length, levels: N.App.p.levels.map((l) => ({ idx: l.idx, height: l.height, dz: l.dz || 0, rooms: N.App.p.rooms.filter((r) => r.level === l.idx).length })), top: N.topLevel ? N.topLevel(N.App.p) : null, oddRooms: N.App.p.rooms.filter((r) => !r.pts || r.pts.length < 3 || r.auto || r.type === 'attic' || r.type === 'void').map((r) => ({ level: r.level, type: r.type, name: r.name || '', n: (r.pts || []).length })).slice(0, 8), roofs: (N.App.p.roofs || []).length, roof: { type: N.App.p.roof.type, pitch: N.App.p.roof.pitch, overhang: N.App.p.roof.overhang, ridge: N.App.p.roof.ridge, exposed: N.App.p.roof.exposed }, roofParts: (N.App.p.roofs || []).map((r) => ({ type: r.type, pitch: r.pitch, overhang: r.overhang, rooms: r.rooms.map((id) => { const q = N.App.p.rooms.find((x) => x.id === id); return q ? (q.name || q.type) + ' a.' + q.level : id; }) })), apsaugos: N.Apsaugos.check(N.App.p).map((i) => i.msg).slice(0, 6) }));
    H.idMap = idMap;
    await click('[data-step="plan"]', 'Zona: Planas', { optional: true, wait: 600 });
    await st(() => N.App.plan.fit && N.App.plan.fit()); await pause(500);
    // nukopijuoto namo projektas – kad visi (KRITIKA, KOKYBĖ) matytų tą patį namą: node tests/kritika-langai-matomi.js docs/aruodas/projektai/<id>.json
    try { fs.mkdirSync(path.join(DIR, 'projektai'), { recursive: true }); const pj = await st(() => JSON.stringify(N.App.p)); fs.writeFileSync(path.join(DIR, 'projektai', spec.id + '.json'), pj + '\n'); H.projectBytes = pj.length; } catch (e) { H.errors.push('projekto išsaugoti nepavyko: ' + e.message.slice(0, 80)); }
    fs.mkdirSync(path.join(DIR, 'kadrai'), { recursive: true });
    await pg.screenshot({ path: path.join(DIR, 'kadrai', spec.id + '.jpg'), type: 'jpeg', quality: 60 });
    // antras kadras – 3D vaizdas didelis (išorės apžiūrai akimis: stogas, langai, fasadas); į veiksmų skaičių neįtraukiama
    try { await pg.keyboard.press('Escape'); if (await vis('[data-step="out"]')) { await pg.click('[data-step="out"]', { timeout: 4000 }).catch(() => {}); await pause(1200); } if (await vis('#inSwap')) { await pg.click('#inSwap', { timeout: 4000 }).catch(() => {}); await pause(2500); } await pg.screenshot({ path: path.join(DIR, 'kadrai', spec.id + '-3d.jpg'), type: 'jpeg', quality: 55 }); } catch (e) { /* kadras neprivalomas */ }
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
    try { H.app = require('child_process').execSync('git rev-parse --short $(git merge-base HEAD origin/naktis-cedreo)', { cwd: ROOT, shell: '/bin/bash' }).toString().trim(); H.at = new Date().toISOString().slice(0, 16) + 'Z'; } catch (e) {}
    const c = (s) => H.items.filter((x) => x.status === s).length;
    console.log(`${id}: veiksmų ${H.clicks}, ok ${c('ok')}, netikslu ${c('netikslu')}, neįmanoma ${c('neimanoma')}, nebandyta ${c('nebandyta')}; klaidų ${H.errors.length}; ${H.sec} s`);
    if (process.env.AK_V) { H.items.filter((x) => x.status !== 'ok').forEach((x) => console.log('   ', JSON.stringify(x).slice(0, 300))); H.errors.slice(0, 12).forEach((x) => console.log('   !', x.slice(0, 240))); }
    fs.writeFileSync(path.join(outD, id + '.json'), JSON.stringify(H, null, 1) + '\n');
  }
  await b.close(); srv.close();
})();
