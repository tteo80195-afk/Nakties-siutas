// Projektas: vienas sklypas, vienas ar keli pastatai. Saugomi tik parametrai ir rankiniai pakeitimai.
import { tipas } from '../tipai/registras.js';
import { numatytieji } from './modelis.js';
export const FORMATAS = 'pramone-projektas', VERSIJA = 1;
let sk = 0;
export const naujasId = (p = 'p') => `${p}${Date.now().toString(36)}${(sk++).toString(36)}`;

export function naujasPastatas(tipoId, sablonoId, pos = [0, 0], kampas = 0) {
  const t = tipas(tipoId);
  if (!t) throw new Error(`Nežinomas tipas „${tipoId}“`);
  const s = t.sablonai.find((x) => x.id === sablonoId);
  return { id: naujasId('b'), tipas: tipoId, sablonas: s?.id || null, pav: s?.pav || t.pav, param: { ...numatytieji(t), ...(s?.param || {}) }, pos, kampas, vartotojo: {} };
}
export function naujasProjektas(tipoId, sablonoId) {
  const b = naujasPastatas(tipoId, sablonoId);
  return { formatas: FORMATAS, v: VERSIJA, id: naujasId('pr'), pav: b.pav, versija: 'paprasta', laikas: 'diena', aplinka: null, pastatai: [b], aktyvus: b.id };
}
export const aktyvus = (p) => p.pastatai.find((b) => b.id === p.aktyvus) || p.pastatai[0];

export const iJson = (p) => JSON.stringify({ ...p, formatas: FORMATAS, v: VERSIJA }, null, 1);
export function isJson(tekstas) {
  let o;
  try { o = JSON.parse(tekstas); } catch { throw new Error('Failas nėra JSON'); }
  if (!o || o.formatas !== FORMATAS || !Array.isArray(o.pastatai) || !o.pastatai.length) throw new Error('Tai ne pramoninių pastatų projektas');
  if (o.v > VERSIJA) throw new Error('Projektas sukurtas naujesne puslapio versija');
  const sk = (v, n = 0) => (Number.isFinite(+v) ? +v : n);
  o.pastatai = o.pastatai.map((b) => {
    if (!tipas(b.tipas)) throw new Error(`Nežinomas pastato tipas „${b.tipas}“`);
    return { ...b, id: String(b.id || naujasId('b')), param: { ...(b.param || {}) }, pos: [sk(b.pos?.[0]), sk(b.pos?.[1])], kampas: sk(b.kampas), vartotojo: b.vartotojo && typeof b.vartotojo === 'object' ? b.vartotojo : {} };
  });
  if (!o.pastatai.some((b) => b.id === o.aktyvus)) o.aktyvus = o.pastatai[0].id;
  o.id = String(o.id || naujasId('pr')); o.pav = String(o.pav || 'Projektas');
  if (o.versija !== 'statybininkams') o.versija = 'paprasta';
  return o;
}

// Saugykla naršyklėje; jei uždrausta – laikoma atmintyje ir apie tai pasakoma
const RAKTAS = 'pramone.projektai.v1';
export function saugykla(ls) {
  let atmintis = {}, veikia = true;
  const skaityk = () => { try { const t = ls.getItem(RAKTAS); return t ? JSON.parse(t) : {}; } catch { veikia = false; return atmintis; } };
  const rasyk = (o) => { atmintis = o; try { ls.setItem(RAKTAS, JSON.stringify(o)); veikia = true; } catch { veikia = false; } return veikia; };
  return {
    get veikia() { return veikia; },
    sarasas: () => Object.values(skaityk()).sort((a, b) => (b.pakeista || 0) - (a.pakeista || 0)),
    gauk: (id) => { const p = skaityk()[id]; return p ? isJson(JSON.stringify(p)) : null; },
    saugok: (p) => rasyk({ ...skaityk(), [p.id]: { ...p, pakeista: Date.now() } }),
    salink: (id) => { const o = { ...skaityk() }; delete o[id]; return rasyk(o); },
  };
}
