/* R11, R25 (VIDUS): tuščiame lape piešiama dideliame 2D vaizde (atidarius namą vėl didelis 3D), o „Atsisiųsti PDF“
   matomas „Dokumentuose“ iš karto. 1280×800 ir 1440×900. node tests/ekranas-r11-r25.js */
const L = require('./kokybe/lib.js');
const R = L.checker('ekranas-r11-r25');
(async () => {
  for (const vp of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
    const A = await L.open({ viewport: vp });
    const at = `${vp.width}×${vp.height}`;
    const look = () => A.pg.evaluate(() => {
      const main = document.querySelector('#main').getBoundingClientRect(), cv = document.querySelector('#cv').getBoundingClientRect();
      const card = [...document.querySelectorAll('h2')].find((h) => h.textContent === 'Nubraižykite pirmą kambarį');
      const box = card && card.parentElement.getBoundingClientRect();
      return { swap: document.querySelector('#main').classList.contains('swap'), plan: cv.width * cv.height / (main.width * main.height),
        card: box ? { covered: [...card.parentElement.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !b.contains(e); }).map((b) => b.textContent.trim()), w: box.width, in: box.left >= cv.left - 1 && box.right <= cv.right + 1 && box.top >= cv.top - 1 && box.bottom <= cv.bottom + 1 } : null };
    });
    await A.pg.evaluate(() => { N.App.setProject(N.newProject(), true); N.App.showStart(false); });
    await A.pg.waitForTimeout(2500);
    const blank = await look();
    R.chk(blank.plan > 0.5, `${at}: tuščiame lape 2D planas užima ${Math.round(blank.plan * 100)} % darbo srities su skydeliais (> 50 %)`, 'EKRANAS');
    R.chk(blank.card && blank.card.in && blank.card.w >= 320, `${at}: kortelė „Nubraižykite pirmą kambarį“ telpa plane, plotis ${blank.card ? Math.round(blank.card.w) : 0} px (≥ 320)`, 'EKRANAS');
    R.chk(blank.card && !blank.card.covered.length, `${at}: visi kortelės mygtukai paspaudžiami (uždengta: ${blank.card ? blank.card.covered.join(', ') || 0 : '?'})`, 'EKRANAS');
    await A.pg.evaluate(() => N.App.newFromTemplate('seimos-100'));
    await A.pg.waitForTimeout(700);
    const tpl = await look();
    R.chk(!tpl.swap && tpl.plan < 0.5, `${at}: atidarius namą didelis vaizdas vėl 3D`, 'EKRANAS', `swap ${tpl.swap}, planas ${Math.round(tpl.plan * 100)} %`);
    await A.pg.evaluate(() => N.App.setStep('docs'));
    await A.pg.waitForTimeout(700);
    const pdf = await A.pg.evaluate(() => [...document.querySelectorAll('#pb button')].filter((b) => /Atsisiųsti PDF/.test(b.textContent)).filter((b) => { const d = b.closest('details:not([open])'); const r = b.getBoundingClientRect(); return !d && r.width > 0 && r.bottom <= innerHeight && r.top >= 0; }).length);
    R.chk(pdf === 1, `${at}: „Atsisiųsti PDF“ matomas neslenkant ir neatveriant skyrių (${pdf})`, 'EKRANAS');
    await A.close();
  }
  R.summary();
})().catch((e) => { console.log('EKRANAS-R11-R25: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
