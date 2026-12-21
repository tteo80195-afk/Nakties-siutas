/* VARIANTAI: katalogas PROGRAMOS skydelyje (P „Rinktis iš katalogo“, kaip vartotojas): pažymimas objektas → mygtukas → dialogas →
   paieška filtruoja RAŠANT (be Enter) → paspaudus kortelę ir „Pasirinkti“ pasikeičia: 3D (medžiagos / geometrijos parašas), kaina IR žyma skydelyje.
   Be to: mygtuko skaičius = dialogo „Rasta“. Kiekviena katalogo kategorija – atskirai; kuri nepakeičia, ta krenta.
   Paleidimas: node tests/variantai-skydelis.js (~3 min) */
const L = require('./kokybe/lib.js');
let bad = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) { bad++; console.log('KLAIDA: ' + m + (i == null ? '' : ' ' + JSON.stringify(i).slice(0, 300))); } };
/* kainos pokytis negalimas tik ten, kur pakeitimas kainyne kainuoja tiek pat (pvz. dažai → kiti dažai) – pažymėta */
const CASES = [
  ['grindys (epoksidinės)', /grind/i, 'epoks', () => { const r = N.App.p.rooms.find((x) => x.type === 'living'); return { sel: { kind: 'room', id: r.id }, lvl: r.level }; }, {}],
  ['sienos (tapetai)', /sien/i, 'tapet', () => { const r = N.App.p.rooms.find((x) => x.type === 'living'); return { sel: { kind: 'room', id: r.id }, lvl: r.level }; }, {}],
  ['lubos (medinės)', /lub/i, 'medin', () => { const r = N.App.p.rooms.find((x) => x.type === 'living'); return { sel: { kind: 'room', id: r.id }, lvl: r.level }; }, {}],
  ['langas (aliuminis)', /lang/i, 'aliumin', () => { const o = N.App.p.openings.find((x) => x.kind === 'window'); return { sel: { kind: 'opening', id: o.id }, lvl: o.level }; }, {}],
  ['durys', /dur/i, 'pivot', () => { const o = N.App.p.openings.find((x) => x.kind === 'door' && (N.DOOR_TYPES[x.type] || {}).ext); return { sel: { kind: 'opening', id: o.id }, lvl: o.level }; }, {}],
  ['laiptai (U formos)', /laipt/i, 'U formos', () => { const it = N.App.p.items.find((x) => (N.ITEMS[x.cat] || {}).stairs); return { sel: { kind: 'item', id: it.id }, lvl: it.level }; }, {}],
  ['virtuvė', /virtuv/i, 'U formos', () => { const it = N.App.p.items.find((x) => /^kit-/.test(x.cat)); return { sel: { kind: 'item', id: it.id }, lvl: it.level }; }, { tagSel: () => { const it = N.App.p.items.find((x) => x.kg); return { kind: 'room', id: it.kg }; } }],
  ['vonia (komplektas)', /vonio|vonia/i, 'komplektas', () => { const r = N.App.p.rooms.find((x) => x.type === 'bath'); return { sel: { kind: 'room', id: r.id }, lvl: r.level }; }, {}],
];
(async () => {
  const A = await L.open(); await L.openTpl(A.pg, 'dviaukstis-180');
  for (const [name, re, term, selFn, o] of CASES.filter((c) => !process.argv[2] || c[0].includes(process.argv[2]))) {
    const s = await A.pg.evaluate(async ([selSrc]) => { const f = new Function('return (' + selSrc + ')()'); const x = f(); N.App.setLevel(x.lvl); N.App.select(x.sel); N.App.renderPanel(); await new Promise((r) => setTimeout(r, 900)); return x.sel; }, [String(selFn)]);
    const btn = await A.pg.evaluate((src) => { const re = new RegExp(src, 'i'); const b = [...document.querySelectorAll('[data-vk]')].find((x) => re.test(x.textContent) && (x.offsetParent || x.getClientRects().length)); if (!b) return null; const m = b.textContent.match(/\((\d+)\)/); b.click(); return { t: b.textContent.trim(), n: m ? +m[1] : null }; }, re.source);
    ok(!!btn, name + ': skydelyje yra katalogo mygtukas');
    if (!btn) continue;
    await A.pg.waitForSelector('.vk-kort', { timeout: 40000 }).catch(() => {});
    await A.pg.waitForTimeout(1200);
    const dlg = await A.pg.evaluate(() => ({ viso: +document.querySelector('.vk-viso').textContent, cards: document.querySelectorAll('.vk-kort').length }));
    ok(btn.n == null || btn.n === dlg.viso, name + ': mygtuko skaičius = dialogo „Rasta“ (' + btn.n + ' vs ' + dlg.viso + ')');
    /* paieška rašant: įvedama su „input“ įvykiu, be Enter / blur */
    await A.pg.fill('.vk input[type=search]', term); await A.pg.waitForFunction((t) => +document.querySelector('.vk-viso').textContent < t, dlg.viso, { timeout: 20000 }).catch(() => {}); await A.pg.waitForTimeout(300);
    const after = await A.pg.evaluate(() => ({ viso: +document.querySelector('.vk-viso').textContent, cards: document.querySelectorAll('.vk-kort').length }));
    if (process.env.DEBUG) console.log('   pirmos kortelės:', await A.pg.evaluate(() => [...document.querySelectorAll('.vk-kort b')].slice(0, 3).map((b) => b.textContent)));
    const prRows = await A.pg.evaluate((t) => [...document.querySelectorAll('.vk-kort b')].slice(0, 6).map((b) => b.textContent.toLowerCase()), term);
    ok(after.cards > 0 && (after.viso < dlg.viso || prRows.every((x) => x.includes(term.toLowerCase().split(' ')[0]))), name + ': paieška „' + term + '“ filtruoja rašant (' + dlg.viso + ' → ' + after.viso + ')', after);
    if (!after.cards) continue;
    const snap = () => A.pg.evaluate(() => { let h = 0; N.App.v3.root.traverse((x) => { if (!x.isMesh || !x.material) return; const m = [].concat(x.material)[0], g = x.geometry && x.geometry.attributes && x.geometry.attributes.position; let k = (m.color ? m.color.getHex() : 0) * 7 + (m.map ? m.map.uuid.length * 13 + (m.map.image && m.map.image.width || 0) + m.map.uuid.charCodeAt(0) * 3 + m.map.uuid.charCodeAt(5) : 0) + (g ? g.count : 0) * 3; k = Math.imul(k ^ (k >>> 15), 2246822519); h = (h + k) | 0; }); return { price: Math.round(N.Core.derive(N.App.p).price.total), scene: h }; });
    const b0 = await snap();
    /* kortelė su kitokiu pavadinimu nei dabartinė žyma */
    const picked = await A.pg.evaluate(async () => { const c = document.querySelector('.vk-kort'); const nm = c.querySelector('b').textContent; c.click(); await new Promise((r) => setTimeout(r, 500)); const pk = [...document.querySelectorAll('.vk-det .vk-btn')].find((x) => /pasirinkti/i.test(x.textContent)); if (!pk) return null; pk.click(); await new Promise((r) => setTimeout(r, 2500)); return nm; });
    ok(!!picked, name + ': kortelėje yra „Pasirinkti“');
    const b1 = await snap();
    ok(b1.scene !== b0.scene, name + ': pasikeitė 3D (' + b0.scene + ' → ' + b1.scene + ')');
    if (!o.kainaTa) ok(b1.price !== b0.price, name + ': pasikeitė kaina (' + b0.price + ' → ' + b1.price + ' €)');
    const tagSel = o.tagSel ? await A.pg.evaluate((src) => new Function('return (' + src + ')()')(), String(o.tagSel)) : s;
    const tag = await A.pg.evaluate(async (sel) => { N.App.select(null); N.App.select(sel); N.App.renderPanel(); await new Promise((r) => setTimeout(r, 700)); return document.querySelector('#pb').innerText; }, tagSel);
    ok(picked && tag.includes(String(picked).slice(0, 24)), name + ': skydelyje žyma „' + String(picked).slice(0, 40) + '“');
    console.log('  ' + name + ': ' + String(picked).slice(0, 50) + ' | ' + b0.price + ' → ' + b1.price + ' €');
    await A.pg.evaluate(() => { const x = document.querySelector('.vkx'); if (x) x.click(); });
  }
  await A.close();
  console.log(bad ? 'VARIANTAI skydelis: ' + bad + ' klaidų' : 'VARIANTAI skydelis: OK (' + n + ' patikrų)');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('KLAIDA: ' + e.stack); process.exit(1); });
