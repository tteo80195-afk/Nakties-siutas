/* TIKSLUMAS: brėžinių (pjūvių, pamatų plano) tikslumas – regresijos testai T57, T58, T59, T60, T73.
   Tikrinami brėžinio primityvai (N.Drawings.primsFor – tas pats sąrašas eina į SVG, PDF ir DXF) ir DXF tekstas, ne paveikslai.
   Rankiniai atsakymai:
   T57 – medinė perdanga PER-02 (aukšto perdanga 30 cm): pjūvyje sluoksniai iš viršaus 2 (grindys) + 2,2 (OSB) + 22,05 (sijos su vata) + 2,5 (tašai)
         + 1,25 (GK) = 30 cm, be betono štrichavimo (conc); PER-01 – vienas g/b stačiakampis 30 cm su conc.
   T58 – ŠPP (PAM-02): plokštė 1,5 + 10 = 11,5 cm (z −11,5…0), EPS po plokšte = N.insulOf(p).floor: 30 cm → z −41,5…−11,5, 40 cm → −51,5…−11,5.
   T59 – 1 aukštas 10 × 8 m, rūsys po 6 m (x 0…600): pamatų plane 1 aukšto sienos y = 0 ir y = 800 dalijamos ties x = 600,
         pamatas po dalimi x 600…1000 (2 × 4 m) + rytinė siena 8 m + rūsio perimetras 28 m = 44 m (anksčiau 46 m: pagal vidurio tašką
         siena y = 0 praleista visa – trūko 4 m, o y = 800, kurios vidurys ant kontūro, įtraukta visa – 6 m dvigubai virš rūsio sienos).
   T60 – 10 × 10 m, PAM-03: poliai (N.Core.piles) kas 200 cm (⌈1000 / 220⌉ = 5 tarpai) – 20 vnt. Pjūvis y = 500: plokštuma polių nekerta (0 pjautų),
         už jos (y < 500) matomi 6 poliai ties x = 0, 200, …, 1000 (punktyru). Pjūvis y = 400: pjauti 2 (x = 0 ir 1000), už plokštumos dar 4.
   T73 – sklypas su nuolydžiu z = 5 − 0,1·y (3 taškai): pjūvyje išilgai y esamo žemės paviršiaus linija lygi plokštumai, projektinė – N.Terrain.ground;
         lygiame sklype – viena linija z = −45.
   Paleidimas: node tests/tikslumas-breziniai.js   (serveris listen(0)) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let ok = 0, bad = 0;
const chk = (c, m, info) => { if (c) { ok++; console.log('  ✓', m); } else { bad++; console.log('  ✗ KLAIDA:', m, info == null ? '' : JSON.stringify(info).slice(0, 1200)); } };
const near = (a, b, t = 0.06) => Math.abs(a - b) <= t;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.N && N.App && N.Drawings && N.Layers && N.Terrain && N.Core && N.Core.piles, null, { timeout: 60000 });
  await pg.evaluate(() => {
    // paprastas projektas: stačiakampės patalpos (ašimis), išorinės sienos 40 cm
    window.mk = (rooms, o = {}) => {
      const lv = [...new Set(rooms.map((r) => r[0]))].sort((a, b) => a - b).map((i) => ({ idx: i, height: i < 0 ? 250 : 280, slab: 30 }));
      const p = N.normalize({ name: 'T', levels: lv, rooms: rooms.map(([level, x0, y0, x1, y1, type], k) => ({ id: 'r' + k, level, type: type || 'living', name: 'P' + k, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] })),
        walls: [], openings: [], items: [], roof: Object.assign({ type: 'gable', pitch: 30 }, o.roof || {}), exterior: Object.assign({ foundation: 'PAM-01' }, o.exterior || {}), settings: { extWall: 40, intWall: 12 }, site: o.site || {} });
      p._rev = (p._rev || 0) + 1;
      return p;
    };
    window.sect = (p, sec) => N.Drawings.primsFor(p, 'sect', Object.assign({ name: 'A' }, sec), 100).a;
    window.bb = (e) => { const xs = e.pts.map((q) => q[0]), ys = e.pts.map((q) => q[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  });

  console.log('T57: perdangos tipas ir sluoksniai pjūvyje');
  const t57 = await pg.evaluate(() => {
    const res = {};
    for (const st of ['PER-01', 'PER-02']) {
      const p = mk([[0, 0, 0, 1000, 800], [1, 0, 0, 1000, 800]], { exterior: { slabType: st } });
      const a = sect(p, { axis: 'x', pos: 400 });
      const mid = a.filter((e) => e.t === 'pl' && e.slab && bb(e).y0 > 279 && bb(e).y1 < 311); // perdanga virš 1 a. (z 280…310)
      const outl = mid.filter((e) => e.st === 'cut').map(bb);
      const lay = mid.filter((e) => e.mat).map((e) => ({ m: e.mat, pat: e.pat || null, t: +(bb(e).y1 - bb(e).y0).toFixed(2) })).sort((x, y) => 0);
      const uniq = []; lay.forEach((l) => { if (!uniq.some((u) => u.m === l.m && u.t === l.t)) uniq.push(l); });
      const sd = N.Core.Structure.slabsD(p).find((d) => d.kind === 'mid');
      res[st] = { codes: [...new Set(mid.map((e) => e.slab))], conc: mid.some((e) => e.pat === 'conc'), outl, lay: uniq, sdCode: sd && sd.code, sdT: sd && sd.tMm,
        top: [...new Set(a.filter((e) => e.slab && bb(e).y0 > 589).map((e) => e.slab))] };
    }
    return res;
  });
  chk(t57['PER-01'].codes.join() === 'PER-01' && t57['PER-01'].conc && t57['PER-01'].outl.every((o) => near(o.y1 - o.y0, 30)), 'PER-01: tarpaukštinė perdanga – g/b 30 cm, betono štrichavimas', t57['PER-01']);
  const L2 = t57['PER-02'];
  chk(L2.sdCode === 'PER-02' && L2.codes.join() === 'PER-02' && !L2.conc, 'PER-02 (slabsD kodas PER-02): pjūvyje nėra betono štrichavimo (anksčiau – 30 cm conc)', L2);
  const want = [['floor', 2], ['wood', 2.2], ['wool', 22.05], ['air', 2.5], ['gk', 1.25]];
  chk(want.every(([m, t]) => L2.lay.some((l) => l.m === m && near(l.t, t))) && L2.lay.find((l) => l.m === 'wool').pat === 'ins' && L2.lay.find((l) => l.m === 'wood').pat === 'wood',
    'PER-02 sluoksniai 2 + 2,2 + 22,05 + 2,5 + 1,25 = 30 cm (sijos su vata – ins, OSB – wood)', L2.lay);
  chk(L2.outl.length && L2.outl.every((o) => near(o.y0, 280) && near(o.y1, 310)) && near(L2.sdT + 80, 300, 0.5), 'PER-02 kontūras z 280…310 = aukšto perdangos storis 30 cm (slabsD tMm ' + L2.sdT + ' + 80 mm grindų)', L2.outl);
  chk(L2.top.join() === 'PER-02' && t57['PER-01'].top.join() === 'PER-01', 'viršutinio aukšto lubų perdanga po šlaitiniu stogu – projekto tipas (PER-02 / PER-01)', { a: L2.top, b: t57['PER-01'].top });
  const t57f = await pg.evaluate(() => { const p = mk([[0, 0, 0, 1000, 800]], { roof: { type: 'flat' }, exterior: { slabType: 'PER-02' } }); return [...new Set(sect(p, { axis: 'x', pos: 400 }).filter((e) => e.slab).map((e) => e.slab))]; });
  chk(t57f.join() === 'PER-01', 'plokščias stogas – monolitinė g/b plokštė PER-01 ir su medine perdanga (kaip slabsD)', t57f);

  console.log('T58: ŠPP šiltinimas pjūvyje pagal N.insulOf(p).floor');
  const t58 = await pg.evaluate(() => [30, 40].map((ins) => {
    const p = mk([[0, 0, 0, 1000, 800]], { exterior: { foundation: 'PAM-02', insFloor: ins } });
    const a = sect(p, { axis: 'x', pos: 400 });
    const I = a.filter((e) => e.t === 'pl' && e.insul).map(bb), slab = a.filter((e) => e.t === 'pl' && e.pat === 'conc' && bb(e).y1 === 0 && bb(e).x1 - bb(e).x0 > 500).map(bb);
    return { ins, If: N.insulOf(p).floor, I, slab, dxfOk: /HATCH/.test(N.DXF && N.DXF.fromProject ? N.DXF.fromProject(p, { sheets: [{ kind: 'sect', arg: { axis: 'x', pos: 400, name: 'A' } }] }) || '' : 'HATCH') };
  }));
  t58.forEach((r) => {
    const field = r.I.filter((o) => near(o.y1, -11.5));
    chk(r.If === r.ins && field.length === 1 && near(field[0].y0, -11.5 - r.ins) && r.slab.length && near(r.slab[0].y0, -11.5),
      `insFloor ${r.ins} cm: plokštė z −11,5…0, EPS z ${(-11.5 - r.ins).toFixed(1)}…−11,5 (N.insulOf(p).floor = ${r.If}; anksčiau visada −50…−30)`, r);
  });
  chk(t58[0].I.every((o) => near(o.y1 - o.y0, 30)) && t58[1].I.every((o) => near(o.y1 - o.y0, 40)) && t58[0].dxfOk, 'pakeitus 30 → 40 cm keičiasi visi EPS stačiakampiai (ir po sustorintu kraštu); DXF su štrichavimu', t58.map((r) => r.I));

  console.log('T59: dalinis rūsys – pamatų plane sienos dalijamos ties rūsio kontūru');
  const t59 = await pg.evaluate(() => {
    const p = mk([[0, 0, 0, 1000, 800], [-1, 0, 0, 600, 800, 'storage']]);
    const r = N.Drawings.contentSVG(p, 'found', 0, { S: 100, pxPerCm: 0.2 });
    const strips = N.Drawings.primsFor(p, 'found', 0, 100).a.filter((e) => e.t === 'pl' && e.f === '#b9bdc3').map(bb);
    // juosta po 1 a. siena y = 0 (plane −y): x 600…1000 (± pusė storio)
    const s0 = strips.filter((o) => o.y1 > -30 && o.y0 < 30 && o.x0 > 550 && o.x1 - o.x0 > 100);
    return { len: r.info.len, n: r.info.n, s0, ground: N.levelGeom(p, 0).walls.filter((w) => w.ext).map((w) => [w.a, w.b]) };
  });
  chk(near(t59.len, 44, 0.01), `pamatų ilgis ${t59.len} m = rūsio perimetras 28 + 1 a. dalys už rūsio 4 + 4 + 8 = 44 m (anksčiau 46: pagal vidurio tašką siena y = 0 praleista visa, y = 800 įtraukta visa 10 m – vidurys ant rūsio kontūro)`, t59);
  chk(t59.s0.length === 1 && near(t59.s0[0].x0, 580, 0.5) && near(t59.s0[0].x1, 1020, 0.5), 'sienos y = 0 pamatas – tik dalis už rūsio x 600…1000 (juosta 580…1020 su pusės storio galais)', t59.s0);

  console.log('T60: poliai pjūvyje – tikras išdėstymas N.Core.piles');
  const t60 = await pg.evaluate(() => {
    const p = mk([[0, 0, 0, 1000, 1000]], { exterior: { foundation: 'PAM-03' } });
    const PL = N.Core.piles(p).list;
    const one = (pos) => {
      const a = sect(p, { axis: 'x', pos });
      const c = (k) => a.filter((e) => e.pile === k).map((e) => Math.round((bb(e).x0 + bb(e).x1) / 2)).sort((x, y) => x - y);
      return { cut: c('cut'), behind: c('behind'), conc450: a.filter((e) => e.pat === 'conc' && Math.abs(bb(e).y0 + 450) < 0.5 && !e.pile).length };
    };
    return { n: PL.length, est: (N.estimate(p).lines.find((l) => l.id === 'PAM-03') || {}).qty, y500: one(500), y400: one(400) };
  });
  chk(t60.n === 20 && t60.est === 20, `poliai: N.Core.piles ${t60.n} vnt. = sąmata ${t60.est}`, t60);
  chk(t60.y500.cut.length === 0 && t60.y500.behind.join() === '0,200,400,600,800,1000' && t60.y500.conc450 === 0, 'pjūvis y = 500: pjautų polių 0 (anksčiau 2 – po kiekviena kertama siena), už plokštumos 6 ties x = 0…1000 kas 200', t60.y500);
  chk(t60.y400.cut.join() === '0,1000' && t60.y400.behind.join() === '200,400,600,800', 'pjūvis y = 400: pjauti 2 (x = 0 ir 1000), už plokštumos 4', t60.y400);

  console.log('T73: žemės paviršius pjūvyje iš reljefo modelio');
  const t73 = await pg.evaluate(() => {
    const flat = mk([[0, 0, 0, 1000, 800]]);
    const af = sect(flat, { axis: 'y', pos: 500 }).filter((e) => e.st === 'gr' && e.L === 'PJUVIAI' && e.pts.length === 2 && e.pts[0][1] === e.pts[1][1] && e.pts[1][0] - e.pts[0][0] > 800); // žemės linija – horizontali per visą pjūvį
    const site = { points: [{ id: 'a', x: 0, y: -200, z: 25 }, { id: 'b', x: 1000, y: -200, z: 25 }, { id: 'c', x: 0, y: 1000, z: -95 }] };
    const p = mk([[0, 0, 0, 1000, 800]], { site });
    const a = sect(p, { axis: 'y', pos: 500 });
    const fr = N.Drawings.secFrame({ axis: 'y', pos: 500 });
    const pt = (h) => [h * fr.hx[0] + fr.d0 * fr.v[0], h * fr.hx[1] + fr.d0 * fr.v[1]];
    const des = a.find((e) => e.ground === 'design'), nat = a.find((e) => e.ground === 'natural');
    const natErr = nat ? Math.max(...nat.pts.map(([h, z]) => { const q = pt(h); return Math.abs(z - (5 - 0.1 * q[1])); })) : null;
    const desErr = des ? Math.max(...des.pts.map(([h, z]) => { const q = pt(h); return Math.abs(z - N.Terrain.ground(p, q[0], q[1])); })) : null;
    const zs = des ? des.pts.map((q) => q[1]) : [];
    return { flat: af.map((e) => e.pts.map((q) => q[1])), natErr, desErr, zMin: Math.min(...zs), zMax: Math.max(...zs), oldLine: a.some((e) => e.st === 'gr' && e.pts.length === 2 && e.pts.every((q) => q[1] === -45)) };
  });
  chk(t73.flat.length === 1 && t73.flat[0].every((z) => z === -45), 'lygus sklypas: žemės linija z = −45 (kaip anksčiau)', t73.flat);
  chk(t73.natErr != null && t73.natErr < 0.01, 'nuolydis: esamo paviršiaus linija = plokštuma z = 5 − 0,1·y (didž. paklaida ' + t73.natErr + ' cm)', t73);
  chk(t73.desErr != null && t73.desErr < 0.01 && t73.zMax - t73.zMin > 50 && !t73.oldLine, `projektinis paviršius = N.Terrain.ground pjūvio linijoje (z ${Math.round(t73.zMin)}…${Math.round(t73.zMax)} cm; anksčiau tiesė −45)`, t73);

  console.log('Visi šablonai: pjūviai, pamatų planas ir DXF su PER-02 / PAM-02 / PAM-03');
  const smoke = await pg.evaluate(() => {
    const bad = []; let n = 0;
    N.TEMPLATES.forEach((tp) => [['PER-02', 'PAM-02'], ['PER-02', 'PAM-03'], ['PER-01', 'PAM-01']].forEach(([st, fd]) => {
      try {
        const p = N.normalize(tp.build()); p.exterior.slabType = st; p.exterior.foundation = fd; p._rev = (p._rev || 0) + 1;
        N.Drawings.sectionsFor(p).forEach((s) => { const a = N.Drawings.primsFor(p, 'sect', s, 100).a; if (a.some((e) => e.t === 'pl' && e.pts.some((q) => !isFinite(q[0]) || !isFinite(q[1])))) bad.push(tp.id + ' ' + st + ' ' + fd + ': NaN'); });
        N.Drawings.contentSVG(p, 'found', 0, { S: 100, pxPerCm: 0.2 });
        const dxf = N.DXF.fromProject(p, { sheets: N.Drawings.sectionsFor(p).map((s) => ({ kind: 'sect', arg: s })).concat([{ kind: 'found', arg: 0 }]) });
        if (!/ENTITIES/.test(dxf || '')) bad.push(tp.id + ': tuščias DXF');
        n++;
      } catch (e) { bad.push(tp.id + ' ' + st + ' ' + fd + ': ' + e.message); }
    }));
    return { n, bad };
  });
  chk(smoke.n > 30 && !smoke.bad.length, `${smoke.n} šablonų variantų: pjūviai, pamatų planas ir DXF be klaidų ir be NaN`, smoke.bad.slice(0, 5));

  chk(!errs.length, 'be JS klaidų', errs.slice(0, 5));
  await b.close(); srv.close();
  console.log(`TIKSLUMAS BRĖŽINIAI: ${ok} ✓, ${bad} ✗`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
