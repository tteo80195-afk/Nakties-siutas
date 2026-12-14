/* DXF eksporto patikra (CED-31): AC1015 failai iš kelių šablonų tikrinami ezdxf auditu,
   DIMENSION matavimas × DIMLFAC lyginamas su bloko tekstu, tikrinama koduotė.
   Reikia: python3 -I -m pip install ezdxf. Paleidimas: node tests/dxf-audit.js [šablonai,per,kablelį]
   Rezultatas: docs/reports/dxf.md */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const root = path.join(__dirname, '..', 'app');
let PORT = +(process.env.PORT || 0); // 0 – laisvas prievadas (lygiagretūs testai nesusiduria)
const TPLS = (process.argv[2] || 'seimos-100,kubas-160,mansarda-130,l-150,atriumas-170,seimos-100+karkasas').split(',');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'dxf-'));
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(d); }); }).listen(PORT, () => { PORT = srv.address().port; });

const PY = `
import sys, json, collections, ezdxf
res = []
for fn in sys.argv[1:]:
    doc = ezdxf.readfile(fn)
    a = doc.audit()
    msp = doc.modelspace()
    cnt = collections.Counter(e.dxftype() for e in msp)
    bad = 0; lfac = set()
    for d in msp.query('DIMENSION'):
        m = d.get_measurement()
        st = doc.dimstyles.get(d.dxf.dimstyle)
        lfac.add(st.dxf.dimlfac)
        blk = doc.blocks.get(d.dxf.geometry)
        txt = [e.dxf.text for e in blk if e.dxftype() == 'TEXT'] if blk else []
        if not txt or round(m * st.dxf.dimlfac) != int(txt[0]): bad += 1
    q = sum('?' in t.dxf.text for t in msp.query('TEXT'))
    hp = collections.Counter(h.dxf.pattern_name for h in msp.query('HATCH'))
    res.append(dict(file=fn, ver=doc.dxfversion, enc=doc.encoding, errors=[e.message for e in a.errors], fixes=len(a.fixes),
                    ents=dict(cnt), dimBad=bad, lfac=sorted(lfac), q=q, hatch=dict(hp), styles=[s.dxf.name for s in doc.dimstyles]))
print(json.dumps(res))
`;

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR: ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('ERR ' + m.text()); });
  await pg.goto(`http://localhost:${PORT}/`); await pg.waitForTimeout(1200);
  const rows = [];
  for (const t of TPLS) {
    const r = await pg.evaluate((t) => {
      const [id, v] = t.split('+'); const tp = N.TEMPLATES.find((x) => x.id === id); const p = N.normalize(tp.build());
      if (v === 'karkasas') Object.assign(p.exterior, { structure: 'SIE-04', foundation: 'PAM-02', slabType: 'PER-02', insType: 'wool', insWall: 25, facade: 'fac-wood-natural' });
      N.App.setProject(p, true); N.App.showStart(false);
      const t0 = performance.now(); const s = N.DXF.fromProject(N.App.p); const ms = performance.now() - t0;
      const u8 = N.DXF.toBytes(s); let bin = '';
      for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
      return { b64: btoa(bin), ms, st: N.DXF.lastStats };
    }, t);
    const fn = path.join(TMP, t.replace('+', '_') + '.dxf');
    fs.writeFileSync(fn, Buffer.from(r.b64, 'base64'));
    rows.push({ t, fn, ms: r.ms, st: r.st, size: fs.statSync(fn).size });
  }
  await b.close(); srv.close();
  const py = spawnSync('python3', ['-I', '-c', PY, ...rows.map((r) => r.fn)], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (py.status !== 0) { console.log(py.stderr); process.exit(1); }
  const au = JSON.parse(py.stdout);
  const cli = rows.map((r) => (spawnSync('python3', ['-I', '-m', 'ezdxf', 'audit', r.fn], { encoding: 'utf8' }).stdout || '').trim().split('\n').pop());
  let fail = errs.length;
  const L = ['# DXF eksportas – ezdxf auditas (CED-31)', '', `Sugeneruota: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · \`node tests/dxf-audit.js\``, '',
    'Formatas: AutoCAD 2000 (AC1015) ASCII, vienetai cm ($INSUNITS 5), koduotė ANSI_1257. Matmenų grandinės – DIMENSION (pasuktas tiesinis) su savo DIMSTYLE',
    '(`NAMAS_100` planams/fasadams/pjūviams, `NAMAS_10` mazgams 1:10; DIMLFAC 10 → CAD rodo mm, DIMSCALE = M/10, įstrižos žymės DIMTSZ).',
    'Kiekvienas DIMENSION turi anoniminį bloką *Dn su atvaizdu, todėl brėžinys atrodo taip pat ir be perpiešimo. Užpildai – HATCH: sienų užpildas SOLID, medžiagų raštai ANSI31/ANSI37 sluoksnyje RASTAI.', '',
    '| Šablonas | Dydis | Generavimas | `ezdxf audit` | Klaidos / pataisos | DIMENSION | blogų matmenų | HATCH (SOLID / raštai) | LINE / LWPOLYLINE / TEXT | „?“ tekstuose |', '|---|---|---|---|---|---|---|---|---|---|'];
  rows.forEach((r, i) => {
    const a = au[i], e = a.ents, hs = a.hatch.SOLID || 0, hp = Object.values(a.hatch).reduce((s, v) => s + v, 0) - hs;
    const ok = !a.errors.length && a.dimBad === 0 && a.ver === 'AC1015' && a.enc === 'cp1257' && a.q === 0 && /No errors/.test(cli[i]);
    if (!ok) fail++;
    L.push(`| ${r.t} | ${(r.size / 1e6).toFixed(2)} MB | ${r.ms.toFixed(0)} ms | ${cli[i]} | ${a.errors.length} / ${a.fixes} | ${e.DIMENSION || 0} | ${a.dimBad} | ${hs} / ${hp} | ${e.LINE || 0} / ${e.LWPOLYLINE || 0} / ${e.TEXT || 0} | ${a.q} |`);
    a.errors.slice(0, 5).forEach((m) => L.push(`|  ↳ ${m} |||||||||`));
  });
  L.push('', `DIMSTYLE lentelė: ${au[0].styles.join(', ')}; DIMLFAC naudojamuose stiliuose: ${au[0].lfac.join(', ')}.`,
    '„Blogų matmenų“ stulpelis: DIMENSION, kurio `get_measurement() × DIMLFAC` (suapvalinta iki mm) nesutampa su bloko tekstu – t. y. CAD išmatuotų ne tą skaičių, kurį rodo brėžinys.', '',
    '## Pastabos', '',
    '- Matmenų grandinės (`chain()` drawings.js) paverstos DIMENSION; aukščio žymės, pasvirę (įstrižų sienų) matmenys ir išklotinių vietiniai matmenys lieka linijomis + tekstu.',
    '- Raštų HATCH apibrėžimo linijos įrašytos faile (nereikia acad.pat), žingsnis – popieriaus mm × M/10. Izoliacija perduodama kryžminiu ANSI37 (ne zigzagu); grunto, žvyro, taškų ir tinko raštai DXF neperduodami (lieka kontūrai).',
    '- Simboliai, kurių nėra cp1257 (⌀, Ψ, ≈, ≤), keičiami į %%c, psi, ~, <=.', '',
    fail ? `**KLAIDŲ: ${fail}**` + (errs.length ? '\n\n' + errs.join('\n') : '') : '**Rezultatas: 0 klaidų visuose failuose.**');
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'reports', 'dxf.md'), L.join('\n') + '\n');
  console.log(L.slice(8).join('\n'));
  fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(fail ? 1 : 0);
})();
