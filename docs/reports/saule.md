# Saulės padėtis ir dienos ilgis (CED-19)

Modulis `app/js/sun.js` (`N.Sun`). Jį naudoja 2D šešėlių studija (`siteplan.js`) ir 3D paros laikas (`e-view.js`).

- Algoritmas: Astronominio almanacho žemo tikslumo formulės (saulės ilguma, deklinacija, laiko lygtis), NOAA refrakcija ir saulėtekio/saulėlydžio formulė (−0,833°). Laikas – Lietuvos laikrodžio (EET, vasaros laikas pagal ES taisyklę: paskutinis kovo–spalio sekmadienis).
- Vieta: sklypo `p.site.geo` (platuma ir ilguma, apskaičiuojamos iš įvestų LKS-94 ribų taškų) arba Vilnius.
- LKS-94 → WGS84: Transverse Mercator (24° meridianas, k0 = 0,9998, GRS80, Krügerio eilutės).

Anksčiau buvo supaprastinta formulė su fiksuota 55° platuma ir be laiko lygties: lygiadienį dienos ilgis skyrėsi 3,6 min, aukštis – 0,36°, o lapkritį laiko klaida siekė iki ~15 min.

## Palyginimas su etalonu (2026-12-13)

Etalonas: pvlib 0.16.1 SPA (NREL Solar Position Algorithm, ±0,0003°), Vilnius 54,6872° š. pl., 25,2797° r. ilg., 2027 m. Testas: `tests/saule-palyginimas.js` (mūsų reikšmės) + pvlib skriptas.

| Rodiklis | Didžiausia paklaida | Tikslas |
|---|---|---|
| Saulės aukštis (13 taškų: lygiadieniai, saulėgrįžos, DST ribos) | 0,008° | – |
| Azimutas | 0,005° | – |
| Saulėtekis / saulėlydis (III 21, VI 21, IX 23, XII 21) | < 0,1 min | – |
| Dienos ilgis lygiadienį | < 0,1 min (12,233 h) | ±10 min (CED-19) |

| Diena | Dienos ilgis (mes / SPA) |
|---|---|
| kovo 21 | 12,233 / 12,233 h |
| birželio 21 | 17,301 / 17,302 h |
| rugsėjo 23 | 12,177 / 12,176 h |
| gruodžio 21 | 7,234 / 7,234 h |

LKS-94 → WGS84, palyginta su pyproj (EPSG:3346 → 4326) 3 taškuose visoje Lietuvoje: paklaida < 0,001 m.
