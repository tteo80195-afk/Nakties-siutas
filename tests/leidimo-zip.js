/* SCN-05: „Statybos leidimo paketas (ZIP)“ – vienas atsisiunčiamas failas. Testas paspaudžia meniu punktą, sugauna atsisiuntimą,
   išpakuoja ZIP (Python zipfile – nepriklausomas skaitytuvas, CRC tikrinimas) ir tikrina turinį:
   README su kontroliniu sąrašu, PP PDF (pdfinfo – puslapiai), DXF (SECTION…EOF, ezdxf jei yra), IFC (ISO-10303-21, IFC4), XLSX (ZIP su xl/workbook.xml).
   Paleidimas: node tests/leidimo-zip.js (laisvas prievadas; reikia python3, pdfinfo). Ataskaita – docs/reports/leidimo-zip.md. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0);
const REP = path.join(__dirname, '..', 'docs', 'reports');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-'));
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.html': 'text/html', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

const PY = String.raw`
import sys, zipfile, json
z = zipfile.ZipFile(sys.argv[1])
bad = z.testzip()
out = {'bad': bad, 'files': []}
for i in z.infolist():
    d = z.read(i.filename)
    out['files'].append({'name': i.filename, 'size': i.file_size, 'packed': i.compress_size, 'method': i.compress_type, 'head': d[:600].decode('latin-1'), 'tail': d[-60:].decode('latin-1')})
    with open(sys.argv[2] + '/' + str(len(out['files'])) + '.bin', 'wb') as f: f.write(d)
x = [f for f in out['files'] if f['name'].endswith('.xlsx')]
if x:
    import io
    xz = zipfile.ZipFile(io.BytesIO(z.read(x[0]['name'])))
    out['xlsx'] = sorted(xz.namelist())
r = [f for f in out['files'] if f['name'].startswith('00')]
if r: out['readme'] = z.read(r[0]['name']).decode('utf-8')
for pre, key in (('05', 'assump'), ('06', 'prov'), ('07', 'norms')):
    q = [f for f in out['files'] if f['name'].startswith(pre)]
    if q: out[key] = z.read(q[0]['name']).decode('utf-8-sig')
print(json.dumps(out))
`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(`http://localhost:${PORT}/`);
  await pg.evaluate(() => localStorage.clear());
  await pg.reload(); await pg.waitForTimeout(1500);
  const R = [];
  for (const [id, consent] of [['seimos-100', true], ['dviaukstis-180', false]]) {
    await pg.evaluate(([t, c]) => { const tp = N.TEMPLATES.find((x) => x.id === t); N.App.setProject(N.normalize(tp.build()), true); N.App.showStart(false); if (c) { N.App.p.site.consent = true; N.App.p._rev++; } }, [id, consent]);
    await pg.waitForTimeout(1200);
    const t0 = Date.now();
    const dlP = pg.waitForEvent('download', { timeout: 300000 });
    // meniu punktas „Statybos leidimo paketas (ZIP)“ (greitesniam testui – 2 kadrai vizualizacijoms)
    await pg.evaluate(() => { const o = N.PermitZip.build; N.PermitZip.build = (app, x) => o(app, Object.assign({}, x, { frames: 2, ppOpts: { renderW: 900 } })); });
    await pg.click('#menu-btn, [data-menu], #mbtn').catch(() => {});
    const menuBtn = await pg.$('#menu [data-m="ppzip"]');
    const label = menuBtn ? await menuBtn.textContent() : null;
    await pg.evaluate(() => document.querySelector('#menu [data-m="ppzip"]').click());
    // GRK-07: prieš pirmą PP eksportą – atsakomybės ribų pranešimas (vieną kartą)
    let noticeTxt = null;
    if (id === 'seimos-100') {
      await pg.waitForSelector('#pp-notice-ok', { timeout: 10000 });
      noticeTxt = await pg.evaluate(() => document.getElementById('dlgf').textContent);
      await pg.click('#pp-notice-ok');
    } else noticeTxt = await pg.evaluate(() => (document.getElementById('pp-notice-ok') && document.getElementById('dlg').open ? 'VĖL' : ''));
    const dl = await dlP;
    const f = path.join(TMP, id + '.zip');
    await dl.saveAs(f);
    const ms = Date.now() - t0;
    const xd = path.join(TMP, id); fs.mkdirSync(xd, { recursive: true });
    const z = JSON.parse(execFileSync('python3', ['-I', '-c', PY, f, xd], { encoding: 'utf8', maxBuffer: 64 << 20 }));
    const find = (ext) => z.files.findIndex((x) => x.name.toLowerCase().endsWith(ext));
    const iPdf = find('.pdf'), iDxf = find('.dxf'), iIfc = find('.ifc'), iX = find('.xlsx'), iMd = z.files.findIndex((x) => x.name.startsWith('00'));
    let pages = 0;
    if (iPdf >= 0) { try { pages = +execFileSync('pdfinfo', [path.join(xd, (iPdf + 1) + '.bin')], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/)[1]; } catch (e) { pages = 0; } }
    let pdfTxt = ''; // PP kontrolinio sąrašo A7 (kaimyno sutikimas) – pačiame PDF
    if (iPdf >= 0) { try { pdfTxt = execFileSync('pdftotext', [path.join(xd, (iPdf + 1) + '.bin'), '-'], { encoding: 'utf8', maxBuffer: 64 << 20 }).replace(/\s+/g, ' '); } catch (e) { pdfTxt = ''; } }
    let ezdxf = null;
    if (iDxf >= 0) { try { ezdxf = execFileSync('python3', ['-I', '-c', 'import sys,ezdxf\nfrom ezdxf import recover\nd,a=recover.readfile(sys.argv[1]);print(len(a.errors))', path.join(xd, (iDxf + 1) + '.bin')], { encoding: 'utf8' }).trim(); } catch (e) { ezdxf = 'nėra ezdxf'; } }
    const last = await pg.evaluate(() => ({ zip: N.PermitZip.last, pp: N.PP.last && N.PP.last.n }));
    const chk = {
      label: label && /Statybos leidimo paketas \(ZIP\)/.test(label),
      crc: z.bad === null,
      /* KOKYBĖ e1228: paketas tyčia praplėstas (78f9ad08: 08 sluoksniai, 09 inžinerijos kiekiai, 10 DXF schemos), „lygiai 8“ matavo seną sudėtį – dabar reikalaujami visi vardiniai 00–10, po vieną, ir nė vieno tuščio */
      five: ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].every((k) => z.files.filter((x) => x.name.startsWith(k + ' ')).length === 1) && z.files.every((x) => x.size > 0) && [iPdf, iDxf, iIfc, iX, iMd].every((i) => i >= 0),
      pdf: iPdf >= 0 && z.files[iPdf].head.startsWith('%PDF') && pages === last.pp && pages > 15,
      dxf: iDxf >= 0 && /SECTION/.test(z.files[iDxf].head) && /EOF/.test(z.files[iDxf].tail) && (ezdxf === '0' || ezdxf === 'nėra ezdxf'),
      ifc: iIfc >= 0 && z.files[iIfc].head.startsWith('ISO-10303-21') && /IFC4/.test(z.files[iIfc].head),
      xlsx: iX >= 0 && (z.xlsx || []).includes('xl/workbook.xml') && (z.xlsx || []).some((n) => /xl\/worksheets\/sheet\d+\.xml/.test(n)),
      readme: iMd >= 0 && /kontrolinis sąrašas/.test(z.readme || '') && /2\.2\.1 Situacijos planas/.test(z.readme || '') && z.files.slice(1).every((x) => (z.readme || '').includes(x.name)),
      a7: consent ? /\[ \] A7 Kaimyno sutikimas arba servitutas – PAŽYMĖTA/.test(z.readme || '') && /A7 Kaimyno sutikimas arba servitutas \(Statybos/.test(z.readme || '') : !/PAŽYMĖTA/.test(z.readme || ''),
      a7pdf: consent ? /A7 Kaimyno sutikimas/.test(pdfTxt) : pdfTxt.length > 1000 && !/A7 Kaimyno sutikimas/.test(pdfTxt),
      noDev: !/TODO/.test((z.readme || '') + (z.prov || '') + (z.norms || '')),
      deflate: z.files.some((x) => x.method === 8),
      // GRK-07
      notice: id === 'seimos-100' ? /atestuotas architektas/.test(noticeTxt || '') && /Atsakomybės ribos/.test(noticeTxt || '') : noticeTxt === '',
      resp: /## Atsakomybės ribos/.test(z.readme || '') && /atestuotas konstruktorius/.test(z.readme || ''),
      assump: /# Prielaidų sąrašas/.test(z.assump || '') && /Įšalo gylis/.test(z.assump || '') && !/TODO/.test(z.assump || ''),
      prov: /Grupė;Parametras;Reikšmė;Kilmė/.test(z.prov || '') && (consent ? /Kaimyno sutikimas;bus;įvesta naudotojo/.test(z.prov || '') : /iš šablono/.test(z.prov || '')),
      norms: /Normų ataskaita/.test(z.norms || '') && /Atitinka|Klaida|Įspėjimas/.test(z.norms || ''),
    };
    chk.name = /statybos leidimo paketas\.zip$/.test(last.zip.name) && (dl.suggestedFilename() === last.zip.name || dl.suggestedFilename() === 'download'); // be grafinės aplinkos Chromium ne ASCII vardą keičia į „download“
    const ok = Object.values(chk).every(Boolean);
    R.push({ id, consent, ok, chk, ms, size: fs.statSync(f).size, zipName: last.zip.name, files: z.files.map((x) => ({ name: x.name, size: x.size, packed: x.packed, method: x.method === 8 ? 'deflate' : 'store' })), pages, ezdxf, name: dl.suggestedFilename() });
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${id}: ${last.zip.name} ${Math.round(fs.statSync(f).size / 1024)} kB, ${z.files.length} failai, PDF ${pages} psl., DXF ezdxf klaidų ${ezdxf}, ${(ms / 1000).toFixed(0)} s ${ok ? '' : JSON.stringify(chk)}`);
    if (id === 'seimos-100') fs.writeFileSync(path.join(REP, 'leidimo-zip-README.md'), z.readme || '');
  }
  await b.close(); srv.close();
  const pass = R.filter((x) => x.ok).length, fine = pass === R.length && !errs.length;
  const md = ['# Statybos leidimo paketas (ZIP) – SCN-05', '',
    `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/leidimo-zip.js\`.`, '',
    `**Rezultatas: ${pass}/${R.length}${errs.length ? `, konsolės klaidų ${errs.length}` : ', konsolės klaidų 0'}.**`, '',
    'Meniu → „Statybos leidimo paketas (ZIP)“ atsisiunčia vieną failą. ZIP rašomas be bibliotekų (`app/js/permit-zip.js`): vietinės antraštės, centrinis katalogas, CRC-32, UTF-8 vardai; tekstiniai failai (DXF, IFC, README) glaudinami DEFLATE per naršyklės `CompressionStream(\'deflate-raw\')`, PDF ir XLSX (jau suglaudinti) – STORE. Testas atsisiuntimą išpakuoja Python `zipfile` (nepriklausomas skaitytuvas, `testzip()` – CRC) ir tikrina kiekvieną failą.', '',
    ...R.flatMap((x) => [`## ${x.id}${x.consent ? ' (pažymėta „Bus kaimyno sutikimas“)' : ''}`, '', `Failas „${x.zipName}“, ${Math.round(x.size / 1024)} kB, ${(x.ms / 1000).toFixed(0)} s.`, '',
      '| Failas | Dydis | Suglaudinta | Būdas |', '|---|---|---|---|', ...x.files.map((f) => `| ${f.name} | ${Math.round(f.size / 1024)} kB | ${Math.round(f.packed / 1024)} kB | ${f.method} |`), '',
      'Patikros: ' + Object.entries(x.chk).map(([k, v]) => `${k} ${v ? '✓' : '✗'}`).join(', ') + `; PDF ${x.pages} psl.; DXF ezdxf recover klaidų: ${x.ezdxf}.`, '']),
    'GRK-07: prieš pirmą PP eksportą rodomas „Atsakomybės ribos“ pranešimas (vieną kartą, įsimenama naršyklėje); README – atsakomybės ribos ir failų sąrašas; 05 Prielaidos.md, 06 Duomenų kilmė.csv (įvesta naudotojo / iš šablono / numatyta / importuota), 07 Normų patikra.csv.', '', 'README pavyzdys – `leidimo-zip-README.md`.', '',
    errs.length ? '## Konsolės klaidos\n\n' + errs.map((e) => '- ' + e).join('\n') : ''];
  fs.writeFileSync(path.join(REP, 'leidimo-zip.md'), md.join('\n') + '\n');
  if (errs.length) console.log('KLAIDOS:', errs.slice(0, 5).join(' | '));
  console.log(`LEIDIMO ZIP: ${fine ? 'OK' : 'KLAIDA'} ${pass}/${R.length}`);
  process.exit(fine ? 0 : 1);
})();
