  /* ================= FABLE-B (Aruodo testas, 6): sublokuotas namas – kaimyno tūris prie bendros sienos (app/js/fable-b-sublokuotas.js) =================
     Paprastas tūris (tinkuota dėžė su plokščiu stogu ir parapetu) už bendros sienos: tokio paties aukščio kaip šis namas. Nepažymimas (ne projekto dalis). */
  function buildPartyNeighbors(ctx) {
    const { p, root } = ctx, PT = N.Party;
    if (!PT || !PT.has(p)) return 0;
    let k = 0;
    for (const nb of PT.neighbors(p)) {
      const h = M(nb.h) + 0.45, w = M(nb.len), d = M(nb.depth);
      const cx = nb.a[0] + nb.u[0] * nb.len / 2 + nb.n[0] * (nb.off + nb.depth / 2), cy = nb.a[1] + nb.u[1] * nb.len / 2 + nb.n[1] * (nb.off + nb.depth / 2);
      const g = new T.Group();
      const body = new T.Mesh(new T.BoxGeometry(w, h, d), plain('#d9d6cf', { roughness: 0.92 }));
      body.position.y = TERRAIN_Y + h / 2;
      const cap = new T.Mesh(new T.BoxGeometry(w + 0.06, 0.12, d + 0.06), plain('#4a4d52', { roughness: 0.8 }));
      cap.position.y = TERRAIN_Y + h + 0.06;
      g.add(body, cap);
      g.position.set(M(cx), 0, M(cy));
      g.rotation.y = Math.atan2(-nb.u[1], nb.u[0]);
      g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.userData.disposable = true; } });
      Object.assign(g.userData, { stage: 'landscape', level: 0, part: 'partyNeighbor' });
      root.add(g); k++;
    }
    return k;
  }
