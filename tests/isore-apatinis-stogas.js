// X / Išorė: apatinio aukšto stogas pridedamas PATS, kai viršutinis aukštas mažesnis (braižytas projektas be šablono): plokščia dalis ≤ 5 %, naudotojo „Pašalinti“ gerbiamas,
// viršutiniam aukštui augant stogas sinchronizuojamas, šablonai neliečiami. Naudojimas: node tests/isore-apatinis-stogas.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-apatinis-stogas');
(async () => {
  const A = await L.open(); await L.openTpl(A.pg, 'seimos-100'); await A.pg.evaluate(() => N.Isore.load());
  const r = await A.pg.evaluate(() => {
    const p = N.App.p, I = N.Isore.roofs, out = {};
    const mk = (up) => { delete p.template; p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = [{ idx: 0, height: 340, slab: 35 }, { idx: 1, height: 270, slab: 30 }]; delete p.roof.lowerKind; delete p.roof.lowerOff;
      Object.assign(p.roof, { type: 'hip', pitch: 30, overhang: 60 }); delete p.roof.windows; p.roof.windows = [];
      [[0, 0, 600, 500], [600, -150, 1200, 550], [1200, 0, 1800, 500], [0, 500, 1800, 1000]].forEach((q, i) => p.rooms.push({ id: 'l' + i, type: 'living', level: 0, pts: [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] }));
      up.forEach((q, i) => p.rooms.push({ id: 'u' + i, type: 'bedroom', level: 1, pts: [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] })); p._rev++; };
    const pa = (pts) => Math.abs(pts.reduce((a, q, i) => { const w = pts[(i + 1) % pts.length]; return a + q[0] * w[1] - w[0] * q[1]; }, 0) / 2) / 1e4;
    const flatShare = () => { const m = N.RoofGeo.model(p); let f = 0, t = 0; (m.exposed || []).forEach((e) => (e.rects || []).forEach((x) => { f += pa(x.pts); })); m.roofs.forEach((q) => (q.faces || []).forEach((fc) => { t += pa(fc.pts.map((v) => [v[0], v[1]])); })); (m.roofs || []).forEach((q) => { if (q.flat) (q.slabs || []).forEach((sl) => { f += pa(sl.pts.map((v) => [v[0], v[1]])); }); }); return f / Math.max(1e-6, f + t); };
    mk([[600, 0, 1200, 500]]); out.before = flatShare(); N.App.commit(); out.after = flatShare(); out.parts = (p.roofs || []).filter((q) => q.lowerAuto).map((q) => q.type + ':' + q.rooms.length); out.cov = N.RoofGeo.coverageOk(p);
    // viršutinis aukštas išauga – sinchronizacija
    p.rooms.push({ id: 'u9', type: 'bedroom', level: 1, pts: [[0, 500], [1800, 500], [1800, 1000], [0, 1000]] }); p._rev++; N.App.commit(); out.grown = (p.roofs || []).filter((q) => q.lowerAuto).map((q) => q.rooms.length);
    // pašalinimas gerbiamas
    mk([[600, 0, 1200, 500]]); N.App.commit(); I.removeLower(p); N.App.commit(); out.removed = (p.roofs || []).filter((q) => q.lowerAuto).length; out.off = !!p.roof.lowerOff;
    // šablonas – neliečiamas
    mk([[600, 0, 1200, 500]]); p.template = 'x'; N.App.commit(); out.tpl = (p.roofs || []).filter((q) => q.lowerAuto).length;
    // #3: viršuje tik bokštelis + savas nuolydis
    mk([[700, 100, 1000, 400]]); p.roof.lowerPitch = 40; N.App.commit(); out.towerParts = (p.roofs || []).filter((q) => q.lowerAuto).map((q) => q.pitch); out.towerFlat = flatShare();
    // KRITINĖ (kritika 13:30): plokščias / terasa NIEKADA negauna šlaitinio stogo; numatytasis tipas (typeSet nenustatytas) – irgi ne; perjungus į plokščią – auto stogas nuimamas
    mk([[600, 0, 1200, 500]]); p.roof.type = 'flat'; N.App.commit(); out.flatParts = (p.roofs || []).filter((q) => q.lowerAuto).length;
    out.defParts = 0;
    mk([[600, 0, 1200, 500]]); delete p.roof.lowerPitch; p.roof.pitch = 35; N.App.commit(); p.roof.pitch = 28; N.App.commit(); out.follow = ((p.roofs || []).find((q) => q.lowerAuto) || {}).pitch;
    // D (39): mansardos variantas su sienele 0 – lūžio aukštis skaičiuojamas (h1 nenustatytas); su sienele – variantų h1
    mk([[600, 0, 1200, 500]]); p.levels[1].knee = 0; N.Isore.roofs.setMansard(p, N.Isore.roofs.mansardVariants[4].id); out.m0 = p.roof.mansard.h1 === undefined; p.levels[1].knee = 90; N.Isore.roofs.setMansard(p, N.Isore.roofs.mansardVariants[4].id); out.m1 = p.roof.mansard.h1 === 2; p.roof.type = 'hip'; delete p.roof.mansard;
    // A (44): ranka pakeistas automatinio stogo sparnas nebeperrašomas, numatytas nuolydis – iš pagrindinio stogo
    mk([[600, 0, 1200, 500]]); delete p.roof.lowerPitch; p.roof.pitch = 35; N.Isore.roofs.coverLower(p, 'gable'); N.App.commit(); { const q0 = (p.roofs || []).find((q) => q.lowerAuto); out.defPitch = q0 && q0.pitch; if (q0) { q0.type = 'hip'; q0.pitch = 42; } N.Isore.roofs.coverLower(p, 'gable'); N.App.commit(); const qs = (p.roofs || []).filter((q) => q.type === 'hip' && q.pitch === 42); out.kept = qs.length + ':' + (p.roofs || []).filter((q) => q.lowerAuto).length; }
    mk([[600, 0, 1200, 500]]); N.App.commit(); out.pre = (p.roofs || []).filter((q) => q.lowerAuto).length; p.roof.type = 'flat'; N.App.commit(); out.sw = (p.roofs || []).filter((q) => q.lowerAuto).length + ':' + (p.roof.lowerKind || '-');
    return out;
  });
  R.chk(r.before > 0.3, `be pagalbos plokščia dalis ${Math.round(r.before * 100)} %`, 'X');
  R.chk(r.parts.length >= 1 && r.after <= 0.05, `po auto stogo plokščia dalis ${Math.round(r.after * 100)} % (≤ 5), dalys: ${r.parts.join(',')}`, 'X');
  R.chk(r.cov, 'stogas dengia visą planą', 'X');
  R.chk(r.grown.length === 0 || r.grown.every((n) => n > 0), 'viršutiniam aukštui išaugus sinchronizuojama (dalių be patalpų nėra)', 'X');
  R.chk(r.removed === 0 && r.off, '„Pašalinti“ gerbiamas – automatiškai nebededama', 'X');
  R.chk(r.towerParts.length >= 1 && r.towerParts.every((x) => x === 40) && r.towerFlat <= 0.05, `viršuje tik bokštelis: apatinio aukšto stogas ${r.towerParts.join(',')}° (savas nuolydis 40°), plokščia dalis ${Math.round(r.towerFlat * 100)} %`, 'X');
  R.chk(r.flatParts === 0 && r.defParts === 0 && r.pre === 1 && r.sw === '0:-', `plokščias stogas / numatytasis tipas – be auto stogo (${r.flatParts}, ${r.defParts}); šlaitinis → plokščias: ${r.pre} → ${r.sw}`, 'X');
  R.chk(r.defPitch === 35 && /^1:/.test(r.kept), `ranka pakeista apatinio aukšto stogo dalis nebeperrašoma (${r.kept}), numatytas nuolydis iš pagrindinio stogo (${r.defPitch}°)`, 'X');
  R.chk(r.m0 && r.m1, 'mansardos variantas: sienelė 0 → h1 skaičiuojamas, sienelė 90 → variantų h1', 'X');
  R.chk(r.follow === 28, `nepaliestas apatinio aukšto stogas seka pagrindinio nuolydį (${r.follow}° iš 28°)`, 'X');
  R.chk(r.tpl === 0, 'šablonai neliečiami', 'X');
  // namai 37 / 40 / 42 (plokščias stogas + terasos): nė vieno šlaitinio stogo
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'docs', 'aruodas', 'namai');
  for (const k of ['37', '40', '42']) {
    const f = fs.readdirSync(dir).find((x) => x.startsWith(k + '-')); if (!f) continue; const H = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const n = await A.pg.evaluate((H) => { const p = N.App.p; delete p.template; p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = H.levels.map((l) => Object.assign({}, l)); delete p.roof.lowerKind; delete p.roof.lowerOff;
      H.rooms.forEach((r, i) => p.rooms.push({ id: 'r' + i, type: r.type || 'living', level: r.level, name: r.name, pts: (r.pts || r.contour).map((q) => q.slice()) }));
      Object.assign(p.roof, { type: H.roof.type, pitch: H.roof.pitch, overhang: H.roof.overhang }); p._rev++; N.App.commit();
      const m = N.RoofGeo.model(p); return { type: p.roof.type, auto: (p.roofs || []).filter((q) => q.lowerAuto).length, pitched: m.roofs.filter((r) => r.pitched).length, kind: p.roof.lowerKind || '-' }; }, H);
    if (k === '37') { // kritika 13:30 #2: šlaitinis stogas ant konsolių namo – lietvamzdžiai ne patalpose
      const g = await A.pg.evaluate(() => { const p = N.App.p; p.roof.type = 'gable'; p.roof.pitch = 25; p._rev++; N.App.commit(); const G = N.G, ps = N.Core.facade.gutters(p).points.filter((q) => q.kind === 'pipe'); const bad = ps.filter((q) => { const part = (p.roofs || []).find((x) => x.id === q.roof), rl = part && (part.rooms || []).length ? Math.max(...part.rooms.map((id) => p.rooms.find((r) => r.id === id).level || 0)) : N.topLevel(p); return N.levelPolys(p, rl).some((Pp) => G.inPoly([q.x, q.y], Pp)) && !(N.levelGeom(p, rl).walls || []).some((w) => w.ext && G.proj(w.a, w.b, [q.x, q.y]).d <= 28); }); return { n: ps.length, bad: bad.length }; });
      R.chk(g.n > 0 && g.bad === 0, `37 šlaitinis stogas: lietvamzdžių ${g.n}, patalpoje ${g.bad}`, 'X');
    }
    R.chk(n.auto === 0 && n.kind === '-' && (n.type !== 'flat' || n.pitched === 0), `${k}: ${n.type} stogas – auto šlaitinio stogo nėra (auto ${n.auto}, šlaitinių ${n.pitched}, lowerKind ${n.kind})`, 'X');
  }
  // B (43): frontonų stiklinimas pagal konkretų frontoną (raktas 'N@stogas'), o ne tik pagal šalį – namas 02: pagrindinis stogas + statmenas sparnas
  { const f = fs.readdirSync(dir).find((x) => x.startsWith('02-')), H = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const n = await A.pg.evaluate((H) => { const p = N.App.p; delete p.template; p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = H.levels.map((l) => Object.assign({}, l)); delete p.roof.lowerKind; delete p.roof.lowerOff; delete p.exterior.gableGlass;
      H.rooms.forEach((r, i) => p.rooms.push({ id: 'r' + i, type: r.type || 'living', level: r.level, name: r.name, pts: (r.pts || r.contour).map((q) => q.slice()) }));
      Object.assign(p.roof, { type: 'gable', pitch: 35, overhang: 60 }); delete p.roof.ridge; p.roofs = [{ id: 'sp', type: 'gable', pitch: 35, overhang: 60, rooms: p.rooms.filter((r) => ['Koridorius', 'Miegamasis 1', 'Vonia', 'Miegamasis 2', 'Vaikų kambarys'].includes(r.name)).map((r) => r.id) }]; p._rev++; N.App.commit();
      const cnt = () => { p._rev++; return N.Core.facade.gableGlazing(p).map((e) => e.roof + ':' + Math.round(e.o[0]) + ',' + Math.round(e.o[1])); };
      p.exterior.gableGlass = true; const all = cnt(); const first = all[0].split(':')[0]; const dirKey = N.Core.facade.gableGlazing(p).length;
      p.exterior.gableGlass = {}; const g0 = N.Core.facade.gableGlazing(p)[0]; const d0 = g0 ? (Math.abs(g0.o[0]) > Math.abs(g0.o[1]) ? (g0.o[0] > 0 ? 'E' : 'W') : (g0.o[1] > 0 ? 'S' : 'N')) : 'N';
      p.exterior.gableGlass = {}; p.exterior.gableGlass[d0 + '@' + g0.roof] = 1; p._rev++; const one = N.Core.facade.gableGlazing(p).length;
      p.exterior.gableGlass = {}; p.exterior.gableGlass[d0] = 1; p._rev++; const side = N.Core.facade.gableGlazing(p).length; return { all: all.length, one, side }; }, H);
    R.chk(n.all >= 2 && n.one === 1 && n.side >= n.one, `frontonų stiklinimas pagal frontoną: visi ${n.all}, vienas ${n.one}, pagal šalį ${n.side}`, 'X'); }
  const e = A.log.err.filter((x) => !/favicon/.test(x)); R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary(); await A.close();
})();
