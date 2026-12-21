// EKRANAS: pirmo naudotojo kelias (savininko tikslas – per 3 min nuo atidarymo pasirinkti namą, kiemą su baseinu ir matyti bendrą kainą, be paaiškinimų).
// Tikras naujas naudotojas (tuščia naršyklės atmintis, be jokių nustatymų), 1600×900 ir 390×844, tik paspaudimai:
//   Pradėti nuo šablono → namo kortelė → „Kiemas“ (kompiuteryje – skydelyje, telefone – mygtukas virš 3D) → „Pridėti“ baseiną.
// Tikrinama: ≤ 4 paspaudimai iki kainos su baseinu; lange „✓ Pridėta … Namo kaina X € (+Y €)“ = kainos juosta; baseinas kieme; „Žiūrėti 3D“ uždaro langą.
// Ataskaita: docs/reports/kadrai/ekranas/kelias/kelias.md, kadrai – po kiekvieno paspaudimo.
// Paleidimas: node tests/ekranas-kelias.js   (paskutinė eilutė „EKRANAS KELIAS: OK n/n“)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), outDir = path.join(__dirname, '..', 'docs', 'reports', 'kadrai', 'ekranas', 'kelias');
fs.mkdirSync(outDir, { recursive: true });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(0);
let okN = 0, failN = 0;
const chk = (c, name, extra) => { if (c) okN++; else failN++; console.log((c ? 'OK   ' : 'KLAIDA ') + name + (extra != null && !c ? ' – ' + String(extra).slice(0, 500) : '')); };
const num = (s) => parseFloat(String(s || '').replace(/[^\d,]/g, '').replace(',', '.'));
const rep = ['# Pirmo naudotojo kelias (EKRANAS)', '', 'Tikras naujas naudotojas, tuščia naršyklės atmintis. Laikas – programinis GPU (konteineris), tikrame kompiuteryje greičiau.', ''];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [W, H] of [[1600, 900], [390, 844]]) {
    const tag = W + '×' + H, phone = W <= 700;
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    const t0 = Date.now();
    await pg.goto('http://localhost:' + srv.address().port + '/');
    await pg.waitForSelector('#start [data-act="templates"]', { state: 'visible', timeout: 60000 });
    let n = 0;
    const steps = [];
    const click = async (sel, what) => {
      await pg.waitForSelector(sel, { state: 'visible', timeout: 60000 });
      await pg.click(sel); n++;
      await pg.waitForTimeout(1200);
      steps.push(`${n}. ${what}`);
      await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-${n}.png`) });
    };
    await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-0.png`) });
    await click('#start [data-act="templates"]', '„Pradėti nuo šablono“');
    await click('#start .tc', 'namo kortelė (atidaromas namas su kaina juostoje)');
    await pg.waitForFunction(() => N.App && N.App.p && document.querySelector('#start').hidden, null, { timeout: 60000 });
    const price0 = phone ? await pg.evaluate(() => document.querySelector('#mbPrice').textContent) : await pg.evaluate(() => document.querySelector('#psum').textContent);
    await click(phone ? '#ekKfab' : '#pb [data-kopen="pools"]', phone ? '„Kiemas ir baseinas“ (mygtukas virš 3D)' : '„Kiemas“ (skydelio viršuje)');
    await click('#ekKiemas [data-kadd="pool-comp"]', '„Pridėti“ – stačiakampis baseinas (Aplinkos sk-baseinas)');
    const res = await pg.evaluate(() => {
      const bn = document.querySelector('#ekKiemas .ek-kdone'), pool = N.App.p.items.some((o) => /^sk-baseinas/.test(o.cat));
      return { banner: bn && !bn.hidden ? bn.innerText.replace(/\s+/g, ' ') : '', pool, sum: document.querySelector('#psum').textContent, total: N.Shell.price().total };
    });
    const ms = Date.now() - t0;
    chk(n <= 4, `${tag}: iki kainos su baseinu – ${n} paspaudimai (≤ 4)`, steps.join(' | '));
    chk(res.pool, `${tag}: baseinas kieme`);
    const bp = num((res.banner.match(/Namo kaina: ([\d\s  ]+)/) || [])[1]);
    chk(/✓ Pridėta/.test(res.banner) && Math.abs(bp - Math.round(res.total)) <= 1 && /\(\+/.test(res.banner), `${tag}: lange iškart „${res.banner.slice(0, 90)}“ = bendra kaina ${Math.round(res.total)} €`, JSON.stringify(res));
    chk(num(res.sum) > num(price0), `${tag}: kainos juosta padidėjo (${price0} → ${res.sum})`);
    chk(ms < 180000, `${tag}: kelias ${Math.round(ms / 1000)} s (< 3 min)`);
    await pg.click('#ekKiemas [data-kview]'); await pg.waitForTimeout(1500);
    chk(await pg.evaluate(() => document.querySelector('#ekKiemas').hidden && document.body.dataset.zone === 'site'), `${tag}: „Žiūrėti 3D“ – langas uždarytas, rodomas kiemas`);
    await pg.screenshot({ path: path.join(outDir, `po-${W}x${H}-${n + 1}-3d.png`) });
    chk(!errs.length, `${tag}: be klaidų`, errs.join(' | '));
    rep.push(`## ${tag}`, '', ...steps.map((x) => '- ' + x), `- Rezultatas: ${res.banner}`, `- Laikas: ${Math.round(ms / 1000)} s; paspaudimų iki kainos su baseinu: **${n}** (anksčiau: ${phone ? '6–7' : '6'})`, '');
    await ctx.close();
  }
  fs.writeFileSync(path.join(outDir, 'kelias.md'), rep.join('\n'));
  await b.close(); srv.close();
  console.log(`EKRANAS KELIAS: ${failN ? 'KLAIDA' : 'OK'} ${okN}/${okN + failN}`);
  process.exit(failN ? 1 : 0);
})();
