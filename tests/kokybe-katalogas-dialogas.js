/* KOKYBĖ 15: „Rinktis iš katalogo“ langas (#vkdlg) uždarius nebeblokuoja ekrano (koordinatorius: f5af – po uždarymo #vkdlg lieka per
   visą ekraną: eilutinis display:flex, close() nustato tik hidden; naktis-cedreo klaidą atsitiktinai uždengia fable-viskas.js CSS).
   Kiekvienam uždarymo būdui (× / „Uždaryti“, Esc, pasirinkus prekę):
     (1) #vkdlg nematomas: offsetWidth === 0 (arba elemento nėra);
     (2) tikras paspaudimas pele į mygtuką po juo (3D „Pirmu asmeniu“) pasiekia mygtuką: elementFromPoint – tas mygtukas,
         paspaudus kamera persijungia.
   Du variantai: (A) kaip yra; (B) be „Fable“ CSS (pašalinus #fable-css) – parodo, ar pati klaida ui-variantai.js ištaisyta.
   Kitai versijai: APP_ROOT=<kopija>/app node tests/kokybe-katalogas-dialogas.js. Trukmė ~1 min. */
const L = require('./kokybe/lib.js');
const R = L.checker('kokybe-katalogas-dialogas');

(async () => {
  const t0 = Date.now();
  for (const variant of ['kaip yra', 'be Fable CSS']) {
    const A = await L.open({ viewport: { width: 1440, height: 900 } });
    const pg = A.pg;
    await L.openTpl(pg, 'dviaukstis-180');
    await pg.evaluate(() => N.App.setCamType('top'));
    for (const how of ['×', 'Esc', 'pasirinkus prekę']) {
      if (variant === 'be Fable CSS') await pg.evaluate(() => { const s = document.getElementById('fable-css'); if (s) s.remove(); });
      const opened = await pg.evaluate(async () => {
        const p = N.App.p, o = p.openings.find((x) => x.kind === 'window');
        N.App.select({ kind: 'opening', id: o.id }); if (N.App.renderPanel) N.App.renderPanel();
        await new Promise((r) => setTimeout(r, 400));
        const vis = (e) => !!(e.offsetParent || e.getClientRects().length);
        const b = [...document.querySelectorAll('[data-vk]')].filter(vis).find((x) => /lang/i.test(x.textContent));
        if (!b) return 'nėra mygtuko „Rinktis iš katalogo – Langas“';
        b.click();
        for (let i = 0; i < 60 && !document.querySelectorAll('#vkdlg .vk-kort').length; i++) await new Promise((r) => setTimeout(r, 250));
        return document.querySelectorAll('#vkdlg .vk-kort').length ? '' : 'katalogas neatsidarė';
      });
      if (opened) { R.chk(false, `[${variant}] ${how}: ${opened}`, 'P'); continue; }
      if (how === '×') await pg.evaluate(() => { const d = document.getElementById('vkdlg'); const b = [...d.querySelectorAll('button')].find((x) => /×|✕|uždaryti/i.test(x.textContent + ' ' + (x.title || '') + ' ' + (x.getAttribute('aria-label') || ''))); if (b) b.click(); });
      else if (how === 'Esc') await pg.keyboard.press('Escape');
      else await pg.evaluate(async () => { const d = document.getElementById('vkdlg'); d.querySelectorAll('.vk-kort')[1].click(); await new Promise((r) => setTimeout(r, 500)); const b = [...d.querySelectorAll('button')].find((x) => /pasirinkti/i.test(x.textContent) && (x.offsetParent || x.getClientRects().length)); if (b) b.click(); });
      await pg.waitForTimeout(800);
      const st = await pg.evaluate(() => { const d = document.getElementById('vkdlg'); const b = document.querySelector('#v3cam [data-cam="first"]'); const r = b ? b.getBoundingClientRect() : null; const at = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null; return { w: d ? d.offsetWidth : 0, hidden: d ? d.hidden : null, disp: d ? getComputedStyle(d).display : 'nėra', btn: r ? [r.left + r.width / 2, r.top + r.height / 2] : null, hit: !!(at && b && (at === b || b.contains(at))), top: at ? (at.id || at.className || at.tagName).toString().slice(0, 40) : '' }; });
      R.chk(st.w === 0, `[${variant}] uždarius „${how}“: #vkdlg nematomas (offsetWidth ${st.w}, display ${st.disp}, hidden ${st.hidden})`, 'P', st);
      let clicked = false;
      if (st.btn) { await pg.mouse.click(st.btn[0], st.btn[1]); await pg.waitForTimeout(600); clicked = await pg.evaluate(() => N.App.v3.camType === 'first'); await pg.evaluate(() => N.App.setCamType('top')); await pg.waitForTimeout(300); }
      R.chk(st.hit && clicked, `[${variant}] uždarius „${how}“: paspaudimas pasiekia mygtuką po langu (viršuje ${st.top || '–'}, kamera ${clicked ? 'persijungė' : 'NEpersijungė'})`, 'P', st);
    }
    await A.close();
  }
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
})().catch((e) => { console.log('KOKYBE-KATALOGAS-DIALOGAS: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
