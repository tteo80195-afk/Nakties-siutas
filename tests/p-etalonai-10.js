// E13 (P, KELIONE pradžia): 10 etaloninių namų – kiek % konfigūratorius gali atkurti (paprastus ≥ 95 %, retesnius ≥ 90 %; planas svarbiau už dekorą).
// Projektai: data/etalonai-10/<nr>-<vardas>.json (sukuria tools/etalonai-10.js), šaltinių faktai: data/etalonai-10/saltiniai.json,
// užfiksuoti procentai (regresijos apsauga): data/etalonai-10/fiksuota.json.
// Tikrinama kiekvienam namui: įsikelia į programą be pageerror / console klaidų, normalize be NaN, kambariai tarp 2 ir 150 m² (garažas ≤ 250),
// sklype, viršutinių aukštų kambariai virš apatinio pėdsako; apskaičiuotas atitikimo % ≥ užfiksuotam (formulė – docs/reports/etalonai-10.md).
// Matas skaičiuojamas iš programos rezultatų (N.Core.areas, N.RoofGeo.model, N.levelGeom), ne iš įvesties.
// E13b: tuštuma / neįrengta pastogė (type void / attic) – įskaitomos į stogo dengimą (X5), bet ne į plotus, kambarių skaičių ir lygius.
// Paleidimas: node tests/etalonai-10.js → node tests/p-etalonai-10.js [--write] (--write – įrašo naujus % į fiksuota.json ir docs/reports/etalonai-10.json)
// Paskutinė eilutė „ETALONAI-10: OK n/n“.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const DIR = path.join(__dirname, '..', 'data', 'etalonai-10');
const WRITE = process.argv.includes('--write');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra ? ' – ' + String(extra).slice(0, 400) : '')); };

/* Matas (naršyklėje). f(santykinė paklaida) = max(0, 1 − 2·|e|). Svoriai: planas 70 (G 10, R 25, T 10, A 10, S 5, Y 10), dekoras 30 (stogo tipas 12,
   nuolydis 6, kalvio aukštis 6, langai 6, stogas dengia pastatą 6 – dekoro dalis normuojama į 30). Nežinomi šaltinio dydžiai praleidžiami, svoriai normuojami. */
function score(src) {
  const p = N.App.p, A = N.Core.areas(p), G = N.G;
  const f = (v, v0) => (v0 > 0 && isFinite(v) ? Math.max(0, 1 - 2 * Math.abs(v - v0) / v0) : 0);
  // E13b: tuštuma ir neįrengta pastogė (p-erdves.js) – ne patalpos: neįeina į plotus, kambarių skaičių ir lygius, bet įeina į stogo dengimą (X5)
  const space = (r) => r.type === 'void' || r.type === 'attic';
  const indoorAll = p.rooms.filter((r) => !N.isOutdoor(r) && r.pts.length >= 3), indoor = indoorAll.filter((r) => !space(r));
  const isGar = (r) => !!(N.ROOM_TYPES[r.type] || {}).garage;
  const ra = (r) => N.Core.areas.roomArea(p, r);
  const parts = {}, notes = [];
  // G – gabaritai
  { const rs = indoor.filter((r) => !(src.gabNoGarage && isGar(r)));
    const bb = G.bbox([].concat(...rs.map((r) => r.pts))), t = (p.settings.extWall || 40) / 100;
    const W = bb.w / 100 + t, D = bb.h / 100 + t;
    if (src.area) parts.G = { w: 10, s: f(A.footprint, src.area), v: 'užstatymas ' + A.footprint.toFixed(1) + ' / ' + src.area + ' m²' };
    else {
      const a = [W, D].sort((x, y) => y - x), b = [src.w, src.d].sort((x, y) => y - x);
      const s = src.dOnly ? f(Math.min(W, D), Math.min(src.w, src.d)) : (f(a[0], b[0]) + f(a[1], b[1])) / 2;
      parts.G = { w: 10, s, v: W.toFixed(2) + '×' + D.toFixed(2) + ' / ' + src.w.toFixed(2) + '×' + src.d.toFixed(2) + ' m' + (src.dOnly ? ' (lyginamas plotis)' : '') };
    } }
  // R – kambarių plotai (tikslūs – kiekvienas kambarys; kitaip – aukštų plotai)
  const lvNaud = (li) => indoor.filter((r) => r.level === li && !isGar(r)).reduce((m, r) => m + ra(r), 0);
  if (src.roomsExact) {
    const per = src.rooms.map(([lv, nm, ty, a0]) => { const r = indoor.find((q) => q.level === lv && q.name === nm); const a = r ? ra(r) : 0; return { nm: lv + ':' + nm, a: +a.toFixed(2), a0, s: f(a, a0) }; });
    parts.R = { w: 25, s: per.reduce((m, x) => m + x.s, 0) / per.length, v: per.filter((x) => x.s < 0.9).map((x) => x.nm + ' ' + x.a + '/' + x.a0).join(', ') || 'visi ±5 %', per };
  } else if (src.perLevel) {
    const ks = Object.keys(src.perLevel), per = ks.map((k) => ({ k, a: lvNaud(+k), a0: src.perLevel[k] }));
    parts.R = { w: 25, s: per.reduce((m, x) => m + f(x.a, x.a0), 0) / per.length, v: 'aukštų plotai ' + per.map((x) => x.k + ': ' + x.a.toFixed(1) + '/' + x.a0.toFixed(1)).join(', ') };
  } else parts.R = { w: 25, s: f(src.naudLevels ? src.naudLevels.reduce((m, li) => m + lvNaud(li), 0) : A.naud, src.naud), v: 'kambarių plotų šaltinis nepateikia – lyginamas bendras plotas' };
  // T – kambarių skaičius ir tipai
  { const CL = { kids: 'bedroom', hall: 'corridor', wardrobe: 'storage' }, cl = (t) => CL[t] || t;
    // kai šaltinis kambarių plotų nepateikia – lyginami tik pagrindiniai kambariai (be koridorių, sandėliukų, techninių – jų sąrašo aprašymai neturi)
    const AUX = { corridor: 1, storage: 1, tech: 1, laundry: 1 }, main = (t) => src.roomsExact || !AUX[t];
    const src0 = src.rooms.map((x) => cl(src.roomsExact ? x[2] : x[1])).filter(main), have = indoor.map((r) => cl(r.type)).filter(main);
    const pool = have.slice(); let m = 0; src0.forEach((t) => { const i = pool.indexOf(t); if (i >= 0) { m++; pool.splice(i, 1); } });
    const sc = Math.max(0, 1 - Math.abs(have.length - src0.length) / src0.length);
    parts.T = { w: 10, s: (sc + m / src0.length) / 2, v: 'kambarių ' + have.length + '/' + src0.length + ', tipai sutampa ' + m + '/' + src0.length }; }
  // A – aukštai / lygiai
  { const lv = [...new Set(indoor.map((r) => r.level))].length;
    parts.A = { w: 10, s: Math.max(0, 1 - Math.abs(lv - src.levels) / src.levels), v: 'lygių ' + lv + '/' + src.levels }; }
  // S – naudingas plotas
  const naud = src.naudLevels ? src.naudLevels.reduce((m, li) => m + lvNaud(li), 0) : A.naud;
  parts.S = { w: 5, s: f(naud, src.naud), v: 'naudingas ' + naud.toFixed(1) + ' / ' + src.naud.toFixed(1) + ' m²' };
  // Y – ypatybės
  const lvls = [...new Set(indoor.map((r) => r.level))].sort((a, b) => a - b), top = lvls[lvls.length - 1];
  const garA = indoor.filter(isGar).reduce((m, r) => m + ra(r), 0);
  const garDoor = (li) => N.levelGeom(p, li).openings.some((x) => x.o.kind === 'door' && /^garage/.test(x.o.type || ''));
  const att = (p.exterior && p.exterior.attach) || [];
  const terA = p.rooms.filter((r) => r.type === 'terrace').reduce((m, r) => m + G.absArea(r.pts) / 1e4, 0);
  const FT = {
    garazas: () => f(garA, src.garage),
    garazas_apacioje: () => (indoor.some((r) => isGar(r) && r.level === lvls[0]) && garDoor(lvls[0]) ? 1 : 0),
    rusys: () => (lvls[0] < 0 ? 1 : 0),
    mansarda: () => ((N.getLevel(p, top) || {}).knee != null ? 1 : 0),
    balkonas: () => (att.some((a) => a.kind === 'balcony') ? 1 : 0),
    nuovaza: () => ((p.ramps || []).length ? 1 : 0),
    nuovaza_vidine: () => ((p.ramps || []).some((r) => r.inside) ? 1 : 0),
    slaptas: () => (p.rooms.some((r) => r.secret && r.secretKind === 'bookcase') ? 1 : 0),
    antresole: () => (p.rooms.some((r) => r.type === 'void' || r.void) ? 1 : 0),
    stogo_terasa: () => (p.roof.type === 'terrace' ? 1 : 0),
    zalias_stogas: () => (p.roof.type === 'green' || p.roof.cover === 'roof-green' || (p.roofs || []).some((q) => q.finish === 'green') ? 1 : 0),
    sraigtiniai: () => (p.items.some((i) => i.cat === 'stairs-spiral') ? 1 : 0),
    sraigtiniai_lauke: () => (p.items.some((i) => i.cat === 'stairs-spiral' && i.outside) ? 1 : 0),
    stogo_laiptai: () => (p.roof.type === 'terrace' && p.items.some((i) => /^stairs/.test(i.cat) && i.level === top) ? 1 : 0),
    slaitas_walkout: () => (p.site && p.site.slope && p.site.slope !== 'flat' && p.site.walkout ? 1 : 0),
    '3_lygiai': () => (lvls.length >= 3 ? 1 : 0),
    keli_stogai: () => ((p.roofs || []).length ? 1 : 0),
    lukarnos: () => ((p.roof.windows || []).some((w) => /^dormer/.test(w.preset || '')) ? 1 : 0),
    pastoge_kambarys: () => (top >= 1 && indoor.some((r) => r.level === top) ? 1 : 0),
    aukstos_lubos: () => (p.rooms.some((r) => +r.ceilH > 0) ? 1 : 0),
    terasa: () => f(terA, src.terrace),
  };
  const fy = (src.features || []).map((k) => ({ k, s: FT[k] ? FT[k]() : 0 }));
  if (fy.length) parts.Y = { w: 10, s: fy.reduce((m, x) => m + x.s, 0) / fy.length, v: fy.map((x) => x.k + ' ' + Math.round(x.s * 100) + ' %').join(', '), per: fy };
  // Dekoras: stogas, nuolydis, kalvis, langai
  const RT = N.ROOF_TYPES[p.roof.type] || {};
  { const ok = src.roof.types.includes(p.roof.type), cls = src.roof.types.some((t) => !!(N.ROOF_TYPES[t] || {}).flat === !!RT.flat);
    parts.X1 = { w: 12, s: ok ? 1 : cls ? 0.5 : 0, v: 'stogas ' + p.roof.type + ' / ' + src.roof.types.join('|') }; }
  if (src.roof.pitch != null) parts.X2 = { w: 6, s: RT.flat ? (src.roof.pitch < 5 ? 1 : 0) : f(+p.roof.pitch, src.roof.pitch), v: 'nuolydis ' + p.roof.pitch + '° / ' + src.roof.pitch + '°' };
  let ridge = null;
  try {
    let z = -Infinity; const m = N.RoofGeo.model(p);
    const scan = (pts) => (pts || []).forEach((q) => { if (q && q.length >= 3 && isFinite(q[2])) z = Math.max(z, q[2]); });
    (m.roofs || []).forEach((r) => { (r.faces || []).forEach((fc) => scan(fc.pts)); (r.slabs || []).forEach((s) => { if (isFinite(s.z)) z = Math.max(z, s.z + (s.thick || 0)); }); (r.parapets || []).forEach((s) => { if (isFinite(s.z1)) z = Math.max(z, s.z1); }); });
    // kalvio aukštis nuo žemės (lygus sklypas −45 cm); src.ridgeFrom 'low' – nuo žemiausio lygio grindų (kiemo pusė šlaite)
    const lv0 = Math.min(...p.rooms.map((r) => r.level));
    if (isFinite(z)) ridge = (src.ridgeFrom === 'low' ? z - N.levelZ(p, lv0) : z + 45) / 100;
  } catch (e) { notes.push('kalvis: ' + e.message); }
  if (src.ridge) parts.X3 = { w: 6, s: ridge ? f(ridge, src.ridge) : 0, v: 'kalvis ' + (ridge ? ridge.toFixed(2) : '?') + ' / ' + src.ridge.toFixed(2) + ' m' };
  { const hab = indoor.filter((r) => ['living', 'dining', 'kitchen', 'bedroom', 'kids', 'office', 'room'].includes(r.type));
    const rw = p.roof.windows || [];
    const has = (r) => N.levelGeom(p, r.level).openings.some((x) => x.o.kind === 'window' && x.wall && (x.wall.rooms || []).includes(r.id)) || rw.some((w) => { const b = G.bbox(r.pts); return w.x >= b.x0 - 50 && w.x <= b.x1 + 50 && w.y >= b.y0 - 300 && w.y <= b.y1 + 300; });
    const n = hab.filter(has).length; parts.X4 = { w: 6, s: hab.length ? n / hab.length : 1, v: 'langai ' + n + '/' + hab.length + ' gyv. kamb.' }; }
  // X5 – stogas dengia visą pastatą: patalpa be patalpos virš jos turi būti po stogo paviršiumi ar plokščio stogo plokšte (RoofGeo.model)
  try {
    const m = N.RoofGeo.model(p), polys = [];
    (m.roofs || []).forEach((r) => { (r.faces || []).forEach((fc) => polys.push(fc.pts.map((q) => [q[0], q[1]]))); (r.slabs || []).forEach((sl) => polys.push(sl.pts.map((q) => [q[0], q[1]]))); });
    let tot = 0, cov = 0; const un = [];
    indoorAll.forEach((r) => {
      const a = G.absArea(r.pts), c = G.centroid(r.pts); tot += a;
      const pts = [c, [c[0] + 3, c[1] + 7], [c[0] - 3, c[1] - 7]]; // ne tik centras – jis gali būti tiksliai ant kalvio
      const above = indoorAll.some((q) => q.level === r.level + 1 && G.inPoly(c, q.pts));
      if (above || pts.some((t) => polys.some((P) => P.length >= 3 && G.inPoly(t, P)))) cov += a; else un.push(r.name);
    });
    parts.X5 = { w: 6, s: tot ? cov / tot : 1, v: 'po stogu ' + Math.round((100 * cov) / (tot || 1)) + ' % patalpų' + (un.length ? ' (be stogo: ' + un.slice(0, 4).join(', ') + (un.length > 4 ? '…' : '') + ')' : '') };
  } catch (e) { notes.push('stogo dengimas: ' + e.message); }
  const sum = (ks) => { let w = 0, s = 0; ks.forEach((k) => { if (parts[k]) { w += parts[k].w; s += parts[k].w * parts[k].s; } }); return { w, s }; };
  const P = sum(['G', 'R', 'T', 'A', 'S', 'Y']), D = sum(['X1', 'X2', 'X3', 'X4', 'X5']);
  const pct = (70 * P.s / P.w + 30 * D.s / D.w);
  return { pct: Math.round(pct * 10) / 10, plan: Math.round(1000 * P.s / P.w) / 10, dekor: Math.round(1000 * D.s / D.w) / 10, parts, ridge, notes };
}

(async () => {
  const src = JSON.parse(fs.readFileSync(path.join(DIR, 'saltiniai.json'), 'utf8'));
  const fixF = path.join(DIR, 'fiksuota.json');
  const fix = fs.existsSync(fixF) ? JSON.parse(fs.readFileSync(fixF, 'utf8')) : {};
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/GPU stall|GL Driver|WebGL|404|Failed to load resource/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
  await pg.reload(); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES, null, { timeout: 60000 });
  await pg.addScriptTag({ content: 'window.__etScore = ' + score.toString() });
  const rep = [];
  for (const s of src) {
    const json = JSON.parse(fs.readFileSync(path.join(DIR, s.failas), 'utf8'));
    const e0 = errs.length;
    const r = await pg.evaluate(({ json, s }) => {
      const p = N.normalize(JSON.parse(JSON.stringify(json)));
      let nan = []; const walk = (o, k) => { if (typeof o === 'number' && !isFinite(o)) nan.push(k); else if (o && typeof o === 'object') for (const q in o) if (q[0] !== '_') walk(o[q], k + '.' + q); };
      walk(p, 'p');
      N.App.setProject(p, true);
      const P = N.App.p, G = N.G, bad = [];
      const S = P.site, inSite = (q) => q[0] >= S.x && q[0] <= S.x + S.w && q[1] >= S.y && q[1] <= S.y + S.d;
      P.rooms.forEach((r) => {
        const a = G.absArea(r.pts) / 1e4, gar = (N.ROOM_TYPES[r.type] || {}).garage;
        if (!N.isOutdoor(r) && (a < 2 || a > (gar ? 250 : 150))) bad.push(r.name + ' ' + a.toFixed(1) + ' m²');
        if (!r.pts.every(inSite)) bad.push(r.name + ' už sklypo');
        if (r.level >= 1 && !N.isOutdoor(r)) { // viršutinių aukštų kambarys virš apatinio pėdsako (tikrinami šiek tiek įtraukti kampai)
          const c = G.centroid(r.pts), below = P.rooms.filter((q) => q.level === r.level - 1 && !N.isOutdoor(q));
          const ok = r.pts.every((v) => { const q = [v[0] + Math.sign(c[0] - v[0]) * 5, v[1] + Math.sign(c[1] - v[1]) * 5]; return below.some((b) => G.inPoly(q, b.pts)); });
          if (!ok) bad.push(r.name + ' ne virš apatinio aukšto');
        }
      });
      // 3D ir sąmata turi susiskaičiuoti
      let est = null; try { est = N.estimate(P).total; } catch (e) { bad.push('sąmata: ' + e.message); }
      try { N.Core.derive(P).cost; } catch (e) { bad.push('derive: ' + e.message); }
      return { nan, bad, est, sc: window.__etScore(s) };
    }, { json, s });
    await pg.waitForTimeout(400);
    const e = errs.slice(e0);
    chk(!e.length, s.nr + ' ' + s.vardas + ': įsikelia be klaidų', e.join(' | '));
    chk(!r.nan.length, s.nr + ': normalize be NaN', r.nan.slice(0, 5).join(', '));
    chk(!r.bad.length, s.nr + ': ribos (2–150 m², garažas ≤ 250, sklype, virš apatinio aukšto), sąmata', r.bad.join('; '));
    const want = fix[s.id];
    chk(WRITE || (want != null && r.sc.pct >= want - 0.05), s.nr + ': atitikimas ' + r.sc.pct + ' % (planas ' + r.sc.plan + ', dekoras ' + r.sc.dekor + '; užfiksuota ' + (want != null ? want : '–') + ', tikslas ' + s.tikslas + ')');
    rep.push({ nr: s.nr, id: s.id, vardas: s.vardas, tipas: s.tipas, tikslas: s.tikslas, pct: r.sc.pct, plan: r.sc.plan, dekor: r.sc.dekor, ridge: r.sc.ridge, parts: r.sc.parts, api: s.api });
  }
  for (const x of rep) console.log('  ' + x.nr + ' ' + x.id + ' ' + x.pct + ' % | ' + Object.entries(x.parts).map(([k, v]) => k + ' ' + Math.round(v.s * 100) + ' (' + v.v + ')').join(' | '));
  if (WRITE) {
    const o = {}; rep.forEach((x) => (o[x.id] = x.pct));
    fs.writeFileSync(fixF, JSON.stringify(o, null, 1) + '\n');
    fs.writeFileSync(path.join(__dirname, '..', 'docs', 'reports', 'etalonai-10.json'), JSON.stringify(rep, null, 1) + '\n');
  }
  await b.close(); srv.close();
  console.log(failN ? `ETALONAI-10: KLAIDA ${failN} iš ${okN + failN}` : `ETALONAI-10: OK ${okN}/${okN}`);
  process.exit(failN ? 1 : 0);
})();
