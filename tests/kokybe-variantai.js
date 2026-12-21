/* KOKYBĖ 12: variantų katalogas programoje (BAIGTA 16).
   Riba: atidarius Langas / Durys / Laiptai / Grindys / Virtuvė / Vonia matosi ≥ 10 skirtingų gaminių (ne priedų), pasirinkus keičiasi 3D ir kaina.
   (A) Pagrindinė programa (index.html): pažymimas tos kategorijos objektas (langas, durys, laiptai, kambario grindys, virtuvės baldas,
       vonia), atidaromas jo skydelis – ieškoma variantų katalogo (N.VariantaiUI kortelės .vk-kort arba mygtukas „…katalog…“ / „Variantai“).
       Jei yra – pasirenkama kita kortelė: turi pasikeisti kaina (N.Shell.price) ir 3D (scena perstatyta).
   (B) Katalogo puslapis (variantai-katalogas.html): kiekvienoje kategorijoje pirmosios 48 kortelės – kiek skirtingų gaminių ir
       kiek skirtingų vaizdų (canvas taškų santrauka); riba ≥ 10 skirtingų vaizdų.
   Trukmė ~1 min. */
const L = require('./kokybe/lib.js');
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = L.checker('kokybe-variantai');
const KAT = { langai: 'langas', durys: 'durys', laiptai: 'laiptai', grindys: 'grindys', virtuves: 'virtuvė', vonios: 'vonia' };

(async () => {
  const t0 = Date.now();
  // (A)
  const A = await L.open();
  await L.openTpl(A.pg, 'dviaukstis-180');
  const a = await A.pg.evaluate(async () => {
    const p = N.App.p, out = {}, loaded = !!N.VariantaiUI;
    const sels = {
      langai: () => { const o = p.openings.find((x) => x.kind === 'window'); return o && { kind: 'opening', id: o.id }; },
      durys: () => { const o = p.openings.find((x) => x.kind === 'door'); return o && { kind: 'opening', id: o.id }; },
      laiptai: () => { const it = p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs); return it && { kind: 'item', id: it.id }; },
      grindys: () => { const r = p.rooms.find((x) => !N.isOutdoor(x) && /living/.test(x.type)) || p.rooms[0]; return { kind: 'room', id: r.id }; },
      virtuves: () => { const it = p.items.find((i) => /^kit-/.test(i.cat)); return it && { kind: 'item', id: it.id }; },
      vonios: () => { const it = p.items.find((i) => /bathtub|shower|sink|vanity/.test(i.cat)); return it && { kind: 'item', id: it.id }; },
    };
    for (const [k, f] of Object.entries(sels)) {
      const sel = f(); if (!sel) { out[k] = { err: 'nėra objekto' }; continue; }
      N.App.select(sel); if (N.App.renderPanel) N.App.renderPanel();
      await new Promise((r) => setTimeout(r, 300));
      const panel = document.querySelector('#panel, .panel, [data-panel], aside') || document.body;
      let cards = panel.querySelectorAll('.vk-kort').length;
      const btn = [...panel.querySelectorAll('button')].find((b) => /katalog|variant|keisti gamin/i.test(b.textContent));
      if (!cards && btn) { btn.click(); await new Promise((r) => setTimeout(r, 800)); cards = document.querySelectorAll('.vk-kort').length; }
      let changed = null;
      if (cards > 1) {
        const pr0 = N.Shell.price().total, b0 = N.App.v3.buildMs;
        const card = document.querySelectorAll('.vk-kort')[1]; card.click(); await new Promise((r) => setTimeout(r, 400));
        const pick = [...document.querySelectorAll('.vk-det button, .vk button')].find((b) => /pasirinkti/i.test(b.textContent)); if (pick) pick.click();
        await new Promise((r) => setTimeout(r, 1200));
        changed = { price: N.Shell.price().total !== pr0, d3: N.App.v3.buildMs !== b0 };
      }
      out[k] = { cards, btn: btn ? btn.textContent.trim().slice(0, 40) : '', changed };
    }
    return { loaded, out };
  });
  await A.close();
  for (const k of Object.keys(KAT)) {
    const x = a.out[k] || {};
    R.chk(x.cards >= 10, `(A) ${KAT[k]}: programos skydelyje ≥ 10 gaminių (yra ${x.cards || 0}${x.err ? ', ' + x.err : ''}${a.loaded ? '' : '; N.VariantaiUI index.html neįkeltas'})`, 'V', x);
    if (x.cards >= 2) R.chk(x.changed && x.changed.price && x.changed.d3, `(A) ${KAT[k]}: pasirinkus kitą gaminį keičiasi kaina ir 3D`, 'V', x.changed);
  }
  // (B) katalogo puslapis (serveris nuo repozitorijos šaknies – puslapis skaito ../data/katalogas/)
  const T = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css' };
  const srv = http.createServer((q, s) => { const p = path.join(L.ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(L.ROOT)) { s.writeHead(403); return s.end(); } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  await new Promise((r) => srv.once('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  for (const k of Object.keys(KAT)) {
    await pg.goto(`http://localhost:${srv.address().port}/app/variantai-katalogas.html?kategorija=${k}`, { timeout: 60000 });
    await pg.waitForFunction(() => document.querySelectorAll('.vk-kort').length > 0, null, { timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const r = await pg.evaluate(() => {
      const cs = [...document.querySelectorAll('.vk-kort')].slice(0, 48);
      const h = (c) => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x = 0; for (let i = 0; i < d.length; i += 97) x = (x * 31 + d[i]) >>> 0; return x; } catch (e) { return c.toDataURL().length; } };
      const imgs = new Set(), names = new Set();
      cs.forEach((k) => { const c = k.querySelector('canvas'); if (c) imgs.add(h(c)); names.add((k.querySelector('b, h3, .vk-pav, strong') || k).textContent.trim().slice(0, 50)); });
      return { n: cs.length, imgs: imgs.size, names: names.size, total: (document.querySelector('.vk-n, .vk-viso') || {}).textContent || '' };
    });
    console.log(`(B) ${KAT[k]}: ${r.imgs} skirtingų vaizdų iš ${r.n}, pavadinimų ${r.names}`);
    R.chk(r.imgs >= 10, `(B) katalogas „${KAT[k]}“: skirtingų vaizdų ${r.imgs} iš ${r.n} (≥ 10), skirtingų pavadinimų ${r.names}`, 'V', r);
  }
  R.chk(!errs.length, `(B) katalogo puslapis be klaidų`, 'V', errs.slice(0, 2).join(' | '));
  await b.close(); srv.close();
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
})().catch((e) => { console.log('KOKYBE-VARIANTAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
