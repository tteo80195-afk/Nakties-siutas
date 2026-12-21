/* VARIANTAI: tikrų (informatorių) produktų 3D atitikmuo – artimiausias procedūrinis variantas pagal tipą, matmenis, spalvą ir kainą.
   susiek(produktas, kandidatai, N) → { cand, taikymas, ... } arba null (jei kategorijoje nėra tinkamo atitikmens – produktas programoje nerodomas).
   Atitikmuo nekopijuoja parduotuvės nuotraukų ar aprašų: nustatomi tik programos modelio laukai (taikymas), 3D parametrai ir modelio kainos kodai. */
'use strict';
const L = require('./variantai-lib.js');
const norm = L.norm;
const hex3 = (h) => { h = String(h || '').replace('#', ''); const n = parseInt(h, 16); return h.length === 6 && !isNaN(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : null; };
const cd = (a, b) => { const x = hex3(a), y = hex3(b); return x && y ? Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / 441 : 0.5; };
const pd = (r, c) => (r.kaina.eur > 0 && c.kaina.eur > 0 ? Math.min(3, Math.abs(Math.log(r.kaina.eur / c.kaina.eur))) / 3 : 0);
const best = (list, r, wp) => { let b = null, bs = 9e9; list.forEach((c) => { const s = cd(r.vizualas && r.vizualas.spalva, c.vizualas.spalva) + pd(r, c) * (wp == null ? 0.25 : wp); if (s < bs) { bs = s; b = c; } }); return b; };
const dims = (r) => (r.matmenys && r.matmenys.mm) || [];
const txt = (r) => norm([r.tipas, r.pavadinimas, (r.variantai.medziagos || []).join(' '), (r.variantai.spalvos || []).join(' ')].join(' '));
const lau = (c) => (c.taikymas && c.taikymas.laukai) || {};

function susiek(r, cands, N) {
  const T = txt(r), tp = norm(r.tipas), d = dims(r);
  const K = (f) => cands.filter(f);
  const MAT = (c) => N.MAT[lau(c).mat] || {};
  switch (r.kategorija) {
    case 'langai': {
      let fr = /alium/.test(T) ? 'alu' : /medin|mediena|ąžuol|pusi/.test(T) ? 'wood' : 'pvc', st;
      if (/stoglang|stogo lang|stogo liuk|liukas|tunel/.test(tp)) { fr = 'wood'; st = 'single'; }
      else if (/stumdom|kampin|stiklinim/.test(tp)) { fr = 'alu'; st = 'hst'; }
      else if (/panoram/.test(tp)) { fr = 'alu'; st = (d[0] || 0) >= 2000 || /m²/.test(r.kaina.vienetas || '') ? 'corner' : 'tall'; }
      else if (/fiksuot/.test(T)) st = 'fixed';
      else { const w = d[0] || 900, h = d[1] || 1200; st = Math.max(w, h) >= 2000 && Math.min(w, h) >= 900 && h >= 2000 ? 'tall' : w < 1100 ? 'single' : w < 1800 ? 'double' : 'triple'; }
      const col = r.vizualas && r.vizualas.spalva, light = col ? cd(col, '#f3f3f0') < 0.12 : true;
      if (fr === 'pvc' && !light) fr = 'pvcl';
      const a = K((c) => c.taikymas.objektas === 'langas' && lau(c).frame === fr && lau(c).style === st);
      return best(a.length ? a : K((c) => c.taikymas.objektas === 'langas' && lau(c).frame === fr), r);
    }
    case 'durys': {
      if (/segment|pakelia|garaz|rulon|varti|vartai/.test(tp + ' ' + T) && !/vidaus|durų varčia/.test(tp)) {
        const dbl = (d[0] || 0) >= 3600 ? 'garage-double' : 'garage';
        const g = K((c) => c.taikymas.objektas === 'durys' && lau(c).type === dbl);
        if (g.length) return best(g, r, 0.2);
      }
      const ext = /lauko|isorin/.test(tp) || (/nenurodyta/.test(tp) && /lauko|isorin/.test(T));
      const a = K((c) => c.taikymas.objektas === 'durys' && !!(N.DOOR_TYPES[lau(c).type] || {}).ext === ext && !/garage/.test(lau(c).type) && lau(c).type !== 'opening');
      // artimiausias pagal kainą, tada spalvą (skirtingos kainos grupės – skirtingi durų tipai)
      return best(a, r, 1.2);
    }
    case 'laiptai': {
      /* tipas pagal aprašą: sraigtiniai (nėra aprašo – sraigtiniai: seniausi informatorių įrašai), plaukiojantys / konsoliniai, L / U formos, tiesūs */
      const ty = /plaukiojan|konsolin/.test(T) ? 'floating' : /vedykl|kvarto|winder/.test(T) ? 'L-winder' : /\bu\s*formos|u formos|\bu-/.test(T) ? 'U' : /\bl\s*formos|l formos|kampiniai/.test(T) ? 'L-landing' : /tiesus|tiesiniai|tiesi\b|tiesūs|vienaaukst|moduliniai|modulinis/.test(T) ? 'straight' : 'spiral';   // moduliniai (centrinė sija) – artimiausias modelio variantas: tiesūs
      const stru = /metal|plien|nerud/.test(T) ? 'steel' : /betonin/.test(T) ? 'concrete' : /medin|mediena|ąžuol|uosis|pušis|buko/.test(T) ? 'wood' : null;
      let a = K((c) => c.taikymas.objektas === 'laiptai' && (c.vizualas.parametrai || {}).type === ty);
      const b = stru ? a.filter((c) => (c.vizualas.parametrai || {}).structure === stru) : [];
      return best(b.length ? b : a, r, 0.3);
    }
    case 'sildymas': {   // modelyje yra tik vidinis šilumos siurblio / katilo blokas (heatpump-in); radiatoriai, grindinis šildymas, termostatai 3D atitikmens neturi (nerodomi, kol modelis jų neturi)
      if (!/siurbl|katil|boiler|kaupikl|oras-vanduo|gruntas-vanduo|geoterm|hibridin/.test(T)) return null;
      return best(K((c) => c.kategorija === 'sildymas' && c.taikymas && lau(c).cat === 'heatpump-in'), r, 0.4);
    }
    case 'kiemas': {
      const tipoCands = (t) => K((c) => c.kategorija === 'kiemas' && c.taikymas && c.tipas === t);
      if (/basein|baseyn/.test(T)) {
        const kind = /karkas|pastatom|isardom|išardom/.test(T) ? 'karkasinis (pastatomas)' : /betonin/.test(T) ? 'betoninis' : 'kompozitinis';
        const a = K((c) => c.kategorija === 'kiemas' && c.tipas === 'Baseinas' && (lau(c).how === 'pool') && (c.variantai.parametrai || {}).tipas === kind);
        const W = (d[0] || 0) / 10, H = (d[1] || 0) / 10;     // mm → cm; nežinomi matmenys – vidutinis 800×400
        const dd = (c) => { const sz = lau(c).size || [800, 400]; return Math.abs(sz[0] - (W || 800)) + Math.abs(sz[1] - (H || 400)); };
        return a.length ? a.reduce((b, c) => (!b || dd(c) < dd(b) ? c : b), null) : null;
      }
      if (/augalai ir veja/.test(T)) {   // augalas: ta pati rūšis (veislė) iš Aplinkos lapo „Augalų augimas“, pagal aukštį; sėklos / be formos – null (sąrašas → docs/komanda/aplinka.md)
        const GEN = [[/tuja/, /tuja/], [/kadag/, /kadag/], [/pusis|pinus/, /pusis|pinus/], [/azuol/, /azuol/], [/egle|picea/, /egle|picea/], [/hortenz/, /hortenz/], [/alyva/, /alyva/], [/levand/, /levand/], [/bukmedi|buksmedi/, /buksmedi|bukmedi/]];
        const g = GEN.find(([re]) => re.test(T)); if (!g) return null;
        const pl = K((c) => c.kategorija === 'kiemas' && c.taikymas && /^augalai ir veja/.test(norm(c.tipas)) && g[1].test(norm(c.pavadinimas)));
        if (!pl.length) return null;
        const m = /(\d+)(?:\s*-\s*(\d+))?\s*cm/.exec(String(r.matmenys && r.matmenys.raw || '').toLowerCase()) || /(\d+)(?:\s*-\s*(\d+))?\s*cm/.exec(T), H = m ? (+m[1] + +(m[2] || m[1])) / 2 : null;
        const words = T.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
        const sc = (c) => { const nm = norm(c.pavadinimas), cult = (nm.match(/'([^']+)'/) || [])[1]; const stem = (w) => w.slice(0, 4), tw = new Set(words.map(stem)), shared = nm.replace(/\(.*$/, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && tw.has(stem(w))).length; const cm = (cult && words.some((w) => cult.toLowerCase().includes(w)) ? 10 : 0) + shared * 3; const h0 = ((c.vizualas.parametrai || {}).h || 0) / 10; return cm - (H && h0 ? Math.abs(Math.log(H / h0)) : 0); };
        return pl.reduce((b, c) => (!b || sc(c) > sc(b) ? c : b), null);
      }
      if (/stogine automobiliui|carport|pastoge automobiliui/.test(T)) { const a = tipoCands('Stoginė automobiliui'); return a.length ? best(a, r, 0.3) : null; }
      const T2 = /augalai ir veja/.test(T) ? null : /terasin|wpc|kietmedis|termo mediena/.test(T) ? ['Terasinės lentos'] : /trinkel|plytel|bordiur|bortai|klinker|grindinio plokste/.test(T) ? ['Trinkelės ir dangos'] : /kubil|spa\b|dzakuz/.test(T) ? ['Lauko kubilas', 'Kubilas / SPA'] : /pirtis/.test(T) ? ['Lauko pirtis (namelis)'] : /pergol|pavesin|siltnam|stogine terasai|zieman|veranda/.test(T) ? ['Pergola / pavėsinė'] : /gult/.test(T) ? ['Gultai'] : /dusas/.test(T) ? ['Lauko dušas'] : /kepsin|lauko virtuv/.test(T) ? ['Lauko virtuvė su kepsnine'] : /terasin/.test(T) ? ['Terasinės lentos'] : /trinkel/.test(T) ? ['Trinkelės ir dangos'] : /sviestuv|apsviet|prozektor|stulpelis|led juosta/.test(T) ? ['Lauko šviestuvai'] : null;
      if (!T2) return null;
      const a = [].concat(...T2.map(tipoCands));
      return a.length ? best(a, r, 0.5) : null;
    }
    case 'fasadai': {
      const sf = /klinker|plyt/.test(T) ? /^bricks?$/ : /tink|dazym|dažym|dekoratyv/.test(T) ? /^plaster$/ : /dailylent|apkal|mediena|medin|termo|maumedz|maumedž|kedras|degint/.test(T) ? /^siding$/ : /akmen|akmuo/.test(T) ? /^stone$/ : /skalun|skalūn/.test(T) ? /^tiles$/ : /kasetes|kasetės|skarda|metalin|gofruot/.test(T) ? /^(corrugated|panels)$/ : /fibrocement|hpl|plokst/.test(T) ? /^panels$/ : null;
      const a = K((c) => c.taikymas.objektas === 'medziaga' && c.kategorija === 'fasadai' && (!sf || sf.test(c.vizualas['paviršius'] || '')));
      return best(a, r, 0.1);
    }
    case 'turekliai': {
      const k = /stikl/.test(T) ? 'glass' : /lyn/.test(T) ? 'cable' : /medin|mediena|ąžuol|uosis|pušis|bukas/.test(T) ? 'wood' : 'steel';
      return best(K((c) => c.taikymas.objektas === 'turekliai' && lau(c).railing === k), r, 0);
    }
    case 'grindys': {
      const tile = /plytel/.test(tp);
      return best(K((c) => c.taikymas.objektas === 'medziaga' && MAT(c).group === 'floor' && (/tile|mosaic/.test(MAT(c).tex || '') === tile)), r, 0.15);
    }
    case 'sienos': {
      const re = /plytel/.test(tp) ? /plytel|tile|zellige|metro|mozaik/i : /tapet/.test(tp) ? /tapet/i : /dazai/.test(tp) ? /da[žz]ai/i : /tink/.test(tp) ? /tink/i : null;
      const a = K((c) => c.taikymas.objektas === 'medziaga' && ['wall', 'tile'].includes(MAT(c).group) && (!re || re.test(c.pavadinimas) || (re.test('tile') && MAT(c).group === 'tile')));
      return best(a, r, 0.1);
    }
    case 'lubos': {
      const a = K((c) => c.taikymas.objektas === 'medziaga' && MAT(c).group === 'ceil');
      const paint = a.filter((c) => /da[žz]ai|gk|gipso|plok/i.test(c.pavadinimas));
      return best(/da[žz]ai/.test(tp) || /gipso/.test(tp) ? (paint.length ? paint : a) : a, r, 0.1);
    }
    case 'stogai': {
      const id = /betonin/.test(T) ? /concrete/ : /keramin|molio/.test(T) ? /ceramic/ : /bitumin/.test(T) ? /shingle/ : /plieni|metalin/.test(T) ? /steeltile/ : /falc/.test(T) ? /seam/ : /skard|profil/.test(T) ? /profile/ : /skal/.test(T) ? /slate/ : null;
      const a = K((c) => c.taikymas.objektas === 'stogas' && lau(c).type === 'gable' && (!id || id.test(lau(c).cover)));
      return best(a, r, 0);
    }
    case 'virtuves': {
      const top = /stalvir/.test(tp);
      const w = Math.max(d[0] || 0, d[1] || 0), kit = /komplekt/.test(tp), shp = kit ? (w >= 3300 ? 'U' : w >= 2500 ? 'L' : 'line') : 'line';
      const a = K((c) => c.taikymas.objektas === 'virtuve' && lau(c).shape === shp);
      if (top) { const wt = (c) => (N.MAT[lau(c).top] || {}).color; return a.reduce((b, c) => (!b || cd(r.vizualas && r.vizualas.spalva, wt(c)) < cd(r.vizualas && r.vizualas.spalva, wt(b)) ? c : b), null); }
      return best(a, r, 0);
    }
    case 'vonios': {
      const cat = /klozet/.test(tp) ? (/pastatom/.test(T) ? 'toilet-floor' : 'toilet') : /praustuv/.test(tp) && !/maisytuv/.test(tp) ? (/dvigub/.test(T) ? 'sink2' : 'sink') : /vonios baldai/.test(tp) ? 'sink' : /^vonia/.test(tp) ? (/laisvai|free/.test(T) ? 'bath-free' : /kampin/.test(T) ? 'bath-corner' : 'bathtub') : /duso/.test(tp) ? 'shower-walkin' : null;
      return cat ? best(K((c) => c.taikymas.objektas === 'daiktas' && lau(c).cat === cat), r, 0) : null;
    }
    case 'sviestuvai': {
      const cat = { lubinis: 'ceiling-light', pakabinamas: 'pendant', sieninis: 'wall-light', torseras: 'lamp-floor', ileidziamas: 'spotlight' }[tp];
      if (cat) return best(K((c) => c.taikymas.objektas === 'daiktas' && lau(c).cat === cat), r, 0);
      if (tp === 'stalinis') return best(K((c) => c.taikymas.objektas === 'daiktas' && lau(c).cat === 'lamp-table'), r, 0);
      if (/lauko/.test(T) && /sienin/.test(T)) return best(K((c) => c.taikymas.objektas === 'daiktas' && lau(c).cat === 'wall-light'), r, 0);
      return null;
    }
    case 'baldai': {
      const w = Math.max(d[0] || 0, d[1] || 0);
      let cat = null;
      if (/sofa/.test(tp)) cat = 'sofa3';
      else if (/lovos|lova/.test(tp)) cat = w && w <= 1000 ? 'bed90' : 'bed160';
      else if (/^stalas/.test(tp)) cat = /kavos|žurnalin/.test(T) ? 'coffee' : 'dining6';
      else if (/^kede/.test(tp)) cat = 'chair';
      else if (/drabuziu spinta/.test(tp)) cat = 'wardrobe';
      else if (/kilimas/.test(tp)) cat = 'rug';
      else if (/prieskambario suolas/.test(tp)) cat = 'shoe-bench';
      else if (/prieskambario spinta|prieskambario komplektas/.test(tp)) cat = 'hall-wardrobe';
      else if (/batu lentyna|prieskambario lentyna/.test(tp)) cat = 'shoe-cabinet';
      else if (/komoda/.test(tp)) cat = 'dresser';
      else if (/kabykla/.test(tp)) cat = 'coat-rack';
      const a = cat ? K((c) => c.taikymas.objektas === 'daiktas' && lau(c).cat === cat) : [];
      return a.length ? best(a, r, 0) : null;
    }
    case 'iranga': {
      const M = [[/krosnel/, 'Malkinė krosnelė'], [/biotanol|bioetanol/, 'Biožidinys'], [/zidinys \(malkin/, 'Malkinis židinys'], [/zidinys \(elektr/, 'Elektrinis židinys'], [/zidinys \(dujin/, 'Dujinis židinys'], [/infrarau|sauna \//, 'Infraraudonųjų spindulių sauna'], [/dzakuzi|spa/, 'Sūkurinė vonia (džakuzi)'], [/garu gener|hamam/, 'Garinė pirtis (hamamas)'], [/pirtis \(lauko/, 'Suomiška sauna'], [/kino|garso/, 'Namų kino salė'], [/biliard|zaidim/, 'Biliardo stalas'], [/vyno/, 'Vyno kambarys / vyno spinta'], [/sporto/, 'Namų sporto salė']];
      const hit = M.find(([re]) => re.test(tp)), ft = hit && norm(hit[1]);
      const a = ft ? K((c) => c.taikymas.objektas === 'daiktas' && norm(c.tipas || '') === ft) : [];
      return a.length ? best(a, r, 0.4) : null;
    }
    case 'virtuves-priedai': {
      const ids = /saldytuv/.test(tp) ? (/dvid|side|dviej/.test(T) ? ['KAT-VIR-047'] : ['fridge', 'KAT-VIR-043', 'KAT-VIR-045']) : /orkait/.test(tp) ? (/mikrobang|kompakt/.test(T) ? ['KAT-VIR-054'] : ['KAT-VIR-052']) : /indaplov/.test(tp) ? (/45/.test(T) ? ['KAT-VIR-040'] : ['KAT-VIR-039']) : /kaitlent/.test(tp) ? (/80/.test(T) ? ['KAT-VIR-050'] : ['KAT-VIR-049']) : null;
      return ids ? best(K((c) => c.taikymas.objektas === 'daiktas' && ids.includes(lau(c).cat)), r, 0.3) : null;
    }
    case 'dekoras': {
      const cat = /kilim/.test(tp) ? 'rug' : /uzuolaid|roletas|zaliuz/.test(tp) ? 'curtain' : null;
      return cat ? best(K((c) => c.taikymas.objektas === 'daiktas' && lau(c).cat === cat && c.kategorija === 'dekoras'), r, 0) : null;
    }
    default: return null;
  }
}
module.exports = { susiek };
