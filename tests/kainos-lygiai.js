/* K: statybos sprendimų lygiai (app/js/sprendimu-lygiai.js, N.Levels): 8 mazgai × 3 lygiai su pasirinkimu, pliusais / minusais; kaina, trukmė ir energija – iš sąmatos, grafiko ir normų. Be naršyklės. */
const { load, projects } = require('./kainos-load.js');
const { N, failed } = load(['js/sprendimu-lygiai.js']);
let ok = 0, bad = 0; const chk = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m); } };
chk(!failed.length && N.Levels, 'modulis įsikelia ' + failed.join(' | '));
const L = N.Levels, P = Object.fromEntries(projects(N).map((x) => [x.id, x.p]));
const want = ['pamatai', 'sienos', 'siltinimas', 'stogas', 'langai', 'sildymas', 'vedinimas', 'apdaila'];
chk(want.every((id) => L.find(id)) && L.nodes.length === 8, 'visi 8 mazgai: ' + L.nodes.map((n) => n.id).join(', '));
chk(L.nodes.every((n) => L.LEVELS.every((lv) => { const x = n.levels[lv]; return x && x.choice && x.why && x.pros.length >= 1 && x.cons.length >= 1 && x.pros.length + x.cons.length >= 3 && typeof x.apply === 'function'; })), 'kiekvienas lygis turi pasirinkimą, priežastį, pliusus ir minusus (≥ 3 punktai)');
const T = L.table(P['seimos-100']);
chk(T.nodes.every((n) => n.levels.every((l) => l.ok && l.cost > 0 && l.days > 0 && l.energy > 0)), 'seimos-100: visi lygiai įmanomi, su kaina, trukme ir energija');
const g = (id, lv) => T.nodes.find((n) => n.id === id).levels.find((l) => l.id === lv);
chk(['pamatai', 'sienos', 'siltinimas', 'stogas', 'langai'].every((id) => g(id, 'eco').dCost < 0 && g(id, 'prem').dCost > g(id, 'eco').dCost), 'ekonomiškas lygis pigesnis už dabartinį, Premium brangesnis už ekonomišką (pamatai, sienos, šiltinimas, stogas, langai)');
chk(g('sildymas', 'eco').dEnergy > 300 && g('sildymas', 'prem').dEnergy < 0, `šildymas: ekonomiškas brangiau eksploatuojamas (+${Math.round(g('sildymas', 'eco').dEnergy)} €/m.), geoterminis pigiau (${Math.round(g('sildymas', 'prem').dEnergy)} €/m.)`);
chk(g('sienos', 'prem').dDays < -30, `karkasas trumpina statybą ${Math.round(-g('sienos', 'prem').dDays)} d. d.`);
chk(g('siltinimas', 'eco').cls !== 'A++' && g('siltinimas', 'opt').cls === 'A++', `ekonomiškas šiltinimas – klasė ${g('siltinimas', 'eco').cls}, optimalus – A++`);
// neįmanomi deriniai: rūsys be polių ir plokštės
const R = L.table(P['su-rusiu']);
const rp = R.nodes.find((n) => n.id === 'pamatai').levels;
chk(!rp[0].ok && rp[0].why && !rp[2].ok && rp[1].ok, 'su rūsiu poliniai ir plokštiniai pamatai atmesti su paaiškinimu: ' + rp[0].why);
const A = L.apply(P['su-rusiu'], { pamatai: 'eco', sienos: 'eco' });
chk(A.skipped.length === 1 && A.p.exterior.foundation === P['su-rusiu'].exterior.foundation && A.p.exterior.structure === 'SIE-03', 'apply praleidžia netinkamą lygį, kitus pritaiko; originalas nepakeistas');
chk(P['seimos-100'].exterior.structure === undefined || P['seimos-100'].exterior.structure === 'SIE-01', 'originalus projektas nekeičiamas');
const all = L.apply(P['seimos-100'], Object.fromEntries(want.map((id) => [id, 'eco']))).p, ae = N.estimate(all, { extras: false }).total;
chk(ae < T.base.cost, `visi ekonomiški: ${Math.round(ae)} € < dabar ${Math.round(T.base.cost)} €`);
console.log(bad ? `LYGIAI: KLAIDA ${bad}` : `LYGIAI: OK ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
