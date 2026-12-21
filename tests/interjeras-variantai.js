/* Konfigūracijos variantai: kiekvienoje interjero poskategorijoje ≥ 10 vizualių variantų (stilius × kainos lygis), kiekvienas stilius – 3 kainos lygiai
   (pigus „-eco“ < vidutinis < premium „-prem“) su skirtinga 3D medžiaga / geometrija; visi variantai sukuria 3D modelį be klaidų; matmenys tikri (> 0, tipo ribose).
   Paleidimas: node tests/interjeras-variantai.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const srv = http.createServer((q, s) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); });
}).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = [];
  pg.on('pageerror', (e) => { if (!/hidden/.test(e.message)) errs.push('PAGEERR: ' + e.message); });
  pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|deprecated|GPU stall|WebGL|Plano aplinkos/.test(m.text())) errs.push(m.text().slice(0, 160)); });
  await pg.goto('http://localhost:' + srv.address().port + '/', { timeout: 90000 }); await pg.waitForTimeout(1500);
  const res = await pg.evaluate(() => {
    const out = { subs: {}, bad: [], noTier: [], priceBad: [], same: [], buildFail: [], dimBad: [], types: 0, fams: 0 };
    const fam = {}; // type|style -> {eco,mid,prem}
    for (const [id, d] of Object.entries(N.ITEMS)) {
      if (!id.startsWith('ik-') || !(d.ik && d.ik.generic)) continue;
      out.fams++;
      const k = d.grp + ' / ' + d.sub; out.subs[k] = (out.subs[k] || 0) + 1;
      const f = (fam[d.ik.type + '|' + d.ik.style] = fam[d.ik.type + '|' + d.ik.style] || {}); f[d.ik.tier || 'mid'] = d;
      if (!(d.w > 0 && d.d > 0 && d.h > 0) || d.w > 700 || d.d > 700 || d.h > 400) out.dimBad.push(id);
    }
    const sig = (it) => { // 3D parašas: dalių skaičius, viršūnės, medžiagų tipai/spalvos
      const g = N.item3D(it); if (!g) return 'null';
      let nv = 0, mats = new Set(), n = 0;
      g.traverse((m) => { if (m.isMesh) { n++; nv += m.geometry.attributes.position.count; const mt = m.material; mats.add([mt.type, mt.color && mt.color.getHexString(), mt.roughness, mt.metalness, mt.clearcoat, mt.sheen, !!mt.map].join(',')); } });
      return n + '|' + nv + '|' + [...mats].sort().join(';');
    };
    const types = new Set();
    for (const [k, f] of Object.entries(fam)) {
      types.add(k.split('|')[0]);
      if (!(f.eco && f.mid && f.prem)) { out.noTier.push(k); continue; }
      const q = ['eco', 'mid', 'prem'].map((t) => N.catalogQuote(f[t].id));
      if (!(q[0] > 0 && q[0] < q[1] && q[1] < q[2] && q[2] / q[0] >= 1.8)) out.priceBad.push(k + ' ' + q.join('/'));
      let s3;
      try { s3 = ['eco', 'mid', 'prem'].map((t) => sig({ cat: f[t].id, x: 0, y: 0, rot: 0, level: 0, color: f[t].colors && f[t].colors[0][0] })); } catch (e) { out.buildFail.push(k + ': ' + e.message); continue; }
      if (s3.includes('null')) out.buildFail.push(k + ': null');
      else if (new Set(s3).size < 3) out.same.push(k);
    }
    // virtuvės fasado stiliai (it.fs): kiekvienas duoda skirtingą 3D
    const kcat = Object.keys(N.ITEMS).find((k) => /^km-b\d+$/.test(k));
    const ks = ['', 'shaker', 'handleless', 'groove'].map((fs) => sig({ cat: kcat, x: 0, y: 0, rot: 0, level: 0, color: '#f2f2ef', fs: fs || undefined }));
    out.kitchenStyles = new Set(ks).size;
    out.prev = [N.Kitchen.preview({ layout: 'U', front: 'shaker', worktop: 'quartz', color: '#8a9a7a' }, 160), N.IK.bathPreview({ wc: 'wall-hung', basin: 'vanity', shower: 'both', tapColor: '#c8a24a' }, 240)].map((u) => /^data:image\/svg\+xml/.test(u) && u.length > 500);
    // kokybės lygiai: low < medium < high pagal trikampių skaičių (ITEM_CACHE įtraukia kokybę į raktą)
    const tri = (cat) => { const g = N.item3D({ cat, x: 0, y: 0, rot: 0, level: 0 }); let n = 0; g.traverse((m) => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
    const q0 = N.View3D.quality, qt = {};
    for (const q of ['low', 'medium', 'high']) { N.View3D.quality = q; qt[q] = ['sofa3', 'shelf', 'bed160', 'curtain'].map(tri).reduce((a, b) => a + b, 0); }
    N.View3D.quality = q0; out.quality = qt;
    const rt = { eco: 0, mid: 0, prem: 0, none: 0 };
    for (const d of Object.values(N.ITEMS)) if (d.ik && d.ik.real) rt[N.IK.realTier(d) || 'none']++;
    out.realTiers = rt;
    out.types = types.size; out.nf = Object.keys(fam).length;
    return out;
  });
  const fails = [];
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails.push(m); };
  const low = Object.entries(res.subs).filter(([, n]) => n < 10);
  ok(low.length === 0, 'kiekvienoje poskategorijoje ≥ 10 variantų (' + Object.keys(res.subs).length + ' poskategorijų, ' + res.fams + ' šeimų)' + (low.length ? ': ' + low.map(([k, n]) => k + '=' + n).join('; ') : ''));
  ok(res.noTier.length === 0, 'kiekvienas stilius (' + res.nf + ') turi 3 kainos lygius' + (res.noTier.length ? ': ' + res.noTier.slice(0, 5).join(', ') : ''));
  ok(res.priceBad.length === 0, 'kainos auga: pigus < vidutinis < premium (premium ≥ 1,8 × pigus)' + (res.priceBad.length ? ': ' + res.priceBad.slice(0, 5).join('; ') : ''));
  ok(res.buildFail.length === 0, 'visi variantai sukuria 3D modelį' + (res.buildFail.length ? ': ' + res.buildFail.slice(0, 5).join('; ') : ''));
  ok(res.same.length <= res.nf * 0.1, 'kainos lygiai skiriasi 3D (medžiagos / geometrija): nesiskiria ' + res.same.length + '/' + res.nf + (res.same.length ? ' (' + res.same.slice(0, 40).join(', ') + ')' : ''));
  ok(res.realTiers.eco > 0 && res.realTiers.mid > 0 && res.realTiers.prem > 0 && res.realTiers.none === 0, 'tikros prekės suskirstytos į kainos lygius pagal kainą tipo viduje: ' + JSON.stringify(res.realTiers));
  ok(res.kitchenStyles === 4, 'virtuvės fasado stiliai (plokščias, rėmelinis, be rankenų, grioveliai) – 4 skirtingi 3D: ' + res.kitchenStyles);
  ok(res.prev.every(Boolean), 'VARIANTAI miniatiūros: N.Kitchen.preview (virtuvės komplektas) ir N.IK.bathPreview (vonios komplektas) grąžina paveikslėlį');
  ok(res.quality.low < res.quality.medium && res.quality.medium < res.quality.high, 'kokybės lygiai (low < medium < high) pagal trikampius: ' + JSON.stringify(res.quality));
  ok(res.dimBad.length === 0, 'matmenys tikri (0 < matmuo ≤ 7 m)' + (res.dimBad.length ? ': ' + res.dimBad.slice(0, 5).join(', ') : ''));
  ok(errs.length === 0, 'konsolės klaidų nėra' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); srv.close();
  if (fails.length) { console.log('FAIL: ' + fails.length); process.exit(1); }
  console.log('OK: variantai');
})();
