/* Projektų ir piniginės saugojimas: claude.ai paskyra (db), atsarginis – naršyklė. */
(function () {
  const N = (window.N = window.N || {});
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  N.LS = LS;

  N.Store = {
    db: null, uid: null, mode: 'local', ready: false, listeners: [],
    async init() {
      const timeout = (ms) => new Promise((r) => setTimeout(() => r(null), ms));
      try {
        if (window.claude && window.claude.use) {
          const [db, user] = await Promise.all([
            Promise.race([window.claude.use('db'), timeout(15000)]),
            Promise.race([window.claude.use('user'), timeout(15000)]),
          ]);
          if (db && user) {
            const id = await Promise.race([user.id(), timeout(8000)]);
            if (id) { this.db = db; this.uid = id; this.mode = 'cloud'; }
          }
        }
      } catch (e) { console.warn('db nepasiekiama', e); }
      this.ready = true;
      return this.mode;
    },
    col() { return this.db.collection('data/users/' + this.uid); },
    async list() {
      const local = (LS.get('nk-index') || []).map((x) => Object.assign({ where: 'local' }, x));
      if (this.mode !== 'cloud') return local.sort((a, b) => b.updated - a.updated);
      try {
        const snap = await this.col().get();
        const arr = [];
        snap.docs.forEach((d) => {
          const v = d.data();
          if (v.kind === 'project') arr.push({ id: d.id, name: v.name, updated: v.updated, json: v.json, where: 'cloud' });
        });
        // vietiniai, kurių nėra debesyje
        local.forEach((l) => { if (!arr.find((a) => a.id === l.id)) arr.push(l); });
        return arr.sort((a, b) => b.updated - a.updated);
      } catch (e) {
        console.warn(e);
        return local;
      }
    },
    async load(id) {
      if (this.mode === 'cloud') {
        try {
          const s = await this.col().doc(id).get();
          if (s.exists) return N.normalize(JSON.parse(s.data().json));
        } catch (e) { console.warn(e); }
      }
      const l = LS.get('nk-p-' + id);
      return l ? N.normalize(l) : null;
    },
    async save(p) {
      const { _rev, ...clean } = p;
      clean.updated = Date.now();
      p.updated = clean.updated;
      const json = JSON.stringify(clean);
      // vietinė kopija visada
      LS.set('nk-p-' + p.id, clean);
      const idx = (LS.get('nk-index') || []).filter((x) => x.id !== p.id);
      idx.push({ id: p.id, name: p.name, updated: p.updated, json: null });
      LS.set('nk-index', idx);
      LS.set('nk-last', p.id);
      if (this.mode === 'cloud') {
        await this.col().doc(p.id).set({ kind: 'project', name: p.name, updated: p.updated, json });
        return 'cloud';
      }
      return 'local';
    },
    async remove(id) {
      LS.del('nk-p-' + id);
      LS.set('nk-index', (LS.get('nk-index') || []).filter((x) => x.id !== id));
      if (this.mode === 'cloud') { try { await this.col().doc(id).delete(); } catch (e) { console.warn(e); } }
    },
    lastId() { return LS.get('nk-last'); },
    /* Piniginė (tereriai) */
    async wallet() {
      const def = { balance: N.TER.start, spent: 0, created: Date.now() };
      if (this.mode === 'cloud') {
        try {
          const s = await this.col().doc('wallet').get();
          if (s.exists) return Object.assign(def, s.data());
          if (s.metadata && s.metadata.fromCache) return Object.assign(def, LS.get('nk-wallet') || {});
          await this.col().doc('wallet').set(Object.assign({ kind: 'wallet' }, def));
          return def;
        } catch (e) { console.warn(e); }
      }
      return Object.assign(def, LS.get('nk-wallet') || {});
    },
    async setWallet(w) {
      LS.set('nk-wallet', w);
      if (this.mode === 'cloud') { try { await this.col().doc('wallet').set(Object.assign({ kind: 'wallet' }, w)); } catch (e) { console.warn(e); } }
    },
  };
})();
