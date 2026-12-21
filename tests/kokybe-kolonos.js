/* KOKYBĖ 10: kolonos ir stulpai (iš tarpatramio pataisymų, p.supports kind: 'column') nestovi ant baldų ir neina per stalą
   kambario viduryje (koordinatoriaus užduotis; kadras „po“ dviaukstis-180 svetainė – tamsus stulpas per valgomojo stalą).
   Visi 323 šablonai atidaromi kaip vartotojo (N.App.newFromTemplate – su šablonų pataisomis ir baldais), be 3D laukimo.
   (1) Kolonos pėdsakas (30 × 30 cm, arba produkto matmenys) nekerta jokio to aukšto ≥ 40 cm aukščio baldo (stalo, kėdžių, sofos, lovos…).
   (1a) Kolona nestovi laiptuose (laiptų pėdsake to paties ar žemesnio aukšto; kritikas: 23 kolonos, 7 šablonai).
   (2) Kolona nestovi durų angoje (iki 30 cm nuo durų centro linijos per durų plotį).
   (3) Informacija: kiek kolonų laisvai stovi kambario viduryje (> 60 cm nuo sienų) – sąraše; tai ne klaida, bet tikrinti su kadru.
   Trukmė ~1 min. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-kolonos');

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const r = await A.pg.evaluate(async () => {
    const G = N.G, ids = [...new Set(N.TEMPLATES.concat(N.TplPlus.all()).map((t) => t.id))], out = { n: 0, cols: 0, furn: [], door: [], mid: [], stairs: [], stT: new Set() };
    const SKIP = /^(rug|ceilingLight|pendant|mirror|towel|wallLight|picture|curtain)$/;
    // 3D statyba nereikalinga – sustabdoma, kad būtų greita
    const v3 = N.App.v3; if (v3) v3._kokPause = true;
    for (const id of ids) {
      N.App.newFromTemplate(id);
      const p = N.App.p; out.n++;
      const cols = (p.supports || []).filter((s) => s.kind === 'column' && s.x != null);
      for (const c of cols) {
        out.cols++;
        const h = ((c.w || c.size || 30) / 2), pts = [[c.x - h, c.y - h], [c.x + h, c.y - h], [c.x + h, c.y + h], [c.x - h, c.y + h]];
        const hitIt = p.items.find((it) => { if (it.level !== c.level || !N.ITEMS[it.cat] || N.ITEMS[it.cat].stairs || SKIP.test(N.ITEMS[it.cat].model || '')) return false; const dm = N.itemDims(it); if (!dm || dm.h < 40) return false; const ip = G.itemPts(it, dm.w, dm.d); return pts.some((q) => G.inPoly(q, ip)) || ip.some((q) => G.inPoly(q, pts)) || G.inPoly([c.x, c.y], ip); });
        const rm = p.rooms.find((r) => r.level === c.level && !N.isOutdoor(r) && G.inPoly([c.x, c.y], r.pts));
        const hitSt = p.items.find((it) => (it.level === c.level || it.level === c.level - 1) && N.ITEMS[it.cat] && N.ITEMS[it.cat].stairs && (() => { const dm = N.itemDims(it), ip = G.itemPts(it, dm.w, dm.d); return pts.some((q) => G.inPoly(q, ip)) || ip.some((q) => G.inPoly(q, pts)); })());
        if (hitSt) { out.stairs.push(`${id}: kolona ${c.id} (${c.level}) laiptuose „${hitSt.cat}“`); out.stT.add(id); }
        if (hitIt) out.furn.push(`${id}: kolona ${c.id} (${c.level}) per „${hitIt.cat}“${rm ? ' – ' + (rm.name || rm.type) : ''}`);
        const g = N.levelGeom(p, c.level);
        const dr = g.openings.find((at) => at.o.kind === 'door' && (() => { const Lw = G.dist(at.wall.a, at.wall.b), pr = G.proj(at.wall.a, at.wall.b, [c.x, c.y]); return pr.d < 30 + h && Math.abs(pr.t * Lw - at.along) < (at.o.w || 90) / 2 + h; })());
        if (dr) out.door.push(`${id}: kolona ${c.id} (${c.level}) durų angoje`);
        if (rm) { const dW = Math.min(...g.walls.filter((w) => G.dist(w.a, w.b) > 1).map((w) => G.proj(w.a, w.b, [c.x, c.y]).d)); if (dW > 60) out.mid.push(`${id} – ${rm.name || rm.type}`); }
      }
    }
    if (v3) v3._kokPause = false;
    out.stT = out.stT.size;
    return out;
  });
  R.chk(r.n >= 300, `atidaryta šablonų: ${r.n}, kolonų: ${r.cols}`, 'P');
  R.chk(!r.furn.length, `(1) kolonos nestovi ant baldų / per stalą: ${r.furn.length} iš ${r.cols}`, 'P', r.furn.slice(0, 6).join(' | '));
  R.chk(!r.stairs.length, `(1a) kolonos nestovi laiptuose: ${r.stairs.length} kolonų, ${r.stT} šablonų`, 'P', r.stairs.slice(0, 6).join(' | '));
  R.chk(!r.door.length, `(2) kolonos ne durų angoje: ${r.door.length} iš ${r.cols}`, 'P', r.door.slice(0, 6).join(' | '));
  console.log(`(3) laisvai kambario viduryje stovinčių kolonų: ${r.mid.length} iš ${r.cols}${r.mid.length ? ' – ' + [...new Set(r.mid)].slice(0, 8).join(', ') : ''}`);
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-KOLONOS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
