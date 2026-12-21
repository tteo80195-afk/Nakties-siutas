/* N.Core.derive(p) → D – išvesties objektas (ARCHITEKTURA-v2 b dalis „Išvesties objektas D“, konvejeris; agentas S3).
   Projekto JSON laiko tik autoriaus sprendimus; D – viskas, kas iš jų išvesta. derive.js NIEKO NESKAIČIUOJA PATS:
   tik skaito ir sujungia core/* ir senųjų modulių rezultatus. Kiekviena D dalis – tingi (skaičiuojama pirmą kartą paprašius)
   ir atsimenama, kol nepasikeičia raktas: p._rev, kainų versija (N.PRICES_REV), priedų nustatymai (N.Core.Price.optsKey) ir kalba.
     D.areas    – N.Core.areas(p): { naud, bendr, axis, build, footprint, levels[…], … } (core/areas.js); UI rodo axis tik kaip
                  „plotas pagal sienų ašis“, build – „statybinis plotas“, bendr – STR „bendrasis plotas“.
     D.rooms    – { [id]: { id, level, name, type, strCategory (gyv|pag|neg), heated, netPts, netArea, area (be < 1,6 m), low, perimeterNet } }
     D.walls    – { [raktas]: { key, keys, level, a, b, t, ext, kind, bearing, props, layers } } (N.levelGeom + core/walls.js raktai ir wallProps)
     D.slabs    – [{ id, li, kind: mid|top|roof|part, type/code, area, tMm, concrete, rebarKg, timberM3, maxSpan, limit, ok, bays, supports: [...] }] (core/structure.js slabsD), D.supports – p.supports, D.struct – radiniai (bays → findings)
     D.takeoff  – { src: 'core/takeoff' | 'estimate', lines } (konstrukcinių dalių kiekiai; kai core/takeoff.js nėra – sąmatos eilutės)
     D.cost     – N.estimate(p) (sąmata: lines, total, stages, net, gross …); D.price – N.Core.Price.summary(p, {est: D.cost}) (priedai, P50/P90)
     D.norms    – { list (N.Norms.check), furn (baldų patikra), counts (N.Norms.summaryCounts), rules (checklist), ruleCounts (stateCounts) }
     D.energy   – N.Norms.energy(p)
     D.site     – N.Core.site.derive(p, { foot0, built }) – tie patys įėjimai kaip sąmatoje (core/site.js)
     D.points   – N.Core.points(p): virtuvės modulių inžineriniai taškai (plautuvė – šaltas, karštas vanduo, nuotekos; core/products.js)
     D.roofs    – N.Core.roofs.list(p): stogų įrašai { id, kind, level, … } (core/roofs.js, E3)
     D.facade   – N.Core.facade(p), jei modulis įkeltas (kitaip null)
     D.constructions – N.Statyb.constructions(p): konstrukcijų sluoksniai ir U (siena, stogas, grindys ant grunto, perdanga, pamatai, rūsio siena; statyb-derive.js),
                  jei modulis įkeltas (kitaip null); tas pats modulis papildo D.walls[k].layers, D.slabs[i], D.roofs[i] laukais u, r, layers / thermal
   D.refresh(k?) – pamiršta dalį k (ar visas), pvz. kai kainos ar 3D stogo langai pasikeitė nedidinant _rev.
   N.Core.derive.invalidate(p) – pamiršta visą p D. Taisyklė: naujas UI kodas plotų, kiekių, kainų ir normų nebeskaičiuoja – skaito D.
   Įkeliamas prieš model.js; visi kiti moduliai skaitomi kvietimo metu. */
(function () {
  const N = (window.N = window.N || {});
  const Core = (N.Core = N.Core || {});
  const memo = new WeakMap();
  const keyOf = (p) => [p._rev || 0, N.PRICES_REV || 0, (Core.Price && Core.Price.optsKey && Core.Price.optsKey(p)) || '', N.LANG || ''].join('|');
  const has = (o, k) => !!(o && typeof o[k] === 'function');

  const PARTS = {
    areas: (p) => Core.areas(p),
    rooms: (p, D) => {
      const A = D.areas, CA = Core.areas, out = {};
      A.levels.forEach((l) => l.rooms.forEach((x) => {
        const r = p.rooms.find((q) => q.id === x.id);
        const netPts = r ? CA.netPolygon(p, r) : null;
        out[x.id] = {
          id: x.id, level: l.li, name: x.name, type: x.type, strCategory: x.cls, heated: x.cls !== 'neg',
          netPts, netArea: x.net, area: x.area, low: x.low, perimeterNet: netPts && N.G ? N.G.perimeter(netPts) / 100 : null,
        };
      }));
      return out;
    },
    walls: (p) => {
      const W = Core.walls, out = {};
      (p.levels || []).forEach((lv) => {
        const g = N.levelGeom(p, lv.idx);
        g.walls.forEach((w) => {
          const key = w.key || (W && W.keyOf ? W.keyOf(w) : null) || w.id;
          if (!key || out[key]) return;
          out[key] = {
            key, keys: w.keys || [key], level: lv.idx, a: w.a, b: w.b, t: w.t, ext: !!w.ext, kind: w.kind || 'wall', derived: !!w.derived,
            bearing: N.isBearingWall ? N.isBearingWall(w) : !!w.ext,
            props: W && W.propsOf ? W.propsOf(p, key) || null : null,
            get layers() { return W && W.layers ? W.layers(p, w) : null; },
          };
        });
      });
      return out;
    },
    slabs: (p) => {
      const S = Core.Structure;
      // V2-E5 (S1): perdangos su kiekiais (plotas, storis, betonas, armatūra) ir tarpatramio būsena – N.Core.Structure.slabsD
      if (has(S, 'slabsD')) return S.slabsD(p).map((s) => Object.assign({ type: s.code }, s, { supports: has(S, 'supports') ? S.supports(p, s.li) : [] }));
      if (!has(S, 'slabs')) return [];
      return S.slabs(p).map((s) => Object.assign({}, s, { supports: has(S, 'supports') ? S.supports(p, s.li) : [] }));
    },
    supports: (p) => (p.supports || []).slice(),
    struct: (p) => (has(Core.Structure, 'findings') ? Core.Structure.findings(p) : []),
    takeoff: (p, D) => (typeof Core.takeoff === 'function' ? { src: 'core/takeoff', lines: Core.takeoff(p) } : { src: 'estimate', lines: D.cost.lines }),
    cost: (p) => N.estimate(p),
    price: (p, D) => (Core.Price && has(Core.Price, 'summary') ? Core.Price.summary(p, { est: D.cost }) : null),
    norms: (p) => {
      const M = N.Norms;
      if (!M) return null;
      const C = M.cached || M;
      const list = C.check(p), furn = has(M, 'furnItems') ? M.furnItems(p) : [];
      const rules = has(M, 'checklist') ? M.checklist(p) : [];
      return { list, furn, counts: has(M, 'summaryCounts') ? M.summaryCounts(p, list, furn) : null, rules, ruleCounts: has(M, 'stateCounts') ? M.stateCounts(rules) : null };
    },
    energy: (p) => (N.Norms ? (N.Norms.cached || N.Norms).energy(p) : null),
    site: (p, D) => {
      if (!Core.site || !has(Core.site, 'derive')) return null;
      const A = D.areas, g0 = (N.groundLevels ? N.groundLevels(p) : [])[0];
      const l0 = A.levels.find((l) => l.li === (g0 == null ? 0 : g0));
      return Core.site.derive(p, { foot0: l0 ? l0.axis : 0, built: A.axis > 0 });
    },
    points: (p) => (typeof Core.points === 'function' ? Core.points(p) : []), // Modulis A: inžineriniai taškai iš produktų (core/products.js N.Core.points)
    roofs: (p) => (Core.roofs && has(Core.roofs, 'list') ? Core.roofs.list(p) : []), // E3: stogai (core/roofs.js N.Core.roofs.list)
    facade: (p) => (typeof Core.facade === 'function' ? Core.facade(p) : Core.facade && has(Core.facade, 'derive') ? Core.facade.derive(p) : null),
    constructions: (p) => (N.Statyb && has(N.Statyb, 'constructions') ? N.Statyb.constructions(p) : null), // STATYB kabliukas: konstrukcijų sluoksniai ir U (statyb-derive.js)
  };

  function build(p, key) {
    const vals = {};
    const D = { p, key, rev: p._rev || 0, schema: p.schema || 1, parts: Object.keys(PARTS) };
    Object.keys(PARTS).forEach((k) => Object.defineProperty(D, k, {
      enumerable: true,
      get() { if (!(k in vals)) { vals[k] = PARTS[k](p, D); if (N.Statyb && has(N.Statyb, 'deriveHook')) vals[k] = N.Statyb.deriveHook(k, vals[k], p, D); } return vals[k]; }, // STATYB kabliukas: sienų, perdangų ir stogų sluoksniai su U
    }));
    D.has = (k) => k in vals;
    D.refresh = (k) => { if (k) delete vals[k]; else Object.keys(vals).forEach((x) => delete vals[x]); return D; };
    return D;
  }
  function derive(p) {
    if (!p) return null;
    const key = keyOf(p);
    let m = memo.get(p);
    if (!m || m.key !== key) { m = { key, D: build(p, key) }; memo.set(p, m); }
    return m.D;
  }
  derive.invalidate = (p) => { if (p) memo.delete(p); };
  derive.PARTS = Object.keys(PARTS);
  Core.derive = derive;
})();
