// REN-03: šeši HDRI dangūs (Poly Haven, CC0) – kiekvienas ≤ 8 MB, įkeliami tik kuriant fotorealistinį vaizdą,
// HDRI saulė pasukama į tikrąjį saulės azimutą pagal paros laiką, mėnesį ir projekto šiaurę (±5°); šešėlius meta tas pats
// saulės šviestuvas (sunDir), todėl šešėlių kryptis = saulės azimutas. Bandomasis kelio sekimo kadras su debesuotu dangumi.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const got = [];
const srv = http.createServer((q, s) => { got.push(q.url); let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.jpg') ? 'image/jpeg' : p.endsWith('.hdr') ? 'application/octet-stream' : 'text/html' }); s.end(d); }); }).listen(0);
// nepriklausomas HDRI saulės radimas iš failo (Node): šviesiausias taškas po 9×9 vidurkinimo viršutiniame pusrutulyje
function hdrSunU(file) {
  const b = fs.readFileSync(file); let pos = 0;
  const line = () => { const e = b.indexOf(10, pos); const s = b.toString('latin1', pos, e); pos = e + 1; return s; };
  line(); while (line() !== '');
  const [, H, , W] = line().split(' ').map(Number);
  const L = new Float32Array(W * (H / 2)), sc = new Uint8Array(W * 4);
  for (let y = 0; y < H / 2; y++) {
    pos += 4;
    for (let c = 0; c < 4; c++) for (let x = 0; x < W;) { let n = b[pos++]; if (n > 128) { n -= 128; const v = b[pos++]; for (let k = 0; k < n; k++) sc[(x + k) * 4 + c] = v; } else for (let k = 0; k < n; k++) sc[(x + k) * 4 + c] = b[pos++]; x += n; }
    for (let x = 0; x < W; x++) { const e = sc[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0; L[y * W + x] = (0.2126 * sc[x * 4] + 0.7152 * sc[x * 4 + 1] + 0.0722 * sc[x * 4 + 2]) * f; }
  }
  let best = -1, bx = 0, peak = 0;
  for (let i = 0; i < L.length; i++) if (L[i] > peak) peak = L[i];
  for (let y = 4; y < H / 2 - 4; y += 2) for (let x = 0; x < W; x += 2) {
    let s = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) s += L[(y + dy) * W + ((x + dx + W) % W)];
    if (s > best) { best = s; bx = x; }
  }
  return { u: (bx + 0.5) / W, peak };
}
(async () => {
  const fileU = {};
  for (const f of fs.readdirSync(path.join(root, 'assets', 'hdri'))) if (f.endsWith('.hdr')) fileU[f] = hdrSunU(path.join(root, 'assets', 'hdri', f));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 600 } });
  const errs = []; pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto('http://localhost:' + srv.address().port + '/test3d.html?t=seimos-100');
  await pg.waitForFunction(() => window.ready, null, { timeout: 90000 });
  await pg.waitForTimeout(1000);
  const early = got.filter((u) => /\.hdr/.test(u)).length;
  const res = await pg.evaluate(async (fileU) => {
    const v = window.V, N = window.N, H = N._ptHdri;
    const PT = await N.View3D.loadPathTracer();
    const out = { sky: [], pick: {} };
    // valanda, kuriai saulės aukštis artimas norimam (birželis; žiemos dangui – sausis)
    const hourFor = (month, alt, pm) => { let best = 12, bd = 1e9; for (let h = pm ? 12 : 3; h <= (pm ? 23.5 : 12); h += 0.05) { const d = Math.abs(N.solarPos(h, month).alt - alt); if (d < bd) { bd = d; best = h; } } return best; };
    const cases = { partly: [6, 45], clear: [6, 30], overcast: [7, 25], golden: [6, 7], dusk: [6, -3], winter: [1, 10] };
    for (const [key, [month, alt]] of Object.entries(cases)) {
      for (const north of [0, 90, 217]) {
        v.setDaylight({ month, hour: hourFor(month, alt, true), north });
        if (!(await H.load(key))) { out.sky.push({ key, err: 'neįkeltas' }); continue; }
        const tex = H.sky(v, PT, key, 64, 32);
        if (!tex) { out.sky.push({ key, err: 'netinka saulės aukščiui ' + v.sunPos.alt.toFixed(1) }); continue; }
        const h = N.PT_HDRIS[key], el = Math.max(1, Math.min(60, h.sunAlt)) * Math.PI / 180, c = { r: 0, g: 0, b: 0, setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; } };
        const L = [];
        for (let a = 0; a < 360; a++) {
          const az = (a * Math.PI) / 180, x = Math.cos(el) * Math.cos(az), z = Math.cos(el) * Math.sin(az), y = Math.sin(el);
          tex.generationCallback({ phi: Math.acos(y), theta: Math.atan2(z, x) }, null, null, c);
          L.push(0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b);
        }
        // šviesiausia kryptis (išlyginta ±4°) – HDRI saulės (aplink saulę šviesiausio dangaus) azimutas
        let bi = 0, bv = -1;
        for (let a = 0; a < 360; a++) { let s = 0; for (let k = -4; k <= 4; k++) s += L[(a + k + 360) % 360]; if (s > bv) { bv = s; bi = a; } }
        // tikrasis saulės azimutas scenoje: plano šiaurė + saulės azimutas (setDaylight: x = sin β, z = −cos β)
        const beta = ((v.sunPos.az + north) * Math.PI) / 180, sunA = (Math.atan2(-Math.cos(beta), Math.sin(beta)) * 180) / Math.PI;
        const lightA = (Math.atan2(v.sunDir.z, v.sunDir.x) * 180) / Math.PI;
        // HDRI saulė (iš failo, nepriklausomai) po pasukimo: kryptis, kurios u = uFailo + rot
        const hA = ((fileU[h.file].u + tex.hdriRot - 0.5) * 360);
        const dA = ((hA - sunA + 540) % 360) - 180, dL = v.sunPos.alt > -1.5 ? ((lightA - sunA + 540) % 360) - 180 : 0;
        // giedram / debesėliams – ir šviesiausia sugeneruoto dangaus kryptis (aplink pašalintą diską)
        const dHalo = key === 'partly' || key === 'clear' ? ((bi - sunA + 540) % 360) - 180 : 0;
        out.sky.push({ key, north, alt: +v.sunPos.alt.toFixed(1), d: +dA.toFixed(1), dHalo: +dHalo.toFixed(1), dLight: +dL.toFixed(1), disc: fileU[h.file].peak > 1000 });
        tex.dispose();
      }
    }
    // automatinis parinkimas
    for (const [m, h] of [[6, 13], [6, hourFor(6, 8, true)], [1, 12], [6, hourFor(6, -3, true)], [6, 23.5]]) { v.setDaylight({ month: m, hour: h }); out.pick[`${m} mėn. ${v.sunPos.alt.toFixed(0)}°`] = H.pick(v, 'auto'); }
    // bandomasis kadras su debesuotu dangumi
    v.setDaylight({ month: 6, hour: 11, north: 0 });
    await v.renderPathTraced({ w: 96, h: 54, maxSamples: 1, maxSeconds: 120, hdri: 'overcast', keepHdr: false });
    out.ptHdri = v.lastHdri;
    return out;
  }, fileU);
  const fails = [];
  const dir = path.join(root, 'assets', 'hdri');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.hdr'));
  const big = files.filter((f) => fs.statSync(path.join(dir, f)).size > 8 * 1024 * 1024);
  if (files.length < 6) fails.push('HDRI failų ' + files.length);
  if (big.length) fails.push('> 8 MB: ' + big.join(', '));
  if (early) fails.push('HDRI įkeltas be reikalo (' + early + ')');
  for (const x of res.sky) {
    if (x.err) fails.push(`${x.key}: ${x.err}`);
    // su matomu saulės disku – ±5°; debesuotas / prieblandos dangus be disko: „saulė“ = šviesiausia švytinti vieta, ±15°
    else if (Math.abs(x.d) > (x.disc ? 5 : 15)) fails.push(`${x.key} šiaurė ${x.north}°: HDRI saulė nukrypusi ${x.d}°`);
    else if (Math.abs(x.dHalo) > 5) fails.push(`${x.key} šiaurė ${x.north}°: šviesiausias dangus nukrypęs ${x.dHalo}°`);
    else if (Math.abs(x.dLight) > 0.5) fails.push(`${x.key}: šešėlių šviestuvas nukrypęs ${x.dLight}°`);
  }
  if (res.ptHdri !== 'overcast') fails.push('kelio sekimo kadre dangus ' + res.ptHdri);
  if (errs.length) fails.push(...errs.slice(0, 3));
  const mx = Math.max(...res.sky.filter((x) => !x.err && x.disc).map((x) => Math.abs(x.d))), md = Math.max(...res.sky.filter((x) => !x.err && !x.disc).map((x) => Math.abs(x.d))), mh = Math.max(...res.sky.filter((x) => !x.err).map((x) => Math.abs(x.dHalo)));
  const sizes = files.map((f) => (fs.statSync(path.join(dir, f)).size / 1048576).toFixed(1)).join('/');
  console.log(fails.length ? 'REN-03 NEPAVYKO: ' + fails.join('; ') : `REN-03 OK – ${files.length} HDRI (${sizes} MB), įkeliami tik prireikus; HDRI saulė prieš saulės azimutą: su saulės disku didžiausias nuokrypis ${mx}°, be disko (švytėjimas) ${md}° (šviesiausias dangus giedram / debesėliams ${mh}°; ${res.sky.length} atvejai, šiaurė 0/90/217°); automatiškai: ${Object.entries(res.pick).map(([k, x]) => k + ' → ' + x).join(', ')}; PT kadras su „overcast“`);
  await b.close(); srv.close();
  process.exit(fails.length ? 1 : 0);
})();
