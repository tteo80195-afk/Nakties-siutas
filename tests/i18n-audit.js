#!/usr/bin/env node
/* i18n patikra (CED-34): neišversti raktai ir lietuviški tekstai kode, kurių automatinis vertimas nepasiekia.
   Naudojimas: node tests/i18n-audit.js [kalba=en] [--json]
   Programa verčiama dviem būdais (app/js/i18n.js):
     1) N.t('Tekstas {n}', {n}) – kode;
     2) MutationObserver verčia DOM teksto mazgus, title / placeholder / aria-label, jei VISAS mazgo tekstas yra žodyne.
   Todėl neverčiami lieka:
     A) šablono eilutės `…${x}…`, kurių tekstas suskaldytas kintamaisiais (mazgas niekada nesutaps su raktu);
     B) tekstai, kurie į DOM nepatenka: PDF, DXF, CSV/XLSX, drobės (canvas) ir 3D užrašai, alert/confirm/prompt, document.title, failų vardai;
     C) eilutės, sujungtos su skaičiais per +.
   Skaičiuojama AST (acorn) pagal kiekvieną eilutės literalą su lietuviška raide ar lietuvišku žodžiu. */
const fs = require('fs');
const path = require('path');
let acorn, walk;
try { acorn = require('acorn'); walk = require('acorn-walk'); } catch (e) {
  acorn = require('/opt/node-tools/node_modules/acorn'); walk = require('/opt/node-tools/node_modules/acorn-walk');
}
const ROOT = path.join(__dirname, '..', 'app');
const lang = process.argv.find((a) => /^[a-z]{2}$/.test(a)) || 'en';
const asJson = process.argv.includes('--json');

// žodynas
const dictFile = path.join(ROOT, 'js', 'i18n-' + lang + '.js');
const w = { N: { I18N: {} } };
new Function('window', fs.readFileSync(dictFile, 'utf8'))(w);
const dict = w.N.I18N[lang] || {};

const LT = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]/;
const LTWORD = /\b(ir|ar|su|be|nuo|iki|per|kad|yra|namas|namo|aukštas|langas|durys|stogas|siena|patalpa|kambarys|plotas|kaina|sąmata|Atsisiųsti|Pridėti|Ištrinti|Uždaryti|Taikyti|Atšaukti)\b/;
const isHuman = (s) => s && s.trim().length >= 2 && (LT.test(s) || (LTWORD.test(s) && / /.test(s.trim()))) && !/^[\w.\-/]+$/.test(s.trim());
// failai, kurių tekstai neina per DOM (eksportas)
const EXPORT_FILES = /^(dxf|drawings|pdf-client|xlsx|ifc|glb|export|details|quantities)\.js$/;
const NON_DOM_CALLS = /^(alert|confirm|prompt|fillText|strokeText|text|tx|lt|lt0|cell|row|save|saveBlob|download|addPage|setTitle)$/;

const files = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js') && !f.startsWith('i18n'));
const res = { files: {}, tot: { literals: 0, nt: 0, frag: 0, nondom: 0, dom: 0, translated: 0 } };
const fragSamples = [], nondomSamples = [];

function calleeName(c) {
  if (!c) return '';
  if (c.type === 'Identifier') return c.name;
  if (c.type === 'MemberExpression' && !c.computed) return c.property.name;
  return '';
}
const isNt = (node) => node && node.type === 'CallExpression' && (calleeName(node.callee) === 't' || calleeName(node.callee) === 'tr');

for (const f of files) {
  const src = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true }); } catch (e) { res.files[f] = { error: e.message }; continue; }
  const st = { literals: 0, nt: 0, frag: 0, nondom: 0, dom: 0 };
  walk.ancestor(ast, {
    Literal(node, anc) {
      if (typeof node.value !== 'string') return;
      // 'tekstas ' + kintamasis – mazgas nesutaps su raktu (C)
      const par = anc[anc.length - 2];
      const cat = par && par.type === 'BinaryExpression' && par.operator === '+' && [par.left, par.right].some((x) => x !== node && !(x.type === 'Literal' && typeof x.value === 'string'));
      visit(node, node.value, anc, !!cat && /\S/.test(node.value));
    },
    TemplateLiteral(node, anc) {
      const parts = node.quasis.map((q) => q.value.cooked || '');
      // HTML šablone tekstas tarp žymių yra atskiri mazgai – fragmentas tik tada, kai kintamasis įsiterpia į žmogaus tekstą
      const human = parts.some(isHuman);
      if (!human) return;
      const mixed = node.expressions.length && parts.some((p, i) => {
        if (!isHuman(p)) return false;
        const before = i > 0 && !/>\s*$/.test(p) && !/^\s*</.test(p) && /\S/.test(p.split('<')[0] || '');
        const after = i < parts.length - 1 && !/<[^>]*$/.test(p) && !/>\s*$/.test(p) && /\S$/.test((p.split('>').pop() || ''));
        return before || after;
      });
      visit(node, parts.join('…'), anc, !!mixed);
    },
  });
  function visit(node, text, anc, frag) {
    if (!isHuman(text)) return;
    // praleidžiame raktus objektuose, regex šaltinius, 'use strict' ir pan.
    const parent = anc[anc.length - 2];
    if (parent && parent.type === 'Property' && parent.key === node) return;
    st.literals++;
    if (anc.slice(-4).some(isNt)) { st.nt++; return; }
    const call = [...anc].reverse().find((a) => a.type === 'CallExpression');
    const nonDom = EXPORT_FILES.test(f) || (call && NON_DOM_CALLS.test(calleeName(call.callee)));
    if (frag) { st.frag++; if (fragSamples.length < 400) fragSamples.push([f, text.slice(0, 90)]); }
    else if (nonDom) { st.nondom++; if (nondomSamples.length < 400) nondomSamples.push([f, text.slice(0, 90)]); }
    else {
      st.dom++;
      if (dict[text.replace(/\s+/g, ' ').trim()]) res.tot.translated++;
    }
  }
  res.files[f] = st;
  for (const k in st) res.tot[k] += st[k];
}

// raktai žodyne: iš viso / išversta (tools/i18n-extract.js sąrašas)
const keys = Object.keys(dict);
const extract = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'i18n-extract.js'), lang], { encoding: 'utf8' });
const m = /tekstų:\s*(\d+)\s*išversta:\s*(\d+)/.exec(extract.stderr || '');
res.keys = { extracted: m ? +m[1] : null, translated: m ? +m[2] : keys.length, untranslated: m ? +m[1] - +m[2] : null, share: m ? +m[2] / +m[1] : null };
res.fragSamples = fragSamples; res.nondomSamples = nondomSamples;

if (asJson) { process.stdout.write(JSON.stringify(res, null, 1)); process.exit(0); }
const T = res.tot;
console.log(`I18N (${lang}): raktų ${res.keys.extracted}, išversta ${res.keys.translated} (${(res.keys.share * 100).toFixed(1)} %), neišversta ${res.keys.untranslated}`);
console.log(`Lietuviški literalai kode: ${T.literals} · per N.t: ${T.nt} · DOM (verčiami žodynu): ${T.dom} · suskaldyti kintamaisiais: ${T.frag} · ne DOM (eksportas, canvas, alert): ${T.nondom}`);
const top = Object.entries(res.files).filter(([, s]) => s.frag + s.nondom).sort((a, b) => b[1].frag + b[1].nondom - a[1].frag - a[1].nondom).slice(0, 12);
console.log('Daugiausia neverčiamų: ' + top.map(([f, s]) => `${f} ${s.frag + s.nondom}`).join(', '));
