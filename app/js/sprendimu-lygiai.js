/* K: statybos sprendimų lygiai „Ekonomiškai / Optimaliai / Premium“ (KELIONE 9) – DUOMENYS ir skaičiavimas; skydelį jungia P.
   N.Levels.nodes – konstrukcijos mazgai (pamatai, sienos, šiltinimas, stogas, langai, šildymas, vėdinimas, apdaila): kiekvienam lygiui – kas parenkama (choice),
   kodėl (why), pliusai / minusai (pros / cons) ir projekto pakeitimas (apply). Kaina, trukmė ir energijos išlaidos NESKAIČIUOJAMI čia – imami iš to paties projekto:
   N.Levels.quote(p, nodeId, levelId) → {cost, dCost (palyginti su dabartiniu projektu), days, dDays, energy (€/m.), dEnergy, cls, ok, why}.
   Kaina – N.estimate (viena kaina), trukmė – N.Schedule.simulate (darbo dienos, be netikėtumų), energija – N.Norms.energy(p).costYear.
   N.Levels.apply(p, choices) → projekto kopija su pasirinktais lygiais (choices: {pamatai: 'eco', …}); N.Levels.table(p) – visa lentelė.
   Kraunamas po estimate.js, schedule.js, norms.js; <script> žymą prideda P (docs/komanda/kainos.md). Neįmanomų derinių nėra: lygis, kuris projektui netinka
   (pvz. poliniai pamatai su rūsiu), grąžina ok:false ir paaiškinimą, o apply jo nekeičia. */
(function () {
  const N = (window.N = window.N || {});
  const LV = ['eco', 'opt', 'prem'];
  const LABEL = { eco: 'Ekonomiškai', opt: 'Optimaliai', prem: 'Premium' };
  const clone = (p) => JSON.parse(JSON.stringify(p));
  const U = (p, o) => { p.utilities = Object.assign({}, p.utilities, o); };
  const EX = (p, o) => { p.exterior = Object.assign({}, p.exterior, o); };
  const hasBasement = (p) => (p.levels || []).some((l) => l.level < 0 || l.index < 0) || (p.rooms || []).some((r) => r.level < 0);
  // apdaila: kambarių grindys (tik medinės / laminuotos / vinilinės; plytelės ir mikrocementas šlapiose patalpose lieka)
  const DRY = /^fl-(oak|walnut|ash|pine|herring|lam|vinyl)/;
  const floors = (p, id) => { (p.rooms || []).forEach((r) => { if (r.floor && DRY.test(r.floor) && !(N.isOutdoor && N.isOutdoor(r))) r.floor = id; }); };

  /* Kiekvienas mazgas: id, name, levels: {eco, opt, prem: {choice, why, pros[], cons[], apply(p), need?(p) → null | priežastis}}. */
  const NODES = [
    { id: 'pamatai', name: 'Pamatai', levels: {
      eco: { choice: 'Poliniai pamatai su rostverku (PAM-03)', why: 'Mažiausiai žemės darbų ir betono; tinka lygiam sklypui be rūsio.', pros: ['pigiausi šiame projekte', 'greičiausiai pastatomi (nereikia ilgo kasimo)', 'mažiau išvežamo grunto'], cons: ['netinka rūsiui', 'grindys virš oro tarpo – reikia apatinio šiltinimo', 'reikia geologinių tyrimų (polių ilgis)'], need: (p) => (hasBasement(p) ? 'su rūsiu poliniai pamatai netinka' : null), apply: (p) => EX(p, { foundation: 'PAM-03' }) },
      opt: { choice: 'Juostiniai pamatai (PAM-01)', why: 'Patikrintas standartas Lietuvos gruntams; tinka su rūsiu ir be jo.', pros: ['tinka daugumai gruntų', 'galima rūsys', 'daug rangovų'], cons: ['ilgesni žemės darbai', 'betonas turi sukietėti 7+ d.', 'šalta grindų plokštė reikia papildomo šiltinimo'], apply: (p) => EX(p, { foundation: 'PAM-01' }) },
      prem: { choice: 'Šiltinta pamatų plokštė (PAM-02)', why: 'Šilta grindų plokštė be šalčio tiltų – mažiausi šilumos nuostoliai per grindis.', pros: ['mažiausi šilumos nuostoliai', 'tolygi apkrova silpnesniam gruntui', 'paruošta grindiniam šildymui'], cons: ['brangiausia', 'su rūsiu netinka', 'sunkiau taisyti po plokšte esančius tinklus'], need: (p) => (hasBasement(p) ? 'su rūsiu plokštė netinka' : null), apply: (p) => EX(p, { foundation: 'PAM-02' }) },
    } },
    { id: 'sienos', name: 'Sienos', levels: {
      eco: { choice: 'Silikatinis mūras (SIE-03)', why: 'Pigiausia mūrinė siena; sunki, tvirta, gerai izoliuoja garsą.', pros: ['pigiausias mūras', 'tvirtas, geras garso slopinimas', 'didelė šiluminė masė'], cons: ['šaltesnė už keramiką – storesnis šiltinimas', 'sunkus, lėtesnis mūrijimas', 'mažiau „kvėpuoja“'], apply: (p) => EX(p, { structure: 'SIE-03' }) },
      opt: { choice: 'Keraminiai blokeliai su šiltinimu (SIE-01)', why: 'Gera šilumos, stiprumo ir kainos pusiausvyra; pagrindinis pasirinkimas LT.', pros: ['šilta ir „kvėpuojanti“ siena', 'platus rangovų ratas', 'tinka bet kuriam fasadui'], cons: ['šlapieji darbai – džiūsta', 'lėčiau nei karkasas'], apply: (p) => EX(p, { structure: 'SIE-01' }) },
      prem: { choice: 'Medinis karkasas (SIE-04)', why: 'Greičiausia statyba ir storiausias šiltinimas – mažiausia trukmė ir energijos sąnaudos.', pros: ['trumpiausias statybos terminas', 'sausi darbai – mažiau priklauso nuo oro', 'storas šiltinimas, maža siena'], cons: ['mažesnė šiluminė masė', 'priešgaisriniai ir garso reikalavimai', 'mažiau rangovų, kokybė priklauso nuo gamintojo'], apply: (p) => EX(p, { structure: 'SIE-04' }) },
    } },
    { id: 'siltinimas', name: 'Šiltinimas', levels: {
      eco: { choice: 'Standartinis storis: siena 20, stogas 30, grindys 15 cm', why: 'Minimalus storis – mažiausia pradinė kaina; energinė klasė gali būti žemesnė už A++.', pros: ['pigiausia pradžioje'], cons: ['didesnės šildymo sąnaudos kasmet', 'gali netenkinti A++ ribos', 'vėliau šiltinti brangiau'], apply: (p) => EX(p, { insWall: 20, insRoof: 30, insFloor: (p.exterior || {}).foundation === 'PAM-02' ? 30 : 15 }) },
      opt: { choice: 'Storis pagal A++ (automatiškai pagal normas)', why: 'Mažiausias storis, kuriam U ≤ A++ riba (STR 2.01.02:2016) – investicija atsiperka per kelis metus.', pros: ['atitinka A++', 'protinga kaina ir energija'], cons: ['nėra atsargos būsimiems normų griežtėjimams'], apply: (p) => EX(p, { insWall: 0, insRoof: 0, insFloor: 0 }) },
      prem: { choice: 'Storas šiltinimas: siena 30, stogas 40, grindys 30 cm', why: 'Artima pasyviam namui – mažiausios šildymo išlaidos.', pros: ['mažiausios šildymo sąnaudos', 'komfortas (šilti paviršiai)', 'atsarga normoms'], cons: ['brangiausia', 'storesnės sienos, mažesnis naudingasis plotas', 'ilgas atsipirkimas'], apply: (p) => EX(p, { insWall: 30, insRoof: 40, insFloor: 30 }) },
    } },
    { id: 'stogas', name: 'Stogas', levels: {
      eco: { choice: 'Profiliuota skarda (STD-04)', why: 'Pigiausia ir greičiausia danga; lengva – paprasta konstrukcija.', pros: ['pigiausia', 'greitas klojimas', 'lengva'], cons: ['triukšmingesnė lyjant', 'trumpesnis tarnavimo laikas', 'paprastesnis vaizdas'], apply: (p) => { p.roof = Object.assign({}, p.roof, { cover: 'roof-profile-graphite' }); } },
      opt: { choice: 'Betoninės čerpės (STD-01)', why: 'Ilgaamžė, tyli, populiariausia danga LT.', pros: ['ilgaamžės (40+ m.)', 'tyli', 'daug spalvų'], cons: ['sunkesnė konstrukcija', 'ilgesnis klojimas'], apply: (p) => { p.roof = Object.assign({}, p.roof, { cover: 'roof-concrete-graphite' }); } },
      prem: { choice: 'Keraminės čerpės (STD-02)', why: 'Ilgiausias tarnavimo laikas ir spalvos stabilumas.', pros: ['50+ metų', 'nebluksta', 'aukšta vertė'], cons: ['brangiausios', 'sunkios – stipresnė konstrukcija', 'brangus remontas'], apply: (p) => { p.roof = Object.assign({}, p.roof, { cover: 'roof-ceramic-red' }); } },
    } },
    { id: 'langai', name: 'Langai', levels: {
      eco: { choice: 'PVC, 2 stiklai (LAN-10)', why: 'Pigiausi langai; blogesnis šilumos išsaugojimas.', pros: ['pigiausi'], cons: ['didesni šilumos nuostoliai', 'gali netikti A++', 'trumpesnis tarnavimo laikas'], apply: (p) => { (p.openings || []).forEach((o) => { if (o.kind === 'window') o.frame = 'pvc2'; }); } },
      opt: { choice: 'PVC A++ (82 mm, 3 stiklai) (LAN-11)', why: 'Šilti langai už protingą kainą – tinka A++.', pros: ['šilti (mažas Uw)', 'priežiūros nereikia', 'protinga kaina'], cons: ['rėmai storesni', 'mažiau spalvų nei medžio'], apply: (p) => { (p.openings || []).forEach((o) => { if (o.kind === 'window') o.frame = 'pvcA'; }); } },
      prem: { choice: 'Medis–aliuminis (LAN-03)', why: 'Natūralus vidus, patvarus išorinis aliuminis – ilgas tarnavimas ir išvaizda.', pros: ['gražus vidus', 'labai patvarūs', 'plonesni rėmai'], cons: ['brangūs', 'šilumos savybės kaip PVC A++', 'medžio priežiūra viduje'], apply: (p) => { (p.openings || []).forEach((o) => { if (o.kind === 'window') o.frame = 'woodal'; }); } },
    } },
    { id: 'sildymas', name: 'Šildymas', levels: {
      eco: { choice: 'Šilumos siurbliai oras–oras (INZ-32)', why: 'Pigi įranga, be vamzdynų ir grindinio šildymo; karštas vanduo – boileris.', pros: ['pigi įranga', 'greitai montuojama', 'gali ir vėsinti'], cons: ['didesnės elektros sąnaudos', 'be grindinio šildymo', 'vidiniai blokai kambariuose'], apply: (p) => U(p, { heat: 'INZ-32' }) },
      opt: { choice: 'Šilumos siurblys oras–vanduo (INZ-02)', why: 'Mažos eksploatacijos išlaidos, tinka grindiniam šildymui.', pros: ['maža elektros sąnauda (COP ~3,3)', 'grindinis šildymas', 'nereikia kuro'], cons: ['įranga brangesnė už katilą', 'išorinis blokas (triukšmas)'], apply: (p) => U(p, { heat: 'INZ-02' }) },
      prem: { choice: 'Geoterminis šilumos siurblys (INZ-31)', why: 'Mažiausios eksploatacijos išlaidos; stabilus veikimas žiemą.', pros: ['mažiausios energijos išlaidos (COP ~4,5)', 'tylus, nematomas lauke', 'ilgas tarnavimas'], cons: ['brangiausia, reikia gręžinių', 'reikia laisvo sklypo', 'ilgas atsipirkimas'], apply: (p) => U(p, { heat: 'INZ-31' }) },
    } },
    { id: 'vedinimas', name: 'Vėdinimas', levels: {
      eco: { choice: 'Natūralus vėdinimas (kanalai, langų vožtuvai)', why: 'Be rekuperatoriaus; norint išlaikyti A++ reikia daugiau šilumos, todėl taupymas menkas.', pros: ['paprasta, be elektros ventiliatorių', 'mažiau įrangos'], cons: ['didesni šilumos nuostoliai', 'drėgmė ir kvapai nevaldomi', 'sunkiai pasiekiamas A++'], apply: (p) => U(p, { recup: false }) },
      opt: { choice: 'Rekuperacija su šilumokaičiu (INZ-70)', why: 'Šviežias oras visada, ~80–90 % šilumos grąžinama.', pros: ['švarus oras ir be vėdinimo atidarius langus', 'mažesnės šildymo sąnaudos', 'būtina sandariam namui'], cons: ['filtrai kas 3–6 mėn.', 'ortakiai lubose', 'ventiliatorių triukšmas, jei prastai suderinta'], apply: (p) => U(p, { recup: true }) },
      prem: { choice: 'Rekuperacija su CO₂ jutikliais ir entalpiniu šilumokaičiu', why: 'Ta pati rekuperacija su automatika pagal drėgmę ir CO₂.', pros: ['automatinis valdymas', 'subalansuota drėgmė', 'mažiausias triukšmas'], cons: ['brangesnė (priedas +700 € – prielaida, tikslinama)'], extra: { cost: 700, assumption: true }, apply: (p) => U(p, { recup: true }) },
    } },
    { id: 'apdaila', name: 'Apdaila (grindys)', levels: {
      eco: { choice: 'Laminatas (GRI-03)', why: 'Pigi ir atspari danga sausoms patalpoms.', pros: ['pigu', 'greitas klojimas', 'atsparu dilimui'], cons: ['nešlifuojama', 'garsesnis vaikštant', 'trumpesnis tarnavimo laikas'], apply: (p) => floors(p, 'fl-lam-oak') },
      opt: { choice: 'Parketlentės (GRI-05)', why: 'Tikra mediena viršuje – šilta ir gražu už protingą kainą.', pros: ['tikra mediena', 'šilta', 'galima kartą šlifuoti'], cons: ['brangesnės už laminatą', 'jautrios drėgmei'], apply: (p) => floors(p, 'fl-oak-natural') },
      prem: { choice: 'Ąžuolinis parketas (GRI-06)', why: 'Masyvus ąžuolas – ilgaamžis ir keletą kartų šlifuojamas.', pros: ['ilgaamžis (dešimtmečiai)', 'daug kartų šlifuojamas', 'vertė'], cons: ['brangiausias', 'ilgesnis klojimas', 'priežiūra'], apply: (p) => floors(p, 'fl-herring-oak') },
    } },
  ];

  const startOf = (p) => { try { return N.Core.Price.startOf(p); } catch (e) { return new Date(2027, 3, 1).getTime(); } };
  function metrics(p, opts) {
    const e = N.estimate(p, { extras: false });
    let days = null, energy = null, cls = null;
    if (opts && opts.lite) return { cost: e.total, days, energy, cls }; // tik kaina (greita lentelė „kas keičiasi“)
    try { days = N.Schedule.simulate(p, e, (opts && opts.start) || startOf(p), { events: false }).total; } catch (x) { /* grafiko duomenų nėra */ }
    try { const en = N.Norms.energy(p); energy = en.costYear; cls = en.cls; } catch (x) { /* normų nėra */ }
    return { cost: e.total, days, energy, cls };
  }
  const find = (id) => NODES.find((n) => n.id === id);

  /** Projekto kopija su lygiais. choices: {mazgas: 'eco' | 'opt' | 'prem'}; netinkamas lygis praleidžiamas (neįmanomų projektų nebūna). */
  function apply(p, choices) {
    const q = clone(p), skipped = [];
    Object.entries(choices || {}).forEach(([nid, lv]) => {
      const n = find(nid), L = n && n.levels[lv];
      if (!L) return;
      const why = L.need ? L.need(q) : null;
      if (why) { skipped.push({ node: nid, level: lv, why }); return; }
      L.apply(q);
    });
    q._rev = (q._rev || 0) + 1;
    if (N.Core && N.Core.derive && N.Core.derive.invalidate) N.Core.derive.invalidate(q);
    return { p: q, skipped };
  }
  /** Vieno mazgo lygio kaina / trukmė / energija, palyginta su dabartiniu projektu. */
  function quote(p, nodeId, levelId, opts) {
    const n = find(nodeId), L = n && n.levels[levelId];
    if (!L) return null;
    const base = (opts && opts.base) || metrics(p, opts);
    const why = L.need ? L.need(p) : null;
    const r = { node: nodeId, level: levelId, label: LABEL[levelId], choice: L.choice, ok: !why, why: why || '', base };
    if (why) return Object.assign(r, { cost: null, dCost: null, days: null, dDays: null });
    const q = apply(p, { [nodeId]: levelId }).p, m = metrics(q, opts), x = (L.extra && L.extra.cost) || 0;
    return Object.assign(r, { cost: m.cost + x, dCost: m.cost + x - base.cost, days: m.days, dDays: m.days == null || base.days == null ? null : m.days - base.days, energy: m.energy, dEnergy: m.energy == null || base.energy == null ? null : m.energy - base.energy, cls: m.cls, assumption: !!(L.extra && L.extra.assumption) });
  }
  /** Visa lentelė: mazgai × lygiai (kaina € ir pokytis, trukmė d. d., energija €/m., klasė, pliusai / minusai). */
  function table(p, opts) {
    const base = metrics(p, opts);
    return { base, nodes: NODES.map((n) => ({ id: n.id, name: n.name, levels: LV.map((lv) => Object.assign({ id: lv, pros: n.levels[lv].pros, cons: n.levels[lv].cons, why: n.levels[lv].why }, quote(p, n.id, lv, Object.assign({}, opts, { base })))) })) };
  }
  /* ---------- Bendras kokybės lygis: Ekonomiškai / Optimaliai / Premium / Rinksiuosi pats (2026-12-21, savininko reikalavimas) ----------
     p.ui.quality = 'eco' | 'opt' | 'prem' | 'own' (numatyta 'own'). set(app, lygis) – visus mazgus perjungia į lygį (N.Levels.apply), perskaičiuoja kainą / trukmę (A.commit);
     'own' – nieko nekeičia, vartotojo pasirinkimai lieka. pick(p, kodas) – katalogo kainos kodas pagal lygį: NAM-…-E / -O / -P. */
  const MODES = [['eco', 'Ekonomiškai'], ['opt', 'Optimaliai'], ['prem', 'Premium'], ['own', 'Rinksiuosi pats']];
  const SUF = { eco: 'E', opt: 'O', prem: 'P' };
  const mode = (p) => { const m = p && p.ui && p.ui.quality; return MODES.some((x) => x[0] === m) ? m : 'own'; };
  const pick = (p, code) => (/-(E|O|P)$/.test(code) ? code.replace(/-(E|O|P)$/, '-' + (SUF[mode(p)] || 'O')) : code + '-' + (SUF[mode(p)] || 'O'));
  /** Statybos kaina (be priedų pagal grafiką) visiems trims lygiams – talpykla pagal projekto _rev. */
  const memo = new WeakMap();
  function totals(p) {
    const c = memo.get(p), key = (p._rev || 0) + '|' + (N.PRICES_REV || 0);
    if (c && c.key === key) return c.v;
    const v = {};
    LV.forEach((lv) => { const ch = {}; NODES.forEach((n) => { ch[n.id] = lv; }); try { const q = apply(p, ch).p; q.ui = Object.assign({}, q.ui, { quality: lv }); v[lv] = N.estimate(q).total; } catch (e) { v[lv] = null; } });
    memo.set(p, { key, v });
    return v;
  }
  function set(app, m) {
    const p = app && app.p;
    if (!p || !MODES.some((x) => x[0] === m)) return null;
    let skipped = [];
    if (m !== 'own') {
      const ch = {}; NODES.forEach((n) => { ch[n.id] = m; });
      const r = apply(p, ch); skipped = r.skipped;
      const ui = Object.assign({}, p.ui || {});
      Object.keys(r.p).forEach((k) => { p[k] = r.p[k]; });
      p.ui = ui;
    }
    const prevM = mode(p), nu = Object.assign({}, p.ui || {}, { quality: m }); // „rinksiuosi pats“ išlaiko paskutinį lygį kainų kodams (p.ui.qlast), kad kaina nesikeistų
    if (m === 'own') { if (prevM !== 'own') nu.qlast = prevM; } else delete nu.qlast;
    p.ui = nu;
    if (app.commit) app.commit();
    return { mode: m, skipped };
  }
  const eur = (v) => (v == null ? '' : (N.fmtMoney ? N.fmtMoney(v) : Math.round(v) + ' €'));
  const esc = (x) => (N.esc ? N.esc(String(x)) : String(x));
  const tt = (x) => (N.t ? N.t(x) : x);
  /** Matomas jungiklis (sąmatos skydelis, Statybos skydelis, pradžios santrauka): mygtukai su kaina; paspaudimą tvarko A.* (simui.js) per [data-lvq]. */
  function switchHtml(p) {
    if (!p) return '';
    const cur = mode(p), T = totals(p);
    const btn = ([k, l]) => `<button type="button" class="btn sm${cur === k ? ' pri' : ''}" data-lvq="${k}" aria-pressed="${cur === k}" title="${esc(tt(k === 'own' ? 'Nieko nekeičiama – jūsų pasirinkimai lieka' : 'Visi mazgai (pamatai, sienos, šiltinimas, stogas, langai, šildymas, vėdinimas, grindys) perjungiami į šį lygį'))}">${esc(tt(l))}${T[k] != null ? `<small style="display:block;font-weight:400">${esc(eur(T[k]))}</small>` : ''}</button>`;
    return `<div class="lvsw" role="group" aria-label="${esc(tt('Kokybės lygis'))}" style="margin:8px 0"><p class="mu" style="margin:0 0 4px">${esc(tt('Kokybės lygis'))}</p><div class="row" style="flex-wrap:wrap;gap:6px">${MODES.map(btn).join('')}</div><details class="simd" data-lvdiff="1"><summary>${esc(tt('Kas keičiasi pagal lygį ir kiek kainuoja skirtumas'))}</summary><div class="lvd"></div></details></div>`;
  }
  /** Šildymo šaltinio ir vėdinimo palyginimas: INVESTICIJA (sąmata, €) ir METINĖS energijos sąnaudos (€/m.) atskirai (Statybininko klausimas 2026-12-21). */
  function compare(p) {
    const one = (u) => { const q = clone(p); q.utilities = Object.assign({}, q.utilities, u); q._rev = (q._rev || 0) + 1; let ann = null; try { ann = N.Norms.energy(q).costYear; } catch (e) { /* normų nėra */ } return { inv: N.estimate(q, { extras: false }).total, ann }; };
    const base = one({}), rows = [];
    Object.keys(N.HEATING || {}).forEach((id) => { const r = one({ heat: id }); rows.push({ kind: 'heat', id, name: N.HEATING[id].name, inv: r.inv, dInv: r.inv - base.inv, ann: r.ann, dAnn: r.ann == null || base.ann == null ? null : r.ann - base.ann }); });
    [[true, 'Rekuperacija (šilumos grąžinimas)'], [false, 'Natūrali ventiliacija']].forEach(([v, name]) => { const r = one({ recup: v }); rows.push({ kind: 'vent', id: v ? 'recup' : 'natural', name, inv: r.inv, dInv: r.inv - base.inv, ann: r.ann, dAnn: r.ann == null || base.ann == null ? null : r.ann - base.ann }); });
    return { base, rows };
  }
  /** „Kas keičiasi“: kiekvienam mazgui – ką parenka kiekvienas lygis ir kiek kainuoja skirtumas nuo „Optimaliai“ (tik kaina, be grafiko). */
  function diffHtml(p) {
    const T = table(p, { lite: true }), M = N.fmtMoney || ((v) => Math.round(v) + ' €');
    const cell = (n, lv) => { const o = n.levels.find((x) => x.id === 'opt'), c = n.levels.find((x) => x.id === lv); if (!c.ok) return `<td class="mu">${esc(tt('netinka'))}: ${esc(c.why)}</td>`; const d = lv === 'opt' || o.cost == null ? null : c.cost - o.cost; return `<td>${esc(tt(c.choice))}${d == null ? '' : ` <b style="white-space:nowrap">${d >= 0 ? '+' : '−'}${esc(M(Math.abs(d)))}</b>`}</td>`; };
    let cmp = ''; try { const C = compare(p), Mo = N.fmtMoney || ((v) => Math.round(v) + ' €'), sg = (v) => (v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Mo(Math.abs(v))); cmp = `<h4 style="margin:12px 0 2px">${esc(tt('Investicija ir metinės sąnaudos – atskirai'))}</h4><table class="ovt"><thead><tr><th>${esc(tt('Variantas'))}</th><th style="text-align:right">${esc(tt('Investicija (sąmata)'))}</th><th style="text-align:right">${esc(tt('Skirtumas nuo dabartinio'))}</th><th style="text-align:right">${esc(tt('Energija, €/m.'))}</th><th style="text-align:right">${esc(tt('Skirtumas, €/m.'))}</th></tr></thead><tbody>${C.rows.map((r) => `<tr><td>${esc(tt(r.name))}</td><td style="text-align:right">${Mo(r.inv)}</td><td style="text-align:right">${sg(r.dInv)}</td><td style="text-align:right">${r.ann == null ? '–' : Mo(r.ann)}</td><td style="text-align:right">${sg(r.dAnn)}</td></tr>`).join('')}</tbody></table><p class="mu">${esc(tt('Rekuperacija ir šilumos siurblys investiciją didina, bet mažina metines energijos sąnaudas; palyginimas – dabartinis projektas su tik šiuo pakeitimu.'))}</p>`; } catch (e) { cmp = ''; }
    // namo kaina per 30 metų (N.Tco, core/price-summary.js): kainos be infliacijos
    try {
      if (N.Tco && N.Tco.compare) {
        const Mo = N.fmtMoney || ((v) => Math.round(v) + ' €'), sg = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Mo(Math.abs(v)), TC = N.Tco.compare(p, { metai: 30 });
        cmp += `<h4 style="margin:12px 0 2px">${esc(tt('Namo kaina per 30 metų'))}</h4><table class="ovt"><thead><tr><th>${esc(tt('Variantas'))}</th><th style="text-align:right">${esc(tt('Statyba (sąmata)'))}</th><th style="text-align:right">${esc(tt('Eksploatacija, €/m. (vid.)'))}</th><th style="text-align:right">${esc(tt('Iš viso per 30 m.'))}</th><th style="text-align:right">${esc(tt('Skirtumas nuo dabartinio'))}</th></tr></thead><tbody>${TC.rows.map((r) => `<tr><td>${esc(tt(r.name))}</td><td style="text-align:right">${Mo(r.invest)}</td><td style="text-align:right">${Mo(r.annual)}</td><td style="text-align:right">${Mo(r.total)}</td><td style="text-align:right">${sg(r.dTotal)}</td></tr>`).join('')}</tbody></table><p class="mu">${esc(TC.base.note)} ${esc(tt('Priežiūros ciklai ir įrangos keitimas – iš eksploatacijos duomenų; eilutės be šaltinio pažymėtos „patikrinta: ne“.'))}</p>`;
      }
    } catch (e) { N.reportError && N.reportError('levels.tco', e); }
    return `<table class="ovt"><thead><tr><th>${esc(tt('Mazgas'))}</th>${LV.map((lv) => `<th>${esc(tt(LABEL[lv]))}</th>`).join('')}</tr></thead><tbody>${T.nodes.map((n) => `<tr><td><b>${esc(tt(n.name))}</b></td>${LV.map((lv) => cell(n, lv)).join('')}</tr>`).join('')}</tbody></table><p class="mu">${esc(tt('Skirtumas – kiek pasikeičia sąmata, jei šį mazgą pakeistumėte į lygį, palyginti su „Optimaliai“ (mazgai nepriklausomi, bendra suma – viršuje prie mygtukų).'))}</p>` + cmp;
  }
  N.Levels = { compare, diffHtml, LEVELS: LV, LABEL, nodes: NODES, find, apply, quote, table, metrics, MODES, mode, pick, totals, set, switchHtml };
})();
