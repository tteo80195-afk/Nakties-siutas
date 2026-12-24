/* EKRANAS – kelios angos (Shift) ir angos kartojimas. node tests/ekranas-angos.js  („EKRANAS ANGOS: OK n/n“) */
const L = require('./kokybe/lib.js');
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 400) : '')); };
(async () => {
  const A = await L.open({ viewport: { width: 1440, height: 900 } }), pg = A.pg;
  await L.openTpl(pg, 'inf-1a-0r-4m-03', 60000);
  await pg.evaluate(() => { N.App.setStep('plan'); N.App.setLevel && N.App.setLevel(0); }); await pg.waitForTimeout(700);
  await pg.evaluate(() => N.App.plan.fit()); await pg.waitForTimeout(500);
  const scr = (x, y) => pg.evaluate(([x, y]) => { const pl = N.App.plan, r = pl.svg.getBoundingClientRect(); return [r.left + pl.view.x + x * pl.view.s, r.top + pl.view.y + y * pl.view.s]; }, [x, y]);
  const clickW = async (x, y, mod) => { const [X, Y] = await scr(x, y); if (mod) await pg.keyboard.down(mod); await pg.mouse.click(X, Y); if (mod) await pg.keyboard.up(mod); await pg.waitForTimeout(350); };
  const W = await pg.evaluate(() => N.App.p.openings.filter((o) => o.kind === 'window' && o.level === 0).map((o) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h, sill: o.sill, style: o.style })));
  chk(W.length >= 3, `name ≥ 3 langai 1 a. (${W.length})`);
  const ids = W.slice(0, 3).map((o) => o.id);
  /* 1. pažymėti tris: spustelėjimas + 2 × Shift */
  await clickW(W[0].x, W[0].y); await clickW(W[1].x, W[1].y, 'Shift'); await clickW(W[2].x, W[2].y, 'Shift');
  let S = await pg.evaluate(() => ({ sel: N.EkAngos.sel(), cur: N.App.sel, circ: document.querySelectorAll('#svg .ek-osel').length, f: !!document.querySelector('#pb #f-ekomsz') }));
  chk(S.sel.length === 3 && ids.every((id) => S.sel.includes(id)), 'Shift + spustelėjimas – pažymėti 3 langai', S);
  chk(S.circ === 3 && S.f, 'plane – 3 apvadai, skydelyje „Dydis visiems“', S);
  /* 2. dydis visiems – vienas commit */
  const n0 = await pg.evaluate(() => N.App.p.openings.length);
  await pg.fill('#pb #f-ekomsz', '100×120/95'); await pg.press('#pb #f-ekomsz', 'Enter'); await pg.waitForTimeout(500);
  let R = await pg.evaluate((ids) => ids.map((id) => { const o = N.App.p.openings.find((q) => q.id === id); return o ? [o.w, o.h, o.sill] : null; }), ids);
  chk(R.every((v) => v && v[0] === 100 && v[1] === 120 && v[2] === 95), 'dydis „100×120/95“ – visiems trims vienu kartu', R);
  chk(await pg.evaluate(() => N.EkAngos.sel().length === 3), 'pažymėjimas lieka po pakeitimo');
  await pg.evaluate(() => N.App.undo()); await pg.waitForTimeout(400);
  R = await pg.evaluate((ids) => ids.map((id) => { const o = N.App.p.openings.find((q) => q.id === id); return o ? [o.w, o.h, o.sill] : null; }), ids);
  chk(R.every((v, i) => v && v[0] === W[i].w && v[1] === W[i].h && v[2] === W[i].sill), 'vienas Ctrl+Z – grąžina visus tris', R);
  /* 3. „Pritaikyti šios angos dydį ir tipą visiems“ */
  await pg.evaluate((ids) => { N.EkAngos.clear(); N.App.select({ kind: 'opening', id: ids[0] }); ids.slice(1).forEach((id) => N.EkAngos.toggle(id)); const o = N.App.p.openings.find((q) => q.id === ids[2]); o.w = 110; o.h = 130; o.sill = 85; o.style = Object.keys(N.WIN_STYLES).find((k) => k !== o.style); N.App.commit(); N.App.select({ kind: 'opening', id: ids[2] }); }, ids);
  await pg.waitForTimeout(400);
  const st2 = await pg.evaluate((id) => N.App.p.openings.find((q) => q.id === id).style, ids[2]);
  chk(await pg.evaluate(() => N.EkAngos.sel().length === 3 && !!document.querySelector('#pb [data-ekoall]')), 'pažymėjimas išlieka, mygtukas „Pritaikyti … visiems“');
  await pg.click('#pb [data-ekoall]'); await pg.waitForTimeout(500);
  R = await pg.evaluate((ids) => ids.map((id) => { const o = N.App.p.openings.find((q) => q.id === id); return o ? [o.w, o.h, o.sill, o.style] : null; }), ids);
  chk(R.every((v) => v && v[0] === 110 && v[1] === 130 && v[2] === 85 && v[3] === st2), 'vienu paspaudimu – dydis ir tipas visiems pažymėtiems', R);
  /* 4. tipas visiems */
  const st3 = await pg.evaluate(() => Object.keys(N.WIN_STYLES).slice(-1)[0]);
  await pg.selectOption('#pb #f-ekomt', st3); await pg.waitForTimeout(500);
  R = await pg.evaluate((ids) => ids.map((id) => (N.App.p.openings.find((q) => q.id === id) || {}).style), ids);
  chk(R.every((s) => s === st3), `„Tipas visiems“ – ${st3}`, R);
  /* 5. paprastas spustelėjimas – pažymėjimas išvalomas */
  await clickW(W[0].x, W[0].y);
  chk(await pg.evaluate(() => N.EkAngos.sel().length === 0 && !document.querySelector('#svg .ek-osel')), 'spustelėjimas be Shift – lieka viena anga');
  /* 6. kartoti angą: kiekvienas spustelėjimas ant sienos – tokia pati anga */
  await pg.evaluate(() => N.App.select(null)); await pg.waitForTimeout(200);
  await clickW(W[0].x, W[0].y); await pg.waitForTimeout(200);
  await pg.click('#pb [data-ekorep]'); await pg.waitForTimeout(400);
  chk(await pg.evaluate(() => N.App.plan.tool === 'window' && !!N.EkAngos.repeating() && !!document.querySelector('#pb .ek-rep.on')), '„Kartoti šią angą“ – lango įrankis, skydelyje „Kartojama anga“');
  // laisvos išorės sienų vietos (be angų ±80 cm)
  const spots = await pg.evaluate(() => {
    const p = N.App.p, out = [];
    N.levelGeom(p, 0).walls.filter((w) => w.ext).forEach((w) => {
      const L = N.G.dist(w.a, w.b); if (L < 300) return;
      for (let f = 0.25; f <= 0.75; f += 0.25) { const c = [w.a[0] + (w.b[0] - w.a[0]) * f, w.a[1] + (w.b[1] - w.a[1]) * f]; if (!p.openings.some((o) => o.level === 0 && Math.hypot(o.x - c[0], o.y - c[1]) < (o.w || 90) / 2 + 90)) out.push(c); }
    });
    return out.slice(0, 2);
  });
  chk(spots.length === 2, 'rastos 2 laisvos sienų vietos', spots);
  const src = await pg.evaluate((id) => { const o = N.App.p.openings.find((q) => q.id === id); return { w: o.w, h: o.h, sill: o.sill, style: o.style, frame: o.frame }; }, W[0].id);
  const before = await pg.evaluate(() => N.App.p.openings.length);
  for (const c of spots) await clickW(c[0], c[1]);
  const after = await pg.evaluate(() => N.App.p.openings.slice(-2).map((o) => ({ w: o.w, h: o.h, sill: o.sill, style: o.style, frame: o.frame, kind: o.kind })));
  chk(await pg.evaluate(() => N.App.p.openings.length) === before + 2 && after.every((o) => o.kind === 'window' && o.w === src.w && o.h === src.h && o.sill === src.sill && o.style === src.style && o.frame === src.frame), '2 spustelėjimai ant sienos – 2 tokios pat angos (dydis, palangė, tipas, rėmas)', { src, after });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => !N.EkAngos.repeating()), 'Esc – kartojimas baigtas');
  /* 7. „Kartoti paskutinę“ lango įrankyje */
  await pg.click('#dock [data-tool="window"]'); await pg.waitForTimeout(400);
  chk(await pg.evaluate(() => !!document.querySelector('#pb [data-ekreplast]')), 'lango įrankyje – „Kartoti paskutinę“');
  await pg.click('#pb [data-ekreplast]'); await pg.waitForTimeout(300);
  chk(await pg.evaluate(() => !!N.EkAngos.repeating() && N.App.plan.tool === 'window'), '„Kartoti paskutinę“ – įjungtas kartojimas');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  /* 8. durys: dvi pažymėtos, dydis visiems */
  const D = await pg.evaluate(() => N.App.p.openings.filter((o) => o.kind === 'door' && o.level === 0).map((o) => ({ id: o.id, x: o.x, y: o.y, w: o.w })));
  if (D.length >= 2) {
    await pg.evaluate(() => N.App.select(null));
    await clickW(D[0].x, D[0].y); await clickW(D[1].x, D[1].y, 'Shift');
    const ok = await pg.evaluate(() => N.EkAngos.sel().length === 2);
    if (ok) { await pg.fill('#pb #f-ekomsz', '80×205'); await pg.press('#pb #f-ekomsz', 'Enter'); await pg.waitForTimeout(500); }
    R = await pg.evaluate((ids) => ids.map((id) => { const o = N.App.p.openings.find((q) => q.id === id); return o ? [o.w, o.h] : null; }), D.slice(0, 2).map((d) => d.id));
    chk(ok && R.every((v) => v && v[0] === 80 && v[1] === 205), 'durys: 2 pažymėtos, „80×205“ visoms', R);
  } else chk(true, 'durų mažiau nei 2 – praleista');
  chk(!A.log.err.filter((e) => !/HTTP 404/.test(e)).length, 'be klaidų konsolėje', A.log.err.slice(0, 4));
  await A.close();
  console.log(`EKRANAS ANGOS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
