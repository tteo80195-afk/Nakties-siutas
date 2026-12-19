/* N.Isore.roofs – stogo formos (X / Išorė). Formų duomenys: data/isore/stogai-formos.json (→ isore-data.js, N.ISORE_DATA.stogaiFormos).
   Forma = esamo geometrijos variklio (roofgeo.js) nustatymų rinkinys: tipas, nuolydis, iškyša, galų / šonų kraštų režimai (slope | gable | half).
   Nuolydžių ribos ima iš N.RoofGeo.pitchRange (nedubliuojamos). Funkcijos neturi UI – jas kviečia daikto skydelis (dukart paspaudus) ir išorės skydelis:
     N.Isore.roofs.forms()                 → formų sąrašas
     N.Isore.roofs.planShape(p)            → { shape: 'rect'|'L'|'TU'|'other', n } pagrindinio stogo plano forma
     N.Isore.roofs.suitable(p, formId, roofId) → { ok, why } (plano forma, dalinio stogo tipai)
     N.Isore.roofs.currentForm(p, roofId)  → formos id, atitinkantis dabartinį stogą (arba null)
     N.Isore.roofs.applyForm(p, formId, opts) → { ok, why, changes } – keičia p (stogo tipas, nuolydis, iškyša, kraštai, danga); kviesti p._rev++ / N.App.commit() po to.
   Kraunamas po roofgeo.js ir isore-data.js. */
(function () {
  const N = (window.N = window.N || {});
  const I = (N.Isore = N.Isore || {});
  const DATA = () => (N.ISORE_DATA && N.ISORE_DATA.stogaiFormos) || { formos: [] };
  const forms = () => DATA().formos;
  const form = (id) => forms().find((f) => f.id === id) || null;
  const RG = () => N.RoofGeo;
  const PART_OK = { flat: 1, shed: 1, gable: 1, hip: 1 }; // atskiro stogo tipai (roofgeo.js PART_TYPES)

  function planShape(p) {
    const polys = RG().mainPolys ? RG().mainPolys(p) : [];
    if (!polys.length) return { shape: 'other', n: 0 };
    const out = RG().unionOutline ? RG().unionOutline(polys) : null;
    const loops = out && out.length ? (Array.isArray(out[0][0]) ? out : [out]) : polys;
    const loop = loops.slice().sort((a, b) => b.length - a.length)[0];
    // sujungiame kolinearinius taškus
    const P = loop.map((q) => [q[0], q[1]]);
    let n = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length];
      if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1e-3 * (1 + Math.hypot(b[0] - a[0], b[1] - a[1]))) n++;
    }
    return { shape: n === 4 ? 'rect' : n === 6 ? 'L' : n === 8 ? 'TU' : 'other', n, loops: loops.length };
  }
  const planOk = (f, shape) => (f.plan || []).includes('any') || (f.plan || []).some((x) => x === shape || (shape === 'TU' && (x === 'T' || x === 'U')));

  function suitable(p, formId, roofId) {
    const f = form(formId);
    if (!f) return { ok: false, why: 'nežinoma forma' };
    const id = roofId || 'main';
    if (id !== 'main' && !PART_OK[f.engine.type]) return { ok: false, why: 'atskiram stogui (priestatas, garažas) tinka tik plokščias, vienšlaitis, dvišlaitis ir keturšlaitis' };
    if (id === 'main') {
      const sh = planShape(p);
      if (!planOk(f, sh.shape)) return { ok: false, why: 'forma netinka šiam planui (' + sh.shape + '): ' + (f.plan || []).join(', ') };
    }
    return { ok: true, why: '' };
  }

  /** Dabartinį stogą atitinkanti forma pagal tipą ir kraštų režimus (pirma tinkanti). */
  function currentForm(p, roofId) {
    const id = roofId || 'main', R = RG().roofObj(p, id);
    if (!R) return null;
    const type = id === 'main' ? (p.roof || {}).type : R.type;
    const cand = forms().filter((f) => f.engine.type === type);
    if (!cand.length) return null;
    const half = (R.edges || []).some((e) => e.mode === 'half');
    return (cand.find((f) => (f.ends && f.ends.mode === 'half') === half && !f.dormers && !/SKERSINIS|KOMBINUOTAS/.test(f.id)) || cand[0]).id;
  }

  function applyForm(p, formId, opts) {
    opts = opts || {};
    const f = form(formId), changes = [];
    if (!f) return { ok: false, why: 'nežinoma forma', changes };
    const id = opts.roofId || 'main';
    const s = suitable(p, formId, id);
    if (!s.ok && !opts.force) return { ok: false, why: s.why, changes };
    const R = RG().roofObj(p, id);
    if (!R) return { ok: false, why: 'stogo nėra: ' + id, changes };
    const prev = id === 'main' ? R.type : R.type;
    const ty = f.engine.type, rt = N.ROOF_TYPES[ty] || {};
    R.type = ty; changes.push('tipas ' + prev + ' → ' + ty);
    if (id !== 'main') { if (f.engine.finish && ty === 'flat') R.finish = f.engine.finish; }
    // danga: plokščiam – plokščia, šlaitiniam – šlaitinė (kaip app.js perjungiant tipą)
    const cv = N.MAT && N.MAT[R.cover || (p.roof || {}).cover];
    if (id === 'main') {
      if (rt.flat && !(cv && cv.flat)) { p.roof.cover = rt.green ? 'roof-green' : 'roof-pvc-grey'; changes.push('danga ' + p.roof.cover); }
      if (rt.pitched && cv && cv.flat) { p.roof.cover = 'roof-concrete-graphite'; changes.push('danga ' + p.roof.cover); }
    }
    // nuolydis: forma → variklio ribos → dangos minimumas
    if (rt.pitched || (id !== 'main' && ty !== 'flat')) {
      const pr = RG().pitchRange(ty, id !== 'main');
      let v = f.pitch.def;
      const cm = RG().coverMin(R.cover || (p.roof || {}).cover); // dangos minimumas (jei telpa tipo ribose)
      if (cm && v < cm.min) v = cm.min;
      R.pitch = pr ? Math.round(Math.max(pr.min, Math.min(pr.max, v))) : v;
      changes.push('nuolydis ' + R.pitch + '°');
    }
    const ov = f.overhang || {};
    R.overhang = Math.max(ov.min || 0, Math.min(ov.max == null ? 80 : ov.max, ov.def == null ? 60 : ov.def));
    // kraštai: galai (isEnd) ir šonai
    if (MODEL_EDGE(ty)) {
      R.edges = [];
      const E = RG().edges(p).filter((e) => e.roof === id);
      E.forEach((e) => {
        const spec = e.isEnd ? f.ends : f.sides;
        if (!spec || spec.mode === (e.def || (e.isEnd ? 'gable' : 'slope'))) return;
        RG().setEdge(R, e, { mode: spec.mode, pitch: spec.pitch != null ? spec.pitch : undefined });
      });
      if (R.edges.length) changes.push('kraštai: ' + R.edges.map((e) => e.dir + ':' + e.mode).join(' '));
      else delete R.edges;
    }
    if (p._rev != null) p._rev++;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(p);
    return { ok: true, why: '', changes, form: f.id };
  }
  const MODEL_EDGE = (ty) => ty === 'gable' || ty === 'hip' || ty === 'shed' || ty === 'barn';

  I.roofs = { forms, form, planShape, suitable, currentForm, applyForm };
})();
