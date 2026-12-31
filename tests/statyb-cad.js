/* STATYB e1230: 6 namų DXF (brėžiniai ir statybininko inžinerija) ir IFC = planas. DXF – ezdxf auditas 0 klaidų, lietuviški sluoksniai, matmenys ±1 mm;
   IFC – schema, aukštai, sienos (ilgis, storis, laikanti), angos, patalpos ±1 % (ir savybė, ir tūrio pagrindas). Tikrina tests/statyb-cad.py.
   Reikia Python su ezdxf ir ifcopenshell: python3 -m venv v && v/bin/pip install ezdxf ifcopenshell; PY=v/bin/python node tests/statyb-cad.js [šablonai per kablelį | visi]  („visi“ – 29 baziniai, su PILNAI=1 – 323)
   Be jų – PRALEISTA (kodas 0), ne „OK“. listen(0). */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn, spawnSync } = require('child_process');
let IDS;
const ROOT = process.env.APP_ROOT || path.join(__dirname, '..', 'app'), PY = process.env.PY || 'python3', ARG = process.argv[2] || 'seimos-100,su-rusiu,vila-220,barn-15,mansarda-130,miesto-3';
if (spawnSync(PY, ['-I', '-c', 'import ezdxf, ifcopenshell']).status) { console.log('STATYB CAD: PRALEISTA – nėra Python modulių ezdxf ir ifcopenshell (žr. failo antraštę)'); process.exit(0); }
const srv = http.createServer((q, s) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, x) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200); s.end(x); }); });
srv.listen(0, async () => {
  const O = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-')), b = await chromium.launch(), errs = []; let pg, n = 0;
  const open = async () => { if (pg) await pg.close(); pg = await b.newPage(); pg.on('pageerror', (e) => errs.push(e.message)); await pg.goto('http://localhost:' + srv.address().port + '/'); await pg.waitForFunction(() => window.N && N.App && N.TEMPLATES && N.IFC && N.DXF && N.Statyb && N.Statyb.dxf, null, { timeout: 60000 }); };
  await open();
  IDS = ARG === 'visi' ? await pg.evaluate((all) => [...new Set(N.TEMPLATES.concat(all ? N.TplPlus.all() : []).map((t) => t.id))], !!process.env.PILNAI) : ARG.split(',');
  for (const id of IDS) {
    if (n++ && n % 40 === 0) await open(); // naujas puslapis kas 40 namų (senų projektų duomenys nesikaupia)
    const r = await pg.evaluate((id) => {
      N.App.newFromTemplate(id); const p = N.App.p, C = N.Core.areas, G = N.G;
      const b64 = (u) => { let s = ''; u = u instanceof Uint8Array ? u : new TextEncoder().encode(u); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
      const m = { levels: p.levels.map((l) => ({ idx: l.idx, z: N.levelZ(p, l.idx), used: N.levelPolys(p, l.idx).length })), ops: p.openings.map((o) => ({ k: o.kind, w: o.w, h: o.h, t: o.type })),
        rooms: p.rooms.map((r) => ({ n: r.name || (N.ROOM_TYPES[r.type] || {}).name, l: r.level, out: !!N.isOutdoor(r), net: C.roomArea(p, r), gross: G.absArea(C.netPolygon(p, r) || r.pts) / 1e4 })),
        walls: p.levels.flatMap((l) => N.levelGeom(p, l.idx).walls.filter((w) => w.kind !== 'fence').map((w) => ({ l: l.idx, ext: !!w.ext, t: w.t, a: w.a, b: w.b, bear: !!(w.ext || N.isBearingWall(w)) }))) };
      return { m, dxf: b64(N.DXF.toBytes(N.DXF.fromProject(p))), 'st.dxf': b64(N.DXF.toBytes(N.Statyb.dxf(p))), ifc: b64(N.IFC.build(p).text) };
    }, id);
    fs.writeFileSync(`${O}/${id}.json`, JSON.stringify(r.m)); for (const x of ['dxf', 'st.dxf', 'ifc']) fs.writeFileSync(`${O}/${id}.${x}`, Buffer.from(r[x], 'base64'));
  }
  await b.close(); srv.close();
  const parts = [0, 1, 2].map((k) => IDS.filter((x, i) => i % 3 === k)).filter((x) => x.length);
  const out = await Promise.all(parts.map((ids) => new Promise((ok) => { const c = spawn(PY, ['-I', path.join(__dirname, 'statyb-cad.py'), O, ...ids]); let t = '', e = ''; c.stdout.on('data', (d) => (t += d)); c.stderr.on('data', (d) => (e += d)); c.on('close', (rc) => ok(rc ? [{ id: ids.join(), bad: ['python: ' + e.trim().split('\n').pop()], n: {} }] : t.trim().split('\n').map((x) => JSON.parse(x)))); })));
  const L = out.flat(); let bad = errs.length;
  L.forEach((r) => { bad += r.bad.length; console.log(`  ${r.bad.length ? '✗' : '✓'} ${r.id}: DXF objektai / matmenys / sluoksniai ${JSON.stringify(r.n.dxf)} ir ${JSON.stringify(r.n['st.dxf'])}; IFC aukštai / sienos / angos / patalpos ${JSON.stringify(r.n.ifc)}, ploto nuokrypis ≤ ${r.max} %${r.bad.length ? '\n      ' + r.bad.slice(0, 6).join('\n      ') : ''}`); });
  fs.rmSync(O, { recursive: true }); console.log(`STATYB CAD: ${bad || L.length !== IDS.length ? 'KLAIDA' : 'OK'} – ${L.length} namai, neatitikimų ${bad}`); process.exit(bad || L.length !== IDS.length ? 1 : 0);
});
