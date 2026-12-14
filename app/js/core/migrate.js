/* N.Core.migrate (ARCHITEKTURA-v2, E3, agentas E3): projekto JSON v1 → schema 2. Idempotentiška: migrate(migrate(p)) = migrate(p).
   Papildanti (sprendimas S4): v1 laukai nekeičiami ir lieka senam kodui; pridedama:
     schema: 2, wallProps: {} (jei nėra);
     kambariams be id, su pasikartojančiu id ar id su sienų rakto skyrikliais („|“, „:“, „ext“) – deterministinis naujas id
     (iš jų sudaromi stabilūs sienų raktai, core/walls.js); rankinėms sienoms be id – id (raktas m:<id>).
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
      const taken = new Set();
      p.rooms.forEach((r, i) => {
        if (!isObj(r)) return;
        if (!badId(r.id) && !taken.has(r.id)) { taken.add(r.id); return; }
        let id = 'rm' + i;
        while (seen.has(id) || taken.has(id)) id += 'x';
        note('rooms[' + i + '].id „' + r.id + '“ → „' + id + '“');
        r.id = id;
        seen.add(id); taken.add(id);
      });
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
    // V2-E8 kablys (agentas S4): aplinkos objektai p.site.objects iš v1 tvoros, lauko zonų ir lauko daiktų (core/site.js)
    if (Core.site && Core.site.migrate) Core.site.migrate(p, note);
    if (!isObj(p.wallProps)) { if (p.wallProps != null) note('wallProps nebuvo objektas – išvalyta'); p.wallProps = {}; }
    bearingToProps(p, note);
    const V = Core.SCHEMA || 2;
    if (p.schema !== V) { note('schema ' + (p.schema == null ? '1' : p.schema) + ' → ' + V); p.schema = V; }
    return p;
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
    // V2-E8 laukas site.objects (S4): susieti objektai v1 išreiškiami v1 šaltiniais (tvora, zonos, lauko daiktai), laisvų v1 nėra
    if (Core.site && Core.site.toV1) Core.site.toV1(q);
    else if (q.site && typeof q.site === 'object') delete q.site.objects;
    return q;
  };

  Core.migrate = migrate;
})();
