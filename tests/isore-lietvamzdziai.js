#!/usr/bin/env node
/* IŠORĖ (KD): lietvamzdis neturi eiti per langą ar duris – atkurtas kritikos testas (ištrintas cd798167). Tik skaičiavimas (N.Core.facade.downpipes ↔ p.openings), visi šablonai, ~20 s.
   node tests/isore-lietvamzdziai.js [katalogas su projektais *.json] */
const L = require('./kokybe/lib.js'), fs = require('fs'), path = require('path');
const CHK = (pj) => {
  const F = N.Core.facade, G = N.G;
  const chk = (p) => { const o = [], pipes = F.downpipes(p).filter((q) => q.kind === 'pipe');
    for (const w of p.openings) { const l = w.level || 0; if (l < 0) continue; const rs = p.rooms.filter((r) => (r.level || 0) === l && !(N.isOutdoor && N.isOutdoor(r))); let b = null;
      rs.forEach((r) => r.pts.forEach((a, i) => { const c = r.pts[(i + 1) % r.pts.length], W = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / W, (c[1] - a[1]) / W], d = Math.abs((w.x - a[0]) * u[1] - (w.y - a[1]) * u[0]), s = (w.x - a[0]) * u[0] + (w.y - a[1]) * u[1]; if (s > -5 && s < W + 5 && (!b || d < b.d)) b = { d, u }; }));
      if (!b || b.d > 60) continue; const u = b.u, ins = (k) => rs.some((r) => G.inPoly([w.x + u[1] * k, w.y - u[0] * k], r.pts)), A = ins(60), B = ins(-60); if (A === B) continue; const sg = A ? -1 : 1;
      for (const q of pipes) { const al = Math.abs((q.x - w.x) * u[0] + (q.y - w.y) * u[1]), out = ((q.x - w.x) * u[1] - (q.y - w.y) * u[0]) * sg; if (al < w.w / 2 - 4 && out > 0 && out < 130) o.push(`${l + 1} a. ${w.kind === 'door' ? 'durys' : 'langas'} ${w.w}×${w.h} (${w.x}; ${w.y}) – vamzdis (${Math.round(q.x)}; ${Math.round(q.y)})`); } }
    return o; };
  const R = []; for (const [f, p] of pj) R.push([f, chk(p)]); if (!pj.length) for (const t of N.TplPlus.all()) { try { const p = t.build(); if (N.normalize) N.normalize(p); R.push([t.id, chk(p)]); } catch (e) { /* šablonas nesukuriamas – ne šio testo reikalas */ } }
  return R;
};
(async () => {
  const R = L.checker('isore-lietvamzdziai'), A = await L.open({}), d = process.argv[2], pj = d ? fs.readdirSync(d).filter((f) => /\.json$/.test(f)).map((f) => [path.basename(f, '.json'), JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))]) : [];
  const r = await A.pg.evaluate(CHK, pj), b = r.filter((q) => q[1].length); b.slice(0, 15).forEach((q) => console.log('  ' + q[0] + ': ' + q[1].join('; ')));
  R.chk(!b.length, `lietvamzdžiai neina per angas (${r.length} namų)`, 'P', `${b.length} namų, ${b.reduce((s, q) => s + q[1].length, 0)} vamzdžių`); await A.close(); R.summary();
})().catch((e) => { console.log('lūžo ' + e.stack); process.exit(1); });
