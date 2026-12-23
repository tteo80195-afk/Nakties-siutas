// X / Išorė (Aruodo namų atkūrimas – stogai): susikertantys stogai L / T / U planams, keli kraigai skirtingame aukšte, keturšlaitis + dvišlaitis priestatas,
// atskiri laužtas (mansardinis) ir barnhouse stogai, plokščias su skirtingais parapetais, šlaito kampas ir karnizo iškyša skaičiais (±0,5° / ±1 cm),
// stogas dengia visą planą (be skylių), estimate turi stogo eilutes. Naudojimas: node tests/isore-aruodas-stogai.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-aruodas-stogai');
const LIB = `window.__mk = (p, s) => { p.rooms = []; p.openings = []; p.items = []; p.roofs = []; p.walls = []; p.levels = [{ idx: 0, height: 280, slab: 30 }]; if (s.upper) p.levels.push({ idx: 1, height: 270, slab: 30 });
  s.rooms.forEach((r, i) => p.rooms.push({ id: 'rm' + i, type: 'living', level: r[4] || 0, pts: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] }));
  (s.polys || []).forEach((q, i) => p.rooms.push({ id: 'pg' + i, type: q.type || 'living', level: q.level || 0, pts: q.pts }));
  delete p.roof.ridge; delete p.roof.dir; delete p.roof.edges; delete p.roof.ovRake; Object.assign(p.roof, { type: 'gable', pitch: 35, overhang: 50 }, s.roof || {});
  (s.roofs || []).forEach((q, i) => p.roofs.push(Object.assign({ id: 'rf' + i, type: 'gable', pitch: 30, overhang: 40, finish: 'membrane', parapet: 45, fall: 'auto' }, q, { rooms: q.rooms.map((k) => (typeof k === 'string' ? k : 'rm' + k)) })));
  p.exterior = p.exterior || {}; p._rev++; };`;
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'seimos-100');
  await A.pg.evaluate(LIB);
  const SC = {
    L: { rooms: [[0, 0, 1200, 500], [0, 500, 500, 1100]], roof: { type: 'gable' } },
    L2: { rooms: [[0, 0, 1200, 500], [0, 500, 500, 1100]], roof: { type: 'gable', pitch: 40 }, roofs: [{ rooms: [1], type: 'gable', pitch: 25 }] },
    T: { rooms: [[0, 0, 1400, 500], [450, 500, 950, 1100]], roof: { type: 'gable' }, roofs: [{ rooms: [1], type: 'gable', pitch: 30 }] },
    U: { rooms: [[0, 0, 1400, 450], [0, 450, 450, 1000], [950, 450, 1400, 1000]], roof: { type: 'gable' }, roofs: [{ rooms: [1], type: 'gable', pitch: 30 }, { rooms: [2], type: 'hip', pitch: 30 }] },
    HG: { rooms: [[0, 0, 1200, 800], [1200, 0, 1700, 500]], roof: { type: 'hip', pitch: 30 }, roofs: [{ rooms: [1], type: 'gable', pitch: 25 }] },
    MN: { rooms: [[0, 0, 1200, 500], [0, 500, 500, 1100]], roof: { type: 'gable', pitch: 40 }, roofs: [{ rooms: [1], type: 'mansard' }] },
    BA: { rooms: [[0, 0, 1200, 500], [0, 500, 500, 1100]], roof: { type: 'gable', pitch: 40 }, roofs: [{ rooms: [1], type: 'barn', pitch: 45 }] },
    MU: { upper: 1, rooms: [[0, 0, 1200, 500, 0], [0, 500, 500, 1100, 0], [0, 0, 1200, 500, 1]], roof: { type: 'gable', pitch: 35 }, roofs: [{ rooms: [1], type: 'mansard' }] },
    FL: { upper: 1, rooms: [[0, 0, 1000, 700, 0], [0, 700, 600, 1100, 0], [0, 0, 1000, 700, 1]], roof: { type: 'flat', pitch: 2, parapet: 60 }, roofs: [{ rooms: [1], type: 'flat', parapet: 30 }] },
    SH: { rooms: [[0, 0, 1200, 700]], roof: { type: 'shed', pitch: 12 } },
    TR: { rooms: [], polys: [{ pts: [[0, 0], [1400, 0], [1100, 700], [300, 700]] }], roof: { type: 'hip', pitch: 32 } },
    TG: { rooms: [], polys: [{ pts: [[0, 0], [1400, 0], [1100, 700], [300, 700]] }], roof: { type: 'gable', pitch: 32 } },
    RH: { rooms: [], polys: [{ pts: [[300, 0], [1300, 0], [1000, 700], [0, 700]] }], roof: { type: 'hip', pitch: 32 } },
    OC: { rooms: [], polys: [{ pts: [[400, 0], [1000, 0], [1400, 400], [1400, 1000], [1000, 1400], [400, 1400], [0, 1000], [0, 400]] }], roof: { type: 'hip', pitch: 35 } },
    TW: { rooms: [[0, 0, 1000, 600]], polys: [{ pts: [[1100, 80], [1300, 80], [1400, 300], [1300, 520], [1100, 520], [1000, 300]].map((q) => [q[0], q[1]]) }], roof: { type: 'gable', pitch: 38 }, roofs: [{ rooms: ['pg0'], type: 'hip', pitch: 50 }] },
    CN: { rooms: [[0, 0, 1000, 600]], polys: [{ pts: [[1100, 80], [1300, 80], [1400, 300], [1300, 520], [1100, 520], [1000, 300]] }], roof: { type: 'gable', pitch: 38 }, roofs: [{ rooms: ['pg0'], type: 'cone', pitch: 55 }] },
    PY: { rooms: [[0, 0, 1000, 600]], polys: [{ pts: [[400, 700], [800, 700], [1000, 900], [1000, 1200], [800, 1400], [400, 1400], [200, 1200], [200, 900]] }], roof: { type: 'gable', pitch: 38 }, roofs: [{ rooms: ['pg0'], type: 'pyramid', pitch: 40 }] },
    RS: { rooms: [[0, 0, 1000, 600], [1000, 0, 1600, 600]], roof: { type: 'flat', pitch: 2, parapet: 45 }, roofs: [{ rooms: [1], type: 'flat', parapet: 45, raise: 90 }] },
    VR: { rooms: [[0, 0, 1000, 600]], polys: [{ pts: [[1000, 100], [1400, 100], [1400, 500], [1000, 500]], type: 'terrace' }], roof: { type: 'gable', pitch: 38 }, roofs: [{ rooms: ['pg0'], type: 'shed', pitch: 15, overhang: 30 }] },
    TH: { rooms: [[0, 0, 1400, 600], [450, 600, 950, 1400]], roof: { type: 'hip', pitch: 30 } },
    TT: { rooms: [], polys: [{ pts: [[0, 0], [1200, 0], [600, 900]] }], roof: { type: 'hip', pitch: 30 } },
    T3: { rooms: [[0, 0, 1400, 500], [450, 500, 950, 1100], [450, 1100, 950, 1300]], roof: { type: 'gable' }, roofs: [{ rooms: [1], type: 'gable', pitch: 30 }, { rooms: [2], type: 'shed', pitch: 15 }] },
  };
  const res = await A.pg.evaluate((SC) => {
    const out = {}, p = N.App.p, G = N.G;
    for (const k of Object.keys(SC)) {
      window.__mk(p, SC[k]); N.Core.derive.invalidate && N.Core.derive.invalidate(p);
      const m = N.RoofGeo.model(p), top = N.topLevel(p);
      // padengimas: tinklelio taškai planuose (visų kambarių, kurių viršuje nėra aukštesnio), kuriuose nėra stogo paviršiaus
      let n = 0, miss = 0;
      const cov = (x, y) => [[0, 0], [0.7, 0.4], [-0.7, 0.4], [0.4, -0.7]].some((d) => !!N.RoofGeo.surfaceAt(m, x + d[0], y + d[1])); // kraigo / briaunos linijoje – tolerancija 1 cm
      for (const r of p.rooms) {
        const bb = G.bbox(r.pts);
        for (let x = bb.x0 + 27; x < bb.x1 - 14; x += 47) for (let y = bb.y0 + 29; y < bb.y1 - 14; y += 53) {
          if (!G.inPoly([x, y], r.pts)) continue;
          if (r.level < top && p.rooms.some((q) => q.level > r.level && G.inPoly([x, y], q.pts))) continue;
          n++; if (!cov(x, y)) miss++;
        }
      }
      const zmax = (rec) => Math.max(-1, ...((rec && rec.faces) || []).flatMap((f) => f.pts.map((q) => q[2])));
      const E = N.estimate(p);
      out[k] = { roofs: m.roofs.map((r) => ({ id: r.id, type: r.type, part: !!r.part, flat: !!r.flat, faces: (r.faces || []).length, z: Math.round(zmax(r)), yb: Math.round(r.yb), pitches: [...new Set((r.faces || []).map((f) => Math.round(f.pitch)))].sort((a, b) => a - b), parapet: r.parapet })), n, miss, roofLines: (E.lines || []).filter((l) => l.stage === 'roof' && /^STO-/.test(l.id)).map((l) => l.id).join(',') };
    }
    return out;
  }, SC);
  for (const k of Object.keys(res)) {
    const x = res[k];
    R.chk(x.n > 20 && x.miss === 0, `${k}: stogas dengia visą planą (${x.n} taškų, be stogo – ${x.miss})`, 'X');
    R.chk(/STO-0/.test(x.roofLines), `${k}: sąmatoje stogo eilutės (${x.roofLines})`, 'X');
  }
  const z = (k, id) => (res[k].roofs.find((r) => r.id === id) || {}).z;
  R.chk(res.L.roofs[0].faces >= 4 && res.L.roofs[0].pitches.join() === '35', `L: pagrindinis stogas – ${res.L.roofs[0].faces} šlaitų, nuolydis ${res.L.roofs[0].pitches}°`, 'X');
  R.chk(res.L2.roofs.length === 2 && z('L2', 'rf0') < z('L2', 'main'), `L + dvišlaitis priestatas: kraigai skirtinguose aukščiuose (priestato ${z('L2', 'rf0')} < pagr. ${z('L2', 'main')} cm)`, 'X');
  R.chk(res.T.roofs.length === 2 && z('T', 'rf0') < z('T', 'main'), `T: skersinis stogas žemesnis (${z('T', 'rf0')} < ${z('T', 'main')} cm)`, 'X');
  R.chk(res.U.roofs.length === 3 && res.U.roofs.find((r) => r.id === 'rf1').type === 'hip', 'U: trys stogai, vienas keturšlaitis', 'X');
  R.chk(res.HG.roofs[0].type === 'hip' && res.HG.roofs[1].type === 'gable' && z('HG', 'rf0') < z('HG', 'main'), 'keturšlaitis + priestato dvišlaitis žemesnis', 'X');
  for (const k of ['TR', 'TG', 'RH', 'OC', 'TT']) R.chk(res[k].roofs[0].faces >= 2 && !res[k].roofs[0].flat, `${k}: ne stačiakampis planas – stogas iš ${res[k].roofs[0].faces} šlaitų`, 'X');
  const ridgeDir = await A.pg.evaluate(() => { const p = N.App.p, o = {}; for (const [k, r] of [['TG', null], ['TGA', 'across']]) { window.__mk(p, { rooms: [], polys: [{ pts: [[0, 0], [1400, 0], [1100, 700], [300, 700]] }], roof: { type: 'gable', pitch: 32, ridge: r || undefined } }); const ML = N.RoofGeo.model(p).main.lines, L = ML.ridge.concat(ML.hip).sort((a, b) => Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) - Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]))[0]; o[k] = L ? Math.abs(L.b[0] - L.a[0]) >= Math.abs(L.b[1] - L.a[1]) ? 'x' : 'y' : null; } return o; });
  R.chk(ridgeDir.TG === 'x' && ridgeDir.TGA === 'y', `trapecijos dvišlaitis: kraigas ${ridgeDir.TG} (išilgai) → ${ridgeDir.TGA} (skersai)`, 'X');
  R.chk(res.OC.roofs[0].faces === 8, `aštuonkampis: 8 šlaitų (piramidė), yra ${res.OC.roofs[0].faces}`, 'X');
  R.chk(res.TW.roofs.length === 2 && res.TW.roofs[1].type === 'hip' && res.TW.roofs[1].faces >= 5, `namas + šešiakampis bokštelis: bokštelio stogas ${res.TW.roofs[1] && res.TW.roofs[1].faces} šlaitų`, 'X');
  R.chk(res.CN.roofs[1].type === 'hip' && res.CN.roofs[1].faces >= 6, `„cone“ atskiras stogas virš šešiakampio bokštelio: ${res.CN.roofs[1].faces} šlaitų (kūgis / piramidė)`, 'X');
  R.chk(res.PY.roofs[1].type === 'hip' && res.PY.roofs[1].faces === 8, `„pyramid“ virš aštuonkampio: ${res.PY.roofs[1].faces} šlaitų`, 'X');
  const rsA = res.RS.roofs.find((r) => r.id === 'main'), rsB = res.RS.roofs.find((r) => r.id === 'rf0');
  R.chk(rsA && rsB && rsB.yb - rsA.yb === 90, `plokščias atskiras stogas pakeltas 90 cm (raise): pagrindas ${rsB && rsB.yb} vs ${rsA && rsA.yb}`, 'X');
  const cv = await A.pg.evaluate((SC) => { const p = N.App.p, o = {}; for (const k of ['TR', 'OC', 'TW', 'L', 'FL']) { window.__mk(p, SC[k]); o[k] = N.RoofGeo.coverageOk(p); } return o; }, SC);
  R.chk(cv.TR && cv.OC && cv.L && !cv.FL, `coverageOk (apsauga neperjungia į plokščią): trapecija ${cv.TR}, aštuonkampis ${cv.OC}, L ${cv.L}; plokščias – ${cv.FL}`, 'X');
  R.chk(res.VR.roofs.length === 2 && res.VR.roofs[1].type === 'shed' && res.VR.roofs[1].faces >= 1, `veranda (terasa) su atskiru vienšlaičiu stogu: ${res.VR.roofs.map((r) => r.id + ':' + r.faces).join(', ')}`, 'X');
  /* kraigų dubliavimas: persidengiančių stačiakampių kraigai sujungiami (nėra dviejų vienoje tiesėje besidengiančių kraigų) */
  const dup = await A.pg.evaluate((SC) => { const p = N.App.p, bad = []; for (const k of Object.keys(SC)) { window.__mk(p, SC[k]); for (const r of N.RoofGeo.model(p).roofs) { const L = (r.lines || {}).ridge || []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = a.b[0] - a.a[0], dy = a.b[1] - a.a[1], len = Math.hypot(dx, dy); if (len < 1) continue; const ux = dx / len, uy = dy / len, dist = (P) => Math.abs((P[0] - a.a[0]) * -uy + (P[1] - a.a[1]) * ux); if (dist(b.a) > 1.5 || dist(b.b) > 1.5 || Math.abs(b.a[2] - a.a[2]) > 1.5) continue; const t = (P) => (P[0] - a.a[0]) * ux + (P[1] - a.a[1]) * uy, tb = [t(b.a), t(b.b)].sort((x, y) => x - y); if (tb[0] < len - 3 && tb[1] > 3) bad.push(k + ':' + r.id); } } } return bad; }, SC);
  R.chk(!dup.length, 'kraigai nesidubliuoja (collinear persidengimų nėra)' + (dup.length ? ': ' + dup.join(', ') : ''), 'X');
  const mn = res.MN.roofs.find((r) => r.id === 'rf0');
  R.chk(mn && mn.type === 'mansard' && !mn.flat && mn.pitches.includes(72) && mn.pitches.includes(18), `atskiras laužtas stogas: tipas ${mn && mn.type}, šlaitai ${mn && mn.pitches}°`, 'X');
  const ba = res.BA.roofs.find((r) => r.id === 'rf0');
  R.chk(ba && ba.type === 'barn' && !ba.flat && ba.faces >= 2, `atskiras barnhouse stogas: ${ba && ba.faces} šlaitų`, 'X');
  const mu = res.MU.roofs.find((r) => r.id === 'rf0');
  R.chk(mu && mu.type === 'mansard' && mu.yb === 310, `mansarda virš 2 aukšto dalies: pagrindas ${mu && mu.yb} cm`, 'X');
  R.chk(res.FL.roofs.filter((r) => r.flat).length >= 2 && new Set(res.FL.roofs.filter((r) => r.flat).map((r) => r.yb)).size >= 2, 'plokšti stogai skirtinguose aukščiuose', 'X');
  R.chk(res.SH.roofs[0].type === 'shed' && res.SH.roofs[0].pitches.join() === '12', 'vienšlaitis 12°', 'X');
  R.chk(res.T3.roofs.length === 3 && res.T3.roofs[2].type === 'shed', 'T su priestatu vienšlaičiu – trys stogai', 'X');

  /* skaičiai: šlaito kampas ir karnizo iškyša */
  const num = await A.pg.evaluate(() => {
    const p = N.App.p, out = [];
    for (const [pitch, ov] of [[22, 30], [35, 50], [45, 80], [30, 0]]) {
      window.__mk(p, { rooms: [[0, 0, 1000, 600]], roof: { type: 'gable', pitch, overhang: ov } });
      const m = N.RoofGeo.model(p), f = m.main.faces.filter((q) => q.pitch);
      const xs = m.main.faces.flatMap((q) => q.pts.map((r) => r[0])), ys = m.main.faces.flatMap((q) => q.pts.map((r) => r[1]));
      const e2 = (p.settings.extWall || 40) / 2;
      out.push({ pitch, ov, p0: f.length ? f[0].pitch : null, ext: Math.round(Math.max(Math.max(...ys) - 600, 0 - Math.min(...ys)) - e2), n: f.length });
    }
    return out;
  });
  num.forEach((x) => R.chk(x.p0 != null && Math.abs(x.p0 - x.pitch) < 0.5 && Math.abs(x.ext - x.ov) <= 1, `skaičiai: nuolydis ${x.pitch}° → ${x.p0 && x.p0.toFixed(1)}°, iškyša ${x.ov} cm → ${x.ext} cm`, 'X'));

  /* karnizo ir frontono iškyšos atskirai (skaičiais) */
  const rk = await A.pg.evaluate(() => {
    const p = N.App.p, e2 = (p.settings.extWall || 40) / 2, out = [];
    for (const [ov, rake] of [[50, 20], [30, 60], [60, null]]) {
      window.__mk(p, { rooms: [[0, 0, 1000, 600]], roof: { type: 'gable', pitch: 35, overhang: ov, ovRake: rake } });
      const m = N.RoofGeo.model(p), xs = m.main.faces.flatMap((q) => q.pts.map((r) => r[0])), ys = m.main.faces.flatMap((q) => q.pts.map((r) => r[1]));
      out.push({ ov, rake, ex: Math.round(Math.max(Math.max(...xs) - 1000, -Math.min(...xs)) - e2), ey: Math.round(Math.max(Math.max(...ys) - 600, -Math.min(...ys)) - e2) });
    }
    return out;
  });
  rk.forEach((x) => R.chk(Math.abs(x.ey - x.ov) <= 1 && Math.abs(x.ex - (x.rake != null ? x.rake : x.ov)) <= 1, `iškyšos: karnizas ${x.ov} → ${x.ey} cm, frontonas ${x.rake == null ? 'kaip karnizas' : x.rake} → ${x.ex} cm`, 'X'));

  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-ARUODAS-STOGAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
