/* Sugeneruota iš data/assemblies/*.json (node tools/assemblies-gen.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.Core = N.Core || {};
  N.Core.ASSEMBLIES = {
   "ASM-EXT-SIE01": {
    "id": "ASM-EXT-SIE01",
    "name": "Išorinė siena – keraminiai blokeliai, tinkuojamas fasadas",
    "kind": "wall",
    "role": "ext",
    "structure": "SIE-01",
    "bearing": true,
    "fit": "ins",
    "layers": [
     {
      "id": "fin-out",
      "name": "Plonasluoksnis tinkas su armuotu klijų sluoksniu",
      "t": 10,
      "mat": "render",
      "k": "fin"
     },
     {
      "id": "ins",
      "name": "Grafitinis EPS",
      "t": 125,
      "mat": "eps",
      "k": "ins",
      "lambda": 0.031
     },
     {
      "id": "core",
      "name": "Keraminiai blokeliai",
      "t": 250,
      "mat": "cer",
      "k": "str"
     },
     {
      "id": "fin-in",
      "name": "Vidinis kalkių-cementinis tinkas",
      "t": 15,
      "mat": "plaster",
      "k": "fin"
     }
    ],
    "note": "Σ 400 mm = v1 plano storis settings.extWall 40 cm (sąmatos kiekiai nesikeičia). Šiltinimo sluoksnis (fit) derinamas prie plano storio; tikras storis pagal N.insulOf – vėlesnis etapas (D13). Laikančio sluoksnio storis – kaip details.js N.Layers."
   },
   "ASM-EXT-SIE02": {
    "id": "ASM-EXT-SIE02",
    "name": "Išorinė siena – akytojo betono blokeliai, tinkuojamas fasadas",
    "kind": "wall",
    "role": "ext",
    "structure": "SIE-02",
    "bearing": true,
    "fit": "ins",
    "layers": [
     {
      "id": "fin-out",
      "name": "Plonasluoksnis tinkas su armuotu klijų sluoksniu",
      "t": 10,
      "mat": "render",
      "k": "fin"
     },
     {
      "id": "ins",
      "name": "Grafitinis EPS",
      "t": 75,
      "mat": "eps",
      "k": "ins",
      "lambda": 0.031
     },
     {
      "id": "core",
      "name": "Akytojo betono blokeliai",
      "t": 300,
      "mat": "aer",
      "k": "str"
     },
     {
      "id": "fin-in",
      "name": "Vidinis kalkių-cementinis tinkas",
      "t": 15,
      "mat": "plaster",
      "k": "fin"
     }
    ],
    "note": "Σ 400 mm = v1 plano storis settings.extWall 40 cm. Šiltinimo sluoksnis (fit) derinamas prie plano storio; tikras storis pagal N.insulOf – vėlesnis etapas (D13)."
   },
   "ASM-EXT-SIE03": {
    "id": "ASM-EXT-SIE03",
    "name": "Išorinė siena – silikatiniai blokeliai, tinkuojamas fasadas",
    "kind": "wall",
    "role": "ext",
    "structure": "SIE-03",
    "bearing": true,
    "fit": "ins",
    "layers": [
     {
      "id": "fin-out",
      "name": "Plonasluoksnis tinkas su armuotu klijų sluoksniu",
      "t": 10,
      "mat": "render",
      "k": "fin"
     },
     {
      "id": "ins",
      "name": "Grafitinis EPS",
      "t": 200,
      "mat": "eps",
      "k": "ins",
      "lambda": 0.031
     },
     {
      "id": "core",
      "name": "Silikatiniai blokeliai",
      "t": 175,
      "mat": "sil",
      "k": "str"
     },
     {
      "id": "fin-in",
      "name": "Vidinis kalkių-cementinis tinkas",
      "t": 15,
      "mat": "plaster",
      "k": "fin"
     }
    ],
    "note": "Σ 400 mm = v1 plano storis settings.extWall 40 cm. Šiltinimo sluoksnis (fit) derinamas prie plano storio; tikras storis pagal N.insulOf – vėlesnis etapas (D13)."
   },
   "ASM-EXT-SIE04": {
    "id": "ASM-EXT-SIE04",
    "name": "Išorinė siena – medinis karkasas",
    "kind": "wall",
    "role": "ext",
    "structure": "SIE-04",
    "bearing": true,
    "fit": "ins",
    "layers": [
     {
      "id": "fin-out",
      "name": "Plonasluoksnis tinkas su armuotu klijų sluoksniu",
      "t": 10,
      "mat": "render",
      "k": "fin"
     },
     {
      "id": "ins",
      "name": "Akmens vata",
      "t": 162.5,
      "mat": "wool",
      "k": "ins",
      "lambda": 0.035
     },
     {
      "id": "osb",
      "name": "OSB plokštė",
      "t": 15,
      "mat": "wood",
      "k": "str"
     },
     {
      "id": "core",
      "name": "Medinis karkasas 45×150 su mineraline vata",
      "t": 150,
      "mat": "wool",
      "k": "str"
     },
     {
      "id": "vcl",
      "name": "Garo izoliacinė plėvelė",
      "t": 0,
      "mat": "mem",
      "k": "mem"
     },
     {
      "id": "service",
      "name": "Instaliacinis sluoksnis su mineraline vata",
      "t": 50,
      "mat": "wool",
      "k": "fin"
     },
     {
      "id": "fin-in",
      "name": "Gipso kartono plokštė",
      "t": 12.5,
      "mat": "gk",
      "k": "fin"
     }
    ],
    "note": "Σ 400 mm = v1 plano storis settings.extWall 40 cm. Karkaso sluoksniai – kaip details.js N.Layers (SIE-04); išorinis šiltinimas (fit) derinamas prie plano storio."
   },
   "ASM-INT-GK100": {
    "id": "ASM-INT-GK100",
    "name": "Pertvara – gipso kartonas ant metalinio karkaso CW100",
    "kind": "wall",
    "role": "int",
    "partition": "SIE-05",
    "bearing": false,
    "fit": "core",
    "layers": [
     {
      "id": "fin-a",
      "name": "Gipso kartono plokštė",
      "t": 10,
      "mat": "gk",
      "k": "fin"
     },
     {
      "id": "core",
      "name": "Metalinis karkasas CW100 su mineraline vata",
      "t": 100,
      "mat": "wool",
      "k": "str"
     },
     {
      "id": "fin-b",
      "name": "Gipso kartono plokštė",
      "t": 10,
      "mat": "gk",
      "k": "fin"
     }
    ],
    "note": "Σ 120 mm = v1 plano storis settings.intWall 12 cm (sąmatos kiekiai nesikeičia). Plokštės 10 mm – plano storio prielaida (tipinė 12,5 mm), tikslinama medžiagų etape."
   },
   "ASM-INT-SIL175": {
    "id": "ASM-INT-SIL175",
    "name": "Mūrinė pertvara – silikatiniai blokeliai 175 mm",
    "kind": "wall",
    "role": "int",
    "partition": "SIE-06",
    "bearing": true,
    "fit": "core",
    "layers": [
     {
      "id": "fin-a",
      "name": "Kalkių-cementinis tinkas",
      "t": 15,
      "mat": "plaster",
      "k": "fin"
     },
     {
      "id": "core",
      "name": "Silikatiniai blokeliai",
      "t": 175,
      "mat": "sil",
      "k": "str"
     },
     {
      "id": "fin-b",
      "name": "Kalkių-cementinis tinkas",
      "t": 15,
      "mat": "plaster",
      "k": "fin"
     }
    ],
    "note": "Σ 205 mm (≥ 15 cm – laikanti, N.BEARING_T). Priskiriama sienai per wallProps. Kai projekto pertvaros v1 tipas SIE-06, numatytoji pertvara naudoja šį rinkinį, bet storis derinamas prie settings.intWall (fit), kad kiekiai nesikeistų."
   },
   "ASM-ROOF-FLAT": {
    "id": "ASM-ROOF-FLAT",
    "name": "Plokščias stogas – PVC membrana, EPS / PIR su nuolydžiu, g/b perdanga",
    "kind": "roof",
    "role": "roof",
    "types": [
     "flat",
     "green",
     "terrace",
     "exposed"
    ],
    "bearing": true,
    "fit": "ins",
    "layers": [
     {
      "id": "cover",
      "name": "PVC membrana",
      "t": 0,
      "mat": "mem",
      "k": "mem"
     },
     {
      "id": "ins",
      "name": "EPS / PIR šiltinimas su nuolydžiu",
      "t": 300,
      "mat": "eps",
      "k": "ins",
      "lambda": 0.031
     },
     {
      "id": "vcl",
      "name": "Garo izoliacija",
      "t": 0,
      "mat": "mem",
      "k": "mem"
     },
     {
      "id": "core",
      "name": "Gelžbetoninė perdanga",
      "t": 200,
      "mat": "rc",
      "k": "str"
     },
     {
      "id": "fin-in",
      "name": "Lubų glaistas",
      "t": 10,
      "mat": "plaster",
      "k": "fin"
     }
    ],
    "note": "Kaip details.js N.Layers.roof (plokščias). Žalias stogas ir terasa – ta pati konstrukcija su apdaila pagal finish (substratas, plytelės ant atramų). Atviros žemesnių aukštų dalys (exposed) – šis rinkinys."
   },
   "ASM-ROOF-PITCHED": {
    "id": "ASM-ROOF-PITCHED",
    "name": "Šlaitinis stogas – čerpės ant grebėstų, gegnės su mineraline vata",
    "kind": "roof",
    "role": "roof",
    "types": [
     "gable",
     "hip",
     "shed",
     "barn",
     "mansard",
     "butterfly"
    ],
    "bearing": false,
    "fit": "ins",
    "layers": [
     {
      "id": "cover",
      "name": "Stogo danga (čerpės)",
      "t": 25,
      "mat": "tile",
      "k": "fin"
     },
     {
      "id": "battens",
      "name": "Grebėstai 40×50",
      "t": 40,
      "mat": "air",
      "k": "air"
     },
     {
      "id": "counter",
      "name": "Kontragrebėstai 25×50 (vėdinamas tarpas)",
      "t": 25,
      "mat": "air",
      "k": "air"
     },
     {
      "id": "wrb",
      "name": "Difuzinė plėvelė",
      "t": 0,
      "mat": "mem",
      "k": "mem"
     },
     {
      "id": "core",
      "name": "Gegnės 50×200 su mineraline vata",
      "t": 200,
      "mat": "wool",
      "k": "ins",
      "lambda": 0.035
     },
     {
      "id": "ins",
      "name": "Papildomas šiltinimas – mineralinė vata",
      "t": 100,
      "mat": "wool",
      "k": "ins",
      "lambda": 0.035
     },
     {
      "id": "vcl",
      "name": "Garo izoliacinė plėvelė",
      "t": 0,
      "mat": "mem",
      "k": "mem"
     }
    ],
    "note": "Kaip details.js N.Layers.roof (šlaitinis, šiltinimas 30 cm – N.insulOf numatytasis). Stogo geometrijai storis nenaudojamas (RoofGeo THICK); sluoksniai – brėžiniams, U ir kiekiams vėlesniuose etapuose."
   }
  };
})();
