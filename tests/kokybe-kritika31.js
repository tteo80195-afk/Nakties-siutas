/* KOKYBĖ 8: kritikos 31 patikros (koordinatoriaus užduotis 3).
   (N1) Slaptos durys įdedamos tarp slapto ir VIDAUS kambario: kiekvienam 3–15 m² vidaus kambariui su vidaus kaimynu
        N.Slaptas.apply(kopija, id, 'bookcase') – visos slapto kambario durys (o.secretOf) turi būti sienoje tarp jo ir kito vidaus
        kambario (ne fasade, ne svetimo kambario sienoje), bent vienos durys turi būti. Kritika: 24 % klaidų.
   (Z)  0 m² kambarys ir kambarys tiksliai ant kito – atmetami (projekte nelieka), su paaiškinimu, kaina nesikeičia.
   (A)  Ištrynus 1 aukštą 2-as nekybo ore: „Ištrinti aukštą“ 1 a. – atsisakoma su paaiškinimu; ištrynus visus 1 a. kambarius
        2 a. kambariai be atramos – atmesta arba pranešta ir neįkainota.
   (T)  Trikampis namas (10 × 8 m stačiakampis trikampis) su kiekvienu stogo tipu – stogas dengia visą kontūrą (spindulys iš viršaus
        5 vidaus taškuose pataiko į stogą), be konsolės klaidų.
   Greitai: 6 šablonai N1 (~1,5 min). KOKYBE_VISI=1 – kas 4-as šablonas. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-kritika31');
const N1_TPL = L.GREITAI ? ['jaukus-80', 'dviaukstis-180', 'seimos-100'] : ['jaukus-80', 'dviaukstis-180', 'seimos-100', 'klasika-mansarda', 'su-rusiu', 'vila-220'];

const N1 = () => {
  const p0 = N.App.p, G = N.G, out = { n: 0, bad: [] };
  const geo = (p, li) => N.levelGeom(p, li);
  const roomsOf = (wall, p) => (wall.rooms || []).map((x) => (typeof x === 'string' ? p.rooms.find((r) => r.id === x) : x)).filter(Boolean);
  const cand = p0.rooms.filter((r) => !N.isOutdoor(r) && !N.isSpace(r) && r.pts.length >= 3 && G.absArea(r.pts) >= 3e4 && G.absArea(r.pts) <= 15e4);
  for (const r0 of cand) {
    const g0 = geo(p0, r0.level);
    const hasNb = g0.walls.some((w) => { const rs = roomsOf(w, p0); return rs.some((x) => x.id === r0.id) && rs.some((x) => x.id !== r0.id && !N.isOutdoor(x)); });
    if (!hasNb) continue;
    const p = N.clone(p0); p._rev = (p._rev || 0) + 1; if (N.invalidate) N.invalidate();
    let res; try { res = N.Slaptas.apply(p, r0.id, 'bookcase'); } catch (e) { out.bad.push(`„${r0.name}“: lūžo ${e.message}`); out.n++; continue; }
    out.n++;
    p._rev++; if (N.invalidate) N.invalidate();
    const g = geo(p, r0.level);
    const sd = g.openings.filter((at) => at.o.secretOf === r0.id);
    if (!sd.length) { out.bad.push(`„${r0.name}“ (${r0.level}): durų nėra${res && res.msgs && res.msgs.length ? ' – ' + res.msgs[0].slice(0, 60) : ''}`); continue; }
    const wrong = sd.filter((at) => { const rs = roomsOf(at.wall, p); return !(rs.some((x) => x.id === r0.id) && rs.some((x) => x.id !== r0.id && !N.isOutdoor(x))); });
    if (wrong.length) out.bad.push(`„${r0.name}“ (${r0.level}): ${wrong.length}/${sd.length} durų ne tarp jo ir vidaus kambario (${wrong.map((at) => roomsOf(at.wall, p).map((x) => x.name || x.type).join('|') || (at.wall.ext ? 'fasadas' : '?')).join('; ')})`);
  }
  return out;
};

(async () => {
  const t0 = Date.now();
  const A = await L.open();
  const pg = A.pg;
  await pg.evaluate(() => { const A = N.App, o = A.toast.bind(A); window._kokMsg = []; A.toast = (m, b, f) => { window._kokMsg.push(String(m)); return o(m, b, f); }; });
  // N1
  let n = 0; const bad = [];
  for (const id of N1_TPL) { await L.openTpl(pg, id); const r = await pg.evaluate(N1); n += r.n; r.bad.forEach((x) => bad.push(`${id} ${x}`)); }
  console.log(`N1: ${n} bandymų, blogai ${bad.length}`);
  R.chk(n > 0 && !bad.length, `(N1) slaptos durys tarp slapto ir vidaus kambario: blogai ${bad.length}/${n} (${n ? Math.round((bad.length / n) * 100) : 0} %)`, 'P', bad.slice(0, 5).join(' | '));

  // Z: 0 m² ir persidengiantis
  await L.openTpl(pg, 'jaukus-80');
  for (const kind of ['0 m²', 'tiksliai ant kito']) {
    const r = await pg.evaluate(async (kind) => {
      const p = N.App.p, G = N.G; window._kokMsg = [];
      const pr0 = N.Shell.price().total, n0 = p.rooms.length;
      const big = p.rooms.filter((r) => r.level === 0 && !N.isOutdoor(r)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0];
      const pts = kind === '0 m²' ? [[big.pts[0][0], big.pts[0][1]], [big.pts[0][0] + 300, big.pts[0][1]], [big.pts[0][0] + 600, big.pts[0][1]]] : big.pts.map((q) => q.slice());
      const id = N.uid('r'); p.rooms.push({ id, level: 0, type: 'bedroom', name: 'Fuzz', pts });
      N.App.commit(); await new Promise((r) => setTimeout(r, 450));
      const me = N.App.p.rooms.find((r) => r.id === id), bb0 = G.bbox(big.pts);
      // liko ir vis dar persidengia (perstūmimas šalia su paaiškinimu = atmesta)
      const stays = !!me && G.absArea(me.pts) > 1e3 && (() => { const b = G.bbox(me.pts); return Math.min(b.x1, bb0.x1) - Math.max(b.x0, bb0.x0) > 20 && Math.min(b.y1, bb0.y1) - Math.max(b.y0, bb0.y0) > 20; })();
      const res = { stays, msg: window._kokMsg.slice(0, 1), price: [Math.round(pr0), Math.round(N.Shell.price().total)] };
      if (stays) N.App.undo();
      return res;
    }, kind);
    R.chk(!r.stays, `(Z) ${kind} kambarys atmestas`, 'P', r);
    R.chk(!!r.msg.length, `(Z) ${kind} kambarys – su paaiškinimu`, 'P', r);
    R.chk(!r.stays || r.price[0] === r.price[1], `(Z) ${kind} kambarys neįkainotas (${r.price[0]} → ${r.price[1]} €)`, 'K', r);
  }

  // A: aukšto trynimas
  await L.openTpl(pg, 'dviaukstis-180');
  const a1 = await pg.evaluate(async () => { window._kokMsg = []; const n0 = N.App.p.levels.length; N.App.deleteLevel(0); await new Promise((r) => setTimeout(r, 300)); return { kept: N.App.p.levels.length === n0 && !!N.getLevel(N.App.p, 0), msg: window._kokMsg.slice(0, 1) }; });
  R.chk(a1.kept && a1.msg.length, '(A) „Ištrinti aukštą“ 1 a. – atsisakoma su paaiškinimu', 'P', a1);
  const a2 = await pg.evaluate(async () => {
    const p = N.App.p, G = N.G; window._kokMsg = [];
    const pr0 = N.Shell.price().total;
    p.rooms = p.rooms.filter((r) => !(r.level === 0 && !N.isOutdoor(r)));
    N.App.commit(); await new Promise((r) => setTimeout(r, 450));
    const q = N.App.p;
    const up = q.rooms.filter((r) => r.level === 1 && !N.isOutdoor(r));
    const floating = up.filter((r) => !q.rooms.some((b) => b.level === 0 && !N.isOutdoor(b) && G.inPoly(G.centroid(r.pts), b.pts)));
    return { floating: floating.length, of: up.length, msg: window._kokMsg.slice(0, 1), price: [Math.round(pr0), Math.round(N.Shell.price().total)] };
  });
  R.chk(!a2.floating || a2.msg.length, `(A) ištrynus 1 a. kambarius 2 a. kybo ore (${a2.floating}/${a2.of}) – turi būti paaiškinta`, 'P', a2);
  R.chk(!a2.floating, `(A) 2 a. kambariai nekybo ore (kybo ${a2.floating}/${a2.of})`, 'P', a2);
  R.chk(!a2.floating || !(a2.price[1] > 0), `(A) kybantis namas neįkainotas (${a2.price[0]} → ${a2.price[1]} €)`, 'K', a2);

  // T: trikampis namas su kiekvienu stogo tipu
  const types = await pg.evaluate(() => Object.keys(N.ROOF_TYPES || {}));
  const e0 = A.log.err.length;
  await pg.evaluate(() => { const p = N.newProject('Trikampis'); N.App.setProject(p, true); if (N.App.showStart) N.App.showStart(false); });
  await pg.waitForTimeout(500);
  const made = await pg.evaluate(() => { const s = N.App.p.site || { x: 0, y: 0, w: 3000, d: 3000 }; const x = s.x + s.w / 2 - 500, y = s.y + s.d / 2 - 400; N.App.roomType = 'living'; N.App.addRoom([[x, y], [x + 1000, y + 800], [x, y + 800]]); return N.App.p.rooms.length; });
  R.chk(made === 1, `(T) trikampis kambarys sukurtas (${made})`, 'P');
  const roofBad = [];
  for (const t of types) {
    await pg.evaluate((t) => { N.App.p.roof.type = t; N.App.commit(); }, t);
    await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !N.App.v3._busy, null, { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(400);
    // apkrautoje mašinoje stogo tinkleliai atsiranda vėliau nei po 400 ms – laukiama iki 6 s; neatsiradus patikra krenta kaip anksčiau
    await pg.waitForFunction(() => N.App.v3.root.children.some((o) => o.userData.stage === 'roof' && o.visible !== false && o.getObjectByProperty('isMesh', true)), null, { timeout: 6000, polling: 50 }).catch(() => {});
    const r = await pg.evaluate(() => {
      const v = N.App.v3, T = THREE, p = N.App.p, rm = p.rooms[0]; if (!rm) return { err: 'nėra kambario' };
      const roofM = []; v.root.children.forEach((o) => { if (o.userData.stage === 'roof' && o.visible !== false) o.traverse((m) => { if (m.isMesh) roofM.push(m); }); });
      const [a, b, c] = rm.pts, pts = [[1 / 3, 1 / 3], [0.7, 0.15], [0.15, 0.7], [0.1, 0.1], [0.45, 0.45]].map(([u, w]) => [a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * w, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w]);
      const rc = new T.Raycaster(); let miss = 0;
      for (const q of pts) { rc.set(new T.Vector3(q[0] / 100, 60, q[1] / 100), new T.Vector3(0, -1, 0)); rc.far = 80; if (!rc.intersectObjects(roofM, false).length) miss++; }
      return { miss, meshes: roofM.length };
    });
    if (r.err || r.miss) roofBad.push(`${t}: ${r.err || r.miss + '/5 taškų be stogo'}${r.meshes === 0 ? ' (stogo nėra)' : ''}`);
  }
  R.chk(!roofBad.length, `(T) trikampis namas: stogas dengia visą kontūrą (${types.length - roofBad.length}/${types.length} stogo tipų)`, 'X', roofBad.join(', '));
  R.chk(A.log.err.length === e0, `(T) trikampis namas – 0 konsolės klaidų (yra ${A.log.err.length - e0})`, 'X', A.log.err.slice(e0, e0 + 2).join(' | '));
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
  await A.close();
})().catch((e) => { console.log('KOKYBE-KRITIKA31: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
