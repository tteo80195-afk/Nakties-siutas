/* Sugeneruota iš data/rules/interior/*.json (node tools/rules-gen.js) – rankomis neredaguoti. */
(function () {
  const N = (window.N = window.N || {});
  N.RULES_DATA = N.RULES_DATA || {};
  N.RULES_DATA.interior = [
 {
  "id": "R-INT-PASSAGE",
  "level": "warn",
  "scope": "room",
  "title": "Praėjimai",
  "text": "Praėjimai ≥ 75 / 60 cm (jau furncheck.js)",
  "params": {},
  "assert": {
   "==": [
    {
     "var": "passIssues"
    },
    0
   ]
  },
  "msg": "{passMsg}",
  "fix": {
   "action": "int.moveFurniture",
   "label": "Perkelti baldą"
  },
  "assumption": false,
  "source": "Ergonominė rekomendacija: praėjimas 75–80 cm, priėjimas prie baldo 60 cm",
  "file": "data/rules/interior/patalpa.json"
 },
 {
  "id": "R-METOD-WIDTH",
  "level": "block",
  "scope": "family",
  "title": "METOD modulių pločiai tik iš sąrašo",
  "text": "Plotis tik iš sąrašo (grindinės 20 / 30 / 40 / 60 / 80, technikai 60 / 80)",
  "params": {},
  "when": {
   "==": [
    {
     "var": "family"
    },
    "ikea-metod"
   ]
  },
  "each": {
   "var": "modules"
  },
  "assert": {
   "in": [
    {
     "var": "w"
    },
    {
     "var": "allowed"
    }
   ]
  },
  "msg": "Modulio plotis {w} cm – METOD tokio nėra.",
  "fix": {
   "action": "fam.snapWidths",
   "label": "Perskirstyti standartiniais pločiais"
  },
  "assumption": false,
  "source": "Lapas „Produktų šeimos“ PS-01.2, PS-01.3",
  "file": "data/rules/interior/seimos.json"
 },
 {
  "id": "R-METOD-SHALLOW",
  "level": "block",
  "scope": "family",
  "title": "Technika – tik 60 cm gylio korpusuose",
  "text": "Gylis 37 – seklioms vietoms, be įmontuojamos technikos; plautuvė ir kaitlentė – tik į technikos korpusus",
  "params": {
   "depth": 60
  },
  "when": {
   "==": [
    {
     "var": "family"
    },
    "ikea-metod"
   ]
  },
  "each": {
   "var": "modules"
  },
  "assert": {
   "or": [
    {
     "!": {
      "var": "appliance"
     }
    },
    {
     "==": [
      {
       "var": "d"
      },
      {
       "var": "params.depth"
      }
     ]
    }
   ]
  },
  "msg": "Technikos modulis ({t}) {d} cm gylio – reikia 60 cm.",
  "fix": {
   "action": "fam.depth60",
   "label": "Pakeisti į 60 cm gylį"
  },
  "assumption": false,
  "source": "Lapas „Produktų šeimos“ PS-01.2, PS-01.3",
  "file": "data/rules/interior/seimos.json"
 },
 {
  "id": "R-METOD-WALLGAP",
  "level": "block",
  "scope": "family",
  "title": "Tarpas tarp stalviršio ir sieninių spintelių",
  "text": "Tarp stalviršio ir sieninių spintelių ≥ 50 cm",
  "params": {
   "min": 50
  },
  "when": {
   "==": [
    {
     "var": "family"
    },
    "ikea-metod"
   ]
  },
  "assert": {
   ">=": [
    {
     "var": "wallGap"
    },
    {
     "var": "params.min"
    }
   ]
  },
  "msg": "Tarpas tarp stalviršio ir sieninių spintelių {wallGap} cm (reikia ≥ 50 cm).",
  "fix": {
   "action": "fam.wallGap",
   "label": "Pakelti sienines spinteles"
  },
  "assumption": false,
  "source": "Lapas „Produktų šeimos“ PS-01.1, PS-01.4",
  "file": "data/rules/interior/seimos.json"
 },
 {
  "id": "R-PAX-SLIDING",
  "level": "block",
  "scope": "family",
  "title": "Stumdomos durys – lubos ≥ 240 cm",
  "text": "Durims su stumdomomis durimis lubų aukštis ≥ 240 cm",
  "params": {},
  "when": {
   "and": [
    {
     "==": [
      {
       "var": "family"
      },
      "ikea-pax"
     ]
    },
    {
     "==": [
      {
       "var": "door"
      },
      "sliding"
     ]
    }
   ]
  },
  "assert": {
   ">=": [
    {
     "var": "ceil"
    },
    {
     "var": "slidingMin"
    }
   ]
  },
  "msg": "Stumdomoms durims reikia ≥ {slidingMin} cm lubų, patalpoje {ceil} cm.",
  "fix": {
   "action": "fam.hinged",
   "label": "Varstomos durys"
  },
  "assumption": false,
  "source": "Lapas „Produktų šeimos“ PS-04.1",
  "file": "data/rules/interior/seimos.json"
 },
 {
  "id": "R-PAX-75",
  "level": "block",
  "scope": "family",
  "title": "75 cm karkasas – tik stumdomoms durims arba atviras",
  "text": "75 cm karkasas – stumdomoms durims arba atviras (varstomos durys 50 cm pločio)",
  "params": {},
  "when": {
   "and": [
    {
     "==": [
      {
       "var": "family"
      },
      "ikea-pax"
     ]
    },
    {
     "not": {
      "in": [
       {
        "var": "door"
       },
       [
        "sliding",
        "open"
       ]
      ]
     }
    }
   ]
  },
  "assert": {
   "none": [
    {
     "var": "frames"
    },
    {
     "==": [
      {
       "var": "w"
      },
      75
     ]
    }
   ]
  },
  "msg": "Varstomoms durims netinka 75 cm karkasas.",
  "fix": {
   "action": "fam.no75",
   "label": "Perskirstyti karkasus (50 / 100)"
  },
  "assumption": false,
  "source": "Lapas „Produktų šeimos“ PS-04.1, PS-04.2",
  "file": "data/rules/interior/seimos.json"
 },
 {
  "id": "R-PAX-HEIGHT",
  "level": "block",
  "scope": "family",
  "title": "Karkaso aukštis telpa po lubomis",
  "text": "Karkaso aukštis + 2 cm ≤ lubų aukštis (prielaida)",
  "params": {
   "margin": 2
  },
  "when": {
   "==": [
    {
     "var": "family"
    },
    "ikea-pax"
   ]
  },
  "assert": {
   "<=": [
    {
     "+": [
      {
       "var": "height"
      },
      {
       "var": "params.margin"
      }
     ]
    },
    {
     "var": "ceil"
    }
   ]
  },
  "msg": "{height} cm karkasas netelpa po {ceil} cm lubomis.",
  "fix": {
   "action": "fam.lowFrame",
   "label": "Žemesnis karkasas (201 cm)"
  },
  "assumption": true,
  "source": "Lapas „Produktų šeimos“ PS-04.1 (aukščiai 201 / 236); 2 cm atsargos – prielaida, tikslinama",
  "file": "data/rules/interior/seimos.json"
 },
 {
  "id": "R-WR-DEPTH",
  "level": "block",
  "scope": "wardrobe",
  "title": "Stumdomų durų spintos gylis",
  "text": "Stumdomoms durų spintoms gylis ≥ 60 cm",
  "params": {
   "min": 60
  },
  "when": {
   "==": [
    {
     "var": "door"
    },
    "sliding"
   ]
  },
  "assert": {
   ">=": [
    {
     "var": "d"
    },
    {
     "var": "params.min"
    }
   ]
  },
  "msg": "Stumdomų durų spinta {d} cm gylio (reikia ≥ 60 cm: pakaba 50–55 cm + bėgeliai).",
  "fix": {
   "action": "wr.depth",
   "label": "Padidinti gylį"
  },
  "assumption": false,
  "source": "Pakabos plotis 45–50 cm ir dviejų bėgelių sistema ~10 cm (gamintojų katalogai)",
  "file": "data/rules/interior/spinta.json"
 },
 {
  "id": "R-WR-RAIL",
  "level": "warn",
  "scope": "wardrobe",
  "title": "Skersinis ilgiems drabužiams",
  "text": "Ilgiems drabužiams skersinis ≥ 160 cm nuo grindų bent viename modulyje (prielaida)",
  "params": {
   "minZ": 160
  },
  "assert": {
   "some": [
    {
     "var": "modules"
    },
    {
     "and": [
      {
       "var": "longHang"
      },
      {
       ">=": [
        {
         "var": "railZ"
        },
        {
         "var": "params.minZ"
        }
       ]
      }
     ]
    }
   ]
  },
  "msg": "Nė viename modulyje nėra skersinio ≥ 160 cm su laisva vieta apačioje (paltams, suknelėms).",
  "fix": {
   "action": "wr.rail",
   "label": "Pakeisti užpildymą"
  },
  "assumption": true,
  "source": "prielaida – tikslinama (ilgų drabužių ilgis iki 150 cm)",
  "file": "data/rules/interior/spinta.json"
 },
 {
  "id": "R-KIT-RUN-FIT",
  "level": "auto",
  "scope": "kitchen",
  "title": "Modulių suma = linijos ilgis",
  "text": "Modulių suma + užpildai = linijos ilgis; užpildas ≤ 5 cm",
  "params": {
   "tol": 0.5,
   "maxFiller": 5
  },
  "each": {
   "var": "runs"
  },
  "assert": {
   "and": [
    {
     "<=": [
      {
       "abs": {
        "var": "diff"
       }
      },
      {
       "var": "params.tol"
      }
     ]
    },
    {
     "<=": [
      {
       "var": "maxFiller"
      },
      {
       "var": "params.maxFiller"
      }
     ]
    }
   ]
  },
  "msg": "Eilė {role}: modulių suma {sum} cm, linijos ilgis {len} cm, didžiausias užpildas {maxFiller} cm.",
  "fix": {
   "action": "kit.redistribute",
   "label": "Perskirstyti pločius"
  },
  "assumption": false,
  "source": "Modulinės virtuvės gamintojų praktika: užpildas (filer) iki 5 cm",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-CORNER",
  "level": "block",
  "scope": "kitchen",
  "title": "Kampinis modulis L ir U formose",
  "text": "L ir U sandaroje būtinas kampinis modulis",
  "params": {},
  "when": {
   "in": [
    {
     "var": "shape"
    },
    [
     "L",
     "U"
    ]
   ]
  },
  "assert": {
   ">=": [
    {
     "var": "has.corner"
    },
    {
     "var": "cornersNeeded"
    }
   ]
  },
  "msg": "{shape} formai reikia {cornersNeeded} kampinių modulių, yra {has.corner}.",
  "fix": {
   "action": "kit.addCorner",
   "label": "Įdėti kampinį"
  },
  "assumption": false,
  "source": "Kampinė jungtis be kampinio modulio – nepasiekiama tuštuma (gamintojų praktika)",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-DW-NEAR-SINK",
  "level": "warn",
  "scope": "kitchen",
  "title": "Indaplovė šalia plautuvės",
  "text": "Indaplovė ne toliau kaip per vieną modulį nuo kriauklės",
  "params": {
   "maxBetween": 1
  },
  "when": {
   "and": [
    {
     "var": "has.dish"
    },
    {
     "var": "has.sink"
    }
   ]
  },
  "assert": {
   "<=": [
    {
     "var": "dishSinkBetween"
    },
    {
     "var": "params.maxBetween"
    }
   ]
  },
  "msg": "Tarp indaplovės ir plautuvės {dishSinkBetween} moduliai (leidžiama ≤ {params.maxBetween}).",
  "fix": {
   "action": "kit.moveDishNearSink",
   "label": "Perkelti šalia"
  },
  "assumption": false,
  "source": "Trumpas nuotekų ir vandens pajungimas, ergonomika",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-HOB-CLEAR",
  "level": "warn",
  "scope": "kitchen",
  "title": "Kaitlentė toliau nuo aukštos spintos ir sienos",
  "text": "Kaitlentė ≥ 30 cm nuo aukštos spintos ar sienos (prielaida)",
  "params": {
   "min": 29.5
  },
  "when": {
   "var": "has.hob"
  },
  "assert": {
   ">=": [
    {
     "var": "hobClear"
    },
    {
     "var": "params.min"
    }
   ]
  },
  "msg": "Kaitlentė tik {hobClear} cm nuo aukštos spintos arba sienos (reikia ≥ 30 cm).",
  "fix": {
   "action": "kit.swapHob",
   "label": "Sukeisti modulius"
  },
  "assumption": true,
  "source": "prielaida – tikslinama (gamintojų montavimo instrukcijos)",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-HOB-WINDOW",
  "level": "warn",
  "scope": "kitchen",
  "title": "Kaitlentė ne po langu",
  "text": "Kaitlentė ne po langu (prielaida)",
  "params": {},
  "when": {
   "var": "has.hob"
  },
  "assert": {
   "not": {
    "var": "hobUnderWindow"
   }
  },
  "msg": "Kaitlentė po langu – užuolaidos, varčios ir skersvėjis prie ugnies, gartraukio nėra kur pakabinti.",
  "fix": {
   "action": "kit.moveHob",
   "label": "Perkelti"
  },
  "assumption": true,
  "source": "prielaida – tikslinama (priešgaisrinė ir ergonomikos praktika)",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-FRIDGE-OVEN",
  "level": "warn",
  "scope": "kitchen",
  "title": "Šaldytuvas ne greta orkaitės",
  "text": "Šaldytuvas ne greta orkaitės (prielaida)",
  "params": {},
  "when": {
   "and": [
    {
     "var": "has.fridge"
    },
    {
     "var": "has.oven"
    }
   ]
  },
  "assert": {
   "==": [
    {
     "var": "fridgeOvenAdj"
    },
    0
   ]
  },
  "msg": "Šaldytuvas stovi greta orkaitės ({fridgeOvenAdj} k.) – šiluma didina šaldytuvo energijos sąnaudas.",
  "fix": {
   "action": "kit.separateFridgeOven",
   "label": "Įterpti modulį tarp"
  },
  "assumption": true,
  "source": "prielaida – tikslinama. Aukštų integruotų spintų pora (šaldytuvas + orkaitė su savo ventiliacija ir dvigubomis korpuso sienelėmis) laikoma tinkama; taisyklė taikoma orkaitei po stalviršiu",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-TRIANGLE",
  "level": "warn",
  "scope": "kitchen",
  "title": "Darbo trikampis",
  "text": "Darbo trikampis kriauklė–kaitlentė–šaldytuvas tarp 3,6 ir 7,9 m (ergonomikos gairė, prielaida)",
  "params": {
   "min": 3.595,
   "max": 7.905
  },
  "when": {
   "and": [
    {
     "var": "has.sink"
    },
    {
     "var": "has.hob"
    },
    {
     "var": "has.fridge"
    }
   ]
  },
  "assert": {
   "<=": [
    {
     "var": "params.min"
    },
    {
     "var": "triSum"
    },
    {
     "var": "params.max"
    }
   ]
  },
  "msg": "Darbo trikampis {triSum} m (reikia 3,6–7,9 m).",
  "fix": {
   "action": "kit.relayout",
   "label": "Pasiūlyti išdėstymą"
  },
  "assumption": true,
  "source": "NKBA ergonomikos gairė (prielaida – tikslinama)",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-SWING",
  "level": "block",
  "scope": "kitchen",
  "title": "Durų ir langų varčių zonos laisvos",
  "text": "Fasadai ir prietaisų durelės nesiekia kambario durų ir langų varčių zonų",
  "params": {},
  "assert": {
   "==": [
    {
     "var": "swingHits"
    },
    0
   ]
  },
  "msg": "{swingHits} modulių patenka į durų ar langų varčių zoną arba užstoja angą.",
  "fix": {
   "action": "kit.relayout",
   "label": "Pakeisti modulį ar įdėti užpildą"
  },
  "assumption": false,
  "source": "Evakuacija ir angų naudojimas (STR 2.02.01 bendrieji reikalavimai)",
  "file": "data/rules/interior/virtuve.json"
 },
 {
  "id": "R-KIT-WET-SOCKET",
  "level": "warn",
  "scope": "kitchen",
  "title": "Rozetė toliau nuo plautuvės",
  "text": "Rozetė ne arčiau 60 cm nuo kriauklės krašto horizontaliai, arba IP44 (prielaida)",
  "params": {
   "min": 59.99
  },
  "each": {
   "var": "wetSockets"
  },
  "assert": {
   "or": [
    {
     ">=": [
      {
       "var": "dist"
      },
      {
       "var": "params.min"
      }
     ]
    },
    {
     "var": "ip"
    }
   ]
  },
  "msg": "Rozetė {dist} cm nuo plautuvės krašto (reikia ≥ 60 cm arba IP44).",
  "fix": {
   "action": "kit.movePoint",
   "label": "Perkelti tašką"
  },
  "assumption": true,
  "source": "HD 60364-7-701 analogija drėgnoms zonoms (prielaida – tikslinama)",
  "file": "data/rules/interior/virtuve.json"
 }
];
})();
