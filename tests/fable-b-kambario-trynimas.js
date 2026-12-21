// FABLE-B, Aruodo testas (kritikas 31, 7): ištrynus kambarį jo baldai ir šviestuvai išsitrina kartu (nelieka kaboti lauke, 3D ir kainoje);
// kitų kambarių daiktai, laiptai ir lauko daiktai lieka; atšaukus grįžta viskas; padalinus kambarį daiktai lieka.
// Paleidimas: node tests/fable-b-kambario-trynimas.js
require('./fable-b/_narsykle')(async ({ pg, chk, wait, blank }) => {
  await blank();
  const st = await pg.evaluate(() => {
    const A = N.App, R = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    A.roomType = 'living'; A.addRoom(R(0, 0, 600, 500), false);
    A.roomType = 'bedroom'; A.addRoom(R(600, 0, 400, 500), false);
    const cats = Object.keys(N.ITEMS), pick = (re, no) => cats.find((c) => re.test(c) && !(no && no.test(c)) && !N.ITEMS[c].stairs && !N.ITEMS[c].outdoor && !N.ITEMS[c].hidden);
    const bed = pick(/^bed/), lamp = pick(/lamp|light|pendant|sviest/, /out|garden/), sofa = pick(/^sofa/);
    const mk = (cat, x, y, extra) => Object.assign({ id: N.uid('i'), cat, level: 0, x, y, rot: 0 }, extra || {});
    const p = A.p; p.items = p.items || [];
    p.items.push(mk(bed, 800, 250), mk(lamp, 800, 250), mk(lamp, 610, 250) /* sieninis prie bendros sienos, miegamojo pusėje */, mk(sofa, 300, 250), mk(lamp, 300, 250), mk(lamp, 590, 250) /* svetainės pusėje */);
    A.commit();
    return { bed, lamp, sofa, n: p.items.length, bedroom: p.rooms[1].id, living: p.rooms[0].id };
  });
  chk(st.bed && st.lamp && st.sofa && st.n === 6, 'paruošta: svetainė (sofa, 2 šviestuvai) ir miegamasis (lova, 2 šviestuvai)', st);
  await wait(1500);
  const before = await pg.evaluate(() => ({ cost: N.Core.derive(N.App.p).cost.total, m3: (() => { const s = new Set(); N.App.v3.scene.traverse((o) => { const k = o.userData && o.userData.pick; if (k && k.kind === 'item') s.add(k.id); }); return s.size; })() }));
  // trinama per sąsają (pažymėta + Delete veiksmas)
  const del = await pg.evaluate((id) => { const A = N.App; A.select({ kind: 'room', id }); A.deleteSel(); const t = document.querySelector('#toast, .toast'); return { rooms: A.p.rooms.length, items: A.p.items.map((i) => [i.cat, i.x]), toast: t ? t.textContent : '' }; }, st.bedroom);
  chk(del.rooms === 1, 'miegamasis ištrintas', del);
  chk(del.items.length === 3 && del.items.every((i) => i[1] < 600), 'miegamojo lova ir abu šviestuvai ištrinti, svetainės sofa ir 2 šviestuvai (ir prie bendros sienos) liko', del.items);
  chk(/ištrinti jo baldai ir šviestuvai \(\d+ vnt/.test(del.toast), 'pranešimas: kartu ištrinti baldai ir šviestuvai (dalį jau pašalina Interjero N.dropOrphans – skaičius gali būti mažesnis)', del.toast);
  await wait(1500);
  const after = await pg.evaluate(() => ({ cost: N.Core.derive(N.App.p).cost.total, lines: N.Core.derive(N.App.p).takeoff.lines.length, m3: (() => { const s = new Set(); N.App.v3.scene.traverse((o) => { const k = o.userData && o.userData.pick; if (k && k.kind === 'item') s.add(k.id); }); return s.size; })(), out: N.App.p.items.filter((i) => !N.App.p.rooms.some((r) => N.G.inPoly([i.x, i.y], r.pts))).length }));
  chk(after.out === 0, 'nė vienas daiktas nelieka lauke (už kambarių)', after);
  await wait(3000);
  const ghost = await pg.evaluate(() => { const ids = new Set(N.App.p.items.map((i) => i.id)), g = new Set(); N.App.v3.scene.traverse((o) => { const k = o.userData && o.userData.pick; if (k && k.kind === 'item' && !ids.has(k.id) && o.visible !== false) g.add(k.id + ':' + (o.userData.cached ? 'cached' : '') + ':' + (o.parent && o.parent.type) + ':' + o.type + ':' + (o.parent && o.parent.parent ? 'attached' : 'detached')); }); return [...g]; });
  chk(before.m3 > after.m3 && after.m3 >= 1 && ghost.length === 0, `3D: daiktų buvo ${before.m3}, liko ${after.m3}, ištrintų kambario daiktų scenoje – ${ghost}`, { before, after });
  chk(after.cost < before.cost, `kaina sumažėjo (${Math.round(before.cost)} → ${Math.round(after.cost)} €)`);
  const un = await pg.evaluate(() => { N.App.undo(); return { rooms: N.App.p.rooms.length, items: N.App.p.items.length }; });
  chk(un.rooms === 2 && un.items === 6, 'atšaukus (vienas žingsnis) grįžta kambarys ir visi 6 daiktai', un);
  // padalinus kambarį (senas id dingsta, toje vietoje – du nauji) daiktai lieka
  const sp = await pg.evaluate((id) => { const A = N.App, r = A.p.rooms.find((x) => x.id === id); A.splitRoom(r, 'y'); return { rooms: A.p.rooms.length, items: A.p.items.length }; }, st.bedroom);
  chk(sp.rooms === 3 && sp.items === 6, 'padalinus miegamąjį į du – baldai ir šviestuvai lieka', sp);
}, 'FABLE-B KAMBARIO TRYNIMAS');
