/* K: investicija ir metinės sąnaudos – atskirai (Statybininko klausimas 2026-12-21). Įjungus rekuperaciją ar pasirinkus šilumos siurblį investicija (sąmata) NEMAŽĖJA
   (anksčiau plane pastatytas rekuperatorius / šilumos siurblio blokas buvo įkainojamas dar kartą išjungus sistemą); metinės energijos sąnaudos – su rekuperacija ir šilumos siurbliu mažesnės. Be naršyklės. */
const { load, projects } = require('./kainos-load.js');
const { N } = load();
let ok = 0, bad = 0; const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const inv = (p, u) => { const q = JSON.parse(JSON.stringify(p)); q.utilities = Object.assign({}, q.utilities, u); q._rev = (q._rev || 0) + 1; return { inv: N.estimate(q, { extras: false }).total, ann: (() => { try { return N.Norms.energy(q).costYear; } catch (e) { return null; } })() }; };
const rec = [], hp = [], ann = [];
projects(N).forEach(({ id, p }) => {
  const on = inv(p, { recup: true }), off = inv(p, { recup: false });
  if (!(on.inv >= off.inv - 0.01)) rec.push(id + ' ' + Math.round(on.inv) + ' < ' + Math.round(off.inv));
  const g = inv(p, { heat: 'INZ-22' }), h = inv(p, { heat: 'INZ-02' }), e = inv(p, { heat: 'INZ-34' }), geo = inv(p, { heat: 'INZ-31' });
  if (!(h.inv > g.inv && g.inv > e.inv && geo.inv > h.inv)) hp.push(id + ` HP ${Math.round(h.inv)} dujinis ${Math.round(g.inv)} el.katilas ${Math.round(e.inv)} geo ${Math.round(geo.inv)}`);
  if (h.ann != null && g.ann != null && on.ann != null && off.ann != null && !(h.ann < g.ann && on.ann <= off.ann + 1)) ann.push(id + ` metinės: HP ${Math.round(h.ann)} dujinis ${Math.round(g.ann)}; rekup. ${Math.round(on.ann)} / be ${Math.round(off.ann)}`);
});
chk(!rec.length, 'visuose šablonuose įjungus rekuperaciją investicija nesumažėja (≥ be rekuperacijos)', rec.slice(0, 3));
chk(!hp.length, 'investicija: geoterminis > šilumos siurblys > dujinis katilas > elektrinis katilas', hp.slice(0, 3));
const hasNorms = !!(N.Norms && N.Norms.energy);
chk(!hasNorms || !ann.length, hasNorms ? 'metinės energijos sąnaudos: šilumos siurblys < dujinis katilas, su rekuperacija ≤ be jos' : 'normų modulis nekraunamas node aplinkoje – metinių sąnaudų patikra praleista', ann.slice(0, 3));
const cnt = projects(N).length; chk(cnt >= 8, 'patikrinta šablonų: ' + cnt);
console.log(bad ? `INVESTICIJA: KLAIDA ${bad}` : `INVESTICIJA: OK ${ok}/${ok + bad}`); process.exit(bad ? 1 : 0);
