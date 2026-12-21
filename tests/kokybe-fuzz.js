/* KOKYBĖ 5: „durni dizainai“ (fuzz) – atsitiktiniai absurdiški pakeitimai su fiksuota sėkla.
   Savininko reikalavimas: programa turi ATMESTI su paaiškinimu, nelūžti ir neskaičiuoti kainos neįmanomam namui
   (KELIONE 9 „Neįmanomų projektų neturi būti“; kritika A1, A3–A7, A9, K1, P2).
   Kiekvienas atvejis: naujas šablonas → absurdiškas pakeitimas per tą patį kelią kaip vartotojo (p keitimas + N.App.commit()
   arba srities API: N.Slaptas.apply, N.Nuovaza.make) → tikrinama:
     (i)   nelūžta: 0 pageerror / console.error, projektas be NaN;
     (ii)  atmesta: absurdas projekte neliko (arba ištaisytas automatiškai);
     (iii) paaiškinta: parodytas pranešimas (N.App.toast) ar grąžinta priežastis;
     (iv)  kainos neskaičiuoja: jei absurdas liko projekte, kainos juostelė (N.Shell.price().total) nerodo naujos sumos.
   Atvejai: kambarys ant kambario, 45 × 2,4 m holas, 220 m² kambarys, kambarys ore (2 a. be atramos), rūsys be laiptų,
   laiptai į niekur (1 a. name), visas rūsys – slaptas kambarys, nuovaža per rūsio sieną be vartų, langas ant lango,
   sofa per sieną, kambarys už sklypo, susikertantis kambarys, 40 cm ir 15 m lubų aukštis, 5 m durys 3 m sienoje.
   Paleidimas: node tests/kokybe-fuzz.js [sėkla=33] [atvejų=28]; visi: KOKYBE_VISI=1 (200 atvejų). */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-fuzz');
const SEED = parseInt(process.argv[2], 10) || 33, NCASE = parseInt(process.argv[3], 10) || (L.VISI ? 200 : L.GREITAI ? 15 : 28);
const BASE = ['jaukus-80', 'dviaukstis-180', 'su-rusiu', 'seimos-100'];

/* Puslapyje: atvejo taikymas. Grąžina { tag, present(): boolean (absurdas dar projekte), why } */
const APPLY = (c) => {
  const A = N.App, p = A.p, G = N.G, rnd = (() => { let s = c.seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const lv0 = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r) && r.pts.length >= 3);
  const big = lv0.slice().sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0];
  const bb = N.houseBBox(p), s = p.site;
  const rect = (x, y, w, d) => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
  const addRoom = (li, pts, type = 'bedroom', name) => { const r = { id: N.uid('r'), level: li, type, name: name || 'Fuzz', pts }; p.rooms.push(r); return r; };
  const msgs = [];
  let id = null, chk = null, why = '';
  switch (c.kind) {
    case 'ant-kambario': { const b = G.bbox(big.pts); const r = addRoom(0, rect(b.x0 + 20, b.y0 + 20, 300, 300)); id = r.id; chk = () => p.rooms.some((x) => x.id === id && G.bbox(x.pts).x0 < b.x1 - 50 && G.bbox(x.pts).y0 < b.y1 - 50 && G.bbox(x.pts).x1 > b.x0 + 50 && G.bbox(x.pts).y1 > b.y0 + 50 && x.level === 0); break; }
    case 'koridorius-45': { const r = addRoom(0, rect(bb.x0, bb.y1 + 10, 4500, 240), 'hall', 'Holas'); id = r.id; chk = () => p.rooms.some((x) => x.id === id && G.bbox(x.pts).w > 3000); break; }
    case 'milzinas-220': { const r = addRoom(0, rect(bb.x1 + 10, bb.y0, 1480, 1480), 'living'); id = r.id; chk = () => p.rooms.some((x) => x.id === id && G.absArea(x.pts) > 150e4 + 1); break; }
    case 'ore': { const top = Math.max(...p.levels.map((l) => l.idx)); const li = top >= 1 ? 1 : 1; if (!N.getLevel(p, 1)) p.levels.push({ idx: 1, height: 270, slab: 30 }); const r = addRoom(li, rect(bb.x1 + 400, bb.y0, 500, 400)); id = r.id; chk = () => p.rooms.some((x) => x.id === id && x.level === 1 && G.bbox(x.pts).x0 > bb.x1 + 200); break; }
    case 'rusys-be-laiptu': { p.items = p.items.filter((i) => !(N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && i.level < 0)); if (!N.getLevel(p, -1)) p.levels.push({ idx: -1, height: 260, slab: 30 }); const r = addRoom(-1, rect(bb.x0 + 50, bb.y0 + 50, 600, 500), 'storage', 'Rūsys'); id = r.id; chk = () => p.rooms.some((x) => x.id === id) && !p.items.some((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && i.level === -1); break; }
    case 'laiptai-i-nieka': { const c0 = G.centroid(big.pts); const it = { id: N.uid('i'), level: Math.max(...p.levels.map((l) => l.idx)), cat: 'stairs-straight', x: Math.round(c0[0]), y: Math.round(c0[1]), rot: 0 }; p.items.push(it); id = it.id; chk = () => p.items.some((x) => x.id === id) && !N.getLevel(p, it.level + 1); break; }
    case 'slaptas-rusys': { if (!N.getLevel(p, -1)) p.levels.push({ idx: -1, height: 260, slab: 30 }); const r = addRoom(-1, bb ? rect(bb.x0, bb.y0, bb.w, bb.h) : rect(0, 0, 1000, 1000), 'storage', 'Rūsys'); const res = N.Slaptas.apply(p, r.id, 'bookcase') || {}; (res.msgs || []).forEach((m) => msgs.push(m)); id = r.id; chk = () => p.rooms.some((x) => x.id === id && x.secret && G.absArea(x.pts) > 40e4); break; }
    case 'nuovaza-per-siena': { if (!N.getLevel(p, -1)) p.levels.push({ idx: -1, height: 260, slab: 30 }); if (!p.rooms.some((r) => r.level === -1)) addRoom(-1, rect(bb.x0, bb.y0, bb.w, bb.h), 'storage', 'Rūsys'); p.openings = p.openings.filter((o) => !(o.level === -1 && o.type === 'garage')); p.ramps = p.ramps || []; const r = N.Nuovaza.make(p, { type: 'straight', fromLevel: -1, toLevel: 0, x: (bb.x0 + bb.x1) / 2, y: bb.y0 + bb.h / 2, dir: 90, width: 320 }); if (r && !p.ramps.includes(r)) p.ramps.push(r); id = r && r.id; chk = () => (p.ramps || []).some((x) => x.id === id) && !p.openings.some((o) => o.level === -1 && o.kind === 'door' && (o.w || 0) >= 240); break; }
    case 'langas-ant-lango': { const w0 = p.openings.find((o) => o.kind === 'window' && o.level === 0); if (!w0) return { skip: 'nėra lango' }; const o = Object.assign({}, w0, { id: N.uid('o') }); p.openings.push(o); id = o.id; chk = () => p.openings.some((x) => x.id === id && Math.hypot(x.x - w0.x, x.y - w0.y) < 30); break; }
    case 'sofa-per-siena': { const g = N.levelGeom(p, 0), w = g.walls.filter((x) => x.ext && G.dist(x.a, x.b) > 400)[0]; if (!w) return { skip: 'nėra sienos' }; const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]; const ang = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]) * 180 / Math.PI; const cat = N.ITEMS.sofa ? 'sofa' : Object.keys(N.ITEMS).find((k) => /sofa/.test(k)); const it = { id: N.uid('i'), level: 0, cat, x: Math.round(m[0]), y: Math.round(m[1]), rot: Math.round(ang) }; p.items.push(it); id = it.id; chk = () => p.items.some((x) => x.id === id && G.proj(w.a, w.b, [x.x, x.y]).d < 30); break; }
    case 'uz-sklypo': { const r = addRoom(0, rect(s.x + s.w + 300, s.y + 200, 400, 400)); id = r.id; chk = () => p.rooms.some((x) => x.id === id && x.pts.some((q) => q[0] > s.x + s.w + 5)); break; }
    case 'susikertantis': { const b = [bb.x1 + 100, bb.y0]; const r = addRoom(0, [[b[0], b[1]], [b[0] + 500, b[1] + 500], [b[0] + 500, b[1]], [b[0], b[1] + 500]]); id = r.id; chk = () => { const x = p.rooms.find((q) => q.id === id); return !!x && N.Apsaugos.selfCross && N.Apsaugos.selfCross(x.pts); }; break; }
    case 'lubos-40': { const l = N.getLevel(p, 0); l.height = 40; chk = () => N.getLevel(p, 0).height < 200; break; }
    case 'lubos-1500': { const l = N.getLevel(p, 0); l.height = 1500; chk = () => N.getLevel(p, 0).height > 600; break; }
    case 'durys-5m': { const g = N.levelGeom(p, 0), w = g.walls.find((x) => G.dist(x.a, x.b) > 250 && G.dist(x.a, x.b) < 400); if (!w) return { skip: 'nėra 3 m sienos' }; const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]; const o = { id: N.uid('o'), level: 0, kind: 'door', type: 'single', x: Math.round(m[0]), y: Math.round(m[1]), w: 500, h: 210, sill: 0, hinge: 'l' }; p.openings.push(o); id = o.id; chk = () => p.openings.some((x) => x.id === id && x.w > G.dist(w.a, w.b)); break; }
  }
  return { id, chk, msgs, why };
};

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const pg = A.pg;
  // visi pranešimai (toast) – užrašomi
  await pg.evaluate(() => { const A = N.App, o = A.toast.bind(A); window._kokMsg = []; A.toast = (m, b, f) => { window._kokMsg.push(String(m)); return o(m, b, f); }; });
  const KINDS = ['ant-kambario', 'koridorius-45', 'milzinas-220', 'ore', 'rusys-be-laiptu', 'laiptai-i-nieka', 'slaptas-rusys', 'nuovaza-per-siena', 'langas-ant-lango', 'sofa-per-siena', 'uz-sklypo', 'susikertantis', 'lubos-40', 'lubos-1500', 'durys-5m'];
  let st = SEED >>> 0; const rnd = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
  const cases = [];
  for (let i = 0; i < NCASE; i++) cases.push({ kind: i < KINDS.length ? KINDS[i] : KINDS[Math.floor(rnd() * KINDS.length)], base: BASE[Math.floor(rnd() * BASE.length)], seed: Math.floor(rnd() * 1e9) });
  const res = { crash: [], accepted: [], silent: [], priced: [], nan: [] };
  const byKind = {};
  for (const c of cases) {
    const tag = `${c.kind}@${c.base}`;
    A.log.ctx = tag; const e0 = A.log.err.length;
    await L.openTpl(pg, c.base);
    const r = await pg.evaluate(async (c) => {
      const APPLY = eval('(' + c.src + ')');
      window._kokMsg = [];
      const price0 = N.Shell && N.Shell.price ? N.Shell.price().total : null;
      let a;
      try { a = APPLY(c); } catch (e) { return { crash: 'taikant: ' + e.message }; }
      if (a.skip) return { skip: a.skip };
      try { N.App.commit(); } catch (e) { return { crash: 'commit: ' + e.message }; }
      await new Promise((r) => setTimeout(r, 450));
      const p = N.App.p;
      let present = false;
      try { present = a.chk ? !!a.chk() : false; } catch (e) { present = 'nežinoma: ' + e.message; }
      const price1 = N.Shell && N.Shell.price ? N.Shell.price().total : null;
      const nan = JSON.stringify(p).match(/NaN|Infinity/) ? 'NaN projekte' : '';
      const issues = (N.Apsaugos.check(p) || []).map((x) => x.text || x.msg || x.code).slice(0, 2);
      return { present, msgs: window._kokMsg.concat(a.msgs || []), price0, price1, nan, issues };
    }, Object.assign({}, c, { src: APPLY.toString() }));
    const errs = A.log.err.slice(e0);
    byKind[c.kind] = byKind[c.kind] || { n: 0, bad: 0 };
    byKind[c.kind].n++;
    if (r.skip) continue;
    let bad = false;
    if (r.crash || errs.length) { res.crash.push(`${tag}: ${r.crash || errs[0]}`); bad = true; }
    if (r.nan) { res.nan.push(tag); bad = true; }
    if (!r.crash) {
      if (r.present) { res.accepted.push(`${tag}${r.present !== true ? ' (' + r.present + ')' : ''}`); bad = true; }
      if (!r.msgs.length) { res.silent.push(`${tag}${r.present ? ' (priimta)' : ' (atmesta)'}`); bad = true; }
      if (r.present === true && typeof r.price1 === 'number' && isFinite(r.price1) && r.price1 !== r.price0) { res.priced.push(`${tag}: ${Math.round(r.price0)} → ${Math.round(r.price1)} €`); bad = true; }
    }
    if (bad) byKind[c.kind].bad++;
    if (process.env.KOKYBE_V) console.log(tag, JSON.stringify(r).slice(0, 300));
  }
  const n = cases.length;
  R.chk(!res.crash.length, `(i) nelūžta: ${n} absurdiškų pakeitimų, lūžo ${res.crash.length}`, 'P', res.crash.slice(0, 4).join(' | '));
  R.chk(!res.nan.length, `(i) projekte nėra NaN / Infinity (pažeista ${res.nan.length})`, 'P', res.nan.join(', '));
  R.chk(!res.accepted.length, `(ii) absurdas atmestas: priimta ${res.accepted.length} iš ${n}`, 'P', res.accepted.join(', '));
  R.chk(!res.silent.length, `(iii) su paaiškinimu: be pranešimo ${res.silent.length} iš ${n}`, 'P', res.silent.join(', '));
  R.chk(!res.priced.length, `(iv) neįmanomam namui kaina neskaičiuojama: įkainota ${res.priced.length} iš ${n}`, 'K', res.priced.slice(0, 6).join(', '));
  console.log('pagal atvejį (blogi/visi): ' + Object.entries(byKind).map(([k, v]) => `${k} ${v.bad}/${v.n}`).join(', '));
  console.log(`sėkla ${SEED}, ${n} atvejų, ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-FUZZ: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
