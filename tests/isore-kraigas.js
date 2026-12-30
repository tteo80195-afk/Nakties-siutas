/* IŠORĖ (Aruodas 36): kraigo mygtukas „Išilgai“ / „Skersai“ visada pasuka ilgiausią kraigą, jei bent viena kryptis tai gali.
   Tikrinami visi šablonai su dvišlaičiu / barnhouse / mansardiniu pagrindiniu stogu ir 44 Aruodo namų planai (L, Z, T ir kt.) su dvišlaičiu stogu, abu mygtukai.
   node tests/isore-kraigas.js            (APP_ROOT=… – kita programos kopija kadrui „prieš“; IDS=id1,id2) */
const L = require('./kokybe/lib.js');
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'docs', 'aruodas', 'namai');
const PLANS = fs.readdirSync(DIR).filter((f) => /^\d\d-.*\.json$/.test(f)).sort().map((f) => ({ id: f.slice(0, -5), rooms: (JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).rooms || []).filter((r) => r.level >= 0 && r.pts && r.pts.length > 2).map((r) => ({ id: r.id, level: r.level, type: r.type, name: r.name, pts: r.pts })), roofs: JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).roofs || [] })).filter((s) => s.rooms.length);

(async () => {
  const A = await L.open({ viewport: { width: 800, height: 500 } }), pg = A.pg;
  pg.setDefaultTimeout(0);
  const only = process.env.IDS ? process.env.IDS.split(',') : null;
// 80 L ir T formos planų (atsitiktiniai, fiksuota sėkla): čia ilgiausias kraigas ne visada eina pagal ilgiausią stačiakampį
const box = (id, x0, y0, x1, y1) => ({ id, level: 0, type: 'living', name: id, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
let seed = 7;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return Math.round((a + (seed / 2147483647) * (b - a)) / 50) * 50; };
for (let i = 0; i < 80; i++) {
  const w = rnd(600, 1800), d = rnd(500, 1100), ww = rnd(350, Math.max(400, w - 200)), wl = rnd(300, 1400), x = i % 2 ? rnd(0, w - ww) : 0;
  PLANS.push({ id: (i % 2 ? 'T-' : 'L-') + (i + 1), rooms: [box('r1', 0, 0, w, d), box('r2', x, d, x + ww, d + wl)] });
}

  const res = await pg.evaluate(({ only, PLANS }) => {
    const out = { roofs: 0, presses: 0, stuck: [] }, I = N.Isore.roofs, RG = N.RoofGeo;
    const long = (p) => {
      const rec = RG.model(p).roofs.find((r) => r.id === 'main'), lines = ((rec && rec.lines) || {}).ridge || [];
      const k = lines.reduce((m, x) => (!m || Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]) > Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]) ? x : m), null);
      return k ? (Math.abs(k.b[0] - k.a[0]) >= Math.abs(k.b[1] - k.a[1]) ? 'x' : 'y') : null;
    };
    const cases = N.TplPlus.all().map((t) => ({ id: t.id })).concat(PLANS);
    for (const t of cases) {
      if (only && !only.includes(t.id)) continue;
      N.App.newFromTemplate(t.rooms ? N.TplPlus.all()[0].id : t.id);
      const p0 = JSON.parse(JSON.stringify(N.App.p));
      if (t.rooms) { p0.rooms = t.rooms; p0.openings = []; p0.furniture = []; p0.stairs = []; delete p0.roofs; p0.roof = { type: 'gable', pitch: 35, overhang: 50 }; const parts = (t.roofs || []).map((q, i) => ({ id: 'rf' + (i + 1), rooms: (q.rooms || []).map((n) => (t.rooms.find((r) => r.name === n) || {}).id).filter(Boolean), type: q.type, pitch: q.pitch, overhang: q.overhang })).filter((q) => q.rooms.length); if (parts.length) p0.roofs = parts; p0._rev = (p0._rev || 0) + 1000 + out.presses; }
      if (!['gable', 'barn', 'mansard'].includes(p0.roof && p0.roof.type) || !long(p0)) continue;
      out.roofs++;
      const dirs = ['along', 'across'].map((d) => { const c = JSON.parse(JSON.stringify(p0)); I.setRidge(c, d, 'main'); return long(c); });
      const can = dirs.some((d) => d && d !== long(p0));
      for (const b of ['along', 'across']) {
        const c = JSON.parse(JSON.stringify(p0)), was = long(c);
        I.setRidge(c, I.ridgeTarget(c, b, 'main'), 'main');
        out.presses++;
        if (can && long(c) === was) out.stuck.push(t.id + ' ' + b);
      }
    }
    return out;
  }, { only, PLANS });
  res.stuck.slice(0, 40).forEach((s) => console.log('  ✗ ' + s));
  console.log(`ISORE-KRAIGAS: stogų ${res.roofs}, paspaudimų ${res.presses}, kraigas nepasisuko ${res.stuck.length}`);
  const ok = res.roofs > 0 && !res.stuck.length && !A.log.err.length;
  if (A.log.err.length) console.log('konsolės klaidos:', A.log.err.slice(0, 5));
  console.log(`ISORE-KRAIGAS: ${ok ? 'OK' : 'KRENTA'}`);
  await A.close();
  process.exit(ok ? 0 : 1);
})();
