#!/usr/bin/env node
/* Sklypo riba pagal kadastro numerį (geoportal.lt INSPIRE WFS; VĮ Registrų centras atviri duomenys, CC BY 4.0).
   Naudojimas:  node tools/kadastras.js 5350/0005:0163 > sklypas.json
   Gautą failą programoje: Aplinka → Sklypas → „Sklypo riba pagal kadastro Nr.“ → pasirinkti failą (arba įklijuoti tekstą).
   Naršyklė pati paimti negali – serveris neleidžia CORS. Reljefo (aukščių) šis šaltinis neduoda. */
const nr = (process.argv[2] || '').trim();
if (!/^\d{4}\/\d{4}:\d{4}$/.test(nr)) { console.error('Naudojimas: node tools/kadastras.js 5350/0005:0163'); process.exit(2); }
const url = 'https://www.inspire-geoportal.lt/geoserver/cp/wfs?' + new URLSearchParams({
  service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'cp:CP.CadastralParcel', outputFormat: 'application/json', srsName: 'EPSG:3346', cql_filter: `label='${nr}'`,
});
fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then((t) => {
  const n = (JSON.parse(t).features || []).length;
  if (!n) { console.error('Sklypo ' + nr + ' nerasta.'); process.exit(1); }
  process.stdout.write(t);
  console.error('Rasta sklypų: ' + n + '. © VĮ Registrų centras, NTK atviri duomenys, CC BY 4.0 (geoportal.lt).');
}).catch((e) => { console.error('Klaida: ' + e.message); process.exit(1); });
