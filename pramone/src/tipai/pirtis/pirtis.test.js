import test from 'node:test'; import assert from 'node:assert/strict';
import pirtis from './index.js'; import { atsitiktiniai, klaidos } from './bandymai.js'; import { centras, viduje } from '../../vidus/geom.js'; import { planas } from '../../vaizdas/planas.js'; import { pastaba } from './normos.js'; import { pjuvioVieta } from '../../branduolys/patalpos.js'; import { skaiciuok } from '../../statybininkas/skaiciuok.js';

test('šablonai: bent 6, skirtingos formos, be klaidų ir be pataisymų', () => {
  assert.ok(pirtis.sablonai.length >= 6); assert.ok(new Set(pirtis.sablonai.map((s) => s.param.kompozicija)).size >= 6);
  for (const s of pirtis.sablonai) { const m = pirtis.sukurk(s.param); assert.deepEqual(klaidos(m), [], s.id); assert.deepEqual(m.pataisyta, [], s.id); }
});
test('tas pats įėjimas – tas pats rezultatas; įėjimas nekeičiamas', () => { const p = { ...pirtis.sablonai[4].param }, k = JSON.stringify(p); assert.equal(JSON.stringify(pirtis.sukurk(p)), JSON.stringify(pirtis.sukurk(p))); assert.equal(JSON.stringify(p), k); });
test('neįmanomi parametrai pataisomi su paaiškinimu', () => { const m = pirtis.sukurk({ kompozicija: 'juosta', lankytojai: 300, plaukimo: '25', salesH: 'x' }); assert.equal(m.param.lankytojai, 40); assert.ok(m.pataisyta.every((q) => q.kodel)); assert.deepEqual(klaidos(m), []); });
test('tikrink() pagauna sugadintą modelį', () => {
  const nauj = () => pirtis.sukurk(pirtis.sablonai[1].param), kod = (m) => pirtis.tikrink(m).filter((r) => r.lygis === 'klaida').map((r) => r.kodas); let m = nauj(), z = m.zonos.find((q) => q.id === 'dus-m'); z.iranga.dusai = 1; assert.ok(kod(m).includes('dusai-truksta'));
  m = nauj(); m.zonos.find((q) => q.id === 'koridorius').durys.push({ pos: [0, 0], plotis: 1, i: 'galerija' }); assert.ok(kod(m).includes('zonos'));
  m = nauj(); m.zonos.find((q) => q.id === 'garine1').mikro.slid = 'A'; assert.ok(kod(m).includes('slidumas')); m = nauj(); m.zonos.find((q) => q.id === 'sale').mikro.oras = 0; assert.ok(kod(m).includes('vedinimas'));
  m = nauj(); m.zonos.find((q) => q.id === 'sauna1').durys = []; m.zonos.find((q) => q.id === 'sale').durys = m.zonos.find((q) => q.id === 'sale').durys.filter((q) => q.i !== 'sauna1'); m.zonos.find((q) => q.id === 'sauna1').durys = []; assert.ok(kod(m).includes('nepasiekiama'));
});

test('lankytojo kelias: nuo įėjimo iki poilsio, ne per baseiną ir tik pro duris', () => {
  for (const s of pirtis.sablonai) {
    const m = pirtis.sukurk(s.param), Z = m.zonos.filter((z) => z.z === 0); assert.ok(m.keliai.length >= 3, `${s.id}: ${m.keliai.length} atkarpos`); assert.ok(m.stoteles.some((q) => q.nr === 1) && m.stoteles.some((q) => q.nr === 3), s.id);
    for (const g of m.pirtis.grupes) assert.ok(m.keliai.filter((k) => k.id.startsWith(`kelias-${g.id}-`)).length === 3, `${s.id}: ${g.pav} kelias nutrūksta`);
    for (const k of m.keliai) { let pr = null; for (let i = 1; i < k.taskai.length; i++) { const [a, b] = [k.taskai[i - 1], k.taskai[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1);
      for (let j = 0; j <= n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; assert.ok(!m.pirtis.baseinai.some((q) => Math.abs(x - q.x) < q.w / 2 && Math.abs(y - q.y) < q.d / 2), `${s.id} ${k.id}: per baseiną ties ${x.toFixed(1)}, ${y.toFixed(1)}`);
        const z = Z.find((q) => viduje([x, y], q.kontura)); if (pr && z && z !== pr) assert.ok([...z.durys, ...pr.durys].some((d) => Math.hypot(d.pos[0] - x, d.pos[1] - y) < d.plotis / 2 + 0.5), `${s.id} ${k.id}: per sieną ${pr.id} → ${z.id}`); pr = z || null; } } }
  }
});

// Šio proceso CPU laikas, ms: laikrodis klaidintų, kai kompiuteryje tuo pat metu eina kiti testai
const cpu = () => process.cpuUsage().user / 1000;
test('greitis: sunkiausi deriniai sukuriami greičiau nei per 2 s', () => {
  const STATYB = { kompozicija: 'sale', plaukimo: 'nera', lankytojai: 376, sausos: 0, garines: 2, rusiskos: 2, hamamai: 1, infra: 2, takeliai: 3, kubilai: 5, tvenkinys: true, laukoBaseinas: true, antras: true };
  for (const p of [STATYB, { ...STATYB, lankytojai: 400, antras: false }, { ...STATYB, kompozicija: 'kiemas', lankytojai: 400, sausos: 3 }]) {
    let t = 1e9; for (let i = 0; i < 2; i++) { const t0 = cpu(); pirtis.sukurk(p); t = Math.min(t, cpu() - t0); }
    assert.ok(t < 2000, `${p.kompozicija} ${p.lankytojai}: ${Math.round(t)} ms`);
  }
});

const FORMOS = ['juosta', 'sale', 'kupolai', 'elka', 'kiemas', 'paviljonai', 'rotonda'];
for (const kompozicija of FORMOS) test(`ribos: forma „${kompozicija}“ su numatytais parametrais ir 10–400 lankytojų – be klaidų, be milžiniškų dalių, ≤ 2 s`, () => {
  for (const kt of [{}, { rusys: true, laukoBaseinas: true, antras: true, tvenkinys: true, kubilai: 5 }]) for (const lankytojai of [undefined, 10, 20, 40, 60, 90, 140, 200, 260, 330, 400]) {
    const p = { kompozicija, ...kt, ...(lankytojai ? { lankytojai } : {}) }, t0 = cpu(); let m = pirtis.sukurk(p), t = cpu() - t0;
    if (t > 1500) { const t1 = cpu(); m = pirtis.sukurk(p); t = Math.min(t, cpu() - t1); }
    assert.ok(t < 2000, `${lankytojai}: ${Math.round(t)} ms`); assert.deepEqual(klaidos(m), [], `${lankytojai}`);
    for (const e of m.elementai) assert.ok(!(Math.max(...(e.dydis || [0])) > 200), `${lankytojai}: ${e.id} ${e.dydis}`);
    // rūsys: iki laiptinės centro tiesiai ≤ 12 m (× 1,25 = 15 m)
    const L = m.zonos.find((z) => z.z < 0 && z.paskirtis === 'laiptine'); if (!L) continue; const c = [0, 1].map((i) => L.kontura.reduce((a, q) => a + q[i], 0) / L.kontura.length);
    for (const z of m.zonos) if (z.z < 0) for (const q of z.kontura) assert.ok(Math.hypot(q[0] - c[0], q[1] - c[1]) <= 12, `${lankytojai}: ${z.id} per toli nuo laiptinės`);
  }
});

test('šlaitinių ir arkinių stogų gegnės, kraigas ir statramsčiai yra modelyje (sąmatai) ir laiko', () => {
  const at = [{ kompozicija: 'juosta' }, { kompozicija: 'juosta', lankytojai: 40, sausos: 2, rusiskos: 2 }, { kompozicija: 'paviljonai', hamamai: 1 }, { kompozicija: 'sale', stogas: 'dvislaitis' }, { kompozicija: 'kiemas', stogas: 'arkinis' }, { kompozicija: 'elka', stogas: 'dvislaitis' }, { kompozicija: 'sale', stogas: 'sedlinis' }];
  for (const p of at) {
    const m = pirtis.sukurk(p), v = JSON.stringify(p), yra = (re) => m.elementai.filter((e) => re.test(e.id));
    const g = yra(/^(gegnes|arkos)-/); assert.ok(g.length && g.every((e) => e.rusis === 'sija' && e.profilis && e.kartoti.length > 1), `${v}: nėra gegnių`);
    if (p.stogas === 'sedlinis') assert.ok(yra(/^sedlu-spyriai-/).length, `${v}: švieslangiai be statramsčių`);
    else if (p.stogas !== 'arkinis') assert.ok(yra(/^kraigas-/).length && yra(/^(kraigo-spyriai|statramsciai)-/).length, `${v}: kraigas be atramų`);
    const ids = new Set([...g, ...yra(/^kraigas-/)].map((e) => e.id));
    const E = skaiciuok(m).konstrukcija.elementai.filter((e) => e.rusis === 'sija' && e.is.some((i) => ids.has(i))); assert.ok(E.length, `${v}: stogo sijos nepatikrintos`);
    for (const e of E) assert.ok(e.isnaudojimas <= 1, `${v}: ${e.pav} ${Math.round(e.isnaudojimas * 100)} %`);
  }
});

test('plokščio stogo kraštas: kontūras nesikerta, tarp skirtingo aukščio dalių nėra plyšių', () => {
  const kerta = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const viduje = ([x, y], K) => K.reduce((v, [x1, y1], i) => { const [x2, y2] = K[(i + 1) % K.length]; return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !v : v; }, false);
  const at = [...pirtis.sablonai.map((s) => [s.id, s.param]), ...['sale', 'kiemas', 'elka'].map((k) => [k, { kompozicija: k, stogas: 'plokscias', lankytojai: 90 }])]; let n0 = 0;
  for (const [v, p] of at) {
    const m = pirtis.sukurk(p), st = m.elementai.filter((e) => e.meta?.stogas && e.kontura), pl = st.filter((e) => /^stogas-/.test(e.id));
    for (const e of pl) { const K = e.kontura, n = K.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) assert.ok(!kerta(K[i], K[(i + 1) % n], K[j], K[(j + 1) % n]), `${v}: ${e.id} kerta save`); }
    if (m.elementai.some((e) => e.meta?.stogas && !e.kontura) || new Set(m.zonos.map((z) => z.aukstas)).size > 1) continue;   // šlaitinės dalys kontūro neturi, po antru aukštu stogo nėra
    // aukštesnės dalies parapetas stovi ant jos sienos ir uždengia tarpą tarp dviejų stogų
    const par = m.elementai.filter((e) => /^parapetas-/.test(e.id) && e.dydis).map((e) => { const k = ((e.kampas || 0) * Math.PI) / 180; return ([x, y]) => { const u = x - e.pos[0], w = y - e.pos[1]; return Math.abs(u * Math.cos(k) + w * Math.sin(k)) <= e.dydis[0] / 2 + 0.01 && Math.abs(w * Math.cos(k) - u * Math.sin(k)) <= e.dydis[1] / 2 + 0.01; }; });
    for (const z of m.zonos.filter((q) => q.kontura && q.zona !== 'laukas')) { const X = z.kontura.map((q) => q[0]), Y = z.kontura.map((q) => q[1]);
      for (let x = Math.min(...X) + 0.05; x < Math.max(...X); x += 0.13) for (let y = Math.min(...Y) + 0.05; y < Math.max(...Y); y += 0.13) if (viduje([x, y], z.kontura)) { n0++; assert.ok(st.some((e) => viduje([x, y], e.kontura)) || par.some((f) => f([x, y])), `${v}: virš ${z.id} (${x.toFixed(2)}; ${y.toFixed(2)}) nėra stogo`); } }
  }
  assert.ok(n0 > 2000, `patikrinta tik ${n0} taškų`);
});

test('tarp skirtingo aukščio dalių prie pirties durų lieka laikantis tarpulangis (≥ 0,5 m)', () => {
  const m = pirtis.sukurk(atsitiktiniai(15)), ats = skaiciuok(m).radiniai.filter((q) => q.kodas === 'apkrovos-kelias' && q.lygis !== 'info'); assert.deepEqual(ats.map((q) => q.tekstas), []);
  let n = 0;
  for (const e of m.elementai.filter((q) => (q.rusis === 'langas' || q.rusis === 'durys') && /^s0-sale-/.test(q.id) && q.dydis)) {
    const gr = e.id.replace(/-[a-z]*\d+$/, ''), k = ((e.kampas || 0) * Math.PI) / 180, t = (q) => q.pos[0] * Math.cos(k) + q.pos[1] * Math.sin(k);
    for (const o of m.elementai.filter((q) => q.rusis === 'durys' && q !== e && q.id.replace(/-[a-z]*\d+$/, '') === gr)) { n++; const v = Math.abs(t(e) - t(o)) - (e.dydis[0] + o.dydis[0]) / 2; assert.ok(v >= 0.49, `${e.id} ir ${o.id}: ${v.toFixed(2)} m`); }
  }
  assert.ok(n > 0, 'nėra ką tikrinti');
});

test('laikančios sienos sausose patalpose nudažytos: plikas betonas ar mūras viduje nematomas', () => {
  for (const s of pirtis.sablonai) {
    const m = pirtis.sukurk(s.param), ap = new Set(m.elementai.filter((e) => e.meta?.apdaila).map((e) => `${e.id.replace(/-[a-z]*\d+$/, '')}|${e.meta.a}`));
    for (const e of m.elementai.filter((q) => q.meta?.laikanti && !q.meta.isorine && /^s\d-/.test(q.id) && q.dydis[0] > 0.5)) for (const r of [e.meta.a, e.meta.b]) if (r && m.zonos.find((z) => z.id === r && z.zona !== 'laukas')) assert.ok(ap.has(`${e.id.replace(/-[a-z]*\d+$/, '')}|${r}`), `${s.id}: ${e.id} iš ${r} pusės be apdailos`);
  }
});

test('terasos girlianda: tik palei laisvą kraštą, stulpeliai ne ant gultų, kubilų ir ne ant liepto', () => {
  for (const s of [...pirtis.sablonai, { id: 'namas+kubilai', param: { kompozicija: 'juosta', kubilai: 3, laukoBaseinas: true, tvenkinys: true } }]) {
    const m = pirtis.sukurk(s.param), g = m.elementai.filter((e) => e.modelis === 'p-girlianda'), ter = m.zonos.find((z) => z.id === 'terasa'); assert.equal(g.length > 0, !!ter, s.id); if (!ter) continue;
    const vid = m.zonos.filter((z) => z.zona !== 'laukas' && z.kontura), dal = m.elementai.filter((e) => e.dydis && (e.modelis === 'p-kubilas' || e.modelis === 'v-gultas' || e.modelis === 'p-lieptas')).flatMap((e) => (e.kartoti || [[0, 0, 0, 0]]).map((q) => ({ id: e.id, x: e.pos[0] + q[0], y: e.pos[1] + q[1], k: (((e.kampas || 0) + (q[3] || 0)) * Math.PI) / 180, w: e.dydis[0], d: e.dydis[1] })));
    for (const e of g) for (const q of e.kartoti) for (const gal of [-1, 1]) {
      const k = (e.kampas * Math.PI) / 180, P = [e.pos[0] + q[0] + (gal * e.dydis[0] * Math.cos(k)) / 2, e.pos[1] + q[1] + (gal * e.dydis[0] * Math.sin(k)) / 2];
      for (const r of dal) { const x = P[0] - r.x, y = P[1] - r.y, u = Math.abs(x * Math.cos(r.k) + y * Math.sin(r.k)), v = Math.abs(y * Math.cos(r.k) - x * Math.sin(r.k)); assert.ok(u > r.w / 2 || v > r.d / 2, `${s.id}: stulpelis ${P.map((z) => z.toFixed(2))} ant ${r.id}`); }
      assert.ok(!vid.some((z) => viduje(P, z.kontura)), `${s.id}: stulpelis ${P.map((z) => z.toFixed(2))} pastate`);
    }
  }
});

test('sieniniai šviestuvai prie terasos durų: lauke, ne ant langų ir durų', () => {
  for (const s of pirtis.sablonai) {
    const m = pirtis.sukurk(s.param), L = m.elementai.filter((e) => e.modelis === 'p-sieninis'), dur = m.elementai.filter((e) => e.rusis === 'durys' && e.meta?.tipas === 'terasa' && /^s0-/.test(e.id)); assert.equal(L.length, dur.length, s.id);
    const ang = m.elementai.filter((e) => (e.rusis === 'langas' || e.rusis === 'durys') && /^s0-/.test(e.id)), vid = m.zonos.filter((z) => z.zona !== 'laukas' && z.aukstas === 'a1');
    for (const e of L) for (const q of e.kartoti) { const P = [e.pos[0] + q[0], e.pos[1] + q[1]]; assert.ok(!vid.some((z) => viduje(P, z.kontura)), `${s.id}: ${e.id} viduje`);
      for (const o of ang) { const k = ((o.kampas || 0) * Math.PI) / 180, x = P[0] - o.pos[0], y = P[1] - o.pos[1]; assert.ok(Math.abs(x * Math.cos(k) + y * Math.sin(k)) > o.dydis[0] / 2 + 0.04 || Math.abs(y * Math.cos(k) - x * Math.sin(k)) > 0.6, `${s.id}: ${e.id} ant ${o.id}`); } }
  }
});

test('šablonų įspėjimai: visi lankytojai telpa, evakuacijos kelio skaičius tikrai didesnis už ribą', () => {
  for (const s of pirtis.sablonai) for (const q of pirtis.tikrink(pirtis.sukurk(s.param))) {
    assert.ok(q.lygis === 'info' || q.kodas !== 'talpa', `${s.id}: ${q.tekstas}`);
    const m = q.lygis !== 'info' && q.tekstas.match(/kelias ([\d,]+) m .*daugiau nei (\d+) m/);
    if (m) assert.ok(Number(m[1].replace(',', '.')) > Number(m[2]), `${s.id}: ${q.tekstas}`);
  }
});

test('planas: įėjimo žymeklis virš matmens, lankytojo kelias neina per lauką ir per vestibiulio užrašą', () => {
  for (const s of pirtis.sablonai) {
    const m = pirtis.sukurk(s.param), svg = planas(m, 'a1', { plocioPx: 700, ekranas: [700, 640] }), u = Number(svg.match(/data-u="([\d.]+)"/)[1]), y1 = Math.max(...m.aukstai.find((a) => a.id === 'a1').kontura.map((p) => p[1]));
    const K = [...svg.matchAll(/translate\(([-\d.]+) ([-\d.]+)\)"><circle r="([\d.]+)"/g)].map((q) => q.slice(1).map(Number)); assert.ok(K.length >= 3, s.id);
    for (const [, y, r] of K) assert.ok(y + r <= y1 + u * 1.3, `${s.id}: žymeklis dengia matmenį (${(y + r - y1).toFixed(2)} m)`);
    const vid = m.zonos.filter((z) => z.z === 0 && !z.lauke), v = vid.find((z) => z.id === 'vestibiulis'), c = centras(v.kontura), xs = v.kontura.map((p) => p[0]), ys = v.kontura.map((p) => p[1]), stac = Math.max(...ys) - Math.min(...ys) > 1.5 * (Math.max(...xs) - Math.min(...xs)), [A, B] = stac ? [0.4, 1] : [1, 0.4];   // siaurame aukštame kambaryje užrašas stačias
    for (const k of m.keliai.filter((q) => q.zona === 'sausa')) for (let i = 1; i < k.taskai.length; i++) for (let j = 0; j <= 20; j++) {
      const [p, q] = [k.taskai[i - 1], k.taskai[i]], x = [p[0] + ((q[0] - p[0]) * j) / 20, p[1] + ((q[1] - p[1]) * j) / 20];
      if (i > 1) assert.ok(vid.some((z) => viduje(x, z.kontura)) || vid.some((z) => z.durys.some((d) => Math.hypot(d.pos[0] - x[0], d.pos[1] - x[1]) < 1.2)), `${s.id}: ${k.pav} eina per lauką (${x})`);
      assert.ok(Math.abs(x[0] - c[0]) > A || Math.abs(x[1] - c[1]) > B, `${s.id}: ${k.pav} eina per užrašą „${v.pav}“`);
    }
  }
});

test('klientas nemato darbinių pastabų, o šablonai atsidaro be įspėjimų', () => {
  for (const s of pirtis.sablonai) for (const q of pirtis.tikrink(pirtis.sukurk(s.param))) {
    assert.doesNotMatch(q.tekstas, /neskaityt|santrauk|nepatikrint|matyt|TODO|\.lt\b|\.com\b/i, s.id); assert.equal(q.lygis, 'info', `${s.id}: ${q.tekstas}`);
  }
  assert.match(pastaba('gylioZenklai'), /^HN 109:2016; prielaida – tikslinama$/); assert.match(pastaba('kelias'), /tikslinama$/);   // kad skaičius neperskaitytas akte – vis tiek pasakoma
  const t = pirtis.sablonai.find((s) => s.id === 'termos'); assert.ok(pirtis.tikrink(pirtis.sukurk({ ...t.param, lankytojai: 260 })).some((q) => q.kodas === 'kelias' && q.lygis === 'ispejimas'), 'riba lieka 30 m');
});

test('dviejų aukštų pirties pradinis pjūvis rodo baseiną, o ne dušų eilę', () => {
  for (const s of pirtis.sablonai.filter((q) => q.param.antras)) {
    const m = pirtis.sukurk(s.param), Y = m.aukstai.flatMap((a) => a.kontura.map((q) => q[1])), n = Math.min(...Y), y = n + (Math.max(...Y) - n) * pjuvioVieta(m, 'y');
    assert.ok(m.pirtis.baseinai.some((b) => y > b.y && y < b.y + b.d / 2 + 2), `${s.id}: pjūvis ${y.toFixed(1)} m ne prie baseino`);
  }
});

test('aukštos salės lamelės lieka „Viduje“: visų skydų iki 1800 trikampių (didesnę grupę virš aukšto juostos vaizdas paslepia)', async () => {
  const R = new Map(), B = new Proxy({}, { get: (_, k) => (k === 'registruokModeli' ? (id, fn) => R.set(id, fn) : () => {}) }); (await import('./vaizdas.js')).default(B); const M = new Proxy(() => ({}), {});
  for (const param of [{ kompozicija: 'kiemas', lankytojai: 260, antras: true }, { kompozicija: 'sale', lankytojai: 400, antras: true, stogas: 'plokscias', plaukimo: '25' }]) {
    const e = pirtis.sukurk(param).elementai.find((q) => q.modelis === 'p-lubos-lameles'); assert.ok(e, param.kompozicija);
    let t = 0; R.get('p-lubos-lameles')(e, M).traverse((o) => { if (o.geometry) t = Math.max(t, o.geometry.attributes.position.count / 3); }); assert.ok(t > 20 && t * e.kartoti.length < 1800, `${param.kompozicija}: ${t * e.kartoti.length}`);
  }
});

test('durų angoje nestovi kolona ar kraigo statramstis: šablonai ir namo formos deriniai', () => {
  const N = []; for (const lankytojai of [6, 10, 14, 20, 28, 40]) for (const kavine of [false, true]) for (const poilsis of [false, true]) N.push({ kompozicija: 'juosta', lankytojai, kavine, poilsis });
  for (const p of [...pirtis.sablonai.map((s) => s.param), ...N]) {
    const m = pirtis.sukurk(p), K = m.elementai.filter((e) => e.rusis === 'kolona' && e.pos).flatMap((e) => (e.kartoti || [[0, 0, 0]]).map(([a, b]) => [e.pos[0] + a, e.pos[1] + b, Math.min(e.dydis[0], e.dydis[1]) / 2, e.pos[2], e.id]));
    for (const e of m.elementai.filter((q) => q.rusis === 'durys' && q.pos)) for (const [dx, dy, , dk = 0] of e.kartoti || [[0, 0, 0, 0]]) {
      const f = (((e.kampas || 0) + dk) * Math.PI) / 180, x = e.pos[0] + dx, y = e.pos[1] + dy, W = e.dydis[0] / 2;
      for (const [a, b, r, z, id] of K) { if (Math.abs(z - e.pos[2]) > 1.5) continue; const u = Math.abs((a - x) * Math.cos(f) + (b - y) * Math.sin(f)), v = Math.abs(-(a - x) * Math.sin(f) + (b - y) * Math.cos(f)); assert.ok(v > 0.2 + r || u >= W + r - 0.03, `${JSON.stringify(p).slice(0, 90)}: ${id} durų ${e.id} angoje`); }
    }
  }
});
