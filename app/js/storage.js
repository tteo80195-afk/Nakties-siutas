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
    /* FABLE-A (krovimas paskelbtame artefakte): kiekvienas kreipinys į paskyros saugyklą – atskira lėta užklausa (db/call), o visos
       kolekcijos skaitymas parsiunčia visų projektų JSON. Todėl: (1) starto metu kolekcija skaitoma VIENĄ kartą (_boot) – iš jos
       ir piniginė, ir paskutinis projektas, ir „Mano projektai“; (2) projektų sąrašas laikomas atmintyje (_listC) ir po save / remove
       atnaujinamas vietoje – pradžios ekrano perpiešimai (žymos, filtrai) į saugyklą nebesikreipia; peek() – sinchroniškai. */
    _boot: null, _bootAt: 0, _listC: null, _listAt: 0, _listP: null,
    _snap() { // visos kolekcijos skaitymas; ką tik (< 20 s) skaityta – ta pati užklausa
      if (!this._boot || Date.now() - this._bootAt > 20000) { this._bootAt = Date.now(); this._boot = this.col().get(); this._boot.catch(() => { this._boot = null; }); }
      return this._boot;
    },
    async _doc(id) { // dokumentas iš ką tik skaitytos kolekcijos, kitaip – atskira užklausa
      if (this._boot && Date.now() - this._bootAt <= 20000) {
        try { const snap = await this._boot, d = snap.docs.find((x) => x.id === id); return d ? { exists: true, data: () => d.data(), metadata: {} } : { exists: false, data: () => undefined, metadata: snap.metadata || {} }; } catch (e) { /* kolekcija nenuskaityta – atskira užklausa */ }
      }
      return this.col().doc(id).get();
    },
    /** Paskutinis žinomas projektų sąrašas be kreipinio į saugyklą (null – paskyros sąrašas dar neskaitytas). */
    peek() {
      if (this.mode !== 'cloud') return (LS.get('nk-index') || []).map((x) => Object.assign({ where: 'local' }, x)).sort((a, b) => b.updated - a.updated);
      return this._listC ? this._listC.slice() : null;
    },
    localList() { return (LS.get('nk-index') || []).map((x) => Object.assign({ where: 'local' }, x)).sort((a, b) => b.updated - a.updated); },
    listAge() { return this._listC ? Date.now() - this._listAt : Infinity; },
    _listPut(e) { if (this._listC) { this._listC = this._listC.filter((x) => x.id !== e.id); this._listC.push(e); this._listC.sort((a, b) => b.updated - a.updated); } },
    /** Projektų sąrašas. force – perskaityti iš paskyros (kitų įrenginių pakeitimai); kitaip – iš atminties, jei jau skaityta. */
    list(force) {
      if (this.mode !== 'cloud') return Promise.resolve(this.localList());
      if (this._listC && !force) return Promise.resolve(this._listC.slice());
      if (this._listP) return this._listP;
      if (force) this._boot = null;
      const done = () => { this._listP = null; };
      this._listP = this._listFetch(); this._listP.then(done, done);
      return this._listP;
    },
    async _listFetch() {
      const local = this.localList();
      try {
        const snap = await this._snap();
        const arr = [];
        snap.docs.forEach((d) => {
          const v = d.data();
          if (v.kind === 'project') arr.push({ id: d.id, name: v.name, updated: v.updated, json: v.json, where: 'cloud' });
        });
        // vietiniai, kurių nėra debesyje
        local.forEach((l) => { if (!arr.find((a) => a.id === l.id)) arr.push(l); });
        this._listC = arr.sort((a, b) => b.updated - a.updated); this._listAt = Date.now();
        return this._listC.slice();
      } catch (e) {
        console.warn(e);
        return local;
      }
    },
    async load(id) {
      if (this.mode === 'cloud') {
        try {
          const s = await this._doc(id);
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
    async save(p, opt) {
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
      const kept = LS.set('nk-p-' + p.id, clean);
      if (!kept && this.mode !== 'cloud') throw Object.assign(new Error('Naršyklės saugykla pilna'), { full: true }); // neįrašyta – nesakoma „Išsaugota“
      const idx = (LS.get('nk-index') || []).filter((x) => x.id !== p.id);
      idx.push({ id: p.id, name: p.name, updated: p.updated, json: null });
      LS.set('nk-index', idx);
      if (!(opt && opt.background)) LS.set('nk-last', p.id);
      if (this.mode === 'cloud') {
        await this.col().doc(p.id).set({ kind: 'project', name: p.name, updated: p.updated, json });
        this._boot = null; this._listPut({ id: p.id, name: p.name, updated: p.updated, json, where: 'cloud' });
        return 'cloud';
      }
      return 'local';
    },
    async remove(id) {
      LS.del('nk-p-' + id);
      LS.set('nk-index', (LS.get('nk-index') || []).filter((x) => x.id !== id));
      this._boot = null; if (this._listC) this._listC = this._listC.filter((x) => x.id !== id);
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
          arr.sort((a, b) => b.at - a.at);
          (this._vIdx = this._vIdx || {})[pid] = arr.map((x) => ({ id: x.id, auto: x.auto, at: x.at })); // rodyklė senų kopijų valymui (be JSON)
          return arr;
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
          // seniausios automatinės kopijos išvalomos; rankinės paliekamos. FABLE-A: versijų sąrašas (visų kopijų JSON) po kiekvieno
          // įrašymo nebeskaitomas iš naujo – naudojama atmintyje laikoma rodyklė (skaitoma tik kartą per sesiją)
          this._vIdx = this._vIdx || {};
          if (!this._vIdx[p.id]) await this.listVersions(p.id);
          else { this._vIdx[p.id].unshift({ id: v.id, auto: v.auto, at }); }
          const all = this._vIdx[p.id] || [];
          const autos = all.filter((x) => x.auto);
          for (const old of autos.slice(this.VKEEP)) { try { await this.vcol(p.id).doc(old.id).delete(); this._vIdx[p.id] = this._vIdx[p.id].filter((x) => x.id !== old.id); } catch (e) { /* senų automatinių kopijų valymas neprivalomas – bus pakartotas kitą kartą saugant */ } }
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
          this._snap(); // startas: piniginė, paskutinis projektas ir „Mano projektai“ – iš vieno kolekcijos skaitymo
          const s = await this._doc('wallet');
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
