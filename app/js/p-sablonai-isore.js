/* K4 (P): papildomų šablonų išorė – fasadų paletės, stogų dangos ir langų rėmų spalvos, kad šablonų galerijoje
   (aukštai × rūsiai × miegamieji) namai atrodytų tikrai skirtingai, ne vienodi tamsūs kubai.
   Paletė = fasado medžiaga (N.MAT fac-*, core/facade.js – tik naudojama), viršutinio aukšto ir akcento apdaila, cokolis,
   langų rėmų ir lauko durų spalva, stogo danga šlaitiniam ir plokščiam stogui (N.MAT roof-*).
   fam – fasado medžiagos grupė (tinkas, medis, klinkeris, fibrocementas) – skirtingumo matui (tests/p-sablonai.js);
   roofs – kokiems stogams paletė tinka (pvz. raudonas klinkeris ir čerpės – ne plokščiam stogui).
   Naudoja: app/js/p-sablonai.js (specOf – aprašo d.ext taikymas), tools/sablonai-gen.js ir tools/sablonai-import.js (parinkimas).
   Veikia ir naršyklėje (N.TplExt), ir Node (module.exports). */
(function () {
  const ANY = ['gable', 'hip', 'shed', 'barn', 'mansard', 'butterfly', 'flat', 'green', 'half'];
  const PITCHED = ['gable', 'hip', 'mansard', 'half'];
  const MODERN = ['flat', 'green', 'shed', 'butterfly', 'gable', 'barn'];
  // id: { name, fam, ex: p.exterior laukai, frame: langų rėmai, door: lauko durys, cover: šlaitinio stogo danga, flat: plokščio stogo danga, roofs }
  const EXT = {
    'balta-termo': { name: 'baltas tinkas ir termomedis', fam: 'tinkas', ex: { facade: 'fac-plaster-white', accent: 'fac-wood-thermo', plinth: '#3b3f45' }, frame: '#2f3338', door: '#2f3338', cover: 'roof-concrete-graphite', flat: 'roof-pvc-grey', roofs: ANY },
    'kremas-akmuo': { name: 'kreminis tinkas, akmens cokolis', fam: 'tinkas', ex: { facade: 'fac-plaster-cream', plinthMat: 'fac-stone', plinth: '#6b6259' }, frame: '#ffffff', door: '#1f3a5f', cover: 'roof-ceramic-red', flat: 'roof-pvc-grey', roofs: PITCHED },
    'smelis-medus': { name: 'smėlio tinkas, medinis viršus', fam: 'tinkas', ex: { facade: 'fac-plaster-sand', upper: 'fac-wood-honey', accent: 'fac-wood-honey', plinth: '#6b4535' }, frame: '#6b4a33', door: '#6b4a33', cover: 'roof-ceramic-brown', flat: 'roof-gravel', roofs: ANY },
    'pilka-juoda': { name: 'šviesiai pilkas tinkas, juodas medis', fam: 'tinkas', ex: { facade: 'fac-plaster-grey', upper: 'fac-wood-black', accent: 'fac-wood-black', plinth: '#2b2b2b' }, frame: '#111214', door: '#111214', cover: 'roof-seam-black', flat: 'roof-gravel', roofs: MODERN },
    'melsva-balta': { name: 'melsvai pilkas tinkas', fam: 'tinkas', ex: { facade: 'fac-plaster-bluegrey', accent: 'fac-wood-white', plinth: '#3b3f45' }, frame: '#ffffff', door: '#ffffff', cover: 'roof-slate-grey', flat: 'roof-pvc-white', roofs: ['gable', 'hip', 'mansard', 'half', 'shed'] },
    'pieno-gelsva': { name: 'pieno spalvos tinkas, geltonas medis', fam: 'tinkas', ex: { facade: 'fac-plaster-milk', upper: 'fac-wood-yellow', accent: 'fac-wood-yellow', plinth: '#55595f' }, frame: '#ffffff', door: '#3e5a40', cover: 'roof-concrete-green', flat: 'roof-pvc-grey', roofs: ['gable', 'hip', 'mansard', 'half'] },
    'medis-natur': { name: 'natūralaus medžio dailylentės', fam: 'medis', ex: { facade: 'fac-wood-natural', plinth: '#55595f' }, frame: '#2f3338', door: '#2f3338', cover: 'roof-seam-graphite', flat: 'roof-pvc-grey', roofs: ANY },
    'medis-raudonas': { name: 'skandinaviškas raudonas medis', fam: 'medis', ex: { facade: 'fac-wood-red', accent: 'fac-wood-white', plinth: '#2b2b2b' }, frame: '#ffffff', door: '#ffffff', cover: 'roof-concrete-black', flat: 'roof-bitumen', roofs: ['gable', 'hip', 'barn', 'half', 'mansard'] },
    'medis-juodas': { name: 'juodas vertikalus medis', fam: 'medis', ex: { facade: 'fac-wood-black', plinth: '#2b2b2b' }, frame: '#5e5a55', door: '#8b6142', cover: 'roof-seam-black', flat: 'roof-gravel', roofs: ['barn', 'gable', 'shed', 'flat'] },
    'maumedis': { name: 'pilkintas maumedis', fam: 'medis', ex: { facade: 'fac-larch-grey', plinth: '#3b3f45' }, frame: '#2f3338', door: '#2f3338', cover: 'roof-seam-zinc', flat: 'roof-gravel', roofs: ['shed', 'flat', 'green', 'gable', 'butterfly', 'barn'] },
    'medis-balta': { name: 'baltai dažytas medis', fam: 'medis', ex: { facade: 'fac-wood-white', plinth: '#55595f' }, frame: '#2f3338', door: '#1f3a5f', cover: 'roof-steeltile-graphite', flat: 'roof-pvc-grey', roofs: ['gable', 'hip', 'half', 'mansard', 'barn'] },
    'klinkeris-raud': { name: 'raudonas klinkeris', fam: 'klinkeris', ex: { facade: 'fac-brick-red', plinth: '#6b4535' }, frame: '#ffffff', door: '#3b2b22', cover: 'roof-ceramic-natural', flat: 'roof-pvc-grey', roofs: PITCHED },
    'klinkeris-rudas': { name: 'rudas klinkeris ir medis', fam: 'klinkeris', ex: { facade: 'fac-brick-brown', upper: 'fac-wood-natural', accent: 'fac-wood-natural', plinth: '#2b2b2b' }, frame: '#6b4a33', door: '#6b4a33', cover: 'roof-concrete-brown', flat: 'roof-pvc-grey', roofs: ANY },
    'klinkeris-pilk': { name: 'pilkas klinkeris, termomedis', fam: 'klinkeris', ex: { facade: 'fac-brick-grey', accent: 'fac-wood-thermo', plinth: '#2b2b2b' }, frame: '#2f3338', door: '#8b6142', cover: 'roof-ceramic-grey', flat: 'roof-pvc-grey', roofs: ANY },
    'klinkeris-balt': { name: 'baltas klinkeris', fam: 'klinkeris', ex: { facade: 'fac-brick-white', accent: 'fac-wood-cedar', plinth: '#3b3f45' }, frame: '#111214', door: '#111214', cover: 'roof-seam-black', flat: 'roof-gravel', roofs: MODERN.concat(['hip']) },
    'fc-pilkas': { name: 'pilkas fibrocementas ir medis', fam: 'fibrocementas', ex: { facade: 'fac-fc-grey', accent: 'fac-wood-natural', plinth: '#2b2b2b' }, frame: '#111214', door: '#111214', cover: 'roof-seam-graphite', flat: 'roof-pvc-grey', roofs: ANY },
    'fc-baltas': { name: 'baltas fibrocementas, medžio imitacija', fam: 'fibrocementas', ex: { facade: 'fac-fc-white', upper: 'fac-fc-wood', accent: 'fac-fc-wood', plinth: '#3b3f45' }, frame: '#2f3338', door: '#2f3338', cover: 'roof-steeltile-graphite', flat: 'roof-pvc-white', roofs: ANY },
    'fc-smelis': { name: 'smėlio fibrocementas, riešuto medis', fam: 'fibrocementas', ex: { facade: 'fac-fc-sand', accent: 'fac-wood-walnut', plinth: '#5a4a3c' }, frame: '#6b4a33', door: '#6e4a32', cover: 'roof-shingle-brown', flat: 'roof-gravel', roofs: ['gable', 'hip', 'half', 'shed', 'flat', 'butterfly'] },
    'fc-zalias': { name: 'žalsvas fibrocementas', fam: 'fibrocementas', ex: { facade: 'fac-fc-green', accent: 'fac-wood-honey', plinth: '#2b2b2b' }, frame: '#e9e6df', door: '#c4914f', cover: 'roof-seam-zinc', flat: 'roof-pvc-grey', roofs: ['gable', 'shed', 'flat', 'green', 'butterfly', 'barn'] },
  };
  const IDS = Object.keys(EXT);
  /** Stogo „rūšis“ skirtingumo matui: tipas, pusvalmis atskirai. */
  const roofKind = (r) => (!r ? '?' : r.ends === 'half' ? 'half' : r.type);
  const famOf = (d) => (d && d.ext && EXT[d.ext] ? EXT[d.ext].fam : null);

  /** Paletės parinkimas: tinkanti stogui, pirmiausia pageidaujamos (prefFam), tada neužimtos grupės (fam), tada neužimta paletė;
      seed – rotacija, count – kiek kartų paletė jau panaudota (tolygumui). */
  function pick(roofK, seed, usedIds, usedFams, prefFam, count) {
    const n = IDS.length, order = [];
    for (let j = 0; j < n; j++) order.push(IDS[(seed + j * 7) % n]);
    if (count) order.sort((a, b) => (count[a] || 0) - (count[b] || 0)); // tolygiai: mažiausiai naudotos pirmiau (sort stabilus)
    const ok = (id) => EXT[id].roofs.includes(roofK);
    const tries = [
      (id) => ok(id) && prefFam && EXT[id].fam === prefFam && !usedIds.includes(id),
      (id) => ok(id) && !usedFams.includes(EXT[id].fam) && !usedIds.includes(id),
      (id) => ok(id) && !usedIds.includes(id),
      (id) => ok(id),
    ];
    for (const f of tries) { const id = order.find(f); if (id) return id; }
    return 'balta-termo';
  }

  const api = { EXT, IDS, roofKind, famOf, pick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { window.N = window.N || {}; window.N.TplExt = api; }
})();
