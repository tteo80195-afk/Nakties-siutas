/* N.Core.migrate (ARCHITEKTURA-v2, E3, agentas E3): projekto JSON v1 → schema 2. Idempotentiška: migrate(migrate(p)) = migrate(p).
   Papildanti (sprendimas S4): v1 laukai nekeičiami ir lieka senam kodui; pridedama:
     schema: 2, wallProps: {} (jei nėra);
     kambariams be id, su pasikartojančiu id ar id su sienų rakto skyrikliais („|“, „:“, „ext“) – deterministinis naujas id
     (iš jų sudaromi stabilūs sienų raktai, core/walls.js); rankinėms sienoms be id – id (raktas m:<id>).
   Numatytieji sienų rinkiniai nesaugomi: juos išveda core/walls.js iš v1 laukų (exterior.structure / partition, settings.extWall / intWall),
   todėl v1 UI pakeitimai (konstrukcija, plano atpažinimo storiai) nepasensta. Projektas laiko tik autoriaus sprendimus (wallProps).
   N.Core.migrate(p, log?) – keičia p vietoje ir jį grąžina; log (masyvas) – kas pakeista.
   N.Core.migrate.toV1(p) – v2 → v1 „vaizdas“ senam kodui ar eksportui: gili kopija be schema 2 laukų (wallProps sienų storių v1 neišreiškia).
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
    const V = Core.SCHEMA || 2;
    if (p.schema !== V) { note('schema ' + (p.schema == null ? '1' : p.schema) + ' → ' + V); p.schema = V; }
    return p;
  }

  /** v2 → v1 vaizdas: gili kopija be schema 2 laukų. v1 laukai (settings.extWall / intWall, exterior) jau sutampa su numatytaisiais rinkiniais. */
  migrate.toV1 = function toV1(p) {
    const q = JSON.parse(JSON.stringify(p));
    delete q.schema;
    delete q.wallProps;
    delete q._rev;
    return q;
  };

  Core.migrate = migrate;
})();
