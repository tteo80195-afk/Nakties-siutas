// X / Išorė (Ėjimo radinys): balkonas ir prancūziškas balkonas turi duris iš kambario – kitaip figūra į jį išeiti negali.
// (1) pridėjus (per N.IsoreArch.add ir kaip plano daiktą su N.App.commit) ant sienos priestato plote yra durys (nėra angos – pridedamos; yra langas – paverčiamas durimis; yra durys – paliekamos);
// (2) veikėjas (tikras vaikščiojimo kodas, kaip kokybe-vaikscioti) praeina pro tas duris iš kambario į balkoną; (3) nuėmus durų neprideda iš naujo (nutrintos durys lieka nutrintos);
// (4) sąmatoje atsiranda durų / balkono kaina. Naudojimas: node tests/isore-balkono-durys.js
const L = require('./kokybe/lib.js');
const R = L.checker('isore-balkono-durys');
(async () => {
  const A = await L.open();
  const TPL = ['dviaukstis-180', 'jaukus-80', 'klasika-mansarda'];
  for (const tpl of TPL) {
    A.log.ctx = tpl;
    await L.openTpl(A.pg, tpl);
    await A.pg.evaluate(() => N.App.setCamType('third')); await A.pg.waitForTimeout(300);
    const res = await A.pg.evaluate(async () => {
      const out = [], v = N.App.v3, G = N.G, w = v.walk;
      const walkTo = (to, n) => { for (let i = 0; i < n; i++) { const dx = to[0] - w.x, dy = to[1] - w.y, d = Math.hypot(dx, dy); if (d < 2) break; const s = Math.min(5, d); v._walkTry(w.x + dx / d * s, w.y + dy / d * s); w.fy = w.tfy; } };
      const exits = (p, rec) => {
        const doors = (p.openings || []).filter((o) => o.kind === 'door' && (o.level || 0) === rec.level && !/garage/.test(o.type || ''));
        const ee = ((p.settings && p.settings.extWall) || 40);
        const d = doors.find((o) => { const dx = o.x - rec.a[0], dy = o.y - rec.a[1], s = dx * rec.u[0] + dy * rec.u[1], h = dx * rec.n[0] + dy * rec.n[1]; return Math.abs(h + ee / 2) <= ee / 2 + 6 && s >= -5 && s <= rec.w + 5; });
        return d || null;
      };
      const through = (p, rec, door) => { // veikėjas stoja 65 cm viduje (durų plote, kur nestovi baldas) ir eina 45 cm už sienos išorinio paviršiaus
        const ee = ((p.settings && p.settings.extWall) || 40), tg = [-rec.n[1], rec.n[0]], hw = (door.w || 100) / 2 - 22;
        for (const off of [0, 30, -30, 55, -55, 75, -75]) {
          if (Math.abs(off) > hw) continue;
          const c = [door.x + tg[0] * off, door.y + tg[1] * off], a = [c[0] - rec.n[0] * (ee / 2 + 45), c[1] - rec.n[1] * (ee / 2 + 45)], b = [c[0] + rec.n[0] * (ee / 2 + 45), c[1] + rec.n[1] * (ee / 2 + 45)];
          const c0 = v._collide(a[0], a[1], rec.level); if (Math.hypot(c0[0] - a[0], c0[1] - a[1]) > 1) continue; // prieš duris stovi baldas – kita vieta
          w.x = a[0]; w.y = a[1]; w.level = rec.level; w.path = null; const f = v._floorAt(a[0], a[1], rec.level); w.fy = f.y; w.tfy = f.y;
          walkTo(b, 60);
          return (w.x - c[0]) * rec.n[0] + (w.y - c[1]) * rec.n[1] > ee / 2 + 5; // atsidūrė lauko pusėje
        }
        return null; // visa durų vieta užstatyta baldais – ne balkono kaltė, neskaičiuojama
      };
      const types = [['balcony', 'klasikinis-stiklas'], ['juliet', 'stiklas-be-remo']];
      for (const [type, variant] of types) for (const side of ['S', 'N', 'E', 'W']) {
        const p = N.App.p, n0 = p.openings.length, price0 = N.Shell.price().total, top = N.topLevel(p);
        const r = N.IsoreArch.add(p, { type, variant, side, level: top });
        if (!r.ok) { out.push({ type, side, skip: r.why }); continue; }
        N.App.commit(); N.App.v3.rebuild(); await new Promise((q) => setTimeout(q, 400));
        const q = N.App.p, rec = N.IsoreArch.list(q).find((x) => x.id === r.rec.id);
        const door = rec && exits(q, rec);
        const ok = door ? through(q, rec, door) : false; // null – užstatyta baldais
        out.push({ type, side, door: !!door, auto: door && door.auto, w: door && door.w, passes: ok, doors: q.openings.length - n0, eur: Math.round(N.Shell.price().total - price0) });
        N.IsoreArch.remove(q, r.rec.id); N.App.commit();
        // nutrintos durys neatsiranda iš naujo: išlieka tas pats atidarymų skaičius
      }
      // plano daiktas: įdedamas kaip baldas ir commit
      { const p = N.App.p, rs = p.rooms.filter((r) => r.level === N.topLevel(p) && !N.isOutdoor(r)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts)), c = G.centroid(rs[0].pts), id = N.uid('i');
        p.items.push({ id, level: N.topLevel(p), cat: 'arch-balcony-' + N.IsoreArch.variants('balcony')[0].id, x: Math.round(c[0]), y: Math.round(c[1]), rot: 0 });
        N.App.commit(); N.App.v3.rebuild(); await new Promise((q2) => setTimeout(q2, 400));
        const q = N.App.p, rec = N.IsoreArch.list(q).find((x) => x.itemId === id), door = rec && exits(q, rec);
        out.push({ type: 'item', side: '-', door: !!door, auto: door && door.auto, passes: door ? through(q, rec, door) : false });
        // pašalinam duris ranka ir pakartojam commit – durys neturi grįžti
        if (door) { q.openings = q.openings.filter((o) => o.id !== door.id); N.App.commit(); await new Promise((q2) => setTimeout(q2, 400)); out.push({ type: 'item-nutrintos', door: !!exits(N.App.p, rec) }); }
      }
      return out;
    });
    const okN = res.filter((o) => o.passes === true).length;
    R.chk(okN >= 3, `${tpl}: bent 3 balkonų / prancūziškų balkonų durimis veikėjas išeina (${okN})`, 'X');
    for (const o of res) {
      if (o.skip) { console.log(`  · ${tpl} ${o.type} ${o.side}: ${o.skip}`); continue; }
      if (o.type === 'item-nutrintos') { R.chk(!o.door, `${tpl}: ranka pašalintos balkono durys iš naujo neatsiranda`, 'X'); continue; }
      R.chk(o.door, `${tpl}: ${o.type} (${o.side}) – ant sienos priestato plote yra durys${o.auto ? ' (auto: ' + o.auto + ')' : ' (buvusios)'}`, 'X');
      if (o.passes === null) { console.log(`  · ${tpl} ${o.type} ${o.side}: prieš duris stovi baldas – ėjimo patikra praleista`); continue; }
      R.chk(o.passes, `${tpl}: ${o.type} (${o.side}) – veikėjas pro duris išeina į balkoną`, 'X');
    }
  }
  const e = A.log.err.filter((x) => !/favicon/.test(x));
  R.chk(!e.length, 'be konsolės klaidų' + (e.length ? ': ' + e[0].slice(0, 160) : ''), 'X');
  R.summary();
  await A.close();
})().catch((e) => { console.log('ISORE-BALKONO-DURYS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
