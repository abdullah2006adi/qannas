// ===================== تحميل المجسمات (ملفات منفصلة يحفظها المتصفح) =====================
const ASSETS = { weapons: {}, sounds: null, handsBin: null, handsMeta: null, weaponMeta: /*__WMETA__*/, charMeta: /*__CMETA__*/ };
const b64ToBuffer = (b) => b;
const Assets = {
  weapons: {}, hands: null, loader: null, envMap: null,
  init() { this.loader = new THREE.GLTFLoader(); this.loader.setMeshoptDecoder(THREE.MeshoptDecoder); },
  async get(name, type) {
    for (let k = 0; ; k++) {
      try { const r = await fetch('assets/' + name + '?v=/*__VER__*/'); if (!r.ok) throw new Error(r.status); return await r[type || 'arrayBuffer'](); }
      catch (e) { if (k >= 2) throw new Error('تعذّر تنزيل ملفات اللعبة، تأكد من الاتصال ثم أعد المحاولة'); await new Promise((s) => setTimeout(s, 700 * (k + 1))); }
    }
  },
  async loadCore(onProgress) {
    let done = 0; const list = ['ak.glb', 'deagle.glb', 'hands.glb', 'jet.glb', 'board.glb', 'hands.bin'];
    const tick = (x) => { onProgress(++done / (list.length + 2)); return x; };
    const [ak, de, ha, jet, board, hb, hm, snd] = await Promise.all([...list.map((n) => this.get(n).then(tick)), this.get('hands.json', 'json').then(tick), this.get('sounds.json', 'json').then(tick)]);
    ASSETS.handsBin = hb; ASSETS.handsMeta = hm; ASSETS.sounds = snd;
    const P = (b) => this.loader.parseAsync(b, '').then((g) => g.scene);
    const S = []; for (const b of [ak, de, ha, jet, board]) S.push(await P(b));
    this.weapons.ak = this.prepWeapon('ak', S[0], ASSETS.weaponMeta.ak);
    this.weapons.deagle = this.prepWeapon('deagle', S[1], ASSETS.weaponMeta.deagle);
    this.hands = this.prepHands(S[2]); this.jet = S[3]; this.board = S[4];
    Hands.init();
  },
  // كل جزء متحرك (المخزن، الأقسام) يوضع داخل مجموعة محايدة لتحريكه بسهولة
  prepWeapon(key, scene, meta) {
    const root = new THREE.Group(); root.name = key;
    const parts = {};
    const src = scene.getObjectByName(key) || scene;
    const nodes = [];
    src.traverse((o) => { if (o.isMesh) nodes.push(o); });
    for (const m of nodes) {
      // اسم المجموعة: اسم العقدة التي تحمل الشبكة (body, mag, slide, bolt, lever)
      let n = m; while (n && !(meta.groups[n.name])) n = n.parent;
      const gname = n ? n.name : 'body';
      if (!parts[gname]) { parts[gname] = new THREE.Group(); parts[gname].name = gname; root.add(parts[gname]); }
      m.updateWorldMatrix(true, false);
      const holder = parts[gname];
      const mm = m.clone(false); mm.matrix.copy(m.matrixWorld); mm.matrix.decompose(mm.position, mm.quaternion, mm.scale);
      mm.name = gname + '_m'; mm.frustumCulled = false; mm.castShadow = false; mm.receiveShadow = false;
      if (mm.material) { mm.material.envMapIntensity = 1.0; mm.material.side = THREE.FrontSide; }
      holder.add(mm);
    }
    return { root, meta, parts: Object.keys(parts) };
  },
  weaponInstance(key) {
    const tpl = this.weapons[key];
    const root = tpl.root.clone(true);
    const parts = {}; for (const p of tpl.parts) parts[p] = root.getObjectByName(p);
    return { root, parts, meta: tpl.meta };
  },
  prepHands(scene) {
    const out = {};
    scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; out[o.name] = o; } });
    return out;
  },
};
