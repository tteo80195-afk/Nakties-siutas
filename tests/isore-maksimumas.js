// X / Išorė (maksimumas): garažo vartų tipai, langinės, lauko žaluzės, fasado šviestuvai, namo numeris, tvoros (6 šeimos) ir vartai (stumdomi / varstomi, automatika) –
// kiekvienas: kuriamas (plano daiktas / skydelis / durų tipas), matosi 3D, įeina į sąmatą, be konsolės klaidų; fasado sluoksniuose z-fighting nėra.
// Naudojimas: node tests/isore-maksimumas.js
const L = require('./kokybe/lib.js');
const fs = require('fs');
const R = L.checker('isore-maksimumas');
(async () => {
  const A = await L.open();
  await L.openTpl(A.pg, 'dviaukstis-180');
  await A.pg.addScriptTag({ content: require('../tools/isore-zfight.js') });
  const settle = async () => { await A.pg.evaluate(() => { N.App.v3.rebuild(); }); await A.pg.waitForTimeout(900); };
  const lineOf = (re) => A.pg.evaluate((s) => { const E = N.estimate(N.App.p); return (E.lines || []).filter((l) => new RegExp(s).test(l.id)).map((l) => l.id + ':' + (+l.qty).toFixed(2) + ':' + Math.round(l.total || 0)); }, re.source);
  const price = () => A.pg.evaluate(() => Math.round(N.estimate(N.App.p).total));

  /* 1) garažo vartų tipai (durų tipai) */
  const gar = await A.pg.evaluate(async () => {
    const out = [], p = N.App.p;
    let d = p.openings.find((o) => /garage/.test(o.type));
    if (!d) { const w = p.openings.find((o) => o.kind === 'door' && /ext/.test(o.type)); d = Object.assign({}, w, { id: N.uid('o'), type: 'garage', w: 250, h: 210 }); p.openings.push(d); }
    const t0 = d.type;
    for (const ty of ['garage', 'garage-win', 'garage-wood', 'garage-roller', 'garage-swing']) {
      d.type = ty; d.w = 250; d.h = 210; p._rev++; N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 700));
      let n = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.part === 'opening') n++; });
      const E = N.estimate(p), l = (E.lines || []).find((x) => /^(DUR-08|NAM-GAR)/.test(x.id) && /Garažo/.test(x.name || ''));
      out.push({ ty, ok: !!N.DOOR_TYPES[ty], line: l ? l.id : null, total: Math.round(E.total) });
    }
    d.type = t0; p._rev++;
    return out;
  });
  gar.forEach((g) => R.chk(g.ok && g.line, `garažo vartai „${g.ty}“: durų tipas, sąmatos eilutė ${g.line || '–'}`, 'X'));
  R.chk(new Set(gar.map((g) => g.total)).size >= 3, 'skirtingi garažo vartų tipai duoda skirtingą kainą', 'X');

  /* 2) langinės, žaliuzės, namo numeris */
  const base = await price();
  await A.pg.evaluate(() => { const p = N.App.p; p.exterior = p.exterior || {}; p.exterior.shutters = { style: 'louvre', mode: 'all', color: '#4f6b4a' }; p._rev++; }); await settle();
  const p1 = await price(), l1 = await lineOf(/NAM-LAN-01/);
  R.chk(p1 > base && l1.length, `langinės: kaina ${base} → ${p1} €, eilutė ${l1.join(',') || '–'}`, 'X');
  await A.pg.evaluate(() => { const p = N.App.p; p.exterior.blinds = { style: 'zip', mode: 'upper', color: '#3a3d41', drop: 0.5 }; p._rev++; }); await settle();
  const p2 = await price(), l2 = await lineOf(/NAM-ZAL-01/);
  R.chk(p2 > p1 && l2.length, `lauko žaluzės: kaina ${p1} → ${p2} €, eilutė ${l2.join(',') || '–'}`, 'X');
  const sh3d = await A.pg.evaluate(() => { const z = {}; N.App.v3.root.traverse((m) => { const k = m.userData && m.userData.zone; if (m.isMesh && /^(shutter|blind)$/.test(k)) z[k] = (z[k] || 0) + 1; }); return z; });
  R.chk(sh3d.shutter > 0 && sh3d.blind > 0, `langinės ir žaliuzės matosi 3D (${JSON.stringify(sh3d)})`, 'X');
  for (const st of ['panel', 'batten', 'modern']) { await A.pg.evaluate((s) => { N.App.p.exterior.shutters.style = s; N.App.p._rev++; }, st); await settle(); }
  await A.pg.evaluate(() => { const p = N.App.p; p.exterior.shutters.closed = true; p.exterior.blinds.style = 'raffstore'; p._rev++; }); await settle();
  const zf = await A.pg.evaluate(() => window.__isoreZF().groups.filter((g) => g.cm2 >= 50 && /shutter|blind|facade/.test(g.k) && /shutter|blind/.test(g.k)).map((g) => g.k + ' ' + g.cm2));
  R.chk(!zf.length, 'langinių / žaliuzių sluoksniai nemirga' + (zf.length ? ': ' + zf[0] : ''), 'X');
  await A.pg.evaluate(() => { const p = N.App.p; p.exterior.houseNumber = { text: '14A', style: 'steel' }; p._rev++; }); await settle();
  const hn = await A.pg.evaluate(() => { let n = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.zone === 'housenumber') n++; }); return n; });
  R.chk(hn > 0, `namo numeris matosi 3D (${hn} tinkl.)`, 'X');

  /* 3) fasado šviestuvai (plano daiktai) */
  const fl = await A.pg.evaluate(async () => {
    const p = N.App.p, G = N.G, rs = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts)), c = G.centroid(rs[0].pts), pr0 = Math.round(N.estimate(p).total), id = N.uid('i');
    p.items.push({ id, level: 0, cat: 'arch-facelight-' + N.IsoreArch.variants('facelight')[2].id, x: Math.round(c[0]), y: Math.round(c[1]), rot: 0 }); N.App.commit(); N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 800));
    let in3d = false; N.App.v3.root.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.id === id) in3d = true; });
    const E = N.estimate(N.App.p), l = (E.lines || []).find((x) => /^(ELE-53|LAU-FSV)/.test(x.id) && /šviestuvas/i.test(x.name || ''));
    return { kept: N.App.p.items.some((i) => i.id === id), in3d, line: l ? l.id : null, d: Math.round(E.total) - pr0, lamps: (N.App.v3.lamps || []).filter((x) => x.kind === 'wall').length, n: N.IsoreArch.variants('facelight').length };
  });
  R.chk(fl.kept && fl.in3d && fl.line && fl.d > 0, `fasado šviestuvas: plane liko, 3D, sąmata ${fl.line} (+${fl.d} €), ${fl.n} variantų`, 'X');

  /* 4) tvoros ir vartai */
  const fe = await A.pg.evaluate(async () => {
    const p = N.App.p, out = []; p.site = p.site || {}; p.site.fenceH = 170;
    const sig = (E) => (E.lines || []).filter((l) => /TVR|APL-0[12]|NAM-TVO/.test(l.id)).map((l) => l.id).join(',');
    for (const fam of ['fence-panel', 'fence-wood', 'fence-slat', 'fence-louver', 'fence-mesh', 'fence-masonry']) {
      for (const [gt, auto] of [['sliding', true], ['swing', true], ['sliding', false]]) {
        p.site.fence = fam; if (gt === 'swing') p.site.fenceGate = 'swing'; else delete p.site.fenceGate; if (auto) delete p.site.fenceAuto; else p.site.fenceAuto = false; p._rev++;
        const E = N.estimate(p);
        out.push({ fam, gt, auto, sig: sig(E), total: Math.round(E.total) });
      }
      N.App.v3.rebuild(); await new Promise((r) => setTimeout(r, 600));
      let n = 0, g = 0; N.App.v3.root.traverse((m) => { if (m.isMesh && m.userData && m.userData.part === 'fence') n++; if (m.userData && m.userData.part === 'env-gate') g++; });
      out.push({ fam, mesh: n, gate: g });
    }
    return out;
  });
  const fams = [...new Set(fe.map((x) => x.fam))];
  fams.forEach((f) => {
    const q = (gt, auto) => fe.find((x) => x.fam === f && x.gt === gt && x.auto === auto), m = fe.find((x) => x.fam === f && x.mesh != null);
    R.chk(q('sliding', true) && /TVR-04/.test(q('sliding', true).sig) && /TVR-06/.test(q('sliding', true).sig), `${f}: stumdomi vartai su automatika – TVR-04 / 05 / 06 (${q('sliding', true).sig})`, 'X');
    R.chk(/APL-02/.test(q('swing', true).sig), `${f}: varstomi vartai su automatika – APL-02`, 'X');
    R.chk(!/TVR-06/.test(q('sliding', false).sig) && q('sliding', false).total < q('sliding', true).total, `${f}: be automatikos pigiau, TVR-06 nėra`, 'X');
    R.chk(m && (m.mesh > 0 || m.gate > 0), `${f}: tvora / vartai matosi 3D (${m ? m.mesh + ' tinkl., ' + m.gate + ' vartų' : '–'})`, 'X');
  });
  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-MAKSIMUMAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
