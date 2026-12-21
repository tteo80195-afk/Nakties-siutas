/* Projektų ir piniginės saugojimas: claude.ai paskyra (db), atsarginis – naršyklė. */
(function () {
  const N = (window.N = window.N || {});
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) {
      const val = JSON.stringify(v);
      try { localStorage.setItem(k, val); return true; } catch (e) { /* vieta baigėsi – atlaisvinama žemiau */ }
      // Kokybė (QuotaExceededError peržiūrint ~168 šablonus): išmetamos 3D miniatiūros (jos atsikuria); vartotojo versijų ir projektų neliečiame
      try {
        const keys = Object.keys(localStorage);
        keys.filter((x) => x.startsWith('nk-th3d-')).forEach((x) => localStorage.removeItem(x));
        try { localStorage.setItem(k, val); return true; } catch (e2) { /* dar trūksta */ }
      } catch (e6) { /* localStorage nepasiekiamas */ }
      return false;
    },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* localStorage nepasiekiamas ar pilnas – nuostata neprivaloma, programa dirba su numatytąja */ } },
  };
  N.LS = LS;
  // V2-E3: įkeliant ir saugant projektas migruojamas į schemą 2 (core/migrate.js; idempotentiška, v1 laukai lieka)
  const mig = (p) => (p && N.Core && N.Core.migrate ? N.Core.migrate(p) : p);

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
          if (s.exists) { const p = mig(N.normalize(JSON.parse(s.data().json))); this.base(p.id, p.updated); return p; }
        } catch (e) { console.warn(e); }
      }
      const l = LS.get('nk-p-' + id);
      if (l) this.base(id, l.updated);
      return l ? mig(N.normalize(l)) : null;
    },
    /* Konfliktai: jei kita kortelė ar įrenginys išsaugojo projektą po to, kai šis jį įkėlė ar paskutinį kartą išsaugojo,
       prieš perrašant jų variantas išsaugomas kaip versija (niekas neprarandama), lastConflict – pranešimui. */
    _base: {},
    base(id, updated) { if (id) this._base[id] = updated || 0; },
    async _theirs(id) {
      if (this.mode === 'cloud') {
        try { const s = await this.col().doc(id).get(); if (s.exists) { const d = s.data(); return { updated: d.updated || 0, json: d.json }; } } catch (e) { console.warn(e); }
        return null;
      }
      const l = LS.get('nk-p-' + id);
      return l ? { updated: l.updated || 0, json: JSON.stringify(l) } : null;
    },
    async save(p) {
      // išsaugoma su schema: 2 – migruojama KOPIJA: atidarytas projektas už istorijos ribų nekeičiamas (kitaip kitas commit()
      // įrašytų papildomą atšaukimo žingsnį, pvz. S4 site.objects susietą įrašą naujai lauko zonai – SCN-10)
      const { _rev, ...clean } = mig(JSON.parse(JSON.stringify(p)));
      const known = this._base[p.id];
      if (known != null) {
        const th = await this._theirs(p.id);
        if (th && th.updated > known) {
          try {
            const tp = N.normalize(JSON.parse(th.json));
            tp.id = p.id;
            await this.saveVersion(tp, 'Kitos kortelės ar įrenginio pakeitimai ' + new Date(th.updated).toLocaleTimeString(N.LOCALE || 'lt-LT', { hour: '2-digit', minute: '2-digit' }), false);
          } catch (e) { console.warn(e); }
          this.lastConflict = { id: p.id, theirs: th.updated, mine: known };
        }
      }
      clean.updated = Math.max(Date.now(), (known || 0) + 1);
      p.updated = clean.updated;
      this.base(p.id, clean.updated);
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
    /* Versijų istorija: automatinės kopijos (ne dažniau kaip kas 20 min) ir rankinės su pavadinimu */
    VKEEP: 25,
    vcol(pid) { return this.db.collection('data/users/' + this.uid + '/v/' + pid); },
    async listVersions(pid) {
      if (this.mode === 'cloud') {
        try {
          const snap = await this.vcol(pid).get();
          const arr = [];
          snap.docs.forEach((d) => { const v = d.data(); if (v.kind === 'version') arr.push({ id: d.id, label: v.label, auto: v.auto, at: v.at, area: v.area, json: v.json }); });
          return arr.sort((a, b) => b.at - a.at);
        } catch (e) { console.warn(e); }
      }
      return (LS.get('nk-v-' + pid) || []).slice().sort((a, b) => b.at - a.at);
    },
    async saveVersion(p, label, auto) {
      const { _rev, ...clean } = mig(JSON.parse(JSON.stringify(p))); // kopija – kaip save()
      const at = Date.now();
      const v = { id: p.id + '__v' + at, label: label || '', auto: !!auto, at, area: Math.round((N.estimate ? N.estimate(p).net : 0) * 10) / 10, json: JSON.stringify(clean) };
      this._lastV = this._lastV || {};
      this._lastV[p.id] = at;
      if (this.mode === 'cloud') {
        try {
          await this.vcol(p.id).doc(v.id).set({ kind: 'version', pid: p.id, label: v.label, auto: v.auto, at, area: v.area, json: v.json });
          // seniausios automatinės kopijos išvalomos; rankinės paliekamos
          const all = await this.listVersions(p.id);
          const autos = all.filter((x) => x.auto);
          for (const old of autos.slice(this.VKEEP)) { try { await this.vcol(p.id).doc(old.id).delete(); } catch (e) { /* senų automatinių kopijų valymas neprivalomas – bus pakartotas kitą kartą saugant */ } }
          return v;
        } catch (e) { console.warn(e); }
      }
      const arr = (LS.get('nk-v-' + p.id) || []).concat([v]);
      // vietinėje saugykloje vietos mažai: 8 naujausios
      while (arr.length > 8) { const i = arr.findIndex((x) => x.auto); arr.splice(i >= 0 ? i : 0, 1); }
      if (!LS.set('nk-v-' + p.id, arr)) LS.set('nk-v-' + p.id, arr.slice(-3));
      return v;
    },
    async maybeAutoVersion(p) {
      this._lastV = this._lastV || {};
      const last = this._lastV[p.id];
      if (last && Date.now() - last < 20 * 60 * 1000) return null;
      if (!last) {
        // pirmą kartą per sesiją: tik jei paskutinė kopija senesnė nei 20 min
        const list = await this.listVersions(p.id);
        if (list[0] && Date.now() - list[0].at < 20 * 60 * 1000) { this._lastV[p.id] = list[0].at; return null; }
      }
      return this.saveVersion(p, 'Automatinė kopija', true);
    },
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
