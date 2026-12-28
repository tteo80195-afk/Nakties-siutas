// Programos būsena ir du ekranai: pastato pasirinkimas ir redaktorius.
import { visiTipai, tipas } from '../tipai/registras.js';
import { gaukSkydelius } from '../branduolys/registrai.js';
import { sukurkModeli, aukstoRaktas } from '../branduolys/modelis.js';
import { suRiba } from '../branduolys/laikas.js';
import { graziausiVaizdai, pjuvioVieta } from '../branduolys/patalpos.js';
import { isvesk, papildykRadiniais } from '../branduolys/isvesk.js';
import { naujasPastatas, naujasProjektas, aktyvus, iJson, isJson, saugykla } from '../branduolys/projektas.js';
import { istorija } from '../branduolys/istorija.js';
import { Vaizdas, REZIMAI } from '../vaizdas/scena.js';
import { aukstoPav } from '../vaizdas/planas.js';
import { planoLangas } from './planoLangas.js';
import { RUSYS, paskirtiesPav } from './rusys.js';
import { visosAplinkos } from '../vaizdas/registrai.js';
import { dezute } from '../branduolys/geom.js';
import { h, IK, sk, formatas, pranesk, atsisiusk, failoVardas } from './dom.js';
import { parametruSkydelis } from './parametrai.js';
import { santrauka, patikra, isUtil } from './skydeliai.js';
import VAIZDAI from './vaizdai.json';
const VIRSELIS = { ateitis: 'suktas-bokstas', hangaras: 'lektuvu', pirtis: 'termos' }; // kurio šablono vaizdas atstovauja tipui

export function paleisk(app) {
  const url = new URLSearchParams(location.search || location.hash.slice(1));
  let ls = null; try { ls = window.localStorage; } catch { /* uždrausta – bus atmintyje */ }
  const sg = saugykla(ls || { getItem() { throw 0; }, setItem() { throw 0; } });
  let P = null, ist = null, V = null, variklis = null, ui = null, modeliai = new Map();

  // ————— pradinis ekranas —————
  function pradinis(tipoId = null) {
    if (V) { V.atjunk(); V = null; } P = null; ui = null; modeliai.clear();
    const T = visiTipai(), t = tipoId && tipas(tipoId), pav = (tp, sab) => VAIZDAI[`${tp}/${sab}`] || null;
    const foto = (tp, sab, alt) => { const s = pav(tp, sab); return h('span', { class: 'vz' }, s ? h('img', { src: s, alt, loading: 'lazy' }) : null); };
    const pj = sg.sarasas().slice(0, 8);
    app.replaceChildren(h('main', { class: 'pr' },
      h('header', {}, h('div', {}, t ? h('button', { class: 'mg', onclick: () => pradinis(), html: `${IK.atgal}Visi pastatai`, style: 'margin-bottom:14px' }) : null, h('h1', {}, t ? t.pav : 'Pramoniniai pastatai'), h('p', {}, t ? `${(t.aprasymas || '').replace(/[^.]$/, '$&.')} Pasirinkite šabloną – visus matmenis galėsite keisti.` : 'Pasirinkite pastatą. Tada keiskite matmenis, konstrukciją ir fasadą, o planas, kaina ir trukmė persiskaičiuos.')),
        t ? null : h('button', { class: 'mg', onclick: importuok }, 'Atidaryti projekto failą')),
      t ? h('div', { class: 'sabl' }, t.sablonai.map((s) => h('button', { class: 'sab', onclick: () => atidaryk(naujasProjektas(t.id, s.id)) }, foto(t.id, s.id, s.pav), h('b', {}, s.pav), h('small', {}, s.aprasymas || ''))))
        : h('div', { class: 'tipai' }, T.map((x) => h('button', { class: 'tipas', onclick: () => pradinis(x.id) }, foto(x.id, VIRSELIS[x.id] || x.sablonai[0].id, x.pav), h('b', {}, x.pav), h('span', { class: 'ap' }, x.aprasymas || '')))),
      !t && pj.length ? [h('h2', {}, 'Mano projektai'), h('ul', { class: 'pj' }, pj.map((q) => h('li', {}, h('button', { onclick: () => { try { atidaryk(sg.gauk(q.id)); } catch (e) { pranesk(`Projekto atidaryti nepavyko: ${e.message}`); } } }, q.pav, h('small', {}, new Date(q.pakeista).toLocaleString('lt-LT', { dateStyle: 'short', timeStyle: 'short' }))), h('button', { class: 'x', 'aria-label': `Ištrinti projektą ${q.pav}`, onclick: () => { if (confirm(`Ištrinti projektą „${q.pav}“?`)) { sg.salink(q.id); pradinis(); } } }, '×'))))] : null));
    scrollTo(0, 0);
  }
  function importuok() {
    const f = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { try { atidaryk(isJson(await f.files[0].text())); } catch (e) { pranesk(e.message); } } }); f.click();
  }

  // ————— būsena —————
  // Modelis kuriamas ilgiau nei `riba` ms arba sulūžta – lieka ankstesnis pastatas (branduolys/laikas.js).
  let riba = 3000, geras = null; const blogi = new Map(), kodel = (e) => (e.name === 'PerIlgai' ? `Tokio pastato per ${riba / 1000} s apskaičiuoti nepavyko` : 'Tokio pastato sukurti nepavyko');
  const praneskKlaida = (e) => (e.name === 'PerIlgai' ? console.info(e.message) : console.error(e)); // lūžis – tikra klaida, konsolėje ji matoma
  function atidaryk(pr) {
    modeliai.clear(); try { for (const b of pr.pastatai) modelis(b); } catch (e) { praneskKlaida(e); modeliai.clear(); pranesk(`${kodel(e)}. Pasirinkite kitą šabloną.`, 7000); return; }
    P = pr; geras = P; ist = istorija(P); redaktorius();
  }
  function modelis(b) {
    const z = JSON.stringify([b.tipas, b.param, b.vartotojo]); if (blogi.has(z)) throw blogi.get(z); // antrą kartą nebelaukiama
    try { return suRiba(riba, () => kurk(b)); } catch (e) { blogi.set(z, e); throw e; }
  }
  function kurk(b) {
    // kainos lygis geometrijos nekeičia: tik perskaičiuojama išvestis, 3D (x.g) lieka tas pats
    const { kainosLygis, ...vr } = b.vartotojo || {}, r = JSON.stringify([b.tipas, b.param, vr]); let x = modeliai.get(b.id);
    if (x && x.r === r && x.lygis !== kainosLygis) { const m = { ...x.g, vartotojo: b.vartotojo }; x = { ...x, m, lygis: kainosLygis, D: isvesk(m, { patikra: false }), tikrinta: false }; modeliai.set(b.id, x); }
    if (!x || x.r !== r) { const t0 = performance.now(), m = sukurkModeli(b.tipas, b.param, b.vartotojo && Object.keys(b.vartotojo).length ? b.vartotojo : null); x = { r, m, g: m, lygis: kainosLygis, D: isvesk(m, { patikra: false }), ms: performance.now() - t0, tikrinta: false }; modeliai.set(b.id, x); }
    return x;
  }
  let eile = 0, laukia = null;
  function keiskProjekta(fn, zyma = null, { tempia = false } = {}) {
    const kopija = JSON.parse(JSON.stringify(P)); fn(kopija); P = kopija; ist.irasyk(P, zyma);
    if (tempia) { if (!eile) eile = requestAnimationFrame(() => { eile = 0; atnaujink(); }); } else { cancelAnimationFrame(eile); eile = 0; atnaujink(); }
  }
  const keisk = (param, o) => keiskProjekta((p) => Object.assign(aktyvus(p).param, param), `param:${Object.keys(param)}`, o);
  const keiskVartotojo = (fn, zyma) => keiskProjekta((p) => { const b = aktyvus(p); b.vartotojo ||= {}; fn(b.vartotojo); }, zyma);
  function gryzk(kas) { const b = ist[kas](); if (b) { P = b; atnaujink(); } }
  let saugoL = 0;
  function saugok() { clearTimeout(saugoL); saugoL = setTimeout(() => { if (P && !sg.saugok(P) && !saugok.pasakyta) { saugok.pasakyta = true; pranesk('Naršyklė neleidžia saugoti. Projektą išsisaugokite kaip failą (meniu viršuje).', 7000); } }, 500); }

  // ————— redaktorius —————
  function redaktorius() {
    const S = { rodinys: '3d', rez: 'is-lauko', aukstas: null, pjuvis: { vieta: 0.5, asis: 'y' }, zona: null, kSk: 'param', dSk: 'santrauka', puse: 'k', pasirinkta: null };
    const kur3d = h('div', { style: 'position:absolute;inset:0' }), kurPl = h('div', { class: 'pln', hidden: true });
    const st = h('section', { class: 'st', 'aria-label': 'Pastato vaizdas' }, kur3d, kurPl);
    const kT = h('div', { class: 'tab', role: 'tablist' }), dT = h('div', { class: 'tab', role: 'tablist' }), mT = h('div', { class: 'tab mobt', role: 'tablist' }), kS = h('div', { class: 'sk' }), dS = h('div', { class: 'sk' });
    const pavad = h('input', { class: 'pavad', 'aria-label': 'Projekto pavadinimas', onchange: () => keiskProjekta((p) => { p.pav = pavad.value.trim() || 'Projektas'; }) });
    const bA = h('button', { class: 'mg ik', 'aria-label': 'Atšaukti', title: 'Atšaukti (Ctrl+Z)', html: IK.atsaukti, onclick: () => gryzk('atsaukti') }), bG = h('button', { class: 'mg ik', 'aria-label': 'Grąžinti', title: 'Grąžinti (Ctrl+Y)', html: IK.grazinti, onclick: () => gryzk('grazinti') });
    const ver = seg([['paprasta', 'Paprasta'], ['statybininkams', 'Statybininkams']], (v) => keiskProjekta((p) => { p.versija = v; }), 'Versija');
    const men = h('div', { hidden: true }, h('button', { onclick: () => { atsisiusk(`${failoVardas(P.pav)}.json`, iJson(P)); men.hidden = true; } }, 'Išsaugoti į failą (JSON)'), h('button', { onclick: () => { men.hidden = true; importuok(); } }, 'Atidaryti failą'), h('button', { onclick: () => { men.hidden = true; kadroFailas(); } }, 'Išsaugoti vaizdą (PNG)'), h('button', { onclick: () => { men.hidden = true; sg.saugok(P); pradinis(); } }, 'Naujas projektas'));
    const root = h('div', { class: 'rd', 'data-puse': 'k' },
      h('header', { class: 'vir' }, h('button', { class: 'mg grz', html: `${IK.atgal}<span class="txt">Pastatai</span>`, 'aria-label': 'Grįžti į pastatų sąrašą', onclick: () => { sg.saugok(P); pradinis(); } }), pavad, bA, bG, h('span', { class: 'tarp' }), ver.el, h('div', { class: 'men' }, h('button', { class: 'mg ik', 'aria-label': 'Projekto meniu', 'aria-haspopup': 'true', html: IK.meniu, onclick: (e) => { e.stopPropagation(); men.hidden = !men.hidden; } }), men)),
      h('aside', { class: 'kr' }, kT, kS), st, h('aside', { class: 'ds' }, dT, dS), mT);
    root.addEventListener('click', (e) => { if (!men.contains(e.target)) men.hidden = true; });
    app.replaceChildren(root);
    if (matchMedia('(max-width:860px)').matches) men.prepend(pavad);

    const rodinys = seg([['3d', '3D'], ['planas', 'Planas']], (v) => { S.rodinys = v; atnaujinkVaizda(true); }, 'Rodinys');
    const laikas = h('button', { class: 'mg ik', onclick: () => keiskProjekta((p) => { p.laikas = p.laikas === 'vakaras' ? 'diena' : 'vakaras'; }) });
    const rezS = seg(REZIMAI.map((r) => [r.id, r.pav]), (v) => { S.rez = v; if (v === 'vidus' && !S.zona && !S.rinkoAuksta) gerPatalpa(); if (v === 'aukstas' || v === 'vidus') S.aukstas ??= pirmas(); atnaujinkVaizda(true); }, 'Vaizdo režimas');
    const valdikliai = h('div', { class: 'kort', hidden: true }), info = h('div', { class: 'zin', hidden: true });
    // telefone kaina matoma visada, ne tik „Santraukoje“
    const kainaZ = h('button', { class: 'knk', 'aria-label': 'Rodyti kainą', onclick: () => { S.dSk = P.pastatai.length > 1 ? 'santrauka' : 'kaina'; S.puse = 'd'; skydeliuAtn(); } });
    // telefone „Viduje“ valdikliai suskleisti į vieną mygtuką, kad matytųsi patalpa
    const skl = h('button', { class: 'skl', onclick: () => { root.classList.toggle('atv'); atnaujinkVaizda(); } });
    const eit = h('div', { class: 'eit', hidden: true }, [['pr', '↑', 'Pirmyn'], ['ka', '←', 'Kairėn'], ['at', '↓', 'Atgal'], ['de', '→', 'Dešinėn']].map(([k, t, a]) => h('button', { 'aria-label': a, onpointerdown: () => V?.eik(k, true), onpointerup: () => V?.eik(k, false), onpointerleave: () => V?.eik(k, false), onpointercancel: () => V?.eik(k, false) }, t)));
    st.append(h('div', { class: 'plk vk' }, rodinys.el, kainaZ, h('div', { style: 'display:flex;gap:8px' }, h('button', { class: 'mg ik', 'aria-label': 'Rodyti visą pastatą', title: 'Rodyti visą', html: IK.taikinys, onclick: () => V?.kameraPagal(S.rez, V.param) }), laikas)), h('div', { class: 'plk ap' }, skl, valdikliai, rezS.el), eit, info);

    try { V?.atjunk(); if (variklis) (V = variklis).perkelk(kur3d); else V = variklis = new Vaizdas(kur3d, { saugotiKadra: url.has('kadrai'), pakopomis: !url.has('kadrai') || url.has('pakopos') }); } catch (e) { kur3d.append(h('p', { style: 'padding:30vh 24px;text-align:center' }, 'Šis įrenginys neleidžia rodyti 3D vaizdo. Planas, parametrai ir kaina veikia toliau.')); console.warn(e); V = null; S.rodinys = 'planas'; }
    V?.klausosi.push((x) => {
      if (!x) { S.pasirinkta = null; V.pazymek(null); info.hidden = true; return; }
      if (x.pastatas !== P.aktyvus) { keiskProjekta((p) => { p.aktyvus = x.pastatas; }); return; }
      const e = x.elementas; if (!e || !e.id || x.sluoksnis === 'fasadas' || x.sluoksnis === 'stogas') { info.hidden = true; V.pazymek(null); return; }
      S.pasirinkta = e.id; V.pazymek([e.id]); info.replaceChildren(h('b', {}, e.pav || RUSYS[e.rusis] || e.rusis || e.paskirtis), h('small', {}, [e.profilis, e.medz, e.dydis && !e.profilis && e.dydis.map((q) => sk(q, 2)).join(' × ') + ' m', e.storis && `storis ${sk(e.storis * 1000)} mm`, e.kartoti && `${e.kartoti.length} vnt.`].filter(Boolean).join(' · '))); info.hidden = false;
      for (const s of ui.skydai) s.pasirink?.(e.id);
    });
    const pirmas = () => { const m = modelis(aktyvus(P)).m; return (m.aukstai.find((a) => a.nr === 1) || m.aukstai.find((a) => a.nr >= 0) || m.aukstai[0]).id; };
    // „Viduje“ atsidaro didžiausioje įrengtoje patalpoje, kol vartotojas pats nepasirinko aukšto
    const vzK = new WeakMap(), vaizdai = (m) => { let v = vzK.get(m); if (!v) vzK.set(m, (v = graziausiVaizdai(m))); return v; };
    const gerPatalpa = () => { const m = modelis(aktyvus(P)).m, z = vaizdai(m)[0]; if (z) { S.aukstas = aukstoRaktas(m, z.aukstas).id; S.zona = z.zona; } };
    const k = () => { const b = aktyvus(P), x = modelis(b); return { modelis: x.m, D: x.D, visi: P.pastatai.map((q) => ({ id: q.id, pav: q.pav, ...(({ m, D }) => ({ modelis: m, D }))(modelis(q)) })), projektas: P, pastatas: b, statybininkams: P.versija === 'statybininkams', keisk, keiskProjekta, keiskVartotojo, rodyk, formatas, h }; };
    function rodyk({ vaizdas, aukstas, zona, elementai } = {}) { S.rodinys = vaizdas === 'planas' ? 'planas' : '3d'; if (vaizdas && vaizdas !== 'planas') S.rez = vaizdas; if (aukstas != null) { S.aukstas = aukstas; S.zona = null; S.rinkoAuksta = true; } if (zona) S.zona = zona; else if (vaizdas === 'vidus' && !S.zona && !S.rinkoAuksta) gerPatalpa(); S.pazymeti = elementai || null; atnaujinkVaizda(!!vaizdas); }

    const pl = planoLangas(kurPl, { gauk: () => { const b = aktyvus(P); return { modelis: modelis(b).m, pastatas: b, aukstas: S.aukstas, pazymeti: S.pazymeti }; }, rasyk: (fn) => keiskVartotojo(fn), pasirinkta: (b) => { S.pazymeti = b ? [b.id] : null; pl.piesk(); } });
    // skydeliai
    const kairej = [{ id: 'param', pav: 'Parametrai', piesk: param }, { id: 'sablonai', pav: 'Šablonai', piesk: sablonai }, { id: 'sklypas', pav: 'Sklypas', piesk: sklypas }];
    function desinej() { const st_ = P.versija === 'statybininkams'; return [{ id: 'santrauka', pav: 'Santrauka', piesk: santrauka }, ...gaukSkydelius().filter((s) => s.versija !== 'statybininkams' || st_), { id: 'patikra', pav: 'Patikra', piesk: patikra }]; }
    const gyvi = {}; // id → { el, atnaujink, r }
    function piesSkydeli(kas, kur, sar, id) {
      const s = sar.find((q) => q.id === id) || sar[0]; let g = gyvi[kas];
      if (!g || g.id !== s.id || g.tipas !== aktyvus(P).tipas || g.versija !== P.versija) { const el = h('div', {}); kur.replaceChildren(el); kur.scrollTop = 0; g = gyvi[kas] = { id: s.id, tipas: aktyvus(P).tipas, versija: P.versija, el }; try { g.at = s.piesk(el, k()); } catch (e) { klaida(el, s, e); } if (typeof g.at !== 'function') g.per = s; else return; return; }
      try { if (typeof g.at === 'function') g.at(k()); else { const y = kur.scrollTop; g.el.replaceChildren(); g.at = s.piesk(g.el, k()); kur.scrollTop = y; } } catch (e) { klaida(g.el, s, e); }
    }
    const klaida = (el, s, e) => { console.error(`Skydelis „${s.pav}“:`, e); el.replaceChildren(h('p', {}, `Skilties „${s.pav}“ parodyti nepavyko: ${e.message}`)); };
    function skirtukai() {
      const d = desinej(), mk = (sar, akt, fn) => sar.map((s) => h('button', { role: 'tab', 'aria-selected': String(s.id === akt), onclick: () => fn(s.id) }, s.pav));
      if (!d.some((s) => s.id === S.dSk)) S.dSk = 'santrauka';
      const eK = (id) => { S.kSk = id; S.puse = 'k'; skydeliuAtn(); }, eD = (id) => { S.dSk = id; S.puse = 'd'; skydeliuAtn(); };
      kT.replaceChildren(...mk(kairej, S.kSk, eK)); dT.replaceChildren(...mk(d, S.dSk, eD));
      const x = mT.scrollLeft; mT.replaceChildren(...mk(kairej, S.puse === 'k' ? S.kSk : '', eK), ...mk(d, S.puse === 'd' ? S.dSk : '', eD)); mT.scrollLeft = x; mT.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      root.dataset.puse = S.puse;
    }
    function skydeliuAtn() { skirtukai(); piesSkydeli('k', kS, kairej, S.kSk); piesSkydeli('d', dS, desinej(), S.dSk); }

    function param(el, c) { const pst = h('div', {}), pr = h('div', {}); el.append(pst, pr); const sp = parametruSkydelis(pr, { tipas: tipas(c.pastatas.tipas), keisk }); const at = (x) => { pst.replaceChildren(...(P.pastatai.length > 1 ? [pastatuSar(false)] : [])); sp.atnaujink(x.pastatas.param, x.statybininkams, x.modelis.pataisyta); }; at(c); return at; }
    function pastatuSar(salinti) {
      return h('div', { class: 'pst' }, P.pastatai.map((b) => h('div', { class: 'p' }, h('button', { class: 'mg', 'aria-pressed': String(b.id === P.aktyvus), onclick: () => keiskProjekta((p) => { p.aktyvus = b.id; }) }, b.pav), salinti && P.pastatai.length > 1 ? h('button', { class: 'mg ik', 'aria-label': `Pašalinti pastatą ${b.pav}`, html: IK.x, onclick: () => keiskProjekta((p) => { p.pastatai = p.pastatai.filter((q) => q.id !== b.id); if (p.aktyvus === b.id) p.aktyvus = p.pastatai[0].id; }) }) : null)));
    }
    function sablonai(el, c) {
      const t = tipas(c.pastatas.tipas); el.append(h('div', { class: 'sabl', style: 'grid-template-columns:1fr 1fr;gap:14px 12px' }, t.sablonai.map((s) => h('button', { class: 'sab', 'aria-current': String(c.pastatas.sablonas === s.id), onclick: () => { keiskProjekta((p) => { const b = aktyvus(p), n = naujasPastatas(b.tipas, s.id, b.pos, b.kampas); if (p.pav === b.pav) p.pav = n.pav; Object.assign(b, n, { id: b.id }); }); S.aukstas = null; atnaujinkVaizda(true); } }, h('span', { class: 'vz' }, VAIZDAI[`${t.id}/${s.id}`] ? h('img', { src: VAIZDAI[`${t.id}/${s.id}`], alt: '', loading: 'lazy' }) : null), h('b', {}, s.pav), h('small', {}, s.aprasymas || '')))));
    }
    function sklypas(el, c) {
      const b = c.pastatas, lk = (pav, v, min, max, z, vnt, fn) => { const n = h('input', { type: 'number', value: v, min, max, step: z, 'aria-label': pav, onchange: () => { const q = parseFloat(n.value); if (Number.isFinite(q)) keiskProjekta((p) => fn(aktyvus(p), Math.max(min, Math.min(max, q))), `sklypas:${pav}`); } }); return h('div', { class: 'lk' }, h('div', { class: 'e' }, h('span', {}, pav), h('span', { class: 'sv' }, n, vnt))); };
      el.append(h('h3', {}, 'Pastatai sklype'), pastatuSar(true), h('button', { class: 'mg', html: `${IK.plius}Pridėti pastatą`, onclick: pridekLanga }),
        h('h3', {}, 'Vieta sklype'), h('div', { style: 'display:grid;gap:8px' }, lk('Į rytus', b.pos[0], -500, 500, 1, 'm', (q, v) => { q.pos = [v, q.pos[1]]; }), lk('Į pietus', b.pos[1], -500, 500, 1, 'm', (q, v) => { q.pos = [q.pos[0], v]; }), lk('Pasukimas', b.kampas, -180, 180, 5, '°', (q, v) => { q.kampas = v; })));
      const sus = susikerta(); if (sus) el.append(h('p', { style: 'color:var(--kl)' }, sus));
      const ap = visosAplinkos(); if (ap.length) { const s = h('select', { 'aria-label': 'Aplinka', style: 'width:100%', onchange: () => keiskProjekta((p) => { p.aplinka = s.value || null; }) }, h('option', { value: '' }, 'Pagal pastatą'), h('option', { value: 'paprasta' }, 'Paprastas sklypas'), ap.map((a) => h('option', { value: a.id }, a.pav || a.id))); s.value = P.aplinka || ''; el.append(h('h3', {}, 'Aplinka'), h('div', { class: 'lk' }, s)); }
    }
    const plotKont = (b) => { const d = modelis(b).m.aukstai.reduce((r, a) => { const q = dezute(a.kontura); return { x0: Math.min(r.x0, q.x0), y0: Math.min(r.y0, q.y0), x1: Math.max(r.x1, q.x1), y1: Math.max(r.y1, q.y1) }; }, { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }); return isUtil.stac(d, b); };
    function susikerta() { for (let i = 0; i < P.pastatai.length; i++) for (let j = i + 1; j < P.pastatai.length; j++) if (isUtil.kertasi(plotKont(P.pastatai[i]), plotKont(P.pastatai[j])) > 0.5) return `„${P.pastatai[i].pav}“ ir „${P.pastatai[j].pav}“ užlipa vienas ant kito. Pakeiskite vietą.`; return null; }
    function pridekLanga() {
      const d = h('dialog', { onclose: () => d.remove() }), pild = (t) => d.replaceChildren(h('header', {}, h('h2', {}, t ? t.pav : 'Koks pastatas?'), h('button', { class: 'mg ik', 'aria-label': 'Uždaryti', html: IK.x, onclick: () => d.close() })), h('div', { class: 'sabl' }, (t ? t.sablonai : visiTipai()).map((s) => { const r = t ? `${t.id}/${s.id}` : `${s.id}/${s.sablonai[0].id}`; return h('button', { class: 'sab', onclick: () => { if (!t) return pild(s); d.close(); keiskProjekta((p) => { const n = naujasPastatas(t.id, s.id); let x = -1e9; for (const q of p.pastatai) x = Math.max(x, ...plotKont(q).map((w) => w[0])); p.pastatai.push(n); const w = plotKont(n); n.pos = [Math.ceil(x + 14 - Math.min(...w.map((e) => e[0]))), 0]; p.aktyvus = n.id; }); atnaujinkVaizda(true); } }, h('span', { class: 'vz' }, VAIZDAI[r] ? h('img', { src: VAIZDAI[r], alt: '' }) : null), h('b', {}, s.pav), h('small', {}, s.aprasymas || '')); })));
      pild(null); document.body.append(d); d.showModal();
    }

    function aplinkosId() { const v = visosAplinkos().map((a) => a.id), t = tipas(aktyvus(P).tipas), n = t.aplinka || { bokstas: 'miestas', hangaras: 'pramone', parkingas: 'miestas' }[t.id] || 'parkas'; return P.aplinka || (v.includes(n) ? n : v.find((q) => q !== 'dangus') || null); }
    // vaizdas
    function atnaujinkVaizda(kamera = false) {
      const b = aktyvus(P), x = modelis(b), m = x.m, a3 = S.rodinys === '3d' && V; if (!m.aukstai.some((a) => a.id === S.aukstas)) S.aukstas = null;
      const kas = `${b.id}/${b.sablonas}`; if (S.kas !== kas) { const buvo = S.kas; S.kas = kas; S.pjuvis = { asis: 'y', vieta: pjuvioVieta(m, 'y') }; if (S.rez === 'pjuvis') valdikliai.replaceChildren(); if (buvo) { S.zona = null; S.rinkoAuksta = false; if (S.rez === 'vidus') gerPatalpa(); } }
      kur3d.hidden = !a3; kurPl.hidden = !!a3; rodinys.rasyk(S.rodinys); rezS.rasyk(S.rez); root.classList.toggle('auksta', !a3 || S.rez === 'vidus'); rezS.el.hidden = !a3; eit.hidden = !(a3 && S.rez === 'vidus');
      skl.hidden = !(a3 && S.rez === 'vidus'); if (!skl.hidden) { const at = root.classList.contains('atv'), z = m.zonos.find((q) => q.id === S.zona); skl.textContent = at ? 'Suskleisti ▾' : `${z?.pav || (z && paskirtiesPav(z.paskirtis)) || 'Patalpa'} ▴`; skl.setAttribute('aria-expanded', String(at)); skl.setAttribute('aria-label', at ? 'Suskleisti ėjimo valdiklius' : 'Keisti patalpą, aukštą arba eiti'); }
      if (a3) { if (V.laikas !== P.laikas) V.nustatykLaika(P.laikas); V.aplinka = aplinkosId(); const t0 = performance.now(); V.nustatyk(P.pastatai.map((q) => ({ id: q.id, modelis: modelis(q).g, pos: q.pos, kampas: q.kampas })), b.id); x.ms3d = performance.now() - t0; V.rezimas(S.rez, S.rez === 'pjuvis' ? S.pjuvis : { aukstas: S.aukstas, zona: S.zona }, kamera); if (!kamera && x.kadruota !== x.g) V.perkadruok(); x.kadruota = x.g; if (S.rez === 'vidus' && V.zonaId) S.zona = V.zonaId; V.pazymek(S.pazymeti || (S.pasirinkta ? [S.pasirinkta] : null)); }
      laikas.innerHTML = P.laikas === 'vakaras' ? IK.saule : IK.menulis; laikas.setAttribute('aria-label', P.laikas === 'vakaras' ? 'Rodyti dieną' : 'Rodyti vakarą'); laikas.title = laikas.getAttribute('aria-label');
      const auk = !a3 || S.rez === 'aukstas' || S.rez === 'vidus'; if (auk) S.aukstas ??= pirmas(); valdikliai.hidden = !(auk || S.rez === 'pjuvis');
      if (auk) {
        const e = m.aukstai.slice().sort((p, q) => p.nr - q.nr), i = e.findIndex((q) => q.id === S.aukstas), eik = (j) => { S.aukstas = e[Math.max(0, Math.min(e.length - 1, j))].id; S.zona = null; S.rinkoAuksta = true; atnaujinkVaizda(S.rez === 'vidus' || S.rez === 'aukstas'); };
        const s = h('select', { 'aria-label': 'Aukštas', onchange: () => eik(s.selectedIndex) }, e.map((q) => h('option', {}, `${aukstoPav(q)}${q.paskirtis ? ` – ${paskirtiesPav(q.paskirtis).toLowerCase()}` : ''}`))); s.selectedIndex = i;
        const zz = a3 && S.rez === 'vidus' ? m.zonos.filter((z) => (z.aukstas === S.aukstas || z.aukstas === e[i].nr) && !z.lauke) : [], vz = zz.length && vaizdai(m).length > 1 ? vaizdai(m) : [], zs = zz.length ? h('select', { 'aria-label': 'Patalpa', onchange: () => { const q = vz[zs.selectedIndex] || { zona: zz[zs.selectedIndex - vz.length].id }; if (q.aukstas != null) { S.aukstas = aukstoRaktas(m, q.aukstas).id; S.rinkoAuksta = true; } S.zona = q.zona; atnaujinkVaizda(true); } }, vz.length ? h('optgroup', { label: 'Gražiausi vaizdai' }, vz.map((q) => { const f = aukstoRaktas(m, q.aukstas); return h('option', {}, `${q.pav || paskirtiesPav(q.paskirtis)}${e.length > 1 && f ? ` – ${aukstoPav(f)}` : ''}`); })) : null, h('optgroup', { label: `Patalpos: ${aukstoPav(e[i])}` }, zz.map((z) => h('option', {}, z.pav || paskirtiesPav(z.paskirtis))))) : null; if (zs) zs.selectedIndex = vz.length + Math.max(0, zz.findIndex((z) => z.id === S.zona));
        valdikliai.replaceChildren(h('button', { class: 'mg ik', 'aria-label': 'Žemesnis aukštas', html: IK.minus, disabled: i <= 0, onclick: () => eik(i - 1) }), s, h('button', { class: 'mg ik', 'aria-label': 'Aukštesnis aukštas', html: IK.plius, disabled: i >= e.length - 1, onclick: () => eik(i + 1) }), ...(zs ? [zs] : []));
      } else if (S.rez === 'pjuvis' && !valdikliai.querySelector('input[type=range]')) {
        const r = h('input', { type: 'range', min: 2, max: 98, value: S.pjuvis.vieta * 100, 'aria-label': 'Pjūvio vieta', oninput: () => { S.pjuvis = { ...S.pjuvis, vieta: r.value / 100 }; r.style.setProperty('--p', `${r.value}%`); V.rezimas('pjuvis', S.pjuvis, false); } });
        r.style.setProperty('--p', `${S.pjuvis.vieta * 100}%`); valdikliai.replaceChildren(h('button', { class: 'mg', onclick: () => { const asis = S.pjuvis.asis === 'x' ? 'y' : 'x'; S.pjuvis = { asis, vieta: pjuvioVieta(modelis(aktyvus(P)).m, asis) }; r.value = S.pjuvis.vieta * 100; r.style.setProperty('--p', `${r.value}%`); V.rezimas('pjuvis', S.pjuvis); } }, 'Pasukti'), r);
      }
      if (!a3) pl.piesk();
    }
    ui = {
      S, k, skydai: gaukSkydelius(), atnaujink(kamera) {
        if (document.activeElement !== pavad) pavad.value = P.pav; bA.disabled = !ist.galiAtsaukti; bG.disabled = !ist.galiGrazinti; ver.rasyk(P.versija); root.classList.toggle('sb', P.versija === 'statybininkams');
        atnaujinkVaizda(kamera); skydeliuAtn();
        const ks = P.pastatai.map((q) => modelis(q).D.kaina?.suma); kainaZ.hidden = ks.some((q) => q == null); kainaZ.replaceChildren(h('b', {}, formatas.eurT(ks.reduce((a, b) => a + Math.round(b / 1000) * 1000, 0))), h('span', {}, 'su PVM'));
      }, skydeliuAtn, rodyk,
    };
    atnaujink('iskart');
  }
  function atnaujink(kamera = false) {
    if (!ui) return;
    try { for (const b of P.pastatai) modelis(b); geras = P; } catch (e) { if (!geras || geras === P) throw e; praneskKlaida(e); P = geras; ist.atmesk(P); pranesk(`${kodel(e)}, todėl liko ankstesnis. Pabandykite kitą reikšmę.`, 7000); }
    ui.atnaujink(kamera); saugok();
    clearTimeout(laukia); laukia = setTimeout(tikrinkVisus, 350);
  }
  function tikrinkVisus() { // sunkesnė patikra – kai žmogus nustoja tempti
    if (!P) return; let nauja = false;
    for (const b of P.pastatai) { const x = modelis(b); if (!x.tikrinta) { papildykRadiniais(x.m, x.D); x.tikrinta = true; nauja = true; } } if (nauja) ui.skydeliuAtn();
  }
  function kadroFailas() { if (!V) return pranesk('3D vaizdo nėra'); V.visasKadras(); V.r.domElement.toBlob((b) => atsisiusk(`${failoVardas(P.pav)}.png`, b)); }

  addEventListener('keydown', (e) => {
    if (!P || !(e.ctrlKey || e.metaKey) || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    const z = e.key.toLowerCase(); if (z === 'z' && !e.shiftKey) { gryzk('atsaukti'); e.preventDefault(); } else if (z === 'y' || (z === 'z' && e.shiftKey)) { gryzk('grazinti'); e.preventDefault(); }
  });
  addEventListener('pagehide', () => P && sg.saugok(P));
  function seg(v, fn, pav) { const b = v.map(([id, t]) => h('button', { onclick: () => fn(id) }, t)), el = h('div', { class: 'seg', role: 'group', 'aria-label': pav }, b); return { el, rasyk: (id) => b.forEach((x, i) => { const y = v[i][0] === id; if (y && x.getAttribute('aria-pressed') !== 'true' && el.scrollWidth > el.clientWidth) x.scrollIntoView({ block: 'nearest', inline: 'center' }); x.setAttribute('aria-pressed', String(y)); }) }; }

  // bandymams ir kadrams
  window.PRAMONE = {
    tipai: () => visiTipai({ suPavyzdziu: true }).map((t) => ({ id: t.id, pav: t.pav, sablonai: t.sablonai.map((s) => s.id) })),
    laikoRiba: (ms) => { riba = ms; }, // saugiklio testui
    bePiesimo: () => { Vaizdas.prototype.kadras = () => {}; }, // tik išdėstymo testams
    atidaryk: (t, s, o = {}) => { const p = naujasProjektas(t, s); Object.assign(p.pastatai[0].param, o.param || {}); if (o.laikas) p.laikas = o.laikas; if (o.versija) p.versija = o.versija; if (o.aplinka) p.aplinka = o.aplinka; atidaryk(p); return window.PRAMONE.matavimai(); },
    rodyk: (o) => { ui.rodyk(o); if (V?.anim) { V.anim.ms = 0; } V?.piesk(true); }, keisk: (p) => { const t = performance.now(); keisk(p); V?.piesk(true); return performance.now() - t; },
    matavimai: () => { const x = modelis(aktyvus(P)); return { ms: x.ms, ms3d: x.ms3d, ...(V ? V.info() : {}), elementu: x.m.elementai.length }; },
    get projektas() { return P; }, get modelis() { return modelis(aktyvus(P)).m; }, get D() { tikrinkVisus(); return modelis(aktyvus(P)).D; }, get V() { return V; }, pradinis,
  };
  const t0 = url.get('tipas'); if (t0 && tipas(t0)) atidaryk(naujasProjektas(t0, url.get('sablonas') || tipas(t0).sablonai[0].id)); else pradinis();
}
