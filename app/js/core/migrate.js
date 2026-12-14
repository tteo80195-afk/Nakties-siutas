/* N.Core.migrate (ARCHITEKTURA-v2, E3, agentas E3): projekto JSON v1 → schema 2. Idempotentiška: migrate(migrate(p)) = migrate(p).
   Papildanti (sprendimas S4): v1 laukai nekeičiami ir lieka senam kodui; pridedama:
     schema: 2, wallProps: {} (jei nėra), site.confirmed (bool: ar sklypo duomenys įvesti – siteEntered, N1 taisyklė);
     kambariams be id, su pasikartojančiu id ar id su sienų rakto skyrikliais („|“, „:“, „ext“) – deterministinis naujas id
     (iš jų sudaromi stabilūs sienų raktai, core/walls.js), nuorodos (items.kg, openings._into, site.objects ref, roofs.rooms)
     perrašomos pagal geometriją (rewriteRefs); rankinėms sienoms be id – id (raktas m:<id>).
   Numatytieji sienų rinkiniai nesaugomi: juos išveda core/walls.js iš v1 laukų (exterior.structure / partition, settings.extWall / intWall),
   todėl v1 UI pakeitimai (konstrukcija, plano atpažinimo storiai) nepasensta. Projektas laiko tik autoriaus sprendimus (wallProps).
   N.Core.migrate(p, log?) – keičia p vietoje ir jį grąžina; log (masyvas) – kas pakeista.
   T34 p.bearing linijos → wallProps[raktas].bearing (bearingToProps); laikančią sieną žymi N.Core.Structure.setBearing(p, keys, on) (S1).
   N.Core.migrate.toV1(p) – v2 → v1 „vaizdas“ senam kodui ar eksportui: gili kopija be schema 2 laukų; wallProps.bearing → p.bearing linijos
   (wallProps rinkinių / storių v1 neišreiškia).
   Kviečiama: storage.js įkeliant ir saugant (išsaugoma su schema: 2). Įkeliamas PRIEŠ model.js. */
(function () {
  const N = (window.N = window.N || {});
  const Core = (N.Core = N.Core || {});
  const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v);
  const badId = (id) => typeof id !== 'string' || !id || /[|:]/.test(id) || id === 'ext';

  function migrate(p, log) {
    if (!isObj(p)) return p;
    const note = (m) => { if (log) log.push(m); };
    // kambarių id: privalomi, unikalūs, be rakto skyriklių
    if (Array.isArray(p.rooms)) {
      const seen = new Set();
      p.rooms.forEach((r) => { if (isObj(r) && !badId(r.id)) seen.add(r.id); });
      const taken = new Set(), renames = [];
      p.rooms.forEach((r, i) => {
        if (!isObj(r)) return;
        if (!badId(r.id) && !taken.has(r.id)) { taken.add(r.id); return; }
        let id = 'rm' + i;
        while (seen.has(id) || taken.has(id)) id += 'x';
        note('rooms[' + i + '].id „' + r.id + '“ → „' + id + '“');
        if (typeof r.id === 'string' && r.id) renames.push({ old: r.id, id, room: r });
        r.id = id;
        seen.add(id); taken.add(id);
      });
      if (renames.length) rewriteRefs(p, renames, note);
    }
    // rankinės sienos: id raktui m:<id>
    if (Array.isArray(p.walls)) {
      const ids = new Set(p.walls.map((w) => w && w.id).filter((x) => x != null));
      p.walls.forEach((w, i) => {
        if (!isObj(w) || w.id != null) return;
        let id = 'wm' + i;
        while (ids.has(id)) id += 'x';
        ids.add(id); w.id = id;
        note('walls[' + i + '] be id → „' + id + '“');
      });
    }
    // V2-E9: atskirų stogų id (N.Core.roofs, roofui pasirinkimas pagal id)
    if (Array.isArray(p.roofs)) {
      const rids = new Set(p.roofs.map((R) => R && R.id).filter((x) => x != null));
      p.roofs.forEach((R, i) => {
        if (!isObj(R) || (R.id != null && R.id !== 'main')) return;
        let id = 'rf' + i;
        while (rids.has(id)) id += 'x';
        rids.add(id); note('roofs[' + i + '].id „' + R.id + '“ → „' + id + '“'); R.id = id;
      });
    }
    // sklypo patvirtinimas (N1): ar sklypo duomenys įvesti – aiškus laukas p.site.confirmed (autoriaus sprendimas, kai jau bool, nekeičiamas)
    if (isObj(p.site) && typeof p.site.confirmed !== 'boolean') {
      p.site.confirmed = siteEntered(p);
      note('site.confirmed = ' + p.site.confirmed);
    }
    // V2-E8 kablys (agentas S4): aplinkos objektai p.site.objects iš v1 tvoros, lauko zonų ir lauko daiktų (core/site.js)
    if (Core.site && Core.site.migrate) Core.site.migrate(p, note);
    if (!isObj(p.wallProps)) { if (p.wallProps != null) note('wallProps nebuvo objektas – išvalyta'); p.wallProps = {}; }
    bearingToProps(p, note);
    const V = Core.SCHEMA || 2;
    if (p.schema !== V) { note('schema ' + (p.schema == null ? '1' : p.schema) + ' → ' + V); p.schema = V; }
    return p;
  }

  /* ---------- Sklypas: ar duomenys įvesti (N1 taisyklė, norms.js siteKnown) ----------
     Ne numatytasis 30 × 24 m stačiakampis (model.js newProject), laisvos formos riba (poly / NTR), matavimų taškai arba reglamento skaičiai. */
  const SITE_DEF = { w: 3000, d: 2400 };
  function siteEntered(p) {
    const S = p && p.site;
    if (!isObj(S)) return false;
    if (N.siteIsPoly ? N.siteIsPoly(p) : Array.isArray(S.poly) && S.poly.length >= 3) return true;
    if (+S.w !== SITE_DEF.w || +S.d !== SITE_DEF.d) return true;
    if (Array.isArray(S.points) && S.points.length) return true;
    return Object.values(isObj(S.reg) ? S.reg : {}).some((v) => v !== '' && v != null && isFinite(+v));
  }

  /* ---------- Nuorodos į pervadintus kambarius (architekto peržiūra rev 51, B2) ----------
     Pervadinamas tik pasikartojantis (antras ir paskesni) arba netinkamas id; be id kambario niekas nurodyti negali.
     Nuoroda į pasikartojantį id dviprasmė, todėl kambarys parenkamas pagal geometriją: tas pats aukštas ir artimiausias
     kontūras (viduje – 0). Perrašoma: items[].kg (virtuvės modulių grupė), openings[]._into (durys į kambarį),
     site.objects[].ref „room:<id>“ (aplinkos zona), roofs[].rooms ir roofAuto (abu kambariai, jei nuoroda dviprasmė – žurnale). */
  const inPoly = (pt, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1] || 1e-12) + a[0]) c = !c; } return c; };
  const segD = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; const t = L ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L)) : 0; return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); };
  const polyD = (q, P) => { if (!Array.isArray(P) || P.length < 3) return Infinity; if (inPoly(q, P)) return 0; let d = Infinity; for (let i = 0; i < P.length; i++) d = Math.min(d, segD(q, P[i], P[(i + 1) % P.length])); return d; };
  const isPt = (q) => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]);
  function rewriteRefs(p, renames, note) {
    const groups = new Map();
    renames.forEach((x) => {
      if (!groups.has(x.old)) groups.set(x.old, [{ id: x.old, room: p.rooms.find((r) => r.id === x.old) }].filter((c) => c.room));
      groups.get(x.old).push({ id: x.id, room: x.room });
    });
    // kandidatas pagal tašką; level == null – bet kuris aukštas
    const pick = (old, pt, level) => {
      const C = groups.get(old);
      if (!C || !isPt(pt)) return old;
      let best = null, bd = Infinity;
      C.forEach((c) => { if (level != null && c.room.level !== level) return; const d = polyD(pt, c.room.pts); if (d < bd) { bd = d; best = c; } });
      return best ? best.id : old;
    };
    const cnt = { kg: 0, into: 0, site: 0, roofs: 0 };
    (Array.isArray(p.items) ? p.items : []).forEach((it) => {
      if (!isObj(it) || !groups.has(it.kg)) return;
      const id = pick(it.kg, [it.x, it.y], it.level);
      if (id !== it.kg) { it.kg = id; cnt.kg++; }
    });
    (Array.isArray(p.openings) ? p.openings : []).forEach((o) => {
      if (!isObj(o) || !groups.has(o._into)) return;
      const id = pick(o._into, [o.x, o.y], o.level);
      if (id !== o._into) { o._into = id; cnt.into++; }
    });
    const S = isObj(p.site) && Array.isArray(p.site.objects) ? p.site.objects : [];
    S.forEach((o) => {
      if (!isObj(o) || typeof o.ref !== 'string' || !o.ref.startsWith('room:')) return;
      const old = o.ref.slice(5);
      if (!groups.has(old)) return;
      const P = o.geom && Array.isArray(o.geom.pts) ? o.geom.pts.filter(isPt) : [];
      const c = P.length ? [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length] : null;
      let id = pick(old, c, null);
      if (!c && N.isOutdoor) { const out = groups.get(old).filter((q) => N.isOutdoor(q.room)); if (out.length === 1) id = out[0].id; } // susieti objektai geometrijos nesaugo – juos turi tik lauko zonos
      if (id !== old) { o.ref = 'room:' + id; cnt.site++; }
    });
    // stogų patalpų sąrašai: be taško – įtraukiami visi to paties aukšto kandidatai (stogas dengė „abu“ kambarius tuo pačiu id)
    (Array.isArray(p.roofs) ? p.roofs : []).forEach((R) => {
      if (!isObj(R) || !Array.isArray(R.rooms)) return;
      R.rooms.slice().forEach((rid) => { const C = groups.get(rid); if (!C) return; const lv = C[0].room.level; C.slice(1).forEach((c) => { if (c.room.level === lv && !R.rooms.includes(c.id)) { R.rooms.push(c.id); cnt.roofs++; } }); });
    });
    if (Array.isArray(p.roofAuto)) p.roofAuto.slice().forEach((rid) => { const C = groups.get(rid); if (C) C.slice(1).forEach((c) => { if (!p.roofAuto.includes(c.id)) p.roofAuto.push(c.id); }); });
    if (cnt.kg + cnt.into + cnt.site + cnt.roofs) note('nuorodos į pervadintus kambarius: items.kg ' + cnt.kg + ', openings._into ' + cnt.into + ', site.objects ' + cnt.site + ', roofs ' + cnt.roofs);
  }

  /** T34 laikančiomis pažymėtos linijos p.bearing [{level, a, b}] → p.wallProps[raktas].bearing = true (architekto peržiūra 10:20).
   *  Linija atitinka sienas tuo pačiu kriterijumi kaip v1 levelGeom (N.onBearLine: abu galai ≤ 2 cm nuo tiesės, sutampa ≥ 50 % sienos);
   *  pažymimi visi tos (sujungtos) sienos atkarpų raktai, todėl sienos, jų sujungimas ir kiekiai lieka tie patys.
   *  p.bearing pašalinamas (neatitikusios nė vienos sienos linijos – tik žurnale; levelGeom p.bearing nebeskaito). */
  function bearingToProps(p, note) {
    if (!Array.isArray(p.bearing) || !p.bearing.length || !Core.walls || !N.levelGeom || !N.onBearLine || !Array.isArray(p.rooms)) return;
    let q;
    try { q = JSON.parse(JSON.stringify(p)); q.bearing = []; delete q._rev; } catch (e) { return; }
    const keep = [];
    p.bearing.forEach((ln) => {
      let ws = [];
      try { if (ln && Array.isArray(ln.a) && Array.isArray(ln.b)) ws = N.levelGeom(q, ln.level).walls.filter((w) => !w.ext && w.kind !== 'fence' && N.onBearLine(ln, w)); } catch (e) { ws = []; }
      if (!ws.length) { keep.push(ln); return; }
      ws.forEach((w) => (w.keys || (w.key ? [w.key] : [])).forEach((k) => { p.wallProps[k] = Object.assign({}, p.wallProps[k], { bearing: true }); }));
      note('bearing ' + JSON.stringify([ln.level, ln.a, ln.b]) + ' → wallProps ' + ws.map((w) => (w.keys || [w.key]).join('+')).join(', '));
    });
    if (keep.length) note('bearing: ' + keep.length + ' linijos neatitiko nė vienos sienos – pašalintos');
    delete p.bearing; // vienas šaltinis – wallProps (levelGeom p.bearing nebeskaito, S1)
  }

  /** v2 → v1 vaizdas: gili kopija be schema 2 laukų. v1 laukai (settings.extWall / intWall, exterior) jau sutampa su numatytaisiais rinkiniais. */
  migrate.toV1 = function toV1(p) {
    const q = JSON.parse(JSON.stringify(p));
    // laikančios sienos iš wallProps → v1 linijos p.bearing (dabartinė sienų geometrija)
    const lines = [];
    if (Core.walls && N.levelGeom && Array.isArray(p.levels) && p.wallProps && Object.values(p.wallProps).some((v) => v && v.bearing === true)) {
      p.levels.forEach((l) => N.levelGeom(p, l.idx).walls.forEach((w) => {
        if (!w.ext && w.kind !== 'fence' && (w.keys || [w.key]).some((k) => p.wallProps[k] && p.wallProps[k].bearing === true)) lines.push({ level: l.idx, a: w.a.slice(), b: w.b.slice() });
      }));
    }
    if (lines.length) q.bearing = (q.bearing || []).concat(lines);
    delete q.schema;
    delete q.wallProps;
    delete q._rev;
    if (q.site && typeof q.site === 'object') { delete q.site.confirmed; delete q.site.confirmedBy; } // v1 sklypo būsena išvedama iš duomenų (N1)
    // V2-E8 laukas site.objects (S4): susieti objektai v1 išreiškiami v1 šaltiniais (tvora, zonos, lauko daiktai), laisvų v1 nėra
    if (Core.site && Core.site.toV1) Core.site.toV1(q);
    else if (q.site && typeof q.site === 'object') delete q.site.objects;
    return q;
  };

  migrate.siteEntered = siteEntered;
  Core.migrate = migrate;
})();
