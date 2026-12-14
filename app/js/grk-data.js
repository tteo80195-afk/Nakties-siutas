/* Sugeneruota iš data/rules/sequence/lt-eiliskumas.json, data/selections/lt-pasirinkimai.json, data/orders/lt-uzsakymai.json (node tools/schedule-data.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.SEQUENCE_RULES = {
   "id": "lt-eiliskumas",
   "version": 1,
   "title": "Statybos darbų eiliškumo taisyklės (vieno buto namas)",
   "checkedAt": "2026-12-14",
   "notes": [
    "Taisyklė: visi „before“ etapai turi būti grafike anksčiau už visus „after“ etapus (pagal etapų ID iš data/schedule/lt-vienbutis.json).",
    "Kur šaltinio nėra – source = TODO-patikrinti (sąsajoje „prielaida – tikslinama“)."
   ],
   "rules": [
    {
     "id": "S01",
     "title": "Pamatai prieš sienas ir karkasą",
     "reason": "Sienos ir karkasas remiasi į pamatus; betonas turi pasiekti stiprį.",
     "before": {
      "frame": [
       "K02"
      ],
      "masonry": [
       "M02"
      ]
     },
     "after": {
      "frame": [
       "K03"
      ],
      "masonry": [
       "M03"
      ]
     },
     "source": "EN 13670 (betono kietėjimas iki apkrovos); finonamai.lt (etapai)"
    },
    {
     "id": "S02",
     "title": "Mūras ir žiedas prieš stogą",
     "reason": "Stogo konstrukcija remiasi į monolitinį žiedą ant mūro.",
     "before": {
      "masonry": [
       "M03",
       "M04"
      ]
     },
     "after": {
      "masonry": [
       "M05"
      ]
     },
     "source": "finonamai.lt (14–28 d. iki pilnos apkrovos)"
    },
    {
     "id": "S03",
     "title": "Stogas uždengtas prieš vidaus apdailą",
     "reason": "Lietus ir sniegas sugadintų apdailą, gipso kartoną ir grindis.",
     "before": {
      "frame": [
       "K03"
      ],
      "masonry": [
       "M05"
      ]
     },
     "after": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M11"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S04",
     "title": "Langai prieš vidaus tinką",
     "reason": "Tinkuojant angokraščiai užtaisomi prie sumontuotų langų; be langų patalpa neuždaryta ir nešildoma.",
     "before": {
      "masonry": [
       "M06"
      ]
     },
     "after": {
      "masonry": [
       "M08"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S05",
     "title": "Langai prieš šiltinimą ir garo izoliaciją",
     "reason": "Garo ir vėjo izoliacija sandarinama prie langų rėmų (sandarumas n50).",
     "before": {
      "frame": [
       "K04"
      ]
     },
     "after": {
      "frame": [
       "K05"
      ]
     },
     "source": "STR 2.01.02 (sandarumas A++); sandarinimo technologija – TODO-patikrinti"
    },
    {
     "id": "S06",
     "title": "Grindinis šildymas prieš išlyginamąjį sluoksnį",
     "reason": "Grindinio šildymo vamzdžiai užliejami išlyginamuoju sluoksniu.",
     "before": {
      "frame": [
       "K06"
      ],
      "masonry": [
       "M07"
      ]
     },
     "after": {
      "frame": [
       "K09"
      ],
      "masonry": [
       "M09"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S07",
     "title": "Elektros vagos ir vamzdynai prieš tinką ir glaistą",
     "reason": "Vagos frezuojamos ir užtaisomos prieš tinkavimą; vėliau tektų ardyti apdailą.",
     "before": {
      "frame": [
       "K06"
      ],
      "masonry": [
       "M07"
      ]
     },
     "after": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M08"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S08",
     "title": "Vidaus tinkas prieš išlyginamąjį sluoksnį",
     "reason": "Tinkuojant teršiamos grindys; drėgmė iš tinko pailgina lyginamojo sluoksnio džiūvimą.",
     "before": {
      "masonry": [
       "M08"
      ]
     },
     "after": {
      "masonry": [
       "M09"
      ]
     },
     "source": "TODO-patikrinti"
    },
    {
     "id": "S09",
     "title": "Išlyginamasis sluoksnis išdžiūvęs prieš grindų dangą",
     "reason": "Danga klojama, kai drėgmė ≤ 2,0 % CM (su grindiniu šildymu ≤ 1,8 % CM).",
     "before": {
      "frame": [
       "K09"
      ],
      "masonry": [
       "M09"
      ]
     },
     "after": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M11"
      ]
     },
     "source": "Quick-Step DUK; Weitzer pagal ÖNORM B5236"
    },
    {
     "id": "S10",
     "title": "Vidaus apdaila prieš galutinį sandarumo bandymą ir deklaraciją",
     "reason": "Galutinis n50 bandymas ir energinis sertifikatas daromi baigtam pastatui.",
     "before": {
      "frame": [
       "K10"
      ],
      "masonry": [
       "M11"
      ]
     },
     "after": {
      "frame": [
       "K12"
      ],
      "masonry": [
       "M13"
      ]
     },
     "source": "STR 2.01.02 (n50 bandymas baigtam pastatui); deklaracija – TODO-patikrinti"
    }
   ]
  };
  N.SELECTIONS_DATA = {
   "id": "lt-pasirinkimai",
   "version": 1,
   "title": "Kliento pasirinkimai: kategorijos, etapas ir tiekimo laikas",
   "checkedAt": "2026-12-14",
   "notes": [
    "„Pasirinkti iki“ = kategorijos etapo pradžia (statybų simuliacija) − tiekimo laikas (darbo dienos)."
   ],
   "categories": [
    {
     "id": "grindys",
     "name": "Grindų danga",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 15,
     "source": "TODO-patikrinti"
    },
    {
     "id": "plyteles",
     "name": "Sienų plytelės",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 15,
     "source": "TODO-patikrinti"
    },
    {
     "id": "santechnika",
     "name": "Santechnika",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 10,
     "source": "TODO-patikrinti"
    },
    {
     "id": "langai",
     "name": "Langai",
     "stages": {
      "frame": "K04",
      "masonry": "M06"
     },
     "leadWorkdays": 40,
     "source": "tyrimas (data/schedule/lt-vienbutis.json, K04): langai užsakomi prieš 6–10 sav.; reikšmė – TODO-patikrinti"
    },
    {
     "id": "durys",
     "name": "Vidaus durys",
     "stages": {
      "frame": "K10",
      "masonry": "M11"
     },
     "leadWorkdays": 20,
     "source": "TODO-patikrinti"
    },
    {
     "id": "fasadas",
     "name": "Fasado apdaila",
     "stages": {
      "frame": "K08",
      "masonry": "M10"
     },
     "leadWorkdays": 15,
     "source": "TODO-patikrinti"
    }
   ],
   "sanitaryItems": [
    "toilet",
    "sink",
    "sink2",
    "shower",
    "bathtub",
    "bathtubOval",
    "bathCorner",
    "washer"
   ]
  };
  N.ORDERS_DATA = {
   "id": "lt-uzsakymai",
   "version": 1,
   "title": "Užsakymai tiekėjams: prekių grupės, pakuotės, pristatymas",
   "checkedAt": "2026-12-14",
   "deliveryBeforeWorkdays": {
    "value": 3,
    "source": "užduotis GRK-12 (keičiama reikšmė)"
   },
   "groups": [
    {
     "id": "betonas",
     "name": "Betonas, armatūra, žemės darbai",
     "prefixes": [
      "PAM",
      "PAR-04",
      "PAR-06"
     ]
    },
    {
     "id": "muras",
     "name": "Mūro ir sienų medžiagos",
     "prefixes": [
      "SIE",
      "PER"
     ]
    },
    {
     "id": "stogas",
     "name": "Stogo medžiagos",
     "prefixes": [
      "STK",
      "STD",
      "STO"
     ]
    },
    {
     "id": "siltinimas",
     "name": "Šiltinimas ir fasadas",
     "prefixes": [
      "SIL",
      "FAS"
     ]
    },
    {
     "id": "langai",
     "name": "Langai ir lauko durys",
     "prefixes": [
      "LAN",
      "GAR"
     ]
    },
    {
     "id": "durys",
     "name": "Vidaus durys",
     "prefixes": [
      "DUR"
     ],
     "stagePick": "last"
    },
    {
     "id": "grindys",
     "name": "Grindys ir plytelės",
     "prefixes": [
      "GRI",
      "PLY"
     ],
     "stagePick": "last"
    },
    {
     "id": "apdaila",
     "name": "Vidaus apdaila (tinkas, glaistas, dažai, lubos)",
     "prefixes": [
      "SAP",
      "LUB"
     ]
    },
    {
     "id": "santechnika",
     "name": "Santechnika ir hidroizoliacija",
     "prefixes": [
      "VON"
     ],
     "stagePick": "last"
    },
    {
     "id": "inzinerija",
     "name": "Šildymas, vėdinimas, vandentiekis",
     "prefixes": [
      "INZ"
     ]
    },
    {
     "id": "elektra",
     "name": "Elektra ir apšvietimas",
     "prefixes": [
      "ELE"
     ]
    },
    {
     "id": "baldai",
     "name": "Baldai ir įranga",
     "prefixes": [
      "BAL",
      "VIR",
      "LAI",
      "KAT"
     ],
     "stagePick": "last"
    },
    {
     "id": "aplinka",
     "name": "Aplinka ir tvora",
     "prefixes": [
      "APL",
      "TVO"
     ]
    },
    {
     "id": "kita",
     "name": "Kitos medžiagos",
     "prefixes": []
    }
   ],
   "packs": {
    "Laminatas": {
     "size": 2.2,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Vinilinės grindys": {
     "size": 2,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti (anksčiau quantities.js – 2,2 m²; paliktas užsakymų lentelės dydis)"
    },
    "Parketlentės": {
     "size": 1.9,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti (anksčiau quantities.js – 2,1 m²; paliktas užsakymų lentelės dydis)"
    },
    "Ąžuolinis parketas": {
     "size": 1.5,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Grindų plytelės": {
     "size": 1.44,
     "unit": "m²",
     "name": "dėž.",
     "source": "TODO-patikrinti"
    },
    "Grindjuostės": {
     "size": 2.4,
     "unit": "m",
     "name": "juosta",
     "source": "TODO-patikrinti"
    },
    "Fasadinis polistirenas EPS (grafitinis)": {
     "size": 0.15,
     "unit": "m³",
     "name": "pak.",
     "source": "TODO-patikrinti (pakuotė 3 m² × 5 cm)"
    },
    "Fasadinė akmens vata": {
     "size": 0.12,
     "unit": "m³",
     "name": "pak.",
     "source": "TODO-patikrinti (pakuotė 2,4 m² × 5 cm)"
    },
    "PIR plokštės": {
     "size": 0.144,
     "unit": "m³",
     "name": "pak.",
     "source": "TODO-patikrinti (pakuotė 2,88 m² × 5 cm)"
    },
    "Gipsinis tinkas": {
     "size": 30,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti (30 kg maišas; sąnaudos 13 kg/m² – quantities.js; anksčiau užsakymuose 3 m² maišui)"
    },
    "Difuzinė plėvelė": {
     "size": 75,
     "unit": "m²",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Hidroizoliacinė mastika": {
     "size": 6,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti (kibiras ~4 m² po 1,5 kg/m²)"
    },
    "Keraminiai blokeliai 25 cm": {
     "size": 60,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Mūro skiedinys": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Akytojo betono blokeliai 30×20×60": {
     "size": 40,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Plonasluoksniai klijai": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Silikatiniai blokeliai 17,5 cm": {
     "size": 64,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Glaistas siūlėms": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Silikatiniai blokeliai 11,5 cm": {
     "size": 96,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Betoninės čerpės": {
     "size": 240,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Keraminės čerpės": {
     "size": 240,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Prilydoma bituminė danga (2 sluoksniai)": {
     "size": 10,
     "unit": "m²",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Bituminės čerpelės": {
     "size": 3,
     "unit": "m²",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Klijai šiltinimui": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Armavimo mišinys": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Dekoratyvinis tinkas": {
     "size": 25,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Dekoratyvinis vidaus tinkas": {
     "size": 15,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Klinkerio plytos": {
     "size": 400,
     "unit": "vnt",
     "name": "pad.",
     "source": "TODO-patikrinti"
    },
    "Gruntas": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Fasado dažai": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Parketo klijai": {
     "size": 16,
     "unit": "kg",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Plytelių klijai": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Siūlių glaistas": {
     "size": 5,
     "unit": "kg",
     "name": "pak.",
     "source": "TODO-patikrinti"
    },
    "Glaistas": {
     "size": 25,
     "unit": "kg",
     "name": "maiš.",
     "source": "TODO-patikrinti"
    },
    "Vidaus dažai (2 sl.)": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Tapetai": {
     "size": 5.3,
     "unit": "m²",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Sienų plytelės": {
     "size": 1.44,
     "unit": "m²",
     "name": "dėž.",
     "source": "TODO-patikrinti"
    },
    "Lubų dažai": {
     "size": 10,
     "unit": "l",
     "name": "kib.",
     "source": "TODO-patikrinti"
    },
    "Kabelis 3×1,5 (apšvietimas)": {
     "size": 100,
     "unit": "m",
     "name": "rit.",
     "source": "TODO-patikrinti"
    },
    "Kabelis 3×2,5 (rozetės)": {
     "size": 100,
     "unit": "m",
     "name": "rit.",
     "source": "TODO-patikrinti"
    }
   },
   "notes": [
    "Pristatymo etapas: sąmatos eilutės etapas → grafiko etapas, kuriame ta medžiaga naudojama (estLines atitikmuo, kitaip stagePick: first – pirmas, last – paskutinis to sąmatos etapo darbas, pvz. grindų danga – vidaus apdailoje, ne tinkavime).",
    "Pakuotės (S5): viena lentelė visai programai – raktas yra medžiagos pavadinimas iš medžiagų sąnaudų lentelės (app/js/quantities.js R), dydis – medžiagos vienetais. Medžiagų žiniaraštis (N.BOM, CSV) ir užsakymai tiekėjams (N.Orders) pakuotes skaičiuoja ta pačia funkcija N.Packs (sąmatos kiekis × sąnaudos 1 vienetui ÷ pakuotės dydis, suapvalinta į viršų)."
   ]
  };
})();
