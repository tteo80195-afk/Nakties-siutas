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
      vonios: () => { const it = p.items.find((i) => /bathtub/.test(i.cat)) || p.items.find((i) => /shower|vanity/.test(i.cat)); return it && { kind: 'item', id: it.id }; },
      voniosKambarys: () => { const r = p.rooms.find((x) => x.type === 'bath'); return r && { kind: 'room', id: r.id }; },
    };
    for (const [k, f] of Object.entries(sels)) {
      const sel = f(); if (!sel) { out[k] = { err: 'nėra objekto' }; continue; }
      N.App.select(sel); if (N.App.renderPanel) N.App.renderPanel();
      await new Promise((r) => setTimeout(r, 400));
      const vis = (e) => !!(e.offsetParent || e.getClientRects().length);
      const CRE = { langai: /lang/i, durys: /dur/i, laiptai: /laipt/i, grindys: /grind/i, virtuves: /virtuv/i, vonios: /vonio|vonia|santechn/i, voniosKambarys: /vonio|vonia|santechn/i }[k];
      const btns = [...document.querySelectorAll('[data-vk]')].filter(vis);
      const btn = btns.find((b) => CRE.test(b.textContent)) || [...document.querySelectorAll('button')].filter(vis).find((b) => /iš katalogo|katalog/i.test(b.textContent));
      let cards = 0, imgs = 0, changed = null;
      if (btn) {
        btn.click();
        for (let i = 0; i < 60 && !document.querySelectorAll('.vk-kort').length; i++) await new Promise((r) => setTimeout(r, 250));
        await new Promise((r) => setTimeout(r, 1500));
        const cs = [...document.querySelectorAll('.vk-kort')].filter(vis); cards = cs.length;
        const h = (c) => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x = 0; for (let i = 0; i < d.length; i += 97) x = (x * 31 + d[i]) >>> 0; return x; } catch (e) { return 0; } };
        imgs = new Set(cs.slice(0, 48).map((k) => k.querySelector('canvas')).filter(Boolean).map(h)).size;
        if (cards > 1) {
          const pr0 = N.Shell.price().total, b0 = N.App.v3.buildMs, s0 = JSON.stringify(N.App.p.openings.concat(N.App.p.items, N.App.p.rooms).map((x) => x.variant || null));
          cs[1].click(); await new Promise((r) => setTimeout(r, 600));
          const pick = [...document.querySelectorAll('.vk-det button, .vk button')].filter(vis).find((b) => /pasirinkti/i.test(b.textContent)); if (pick) pick.click();
          await new Promise((r) => setTimeout(r, 2000));
          changed = { price: N.Shell.price().total !== pr0, d3: N.App.v3.buildMs !== b0, model: JSON.stringify(N.App.p.openings.concat(N.App.p.items, N.App.p.rooms).map((x) => x.variant || null)) !== s0, pick: !!pick };
        }
        const close = [...document.querySelectorAll('dialog button, .vkbox button')].find((b) => /uždaryti|×|✕/i.test(b.textContent)); if (close) close.click();
        const dl = document.querySelector('dialog[open]'); if (dl && dl.close) dl.close();
      }
      out[k] = { cards, imgs, btn: btn ? btn.textContent.trim().slice(0, 40) : '', changed };
    }
    return { loaded, out };
  });
  await A.close();
  if (a.out.vonios && !a.out.vonios.cards && a.out.voniosKambarys && a.out.voniosKambarys.cards) a.out.vonios = Object.assign({ via: 'vonios kambario skydelis' }, a.out.voniosKambarys);
  for (const k of Object.keys(KAT)) {
    const x = a.out[k] || {};
    console.log(`(A) ${KAT[k]}: mygtukas „${x.btn || '–'}“${x.via ? ' (' + x.via + ')' : ''}, gaminių ${x.cards || 0}, skirtingų vaizdų ${x.imgs || 0}, pasirinkus ${JSON.stringify(x.changed)}`);
    R.chk(x.cards >= 10 && x.imgs >= 10, `(A) ${KAT[k]}: programoje „${x.btn || 'katalogo mygtuko nėra'}“ – gaminių ${x.cards || 0}, skirtingų vaizdų ${x.imgs || 0} (≥ 10)${x.err ? ', ' + x.err : ''}`, 'V', x);
    if (x.cards >= 2) R.chk(x.changed && x.changed.price && x.changed.d3, `(A) ${KAT[k]}: pasirinkus kitą gaminį keičiasi kaina ir 3D (${JSON.stringify(x.changed)})`, 'V', x.changed);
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
  // (C) visos katalogo kategorijos: kiek turi ≥ 10 skirtingų vaizdų pirmose 48 kortelėse
  await pg.goto(`http://localhost:${srv.address().port}/app/variantai-katalogas.html`, { timeout: 60000 });
  await pg.waitForFunction(() => window.N && N.Variantai && N.Variantai.kategorijos, null, { timeout: 20000 }).catch(() => {});
  const allK = await pg.evaluate(() => Object.keys(N.Variantai.KATEGORIJOS || {}).filter((k) => k !== 'medziagos'));
  const per = [];
  for (const k of allK) {
    await pg.goto(`http://localhost:${srv.address().port}/app/variantai-katalogas.html?kategorija=${k}`, { timeout: 60000 });
    await pg.waitForFunction(() => document.querySelectorAll('.vk-kort').length > 0, null, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(1800);
    const n = await pg.evaluate(() => { const h = (c) => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x = 0; for (let i = 0; i < d.length; i += 97) x = (x * 31 + d[i]) >>> 0; return x; } catch (e) { return 0; } }; return new Set([...document.querySelectorAll('.vk-kort')].slice(0, 48).map((k) => k.querySelector('canvas')).filter(Boolean).map(h)).size; });
    per.push([k, n]);
  }
  const good = per.filter((x) => x[1] >= 10);
  console.log(`(C) kategorijų su ≥ 10 skirtingų vaizdų: ${good.length} iš ${per.length} – ${per.map((x) => x[0] + ' ' + x[1]).join(', ')}`);
  R.chk(good.length === per.length, `(C) kategorijų su ≥ 10 tikrų skirtingų: ${good.length} iš ${per.length}`, 'V', per.filter((x) => x[1] < 10).map((x) => x[0] + ' ' + x[1]).join(', '));
  R.chk(!errs.length, `(B) katalogo puslapis be klaidų`, 'V', errs.slice(0, 2).join(' | '));
  await b.close(); srv.close();
  console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  R.summary();
})().catch((e) => { console.log('KOKYBE-VARIANTAI: KRENTA – testas lūžo: ' + e.message); process.exit(1); });
