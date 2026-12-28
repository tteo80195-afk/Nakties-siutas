/* STATYB: U vertės iš sluoksnių (app/js/statyb-konstrukcijos.js) – žinomi pavyzdžiai, suskaičiuoti ranka pagal LST EN ISO 6946
   (STR 2.01.02:2016): U = 1 / (Rsi + Σ d/λ + Rse). Be naršyklės (vm). Paleidimas: node tests/statyb-u-vertes.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console }; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app', 'js', 'statyb-konstrukcijos.js'), 'utf8'), ctx);
const S = ctx.N.Statyb;
let ok = 0, bad = 0;
const chk = (c, m, x) => { if (c) { ok++; console.log('  ✓ ' + m); } else { bad++; console.log('  ✗ KLAIDA: ' + m, x === undefined ? '' : JSON.stringify(x)); } };
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 0.0005);
const L = (m, t, o) => Object.assign({ m, t }, o || {});

// 1. Vienas vienalytis sluoksnis: 200 mm, λ 0,035 → R = 0,13 + 5,7143 + 0,04 = 5,8843 → U = 0,1699
let c = S.calc([L('vata', 200)], 'wall');
chk(near(c.R, 5.8843) && near(c.U, 0.16994, 0.0001), 'siena: 200 mm vatos (λ 0,035) → U = 0,170', { R: c.R, U: c.U });

// 2. Mūras + šiltinimas + tinkai: 15 mm tinko (0,57) + 250 mm keraminių blokelių (0,18) + 200 mm grafitinio EPS (0,031) + 8 mm fasadinio tinko (1,0)
//    R = 0,13 + 0,02632 + 1,38889 + 6,45161 + 0,008 + 0,04 = 8,04482 → U = 0,12430
c = S.calc([L('tinkas-vid', 15), L('keram-blok', 250), L('eps-graf', 200), L('tinkas-fas', 8)], 'wall');
chk(near(c.R, 8.04482, 0.0002) && near(c.U, 0.1243, 0.0001), 'siena: keraminiai blokeliai 25 cm + EPS 20 cm → U = 0,124', { R: c.R, U: c.U });

// 3. Gelžbetonis be šiltinimo: 200 mm (2,3) → R = 0,13 + 0,08696 + 0,04 = 0,25696 → U = 3,892
c = S.calc([L('gb', 200)], 'wall');
chk(near(c.U, 3.8917, 0.001), 'siena: 20 cm gelžbetonio be šiltinimo → U = 3,89', c.U);

// 4. Savas λ: 300 mm, λ 0,04 → R = 0,17 + 7,5 = 7,67 → U = 0,1304
c = S.calc([L('vata', 300, { lam: 0.04 })], 'wall');
chk(near(c.U, 1 / 7.67, 0.0001), 'savas λ (0,040) naudojamas vietoje lentelinio', c.U);

// 5. Stogas (šilumos srautas aukštyn, Rsi 0,10 / Rse 0,04): 300 mm vatos (0,037) + 12,5 mm GK (0,21) → R = 0,10 + 0,05952 + 8,10811 + 0,04 = 8,30763 → U = 0,12037
c = S.calc([L('gk', 12.5), L('garo-izol', 0), L('vata-stog', 300), L('hidro-danga', 0)], 'roof');
chk(near(c.U, 1 / 8.30763, 0.0001), 'stogas: Rsi 0,10, garo izoliacija neskaičiuojama → U = 0,120', c.U);

// 6. Vėdinamas oro tarpas: išoriniai sluoksniai neskaičiuojami, Rse = Rsi. Siena: 15 tinko + 250 keram. + 200 vatos (0,035) | tarpas | apdaila
//    R = 0,13 + 0,02632 + 1,38889 + 5,71429 + 0,13 = 7,38950 → U = 0,13533
c = S.calc([L('tinkas-vid', 15), L('keram-blok', 250), L('vata', 200), L('ved-tarpas', 30), L('klinkeris', 120)], 'wall');
chk(c.vent && near(c.R, 7.3895, 0.0002), 'ventiliuojamas fasadas: klinkeris už tarpo neskaičiuojamas, Rse = 0,13 → U = 0,135', { R: c.R, U: c.U });
chk(c.rows[4].counted === false && c.rows[4].R === 0, 'išoriniai sluoksniai pažymėti kaip neskaičiuojami');

// 7. Nevėdinamas oro tarpas (EN ISO 6946 2 lentelė): 25 mm horizontalus srautas 0,18; aukštyn 0,16; žemyn 50 mm 0,21; 10 mm 0,15
chk(near(S.airR(25, 'h'), 0.18) && near(S.airR(25, 'up'), 0.16) && near(S.airR(50, 'down'), 0.21) && near(S.airR(10, 'h'), 0.15) && near(S.airR(300, 'h'), 0.18), 'nevėdinamo oro tarpo varža pagal lentelę');
c = S.calc([L('plyta', 120), L('oro-tarpas', 25), L('plyta', 120)], 'wall');
chk(near(c.R, 0.13 + 0.04 + 0.18 + 2 * (0.12 / 0.77), 0.0002), 'siena su nevėdinamu 25 mm tarpu: R = Rsi + 2·d/λ + 0,18 + Rse', c.R);

// 8. Grindys ant grunto: Rsi 0,17, Rse 0; pasluoksnis (smėlis) ir žemiau – neskaičiuojama. 14 dangos (0,18) + 70 išlyg. (1,4) + 200 EPS (0,035) + 100 betono (1,65)
//    R = 0,17 + 0,07778 + 0,05 + 5,71429 + 0,06061 = 6,07267 → U = 0,16467
c = S.calc([L('grindu-danga', 14), L('islyg', 70), L('hidroizol', 0), L('eps100', 200), L('betonas', 100), L('smelis', 200)], 'floor');
chk(near(c.R, 6.07267, 0.0002) && near(c.U, 0.16467, 0.0001), 'grindys ant grunto: Rsi 0,17, Rse 0, smėlis neskaičiuojamas → U = 0,165', { R: c.R, U: c.U });

// 9. Karkasas – jungtinis metodas (EN ISO 6946 6.7.2). 200 mm: vata (0,035) 88 % + mediena (0,13) 12 %, be kitų sluoksnių.
//    Atkarpa a: R = 0,17 + 5,71429 = 5,88429; atkarpa b: R = 0,17 + 1,53846 = 1,70846
//    Viršutinė riba: 1 / (0,88 / 5,88429 + 0,12 / 1,70846) = 4,54981; apatinė: 0,17 + 1 / (0,88 / 5,71429 + 0,12 / 1,53846) = 4,48026 → R = 4,51503 → U = 0,22148
c = S.calc([L('vata-kark', 200, { frac: 0.12, m2: 'mediena' })], 'wall');
const up = 1 / (0.88 / (0.17 + 0.2 / 0.035) + 0.12 / (0.17 + 0.2 / 0.13)), lo = 0.17 + 1 / (0.88 / (0.2 / 0.035) + 0.12 / (0.2 / 0.13));
chk(near(c.R, (up + lo) / 2, 0.0001) && near(c.U, 0.22148, 0.0002), 'karkasas 200 mm (12 % medienos): jungtinis metodas → U = 0,221', { R: c.R, U: c.U, up, lo });
const hom = S.calc([L('vata-kark', 200)], 'wall');
chk(c.U > hom.U * 1.2, 'karkaso mediena blogina U palyginti su vientisa vata (≥ 20 %)', { kark: c.U, vientisa: hom.U });

// 10. Tipiniai sprendimai: visi suskaičiuojami, storiai teigiami; daugiau šiltinimo → mažesnė U
const I = { wall: 20, roof: 30, floor: 20, ins: 'eps-graf', vent: false }, I2 = Object.assign({}, I, { wall: 30, roof: 40, floor: 30 });
let all = true, mono = true; const list = [];
S.ORDER.forEach((k) => S.PRESETS[k].forEach((P) => {
  const a = S.calc(P.layers(I), k), b = S.calc(P.layers(I2), k);
  list.push(k + '/' + P.id + ' U=' + a.U.toFixed(3));
  if (!(a.ok && a.U > 0 && a.U < 5 && a.t > 0)) all = false;
  if (P.layers(I).some((l) => l.main) && k !== 'found' && k !== 'base' && !(b.U < a.U)) mono = false; // pamatų ir rūsio sienos šiltinimo storis – ne iš projekto laukų
}));
chk(all, 'visi tipiniai sprendimai suskaičiuojami (' + list.length + ')', list);
chk(mono, 'storesnis šiltinimas → mažesnė U visuose sprendimuose');
chk(['keram', 'akyt', 'silik', 'plytos', 'karkasas', 'clt', 'monolitas'].every((id) => S.presetOf('wall', id)) && ['juostiniai', 'plokste', 'poliniai'].every((id) => S.presetOf('found', id)), 'yra sienų (blokeliai, plytos, karkasas, CLT, monolitas) ir pamatų (juostiniai, plokštė, poliniai) sprendimai');

// 11. Projektas be p.statyb: sluoksniai iš projekto laukų; set / reset; dR
const p = { exterior: { structure: 'SIE-01', foundation: 'PAM-01', insWall: 20, insRoof: 30, insFloor: 20, insType: 'eps' }, roof: { type: 'gable' }, rooms: [], levels: [] };
const g0 = S.get(p, 'wall');
chk(!g0.custom && g0.preset === 'keram' && near(S.calc(g0.layers, 'wall').U, 0.1243, 0.0002) && S.dR(p, 'wall') === 0, 'be p.statyb – numatytieji sluoksniai iš projekto, dR = 0', g0);
const ls = JSON.parse(JSON.stringify(g0.layers)); ls.find((l) => l.main).t = 250;
S.set(p, 'wall', ls);
chk(p.exterior.insWall === 25 && S.get(p, 'wall').custom && S.dR(p, 'wall') === 0, 'pakeitus pagrindinio šiltinimo storį – įrašomas p.exterior.insWall (25 cm), dR lieka 0 (storį skaičiuoja bendras modelis)', { ins: p.exterior.insWall, dR: S.dR(p, 'wall') });
const ls2 = JSON.parse(JSON.stringify(S.get(p, 'wall').layers)); ls2.find((l) => l.m === 'keram-blok').lam = 0.14;
S.set(p, 'wall', ls2);
chk(near(S.dR(p, 'wall'), 0.25 / 0.14 - 0.25 / 0.18, 0.0001), 'pakeitus blokelių λ 0,18 → 0,14: dR = d/λ skirtumas (+0,397 m²·K/W)', S.dR(p, 'wall'));
chk(near(S.uAdj(p, 'wall', 0.11), 1 / (1 / 0.11 + S.dR(p, 'wall')), 1e-9), 'uAdj: norminė U pataisoma varžos skirtumu');
p.exterior.insWall = 30; // pakeista kitur (paprastoje versijoje ar lygiu)
chk(S.get(p, 'wall').layers.find((l) => l.main).t === 300, 'storį pakeitus kitur – sluoksnis seka projektą (300 mm)');
p.exterior.structure = 'SIE-02'; // parinktas kitas lygis / konstrukcija
chk(!S.get(p, 'wall').custom && S.get(p, 'wall').preset === 'akyt' && S.dR(p, 'wall') === 0, 'pakeitus konstrukciją – rankiniai sluoksniai nebegalioja (numatytieji naujai konstrukcijai)');
p.exterior.structure = 'SIE-01';
chk(S.get(p, 'wall').custom, 'grąžinus konstrukciją – rankiniai sluoksniai vėl galioja (niekas neprarasta)');
S.reset(p, 'wall');
chk(!S.get(p, 'wall').custom && S.dR(p, 'wall') === 0, 'reset grąžina numatytuosius');
const r = S.applyPreset(p, 'wall', 'clt');
chk(r.ok && r.near && p.exterior.structure === 'SIE-04' && S.get(p, 'wall').preset === 'clt' && S.get(p, 'wall').layers.some((l) => l.m === 'clt'), 'CLT: kaina pagal artimiausią kodą (SIE-04, pažymėta „tikslinama“), sluoksniai – CLT', r);
chk(S.applyPreset(p, 'roof', 'plokscias').ok === false, 'šlaitiniam stogui plokščio stogo sluoksniai nepritaikomi (su paaiškinimu)');
p.rooms.push({ level: -1 });
chk(S.applyPreset(p, 'found', 'poliniai').ok === false && p.exterior.foundation === 'PAM-01', 'su rūsiu poliniai pamatai nepritaikomi');

// 12. Rūsio / cokolinio aukšto siena grunte: Rsi 0,13, Rse 0 (gruntas); hidroizoliacija ir drenažinė membrana varžos neturi, užpilas – gruntas.
//     10 tinko (0,57) + 250 g/b (2,3) + 240 XPS (0,035): R = 0,13 + 0,01754 + 0,10870 + 6,85714 = 7,11338 → U = 0,14058 (vien sluoksniai).
//     e1228: numatytasis XPS 150 → 240 mm, nes su 150 mm U su gruntu (LST EN ISO 13370) = 0,173 > 0,12, o energijos skaičiavimas laikė 0,12 (ranka perskaičiuota nauja reikšmė, paklaida ta pati).
const pb = { exterior: {}, roof: { type: 'gable' }, rooms: [{ level: -1, pts: [[0, 0], [100, 0], [100, 100]] }], levels: [{ idx: -1 }, { idx: 0 }] };
c = S.calc(S.get(pb, 'base').layers, 'base');
chk(near(c.R, 7.11338, 0.0002) && near(c.U, 0.14058, 0.0001) && c.Rse === 0, 'rūsio siena: g/b 25 cm + XPS 24 cm, Rse = 0 (gruntas) → sluoksnių U = 0,1406', { R: c.R, U: c.U });
chk(S.kindsOf(pb).includes('base') && !S.kindsOf({ exterior: {}, rooms: [{ level: 0 }], levels: [{ idx: 0 }] }).includes('base') && S.summary(pb).length === 6, 'rūsio sienos rūšis rodoma tik kai yra požeminis aukštas (arba namas įkastas į šlaitą)');
let bc = S.baseChecks(pb);
chk(bc.find((x) => x.id === 'wp').ok && bc.find((x) => x.id === 'ins').ok && bc.find((x) => x.id === 'drain').ok && bc.find((x) => x.id === 'ring').ok === null, 'numatytasis sprendimas: hidroizoliacija, XPS ir drenažas yra; žiedinis drenažas – projektuotojo sprendimas');
const lb = S.get(pb, 'base').layers.filter((l) => l.m !== 'hidro-tept' && l.m !== 'drenaz-membr'); lb.find((l) => l.main).m = 'vata';
S.set(pb, 'base', lb); bc = S.baseChecks(pb);
chk(!bc.find((x) => x.id === 'wp').ok && !bc.find((x) => x.id === 'ins').ok && !bc.find((x) => x.id === 'drain').ok && bc.every((x) => x.fix), 'pašalinus hidroizoliaciją ir membraną, XPS pakeitus vata – trys įspėjimai su „ką daryti“', bc.map((x) => [x.id, x.ok]));
chk(S.presetOf('base', 'balta-vonia') && S.baseChecks(Object.assign({}, pb, { statyb: { k: { base: { sig: 'base', layers: S.presetOf('base', 'balta-vonia').layers() } } } })).find((x) => x.id === 'wp').ok, 'vandeniui nelaidus betonas („baltoji vonia“) laikomas hidroizoliacija');

// 13. Gegnės tik dalyje šiltinimo storio (fracT): 400 mm vatos (0,037), iš jų 200 mm – tarp gegnių 63 mm kas 800 mm (medienos dalis 7,875 %, λ 0,13).
//     Tas pats, kas du sluoksniai: 200 mm ištisinės vatos + 200 mm karkasinio. Ranka (jungtinis metodas, Rsi 0,10 + Rse 0,04):
//     a: 0,14 + 5,40541 + 5,40541 = 10,95081; b: 0,14 + 5,40541 + 1,53846 = 7,08387; viršutinė 1 / (0,92125 / 10,95081 + 0,07875 / 7,08387) = 10,49925;
//     apatinė 0,14 + 5,40541 + 1 / (0,92125 / 5,40541 + 0,07875 / 1,53846) = 10,05771 → R = 10,27848 → U = 0,09729
const fr = 63 / 800;
c = S.calc([L('vata-stog', 400, { main: true, frac: fr, fracT: 200, m2: 'mediena' })], 'roof');
const c2 = S.calc([L('vata-stog', 200), L('vata-stog', 200, { frac: fr, m2: 'mediena' })], 'roof'), ch = S.calc([L('vata-stog', 400)], 'roof');
chk(near(c.R, 10.27848, 0.0005) && near(c.U, 0.09729, 0.0001) && near(c.R, c2.R, 1e-9) && c.U > ch.U && c.rows.length === 1 && c.rows[0].fracT === 200 && near(c.t, 400, 1e-9), 'gegnės 63 mm kas 80 cm per 200 mm iš 400 mm šiltinimo: U = 0,0973 (be gegnių 0,0902); sluoksnis lentelėje lieka vienas', { R: c.R, U: c.U, hom: ch.U });

console.log(bad ? `STATYB U VERTĖS: KLAIDA ${bad}` : `STATYB U VERTĖS: OK ${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
