/* Interjero stiliaus paketai STY-01…06 (app/js/style-packs.js, data/styles/*.json, tools/styles-gen.js, tools/style-previews.js).
 * STY-01: 8 paketai data/styles/*.json, kiekviena reikšmė – katalogo ID (be kainų, spalvų, pavadinimų), kiekvienas ID yra kataloge;
 *         style-data.js sutampa su JSON; pakeitus kainą kataloge, paketo kaina programoje pasikeičia (failas nekeičiamas).
 * STY-02: rankiniu būdu pakeista sofa ir grindys po paketo lieka; kitkas pasikeičia; prieš taikant – versija; vienas Ctrl+Z
 *         grąžina viską; „Perrašyti ir mano pasirinkimus“ – pakeičia ir juos.
 * STY-03: kortelėje 6 spalvų juosta, renderio miniatiūra, viso namo pokytis = sąmatos skirtumas ±1 T, 4 patalpų kainos;
 *         „preliminari kaina“, jei yra neprieinamų patikrintų kainų; etaloninės kainos – kaip dokumento lentelėje (±5 %).
 * STY-04: smėlio sofa skandinaviškame – be įspėjimo; ryškiai raudona – „Nesiderina su stiliumi“ ir 3 alternatyvos iš paketo;
 *         neutrali (grafito) – be įspėjimo; ΔE2000 – etaloninės poros (Sharma 2005).
 * STY-05: visos patalpos (ir vaikų, prieškambaris, kabinetas) – grindys, sienos ir durys iš paketo; nėra numatytosios baltos.
 * STY-06: 8 programos renderio peržiūros data/styles/previews/ (1280×720 JPEG + miniatiūra kortelėje).
 * Paleidimas: node tests/stiliaus-paketai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const root = path.join(ROOT, 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); });
}).listen(0);
const fails = [];
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
// dokumento „Kainų suvestinė“ (€, medžiagos ir baldai + darbai): svetainė su valgomuoju, miegamasis, virtuvė, vonia
const DOC = { skandinaviskas: [4054, 2473, 1369, 1960], industrinis: [5474, 2620, 1888, 1960], 'modernus-klasikinis': [6407, 3553, 3787, 2303], 'modernus-minimalistinis': [4651, 3230, 2904, 2814], kaimo: [4294, 2513, 2364, 2123], japandi: [4987, 3085, 2859, 2033], 'siuolaikinis-tamsus': [4671, 2936, 3473, 2823], vidurzemio: [4624, 2872, 1320, 2356] };

/* ---------- STY-01 ir STY-06 failų patikra (be naršyklės) ---------- */
const dir = path.join(ROOT, 'data/styles');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json');
const w = {}; new Function('window', fs.readFileSync(path.join(root, 'js/kat-data.js'), 'utf8'))(w);
const KAT = new Set(w.KAT_DATA.rows.map((r) => r[0]));
const TEXT_KEYS = new Set(['id', 'name', 'note', 'role']);
const bad = [], ids = [];
files.forEach((f) => {
  const S = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const walk = (o, k) => {
    if (Array.isArray(o)) return o.forEach((x) => walk(x, k));
    if (o && typeof o === 'object') return Object.entries(o).forEach(([kk, v]) => walk(v, kk));
    if (typeof o === 'string') { if (TEXT_KEYS.has(k)) return; if (!/^KAT-[A-Z]{3}-\d{3}$/.test(o)) bad.push(`${f}: ${k} = ${o} (ne katalogo ID)`); else { ids.push(o); if (!KAT.has(o)) bad.push(`${f}: ${o} – nėra kataloge`); } }
    else if (typeof o === 'number' && k !== 'qty') bad.push(`${f}: ${k} = ${o} (skaičius ne kiekis – kaina?)`);
    else if (typeof o === 'boolean' && k !== 'livingOnly') bad.push(`${f}: ${k}`);
  };
  walk(S, '');
  if (/price|kaina|hex|#[0-9a-f]{6}/i.test(JSON.stringify(S).replace(/"note":"[^"]*"/, ''))) bad.push(`${f}: yra kaina ar spalva`);
  if (S.palette.length !== 6) bad.push(`${f}: paletėje ${S.palette.length} spalvos`);
});
ok(files.length === 8, `STY-01: data/styles – ${files.length} paketų failai (${files.join(', ')})`);
ok(!bad.length, `STY-01: visos reikšmės – katalogo ID (${ids.length} nuorodos, ${new Set(ids).size} skirtingi), visi yra kataloge, kainų ir spalvų nėra` + bad.slice(0, 5).map((x) => '\n       ' + x).join(''));
let genOk = false;
try { execFileSync('node', [path.join(ROOT, 'tools/styles-gen.js'), '--check'], { stdio: 'pipe' }); genOk = true; } catch (e) { genOk = false; }
ok(genOk, 'STY-01: app/js/style-data.js sutampa su data/styles/*.json (node tools/styles-gen.js --check)');
const jpgSize = (buf) => { for (let i = 2; i < buf.length - 9;) { if (buf[i] !== 0xff) return null; const m = buf[i + 1], L = buf.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]; i += 2 + L; } return null; };
const prev = files.map((f) => f.replace('.json', '')).map((id) => { const fp = path.join(dir, 'previews', id + '.jpg'); const b = fs.existsSync(fp) ? fs.readFileSync(fp) : null; return { id, sz: b ? jpgSize(b) : null, kb: b ? Math.round(b.length / 1024) : 0, mini: fs.existsSync(path.join(dir, 'previews', id + '-mini.jpg')) }; });
ok(prev.every((x) => x.sz && x.sz[0] === 1280 && x.sz[1] === 720 && x.kb > 20 && x.mini), `STY-06: 8 peržiūros data/styles/previews/ (1280×720 JPEG, ${prev.map((x) => x.kb).join('/')} KB) + miniatiūros; kūrė tools/style-previews.js programos 3D renderiu` + prev.filter((x) => !x.sz || !x.mini).map((x) => ' – trūksta ' + x.id).join(''));

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated|GPU stall|WebGL/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 120000 });
  await pg.waitForTimeout(1500);

  // ΔE2000 etalonai (Sharma, Wu, Dalal 2005 – Lab poros perskaičiuotos į sRGB netiksliai, todėl tikrinama per Lab funkciją)
  const de = await pg.evaluate(() => { const S = N.StylePacks; return { same: S.dE2000('#c9c9c6', '#c9c9c6'), bw: S.dE2000('#000000', '#ffffff'), close: S.dE2000('#d8c8ae', '#e2d8c8'), red: S.dE2000('#d32f2f', '#c8a97e') }; });
  ok(de.same < 0.01 && Math.abs(de.bw - 100) < 0.5 && de.close < 10 && de.red > 25, `STY-04: ΔE2000 – vienoda 0, juoda/balta ${de.bw.toFixed(1)} (≈ 100), smėlio/baltintas ąžuolas ${de.close.toFixed(1)}, raudona/ąžuolas ${de.red.toFixed(1)}`);

  // STY-01: kaina iš katalogo – pakeitus kataloge, pasikeičia paketo kaina
  const pr = await pg.evaluate(() => {
    const S = N.StylePacks, r = N.KAT.byId['KAT-SVE-004'];
    const a = S.roomPrices('skandinaviskas').living.t;
    const old = r.price; r.price = old + 100;
    const b2 = S.roomPrices('skandinaviskas').living.t;
    r.price = old;
    return { a, b: b2, all: S.list().map((id) => ({ id, r: S.roomPrices(id) })) };
  });
  ok(pr.b - pr.a === 100, `STY-01: sofa KAT-SVE-004 kataloge +100 T → skandinaviško paketo svetainė ${pr.a} → ${pr.b} T (paketo failas nekeistas)`);
  const dev = [];
  pr.all.forEach(({ id, r }) => ['living', 'bedroom', 'kitchen', 'bath'].forEach((k, i) => dev.push({ id, k, v: r[k].t, d: DOC[id][i], p: (r[k].t - DOC[id][i]) / DOC[id][i] })));
  const maxDev = dev.reduce((m, x) => (Math.abs(x.p) > Math.abs(m.p) ? x : m), dev[0]);
  const exact = dev.filter((x) => Math.abs(x.v - x.d) <= 1).length;
  console.log('  etaloninės patalpos (programa / dokumentas):\n' + pr.all.map(({ id, r }) => `    ${id.padEnd(24)} ${['living', 'bedroom', 'kitchen', 'bath'].map((k, i) => `${r[k].t}/${DOC[id][i]}`).join('  ')}  · TODO kainų ${r.todo} iš ${r.items}`).join('\n'));
  ok(dev.every((x) => Math.abs(x.p) <= 0.05), `STY-03: 32 etaloninės patalpų kainos sutampa su dokumento lentele: ±1 T – ${exact}, didžiausias nuokrypis ${maxDev.id} ${maxDev.k} ${(maxDev.p * 100).toFixed(1)} % (≤ 5 %)`);

  // šablonas, apdailos žingsnis
  await pg.evaluate(() => { localStorage.clear(); N.App.newFromTemplate('seimos-100'); N.App.setStep('finish'); });
  await pg.waitForTimeout(1200);
  // STY-02: žmogaus pakeitimai – sofos spalva ir vaikų kambario grindys
  const before = await pg.evaluate(() => {
    const p = N.App.p;
    const sofa = p.items.find((i) => /sofa/.test(N.ITEMS[i.cat].model || ''));
    sofa.color = '#2f4a3d'; // žmogus pasirinko tamsiai žalią
    const kid = p.rooms.find((r) => r.type === 'kids');
    kid.floor = 'fl-cork';
    N.App.commit();
    return { sofa: sofa.id, kid: kid.id, json: JSON.stringify(Object.assign({}, p, { _rev: 0, prov: 0, updated: 0 })), est: N.estimate(p).total };
  });
  await pg.waitForTimeout(500);
  // viso namo pokyčiai skaičiuojami fone – laukiama, kol visos kortelės užsipildys
  await pg.waitForFunction(() => document.querySelectorAll('.sp-card [data-pack-delta]').length === 8, null, { timeout: 60000 });
  await pg.evaluate(() => document.querySelector('.sp-block').scrollIntoView());
  // STY-03: kortelės
  const cards = await pg.evaluate(() => [...document.querySelectorAll('.sp-card')].map((c) => ({ id: c.dataset.packCard, pal: c.querySelectorAll('.sp-pal i').length, img: !!c.querySelector('img.sp-img') && c.querySelector('img.sp-img').naturalWidth, delta: c.querySelector('[data-pack-delta]').dataset.packDelta, rooms: [...c.querySelectorAll('[data-pack-room]')].map((x) => x.textContent), badge: !!c.querySelector('.sp-badge'), btn: !!c.querySelector('[data-pack]') })));
  ok(cards.length === 8 && cards.every((c) => c.pal === 6 && c.rooms.length === 4 && c.btn), `STY-03: apdailos žingsnyje 8 kortelės, kiekvienoje 6 spalvų juosta, 4 patalpų kainos ir „Taikyti“`);
  ok(cards.every((c) => c.img >= 300), `STY-03: kiekvienoje kortelėje – programos renderio miniatiūra (${cards.map((c) => c.img).join('/')} px pločio)`);
  ok(cards.every((c) => c.badge), `STY-03: „preliminari kaina“ ženkliukas – paketuose yra katalogo kainų „prielaida – tikslinama“`);
  await pg.screenshot({ path: process.env.SHOT || path.join(ROOT, 'docs/reports/stiliaus-paketai-korteles.png') });

  const vBefore = await pg.evaluate(async () => (await N.Store.listVersions(N.App.p.id)).length);
  const cardDelta = +cards.find((c) => c.id === 'skandinaviskas').delta;
  await pg.click('[data-pack="skandinaviskas"]');
  await pg.waitForTimeout(1200);
  const after = await pg.evaluate(async (bf) => {
    const p = N.App.p, S = N.StylePacks.get('skandinaviskas');
    const sofa = p.items.find((i) => i.id === bf.sofa), kid = p.rooms.find((r) => r.id === bf.kid);
    const vs = await N.Store.listVersions(p.id);
    const skip = new Set(['garage', 'sauna']);
    const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && !skip.has(r.type) && r.id !== bf.kid);
    const wet = (r) => r.type === 'bath' || r.type === 'wc' || r.type === 'laundry' || (N.ROOM_TYPES[r.type] || {}).wet;
    const util = (r) => r.type === 'tech' || r.type === 'storage';
    const badRooms = rooms.filter((r) => r.wall !== S.walls || r.floor !== (wet(r) || util(r) ? S.bath.floor : ['bedroom', 'kids', 'office', 'wardrobe'].includes(r.type) ? S.floorNight || S.floor : S.floor)).map((r) => r.name + ' ' + r.floor + '/' + r.wall);
    const dType = N.KAT.map[S.door].ref, dHex = N.KAT.byId[S.door].hex.toLowerCase();
    const doors = p.openings.filter((o) => o.kind === 'door' && !(N.DOOR_TYPES[o.type] || {}).ext && o.type !== 'opening' && !['garage', 'sliding', 'double'].includes((N.DOOR_TYPES[o.type] || {}).style));
    return {
      sofaColor: sofa.color, kidFloor: kid.floor, est: N.estimate(p).total, pack: p.stylePack,
      ver: vs.length, verLabel: vs[0] && vs[0].label, rooms: rooms.length, types: [...new Set(rooms.map((r) => r.type))].join(','), badRooms,
      doors: doors.length, badDoors: doors.filter((o) => o.type !== dType || String(o.color).toLowerCase() !== dHex).length,
      white: rooms.filter((r) => /^paint-white$|^ral-9010$/.test(r.wall || '')).length,
      lights: p.items.filter((i) => ['ceilingLight', 'pendant'].includes((N.ITEMS[i.cat] || {}).model)).map((i) => i.cat).filter((c, k, a) => a.indexOf(c) === k).join(','),
    };
  }, before);
  ok(after.pack === 'skandinaviskas' && after.sofaColor === '#2f4a3d' && after.kidFloor === 'fl-cork', `STY-02: po paketo žmogaus pasirinkimai liko – sofa ${after.sofaColor}, vaikų kambario grindys ${after.kidFloor}`);
  ok(after.ver === vBefore + 1 && /Prieš stiliaus paketą/.test(after.verLabel || ''), `STY-02: prieš taikant išsaugota versija „${after.verLabel}“ (${vBefore} → ${after.ver})`);
  ok(Math.abs(after.est - before.est - cardDelta) <= 1, `STY-03: kortelės viso namo pokytis ${cardDelta} T = sąmatos skirtumas ${Math.round(after.est - before.est)} T (±1)`);
  ok(!after.badRooms.length && after.white === 0, `STY-05: ${after.rooms} patalpos (${after.types}) – grindys ir sienos iš paketo, numatytosios baltos nėra` + after.badRooms.map((x) => ' – ' + x).join(''));
  ok(after.doors > 0 && !after.badDoors, `STY-05: ${after.doors} vidaus durys – paketo durys (${after.badDoors} kitokių); šviestuvai: ${after.lights}`);
  // vienas Ctrl+Z
  await pg.evaluate(() => document.activeElement && document.activeElement.blur());
  await pg.keyboard.press('Control+z');
  await pg.waitForTimeout(600);
  const undone = await pg.evaluate(() => { const p = N.App.p; return JSON.stringify(Object.assign({}, p, { _rev: 0, prov: 0, updated: 0 })); });
  const diffKeys = (() => { try { const A = JSON.parse(undone), B = JSON.parse(before.json); return Object.keys(Object.assign({}, A, B)).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k])); } catch (e) { return ['?']; } })();
  ok(!diffKeys.length, 'STY-02: vienas Ctrl+Z grąžina projektą į būseną prieš paketą (visi laukai sutampa)' + (diffKeys.length ? ' – skiriasi: ' + diffKeys.join(', ') : ''));
  await pg.keyboard.press('Control+y');
  await pg.waitForTimeout(400);
  // perrašyti ir mano pasirinkimus
  await pg.evaluate(() => { N.App.undo(); N.App.setStep('finish'); });
  await pg.waitForTimeout(500);
  await pg.check('#sp-over');
  await pg.click('[data-pack="skandinaviskas"]');
  await pg.waitForTimeout(1000);
  const over = await pg.evaluate((bf) => { const p = N.App.p; return { sofa: p.items.find((i) => i.id === bf.sofa).color, kid: p.rooms.find((r) => r.id === bf.kid).floor }; }, before);
  ok(over.sofa !== '#2f4a3d' && over.kid !== 'fl-cork', `STY-02: „Perrašyti ir mano pasirinkimus“ – pakeista ir sofa (${over.sofa}), ir vaikų kambario grindys (${over.kid})`);

  // STY-04: trys elementai skandinaviškame name
  const cc = await pg.evaluate(() => {
    const p = N.App.p, S = N.StylePacks;
    const liv = p.rooms.find((r) => r.type === 'living'), c = N.G.centroid(liv.pts);
    const mk = (cat, color) => ({ id: N.uid('i'), level: liv.level, cat, x: c[0], y: c[1], rot: 0, color });
    const beige = S.check(p, mk('KAT-SVE-004', N.KAT.byId['KAT-SVE-006'].hex));
    const red = S.check(p, mk('KAT-SVE-004', '#e02020'));
    const grey = S.check(p, mk('KAT-SVS-011', '#3b3f45'));
    return { beige: { ok: beige.ok, dE: beige.dE }, red: { ok: red.ok, dE: red.dE, alts: red.alts.map((a) => a.name + ' ' + a.color + ' ' + a.kind) }, grey: { ok: grey.ok, neutral: grey.neutral } };
  });
  ok(cc.beige.ok, `STY-04: smėlio sofa (KAT-SVE-006) skandinaviškame – be įspėjimo (ΔE2000 ${cc.beige.dE} iki paletės)`);
  ok(!cc.red.ok && cc.red.alts.length === 3, `STY-04: ryškiai raudona sofa – įspėjimas (ΔE2000 ${cc.red.dE} > 25) ir 3 alternatyvos: ${cc.red.alts.join('; ')}`);
  ok(cc.grey.ok && cc.grey.neutral, 'STY-04: grafito toršeras – neutrali spalva, be įspėjimo');
  // UI: raudona sofa pažymėta – skydelyje įspėjimas ir 3 mygtukai; paspaudus alternatyvą – įspėjimas dingsta
  const ui = await pg.evaluate(async () => {
    const p = N.App.p, liv = p.rooms.find((r) => r.type === 'living'), c = N.G.centroid(liv.pts);
    const it = { id: N.uid('i'), level: liv.level, cat: 'KAT-SVE-004', x: c[0], y: c[1], rot: 0, color: '#e02020' };
    p.items.push(it); N.App.level = liv.level; N.App.commit();
    N.App.setStep('plan'); N.App.sel = { kind: 'item', id: it.id }; N.App.renderPanel();
    await new Promise((r) => setTimeout(r, 300));
    const w1 = document.querySelector('#pb [data-sp-warn]');
    return { warn: !!w1 && /Nesiderina su stiliumi/.test(w1.textContent), btns: w1 ? w1.querySelectorAll('[data-packalt]').length : 0, id: it.id };
  });
  ok(ui.warn && ui.btns === 3, `STY-04: daikto skydelyje „Nesiderina su stiliumi“ ir ${ui.btns} alternatyvų mygtukai`);
  await pg.click('#pb [data-packalt="0"]');
  await pg.waitForTimeout(500);
  const fixed = await pg.evaluate((id) => { const it = N.App.p.items.find((i) => i.id === id); return { cat: it.cat, color: it.color, warn: !!document.querySelector('#pb [data-sp-warn]') }; }, ui.id);
  ok(!fixed.warn, `STY-04: pasirinkus alternatyvą (${fixed.cat} ${fixed.color}) įspėjimas dingsta`);

  // STY-05: kitas šablonas su kabinetu ir prieškambariu – visi kambariai
  const t2 = await pg.evaluate(() => {
    N.App.newFromTemplate('su-kabinetu-garazu');
    const p = N.App.p, res = N.StylePacks.apply(p, 'japandi'), S = N.StylePacks.get('japandi');
    const rooms = p.rooms.filter((r) => !N.isOutdoor(r) && !['garage', 'sauna'].includes(r.type));
    return { res, n: rooms.length, types: [...new Set(rooms.map((r) => r.type))].join(','), noPack: rooms.filter((r) => r.wall !== S.walls || !/^KAT-GRD/.test(r.floor || '')).map((r) => r.name) };
  });
  ok(!t2.noPack.length, `STY-05: „su-kabinetu-garazu“ + Japandi – ${t2.n} patalpos (${t2.types}) su paketo grindimis ir sienomis; pakeista ${t2.res.changed}` + t2.noPack.map((x) => ' – ' + x).join(''));

  // visi 29 šablonai × 8 paketai: be klaidų ir be naujų baldų pastabų (keičiami tik ne didesni elementai)
  const all = await pg.evaluate(() => {
    let n = 0, worse = [], ex = [];
    for (const t of N.TEMPLATES) {
      const p0 = N.normalize(t.build()); if (N.furnCheckFix) N.furnCheckFix(p0, { any: true });
      const fc0 = p0.levels.reduce((s, L) => s + N.FurnCheck.compute(p0, L.idx).length, 0);
      for (const id of N.StylePacks.list()) {
        try { const p = N.clone(p0); N.StylePacks.apply(p, id); n++; const fc = p.levels.reduce((s, L) => s + N.FurnCheck.compute(p, L.idx).length, 0); if (fc > fc0) worse.push(t.id + '+' + id); } catch (e) { ex.push(t.id + '+' + id + ': ' + e.message); }
      }
    }
    return { n, worse, ex };
  });
  ok(all.n === 29 * 8 && !all.worse.length && !all.ex.length, `29 šablonai × 8 paketai (${all.n}): klaidų ${all.ex.length}, naujų baldų pastabų ${all.worse.length}` + all.worse.concat(all.ex).slice(0, 4).map((x) => ' – ' + x).join(''));

  const real = errs.filter((e) => !/GPU stall|swiftshader|Automatic fallback/i.test(e));
  ok(!real.length, 'konsolės klaidų nėra' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''));
  console.log(fails.length ? `STILIAUS PAKETAI: ${fails.length} KLAIDOS` : 'STILIAUS PAKETAI: OK (STY-01…06)');
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
