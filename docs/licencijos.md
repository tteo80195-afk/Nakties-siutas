# Trečiųjų šalių ištekliai ir licencijos

Leistinos licencijos ir taisyklės – `CLAUDE.md` („Trečiųjų šalių ištekliai ir licencijos“). Kiekvienas pridėtas failas įrašomas čia.

| Pavadinimas | Šaltinis | Licencija | Data | Kur naudojama |
|---|---|---|---|---|
| three-gpu-pathtracer 0.0.23 (© 2021 Garrett Johnson) | https://github.com/gkjohnson/three-gpu-pathtracer (npm `three-gpu-pathtracer@0.0.23`) | MIT – tekstas `app/vendor/pathtracer.min.js` antraštėje | 2026-12-13 (įtraukta), 2026-12-14 (antraštė) | `app/vendor/pathtracer.min.js` (sujungta su three-mesh-bvh į `window.THREE_PT`); fotorealistinis vaizdas (`renderPathTraced`, `parts3d/e-view.js`, `parts3d/e-pt.js`). Įkeliama tik atidarius nuotraukos langą |
| three-mesh-bvh 0.7.8 (© 2018 Garrett Johnson) | https://github.com/gkjohnson/three-mesh-bvh (npm `three-mesh-bvh@0.7.8`) | MIT – tekstas `app/vendor/pathtracer.min.js` antraštėje | 2026-12-13 | tas pats failas, three-gpu-pathtracer priklausomybė |
| HDRI „Kloofendal 48d Partly Cloudy (Pure Sky)“, 2k, .hdr (Greg Zaal, Jarod Guest) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky (failas: https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_48d_partly_cloudy_puresky_2k.hdr) | CC0 | 2026-12-14 | `app/assets/hdri/kloofendal_48d_partly_cloudy_puresky_2k.hdr` (5,4 MB, nepakeistas). Dienos dangus fotorealistiniame vaizde (`ptLoadHdri` / `ptHdriSky`, `parts3d/e-pt.js`). Įkeliama tik kuriant fotorealistinį vaizdą dieną; saulės diskas pašalinamas programiškai, dangus pasukamas pagal saulės azimutą |
| QR kodo koduotojo algoritmas (Project Nayuki „QR Code generator library“, © Project Nayuki) | https://www.nayuki.io/page/qr-code-generator-library (https://github.com/nayuki/QR-Code-generator) | MIT – nuoroda ir licencijos pavadinimas `app/js/pdf-preview.js` antraštėje; kodas parašytas iš naujo (Reed–Solomon daliklis ir dauginimas GF(256), išdėstymo tvarka – pagal Nayuki aprašą), tik baitų režimas, M lygis, 1–10 versija | 2026-12-14 | `app/js/pdf-preview.js` (`N.QR`) – 3D peržiūros QR kodas kliento PDF (`app/js/pdf-client.js`) |

Kiti `app/vendor/` failai (three.js, jsPDF, pdf.js, šriftai) – juos pridėję agentai įrašo atskirai.
