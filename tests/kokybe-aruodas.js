/* KOKYBĖ 20: Aruodo testo radiniai (kritikas 31, 1687c5b3) – BAIGTA A–E ir kt. („Kas taiso“ – koordinatoriaus paskirstymas).
   A (KRITINĖ, FABLE-B) – fasado plotas ≤ pastato perimetras × aukštis (iki kraigo): visi mansardiniai / 1,5 aukšto šablonai.
       Fasadas – D.facade.zones (visų zonų „gross“ suma), perimetras – 0 a. išorinių sienų ilgis, aukštis – aukščiausias stogo taškas.
   B (FABLE-B) – priestato stogas nekyla virš pagrindinio kraigo: N.RoofGeo.model(p) – kiekvieno ne pagrindinio stogo aukščiausias taškas ≤ pagrindinio.
   D (FABLE-B) – pakeitus vonios plotą (skydelio laukas „Plotis, m“ +0,5 m) gretimi stačiakampiai kambariai lieka stačiakampiai (4 kampai, stačiu kampu).
   E (FABLE-B) – ištrynus kambarį (N.App.deleteSel) jame buvę baldai ir šviestuvai pašalinami.
   V (VARIANTAI) – yra arkinis langas ir vitrinos > 4 m pločio (langų tipai / katalogas).
   Greitai: 20 mansardinių šablonų A ir B; D, E – 4 šablonai. KOKYBE_VISI=1 – visi. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-aruodas');

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const pg = A.pg;
  // A, B – be 3D (greita): šablonai atidaromi kaip vartotojo, skaičiuojama iš D ir stogo modelio
  const ab = await pg.evaluate((visi) => {
    const out = { A: [], B: [], nA: 0, nB: 0 }, G = N.G;
    const all = N.TEMPLATES.concat(N.TplPlus.all());
    const mans = all.filter((t) => { try { const p = t._p || (t._p = N.normalize(t.build())); return (p.roof && /mansard/.test(p.roof.type)) || p.rooms.some((r) => r.type === 'attic') || /mansard|1\.5|pusantro/i.test(t.id + ' ' + (t.name || '')); } catch (e) { return false; } });
    const listA = visi ? mans : mans.filter((_, i) => i % Math.max(1, Math.ceil(mans.length / 20)) === 0);
    const sumGross = (o) => { let s = 0; const walk = (x) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(walk); if (typeof x.gross === 'number') { s += x.gross; return; } Object.values(x).forEach(walk); }; walk(o); return s; };
    for (const t of listA) {
      N.App.newFromTemplate(t.id); const p = N.App.p, D = N.Core.derive(p);
      let m; try { m = N.RoofGeo.model(p); } catch (e) { m = { roofs: [] }; }
      const zmax = Math.max(0, ...m.roofs.flatMap((r) => (r.faces || []).flatMap((f) => f.pts.map((q) => q[2]))));
      const ext = N.levelGeom(p, 0).walls.filter((w) => w.ext); const per = ext.reduce((s, w) => s + G.dist(w.a, w.b), 0) / 100;
      const Z = D.facade && D.facade.zones, zon = Z ? (Z.walls || []).concat(Z.gables || []).reduce((a, x) => a + (x.gross || 0), 0) : 0;
      const tk = (D.takeoff && D.takeoff.lines || []).filter((l) => /fasad|facade/i.test((l.name || '') + ' ' + (l.code || '')) && /m²|m2/.test(l.unit || '')).reduce((a, l) => a + (+l.q || +l.qty || 0), 0);
      const fac = Math.max(zon, tk), lim = per * (zmax / 100);
      if (zmax <= 0) continue; // stogo modelis be plokštumų – aukštis nežinomas
      out.nA++; if (fac != null && fac > lim * 1.02) out.A.push(`${t.id}: ${Math.round(fac)} m² (zonos ${Math.round(zon)}, sąmata ${Math.round(tk)}) > ${Math.round(per)} m × ${(zmax / 100).toFixed(1)} m = ${Math.round(lim)} m²`);
      // B
      const roofs = m.roofs.map((r) => ({ main: r.main || r.id === 'main', z: Math.max(-1, ...(r.faces || []).flatMap((f) => f.pts.map((q) => q[2]))) }));
      const main = roofs.find((r) => r.main); if (main && roofs.length > 1) { out.nB++; const hi = roofs.filter((r) => !r.main && r.z > main.z + 2); if (hi.length) out.B.push(`${t.id}: priestato stogas ${Math.round(Math.max(...hi.map((r) => r.z)))} cm > kraigas ${Math.round(main.z)} cm`); }
    }
    // B – ir visi kiti šablonai su keliais stogais (iki 40)
    for (const t of all.filter((t) => !mans.includes(t)).slice(0, visi ? 999 : 40)) {
      try { const p = t._p || (t._p = N.normalize(t.build())); const m = N.RoofGeo.model(p); const roofs = m.roofs.map((r) => ({ main: r.main || r.id === 'main', z: Math.max(-1, ...(r.faces || []).flatMap((f) => f.pts.map((q) => q[2]))) })); const main = roofs.find((r) => r.main); if (main && roofs.length > 1) { out.nB++; const hi = roofs.filter((r) => !r.main && r.z > main.z + 2); if (hi.length) out.B.push(`${t.id}: ${Math.round(Math.max(...hi.map((r) => r.z)))} > ${Math.round(main.z)} cm`); } } catch (e) { /* */ }
    }
    return out;
  }, L.VISI);
  R.chk(!ab.A.length, `(A) KRITINĖ: fasado plotas ≤ perimetras × aukštis – viršija ${ab.A.length} iš ${ab.nA} mansardinių šablonų`, 'FABLE-B', ab.A.slice(0, 5).join(' | '));
  R.chk(!ab.B.length, `(B) priestato stogas nekyla virš kraigo – viršija ${ab.B.length} iš ${ab.nB} šablonų su keliais stogais`, 'FABLE-B', ab.B.slice(0, 5).join(' | '));
  // D, E
  const dBad = [], eBad = []; let nD = 0, nE = 0;
  for (const id of ['dviaukstis-180', 'jaukus-80', 'seimos-100', 'klasika-mansarda']) {
    await L.openTpl(pg, id);
    const d = await pg.evaluate(async () => {
      const p = N.App.p, G = N.G, bath = p.rooms.find((r) => r.type === 'bath' && r.pts.length === 4); if (!bath) return { skip: 1 };
      const rect = (r) => r.pts.length === 4 && r.pts.every((q, i) => { const a = r.pts[(i + 3) % 4], b = r.pts[(i + 1) % 4]; return Math.abs((q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])) < 5; }) && r.pts.every((q, i) => { const b = r.pts[(i + 1) % 4]; return Math.abs(q[0] - b[0]) < 1 || Math.abs(q[1] - b[1]) < 1; });
      const bb = G.bbox(bath.pts), nb = p.rooms.filter((r) => r !== bath && r.level === bath.level && rect(r) && (() => { const b = G.bbox(r.pts); return b.x0 <= bb.x1 + 30 && b.x1 >= bb.x0 - 30 && b.y0 <= bb.y1 + 30 && b.y1 >= bb.y0 - 30; })()).map((r) => r.id);
      N.App.select({ kind: 'room', id: bath.id }); if (N.App.renderPanel) N.App.renderPanel(); await new Promise((r) => setTimeout(r, 300));
      const el = document.getElementById('f-rw'); if (!el) return { skip: 'nėra lauko' };
      const v0 = parseFloat(el.value.replace(',', '.')); el.value = String(v0 + 0.5).replace('.', ','); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 500));
      const bad = N.App.p.rooms.filter((r) => nb.includes(r.id) && !rect(r)).map((r) => `„${r.name || r.type}“ ${r.pts.length} kampai`);
      return { n: nb.length, bad };
    });
    if (!d.skip) { nD++; if (d.bad.length) dBad.push(`${id}: ${d.bad.join(', ')}`); }
    await L.openTpl(pg, id);
    const e = await pg.evaluate(async () => {
      const p = N.App.p, G = N.G, r = p.rooms.filter((x) => x.level === 0 && !N.isOutdoor(x) && p.items.some((i) => i.level === 0 && !(N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs) && G.inPoly([i.x, i.y], x.pts))).sort((a, b) => G.absArea(a.pts) - G.absArea(b.pts))[0];
      if (!r) return { skip: 1 };
      const ids = p.items.filter((i) => i.level === 0 && !(N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs) && G.inPoly([i.x, i.y], r.pts)).map((i) => i.id);
      N.App.select({ kind: 'room', id: r.id }); N.App.deleteSel(); await new Promise((res) => setTimeout(res, 600));
      const dlg = [...document.querySelectorAll('button')].find((b) => /^(ištrinti|taip|trinti)/i.test(b.textContent.trim()) && (b.offsetParent || b.getClientRects().length)); if (dlg) { dlg.click(); await new Promise((res) => setTimeout(res, 500)); }
      const gone = !N.App.p.rooms.some((x) => x.id === r.id);
      const left = N.App.p.items.filter((i) => ids.includes(i.id)).map((i) => i.cat);
      return { gone, n: ids.length, left, room: r.name || r.type };
    });
    if (!e.skip) { nE++; if (!e.gone) eBad.push(`${id}: kambarys „${e.room}“ neištrintas`); else if (e.left.length) eBad.push(`${id}: ištrynus „${e.room}“ liko ${e.left.length}/${e.n} (${[...new Set(e.left)].slice(0, 4).join(', ')})`); }
  }
  R.chk(nD > 0 && !dBad.length, `(D) pakeitus vonios plotį gretimi kambariai nesideformuoja: blogai ${dBad.length} / ${nD}`, 'FABLE-B', dBad.join(' | '));
  R.chk(nE > 0 && !eBad.length, `(E) ištrynus kambarį baldai ir šviestuvai pašalinami: blogai ${eBad.length} / ${nE}`, 'FABLE-B', eBad.join(' | '));
  // V – arkinis langas, vitrinos > 4 m
  const vv = await pg.evaluate(async () => {
    const W = N.WIN_TYPES || N.WIN_STYLES || {}, maxW = Math.max(0, ...Object.values(W).map((x) => (x && (x.maxW || x.wMax || x.w)) || 0), (N.WIN_MAX && N.WIN_MAX.w) || 0);
    // arkinis langas – o.arch (N.Arch, p-architektura-formos.js): įjungiama, tikrinama, ar priimta ir ar keičiasi kaina
    const p = N.App.p, o = p.openings.find((x) => x.kind === 'window'); let arch = false, eur = 0;
    if (o && N.Arch && N.Arch.on) { const pr0 = N.Shell.price().total; o.arch = true; N.App.commit(); await new Promise((r) => setTimeout(r, 1200)); const o2 = N.App.p.openings.find((x) => x.id === o.id); arch = !!(o2 && N.Arch.on(o2)); eur = Math.round(N.Shell.price().total - pr0); }
    return { arch, eur, maxW };
  });
  R.chk(vv.arch, `(V) arkinis langas: įjungiamas (o.arch), kaina ${vv.eur > 0 ? '+' : ''}${vv.eur} €`, 'VARIANTAI', vv);
  R.chk(vv.maxW > 400, `(V) vitrinos > 4 m pločio (didžiausias langų tipo plotis ${vv.maxW} cm)`, 'VARIANTAI', vv);
  console.log(`A: ${ab.nA} mansardinių, B: ${ab.nB} su keliais stogais, D: ${nD}, E: ${nE}; ${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-ARUODAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
