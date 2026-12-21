// EKRANAS – Statybininko „Kontrolė“ statybvietoje (STATYB statyb-kontrole.js + js/ekranas-kontrole.js), 390×844 ir 1600×900.
//  Telefone: dideli mygtukai (varnelė ≥ 28 px, punktas ≥ 44 px, pastaba ≥ 44 px ir 16 px šriftas, „Nuotrauka“ ≥ 44 px), be horizontalios slinkties;
//  pažymėjimas – STATYB p.statyb.qc; nuotrauka – tik šiame įrenginyje (IndexedDB, sumažinta ≤ 1600 px JPEG, jokių užklausų į tinklą, į projektą nepatenka),
//  lieka perkrovus; peržiūra ir „Ištrinti“ (du žingsniai); „Tik neatlikti“ paslepia atliktus.
// Paleidimas: node tests/ekranas-kontrole.js [kadrai]   (paskutinė eilutė „EKRANAS KONTROLĖ: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'kontrole');
const shots = process.argv[2] === 'kadrai';
if (shots) fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const ROW = '#dlg tr[data-qc-i]';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[390, 844], [1600, 900]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    const errs = [], reqs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    const url = 'http://localhost:' + srv.address().port + '/';
    await pg.goto(url);
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('nk-mission-off', '1'); localStorage.setItem('nk-mission', JSON.stringify({ on: false, i: 0, done: [], skipped: [] })); });
    await pg.reload(); await pg.waitForTimeout(1500);
    await pg.evaluate(() => N.App.newFromTemplate('seimos-100')); await pg.waitForFunction(() => N.App.v3 && N.App.v3.ctx && !N.App.v3._busy, null, { timeout: 45000 }).catch(() => {});
    const openQc = () => pg.evaluate(() => { N.UIStart.setVersion('builder', true); N.Statyb.open(N.App, 'qc'); });
    await openQc(); await pg.waitForTimeout(800);
    const L = await pg.evaluate((ROW) => {
      const tr = document.querySelector(ROW), r = (e) => e && e.getBoundingClientRect(), dlg = document.querySelector('#dlg');
      const cb = r(tr.querySelector('input[data-sx=qc]')), lab = r(tr.querySelector('label')), no = tr.querySelector('[data-sx=qcNote]'), ph = r(tr.querySelector('.ek-qfb'));
      return { cb: [cb.width, cb.height], lab: lab.height, note: [r(no).height, parseFloat(getComputedStyle(no).fontSize)], ph: ph && ph.height, hs: dlg.scrollWidth > dlg.clientWidth + 1, only: !!document.querySelector('#dlg .ek-qonly'), local: /tik šiame įrenginyje/.test((document.querySelector('#dlg .ek-qnote') || {}).textContent || '') };
    }, ROW);
    chk(L.ph > 0 && L.only && L.local, `${tag}: prie punkto – „Nuotrauka“, „Tik neatlikti“, pastaba „tik šiame įrenginyje“`, JSON.stringify(L));
    if (phone) {
      chk(L.cb[0] >= 28 && L.cb[1] >= 28 && L.lab >= 44, `${tag}: didelė varnelė (${L.cb.join('×')}) ir punktas ≥ 44 px (${L.lab})`, JSON.stringify(L));
      chk(L.note[0] >= 44 && L.note[1] >= 16, `${tag}: pastaba ≥ 44 px, 16 px šriftas (telefonas nedidina)`, JSON.stringify(L));
      chk(L.ph >= 44, `${tag}: „Nuotrauka“ ≥ 44 px`, JSON.stringify(L));
    }
    chk(!L.hs, `${tag}: be horizontalios slinkties`, JSON.stringify(L));
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-kontrole.png`) });
    // pažymėjimas – paspaudus ant punkto teksto (didelis plotas)
    const id = await pg.evaluate((ROW) => document.querySelector(ROW).dataset.qcI, ROW);
    await pg.click(`${ROW}[data-qc-i="${id}"] label span`); await pg.waitForTimeout(700);
    chk(await pg.evaluate((id) => { const q = N.App.p.statyb && N.App.p.statyb.qc && N.App.p.statyb.qc[id]; return !!(q && q.d) && document.querySelector(`#dlg tr[data-qc-i="${id}"]`).classList.contains('qc-done'); }, id), `${tag}: paspaudus ant punkto – „atlikta“ (STATYB p.statyb.qc)`);
    await pg.fill(`${ROW}[data-qc-i="${id}"] [data-sx=qcNote]`, 'armatūra patikrinta'); await pg.press(`${ROW}[data-qc-i="${id}"] [data-sx=qcNote]`, 'Tab'); await pg.waitForTimeout(500);
    chk(await pg.evaluate((id) => N.App.p.statyb.qc[id].n === 'armatūra patikrinta', id), `${tag}: pastaba išsaugota`);
    // nuotrauka 3000×2000 → ≤ 1600 px JPEG, be tinklo
    const big = Buffer.from(await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2000; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 3000, 2000); gr.addColorStop(0, '#c33'); gr.addColorStop(1, '#36c'); g.fillStyle = gr; g.fillRect(0, 0, 3000, 2000); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    const lsBefore = await pg.evaluate(() => JSON.stringify(localStorage).length);
    pg.on('request', (r) => { if (!r.url().startsWith('blob:') && !r.url().startsWith('data:')) reqs.push(r.method() + ' ' + r.url()); });
    await pg.setInputFiles(`${ROW}[data-qc-i="${id}"] input[data-qfi]`, { name: 'statybvieta.png', mimeType: 'image/png', buffer: big });
    await pg.waitForFunction((id) => document.querySelectorAll(`#dlg tr[data-qc-i="${id}"] .ek-qth`).length === 1, id, { timeout: 15000 }).catch(() => {});
    const F = await pg.evaluate(async (id) => { const l = await N.EkKontrole.list(String(N.App.p.id)); const f = l[0]; if (!f) return { n: 0 }; const bm = await createImageBitmap(f.blob); return { n: l.length, item: f.item, type: f.blob.type, w: bm.width, h: bm.height, kb: Math.round(f.blob.size / 1024), cnt: document.querySelector(`#dlg tr[data-qc-i="${id}"] .ek-qfb b`).textContent.trim() }; }, id);
    chk(F.n === 1 && F.item === id && F.cnt === '1', `${tag}: nuotrauka pridėta prie punkto, miniatiūra ir skaičius`, JSON.stringify(F));
    chk(F.type === 'image/jpeg' && Math.max(F.w, F.h) === 1600, `${tag}: sumažinta iki 1600 px JPEG (${F.w}×${F.h}, ${F.kb} KB)`, JSON.stringify(F));
    chk(!reqs.some((r) => !/^GET /.test(r)), `${tag}: įkeliant – jokių POST / PUT užklausų (niekur neįkeliama)`, reqs.join(' | '));
    const inP = await pg.evaluate((lb) => ({ p: /data:image|statybvieta|blob:/.test(JSON.stringify(N.App.p)), ls: JSON.stringify(localStorage).length - lb }), lsBefore);
    chk(!inP.p && inP.ls < 20000, `${tag}: nuotrauka nepatenka į projektą ir localStorage (+${inP.ls} B)`, JSON.stringify(inP));
    // perkrovus – lieka
    await pg.evaluate(() => N.Store && N.Store.save && N.Store.save(N.App.p)); await pg.waitForTimeout(1200);
    await pg.reload(); await pg.waitForTimeout(2500);
    await pg.evaluate(() => { const c = document.querySelector('[data-start-cont], .ek-cont'); if (c && c.offsetParent) c.click(); }); await pg.waitForTimeout(800);
    await openQc(); await pg.waitForTimeout(1200);
    chk(await pg.evaluate((id) => document.querySelectorAll(`#dlg tr[data-qc-i="${id}"] .ek-qth`).length === 1, id), `${tag}: perkrovus nuotrauka lieka (šiame įrenginyje)`);
    await pg.evaluate((id) => document.querySelector(`#dlg tr[data-qc-i="${id}"]`).scrollIntoView({ block: 'start' }), id); await pg.waitForTimeout(200);
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-nuotrauka.png`) });
    await pg.click(`${ROW}[data-qc-i="${id}"] .ek-qth`); await pg.waitForTimeout(400);
    const V = await pg.evaluate(() => { const v = document.querySelector('#ekQfView'), r = v.getBoundingClientRect(), i = v.querySelector('img').getBoundingClientRect(), d = v.querySelector('[data-qfd]').getBoundingClientRect(); return { open: !v.hidden, img: i.width > 200, del: d.height, cap: /Pastato|aš|punkt/i.test(v.textContent) }; });
    chk(V.open && V.img && V.del >= 44, `${tag}: peržiūra – didelė nuotrauka, „Ištrinti“ ≥ 44 px`, JSON.stringify(V));
    if (shots) await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-perziura.png`) });
    await pg.click('#ekQfView [data-qfd]'); await pg.waitForTimeout(300);
    chk(await pg.evaluate(async () => !document.querySelector('#ekQfView').hidden && (await N.EkKontrole.list(String(N.App.p.id))).length === 1), `${tag}: „Ištrinti“ – pirmas paspaudimas tik klausia`);
    await pg.click('#ekQfView [data-qfd]'); await pg.waitForTimeout(600);
    chk(await pg.evaluate(async (id) => document.querySelector('#ekQfView').hidden && (await N.EkKontrole.list(String(N.App.p.id))).length === 0 && !document.querySelector(`#dlg tr[data-qc-i="${id}"] .ek-qth`), id), `${tag}: patvirtinus – ištrinta`);
    // tik neatlikti
    await pg.click('#dlg .ek-qonly'); await pg.waitForTimeout(300);
    const O = await pg.evaluate((id) => { const tr = document.querySelector(`#dlg tr[data-qc-i="${id}"]`), o = document.querySelector(`#dlg tr[data-qc-i]:not(.qc-done)`); return { done: tr && tr.offsetParent === null, other: !!(o && o.offsetParent) }; }, id);
    chk(O.done && O.other, `${tag}: „Tik neatlikti“ paslepia atliktus`, JSON.stringify(O));
    await pg.click('#dlg .ek-qonly'); await pg.waitForTimeout(300);
    chk(await pg.evaluate((id) => !!document.querySelector(`#dlg tr[data-qc-i="${id}"]`).offsetParent, id), `${tag}: išjungus – vėl matomi visi`);
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(`EKRANAS KONTROLĖ: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
