/* KOKYBĖ 7: veikėjas nepereina kiaurai baldų, laiptų šonų ir tvorų (kritika V4; koordinatoriaus užduotis 2).
   Tikras vaikščiojimo kodas (N.App.v3._walkTry / _collide / _floorAt), be pelės.
   (1) Baldai: kiekvienas name stovintis daiktas ≥ 40 cm aukščio (lovos, sofos, stalai, spintos, kėdės, virtuvės baldai…;
       ne kilimai, šviestuvai, veidrodžiai, dušai) – iš 4 pusių, 45 cm nuo krašto, einama 120 cm į centrą: veikėjas neturi atsidurti baldo pėdsake.
   (2) Laiptų šonai: viršutiniame aukšte prie laiptų angos – iš kiekvienos angos kraštinės, išskyrus išėjimo, einama 100 cm į angą:
       veikėjas neturi įkristi į angą (nusileisti > 30 cm ar atsidurti žemesniame aukšte).
   (3) Tvora: sklype su tvora (p.site.fence) iš 1 m nuo ribos einama 3 m į lauką (3 taškai kiekvienoje ne gatvės pusėje) – už ribos neišeinama.
   (4) Pradžia: įėjus trečiu asmeniu veikėjas nestovi baldo viduje.
   Greitai: 5 šablonai (~1 min); KOKYBE_VISI=1 – kas 6-as šablonas. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-kliutys');
const QUICK = L.GREITAI ? ['dviaukstis-180', 'jaukus-80', 'miesto-3'] : ['dviaukstis-180', 'jaukus-80', 'klasika-mansarda', 'miesto-3', 'su-rusiu'];
const SKIP = /^(rug|ceilingLight|pendant|mirror|towel|shower|wallLight|picture|curtain|stairs)$/;

const CHECK = () => {
  const v = N.App.v3, p = N.App.p, G = N.G, w = v.walk;
  const out = { furn: [], furnN: 0, hole: [], holeN: 0, fence: [], fenceN: 0, spawn: '' };
  const SKIP = /^(rug|ceilingLight|pendant|mirror|towel|shower|wallLight|picture|curtain|stairs)$/;
  const put = (x, y, li) => { w.x = x; w.y = y; w.level = li; w.path = null; const f = v._floorAt(x, y, li); w.fy = f.y; w.tfy = f.y; };
  const walk = (to, n) => { for (let i = 0; i < n; i++) { const dx = to[0] - w.x, dy = to[1] - w.y, d = Math.hypot(dx, dy); if (d < 2) break; const s = Math.min(5, d); v._walkTry(w.x + dx / d * s, w.y + dy / d * s); w.fy = w.tfy; } };
  const free = (q, li) => { const c = v._collide(q[0], q[1], li); return Math.hypot(c[0] - q[0], c[1] - q[1]) < 1; };
  const inRoom = (q, li) => p.rooms.some((r) => r.level === li && !N.isOutdoor(r) && G.inPoly(q, r.pts));
  const obst = p.items.filter((it) => { const d = N.ITEMS[it.cat]; if (!d || d.stairs || SKIP.test(d.model || '')) return false; const dm = N.itemDims(it); return dm && dm.h >= 40 && dm.w >= 20 && dm.d >= 20 && inRoom([it.x, it.y], it.level); });
  const foot = obst.map((it) => { const dm = N.itemDims(it); return { it, pts: G.itemPts(it, dm.w, dm.d), inner: G.itemPts(it, Math.max(4, dm.w - 16), Math.max(4, dm.d - 16)), dm }; });
  const inAny = (q, li, self) => foot.some((f) => f !== self && f.it.level === li && G.inPoly(q, f.pts));
  // (1) baldai
  for (const f of foot) {
    const { it, dm } = f, a = ((it.rot || 0) * Math.PI) / 180, ux = [Math.cos(a), Math.sin(a)], uy = [-Math.sin(a), Math.cos(a)];
    for (const [u, half] of [[ux, dm.w / 2], [[-ux[0], -ux[1]], dm.w / 2], [uy, dm.d / 2], [[-uy[0], -uy[1]], dm.d / 2]]) {
      const s = [it.x + u[0] * (half + 45), it.y + u[1] * (half + 45)];
      if (!inRoom(s, it.level) || !free(s, it.level) || inAny(s, it.level, null)) continue;
      put(s[0], s[1], it.level); out.furnN++;
      walk([it.x - u[0] * 75, it.y - u[1] * 75], 26);
      if (G.inPoly([w.x, w.y], f.inner)) out.furn.push(`${it.cat} (${it.level})`);
    }
  }
  // (2) laiptų angos šonai
  for (const it of p.items.filter((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs && N.getLevel(p, i.level + 1))) {
    const up = it.level + 1, z1 = N.levelZ(p, up) / 100;
    const hole = (N.stairHoleOutline && N.stairHoleOutline(it)) || G.itemPts(it, N.itemDims(it).w, N.itemDims(it).d);
    for (let i = 0; i < hole.length; i++) {
      const a = hole[i], b = hole[(i + 1) % hole.length], Le = G.dist(a, b); if (Le < 60) continue;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = G.centroid(hole);
      let n = [-(b[1] - a[1]) / Le, (b[0] - a[0]) / Le]; if ((c[0] - m[0]) * n[0] + (c[1] - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
      const inside = [m[0] + n[0] * 20, m[1] + n[1] * 20], f = v._floorAt(inside[0], inside[1], up);
      if (f.level === up && f.y > z1 - 0.25) continue; // išėjimo kraštinė (laiptų viršus)
      const s = [m[0] - n[0] * 50, m[1] - n[1] * 50];
      if (!inRoom(s, up) || !free(s, up) || inAny(s, up, null)) continue;
      put(s[0], s[1], up); out.holeN++;
      walk([m[0] + n[0] * 50, m[1] + n[1] * 50], 22);
      if (w.level !== up || w.tfy < z1 - 0.3) out.hole.push(`${it.cat} (${up}): įkrenta ${Math.round((z1 - w.tfy) * 100)} cm`);
    }
  }
  // (3) tvora
  const st = p.site;
  if (st && st.fence && st.w) {
    let street = null; try { const e = (N.Norms.siteReg(p).edges || []).find((x) => x.street); street = e && e.dir; } catch (e) { /* be gatvės */ }
    const sides = { N: [[1, 0], [0, -1], [st.x, st.y]], S: [[1, 0], [0, 1], [st.x, st.y + st.d]], W: [[0, 1], [-1, 0], [st.x, st.y]], E: [[0, 1], [1, 0], [st.x + st.w, st.y]] };
    for (const [dir, [t, n, o]] of Object.entries(sides)) {
      if (dir === street) continue;
      const Ls = t[0] ? st.w : st.d;
      for (const k of [0.25, 0.5, 0.75]) {
        const e = [o[0] + t[0] * Ls * k, o[1] + t[1] * Ls * k], s = [e[0] - n[0] * 100, e[1] - n[1] * 100];
        if (inRoom(s, 0) || !free(s, 0)) continue;
        put(s[0], s[1], 0); out.fenceN++;
        walk([e[0] + n[0] * 200, e[1] + n[1] * 200], 70);
        const outS = w.x < st.x - 5 || w.x > st.x + st.w + 5 || w.y < st.y - 5 || w.y > st.y + st.d + 5;
        if (outS) out.fence.push(`${dir} ${Math.round(k * 100)} %`);
      }
    }
  }
  return out;
};

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const all = await A.pg.evaluate(() => [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))]);
  const list = L.VISI ? all.filter((_, i) => i % 6 === 0) : QUICK;
  const agg = { furn: [], hole: [], fence: [], spawn: [] }; let fN = 0, fB = 0, hN = 0, hB = 0, tN = 0, tB = 0;
  for (const id of list) {
    A.log.ctx = id;
    await L.openTpl(A.pg, id);
    await A.pg.evaluate(() => N.App.setCamType('third')); await A.pg.waitForTimeout(250);
    const sp = await A.pg.evaluate(() => { const w = N.App.v3.walk, p = N.App.p; const it = p.items.find((i) => i.level === w.level && N.ITEMS[i.cat] && !N.ITEMS[i.cat].stairs && !/^(rug|ceilingLight|pendant)$/.test(N.ITEMS[i.cat].model || '') && N.itemDims(i).h >= 40 && N.G.inPoly([w.x, w.y], N.G.itemPts(i, N.itemDims(i).w - 10, N.itemDims(i).d - 10))); return it ? it.cat : ''; });
    if (sp) agg.spawn.push(`${id}: ${sp}`);
    const r = await A.pg.evaluate(CHECK);
    fN += r.furnN; fB += r.furn.length; hN += r.holeN; hB += r.hole.length; tN += r.fenceN; tB += r.fence.length;
    if (r.furn.length) agg.furn.push(`${id}: ${r.furn.length}/${r.furnN} (${[...new Set(r.furn)].slice(0, 5).join(', ')})`);
    if (r.hole.length) agg.hole.push(`${id}: ${r.hole.slice(0, 2).join('; ')}`);
    if (r.fence.length) agg.fence.push(`${id}: ${r.fence.join(', ')}`);
  }
  const pc = (b, n) => (n ? Math.round((b / n) * 100) : 0) + ' %';
  R.chk(!fB, `(1) kiaurai baldų: ${fB}/${fN} bandymų (${pc(fB, fN)})`, 'P', agg.furn.slice(0, 4).join(' | '));
  R.chk(!hB, `(2) į laiptų angą iš šono: ${hB}/${hN} (${pc(hB, hN)})`, 'P', agg.hole.slice(0, 4).join(' | '));
  R.chk(!tB, `(3) pro tvorą: ${tB}/${tN} (${pc(tB, tN)})`, 'P', agg.fence.slice(0, 4).join(' | '));
  R.chk(!agg.spawn.length, `(4) trečiu asmeniu pradžia ne baldo viduje (${agg.spawn.length}/${list.length})`, 'P', agg.spawn.join(', '));
  require('fs').writeFileSync(require('path').join(process.env.OUT || require('path').join(require('os').tmpdir(), 'namas-test-out'), 'kokybe-kliutys-skaiciai.json'), JSON.stringify({ fN, fB, hN, hB, tN, tB }));
  console.log(`šablonų ${list.length}, ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-KLIUTYS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
