#!/usr/bin/env node
/* P: skelbimo surinkimas – greitam krovimui (BAIGTA: pradžios ekranas ≤ 3 s, 10 Mb/s, 150 ms, gzip).
   Šaltiniai app/ lieka atskiri; čia iš jų sudaroma kopija dist/, kurioje index.html scenarijai sujungti į kelis sumažintus failus js/b<n>-<maiša>.js (aplanke js/, nes dalis failų kelią skaičiuoja pagal document.currentScript).
   – Eilės tvarka nekeičiama; kiekvienas failas mažinamas atskirai (esbuild, be modulių formato – viršutinio lygio vardai lieka), licencijų komentarai (/*! … *​/) paliekami.
   – Ryšuliai pažymimi <link rel="preload">, kad siųstųsi lygiagrečiai dar prieš pasiekiant kūno pabaigą.
   – Didelės duomenų lentelės sutraukiamos (tools/sutraukti.js), naršyklėje atstatomos tos pačios.
   – Kiti failai (duomenys, tingiai kraunami scenarijai, paveikslai) kopijuojami nepakeisti.
   node tools/surinkti.js [<app>] [<dist>] */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const esbuild = require('esbuild'), sutraukti = require('./sutraukti.js');
const ROOT = path.join(__dirname, '..');
/* Ryšulių ribos (dalis viso suspausto dydžio): pirmieji mažesni – siunčiant lygiagrečiai jie baigiasi anksčiau ir yra vykdomi, kol siunčiami likę. */
const RIBOS = [0.13, 0.32, 0.6, 0.8];
function surinkti(app, dist) {
  if (path.resolve(dist) === path.resolve(app)) throw new Error('dist negali sutapti su app');
  fs.rmSync(dist, { recursive: true, force: true });
  fs.cpSync(app, dist, { recursive: true });
  let html = fs.readFileSync(path.join(app, 'index.html'), 'utf8');
  const RE = /<script src="([^"]+)"><\/script>/g, src = [...html.matchAll(RE)].map((m) => m[1]);
  if (new Set(src).size !== src.length) throw new Error('index.html tas pats scenarijus du kartus');
  if (/<script(?! src="[^"]+"><\/script>)(?! data-pk>)/.test(html)) throw new Error('index.html yra kitokių <script> žymų – surinkimas jų nemoka');
  const rd = (f) => fs.readFileSync(path.join(app, f), 'utf8');
  /* Failai, kurie kitus įkelia per document.write arba skaičiuoja kelią pagal currentScript: ryšulyje jų elgsena kitokia, todėl čia – aiškiai aprašyti; naujas toks failas sustabdo surinkimą. */
  const WRITE = new Set(['js/i18n.js', 'js/kat-import.js', 'js/apdaila-lubu-sablonai.js', 'js/statyb-konstrukcijos.js']), CUR = new Set(['js/kat-import.js', 'js/isore-data.js']);
  const be = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  src.forEach((f) => { if (/\.min\.js$/.test(f)) return; const t = be(rd(f)); if (/document\.write\(/.test(t) && !WRITE.has(f)) throw new Error(f + ': document.write – aprašyti tools/surinkti.js'); if (/document\.currentScript/.test(t) && !CUR.has(f)) throw new Error(f + ': document.currentScript – aprašyti tools/surinkti.js'); });
  const IK = /\[((?:'[\w-]+\.js',?\s*)+)\]\.forEach\(\(f\) => document\.write/.exec(rd('js/kat-import.js'));
  if (!IK) throw new Error('kat-import.js: nerastas interjero failų sąrašas');
  const ik = IK[1].match(/[\w-]+\.js/g).map((f) => 'js/' + f);
  const eile = []; // { f } arba { f, t } – papildomas kodas
  src.forEach((f) => {
    if (f === 'js/kat-import.js') { eile.push({ f: '(IK)', t: 'window.__IK_LOADED=1;' }, { f }, ...ik.map((g) => ({ f: g }))); return; } // kaip document.write: iškart po kat-import.js
    if (f === 'js/apdaila-lubu-sablonai.js') eile.push({ f: 'js/fable-tekstura.js' }); // būtų įkelta per document.write
    eile.push({ f, riba: f === 'js/i18n.js' }); // po i18n.js – ryšulio riba: kitos kalbos žodynas (document.write) turi įsikelti prieš kitus failus
  });
  /* Didelės duomenų lentelės (medžiagos, prekės) – sutrauktos (tools/sutraukti.js): kai svetainė failus siunčia nesuspaustus, tai ~1,6 MB mažiau iki pradžios. */
  const SUTR = { 'js/core/materials-data.js': ['"materials": [\n', '\n  ]'], 'js/ik-data-baldai.js': [' rows: [\n', '\n]'], 'js/ik-data-sviestuvai.js': [' rows: [\n', '\n]'], 'js/ik-data-dekoras.js': [' rows: [\n', '\n]'] };
  const sutr = (f, t) => {
    if (!SUTR[f]) return t;
    const [a, b] = SUTR[f], i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw new Error(f + ': pasikeitė sandara – pataisyti SUTR (tools/surinkti.js)');
    const i0 = i + a.lastIndexOf('['), j1 = j + b.length; return t.slice(0, i0) + sutraukti.kodas((0, eval)(t.slice(i0, j1))) + t.slice(j1);
  };
  const isk = [];
  const kodas = eile.map(({ f, t: t0, riba }) => {
    let t = t0 || sutr(f, rd(f));
    if (/^\s*['"]use strict['"]/.test(t)) throw new Error(f + ': viršutinio lygio „use strict“ sujungus galiotų ir kitiems');
    // tekstu įrašyti paveikslai (> 2 kB) – į atskirus failus: siunčiami tik parodžius
    if (!/\.min\.js$/.test(f)) t = t.replace(/(["'])data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]{2700,})\1/g, (m, q, e, d) => {
      const b = Buffer.from(d, 'base64'), v = `img/b/${crypto.createHash('sha256').update(b).digest('hex').slice(0, 12)}.${e === 'jpeg' ? 'jpg' : e}`;
      fs.mkdirSync(path.join(dist, 'img', 'b'), { recursive: true }); fs.writeFileSync(path.join(dist, v), b); isk.push(f); return q + v + q;
    });
    const min = /\.min\.js$/.test(f) ? t : esbuild.transformSync(t, { loader: 'js', minify: true, charset: 'utf8', legalComments: 'inline', target: 'es2020' }).code;
    return { f, riba, t: min.replace(/\s+$/, ''), z: zlib.gzipSync(min).length };
  });
  // ryšuliai pagal suspaustą dydį, eilės tvarka išlaikoma; po „riba“ failo – visada naujas ryšulys
  const viso = kodas.reduce((s, k) => s + k.z, 0), R = [[]]; let suma = 0, ri = 0, naujas = false;
  kodas.forEach((k) => {
    if (naujas || (ri < RIBOS.length && suma >= viso * RIBOS[ri])) { if (!naujas) ri++; R.push([]); naujas = false; }
    R[R.length - 1].push(k); suma += k.z; if (k.riba) naujas = true;
  });
  const vardai = R.map((g, i) => {
    const t = g.map((k) => k.t).join('\n;\n') + '\n', v = `js/b${i}-${crypto.createHash('sha256').update(t).digest('hex').slice(0, 10)}.js`;
    fs.writeFileSync(path.join(dist, v), t); return v;
  });
  // pirmas ryšulys (three.min.js, i18n.js) – ten pat, kiti – paskutinio scenarijaus vietoje (visas puslapis jau yra)
  let n = 0;
  html = html.replace(RE, () => { n++; return n === src.length ? vardai.map((v) => `<script src="${v}"></script>`).join('\n') : ''; }).replace(/\n{2,}/g, '\n');
  html = html.replace('</head>', vardai.map((v, i) => `<link rel="preload" as="script" href="${v}" data-k="${Math.round(R[i].reduce((s, k) => s + k.z, 0) / 1e3)}">`).join('\n') + '\n</head>');
  fs.writeFileSync(path.join(dist, 'index.html'), html);
  return { iskelta: isk.length, scenariju: src.length, rysuliai: vardai.map((v) => ({ v, b: fs.statSync(path.join(dist, v)).size, gz: zlib.gzipSync(fs.readFileSync(path.join(dist, v))).length })) };
}
module.exports = { surinkti };
if (require.main === module) {
  const r = surinkti(path.resolve(process.argv[2] || path.join(ROOT, 'app')), path.resolve(process.argv[3] || path.join(ROOT, 'dist')));
  r.rysuliai.forEach((x) => console.log(`${x.v}  ${(x.b / 1e6).toFixed(2)} MB, gzip ${(x.gz / 1e3).toFixed(0)} kB`));
  console.log(`${r.scenariju} scenarijai → ${r.rysuliai.length}, paveikslų iškelta ${r.iskelta}; gzip ${(r.rysuliai.reduce((s, x) => s + x.gz, 0) / 1e6).toFixed(2)} MB`);
}
