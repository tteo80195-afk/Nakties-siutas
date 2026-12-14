/* ARCHITEKTURA-v2 c dalis, Modulis A (agentas MA). Taisyklių vertintojas: taisyklė – JSON duomenys, ne kodas (be eval).
   Išraiškų kalba (JSON Logic stiliaus): {"var": "a.b"} (su numatytąja reikšme {"var": ["a", 0]}), ==, !=, <, <=, >, >= (3 argumentai – tarp),
   and, or, !, not, if, +, -, *, /, min, max, abs, round, in, some, all, none, count, filter, sum, len, map.
   some / all / none / count / filter / sum / map: [masyvas, išraiška elementui]; elemento laukai pasiekiami tiesiogiai, „$“ – pats elementas,
   „$parent“ – išorinis kontekstas, „params“ – taisyklės parametrai.
   Taisyklė: {id, level: block|warn|auto, scope, title, text, params, when?, each?, assert, msg, fix: {action, label}, assumption, source}.
     each – masyvo išraiška: tikrinama kiekvienam elementui (pažeidimas su el = elementu).
   Lygiai: block – konfigūratorius neleidžia pasirinkti (Rules.allowed = false), warn – leidžia ir rodo su „Pataisyti“,
           auto – pataiso pats (Rules.check su {auto: true}) ir grąžina žurnalo įrašą (log).
   Registrai: Rules.facts[scope](target) → faktai; Rules.fixes[action](target, v) → true, jei pataisyta.
   API: Rules.eval(expr, data); Rules.evaluate(rules, facts) → pažeidimai; Rules.check(scope, target, {auto}) → {facts, violations, log};
        Rules.fix(v, target); Rules.allowed(scope, target) ; Rules.list(scope) ; Rules.byId(id).
   Taisyklių duomenys – N.RULES_DATA (core/rules-data.js, sugeneruota iš data/rules/interior/*.json: node tools/rules-gen.js). */
(function () {
  const N = (window.N = window.N || {});
  const C = (N.Core = N.Core || {});

  const getPath = (data, path) => {
    if (path == null || path === '') return data;
    const parts = String(path).split('.');
    let v = data;
    for (const k of parts) {
      if (v == null) return undefined;
      v = v[k];
    }
    return v;
  };
  const num = (v) => (typeof v === 'boolean' ? +v : +v);
  const truthy = (v) => (Array.isArray(v) ? v.length > 0 : !!v);
  const scopeOf = (el, parent) => {
    const s = el && typeof el === 'object' && !Array.isArray(el) ? Object.assign({}, el) : {};
    s.$ = el; s.$parent = parent; s.params = parent && parent.params;
    return s;
  };
  const arr = (v) => (Array.isArray(v) ? v : []);

  const OPS = {
    var: (a, d) => { const [p, def] = Array.isArray(a) ? a : [a]; const v = getPath(d, ev(p, d)); return v === undefined ? (def === undefined ? null : ev(def, d)) : v; },
    '==': (a, d) => ev(a[0], d) == ev(a[1], d), // eslint-disable-line eqeqeq
    '===': (a, d) => ev(a[0], d) === ev(a[1], d),
    '!=': (a, d) => ev(a[0], d) != ev(a[1], d), // eslint-disable-line eqeqeq
    '!==': (a, d) => ev(a[0], d) !== ev(a[1], d),
    '<': (a, d) => (a.length === 3 ? num(ev(a[0], d)) < num(ev(a[1], d)) && num(ev(a[1], d)) < num(ev(a[2], d)) : num(ev(a[0], d)) < num(ev(a[1], d))),
    '<=': (a, d) => (a.length === 3 ? num(ev(a[0], d)) <= num(ev(a[1], d)) && num(ev(a[1], d)) <= num(ev(a[2], d)) : num(ev(a[0], d)) <= num(ev(a[1], d))),
    '>': (a, d) => num(ev(a[0], d)) > num(ev(a[1], d)),
    '>=': (a, d) => num(ev(a[0], d)) >= num(ev(a[1], d)),
    and: (a, d) => { let v = true; for (const x of a) { v = ev(x, d); if (!truthy(v)) return v; } return v; },
    or: (a, d) => { let v = false; for (const x of a) { v = ev(x, d); if (truthy(v)) return v; } return v; },
    '!': (a, d) => !truthy(ev(Array.isArray(a) ? a[0] : a, d)),
    not: (a, d) => !truthy(ev(Array.isArray(a) ? a[0] : a, d)),
    if: (a, d) => { for (let i = 0; i + 1 < a.length; i += 2) if (truthy(ev(a[i], d))) return ev(a[i + 1], d); return a.length % 2 ? ev(a[a.length - 1], d) : null; },
    '+': (a, d) => a.reduce((s, x) => s + num(ev(x, d)), 0),
    '-': (a, d) => (a.length === 1 ? -num(ev(a[0], d)) : num(ev(a[0], d)) - num(ev(a[1], d))),
    '*': (a, d) => a.reduce((s, x) => s * num(ev(x, d)), 1),
    '/': (a, d) => num(ev(a[0], d)) / num(ev(a[1], d)),
    min: (a, d) => Math.min(...a.map((x) => num(ev(x, d)))),
    max: (a, d) => Math.max(...a.map((x) => num(ev(x, d)))),
    abs: (a, d) => Math.abs(num(ev(Array.isArray(a) ? a[0] : a, d))),
    round: (a, d) => { const v = num(ev(a[0], d)), k = Math.pow(10, a[1] ? num(ev(a[1], d)) : 0); return Math.round(v * k) / k; },
    in: (a, d) => { const x = ev(a[0], d), s = ev(a[1], d); return Array.isArray(s) ? s.includes(x) : typeof s === 'string' ? s.indexOf(x) >= 0 : false; },
    len: (a, d) => { const v = ev(Array.isArray(a) ? a[0] : a, d); return Array.isArray(v) || typeof v === 'string' ? v.length : 0; },
    some: (a, d) => arr(ev(a[0], d)).some((el) => truthy(ev(a[1], scopeOf(el, d)))),
    all: (a, d) => { const L = arr(ev(a[0], d)); return L.length > 0 && L.every((el) => truthy(ev(a[1], scopeOf(el, d)))); },
    none: (a, d) => !arr(ev(a[0], d)).some((el) => truthy(ev(a[1], scopeOf(el, d)))),
    count: (a, d) => arr(ev(a[0], d)).filter((el) => (a.length > 1 ? truthy(ev(a[1], scopeOf(el, d))) : true)).length,
    filter: (a, d) => arr(ev(a[0], d)).filter((el) => truthy(ev(a[1], scopeOf(el, d)))),
    map: (a, d) => arr(ev(a[0], d)).map((el) => ev(a[1], scopeOf(el, d))),
    sum: (a, d) => arr(ev(a[0], d)).reduce((s, el) => s + num(a.length > 1 ? ev(a[1], scopeOf(el, d)) : el), 0),
  };

  /** Išraiškos vertinimas (be eval). Nežinomas operatorius – klaida (taisyklių failų patikra). */
  function ev(x, d) {
    if (Array.isArray(x)) return x.map((y) => ev(y, d));
    if (x === null || typeof x !== 'object') return x;
    const keys = Object.keys(x);
    if (keys.length !== 1) return x; // literalus objektas
    const op = keys[0];
    const f = OPS[op];
    if (!f) throw new Error('Nežinomas taisyklės operatorius: ' + op);
    const a = x[op];
    return f(Array.isArray(a) || op === 'var' ? a : [a], d);
  }

  /** Pranešimo šablonas: {kelias} → reikšmė iš konteksto (skaičiai – 1 ženklas po kablelio, lietuviškai). */
  const fmt = (v) => (typeof v === 'number' ? (Math.round(v * 10) / 10).toString().replace('.', ',') : v == null ? '–' : String(v));
  const fill = (s, d) => String(s || '').replace(/\{([\w.$]+)\}/g, (m, k) => fmt(getPath(d, k)));

  const RULES = () => {
    const D = N.RULES_DATA || {};
    return Object.keys(D).reduce((a, k) => a.concat(D[k] || []), []);
  };
  const list = (scope) => RULES().filter((r) => !scope || r.scope === scope);
  const byId = (id) => RULES().find((r) => r.id === id) || null;

  /** Taisyklių vertinimas faktams: [{id, level, scope, msg, title, fix, el, assumption}] (tik pažeidimai). */
  function evaluate(rules, facts) {
    const out = [];
    for (const r of rules) {
      const d = Object.assign({}, facts, { params: r.params || {} });
      if (r.when && !truthy(ev(r.when, d))) continue;
      const els = r.each ? arr(ev(r.each, d)) : [null];
      els.forEach((el, i) => {
        const dd = el == null ? d : scopeOf(el, d);
        if (truthy(ev(r.assert, dd))) return;
        out.push({ id: r.id, level: r.level, scope: r.scope, title: r.title, msg: fill(r.msg || r.text, dd), fix: r.fix || null, el: el, idx: r.each ? i : null, assumption: !!r.assumption });
      });
    }
    return out;
  }

  const facts = {}, fixes = {};
  /** Patikra: faktai iš registro, pažeidimai; {auto: true} – auto lygio taisyklės pataisomos iškart (žurnalas log). */
  function check(scope, target, opt = {}) {
    const fb = facts[scope];
    if (!fb) return { facts: null, violations: [], log: [] };
    const rules = list(scope);
    let F = fb(target), V = evaluate(rules, F);
    const log = [];
    if (opt.auto) {
      for (let guard = 0; guard < 4; guard++) {
        const a = V.find((v) => v.level === 'auto' && v.fix && fixes[v.fix.action]);
        if (!a) break;
        const ok = !!fixes[a.fix.action](target, a);
        log.push({ rule: a.id, msg: a.msg, fixed: ok, action: a.fix.action, label: a.fix.label, at: Date.now() });
        if (!ok) break;
        F = fb(target); V = evaluate(rules, F);
      }
    }
    return { facts: F, violations: V, log };
  }
  /** „Pataisyti“: taisyklės pataisymo veiksmas. */
  function fix(v, target) {
    const f = v && v.fix && fixes[v.fix.action];
    return f ? !!f(target, v) : false;
  }
  /** Ar būsena leidžiama (nėra block pažeidimų). */
  const allowed = (scope, target) => !check(scope, target).violations.some((v) => v.level === 'block');

  C.Rules = { eval: ev, evaluate, check, fix, allowed, list, byId, facts, fixes, fill, OPS };
})();
