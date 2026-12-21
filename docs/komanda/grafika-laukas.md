# GRAFIKA LAUKAS (GRAFIKA-L) – šaka `darbas/grafika-laukas` (tik nauji `parts3d/i2-gl-*.js`, kabliukai per prototipą: setDaylight, _applyLevel, _renderMain, rebuild, N.Site3D.setTime)
## Būsena (14:25 UTC, tęsiama po savininko 15:49 nurodymo)
- Dangus (debesys, žvaigždės, migla); tanki žolė (1 draw call, vėjas): **veja 3–5 cm ≤ 3 m nuo namo / takų / terasos / įvažiavimų**, aukštesnė tik ≤ 1,5 m palei sklypo ribą, kaimynų vejos pjautos, ant dangų nesikloja; sezonai (ruduo / žiema) kaip i-site.
- Medžiai (lapų kortelės, vėjas, sezonai, toli impostoriai): ąžuolas / klevas, beržas (balta žievė), obelis (vaisiai), eglė, pušis, krūmai, kirptos gyvatvorės; miške rūšys maišomos, kaimynų soduose obelys, gyvatvorės, krūmai, medžiai su lapų šešėliais.
- Kaimynai: tinkas / plytos / medis, modernūs plokščiastogiai, saulės moduliai, balkonai, įvažiavimai su automobiliais, pašto dėžutės, medinės tvoros; persidengę i-env namai atstumiami; vakare langai šviečia. Gatvė: šviestuvai + naktinės šviesos dėmės, profiliniai automobiliai (3 dydžiai), elektros stulpai su laidais, perėja su ženklais, medžių eilė.
- Matavimas (SwiftShader, `tests/grafika-laukas-matuok.js`): akių aukštyje calls/tris Žema 69/57k, Vid. 82/152k, Aukšta 82/407k (pradžioje 29/27k); orbita +~40 calls nuo pradžios. Tikro GPU FPS konteineryje nėra.
- Testai: `tests/grafika-laukas.js` 30/30, `aplinka-aplinka3d` OK.
## Prašymai
- → P: galima sulieti (po kiekvieno gabalo); `tests/grafika-laukas.js` – į `tests/sritys.json`. `p-fps`: `ekranas-ui.js` slepia `#v3views` (testas jį spaudžia).
- → L: aukšti kuokštai prie namo / terasos – jūsų `i-site.js` „tufts“ (kritikas 4c9a): ≤ 3 m nuo namo ir dangų nedėti / ~5 cm. Prašau `view.env.houses`; `buildNeighbours` šone namai persidengia (pas mane atstumiami).
