/* Namo konfigūratorius — žodynas (86 terminai) ir „?“ ženklai prie terminų sąsajoje.
   N.GLOSSARY = [{ id, term, def, where }] – where: tikrų skilčių pavadinimai (pirma – kur „?“ rodomas visada).
   Skaičiai apibrėžimuose imami iš kodo konstantų: {c1}, {c2}, {n50} – N.STR_ENERGY (norms.js), {vat} – N.VAT_RATE.
   „?“ – mygtukas be teksto (ženklas piešiamas CSS), todėl nekeičia antraščių textContent; užvedus ar sufokusavus – paaiškinimas,
   paspaudus – žodynas tame termine. Žodynas: „Pagalba“ → „Žodynas“, paieška be lietuviškų raidžių („uzstatymo“ → „Užstatymo“). */
(function () {
  const N = window.N;
  if (!N) return;
  const t = (s, v) => (N.t ? N.t(s, v) : String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m)));
  if (N.VAT_RATE == null) N.VAT_RATE = 0.21; // PVM tarifas (visos kainos prices.js – su PVM)

  /* ---------- Skiltys: tikri pavadinimai, kaip jas atidaryti ir kur jose dedami „?“ ---------- */
  const SITE = 'Išorė ir aplinka › Sklypas', LKS = 'Išorė ir aplinka › Sklypas › Ribų taškai LKS-94', ROOF = 'Išorė ir aplinka › Stogas',
    FAC = 'Išorė ir aplinka › Fasadas', CONSTR = 'Išorė ir aplinka › Fasadas › Konstrukcija', ENG = 'Išorė ir aplinka › Inžinerija',
    PLAN = 'Planas', STAIRS = 'Planas › Laiptai', COST = 'Sąmata', NORMS = 'Sąmata › Normos ir energija', BUILD = 'Statyba',
    PDF = 'Projektas › Atsisiųsti PDF', DRW = 'Projektas › Brėžiniai';
  const ROWS = [
    ["G01", "Sklypas", "Žemės plotas, kuriame statomas namas; jo ribos įregistruotos Registrų centre.", [SITE]],
    ["G02", "LKS-94", "Lietuvos koordinačių sistema, kuria matuojamos sklypo ribų taškų vietos.", [LKS, SITE]],
    ["G03", "Topografinė nuotrauka", "Geodezininko parengtas sklypo planas su aukščiais, medžiais ir tinklais; leidimui ji turi būti ne senesnė nei 3 metai.", [SITE, PDF]],
    ["G04", "Užstatymo tankis", "Kiek procentų sklypo užima visų pastatų pagrindai.", [SITE, NORMS]],
    ["G05", "Užstatymo intensyvumas", "Visų aukštų plotų suma, padalyta iš sklypo ploto.", [SITE, NORMS]],
    ["G06", "Atstumas iki ribos", "Mažiausias leistinas atstumas nuo namo iki kaimyno sklypo ribos; programa jį tikrina pagal STR taisykles.", [SITE, NORMS]],
    ["G07", "Kaimyno sutikimas", "Rašytinis kaimyno leidimas statyti arčiau ribos, nei leidžia norma.", [NORMS, PDF]],
    ["G08", "SŽNS", "Specialiosios žemės naudojimo sąlygos – sklypo apribojimai, pvz., elektros linijos ar dujotiekio apsaugos zona.", [SITE]],
    ["G09", "Detalusis planas", "Savivaldybės dokumentas, nustatantis, ką ir kokio aukščio sklype galima statyti.", [SITE]],
    ["G10", "Statybos leidimas", "Leidimas statyti, kurį išduoda savivaldybė per „Infostatybą“.", [PDF]],
    ["G11", "Infostatyba", "Valstybinė sistema, per kurią teikiamas projektas ir gaunamas statybos leidimas.", [PDF]],
    ["G12", "Projekto vadovas", "Atestuotas specialistas, kuris tikrina ir pasirašo projektą.", [PDF]],
    ["G13", "Projektiniai pasiūlymai", "Pirmas projekto variantas, iš kurio matyti namo vieta, dydis ir išvaizda.", [PDF]],
    ["G14", "Techninis darbo projektas", "Detalus projektas statybininkams su visomis dalimis: konstrukcijomis, inžinerija ir kitomis.", [PDF, DRW]],
    ["G15", "Nesudėtingasis statinys", "Mažas statinys, kuriam taikomi lengvesni reikalavimai; vienbučiui iki 80 m² leidimo vis tiek reikia.", [PDF]],
    ["G16", "Statybos užbaigimas", "Procedūra, kuria baigtas namas pripažįstamas tinkamu naudoti ir gali būti įregistruotas.", [BUILD]],
    ["G17", "Kadastriniai matavimai", "Geodezininko matavimai, po kurių namas įrašomas į registrą.", [BUILD]],
    ["G18", "Techninis prižiūrėtojas", "Specialistas, kuris jūsų vardu tikrina, ar statybininkai dirba pagal projektą.", [BUILD]],
    ["G19", "Naudingasis plotas", "Gyvenamųjų ir pagalbinių patalpų plotas be garažo, terasų ir balkonų.", [PLAN, COST]],
    ["G20", "Gyvenamasis plotas", "Tik kambarių – svetainės ir miegamųjų – plotas.", [PLAN]],
    ["G21", "Bendrasis plotas", "Visų patalpų plotas, įskaitant garažą ir technines patalpas.", [PLAN, COST]],
    ["G22", "Užstatymo plotas", "Namo pagrindo plotas, žiūrint iš viršaus pagal išorinius sienų kraštus.", [SITE]],
    ["G23", "Pastato aukštis", "Atstumas nuo žemės iki aukščiausio stogo taško; jį riboja detalusis planas.", [NORMS]],
    ["G24", "Žymė 0,000", "Pirmo aukšto grindų lygis, nuo kurio matuojami visi kiti aukščiai.", [DRW, FAC]],
    ["G25", "Absoliutinis aukštis", "Aukštis virš jūros lygio; jį rodo topografinė nuotrauka.", [SITE, DRW]],
    ["G26", "Patalpos aukštis", "Atstumas nuo grindų iki lubų; gyvenamajame kambaryje jis turi atitikti normą.", [PLAN, NORMS]],
    ["G27", "Mastelis", "Kiek kartų brėžinys mažesnis už tikrovę: 1:100 reiškia, kad 1 cm = 1 m.", [PDF, DRW]],
    ["G28", "Ašys", "Brėžinio orientacinės linijos su raidėmis ir skaičiais, pagal kurias statybininkai žymi sienas.", [PLAN, PDF, DRW]],
    ["G29", "Matmuo", "Brėžinio linija su skaičiumi, rodančiu atstumą milimetrais.", [PLAN]],
    ["G30", "Pamatai", "Namo dalis po žeme, kuri perduoda jo svorį gruntui.", [CONSTR]],
    ["G31", "Poliniai pamatai", "Į gruntą įgręžti ar įkalti stulpai, ant kurių stovi namas.", [CONSTR]],
    ["G32", "Rostverkas", "Betoninė sija ant polių, ant kurios statomos sienos.", [CONSTR]],
    ["G33", "Juostiniai pamatai", "Ištisinė betono juosta po visomis laikančiosiomis sienomis.", [CONSTR]],
    ["G34", "Plokštė ant grunto", "Ištisinė betono plokštė po visu namu, kuri kartu yra ir grindų pagrindas.", [CONSTR]],
    ["G35", "Įšalo gylis", "Iki kokio gylio žiemą įšąla gruntas; pamatai turi būti giliau arba apšiltinti.", [CONSTR, NORMS]],
    ["G36", "Cokolis", "Apatinė sienos dalis virš žemės, saugoma nuo drėgmės ir purvo.", [FAC, DRW]],
    ["G37", "Hidroizoliacija", "Sluoksnis, neleidžiantis vandeniui patekti į konstrukciją.", [CONSTR]],
    ["G38", "Laikančioji siena", "Siena, kuri laiko perdangą ar stogą, todėl jos negalima tiesiog išgriauti.", [PLAN]],
    ["G39", "Pertvara", "Nelaikanti vidinė siena, kuri tik skiria patalpas.", [PLAN]],
    ["G40", "Karkasas", "Medinių tašų rėmas, kuris laiko karkasinio namo sienas, perdangas ir stogą.", [CONSTR]],
    ["G41", "Mūras", "Siena iš blokelių ar plytų, sujungtų skiediniu ar klijais.", [CONSTR]],
    ["G42", "Sąrama", "Sija virš lango ar durų angos, laikanti virš jos esančią sieną.", [CONSTR]],
    ["G43", "Monolitinis žiedas", "Betoninė juosta sienų viršuje, ant kurios remiasi stogas arba perdanga.", [CONSTR]],
    ["G44", "Perdanga", "Horizontali konstrukcija tarp aukštų arba tarp aukšto ir pastogės.", [CONSTR, DRW]],
    ["G45", "Mūrlotas", "Medinis tašas sienos viršuje, ant kurio remiasi gegnės.", [ROOF]],
    ["G46", "Gegnės", "Nuožulnios sijos, sudarančios stogo karkasą.", [ROOF]],
    ["G47", "Stogo nuolydis", "Stogo šlaito pasvirimo kampas laipsniais; nuo jo priklauso, kokią dangą galima naudoti.", [ROOF]],
    ["G48", "Dvišlaitis stogas", "Stogas su dviem nuožulniais šlaitais, susieinančiais viršuje.", [ROOF]],
    ["G49", "Keturšlaitis stogas", "Stogas su keturiais šlaitais, be trikampių sienų galuose.", [ROOF]],
    ["G50", "Frontonas", "Trikampė sienos dalis po dvišlaičio stogo galu.", [ROOF, FAC, DRW]],
    ["G51", "Karnizas", "Stogo kraštas, išsikišęs už sienos ir saugantis ją nuo lietaus.", [ROOF, FAC, DRW]],
    ["G52", "Kraigas", "Aukščiausia stogo linija, kur susieina šlaitai.", [ROOF]],
    ["G53", "Mansarda", "Gyvenamoji patalpa po nuožulniu stogu.", [PLAN, ROOF]],
    ["G54", "Laiptų pakopa", "Vienas laiptų žingsnis; programa tikrina jo aukštį ir gylį pagal normą.", [STAIRS, NORMS]],
    ["G55", "Turėklas", "Atrama laiptuose, balkone ar prie aukščio skirtumo, sauganti nuo kritimo.", [STAIRS]],
    ["G56", "U vertė", "Kiek šilumos praleidžia 1 m² sienos, stogo ar lango; kuo mažesnė, tuo šilčiau.", [NORMS, ENG, CONSTR]],
    ["G57", "Šilumos tiltelis", "Vieta, pro kurią šiluma išeina greičiau nei pro aplinkinę konstrukciją, pvz., balkono plokštė.", [NORMS, ENG]],
    ["G58", "Ψ (psi) vertė", "Šilumos tiltelio nuostolis vienam jo ilgio metrui.", [NORMS, ENG]],
    ["G59", "Energinio naudingumo klasė", "Raidė nuo G iki A++, rodanti, kiek energijos namas naudoja; nauji namai turi būti A++.", [NORMS, ENG]],
    ["G60", "C1 ir C2", "Du rodikliai, iš kurių nustatoma klasė: A++ reikia C1 < {c1} ir C2 ≤ {c2}.", [NORMS, ENG]],
    ["G61", "Sandarumas n50", "Kiek kartų per valandą pasikeičia namo oras, esant 50 Pa slėgio skirtumui; A++ namui – ne daugiau kaip {n50}.", [NORMS, ENG, BUILD]],
    ["G62", "Rekuperatorius", "Vėdinimo įrenginys, kuris išeinančio oro šiluma pašildo įeinantį šviežią orą.", [ENG, NORMS]],
    ["G63", "Šilumos siurblys", "Įrenginys, šildantis namą lauko oro, žemės ar vandens šiluma.", [ENG, NORMS]],
    ["G64", "Saulės elektrinė", "Stogo moduliai, gaminantys elektrą ir padedantys pasiekti A++ klasę.", [ROOF, NORMS, ENG]],
    ["G65", "Atsinaujinanti energija", "Energija iš saulės, oro ar žemės; A++ namas jos turi naudoti tam tikrą dalį.", [NORMS, ENG]],
    ["G66", "Garo izoliacija", "Plėvelė šiltoje sienos pusėje, sauganti šiltinimą nuo vidaus drėgmės.", [CONSTR]],
    ["G67", "Vėjo izoliacija", "Plėvelė šaltoje sienos pusėje, sauganti šiltinimą nuo vėjo ir lietaus.", [CONSTR]],
    ["G68", "Šildomosios grindys", "Vamzdžiai ar kabeliai grindyse, šildantys patalpą iš apačios.", [ENG]],
    ["G69", "Įvadas", "Vieta, kur į namą įeina vanduo, elektra ar dujos.", [ENG, SITE]],
    ["G70", "Skirstomasis skydas", "Dėžė su automatiniais jungikliais, skirstanti elektrą į grandines.", [ENG]],
    ["G71", "Nuotekos", "Iš namo išleidžiamas panaudotas vanduo.", [ENG]],
    ["G72", "Nuotekų valymo įrenginys", "Sklype įrengiamas įrenginys, valantis nuotekas, kai nėra miesto kanalizacijos.", [SITE, ENG]],
    ["G73", "Kolizija", "Vieta, kur vamzdis ar kabelis netinkamai kerta sieną, siją ar kitą vamzdį.", [ENG, NORMS]],
    ["G74", "Lietaus nuvedimas", "Latakai ir vamzdžiai, nuvedantys stogo vandenį toliau nuo namo.", [ROOF, SITE]],
    ["G75", "Drenažas", "Vamzdžiai aplink pamatus, nuvedantys gruntinį vandenį.", [SITE, CONSTR]],
    ["G76", "Nuogrinda", "Takelis aplink namą, nukreipiantis lietaus vandenį nuo pamatų.", [SITE]],
    ["G77", "Sąmata", "Visų darbų ir medžiagų sąrašas su kiekiais ir kainomis.", [COST]],
    ["G78", "PVM", "Pridėtinės vertės mokestis; visos programos kainos jau su {vat} % PVM.", [COST]],
    ["G79", "Darbo diena (d.d.)", "Diena be savaitgalių ir švenčių; taip skaičiuojama statybos trukmė.", [BUILD]],
    ["G80", "Etapas", "Statybos dalis, pvz., pamatai, stogas ar vidaus apdaila.", [BUILD]],
    ["G81", "Dalinė apdaila", "Namas su sienomis, stogu, langais ir inžinerija, bet be vidaus dangų.", [COST, BUILD]],
    ["G82", "„Iki raktų“", "Visiškai įrengtas namas, kuriame galima iškart gyventi.", [COST, BUILD]],
    ["G83", "Žiemos priemonės", "Šildymas ir uždengimas, leidžiantys betonuoti ar tinkuoti šaltyje už papildomą kainą.", [BUILD]],
    ["G84", "P50 ir P90", "Data ar kaina, kurios su 50 % arba 90 % tikimybe neviršysite.", [BUILD]],
    ["G85", "Autopilotas", "Programos pasiūlymas, kurį galite priimti, pakeisti arba atmesti.", []],
    ["G86", "Statybininko paketas", "Brėžiniai, kiekiai ir paaiškinimai, kuriuos atiduodate statybininkui (PDF, DXF, IFC).", [PDF, DRW]],
  ];
  const fmt = (v, d) => (+v).toLocaleString(N.LOCALE || 'lt-LT', { minimumFractionDigits: d, maximumFractionDigits: d });
  const VALS = () => {
    const E = N.STR_ENERGY || {};
    return { c1: fmt((E.C1 || {})['A++'], 2), c2: fmt((E.C2 || {})['A++'], 2), n50: fmt((E.n50 || {})['A++'], 1), vat: Math.round(N.VAT_RATE * 100) };
  };
  N.GLOSSARY = ROWS.map(([id, term, def, where]) => ({ id, term, def, where }));
  const byId = Object.fromEntries(N.GLOSSARY.map((g) => [g.id, g]));
  const defOf = (g) => t(g.def, VALS());

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const app = () => N.App;
  const vis = (e) => !!e && !e.hidden && !e.closest('[hidden]');
  const extBlocks = (g) => (app() && app().step === 'ext' ? $$(`#pb > [data-extg="${g}"]`) : []);
  const extByHead = (re) => (app() && app().step === 'ext' ? $$('#pb > *').filter((e) => { const h = e.querySelector('h2'); return h && re.test(h.textContent.trim()); }) : []);
  const dlgWith = (sel) => { const d = $('#dlg'); return d && d.open && d.querySelector(sel) ? [$('#dlgf') || d] : []; };
  const selStairs = () => { const a = app(); if (!a || !a.sel || a.sel.kind !== 'item') return false; const o = a.selObj && a.selObj(); return !!(o && N.ITEMS[o.cat] && N.ITEMS[o.cat].stairs); };
  const extTab = (k) => { const a = app(); a.extTab = k; if (a.step !== 'ext') a.setStep('ext'); else a.renderPanel(); };
  const SECTIONS = {
    [SITE]: { find: () => extBlocks('site'), open: () => extTab('site') },
    [LKS]: { find: () => dlgWith('#lks-t'), open: () => { extTab('site'); if (N.Survey && N.Survey.coords) N.Survey.coords(app()); } },
    [ROOF]: { find: () => extBlocks('roof'), open: () => extTab('roof') },
    [FAC]: { find: () => extBlocks('fac'), open: () => extTab('fac') },
    [CONSTR]: { find: () => extByHead(/^(Konstrukcija|Pamatai ir įšalas|Pamatų palyginimas)/), open: () => extTab('fac') },
    [ENG]: { find: () => extBlocks('eng'), open: () => extTab('eng') },
    [PLAN]: { find: () => (app() && app().step === 'plan' && !selStairs() ? [$('#pb')] : []), open: () => { const a = app(); a.setStep('plan'); if (a.sel) a.select(null); } },
    [STAIRS]: { find: () => (app() && app().step === 'plan' && selStairs() ? [$('#pb')] : []),
      open: () => { const a = app(); a.setStep('plan'); const it = a.p.items.find((i) => N.ITEMS[i.cat] && N.ITEMS[i.cat].stairs); if (it) { if (a.level !== it.level) a.setLevel(it.level); a.select({ kind: 'item', id: it.id }); } else a.toast(t('Šiame projekte laiptų nėra – įdėkite juos įrankiu „Laiptai“.')); } },
    [COST]: { find: () => (app() && app().step === 'cost' && !app().normsOpen ? [$('#pb')] : []), open: () => { const a = app(); a.normsOpen = false; a.setStep('cost'); a.renderPanel(); } },
    [NORMS]: { find: () => (app() && app().step === 'cost' && app().normsOpen ? [$('#pb')] : []), open: () => { const a = app(); a.normsOpen = true; if (a.step !== 'cost') a.setStep('cost'); else a.renderPanel(); } },
    [BUILD]: { find: () => (app() && app().step === 'build' ? [$('#pb')] : []), open: () => app().setStep('build') },
    [PDF]: { find: () => dlgWith('#pdf-kind'), open: () => app().pdf() },
    [DRW]: { find: () => { const d = $('#drw'); return d && !d.hidden ? [d] : []; }, open: () => N.DrawingsUI && N.DrawingsUI.open(app()) },
  };

  /* ---------- „?“ ženklai ---------- */
  const css = document.createElement('style');
  css.textContent = `.gq{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;margin:0 0 0 5px;padding:0;border:1px solid currentColor;border-radius:50%;background:none;color:var(--mut,#7a808a);font:600 11px/1 system-ui,sans-serif;cursor:help;vertical-align:middle;flex:none;opacity:.85}
.gq::before{content:"?"}.gq:hover,.gq:focus-visible{color:var(--acc,#ff5a1f);opacity:1;outline:none;box-shadow:0 0 0 2px rgba(255,90,31,.25)}
.gterms{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;margin:10px 0 4px;font-size:12.5px;color:var(--ink2,#4a4f57)}.gterms>b{font-weight:600;color:var(--mut,#7a808a)}.gterms span{display:inline-flex;align-items:center;white-space:nowrap}
#gtip{position:fixed;z-index:10000;max-width:300px;padding:8px 10px;border-radius:8px;background:#1d2026;color:#fff;font-size:13px;line-height:1.4;box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none}#gtip b{display:block;margin-bottom:2px}
#gdlg{width:min(640px,calc(100vw - 24px));max-height:min(80vh,760px);padding:0;border:0;border-radius:16px;overflow:hidden}#gdlg[open]{display:flex;flex-direction:column}#gdlg::backdrop{background:rgba(0,0,0,.35)}
#gdlg .gh{display:flex;gap:10px;align-items:center;padding:14px 16px 10px;border-bottom:1px solid var(--line,#e3e5e8)}#gdlg .gh h2{margin:0;font-size:18px;flex:1}
#gdlg input{width:100%;box-sizing:border-box;padding:9px 12px;font:inherit;border:1px solid var(--line,#d5d8dd);border-radius:10px}
#gdlg .gl{overflow:auto;padding:4px 16px 14px}#gdlg dl{margin:0}#gdlg .gi{padding:9px 0;border-bottom:1px solid var(--line,#eceef1)}#gdlg .gi.hit{background:light-dark(#fff3ec,#2a1d17);border-radius:8px;padding-left:8px}
#gdlg dt{font-weight:600}#gdlg dd{margin:2px 0 0;color:var(--ink2,#4a4f57)}#gdlg .gw{font-size:12px;color:var(--mut,#7a808a);margin-top:3px}#gdlg .gw button{font:inherit;color:var(--acc,#ff5a1f);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}
#gdlg .gn{padding:20px 0;color:var(--mut,#7a808a)}`;
  document.head.appendChild(css);

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const qBtn = (g) => `<button type="button" class="gq" data-g="${g.id}" aria-label="${esc(t('Kas yra „{x}“?', { x: t(g.term) }))}" aria-describedby="gtip"></button>`;
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const RX = Object.fromEntries(N.GLOSSARY.map((g) => [g.id, new RegExp('(^|[^\\p{L}\\d])' + reEsc(g.term.replace(/^„|“$/g, '')) + '(?=$|[^\\p{L}\\d])', 'iu')]));
  const INLINE = 'h2,h3,h4,label,th,summary,dt,legend,.kpi span,.f > span';
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(' ');
  function decorateSection(key, conts) {
    const terms = N.GLOSSARY.filter((g) => g.where.includes(key));
    if (!terms.length) return;
    const done = new Set();
    conts.forEach((c) => {
      $$(INLINE, c).forEach((el) => {
        if (el.closest('button,select,option,.gterms,#mission,textarea')) return;
        const det = el.closest('details:not([open])');
        if (det && !(el.tagName === 'SUMMARY' && el.parentNode === det)) return; // užskleistame bloke nematytų
        const txt = ownText(el);
        if (!txt.trim()) return;
        terms.forEach((g) => {
          if (done.has(g.id) || !RX[g.id].test(txt)) return;
          if (!el.querySelector(`:scope > .gq[data-g="${g.id}"]`)) el.insertAdjacentHTML('beforeend', qBtn(g));
          done.add(g.id);
        });
      });
      $$('.gq[data-g]', c).forEach((b) => done.add(b.dataset.g));
    });
    // pirminė skiltis: kas neprisegta prie antraštės ar užrašo – „Sąvokos“ eilutėje
    const rest = terms.filter((g) => g.where[0] === key && !done.has(g.id));
    if (!rest.length) return;
    const host = conts[0];
    let row = host.querySelector(`:scope > .gterms[data-sec="${CSS.escape(key)}"]`);
    if (!row) {
      row = document.createElement('div'); row.className = 'gterms'; row.dataset.sec = key;
      row.innerHTML = `<b>${esc(t('Sąvokos:'))}</b>`;
      const bar = host.id === 'drw' ? host.querySelector('.drw-hd') : null;
      if (bar) bar.after(row);
      else { const btns = host.id === 'dlgf' ? [...host.children].reverse().find((e) => e.classList.contains('row') && e.querySelector('button[value]')) : null; if (btns) btns.before(row); else host.appendChild(row); }
    }
    rest.forEach((g) => { if (!row.querySelector(`.gq[data-g="${g.id}"]`)) row.insertAdjacentHTML('beforeend', `<span>${esc(t(g.term))}${qBtn(g)}</span>`); });
  }
  let busy = false, queued = false;
  function decorate() {
    queued = false;
    if (busy || !N.App) return;
    busy = true;
    try { for (const k in SECTIONS) { const c = SECTIONS[k].find().filter(Boolean); if (c.length) decorateSection(k, c); } } catch (e) { console.error('glossary', e); }
    busy = false;
  }
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(decorate); } };

  /* ---------- Paaiškinimas (tooltip) ---------- */
  let tip = null, tipFor = null;
  function showTip(b) {
    const g = byId[b.dataset.g];
    if (!g) return;
    if (!tip) { tip = document.createElement('div'); tip.id = 'gtip'; tip.setAttribute('role', 'tooltip'); }
    const host = b.closest('dialog') || document.body; // atvirame modaliniame lange – jo viduje (viršutinis sluoksnis)
    if (tip.parentNode !== host) host.appendChild(tip);
    tip.innerHTML = `<b>${esc(t(g.term))}</b>${esc(defOf(g))}`;
    tip.hidden = false; tipFor = b;
    const r = b.getBoundingClientRect(), w = Math.min(300, innerWidth - 16);
    tip.style.maxWidth = w + 'px';
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = Math.min(innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2)), y = r.bottom + 8;
    if (y + th > innerHeight - 8) y = r.top - th - 8;
    tip.style.left = x + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip(b) { if (tip && (!b || tipFor === b)) { tip.hidden = true; tipFor = null; } }
  document.addEventListener('mouseover', (e) => { const b = e.target.closest && e.target.closest('.gq'); if (b) showTip(b); });
  document.addEventListener('mouseout', (e) => { const b = e.target.closest && e.target.closest('.gq'); if (b && !b.contains(e.relatedTarget)) hideTip(b); });
  document.addEventListener('focusin', (e) => { const b = e.target.closest && e.target.closest('.gq'); if (b) showTip(b); });
  document.addEventListener('focusout', (e) => { const b = e.target.closest && e.target.closest('.gq'); if (b) hideTip(b); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (tip && !tip.hidden) hideTip();
    const d = document.getElementById('gdlg');
    if (d && d.open) { e.preventDefault(); e.stopPropagation(); d.close(); }
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.gq');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.closest('dialog')) { tipFor === b && tip && !tip.hidden ? hideTip(b) : showTip(b); return; } // modaliniame lange – tik paaiškinimas
    hideTip(); openGlossary('', b.dataset.g);
  }, true);

  /* ---------- Žodyno langas su paieška ---------- */
  const matches = (g, q) => { if (!q) return true; const f = fold(q).trim(); return fold(t(g.term)).includes(f) || fold(defOf(g)).includes(f) || fold(g.term).includes(f); };
  function listHTML(q, focusId) {
    const L = N.GLOSSARY.filter((g) => matches(g, q)).sort((a, b) => (fold(a.term) < fold(b.term) ? -1 : 1));
    if (!L.length) return `<p class="gn">${esc(t('Nieko nerasta. Pabandykite trumpesnį žodį.'))}</p>`;
    return `<dl>${L.map((g) => `<div class="gi${g.id === focusId ? ' hit' : ''}" id="gi-${g.id}" data-g="${g.id}"><dt>${esc(t(g.term))}</dt><dd>${esc(defOf(g))}</dd>${g.where.length ? `<div class="gw">${esc(t('Kur rodoma:'))} ${g.where.map((w) => `<button type="button" data-gsec="${esc(w)}">${esc(t(w))}</button>`).join(', ')}</div>` : ''}</div>`).join('')}</dl>`;
  }
  function openGlossary(q = '', focusId = null) {
    let d = $('#gdlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'gdlg'; d.className = 'card'; d.setAttribute('aria-labelledby', 'gdlg-h');
      d.innerHTML = `<div class="gh"><h2 id="gdlg-h"></h2><button type="button" class="btn sm" data-gclose>${esc(t('Uždaryti'))}</button></div><div style="padding:10px 16px 6px"><input type="search" id="gq" autocomplete="off" aria-controls="gl"></div><div class="gl" id="gl" aria-live="polite"></div>`;
      document.body.appendChild(d);
      d.addEventListener('input', (e) => { if (e.target.id === 'gq') $('#gl', d).innerHTML = listHTML(e.target.value); });
      d.addEventListener('click', (e) => {
        if (e.target.closest('[data-gclose]') || e.target === d) return d.close();
        const s = e.target.closest('[data-gsec]');
        if (s && SECTIONS[s.dataset.gsec]) { const g = s.closest('[data-g]').dataset.g; d.close(); SECTIONS[s.dataset.gsec].open(); setTimeout(() => { decorate(); const b = $(`.gq[data-g="${g}"]`); if (b && vis(b)) { b.scrollIntoView({ block: 'center' }); b.focus(); } }, 150); }
      });
    }
    $('#gdlg-h', d).textContent = t('Žodynas') + ' · ' + t('{n} terminai', { n: N.GLOSSARY.length });
    const inp = $('#gq', d);
    inp.placeholder = t('Ieškoti termino, pvz., užstatymo tankis');
    inp.setAttribute('aria-label', t('Ieškoti žodyne'));
    inp.value = q;
    $('#gl', d).innerHTML = listHTML(q, focusId);
    if (!d.open) d.showModal();
    if (focusId) { const it = $('#gi-' + focusId, d); if (it) it.scrollIntoView({ block: 'center' }); }
    inp.focus();
    return d;
  }

  /* ---------- „Pagalba“: žodynas, gidas, spartieji klavišai ---------- */
  function boot() {
    const A = N.App;
    if (!A || !A.help) return setTimeout(boot, 150);
    const help0 = A.help;
    A.help = function () {
      help0.call(this);
      const f = $('#dlgf');
      if (!f || f.querySelector('.ghelp')) return;
      const h = f.querySelector('h2');
      const box = document.createElement('div'); box.className = 'ghelp';
      box.innerHTML = `<h2>${esc(t('Pagalba'))}</h2><div class="row" style="margin-bottom:14px"><button type="button" class="btn pri" data-help="gloss">${esc(t('Žodynas'))}</button><button type="button" class="btn" data-help="guide">${esc(t('Pirmo paleidimo gidas'))}</button></div>`;
      if (h) h.before(box); else f.prepend(box);
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-help]'); if (!b) return;
        $('#dlg').close();
        if (b.dataset.help === 'gloss') openGlossary();
        else if (N.Mission && N.Mission.rerun) N.Mission.rerun();
      });
    };
    const mo = new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && !(n.classList.contains('gq') || n.classList.contains('gterms') || n.id === 'gtip')))) soon(); });
    ['#pb', '#dlgf', 'body'].forEach((s) => { const e = $(s); if (e) mo.observe(e, s === 'body' ? { childList: true } : { childList: true, subtree: true }); });
    // brėžinių langas sukuriamas vėliau
    const drwWait = setInterval(() => { const d = $('#drw'); if (d) { mo.observe(d, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); clearInterval(drwWait); soon(); } }, 1000);
    soon();
  }
  N.Glossary = { SECTIONS, open: openGlossary, decorate, def: defOf, fold, byId, matches };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
