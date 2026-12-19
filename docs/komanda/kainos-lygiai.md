# K – statybos sprendimų lygiai (duomenys ir skaičiavimas)

Kodas: `app/js/sprendimu-lygiai.js` (`N.Levels`), testas `tests/kainos-lygiai.js`. Skydelį jungia P (žr. prašymus `docs/komanda/kainos.md`). Kaina – `N.estimate` (be priedų pagal grafiką), trukmė – `N.Schedule.simulate` (darbo dienos, be netikėtumų), energija – `N.Norms.energy(p).costYear`. Pokytis – palyginti su dabartiniu projektu; „Optimaliai“ = A++ standartas. Lentelė sugeneruota `node data/schedule/lygiai-lentele.js` projektui **seimos-100** (187 324 €, 271 d. d., energija 165 €/m., klasė A++).

Skaičiai kinta pagal projektą (kiekiai, rūsys, plotas). Neįmanomi deriniai (pvz. poliniai pamatai su rūsiu) – `ok:false` su paaiškinimu; `apply` jų nekeičia.

## Pamatai

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | Poliniai pamatai su rostverku (PAM-03) | −5 795 € | −10 d. d. | 178 | pigiausi šiame projekte; greičiausiai pastatomi (nereikia ilgo kasimo); mažiau išvežamo grunto | netinka rūsiui; grindys virš oro tarpo – reikia apatinio šiltinimo; reikia geologinių tyrimų (polių ilgis) |
| Optimaliai | Juostiniai pamatai (PAM-01) | 0 € | 0 d. d. | 165 | tinka daugumai gruntų; galima rūsys; daug rangovų | ilgesni žemės darbai; betonas turi sukietėti 7+ d.; šalta grindų plokštė reikia papildomo šiltinimo |
| Premium | Šiltinta pamatų plokštė (PAM-02) | +7 705 € | +4 d. d. | 131 | mažiausi šilumos nuostoliai; tolygi apkrova silpnesniam gruntui; paruošta grindiniam šildymui | brangiausia; su rūsiu netinka; sunkiau taisyti po plokšte esančius tinklus |

## Sienos

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | Silikatinis mūras (SIE-03) | −2 110 € | −1 d. d. | 162 | pigiausias mūras; tvirtas, geras garso slopinimas; didelė šiluminė masė | šaltesnė už keramiką – storesnis šiltinimas; sunkus, lėtesnis mūrijimas; mažiau „kvėpuoja“ |
| Optimaliai | Keraminiai blokeliai su šiltinimu (SIE-01) | 0 € | 0 d. d. | 165 | šilta ir „kvėpuojanti“ siena; platus rangovų ratas; tinka bet kuriam fasadui | šlapieji darbai – džiūsta; lėčiau nei karkasas |
| Premium | Medinis karkasas (SIE-04) | +1 044 € | −64 d. d. | 150 | trumpiausias statybos terminas; sausi darbai – mažiau priklauso nuo oro; storas šiltinimas, maža siena | mažesnė šiluminė masė; priešgaisriniai ir garso reikalavimai; mažiau rangovų, kokybė priklauso nuo gamintojo |

## Šiltinimas

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | Standartinis storis: siena 20, stogas 30, grindys 15 cm | −4 464 € | −1 d. d. | 254 (A+) | pigiausia pradžioje | didesnės šildymo sąnaudos kasmet; gali netenkinti A++ ribos; vėliau šiltinti brangiau |
| Optimaliai | Storis pagal A++ (automatiškai pagal normas) | 0 € | 0 d. d. | 165 | atitinka A++; protinga kaina ir energija | nėra atsargos būsimiems normų griežtėjimams |
| Premium | Storas šiltinimas: siena 30, stogas 40, grindys 30 cm | +1 788 € | 0 d. d. | 140 | mažiausios šildymo sąnaudos; komfortas (šilti paviršiai); atsarga normoms | brangiausia; storesnės sienos, mažesnis naudingasis plotas; ilgas atsipirkimas |

## Stogas

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | Profiliuota skarda (STD-04) | −2 618 € | −1 d. d. | 165 | pigiausia; greitas klojimas; lengva | triukšmingesnė lyjant; trumpesnis tarnavimo laikas; paprastesnis vaizdas |
| Optimaliai | Betoninės čerpės (STD-01) | 0 € | 0 d. d. | 165 | ilgaamžės (40+ m.); tyli; daug spalvų | sunkesnė konstrukcija; ilgesnis klojimas |
| Premium | Keraminės čerpės (STD-02) | +5 797 € | +1 d. d. | 165 | 50+ metų; nebluksta; aukšta vertė | brangiausios; sunkios – stipresnė konstrukcija; brangus remontas |

## Langai

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | PVC, 2 stiklai (LAN-10) | −2 909 € | 0 d. d. | 238 (A+) | pigiausi | didesni šilumos nuostoliai; gali netikti A++; trumpesnis tarnavimo laikas |
| Optimaliai | PVC A++ (82 mm, 3 stiklai) (LAN-11) | 0 € | 0 d. d. | 165 | šilti (mažas Uw); priežiūros nereikia; protinga kaina | rėmai storesni; mažiau spalvų nei medžio |
| Premium | Medis–aliuminis (LAN-03) | +3 394 € | 0 d. d. | 173 | gražus vidus; labai patvarūs; plonesni rėmai | brangūs; šilumos savybės kaip PVC A++; medžio priežiūra viduje |

## Šildymas

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | Šilumos siurbliai oras–oras (INZ-32) | +759 € | 0 d. d. | 736 | pigi įranga; greitai montuojama; gali ir vėsinti | didesnės elektros sąnaudos; be grindinio šildymo; vidiniai blokai kambariuose |
| Optimaliai | Šilumos siurblys oras–vanduo (INZ-02) | 0 € | 0 d. d. | 165 | maža elektros sąnauda (COP ~3,3); grindinis šildymas; nereikia kuro | įranga brangesnė už katilą; išorinis blokas (triukšmas) |
| Premium | Geoterminis šilumos siurblys (INZ-31) | +9 200 € | +4 d. d. | 95 | mažiausios energijos išlaidos (COP ~4,5); tylus, nematomas lauke; ilgas tarnavimas | brangiausia, reikia gręžinių; reikia laisvo sklypo; ilgas atsipirkimas |

## Vėdinimas

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | Natūralus vėdinimas (kanalai, langų vožtuvai) | +3 375 € | +4 d. d. | 293 (A) | paprasta, be elektros ventiliatorių; mažiau įrangos | didesni šilumos nuostoliai; drėgmė ir kvapai nevaldomi; sunkiai pasiekiamas A++ |
| Optimaliai | Rekuperacija su šilumokaičiu (INZ-70) | 0 € | 0 d. d. | 165 | švarus oras ir be vėdinimo atidarius langus; mažesnės šildymo sąnaudos; būtina sandariam namui | filtrai kas 3–6 mėn.; ortakiai lubose; ventiliatorių triukšmas, jei prastai suderinta |
| Premium | Rekuperacija su CO₂ jutikliais ir entalpiniu šilumokaičiu * | +700 € | 0 d. d. | 165 | automatinis valdymas; subalansuota drėgmė; mažiausias triukšmas | brangesnė (priedas +700 € – prielaida, tikslinama) |

## Apdaila (grindys)

| Lygis | Kas parenkama | Kaina (pokytis) | Trukmė (pokytis) | Energija €/m. | Pliusai | Minusai |
|---|---|---:|---:|---:|---|---|
| Ekonomiškai | Laminatas (GRI-03) | −1 519 € | −1 d. d. | 165 | pigu; greitas klojimas; atsparu dilimui | nešlifuojama; garsesnis vaikštant; trumpesnis tarnavimo laikas |
| Optimaliai | Parketlentės (GRI-05) | +823 € | 0 d. d. | 165 | tikra mediena; šilta; galima kartą šlifuoti | brangesnės už laminatą; jautrios drėgmei |
| Premium | Ąžuolinis parketas (GRI-06) | +2 385 € | +4 d. d. | 165 | ilgaamžis (dešimtmečiai); daug kartų šlifuojamas; vertė | brangiausias; ilgesnis klojimas; priežiūra |

\* priedas – prielaida, tikslinama.

## Informatorių siūlomos alternatyvos (data/informatoriai/lygiai.csv, dalinai patikrinta)

Šios parinktys NĖRA N.Levels lygiuose (kainyne nėra atitinkamų eilučių arba kaina nepatikrinta); pridėti, kai bus kainos: sienos – ekonomiškai keramzitbetonio blokeliai (Fibo), premium – plytų / klinkerio mūras; stogas – optimaliai modulinė metalo čerpė (nuo 14,7 €/m² + dengimas nuo 27 €/m²), premium – keramikinės čerpės; vidaus apdaila (glaistymas ir dažymas, plytelės) ir fasado apdaila (tinkas / klinkeris) – trijų lygių rinkiniai.

