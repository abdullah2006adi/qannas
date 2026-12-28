// ===================== لعبة الدرس: أسئلة على طائرات، والإجابة بالإطلاق على اللوحة الصحيحة =====================
const inLesson = window.parent !== window;
const post = (m) => { if (inLesson) window.parent.postMessage(Object.assign({ qannas: 1 }, m), '*'); };
const Game = {
  state: 'loading', testMode: /[?&]test/.test(location.search), level: 2, rounds: [], k: -1, first: 0, res: [], elapsed: 0, required: 0, endT: 0,
  quality: (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'medium' : 'high',
  get diff() { return LEVELS[this.level]; },
  inPlay() { return this.state === 'playing'; },
  // تجهيز الأسئلة: ثلاثة خيارات على الأكثر (الصحيح وخياران)، مخلوطة في كل مرة
  setQuestions(cfg) {
    this.level = clamp(cfg.lvl | 0, 0, 3);
    this.rounds = shuffle((cfg.rounds || []).filter((r) => r && Array.isArray(r.opts) && r.opts.length > 1 && r.opts[r.a] !== undefined)).slice(0, 5).map((r) => {
      const opt = (o) => (typeof o === 'string' ? { t: o } : { t: o.t || '', e: o.e || '' });
      const wrong = shuffle(r.opts.filter((_, i) => i !== r.a)).slice(0, 2), all = shuffle([r.opts[r.a], ...wrong]);
      return { q: optText({ t: r.q }).replace(/«\s*»\s*/g, ''), pic: r.pic || '', opts: all.map(opt), a: all.indexOf(r.opts[r.a]) };
    });
    this.required = this.rounds.length;
  },
  nextQuestion() {
    if (this.k + 1 >= this.rounds.length) return null;
    const q = this.rounds[++this.k];
    // ذخيرة جديدة كاملة مع كل سؤال، فلا يخسر الطالب بسبب نفادها
    for (const w of Weapons.order) Weapons.reserve[w] = WEAPONS[w].mag * 3;
    HUD.ammo(); HUD.progress();
    post({ t: 'ask', q: q.q, opts: q.opts.map(optText) });
    return q;
  },
  onCorrect(p) {
    const clean = p.tried.length === 1; this.res[this.k] = clean; if (clean) this.first++;
    HUD.progress(); SFX.correct(); post({ t: 'ok' });
    HUD.toast(clean ? pick(['إجابة صحيحة! أحسنت', 'ممتاز! إصابة موفّقة', 'رائع! أحسنت']) : 'صحيح! انتبه من المرة الأولى', 'ok');
    Player.health = Math.min(100, Player.health + 15); HUD.health(); Planes.spawnT = 2.6; this.checkEnd(2.8);
  },
  onWrong(p) {
    this.res[this.k] = false; HUD.progress(); SFX.wrong(); post({ t: 'bad' });
    if (p.tried.length < p.n - 1) HUD.toast('ليست هي، حاول مرة أخرى', 'bad');
    Player.damage(Math.min(this.diff.wrongPenalty, Player.health - 1), p.pos.clone());
  },
  onLost(p) {
    this.res[this.k] = false; HUD.progress();
    HUD.toast('الجواب الصحيح: ' + optLabel(p.q.opts[p.correct]), 'info'); this.checkEnd(4);
  },
  checkEnd(t) { if (this.k + 1 >= this.rounds.length && this.state === 'playing') { this.state = 'ending'; this.endT = t; } },
  // انتهى العداد: يضيع السؤال الحالي، ثم يعود العداد كاملاً ويكمل الطالب
  onDeath() {
    if (this.state !== 'playing') return;
    this.state = 'down'; this.endT = 1.7; SFX.lose();
  },
  revive() {
    Player.alive = true; Player.health = 100; Player.deathT = 0; HUD.health(); Projectiles.clear(); this.state = 'playing';
    HUD.toast('عدت إلى اللعب، تحرّك لتتفادى الرصاص', 'info');
    const p = Planes.current(); if (p) Planes.lose(p);
  },
  finish() {
    this.state = 'done'; Input.unlock();
    const n = this.rounds.length, f = n ? this.first / n : 0;
    if (inLesson) { post({ t: 'done', frac: f, ok: this.first, n }); return; }
    $('#endTitle').textContent = f >= 0.5 ? 'أحسنت! 🎉' : 'حاول مرة أخرى';
    $('#endSub').textContent = `أصبت من المرة الأولى ${this.first} من ${n}`;
    $('#end').classList.add('show');
  },

  async init() {
    const canvas = document.createElement('canvas'); $('#game').appendChild(canvas);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { throw new Error('هذا الجهاز لا يستطيع تشغيل الألعاب ثلاثية الأبعاد. اختر لعبة أخرى.'); }
    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    /*__TONE__*/
    renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
    MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.applyQuality();
    const bar = $('#loadBar i');
    Assets.init();
    const core = Assets.loadCore((p) => { bar.style.width = Math.round(p * 85) + '%'; }); core.catch(() => {});
    try { await Promise.all([900, 800, 700].map((w) => document.fonts.load(`${w} 40px Cairo`, 'سؤال'))); } catch (e) { /* */ }
    makeTextures(); makeMaterials();
    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CFG.fovY, 1, 0.05, 900);
    Maps.init(scene); Maps.use('town');
    FX.init(scene); Projectiles.init(scene);
    await core;
    Weapons.init(renderer); scene.environment = Weapons.envMap; scene.environmentIntensity = 0.55;
    Planes.init(scene); Hands.setCharacter('desert');
    renderer.shadowMap.needsUpdate = true;
    HUD.init(); Input.init(canvas); Touch.init(); this.bindUI();
    window.addEventListener('resize', () => this.resize());
    Player.reset(); Weapons.setup({ primary: 'ak', secondary: 'deagle' }); this.resize(); Player.applyCamera(this.camera, 0.016);
    // تجهيز المجسمات في بطاقة الرسوم قبل البدء فلا تتقطع الصورة عند ظهور أول طائرة
    this.setQuestions(DEMO); const warm = Planes.spawn(this.rounds[0]); warm.pos.set(0, 9, -14); warm.group.position.copy(warm.pos); this.render(); Planes.reset(); HUD.reset(); this.rounds = [];
    bar.style.width = '100%';
    this.state = 'wait';
    this.last = performance.now(); requestAnimationFrame((t) => this.loop(t));
    if (this.testMode) window.__game = {
      Game, Player, Weapons, Planes, Projectiles, Input, HUD, FX, WORLD, THREE, V3, Touch, SFX, Maps, LEVELS, worldRaycast,
      simulate(sec, dt = 1 / 60) { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) { Game.updateGame(dt); Input.endFrame(); } },
      aimAt(p) { const d = p.clone().sub(Game.camera.position).normalize(); Player.yaw = Math.atan2(-d.x, -d.z); Player.pitch = Math.asin(d.y); Player.recoilP = Player.recoilY = Player.punchP = Player.punchY = 0; Player.applyCamera(Game.camera, 0.016); Game.camera.updateMatrixWorld(); },
    };
    window.addEventListener('message', (e) => {
      const m = e.data; if (!m || !m.qannas || e.source !== window.parent) return;
      if (m.t === 'init') { this.setQuestions(m); if (m.mute) SFX.setEnabled(false); this.ready(); }
      else if (m.t === 'pause') this.pause();
      else if (m.t === 'resume' && this.state === 'paused' && Touch.enabled) this.resume();
    });
    if (inLesson) post({ t: 'ready' }); else { this.setQuestions(DEMO); this.ready(); }
  },
  ready() { $('#loadBar').style.display = 'none'; $('#loadSub').style.display = 'none'; $('#startBtn').style.display = ''; $('#howto').style.display = ''; },
  applyQuality() {
    const q = this.quality, dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(dpr, 1.5) : Math.min(dpr, 1.35));
    this.renderer.shadowMap.needsUpdate = true;
  },
  resize() {
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    this.renderer.setSize(w, h);
    for (const c of [this.camera, Weapons.vmCam]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    this.baseFov = w / h < 1.3 ? CFG.fovY + 10 : CFG.fovY; this.camera.fov = this.baseFov * (1 - 0.45 * (Weapons.adsT || 0)); this.camera.updateProjectionMatrix();
  },
  start() {
    SFX.init(); SFX.resume(); SFX.startAmbience();
    $('#loading').classList.add('hide'); $('#end').classList.remove('show'); $('#pause').classList.remove('show');
    this.k = -1; this.first = 0; this.res = []; this.elapsed = 0;
    Planes.reset(); Projectiles.clear(); FX.clear(); Touch.reset(); Player.reset(); Weapons.setup({ primary: 'ak', secondary: 'deagle' });
    HUD.reset(); HUD.show(true); this.state = 'playing'; this.last = performance.now();
    this.updateGame(0.016); this.updateGame(0.016); // وضعية السلاح قبل أول صورة
    window.focus(); if (!this.testMode) Input.lock();
    post({ t: 'start' });
  },
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused'; Input.down.clear(); Input.fireHeld = Input.adsHeld = false; Touch.reset(); SFX.stopGuns(); Input.unlock();
    $('#pause').classList.add('show'); $('#sensVal').textContent = Input.sens.toFixed(2); $('#sens').value = Input.sens;
  },
  resume() {
    if (this.state !== 'paused') return;
    $('#pause').classList.remove('show'); this.state = 'playing'; SFX.resume(); window.focus(); if (!this.testMode) Input.lock(); this.last = performance.now();
  },
  shootRay(o, d, dmg) {
    const ph = Planes.raycast(o, d, 400), wh = worldRaycast(o, d, ph ? ph.t : 400);
    if (wh) {
      const p = o.clone().addScaledVector(d, wh.t), n = new V3(wh.nx, wh.ny, wh.nz);
      FX.impact(p, n, wh.ground ? 'ground' : wh.col && wh.col.cyl ? 'metal' : 'wall'); FX.decal(p, n);
      return { point: p, hitBot: false };
    }
    if (ph) { Planes.onBullet(ph, dmg); return { point: ph.point, hitBot: ph.part === 'board' }; }
    return { point: o.clone().addScaledVector(d, 150), hitBot: false };
  },
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    let dt = (now - this.last) / 1000; const raw = clamp(dt, 0, 0.5); this.last = now; dt = Math.min(dt > 0 ? dt : 0.016, 0.05);
    // تخفيف الدقة تلقائياً على الأجهزة الضعيفة
    if (this.state === 'playing' && !this.testMode) {
      this.perfT = (this.perfT || 0) + dt; this.perfN = (this.perfN || 0) + 1;
      if (this.perfT > 3) { const fps = this.perfN / this.perfT, pr = this.renderer.getPixelRatio(); if (fps < 42 && pr > 0.76) this.renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); this.perfT = this.perfN = 0; }
    }
    try {
      $('#rotate').classList.toggle('show', Touch.portrait);
      const canRun = (this.testMode || Input.locked || Input.fallback || this.state !== 'playing') && !Touch.portrait;
      this.unlockedT = canRun || Touch.portrait ? 0 : (this.unlockedT || 0) + raw;
      $('#clickToPlay').classList.toggle('show', this.unlockedT > 0.4);
      if (['playing', 'down', 'ending'].includes(this.state) && canRun && (!this.testMode || this.autoRun)) this.updateGame(dt);
      if (this.state !== 'paused' && this.state !== 'wait' || !this.drawn) { this.render(); this.drawn = true; }
    } catch (e) { console.error(e); }
    Input.endFrame();
  },
  updateGame(dt) {
    if (this.state === 'playing') this.elapsed += dt;
    Player.update(dt, Weapons.speed); Player.applyCamera(this.camera, dt);
    const fov = this.baseFov * (1 - 0.45 * Weapons.adsT);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
    Weapons.update(dt); Planes.update(dt); Projectiles.update(dt); FX.update(dt); HUD.update(dt); SFX.listener(this.camera);
    if (this.state === 'down') { this.endT -= dt; if (this.endT <= 0) this.revive(); }
    else if (this.state === 'ending') { this.endT -= dt; if (this.endT <= 0) this.finish(); }
  },
  render() {
    const r = this.renderer; if (WORLD.sky) WORLD.sky.material.uniforms.uTime.value = performance.now() / 1000;
    r.clear(); r.render(this.scene, this.camera);
    if (Weapons.vmScene) { r.clearDepth(); r.render(Weapons.vmScene, Weapons.vmCam); }
  },
  bindUI() {
    const click = (sel, fn) => $$(sel).forEach((e) => e.addEventListener('click', (ev) => { SFX.init(); SFX.resume(); fn(ev, e); }));
    click('#startBtn', () => this.start()); click('#againBtn', () => { this.setQuestions(DEMO); this.start(); });
    click('#resumeBtn', () => this.resume());
    click('#pSndBtn', (ev, e) => { SFX.setEnabled(!SFX.enabled); e.textContent = SFX.enabled ? '🔊 الصوت' : '🔇 الصوت'; });
    $('#sens').addEventListener('input', (e) => { Input.sens = parseFloat(e.target.value); store.set('sens', Input.sens); $('#sensVal').textContent = Input.sens.toFixed(2); });
  },
};
window.addEventListener('DOMContentLoaded', () => {
  Game.init().catch((e) => { console.error(e); post({ t: 'fail' }); $('#loading').innerHTML = '<div class="lerr">' + escapeHtml(e.message || e) + '</div>'; });
});
