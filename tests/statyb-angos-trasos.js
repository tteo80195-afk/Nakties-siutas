// Ar pagal lapus galima montuoti: vertikalios trasos ir įrenginiai – ne prieš langą ar duris, kiekvienas aukštas prijungtas (29 šablonai ir 4 generuoti).
//  node tests/statyb-angos-trasos.js [id1,id2]
// 1) nuotekų ir vandens stovai, ortakių šachtos – visuose aukštuose, per kuriuos eina, ne prieš langą ar duris; lauko čiaupas, rekuperatorius, vandens kolektorius – taip pat;
// 2) vandens stovas ne tame pačiame taške kaip nuotekų stovas;
// 3) kiekvienas difuzorius ir vandens prietaisas trasa pasiekiamas nuo įrenginio, stovo ar šachtos (tarpas iki 1 m – sienos storis);
// 4) stovų schemoje prietaisas prie to stovo, prie kurio jį jungia vamzdis plane; stovų vardai nesikartoja;
// 8) stovas ar šachta ne lovos, stalo, sofos ar vonios vietoje; jei stovi ne prie sienos – lape parašyta;
// 9) vartotojo į duris pastatytas rekuperatorius – VĖ lape įspėjimas, šabloninėje vietoje – ne;
// 10) nuotekų vamzdžiai be aplinkkelių (≤ 1,35 × trumpiausio tinklo + 3 m);
// 11) vonia ar WC be praustuvo, namas be unitazo – parašyta VN lape; 12) nuotekų skersmuo prie stovo schemoje = plane; 13) nėra į tašką susitraukusių trasų;
// 7) vamzdžių ir ortakių metrai statybininko žiniaraštyje = trasų ilgis plane (≤ 2 %);
// 6) vandens įvadas – ne virš žemės esančio aukšto sienoje ir ≥ 1 m nuo nuotekų išvado; šachtos užraše – ir tiekimo, ir šalinimo ortakio skersmuo;
// 5) lauko sieninio šviestuvo aukštis – ne „lubose“; A4 schemose mažiausia raidė ≥ 1,5 mm.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = process.env.APP_ROOT || path.join(__dirname, '../app'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let ok = 0, bad = 0; const cnt = {}; const t = (c, k, m) => { if (c) ok++; else { bad++; cnt[k] = (cnt[k] || 0) + 1; if (bad <= 60) console.log('BLOGAI: ' + m); } };
const inPage = async (id) => {
  N.App.newFromTemplate(id); const p = N.App.p, d = N.Eng.view(p), P = d.plumb || [], V = d.vent || [], S = N.Statyb, DR = N.Drawings, o = { ang: [], same: [], gap: [], fix: [], names: [], lamp: [], small: [], inl: [], sh: [], len: [], free: [], furn: [], rek: [], apl: [], san: [], dsch: [], zero: [] };
  const lvs = [...new Set(p.rooms.filter((r) => !N.isOutdoor(r)).map((r) => r.level))].sort((a, b) => a - b);
  // atstumas iki angos skaičiuojamas iš angos rėmo ir sienos krypties, ne iš variklio funkcijų
  const hit = (li, x, y, m, z) => { for (const q of N.levelGeom(p, li).openings) { if (!q.wall) continue; const F = N.openingFrame(q), c = F.c, a = ((F.ang != null ? F.ang : 0) * Math.PI) / 180, w = q.wall, u = w.a ? [w.b[0] - w.a[0], w.b[1] - w.a[1]] : [Math.cos(a), Math.sin(a)], L = Math.hypot(u[0], u[1]) || 1; const dx = x - c[0], dy = y - c[1], s = Math.abs((dx * u[0] + dy * u[1]) / L), n = Math.abs((dy * u[0] - dx * u[1]) / L); if (z != null && q.o.kind !== 'door' && (q.o.sill || 0) >= z) continue; if (n < 48 && s < q.o.w / 2 + m) return `${q.o.kind} ${q.o.w} cm, ${li} a.`; } return null; };
  const vert = (arr, m, nm) => { const g = new Map(); arr.forEach((q) => { const k = Math.round(q.x / 5) + ',' + Math.round(q.y / 5); if (!g.has(k)) g.set(k, []); g.get(k).push(q); }); g.forEach((L) => { const a = Math.min(...L.map((q) => q.level)), b = Math.max(...L.map((q) => q.level)); lvs.filter((li) => li >= a && li <= b).forEach((li) => { const h = hit(li, L[0].x, L[0].y, m); if (h) o.ang.push(nm + ' – ' + h); }); }); };
  vert(P.filter((q) => q.t === 'stack'), 6, 'nuotekų stovas'); vert(P.filter((q) => q.t === 'riser'), 3, 'vandens stovas'); vert(V.filter((q) => q.t === 'vshaft'), 19, 'ortakių šachta');
  P.filter((q) => q.t === 'fix' && q.ft === 'tap').forEach((q) => { const h = hit(q.level, q.x, q.y, 10, 80); if (h) o.ang.push('lauko čiaupas – ' + h); });
  P.filter((q) => q.t === 'wman').forEach((q) => { const h = hit(q.level, q.x, q.y, 20, 100); if (h) o.ang.push('vandens kolektorius – ' + h); });
  V.filter((q) => q.t === 'unit').forEach((q) => { const h = hit(q.level, q.x, q.y, 15); if (h) o.ang.push('rekuperatorius – ' + h); });
  P.filter((q) => q.t === 'riser').forEach((q) => { if (P.some((s) => s.t === 'stack' && s.level === q.level && Math.hypot(s.x - q.x, s.y - q.y) < 7)) o.same.push(q.level + ' a.'); });
  const sg = (a, b, x, y) => { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy || 1e-9, k = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / L)); return Math.hypot(a[0] + vx * k - x, a[1] + vy * k - y); };
  const pd = (l, x, y) => Math.min(...l.pts.slice(1).map((b, i) => sg(l.pts[i], b, x, y))), T3 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const cr = (l, m) => l.pts.slice(1).some((b, i) => m.pts.slice(1).some((e, j) => { const a = l.pts[i], c = m.pts[j]; return T3(a, b, c) * T3(a, b, e) < 0 && T3(c, e, a) * T3(c, e, b) < 0; }));
  const ll = (l, m) => (cr(l, m) ? 0 : Math.min(...l.pts.map((v) => pd(m, v[0], v[1])), ...m.pts.map((v) => pd(l, v[0], v[1]))));
  const go = (nm, li, L, src, T) => { if (!T.length) return; const D = L.map((l) => Math.min(1e9, ...src.map((s) => pd(l, s.x, s.y)))), done = new Set(); while (done.size < L.length) { let k = -1; D.forEach((v, i) => { if (!done.has(i) && (k < 0 || v < D[k])) k = i; }); done.add(k); D.forEach((v, j) => { if (!done.has(j)) D[j] = Math.min(v, Math.max(D[k], ll(L[k], L[j]))); }); } T.forEach((q) => { const w = Math.min(1e9, ...L.map((l, i) => Math.max(D[i], pd(l, q.x, q.y)))); if (w > 100) o.gap.push(`${nm} ${li} a. ${q.ft || q.t}`); }); };
  lvs.forEach((li) => { const ln = (A, k) => A.filter((q) => q.level === li && q.k === 'ln' && q.t === k), pt = (A, k) => A.filter((q) => q.level === li && q.k !== 'ln' && k.includes(q.t)), fx = pt(P, ['fix']);
    if (((d.sum || {}).vent || {}).recup) ['sup', 'ext'].forEach((k) => go(k === 'sup' ? 'tiekimas' : 'šalinimas', li, ln(V, k), pt(V, ['unit', 'vshaft']), pt(V, [k])));
    go('šaltas vanduo', li, ln(P, 'cold'), pt(P, ['wman', 'riser']), fx.filter((f) => f.ft !== 'tap')); go('karštas vanduo', li, ln(P, 'hot'), pt(P, ['wman', 'riser', 'dhw']), fx.filter((f) => f.hot)); go('nuotekos', li, ln(P, 'sewer'), pt(P, ['stack']), fx.filter((f) => f.dr)); });
  // schema: prietaisų skaičius prie kiekvieno stovo kiekviename aukšte = modelio (f.st) skaičius
  const tx = (k, a) => DR.kinds[k].build(p, a, 100, { Hmm: 214 }).out.a.filter((e) => e.s != null);
  if (DR.kinds['mep-stovai'].list(p).length && P.some((q) => q.t === 'stack')) {
    const E = tx('mep-stovai', 0), st = E.filter((e) => /^S\d Ø110$/.test(e.s)).map((e) => ({ n: e.s.slice(0, 2), x: e.x })).sort((a, b) => a.x - b.x), abb = { wc: 'WC', sink: 'Pr', shower: 'Dš', bath: 'V', washer: 'SM', ksink: 'Pl', dw: 'IM' };
    if (new Set(st.map((s) => s.n)).size !== st.length) o.names.push('schemoje: ' + st.map((s) => s.n).join());
    const got = {}, box = E.filter((e) => Object.values(abb).includes(e.s)); box.forEach((e) => { const s = st.filter((q) => q.x < e.x + 1).pop(); if (s) { const k = s.n + e.s; got[k] = (got[k] || 0) + 1; } });
    const want = {}, pl = {}; lvs.forEach((li) => tx('mep-vn', li).forEach((e) => { if (/^S\d Ø110$/.test(e.s)) pl[e.s.slice(0, 2)] = 1; }));
    if (Object.keys(pl).sort().join() !== st.map((s) => s.n).sort().join()) o.names.push(`plane ${Object.keys(pl)}, schemoje ${st.map((s) => s.n)}`);
    const S0 = P.filter((q) => q.t === 'stack'), nm = {}; S0.forEach((s) => { if (s.lab) nm[Math.round(s.x) + ',' + Math.round(s.y)] = s.lab; });
    let free = 1; const used = new Set(Object.values(nm)); S0.forEach((s) => { const k = Math.round(s.x) + ',' + Math.round(s.y); if (!nm[k]) { while (used.has('S' + free)) free++; nm[k] = 'S' + free; used.add(nm[k]); } });
    P.filter((q) => q.t === 'fix' && q.dr).forEach((f) => { // artimiausias stovas, prie kurio modelis jungia vamzdį
      const c = S0.filter((s) => s.level === f.level).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (!c) return; const k = nm[Math.round(c.x) + ',' + Math.round(c.y)] + (abb[f.ft] || '?'); want[k] = (want[k] || 0) + 1; });
    if (Object.keys(want).some((k) => want[k] !== got[k])) o.fix.push(JSON.stringify(want) + ' ≠ ' + JSON.stringify(got));
  }
  lvs.forEach((li) => S.mepSetOut(p, li).forEach((R) => R.rows.forEach((r) => { if (r.q && r.q.t === 'light-out' && r.h === 'lubose') o.lamp.push(li + ' a.'); })));
  // kiekviena trasa turi ilgį, ir statybininko žiniaraštyje – visi modelio metrai (ilgis skaičiuojamas iš taškų)
  [['plumb', 'cold', /Šalto/], ['plumb', 'hot', /Karšto vandens vamz/], ['plumb', 'sewer', /Nuotekų vamzdžiai/], ['vent', 'sup', /Tiekimo ortakiai/], ['vent', 'ext', /Ištraukimo ortakiai/]].forEach(([k, t, re]) => { const m = d[k].filter((q) => q.k === 'ln' && q.t === t).reduce((a, l) => a + l.pts.slice(1).reduce((x, v, i) => x + Math.hypot(v[0] - l.pts[i][0], v[1] - l.pts[i][1]), 0), 0) / 100, r = S.mep(p).systems.flatMap((x) => x.rows).find((x) => re.test(x.name)), v = r ? +r.qty : 0; if (!(Math.abs(v - m) <= Math.max(0.3, m * 0.02))) o.len.push(`${t} ${v} m, trasose ${m.toFixed(1)} m`); });
  lvs.forEach((li) => ['mep-vn', 'mep-ved'].forEach((k) => { if (tx(k, li).some((e) => e.s === '0,0')) o.len.push(`${k} ${li} a. eilutė 0,0 m`); }));
  // nuotekų vamzdžiai be aplinkkelių: metrai aukšte ≤ 1,35 × trumpiausio stačiakampio tinklo tarp prietaisų ir stovų + 3 m
  lvs.forEach((li) => { const F = P.filter((q) => q.t === 'fix' && q.dr && q.level === li), Z = P.filter((q) => q.t === 'stack' && q.level === li); if (!F.length || !Z.length) return; const m = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y), D = F.map((f) => Math.min(...Z.map((z) => m(z, f)))), done = new Set(); let sum = 0; while (done.size < F.length) { let k = -1; D.forEach((v, i) => { if (!done.has(i) && (k < 0 || v < D[k])) k = i; }); done.add(k); sum += D[k]; F.forEach((f, i) => { D[i] = Math.min(D[i], m(f, F[k])); }); }
    const L = P.filter((q) => q.k === 'ln' && q.t === 'sewer' && q.level === li).reduce((a, l) => a + l.pts.slice(1).reduce((b, v, i) => b + Math.hypot(v[0] - l.pts[i][0], v[1] - l.pts[i][1]), 0), 0); if (L > 1.35 * sum + 300) o.apl.push(`${li} a. ${(L / 100).toFixed(1)} m, trumpiausias ${(sum / 100).toFixed(1)} m`); });
  // vonia ar WC be praustuvo projekte – VN lape parašyta (vamzdžių jam nėra); unitazo nėra nė vieno – taip pat
  p.rooms.filter((r) => r.type === 'bath' || r.type === 'wc').forEach((r) => { const f = P.filter((q) => q.t === 'fix' && q.room === r.id).map((q) => q.ft), txt = tx('mep-vn', r.level).map((e) => e.s).join(' '); const n = p.rooms.filter((x) => x.level === r.level && ['bath', 'wc'].includes(x.type) && !P.some((q) => q.t === 'fix' && q.room === x.id && q.ft === 'sink')).length; if (!f.includes('sink') && (txt.match(/projekte nėra praustuvo/g) || []).length !== n) o.san.push(`${r.level} a. ${r.type} be praustuvo`); });
  if (!P.some((q) => q.ft === 'wc') && !lvs.some((li) => tx('mep-vn', li).some((e) => /projekte nėra unitazo/.test(e.s)))) o.san.push('namas be unitazo');
  // stovų schemoje nuotekų skersmuo prie stovo = plane prie to stovo nubraižytas
  { const A = []; lvs.forEach((li) => P.filter((q) => q.t === 'stack' && q.level === li).forEach((q) => { if (!P.some((f) => f.t === 'fix' && f.dr && f.level === li && f.st && Math.hypot(f.st[0] - q.x, f.st[1] - q.y) < 40)) return; A.push(Math.max(0, ...P.filter((l) => l.k === 'ln' && l.t === 'sewer' && l.level === li && pd(l, q.x, q.y) < 45).map((l) => l.d))); }));
    const B = DR.kinds['mep-stovai'].build(p, 0, 100, {}).out.a.filter((e) => e.s && /^Ø\d+, i = /.test(e.s)).map((e) => +e.s.match(/\d+/)[0]); if (A.sort().join() !== B.sort().join()) o.dsch.push(`plane ${A.join()}, schemoje ${B.join()}`); }
  { const z = [...P, ...V].filter((l) => l.k === 'ln' && l.pts.slice(1).reduce((b, v, i) => b + Math.hypot(v[0] - l.pts[i][0], v[1] - l.pts[i][1]), 0) < 0.5); if (z.length) o.zero.push(`${z.length} (${[...new Set(z.map((l) => l.t))].join(', ')})`); } // trasa, susitraukusi į tašką – plane jos nėra
  // laisvai stovintis stovas ar šachta (> 60 cm iki sienos ašies) – lape turi būti pastaba; stovas ar šachta ne lovos, stalo ar sofos vietoje
  const W = (li) => N.levelGeom(p, li).raw, dW = (li, q) => Math.min(...W(li).map((w) => sg(w.a, w.b, q.x, q.y)));
  [['mep-vn', P.filter((q) => q.t === 'stack')], ['mep-ved', V.filter((q) => q.t === 'vshaft')]].forEach(([k, A]) => A.forEach((q) => {
    if (dW(q.level, q) > 62 && !tx(k, q.level).some((e) => /ne prie sienos/.test(e.s))) o.free.push(`${q.t} ${q.level} a. ${Math.round(dW(q.level, q))} cm`);
    p.items.filter((i) => i.level === q.level && /^(bed|sofa|desk|table|dining|bathtub)/.test(i.cat)).forEach((i) => { const D = N.itemDims(i), a = (-(i.rot || 0) * Math.PI) / 180, x = q.x - i.x, y = q.y - i.y; if (Math.abs(x * Math.cos(a) - y * Math.sin(a)) < D.w / 2 && Math.abs(x * Math.sin(a) + y * Math.cos(a)) < D.d / 2) o.furn.push(`${q.t} ${q.level} a. – ${i.cat}`); }); }));
  // vartotojo į durų angą pastatytas rekuperatorius – VĖ lape įspėjimas (mutacija: pastatom priešais duris ir grąžinam); savo vietoje – įspėjimo nėra
  const rkI = p.items.find((i) => i.cat === 'recup'), rkD = rkI && N.levelGeom(p, rkI.level).openings.find((x) => x.o.kind === 'door' && x.wall && !x.wall.ext), rkM = () => tx('mep-ved', rkI.level).some((e) => /užstoja durų angą/.test(e.s));
  if (rkD) { if (rkM()) o.rek.push('įspėjimas be reikalo'); const c = N.openingFrame(rkD).c, w = rkD.wall, L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), was = [rkI.x, rkI.y]; rkI.x = c[0] - ((w.b[1] - w.a[1]) / L) * (w.t / 2 + 35); rkI.y = c[1] + ((w.b[0] - w.a[0]) / L) * (w.t / 2 + 35); if (!rkM()) o.rek.push('duryse stovi, įspėjimo nėra'); rkI.x = was[0]; rkI.y = was[1]; }
  // vandens įvadas – žemiausiame antžeminiame (arba rūsio) aukšte, ne per antro aukšto sieną, ir ≥ 1 m nuo nuotekų išvado
  const inl = P.find((q) => q.t === 'inlet'), wm = P.find((q) => q.t === 'wman');
  if (wm && !inl) o.inl.push('įvado nėra'); if (inl) { if (inl.level > Math.min(...lvs.filter((l) => l >= 0))) o.inl.push(`${inl.level} a. (virš žemės)`); if (wm.level > inl.level && !P.some((q) => q.t === 'riser' && q.level === inl.level && Math.hypot(q.x - wm.x, q.y - wm.y) < 5)) o.inl.push('nėra stovo iki kolektoriaus');
    P.filter((q) => q.t === 'sewer-out').forEach((q) => { const m = Math.hypot(q.x - inl.x, q.y - inl.y); if (m < 100) o.inl.push(`iki nuotekų išvado ${Math.round(m)} cm`); }); }
  // ortakių šachtos užraše – visi per ją einantys ortakiai (tiekimas ir šalinimas)
  if (V.some((q) => q.t === 'vshaft')) lvs.forEach((li) => { const e = tx('mep-ved', li).filter((x) => /^šachta /.test(x.s)); const un = V.find((q) => q.t === 'unit') || {}; if (li === un.level || !V.some((q) => q.t === 'vshaft' && q.level === li)) return; ['sup', 'ext'].forEach((k) => { if (V.some((q) => q.t === k && q.k !== 'ln' && q.level === li) && !e.some((x) => x.s.includes(k === 'sup' ? 'T Ø' : 'Š Ø'))) o.sh.push(`${li} a. ${k}`); }); });
  const J = await S.jsPDF(), doc = new J.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), lt = await S.pdfFont(doc); let fsz = 10, mn = 1e9; const F = doc.setFontSize.bind(doc), T = doc.text.bind(doc); doc.setFontSize = (v) => { fsz = v; return F(v); }; doc.text = (...a) => { if (String(a[0]).trim()) mn = Math.min(mn, fsz / 2.8346); return T(...a); };
  S.mepSheets(p).filter((x) => /skydas|stovai|schema/.test(x.kind)).forEach((x) => { mn = 1e9; S.sheetPages(doc, p, lt, { a4: true, list: [x] }); if (mn < 1.5) o.small.push(`${x.kind} ${mn.toFixed(2)} mm`); });
  return o;
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f.endsWith(path.sep) ? f + 'index.html' : f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((r) => srv.listen(0, r)); const b = await chromium.launch(), errs = [];
  const open = async () => { const pg = await b.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.Statyb && N.Statyb.pdfFont && N.UIStart); await pg.evaluate(() => { N.UIStart.setVersion('builder', true); }); return pg; };
  const A = await open(), ids = process.argv[2] ? process.argv[2].split(',') : await A.evaluate(() => N.TEMPLATES.map((x) => x.id).concat(['inf-ma-0r-4m-05', 'inf-ma-0r-3m-08', 'inf-3a-0r-3m-04', 'g-1-0-3-1'].filter((x) => N.TplPlus && N.TplPlus.find(x)))), pages = ids.length > 3 ? [A, await open(), await open()] : [A], queue = ids.slice();
  await Promise.all(pages.map(async (pg) => { while (queue.length) { const id = queue.shift(), r = await pg.evaluate(inPage, id); [['ang', 'prieš langą ar duris'], ['same', 'vandens stovas nuotekų stove'], ['gap', 'neprijungta'], ['fix', 'schemoje prietaisai prie kito stovo'], ['names', 'stovų vardai'], ['lamp', 'lauko šviestuvas „lubose“'], ['small', 'per smulkus tekstas A4'], ['inl', 'vandens įvadas'], ['len', 'žiniaraščio metrai ≠ trasų'], ['free', 'stovas ne prie sienos, o lape apie tai neparašyta'], ['furn', 'stovas ar šachta baldo vietoje'], ['rek', 'rekuperatoriaus duryse įspėjimas'], ['apl', 'nuotekų vamzdis eina aplinkkeliu'], ['san', 'trūksta prietaiso, o lape neparašyta'], ['dsch', 'nuotekų skersmuo schemoje ≠ plane'], ['zero', 'trasa susitraukusi į tašką'], ['sh', 'šachtos užraše trūksta ortakio']].forEach(([k, m]) => t(!r[k].length, k, `${id}: ${m} – ${r[k].join('; ')}`)); } }));
  t(!errs.length, 'js', 'JS klaidos: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.close();
  console.log(`${bad ? 'KLAIDA' : 'OK'}: statyb-angos-trasos ${ok}/${ok + bad} (${ids.length} šablonai${bad ? '; ' + JSON.stringify(cnt) : ''})`); process.exit(bad ? 1 : 0);
})();
