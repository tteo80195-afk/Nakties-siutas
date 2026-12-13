# Eksporto patikra (2026-12-13)

| Formatas | Kaip tikrinta | Rezultatas |
|---|---|---|
| IFC4 | IfcOpenShell 0.9.0: `ifcopenshell.validate` + geometrijos kūrimas kiekvienam elementui, visi 28 šablonai | 0 schemos klaidų; 28/28 failų, visa geometrija sukurta (38–128 elementai šablone); patalpų plotai (NetFloorArea) sutampa su programos naudingu plotu |
| IFC4 su stogu ir mansarda | 6 šablonai su 3D stogu (seimos-100, kubas-160, mansarda-130, l-150, su-rusiu, drugelis-110) + klasika-mansarda su pastogės sienele 100 cm | 0 klaidų; frontono sienos seka stogą, vidinės sienos nupjautos ties lubomis |
| GLB (glTF 2.0) | Khronos glTF-Validator (npm `gltf-validator`) | 0 klaidų, 0 įspėjimų; seimos-100: 101 medžiaga, 76 006 trikampiai, 5,4 MB, gabaritai 31×9×34 m |
| XLSX | openpyxl 3.1.5 atidaro; LibreOffice perskaičiuoja formules (CSV eksportas) | 4 lapai; „Iš viso“ = N.estimate().total (mansarda-130: 249 500,48 €); kaina užsakovui su 20 % antkainiu = 299 401 € |
| Savas GLB baldas | Playwright: įkėlimas per failo dialogą, 3D, sąmata, perkrovimas | tekstūra matoma 3D; eilutė USR-… sąmatoje 450 €; po perkrovimo modelis įkeliamas iš IndexedDB |
