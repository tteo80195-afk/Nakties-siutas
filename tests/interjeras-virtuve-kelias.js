/* R7–R9 (VIDUS): virtuvės planuotojas randamas iš karto; suplanavus kamera žiūri į virtuvę; nepavykus – pasakoma kas netelpa. node tests/interjeras-virtuve-kelias.js */
const L = require('./kokybe/lib.js');
const R = L.checker('interjeras-virtuve-kelias');
(async () => {
  const A = await L.open({ viewport: { width: 1280, height: 800 } });
  await A.pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
  await A.pg.waitForTimeout(2000);
  await A.pg.evaluate(() => { const A = N.App; A.setStep('finish'); A.select({ kind: 'room', id: A.p.rooms.find((q) => /Virtuv/.test(q.name)).id }); });
  await A.pg.waitForTimeout(1500);
  const seen = () => A.pg.evaluate(() => {
    const b = [...document.querySelectorAll('#pb [data-kmgo="auto"], #pb [data-kmjump]')][0];
    if (!b) return { vis: false, y: -1 };
    let sc = b.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 5 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    const r = b.getBoundingClientRect(), v = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    return { vis: r.top >= v.top && r.bottom <= Math.min(v.bottom, innerHeight) && r.height > 20, y: Math.round(r.top) };
  });
  let s = await seen();
  R.chk(s.vis, `R7: pažymėjus virtuvę planuotojo mygtukas matomas neslenkant (y ${s.y})`, 'INTERJERAS');
  const facing = () => A.pg.evaluate(() => {
    const A = N.App, v = A.v3, o = v.orbit, r = A.p.rooms.find((q) => /Virtuv/.test(q.name)), its = A.p.items.filter((i) => i.kg === r.id && i.km !== 'stool');
    if (!its.length || !v.inside()) return { n: its.length, deg: 999 };
    const kx = its.reduce((s, i) => s + i.x, 0) / its.length / 100, ky = its.reduce((s, i) => s + i.y, 0) / its.length / 100;
    const cam = v.cam.position, dir = v.cam.getWorldDirection(cam.clone());
    const a = Math.atan2(dir.z, dir.x), b = Math.atan2(ky - cam.z, kx - cam.x);
    return { n: its.length, deg: Math.round(Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180 / Math.PI) };
  });
  await A.pg.evaluate(() => { const b = document.querySelector('#pb [data-kmgo="auto"]'); if (b) b.click(); });
  await A.pg.waitForTimeout(2500);
  let f = await facing();
  R.chk(f.n > 0 && f.deg <= 25, `R8: suplanavus kamera žiūri į virtuvę (nuokrypis ${f.deg}°, modulių ${f.n})`, 'INTERJERAS');
  if (process.env.KADRAS) { await A.pg.waitForFunction(() => !/Statomas namas/.test(document.body.innerText), null, { timeout: 90000 }).catch(() => {}); await A.pg.waitForTimeout(6000); }
  await A.pg.screenshot({ path: process.env.KADRAS || require('path').join(require('os').tmpdir(), 'virtuve.png') });
  s = await seen();
  R.chk(s.vis, `R7: ir suplanavus mygtukas į planuotoją matomas neslenkant (y ${s.y})`, 'INTERJERAS');
  await A.pg.evaluate(() => { window.__toasts = []; const A = N.App, o = A.toast; A.toast = function (m, ...x) { window.__toasts.push(String(m)); return o.call(this, m, ...x); }; const b = document.querySelector('#pb [data-kmshape="L"]'); if (b) b.click(); });
  await A.pg.waitForTimeout(2000);
  const t = await A.pg.evaluate(() => {
    const bad = [...document.querySelectorAll('#pb .kmck.bad span')].map((e) => e.textContent);
    const el = document.querySelector('#pb .kmck.bad');
    return { toasts: window.__toasts.join(' | '), bad, top: el ? Math.round(el.getBoundingClientRect().top) : null, H: innerHeight };
  });
  if (!t.bad.length) R.chk(!/pažeidim/.test(t.toasts), 'R9: pažeidimų nėra – ir pranešimo apie juos nėra', 'INTERJERAS', t.toasts);
  else R.chk(t.bad.some((m) => t.toasts.includes(m.slice(0, 20))) && !/žr\. patikras/.test(t.toasts) && t.top > 0 && t.top < t.H, `R9: pranešime parašyta kas netelpa, patikra matoma (y ${t.top})`, 'INTERJERAS', t.toasts);
  R.summary();
  await A.close();
})().catch((e) => { console.log('INTERJERAS-VIRTUVE-KELIAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
