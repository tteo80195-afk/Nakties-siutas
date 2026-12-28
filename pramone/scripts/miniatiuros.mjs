// Šablonų vaizdai pradiniam ekranui: tikri 3D kadrai → src/sasaja/vaizdai.json (webp). node scripts/miniatiuros.mjs [tipas…]
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { surink } from './surink.mjs';
import { narsykle, puslapis } from './kadrai.mjs';
const S = join(dirname(fileURLToPath(import.meta.url)), '..'), F = join(S, 'src/sasaja/vaizdai.json'), V = JSON.parse(readFileSync(F, 'utf8')), tik = process.argv.slice(2);
const f = join(S, 'dist', `miniatiuros-${process.pid}.html`); await surink({ isvestis: f, suglausti: false });
const b = await narsykle();
const pr = await puslapis(b, { failas: f }), T = await pr.evaluate(() => PRAMONE.tipai()); await pr.close();
const sar = T.filter((t) => t.id !== 'pavyzdys' && (!tik.length || tik.includes(t.id))).flatMap((t) => t.sablonai.map((s) => [t.id, s])); let blogai = 0;
const nauji = {};
const dirba = async () => {
  const p = await puslapis(b, { plotis: 672 + 640, aukstis: 56 + 440, failas: f }); // scena tarp skydelių ≈ 640×440
  for (let x; (x = sar.shift());) {
    try {
      nauji[x.join('/')] = await p.evaluate(async ([t, s]) => { PRAMONE.atidaryk(t, s); const v = PRAMONE.V; v.anim = null; v.kameraPagal('is-lauko', {}, 0); v.kam.position.lerp(v.v.target, 0.1); v.v.update(); v.piesk(true); clearTimeout(v.ramybe); v.grazusKadras();
        const c = document.createElement('canvas'), k = v.r.domElement, w = 560, h = 385; c.width = w; c.height = h; const g = c.getContext('2d'), m = Math.max(w / k.width, h / k.height); g.imageSmoothingQuality = 'high'; g.drawImage(k, (w - k.width * m) / 2, (h - k.height * m) / 2, k.width * m, k.height * m); return c.toDataURL('image/webp', 0.76); }, x);
    } catch (e) { blogai++; console.log(`${x.join('/')}: ${e.message.split('\n')[0]}`); }
  }
  await p.close();
};
await Promise.all([dirba(), dirba(), dirba()]); await b.close(); unlinkSync(f);
Object.assign(V, JSON.parse(readFileSync(F, 'utf8')), nauji); // kitas procesas galėjo įrašyti savo tipus
const yra = new Set(T.flatMap((t) => t.sablonai.map((s) => `${t.id}/${s}`))); for (const k of Object.keys(V)) if (!yra.has(k)) delete V[k];
writeFileSync(F, JSON.stringify(V, Object.keys(V).sort(), 0)); console.log(`${Object.keys(V).length} vaizdų, ${Math.round(JSON.stringify(V).length / 1024)} KB, nepavyko ${blogai}`); process.exitCode = blogai ? 1 : 0;
