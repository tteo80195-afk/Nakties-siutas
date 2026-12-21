/* Interjero katalogas (N.IK): schema, CSV importas, parametrinės šeimos, kainos, paieška, vartotojui matomi tekstai be vidinio žargono.
   Paleidimas: node tests/interjeras-katalogas.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); });
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };

const CSV = [
  'sritis;pavadinimas;gamintojas;matmenys;spalva/variantai;kaina €;nuoroda;data;patikrinta',
  'Svetainė;"Sofa trivietė TESTAS, audinys";Bandomasis;2280×950×830;"smėlio #d8c8ae | pilka #8c8f94 =349,5";329,00;https://example.com/p/sofa-1;2026-12-19;taip',
  'Šviestuvai;Pakabinamas šviestuvas LEMPA;Bandomasis;Ø400×250;balta | juoda;59,90;https://example.com/p/lempa-1;2026-12-19;ne',
  'Miegamasis;Dvigulė lova RAMUS;Bandomasis;1650×2100×900|1850×2100×900;ąžuolas;499;https://example.com/p/lova-1;2026-12-19;taip',
  'Svetainė;Kažkoks nežinomas daiktas;Bandomasis;100×100×100;balta;10;https://example.com/p/x;2026-12-19;taip',
  'Svetainė;Fotelis be kainos;Bandomasis;800×850×850;balta;;https://example.com/p/f;2026-12-19;taip',
  'Šviestuvai;"Sieninis šviestuvas ""ARKA""; lankstomas";Bandomasis;150×200×250;juoda;34,00;https://example.com/p/arka;2026-12-19;taip',
].join('\n');

srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL/i.test(m.text())) errs.push(m.text()); });
  pg.on('response', (r) => { if (r.status() === 404) errs.push('404 ' + r.url()); });
  await pg.goto(`http://localhost:${srv.address().port}/`);
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForTimeout(1500);

  await pg.evaluate(() => { N.IK.TYPE_ORDER.forEach((id) => N.IK.READY.add(N.IK.TYPES[id].model)); N.IK.registerGeneric(); });
  // 1. Įkėlimas
  const s0 = await pg.evaluate(() => ({ ik: !!(N.IK && N.IK.register), types: Object.keys(N.IK.TYPES).length, st: N.IK.stats(), groups: N.ITEM_GROUPS.includes('Šviestuvai') }));
  ok(s0.ik && s0.types >= 40, `N.IK įkeltas, tipų: ${s0.types}`);
  ok(s0.groups, 'grupė „Šviestuvai“ yra N.ITEM_GROUPS');
  ok(s0.st.genericFamilies >= 100, `parametrinių šeimų: ${s0.st.genericFamilies}`);

  // 2. Tipo atpažinimas
  const ty = await pg.evaluate(() => ['Pakabinamas šviestuvas', 'Trivietė sofa-lova', 'Kampinė sofa', 'Knygų lentyna', 'Rašomasis stalas', 'Valgomojo stalas', 'Baro kėdė', 'Biuro kėdė', 'Kėdė', 'Veidrodis', 'Žaliuzės', 'LED juosta 5 m', 'Toršeras', 'Dvigulė lova', 'Naktinė spintelė', 'Spinta su stumdomomis durimis', 'Kavos staliukas', 'Stalinė lempa', 'Lauko sieninis šviestuvas IP44'].map((t) => (N.IK.typeOf(t) || {}).id));
  ok(JSON.stringify(ty) === JSON.stringify(['l-pendant', 'sofa', 'sofa-corner', 'shelf', 'desk', 'table-dining', 'stool', 'chair-office', 'chair', 'mirror', 'blind', 'l-strip', 'l-floor', 'bed', 'nightstand', 'wardrobe', 'table-coffee', 'l-table', 'l-out-wall']), `tipų atpažinimas: ${ty.join(', ')}`);

  // 3. Matmenų skaitymas
  const dm = await pg.evaluate(() => [N.IK.parseDims('160×200').mm, N.IK.parseDims('Ø400×250'), N.IK.parseDims('60×80×50 cm').mm, N.IK.parseDims('')]);
  ok(JSON.stringify(dm[0]) === '[160,200]' && dm[1].round && dm[1].mm[0] === 400 && JSON.stringify(dm[2]) === '[600,800,500]' && dm[3] === null, 'matmenų skaitymas (mm, Ø, cm)');

  // 4. CSV importas
  const imp = await pg.evaluate((csv) => {
    const before = Object.keys(N.ITEMS).length;
    const r = N.IK.fromCSV(csv);
    const res = N.IK.register(r.rows);
    const items = Object.values(N.ITEMS).filter((it) => it.ik && it.ik.real);
    const byName = (re) => items.find((it) => re.test(it.name));
    const sofa = byName(/TESTAS/), lamp = byName(/LEMPA/), bed = items.filter((it) => /RAMUS/.test(it.name)), arka = byName(/ARKA/);
    const out = {
      rows: r.rows.length, skipped: r.skipped.map((x) => x.why), res,
      sofa: sofa && { grp: sofa.grp, vars: sofa.kat.vars.map((v) => [v.color, v.price, v.hex]), w: sofa.w, d: sofa.d, h: sofa.h, model: sofa.model, price: sofa.price, type: sofa.ik.type },
      lamp: lamp && { grp: lamp.grp, w: lamp.w, d: lamp.d, h: lamp.h, vars: lamp.kat.vars.length, lamp: lamp.lamp, ceiling: lamp.ceiling, shape: lamp.ik.p.shape },
      bedN: bed.length, bedW: bed.map((x) => x.w).sort(), arka: arka && arka.name,
      pr: sofa ? [N.PRICES[sofa.kat.vars[0].id].m, N.PRICES[sofa.kat.vars[1].id].m, N.PRICES[sofa.kat.vars[0].id].status] : null,
      added: Object.keys(N.ITEMS).length - before,
    };
    N.catalogEntries.reset();
    const E = N.catalogEntries();
    out.entries = E.filter((e) => /TESTAS|LEMPA|RAMUS/.test(e.name)).map((e) => [e.kind, e.real, e.price]);
    out.sofaQuote = sofa ? [N.catalogQuote(sofa.id, { color: sofa.kat.vars[0].hex }), N.catalogQuote(sofa.id, { color: sofa.kat.vars[1].hex })] : null;
    out.src = sofa ? N.priceSource(sofa, sofa.kat.vars[0].id) : null;
    out.dupe = N.IK.register(r.rows).rows;
    return out;
  }, CSV);
  ok(imp.rows === 2 + 2 + 2 + 1 + 0 && imp.skipped.length === 2, `CSV: ${imp.rows} eilutės, praleista ${imp.skipped.length} (${imp.skipped.join('; ')})`);
  ok(imp.sofa && imp.sofa.grp === 'Svetainė' && imp.sofa.vars.length === 2 && imp.sofa.w === 228 && imp.sofa.d === 95 && imp.sofa.h === 83 && imp.sofa.model === 'ikSofa', `sofa: ${JSON.stringify(imp.sofa)}`);
  ok(imp.pr && imp.pr[0] === 329 && imp.pr[1] === 349.5 && imp.pr[2] === 'Patikrinta', `kainos iš CSV (vieneto kaina ir „=kaina“ variantui): ${imp.pr}`);
  ok(imp.lamp && imp.lamp.grp === 'Šviestuvai' && imp.lamp.ceiling && imp.lamp.vars === 2 && imp.lamp.w === 40 && imp.lamp.d === 40 && imp.lamp.h === 75 && imp.lamp.shape, `šviestuvas: ${JSON.stringify(imp.lamp)}`);
  ok(imp.bedN === 2 && imp.bedW.join() === '165,185', `lova: dydžiai kaip atskiros šeimos (${imp.bedW})`);
  ok(imp.arka && /ARKA/.test(imp.arka), `kabutėse esantis ; ir „“: ${imp.arka}`);
  ok(imp.entries.some((e) => e[0] === 'product' && e[1]) && imp.entries.every((e) => e[2] > 0), `katalogo įrašai: ${imp.entries.map((e) => e.join('/')).join(', ')}`);
  ok(imp.sofaQuote && Math.abs(imp.sofaQuote[0] - 329 * 1.1) < 0.5 && Math.abs(imp.sofaQuote[1] - 349.5 * 1.1) < 0.5, `kortelės kaina = N.catalogQuote: ${imp.sofaQuote}`);
  ok(imp.src && imp.src.real && imp.src.links.length >= 1 && /example\.com\/p\/sofa-1/.test(imp.src.links[0].url), `šaltinis: ${imp.src && imp.src.text}, tiesioginė nuoroda`);
  ok(imp.dupe === 0, 'pakartotinis importas dublikatų nesukuria');

  // 5. Schema
  const tr = await pg.evaluate(() => { const t = N.IK.tree(); return { g: Object.keys(t), sofos: (t['Svetainė'] || {})['Sofos'] || [], lights: Object.keys(t['Šviestuvai'] || {}) }; });
  ok(tr.g.includes('Svetainė') && tr.g.includes('Šviestuvai') && tr.sofos.length >= 6 && tr.sofos.every((f) => f.variants.length >= 1), `schema: ${tr.g.join(', ')}; Sofos šeimų ${tr.sofos.length}; šviestuvų subkategorijos: ${tr.lights.join(', ')}`);

  // 5b. Keitimas ir šviesa
  const sw = await pg.evaluate(() => {
    const it = { id: 'q1', cat: 'ik-sofa-skand', color: '#cfcac1', level: 0, x: 100, y: 100, rot: 90, z: 5 };
    const C = N.IK.swapCandidates(it, { limit: 40 });
    const pick = C.find((c) => c.cat === 'ik-sofa-modern');
    const old = pick ? N.IK.swap(it, pick) : null;
    const lamp = N.IK.lampOf({ cat: 'ik-l-pendant-dome' }), none = N.IK.lampOf({ cat: 'ik-sofa-skand' });
    const ids = Object.keys(N.ITEMS).filter((k) => k.startsWith('ik-'));
    const bad = ids.filter((k) => !N.itemThumb(k, null, 48));
    return { n: C.length, sameClass: C.every((c) => N.IK.swapClass({ cat: c.cat }) === N.IK.swapClass({ cat: 'ik-sofa-skand' })), hasDelta: C.every((c) => typeof c.delta === 'number'), pick: !!pick, after: { cat: it.cat, rot: it.rot, x: it.x, z: it.z }, old: old && old.cat, lamp, none, bad, total: ids.length };
  });
  ok(sw.n >= 8 && sw.sameClass && sw.hasDelta && sw.pick, `keitimo siūlymai: ${sw.n}, visi to paties tipo, su kainos skirtumu`);
  ok(sw.after.cat === 'ik-sofa-modern' && sw.after.rot === 90 && sw.after.x === 100 && sw.after.z === 5 && sw.old === 'ik-sofa-skand', 'keitimas išlaiko vietą, posūkį ir aukštį');
  ok(sw.lamp && sw.lamp.kind === 'ceil' && sw.lamp.lm > 0 && /^#[0-9a-f]{6}$/.test(sw.lamp.color) && sw.none === null, `šviestuvo šviesos duomenys: ${JSON.stringify(sw.lamp)}`);
  ok(sw.bad.length === 0, `visų ${sw.total} parametrinių šeimų 3D modeliai nupiešiami` + (sw.bad.length ? ': ' + sw.bad.slice(0, 5).join(', ') : ''));

  // 5c. Keitimas iš daikto skydelio (tikras paspaudimas)
  await pg.evaluate((t) => N.App.newFromTemplate(t), 'kompaktiskas-110'); await pg.waitForTimeout(1200);
  const sp = await pg.evaluate(() => {
    const p = N.App.p, r = p.rooms.find((q) => q.type === 'living') || p.rooms[0];
    const it = { id: 'swq', level: r.level, cat: 'ik-sofa-skand', x: Math.round(r.pts[0][0] + 150), y: Math.round(r.pts[0][1] + 150), rot: 0, color: '#cfcac1' };
    p.items.push(it); p._rev++; N.App.select({ kind: 'item', id: 'swq' });
    const part = document.querySelector('.ip-part[data-ip="interjeras-keitimas"]');
    return { n: part ? part.querySelectorAll('[data-iswap]').length : 0, txt: part ? part.textContent : '', reg: N.ItemPanel.list().some((x) => x.id === 'interjeras-keitimas'), filt: part ? part.querySelectorAll('[data-ik]').length : 0 };
  });
  ok(sp.reg && sp.n >= 6 && /Pakeisti kitu/.test(sp.txt) && /[+−±]/.test(sp.txt), `N.ItemPanel dalis „Pakeisti kitu“: ${sp.n} siūlymų (pvz. „${sp.txt.replace('Pakeisti kitu', '').trim().slice(0, 60)}“)`);
  ok(sp.filt >= 3, `skydelyje paieška ir filtrai (${sp.filt} laukai)`);
  // paieška ir filtrai: tekstas sumažina sąrašą, „Pigiau“ palieka tik pigesnes
  const fl = await pg.evaluate(async () => {
    const part = () => document.querySelector('.ip-part[data-ip="interjeras-keitimas"]');
    const cnt = () => (part().querySelector('h3:last-of-type, h3') ? [...part().querySelectorAll('h3')].map((h) => h.textContent).find((t) => /Kitos prekės/.test(t)) : '');
    const before = cnt();
    const q = part().querySelector('[data-ik="q"]'); q.value = 'zzzneegzistuoja'; q.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 150));
    const none = /nieko nerasta/.test(part().textContent);
    const q2 = part().querySelector('[data-ik="q"]'); q2.value = ''; q2.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 150));
    const pr = part().querySelector('[data-ik="price"]'); pr.value = 'lower'; pr.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 150));
    const deltas = [...part().querySelectorAll('.ik-others [data-iswap]')].map((b) => b.textContent.split('·').pop().trim());
    const pr2 = part().querySelector('[data-ik="price"]'); pr2.value = ''; pr2.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 150));
    return { before, none, deltas, n: deltas.length };
  });
  ok(fl.none, 'paieška be rezultatų rodo pranešimą');
  ok(fl.n === 0 || fl.deltas.every((d) => /^[−-]|±/.test(d)), `filtras „Pigiau“ rodo tik pigesnes prekes (${fl.n})`);
  await pg.evaluate(() => N.App.select({ kind: 'item', id: 'swq' })); await pg.waitForTimeout(200);
  await pg.click('.ip-part[data-ip="interjeras-keitimas"] .ik-others [data-iswap]'); await pg.waitForTimeout(300);
  const after = await pg.evaluate(() => { const it = N.App.p.items.find((x) => x.id === 'swq'); return { cat: it.cat, x: it.x, rot: it.rot }; });
  ok(after.cat !== 'ik-sofa-skand' && after.rot === 0, `paspaudus siūlymą daiktas pakeistas (${after.cat}), vieta išlikusi`);

  // 5d. Katalogo paieška ir filtrai: tipas, medžiaga, gamintojas
  const cf = await pg.evaluate(() => {
    const A = N.App, cnt = (h) => { const m = /Rasta: (\d+)/.exec(h); return m ? +m[1] : -1; };
    A.catQuery = ''; A.catGroup = 'Svetainė'; A.catSort = 'pa';
    const html0 = N.CatUI.catalog(A);
    const has = (h, k) => new RegExp('data-cuf="' + k + '"').test(h);
    const opts = (h, k) => { const m = new RegExp('data-cuf="' + k + '"[^>]*>([\\s\\S]*?)</select>').exec(h); return m ? [...m[1].matchAll(/value="([^"]+)"/g)].map((x) => x[1]) : []; };
    A.catKind = 'real'; // jau su filtru → per katalogo įrašus
    const h1 = N.CatUI.catalog(A), n1 = cnt(h1), subs = opts(h1, 'sub'), mats = opts(h1, 'mat'), brands = opts(h1, 'brand');
    A.catSubG = A._catG; A.catSub = subs[0]; const n2 = cnt(N.CatUI.catalog(A));
    A.catSub = ''; A.catMat = mats[0]; const n3 = cnt(N.CatUI.catalog(A));
    A.catMat = ''; A.catBrand = brands[0]; const n4 = cnt(N.CatUI.catalog(A));
    A.catBrand = 'Nėra tokio'; const n5 = cnt(N.CatUI.catalog(A));
    A.catBrand = ''; A.catMat = ''; A.catSub = ''; A.catKind = ''; A.catSort = '';
    return { has: has(h1, 'sub') && has(h1, 'mat') && has(h1, 'brand'), n1, n2, n3, n4, n5, subs: subs.length, mats: mats.length, brands: brands.length };
  });
  ok(cf.has && cf.subs > 1 && cf.mats > 1 && cf.brands > 1, `katalogo filtrai: tipas (${cf.subs}), medžiaga (${cf.mats}), gamintojas (${cf.brands})`);
  ok(cf.n2 > 0 && cf.n2 < cf.n1 && cf.n3 > 0 && cf.n3 < cf.n1 && cf.n4 > 0 && cf.n4 <= cf.n1 && cf.n5 === 0, `filtrai siaurina rezultatus: ${cf.n1} → tipas ${cf.n2}, medžiaga ${cf.n3}, gamintojas ${cf.n4}, nėra ${cf.n5}`);

  // 5e. Šviestuvai 3D: scena juos surenka (rūšis, galia iš lm, spalva iš K)
  const lp = await pg.evaluate(() => {
    const A = N.App, p = A.p, r = p.rooms.find((q) => q.type === 'living') || p.rooms[0];
    const ids = Object.keys(N.ITEMS).filter((k) => N.ITEMS[k].lamp);
    const pick = (kind) => ids.find((k) => N.ITEMS[k].lamp.kind === kind);
    const kinds = ['ceil', 'wall', 'floor', 'out'].map((k) => pick(k)).filter(Boolean);
    kinds.forEach((cat, i) => p.items.push({ id: 'lmp' + i, level: r.level, cat, x: Math.round(r.pts[0][0] + 100 + i * 60), y: Math.round(r.pts[0][1] + 100), rot: 0 }));
    p._rev++; A.commit();
    const V = A.v3; if (!V || !V._collectLamps) return { skip: true };
    V._collectLamps();
    const mine = V.lamps.filter((l) => l.color);
    return { n: mine.length, want: kinds.length, kinds: mine.map((l) => l.kind + ':' + l.power + ':' + l.color), badColor: mine.some((l) => !/^#[0-9a-f]{6}$/i.test(l.color)) };
  });
  if (!lp.skip) ok(lp.n >= lp.want && lp.want >= 3 && !lp.badColor, `3D scena surenka šviestuvus (${lp.n}): ${(lp.kinds || []).join(', ')}`);

  // 6. Vartotojui matomi tekstai: be vidinio žargono
  await pg.evaluate(() => { const A = N.App; if (A && A.plan) { A.plan.toolOpt.cat = 'ik-sofa-skand'; } });
  const txt = await pg.evaluate(() => {
    const c = N.ITEMS['ik-sofa-skand'], o = { cat: 'ik-sofa-skand', id: 'x', level: 0, x: 0, y: 0, rot: 0 };
    const h = (N.CatUI && N.CatUI.itemExtra ? N.CatUI.itemExtra(N.App || { plan: { toolOpt: {} } }, o, c) : '') + (N.KAT.itemBlock ? N.KAT.itemBlock(o, c) : '');
    return h.replace(/<[^>]+>/g, ' ');
  });
  ok(!/ELE-\d|BAL-\d|rev \d+|bendrinė pozicija|Kainų lentelė|KAT-/.test(txt), `skydelio tekste nėra vidinio žargono: „${txt.replace(/\s+/g, ' ').trim().slice(0, 140)}“`);

  ok(errs.length === 0, 'konsolėje klaidų nėra' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails.length ? `INTERJERAS KATALOGAS: KRITO ${fails.length}` : 'INTERJERAS KATALOGAS: OK');
  process.exit(fails.length ? 1 : 0);
});
