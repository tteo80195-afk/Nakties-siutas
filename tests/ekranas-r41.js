/* R41 (VIDUS): su pirmo paleidimo gidu pradžios ekrano 3D fonas siekia lango apačią, o kortelė nedengia mygtukų. node tests/ekranas-r41.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-r41');
(async () => {
  for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 390, height: 800 }]) {
    const A = await L.open({ viewport: vp });
    await A.pg.evaluate(() => { N.Mission.start(); });
    await A.pg.waitForTimeout(2500);
    const r = await A.pg.evaluate(async () => {
      const st = document.querySelector('#start'), media = [st.querySelector('.us-home')].filter((e) => /url\(/.test(getComputedStyle(e).backgroundImage)); // fonas su namu – .us-home paveikslas
      const bottom = Math.max(0, ...media.map((e) => Math.round(e.getBoundingClientRect().bottom)));
      const card = [...document.body.querySelectorAll('[class*="ms-"]')].find((e) => e !== document.body && /Pirmo paleidimo gidas/.test(e.textContent) && e.getBoundingClientRect().height > 80);
      const top = card ? card.getBoundingClientRect().top : 0;
      const covered = [];
      for (const b of st.querySelectorAll('button, a')) {
        if (!b.offsetParent) continue;
        b.scrollIntoView({ block: 'center' });
        const q = b.getBoundingClientRect();
        if (q.bottom > (card ? card.getBoundingClientRect().top : innerHeight) + 1) covered.push(b.textContent.trim().slice(0, 20));
      }
      for (const e of [st, ...st.querySelectorAll('*')]) if (e.scrollTop) e.scrollTop = 0;
      return { n: media.length, bottom, H: innerHeight, top: Math.round(top), covered };
    });
    if (vp.width >= 700) R.chk(r.n > 0 && r.bottom >= r.H - 2, `${vp.width}×${vp.height}: 3D fonas iki apačios (baigiasi ${r.bottom} iš ${r.H})`, 'EKRANAS');
    R.chk(r.top > 0 && !r.covered.length, `${vp.width}×${vp.height}: gido kortelė nedengia pradžios mygtukų`, 'EKRANAS', r.covered.join(' | '));
    if (vp.width === 1440) await A.pg.screenshot({ path: process.env.KADRAS || require('path').join(require('os').tmpdir(), 'r41.png') });
    await A.close();
  }
  R.summary();
})().catch((e) => { console.log('EKRANAS-R41: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
