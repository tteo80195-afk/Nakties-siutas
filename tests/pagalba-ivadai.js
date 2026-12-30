/* PRODUKTAS: visi 4 įvado keliai tikrais paspaudimais (pelė 1440×900, pirštas 390×844).
   Paspaudžiama į paryškinimo žiedo vidurį – taip patikrinama ir tai, kad mygtuko neuždengia kortelė.
   Paleidimas: node tests/pagalba-ivadai.js [desktop|phone] [plan|arch|build|maker]; kadrai – PGI_SHOTS=aplankas. */
const { chromium } = require('playwright');
const { serve } = require('./pagalba-srv');
const path = require('path'), fs = require('fs');
const VIEWS = { desktop: { viewport: { width: 1440, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } };
const SHOTS = process.env.PGI_SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL ' + m); } return c; };

(async () => {
  const srv = await serve();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const only = process.argv.slice(2);
  for (const [vn, vo] of Object.entries(VIEWS)) {
    if (only[0] && only[0] !== vn) continue;
    for (const role of ['plan', 'arch', 'build', 'maker']) {
      if (only[1] && only[1] !== role) continue;
      const ctx = await b.newContext(vo);
      const pg = await ctx.newPage();
      pg.setDefaultTimeout(60000);
      const errs = [];
      pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      pg.on('pageerror', (e) => errs.push(e.message));
      await pg.goto(srv.url);
      await pg.waitForFunction(() => window.N && N.App && document.querySelector('.pgi-roles'));
      await pg.waitForTimeout(3000);
      const press = async (x, y) => (vn === 'phone' ? pg.touchscreen.tap(x, y) : pg.mouse.click(x, y));
      const shot = async (n) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${role}-${vn}-${n}.png`), timeout: 90000 }); };
      console.log(vn, role);
      const chip = await pg.locator(`#start [data-pgirole="${role}"]`);
      await chip.scrollIntoViewIfNeeded();
      const cb = await chip.boundingBox();
      if (!ok(cb, 'įvado mygtuko nematyti')) { await ctx.close(); continue; }
      ok(cb.height >= (vn === 'phone' ? 44 : 30), `mygtuko aukštis ${cb.height}`);
      await press(cb.x + cb.width / 2, cb.y + cb.height / 2);
      let last = -1, same = 0, steps = 0;
      for (let guard = 0; guard < 30; guard++) {
        await pg.waitForTimeout(900);
        const c = await pg.evaluate(() => N.PagalbaIvadas.current());
        if (!ok(c, 'įvadas dingo')) break;
        if (c.done) break;
        if (c.i !== last) { last = c.i; same = 0; steps++; await shot(String(c.i + 1)); }
        else if (++same > 8) { ok(false, `užstrigo ${c.i + 1} žingsnyje`); await shot('stuck'); break; }
        // „Nubraižykite kambarį“: įrankis pasirinktas – dabar tempiama 2D plane (tikra pelė / pirštas)
        const tool = await pg.evaluate(() => N.PagalbaIvadas.ROLES[N.PagalbaIvadas.current().key].steps[N.PagalbaIvadas.current().i] === 'room' && !!document.querySelector('[data-tool="room"].on'));
        if (tool) {
          const r = await pg.locator('#svg').boundingBox();
          const x0 = r.x + r.width * 0.3, y0 = r.y + r.height * 0.3, x1 = r.x + r.width * 0.7, y1 = r.y + r.height * 0.55;
          if (vn === 'phone') {
            const cdp = await ctx.newCDPSession(pg);
            const ev = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
            await ev('touchStart', x0, y0); for (let k = 1; k <= 6; k++) await ev('touchMove', x0 + (x1 - x0) * k / 6, y0 + (y1 - y0) * k / 6); await ev('touchEnd');
          } else { await pg.mouse.move(x0, y0); await pg.mouse.down(); await pg.mouse.move(x1, y1, { steps: 6 }); await pg.mouse.up(); }
          continue;
        }
        const ring = await pg.locator('.pgi-ring').boundingBox().catch(() => null);
        if (!ring) continue;
        const x = ring.x + ring.width / 2, y = ring.y + ring.height / 2;
        const hit = await pg.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && !e.closest('.pgi-card') ? e.outerHTML.slice(0, 80) : null; }, [x, y]);
        if (!ok(hit, `${c.i + 1} žingsnis: paryškintą mygtuką dengia kortelė`)) { await shot('cover'); break; }
        await press(x, y);
      }
      const c = await pg.evaluate(() => N.PagalbaIvadas.current());
      ok(c && c.done, 'kelias nebaigtas');
      await shot('end');
      const res = await pg.evaluate((r) => ({ seen: !!N.PagalbaIvadas.seen()[r], card: !!document.querySelector('.pgi-card'), rooms: N.App.p ? N.App.p.rooms.length : 0, levels: N.App.p ? N.App.p.levels.length : 0, ver: N.App.p && N.App.p.ui && N.App.p.ui.version }), role);
      console.log('  ', steps, 'žingsniai', JSON.stringify(res));
      ok(res.seen && res.card, 'pabaigos kortelės ar įrašo nėra');
      if (role === 'arch') ok(res.rooms >= 1 && res.levels >= 2, 'architekto kelyje nėra kambario ar 2 aukšto');
      if (role === 'build' || role === 'arch') ok(res.ver === 'builder', 'versija ne „Statybininkams“');
      ok(!errs.length, 'konsolė: ' + errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
  }
  await b.close(); srv.close();
  console.log(fails ? fails + ' klaidos' : 'PASS');
  process.exit(fails ? 1 : 0);
})();
