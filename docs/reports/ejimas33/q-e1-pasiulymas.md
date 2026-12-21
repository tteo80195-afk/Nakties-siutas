# → Q: E1 matavimas be priklausomybės nuo kadrų dažnio (ĖJIMAS 33)

`tests/kokybe-sprintas.js`, E1 blokas: funkciją `sample` pakeisti šia – figūra varoma fiksuotu žingsniu (1/60 s) tame pačiame
`evaluate`, poza imama kas 3 žingsnius (≈ 30 mėginių per 1,5 s nepriklausomai nuo programinio GPU), kvėpavimas – pirmos 15 s
(`S.still = 0` prieš mėginį; produktas nekeičiamas: `e2-figura.js _figBusy` kvėpavimą piešia tik pirmas 15 s ramybės).
Klavišai – per `w.keys` (kaip `p-figura.js`, `ejimas-busenos.js`), todėl ir spustelėjimas į drobę nereikalingas.

```js
  const sample = async (keys, ms) => {
    const s = await pg.evaluate(([keys, ms]) => {
      const v = N.App.v3, w = v.walk, dt = 1 / 60, out = [];
      v._hold = true; w.keys.clear();
      // laisva kryptis ≥ 3 m (kaip E2) – einama ne į baldą; prieš mėginį 1 s nusistovėjimo (pėdos pristatomos), tada matuojama
      const p = N.App.p, G = N.G, r = p.rooms.filter((x) => x.level === 0 && /living/.test(x.type)).sort((a, b) => G.absArea(b.pts) - G.absArea(a.pts))[0], c = v._collide(...G.centroid(r.pts), 0);
      w.x = c[0]; w.y = c[1]; w.level = 0; w.vx = w.vy = 0; w.path = null;
      for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; if (v._clearPath([w.x, w.y], [w.x + Math.cos(a) * 300, w.y + Math.sin(a) * 300], 0, 30)) { w.yaw = a; w.body = a; break; } }
      for (let i = 0; i < 60; i++) { v._walkStep(dt); const f0 = v._figPre(dt); if (f0) v.scene.remove(f0); }
      keys.forEach((k) => w.keys.add(k));
      if (v._figS) v._figS.still = 0; // kvėpavimas matuojamas pirmas 15 s ramybės
      for (let i = 0; i < Math.round(ms / 1000 / dt); i++) {
        v._walkStep(dt); const f0 = v._figPre(dt); if (f0) v.scene.remove(f0);
        const f = v._fig; if (!f || i % 3) continue;
        const a = []; f.traverse((o) => { if (o !== f) a.push(o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z); });
        out.push(a);
      }
      w.keys.clear(); v._hold = false; v.dirty = true;
      return out;
    }, [keys, ms]);
    if (s.length < 2) return { n: s.length, varc: 0 };
    let tot = 0; for (let j = 0; j < s[0].length; j++) { let mn = Infinity, mx = -Infinity; for (const f of s) { mn = Math.min(mn, f[j]); mx = Math.max(mx, f[j]); } tot += mx - mn; }
    return { n: s.length, varc: +tot.toFixed(4), parts: s[0].length / 6 };
  };
```
Patikrinta su `darbas/ejimas` (vietinė testo kopija, 3 paleidimai): rezultatai – žr. `docs/komanda/ejimas.md`.
