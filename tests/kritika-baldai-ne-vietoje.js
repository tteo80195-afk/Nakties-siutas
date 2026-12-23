/* Kritiko testas: baldai pagal patalpos paskirtį – taip, kaip mato vartotojas (su furnCheckFix, afterFurn ir reachAll – kaip newFromTemplate, ne „žalias“ šablonas).
   1) garaže stovi automobilis (šablonas jį turi, pataisa išmeta); 2) garažo / techninės / skalbyklos baldo modelis nėra biuro stalas ar knygų lentyna.
   node tests/kritika-baldai-ne-vietoje.js   – visi šablonai, tik skaičiavimas */
const L = require('./kokybe/lib.js');
(async () => {
  const R = L.checker('KRITIKA-BALDAI-NE-VIETOJE'), A = await L.open({});
  const r = await A.pg.evaluate(() => {
    const T = N.TplPlus, o = { namu: 0, garaz: 0, dingo: [], be: 0, modelis: {}, kur: {}, n: 0, desk: (N.ITEMS.workbench || {}).model };
    const cnt = (q) => (q.items || []).filter((i) => i.cat === 'car').length;
    const NE = /^(desk|bookshelf|bookcase|shelf)$/;
    T.all().forEach((t) => { let a, p; try { a = N.normalize(t.build()); p = T.slopeFor(N.normalize(t.build()), t); if (N.furnCheckFix) N.furnCheckFix(p, { any: true }); const b = cnt(p); T.afterFurn(p, t.id); if (N.reachAll) N.reachAll(p, { any: true }); if (cnt(a) > cnt(p)) o.kur[b < cnt(a) ? 'furnCheckFix' : 'afterFurn/reachAll'] = (o.kur[b < cnt(a) ? 'furnCheckFix' : 'afterFurn/reachAll'] || 0) + 1; } catch (e) { return; } o.namu++;
      if (p.rooms.some((q) => q.type === 'garage')) { o.garaz++; if (!cnt(p)) o.be++; if (cnt(a) > cnt(p)) o.dingo.push(t.id); }
      p.rooms.forEach((q) => { if (!/^(garage|tech|laundry)$/.test(q.type)) return;
        (p.items || []).forEach((i) => { if ((i.level || 0) !== q.level || !N.G.inPoly([i.x, i.y], q.pts)) return; const m = (N.ITEMS[i.cat] || {}).model || i.cat;
          if (NE.test(m)) { o.n++; const k = q.type + ': ' + i.cat + ' → ' + m; o.modelis[k] = (o.modelis[k] || 0) + 1; } }); }); });
    return o; });
  R.chk(r.namu > 200, 'patikrinta > 200 šablonų', 'KOKYBĖ', String(r.namu));
  R.chk(!r.dingo.length, `atidarant šabloną automobilis nedingsta (${r.garaz} namų su garažu)`, 'INTERJERAS', `dingsta ${r.dingo.length} ${JSON.stringify(r.kur)}: ${r.dingo.slice(0, 6).join(', ')}`);
  R.chk(!r.be, `garaže stovi automobilis (${r.garaz})`, 'INTERJERAS', `be automobilio ${r.be}`);
  R.chk(!r.n, 'garaže, techninėje ir skalbykloje – ne biuro stalo ir ne knygų lentynos modeliai', 'INTERJERAS', JSON.stringify(r.modelis));
  R.chk(r.garaz > 20, 'šablonų su garažu > 20', 'KOKYBĖ', String(r.garaz)); await A.close(); R.summary();
})().catch((e) => { console.error(e); process.exit(1); });
