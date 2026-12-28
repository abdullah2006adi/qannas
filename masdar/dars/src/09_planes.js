// ===================== الطائرات (مجسمات تريبو) واللوحات المعلّقة بالسلاسل =====================
const JET_S = 15.5;            // مقياس الطائرة: عرض الجناحين ≈ 13.3 متراً
const BW = 6.1, BH = BW * 0.49; // عرض اللوحة وارتفاع إطارها
const HANG = -1.05, DROP = 1.75; // نقطة التعليق تحت الجناح، وطول السلسلة
const UNDER = 6.1; // ما ينزل تحت مركز الطائرة: السلاسل واللوحات
const TXW = 768, TXH = 352;
const _pa = new V3(), _pb = new V3(), _pc = new V3(), _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pi = new THREE.Matrix4();
const Planes = {
  list: [], falling: [], spawnT: 0, nid: 0,
  init(scene) {
    this.scene = scene;
    const shade = (root, rough) => root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = false; o.frustumCulled = false;
      const m = o.material; m.envMapIntensity = 1.5; if (rough) { m.roughness = rough; m.metalness = 0.35; }
      for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = MAX_ANISO;
    });
    this.jet = Assets.jet; shade(this.jet);
    // إضاءة ذاتية خفيفة من ألوان المجسم نفسه: بطن الطائرة يبقى واضحاً وهي فوق اللاعب
    this.jet.traverse((o) => { if (o.isMesh) { o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.28; } });
    this.board = Assets.board; shade(this.board);
    this.board.traverse((o) => { if (o.isMesh) { o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.3; } });
    this.textGeo = new THREE.PlaneGeometry(BW * 0.865, BW * 0.865 * TXH / TXW);
    // حلقة سلسلة واحدة تتكرر
    const link = new THREE.TorusGeometry(0.085, 0.028, 6, 12); link.scale(1, 1.55, 1); this.linkGeo = link;
    this.linkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, metalness: 0.85, roughness: 0.42, envMapIntensity: 1.6 });
    this.flareGeo = new THREE.PlaneGeometry(1.4, 1.4);
    this.flareMat = new THREE.MeshBasicMaterial({ map: TEX.flash, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    // مواضع الإطلاق بإحداثيات الطائرة (مقدمة الجناحين)
    this.guns = [new V3(-3.8, -0.8, 2.9), new V3(3.8, -0.8, 2.9)];
  },
  reset() {
    for (const p of this.list) this.disposePlane(p);
    for (const f of this.falling) this.disposeFall(f);
    this.list = []; this.falling = []; this.spawnT = 1.2;
  },
  disposePlane(p) {
    this.scene.remove(p.group);
    for (const b of p.boards) { b.chain.dispose(); if (b.attached) { b.tex.dispose(); b.text.material.dispose(); } }
    if (p.engine) p.engine.stop();
  },
  disposeFall(f) { this.scene.remove(f.o); f.b.tex.dispose(); f.b.text.material.dispose(); },
  // لوحة الجواب: خلفية بيضاء بزوايا مشطوفة كالمجسم، وإطار بلون الخيار
  makeBoardTexture(opt, color) {
    const c = cnv(TXW, TXH), x = c.getContext('2d'), k = 46;
    const path = (m) => { x.beginPath(); x.moveTo(k + m * 0.4, m); x.lineTo(TXW - k - m * 0.4, m); x.lineTo(TXW - m, k + m * 0.4); x.lineTo(TXW - m, TXH - k - m * 0.4); x.lineTo(TXW - k - m * 0.4, TXH - m); x.lineTo(k + m * 0.4, TXH - m); x.lineTo(m, TXH - k - m * 0.4); x.lineTo(m, k + m * 0.4); x.closePath(); };
    path(0); x.fillStyle = color; x.fill(); path(18); x.fillStyle = '#fffdf6'; x.fill();
    const text = optText(opt), pic = opt.e || '';
    if (pic && !text) { x.font = `190px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pic, TXW / 2, TXH / 2 + 8); }
    else {
      const y0 = 26;
      const fit = fitText(x, text, TXW - 84, TXH - y0 - 30, 140, 20, 900);
      drawCenteredLines(x, fit, TXW / 2, (y0 + TXH - 30) / 2, '#16202c');
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
    return { c, x, tex };
  },
  heightAt(x, z) {
    let h = 0;
    for (const c of WORLD.colliders) {
      if (c.tag === 'invisible' || c.cyl || c.maxY < 2.5) continue;
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.maxY > h) h = c.maxY;
    }
    return h;
  },
  // أقل ارتفاع يجعل اللوحات كلها ظاهرة من موقع اللاعب (نفحص خطاً لكل طرف من الصف)
  clearAlt(hx, hz, n) {
    const e = Player.pos, eye = 1.6; let need = 0;
    const dx = hx - e.x, dz = hz - e.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L;
    const W = ((n || 3) * (BW + 0.35)) / 2 + 0.6;
    for (const off of [-W, -W * 0.66, -W * 0.33, 0, W * 0.33, W * 0.66, W]) for (let i = 1; i <= 22; i++) {
      const t = i / 21, x = e.x + (dx + rx * off) * t, z = e.z + (dz + rz * off) * t, h = this.heightAt(x, z);
      if (h > 0) need = Math.max(need, eye + (h + 0.6 - eye) / t);
    }
    return need;
  },
  chooseHover(diff, out, nearTheta) {
    const c = WORLD.playCenter; let best = null;
    const view = Math.atan2(-Math.sin(Player.yaw), Math.cos(Player.yaw)); // جهة نظر اللاعب
    for (let k = 0; k < 70; k++) {
      const th = nearTheta != null && k % 2 ? nearTheta + (Math.random() < 0.5 ? -1 : 1) * rand(22, 60) * DEG : view + rand(-1, 1) * (k % 3 ? 85 : 180) * DEG;
      const d = rand(diff.hoverDist[0], diff.hoverDist[1]) * (Touch.enabled ? 0.88 : 1);
      const base = rand(diff.hoverAlt[0], diff.hoverAlt[1]);
      const hx = Player.pos.x * 0.6 + c.x * 0.4 + Math.sin(th) * d, hz = Player.pos.z * 0.6 + c.z * 0.4 - Math.cos(th) * d;
      const alt = Math.max(base, this.clearAlt(hx, hz) + UNDER);
      const dev = Math.abs(Math.atan2(Math.sin(th - view), Math.cos(th - view)));
      const score = -(alt - base) * 1.7 - d * 0.5 - dev * 2.2 - (alt > 15 ? 30 : 0) + rand(0, 3);
      if (!best || score > best.score) best = { score, th, x: hx, z: hz, alt: Math.min(alt, 22) };
    }
    out.set(best.x, best.alt, best.z);
    return best.th;
  },
  spawn(q) {
    const diff = Game.diff, n = q.opts.length;
    const p = {
      id: ++this.nid, q, n, correct: q.a, answered: false, tried: [], state: 'enter', t: 0, age: 0, bank: 0, yaw: 0,
      pos: new V3(), prev: new V3(), vel: new V3(), acc: 0, plat: 0,
      fireT: diff.firstFire, burstLeft: 0, burstT: 0, chargeT: 0, gunIdx: 0,
      rocketT: diff.rocketEvery ? randRange(diff.rocketEvery) + 6 : Infinity, relocT: randRange(diff.relocate) + 3, events: [], flashK: [0, 0],
    };
    p.H = new V3(); p.theta = this.chooseHover(diff, p.H); p.Hfrom = p.H.clone(); p.Hto = p.H.clone();
    const radial = new V3(Math.sin(p.theta), 0, -Math.cos(p.theta)), tangent = new V3(Math.cos(p.theta), 0, Math.sin(p.theta));
    p.S = p.H.clone().addScaledVector(radial, rand(70, 90)).addScaledVector(tangent, (Math.random() < 0.5 ? -1 : 1) * rand(25, 45)).add(new V3(0, rand(8, 18), 0));
    p.enterDur = rand(2.8, 3.4); p.pos.copy(p.S); p.prev.copy(p.S);
    const group = new THREE.Group(); p.group = group;
    p.body = new THREE.Group(); const jet = this.jet.clone(true); jet.scale.setScalar(JET_S); jet.position.set(0, -0.14 * JET_S, -0.1 * JET_S); p.body.add(jet); group.add(p.body);
    const gap = BW + 0.35;
    p.boards = q.opts.map((o, i) => {
      const col = OPT_COLORS[i % 3], bx = ((n - 1) / 2 - i) * gap; // الخيار الأول في أقصى اليمين
      const pivot = new THREE.Group(); pivot.position.set(bx, HANG, 0.4); group.add(pivot);
      const node = new THREE.Group(); node.position.y = -DROP - BH; pivot.add(node);
      const frame = this.board.clone(true); frame.scale.set(BW, BW, BW * 0.55); node.add(frame);
      const bt = this.makeBoardTexture(o, col);
      const text = new THREE.Mesh(this.textGeo, new THREE.MeshBasicMaterial({ map: bt.tex, transparent: true, toneMapped: false, fog: false }));
      text.position.set(0, BW * 0.25, BW * 0.055); text.renderOrder = 3; node.add(text);
      // سلسلتان من الحلقتين العلويتين إلى نقطة أقرب إلى جسم الطائرة
      const L = 9, chain = new THREE.InstancedMesh(this.linkGeo, this.linkMat, L * 2); chain.frustumCulled = false;
      for (let s = 0; s < 2; s++) {
        _pa.set((s ? 1 : -1) * BW * 0.27, -DROP + 0.12, 0.05);
        _pb.set(clamp((s ? 1 : -1) * 0.5 + (bx ? -Math.sign(bx) * 1.35 : 0), -3, 3), 0.25, -0.3);
        const dir = _pc.subVectors(_pb, _pa), len = dir.length(); dir.normalize(); _pq.setFromUnitVectors(new V3(0, 1, 0), dir);
        for (let k = 0; k < L; k++) {
          const u = (k + 0.5) / L, sc = len / L / 0.205;
          _pm.compose(new V3().lerpVectors(_pa, _pb, u), _pq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), k % 2 ? Math.PI / 2 : 0)), new V3(1, sc, 1));
          chain.setMatrixAt(s * L + k, _pm);
        }
      }
      pivot.add(chain);
      return Object.assign(bt, { i, col, pivot, node, text, chain, hp: diff.boardHP, attached: true, swing: 0, sv: 0, tilt: 0, tv: 0, shake: 0 });
    });
    p.flares = this.guns.map((g) => { const f = new THREE.Mesh(this.flareGeo, this.flareMat); f.position.copy(g); f.visible = false; f.renderOrder = 8; group.add(f); return f; });
    group.position.copy(p.pos); this.scene.add(group);
    p.engine = SFX.engine(p.pos);
    this.list.push(p); HUD.addQuestion(p);
    return p;
  },
  boardWorld(p, i) { p.group.updateMatrixWorld(true); return p.boards[i].text.getWorldPosition(new V3()); },
  centerWorld(p) { return p.group.getWorldPosition(new V3()); },
  current() { return this.list.find((p) => !p.answered && (p.state === 'enter' || p.state === 'hover')); },
  update(dt) {
    const diff = Game.diff, cam = Game.camera;
    if (Game.state === 'playing' && !this.current()) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { const q = Game.nextQuestion(); if (q) this.spawn(q); this.spawnT = 1.5; }
    }
    const camRight = _pa.setFromMatrixColumn(cam.matrixWorld, 0).clone();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt; p.age += dt; p.prev.copy(p.pos); if (p.state === 'enter' || p.state === 'hover') p.prev.y -= p.lift || 0;
      for (let k = p.events.length - 1; k >= 0; k--) { const ev = p.events[k]; ev.t -= dt; if (ev.t <= 0) { p.events.splice(k, 1); ev.fn(); } }
      if (p.state === 'enter') {
        const k = Math.min(1, p.t / p.enterDur);
        p.pos.lerpVectors(p.S, this.hoverTarget(p, diff), easeOutCubic(k)); p.pos.y += Math.sin(k * Math.PI) * 3;
        if (k >= 1) { p.state = 'hover'; p.t = 0; }
      } else if (p.state === 'hover') {
        p.relocT -= dt;
        if (p.relocT <= 0 && !p.answered) { p.relocT = randRange(diff.relocate) + 3; p.Hfrom.copy(p.H); p.theta = this.chooseHover(diff, p.Hto, p.theta); p.relocK = 0; }
        if (p.relocK != null && p.relocK < 1) { p.relocK = Math.min(1, p.relocK + dt / 3.6); p.H.lerpVectors(p.Hfrom, p.Hto, easeInOut(p.relocK)); }
        p.pos.copy(this.hoverTarget(p, diff));
        if (!p.answered && Game.state === 'playing' && Player.alive) this.updateFiring(p, dt, diff);
      } else if (p.state === 'leave') {
        const out = p.pos.clone().sub(cam.position).setY(0).normalize();
        p.vel.addScaledVector(out, 24 * dt).add(new V3(0, 9 * dt, 0)); p.pos.addScaledVector(p.vel, dt);
        if (p.t > 4.5) { this.disposePlane(p); this.list.splice(i, 1); continue; }
      } else if (p.state === 'dying') {
        p.vel.y -= 9 * dt; p.pos.addScaledVector(p.vel, dt); p.bank += dt * p.spin;
        p.smokeT = (p.smokeT || 0) - dt;
        if (p.smokeT <= 0) {
          p.smokeT = 0.03; const c = p.pos;
          FX.add.spawn({ x: c.x + rand(-0.8, 0.8), y: c.y + rand(-0.4, 0.4), z: c.z + rand(-0.8, 0.8), size: rand(1.4, 2.4), size1: 0.6, life: rand(0.3, 0.6), r: 1, g: 0.7, b: 0.3, r1: 0.9, g1: 0.25, b1: 0.05, a: 1, cell: 2 });
          FX.alpha.spawn({ x: c.x, y: c.y, z: c.z, vx: rand(-0.5, 0.5), vy: rand(0.5, 1.5), vz: rand(-0.5, 0.5), size: 1.6, size1: 4.5, life: rand(1.8, 2.8), r: 0.15, g: 0.14, b: 0.13, r1: 0.4, g1: 0.38, b1: 0.36, a: 0.75, cell: 0, drag: 0.6 });
        }
        if (p.pos.y < 2.5 || p.t > 4.5) {
          if (p.pos.y < 20) { FX.explosion(p.pos.clone().setY(Math.max(1.5, p.pos.y)), 1.6); SFX.explosion(p.pos, 1.3); }
          this.disposePlane(p); this.list.splice(i, 1); continue;
        }
      }
      if (dt > 0 && p.state !== 'leave' && p.state !== 'dying') p.vel.subVectors(p.pos, p.prev).divideScalar(dt);
      // إن حجب مبنى أي لوحة عن اللاعب (لأنه تحرّك أو تحرّكت الطائرة) ترتفع حتى تظهر كلها
      if (p.state === 'enter' || p.state === 'hover') {
        p.liftT = (p.liftT || 0) - dt;
        if (p.liftT <= 0) { p.liftT = 0.2; p.liftW = clamp(this.clearAlt(p.pos.x, p.pos.z, p.n) + UNDER - p.pos.y, 0, 16); if (p.lift == null) p.lift = p.liftW;
          // مبنى عالٍ قريب من اللاعب: الأفضل أن تنتقل الطائرة إلى جهة مكشوفة بدل أن ترتفع بعيداً
          p.badT = p.liftW > 3.5 ? (p.badT || 0) + 0.2 : 0;
          if (p.badT > 0.6 && p.state === 'hover' && !(p.relocK < 1)) { p.badT = -2; p.Hfrom.copy(p.H); p.theta = this.chooseHover(diff, p.Hto); p.relocK = 0; p.relocT = randRange(diff.relocate) + 3; }
        }
        p.lift = damp(p.lift, p.liftW, p.liftW > p.lift ? 3.2 : 0.7, dt); p.pos.y += p.lift;
      }
      const lateral = p.vel.dot(camRight);
      if (dt > 0) { p.acc = damp(p.acc, clamp((lateral - p.plat) / dt, -14, 14), 5, dt); p.plat = lateral; }
      p.group.position.copy(p.pos); p.group.lookAt(cam.position);
      // الطائرة تميل وتلتفّ مع حركتها، واللوحات تبقى مواجهة للاعب وتتأرجح
      if (p.state !== 'dying') p.bank = damp(p.bank, clamp(-lateral * 0.06, -0.5, 0.5) + Math.sin(p.age * 0.9) * 0.03, 3.5, dt);
      const yawT = p.state === 'leave' ? Math.PI * 0.85 : clamp(lateral * 0.07, -0.75, 0.75) + Math.sin(p.age * 0.55 + p.id) * 0.16;
      p.yaw = damp(p.yaw, yawT, p.state === 'leave' ? 1.6 : 2.4, dt);
      p.body.rotation.set(p.state === 'dying' ? Math.min(1, p.t) * 0.9 : 0.13 + Math.sin(p.age * 1.05 + p.id) * 0.03, p.yaw, p.bank, 'YXZ');
      for (const b of p.boards) {
        b.sv += (-b.swing * 9 - b.sv * 1.6 - p.acc * 0.55 + Math.sin(p.age * 1.3 + b.i * 1.7) * 0.22) * dt; b.swing = clamp(b.swing + b.sv * dt, -0.3, 0.3);
        b.tv += (-b.tilt * 14 - b.tv * 2.2) * dt; b.tilt = clamp(b.tilt + b.tv * dt, -0.6, 0.6);
        b.pivot.rotation.set(b.tilt, 0, b.swing);
      }
      if (p.engine) p.engine.update(p.pos.x, p.pos.y, p.pos.z, p.vel.length());
      p.flares.forEach((f, k) => {
        if (p.flashK[k] > 0) { p.flashK[k] -= dt; f.visible = true; f.scale.setScalar(1.6 + Math.random()); f.rotation.z = rand(0, 6); }
        else if (p.chargeT > 0) { f.visible = true; f.scale.setScalar(0.4 + (1 - p.chargeT / 0.45) * 0.7); f.rotation.z += dt * 6; }
        else f.visible = false;
      });
    }
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i]; f.t += dt; f.vel.y -= 9.8 * dt; f.o.position.addScaledVector(f.vel, dt);
      f.o.rotation.x += f.av.x * dt; f.o.rotation.y += f.av.y * dt; f.o.rotation.z += f.av.z * dt;
      if (!f.hit && f.o.position.y < 0.4) { f.hit = true; f.o.position.y = 0.4; f.vel.set(f.vel.x * 0.3, Math.abs(f.vel.y) * 0.22, f.vel.z * 0.3); f.av.multiplyScalar(0.4); FX.sparks(f.o.position.clone(), 14, [1, 0.8, 0.5], 5); }
      if (f.t > 3.2) { this.disposeFall(f); this.falling.splice(i, 1); }
    }
  },
  hoverTarget(p, diff) {
    const mv = diff.planeMove, radial = _pb.set(Math.sin(p.theta), 0, -Math.cos(p.theta)), tangent = _pc.set(Math.cos(p.theta), 0, Math.sin(p.theta));
    return _v4.copy(p.H).addScaledVector(tangent, Math.sin(p.age * 0.5 * mv + p.id) * 2.6 * mv).addScaledVector(radial, Math.sin(p.age * 0.31 + p.id * 2) * 1.0).add(_v3.set(0, Math.sin(p.age * 1.05 + p.id) * 0.45, 0));
  },
  updateFiring(p, dt, diff) {
    if (p.chargeT > 0) { p.chargeT -= dt; if (p.chargeT <= 0) { p.burstLeft = diff.burst; p.burstT = 0; } return; }
    const gunW = (k) => { p.group.updateMatrixWorld(); return this.guns[k].clone().applyMatrix4(p.group.matrixWorld); };
    if (p.burstLeft > 0) {
      p.burstT -= dt;
      if (p.burstT <= 0) {
        p.burstT = diff.burstGap; p.burstLeft--; const gi = p.gunIdx++ % 2, from = gunW(gi);
        Projectiles.fireAtPlayer(from, diff.bulletSpeed, diff.bulletDmg, diff.spread, diff.lead, 'bullet'); p.flashK[gi] = 0.06; SFX.planeGun(from);
      }
      return;
    }
    p.fireT -= dt; if (p.fireT <= 0) { p.fireT = randRange(diff.fireInterval); p.chargeT = 0.45; }
    p.rocketT -= dt;
    if (p.rocketT <= 0) { p.rocketT = randRange(diff.rocketEvery); const from = gunW(randInt(0, 1)); Projectiles.fireAtPlayer(from, 17, diff.rocketDmg, diff.spread * 1.3, diff.lead * 0.6, 'rocket'); SFX.rocket(from); }
  },
  leave(p) { if (p.state === 'leave' || p.state === 'dying') return; p.state = 'leave'; p.t = 0; p.vel.set(0, 2, 0); },
  // ===== إصابة اللوحات والطائرة =====
  raycast(o, d, maxT) {
    let best = null;
    const pad = Touch.enabled ? 0.28 : 0.1; // هامش بسيط حول اللوحة، أوسع قليلاً على شاشات اللمس
    for (const p of this.list) {
      if ((p.state !== 'enter' && p.state !== 'hover') || p.answered) continue;
      p.group.updateMatrixWorld(true);
      for (const b of p.boards) {
        if (!b.attached) continue;
        _pi.copy(b.text.matrixWorld).invert(); const lo = _pa.copy(o).applyMatrix4(_pi), ld = _pb.copy(d).transformDirection(_pi);
        if (ld.z > -1e-4) continue;
        const t = -lo.z / ld.z; if (t < 0 || t > maxT || (best && t > best.t)) continue;
        const x = lo.x + ld.x * t, y = lo.y + ld.y * t;
        if (Math.abs(x) > BW / 2 + pad || Math.abs(y) > BH / 2 + pad) continue;
        const w = BW * 0.865, h = w * TXH / TXW;
        best = { part: 'board', board: b.i, u: clamp(x / w + 0.5, 0.03, 0.97), v: clamp(0.5 - y / h, 0.05, 0.95), t, plane: p, point: o.clone().addScaledVector(d, t) };
      }
      // جسم الطائرة: صندوق للجسم وصندوق للجناحين
      _pi.copy(p.body.matrixWorld).invert(); const lo = _pa.copy(o).applyMatrix4(_pi), ld = _pb.copy(d).transformDirection(_pi);
      for (const [hx, y0, y1, z0, z1] of [[1.5, -1.2, 1.7, -8, 6.1], [6.6, -1, 0.5, -5.1, 0.7]]) {
        let t0 = 0, t1 = maxT, ok = true;
        for (const [a, da, mn, mx] of [[lo.x, ld.x, -hx, hx], [lo.y, ld.y, y0, y1], [lo.z, ld.z, z0, z1]]) {
          if (Math.abs(da) < 1e-6) { if (a < mn || a > mx) ok = false; continue; }
          let u0 = (mn - a) / da, u1 = (mx - a) / da; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
        }
        if (ok && t0 <= t1 && (!best || t0 < best.t)) best = { part: 'body', t: t0, plane: p, point: o.clone().addScaledVector(d, t0) };
      }
    }
    return best;
  },
  onBullet(hit, dmg) {
    const p = hit.plane;
    if (hit.part === 'body') { FX.sparks(hit.point, 6, [1, 0.8, 0.5], 4); SFX.hitBody(); HUD.hitMarker(''); return; }
    const b = p.boards[hit.board], x = b.x, hx = hit.u * TXW, hy = hit.v * TXH, R = 24;
    const g = x.createRadialGradient(hx, hy, 0, hx, hy, R);
    g.addColorStop(0, 'rgba(8,8,10,1)'); g.addColorStop(0.4, 'rgba(22,20,18,0.95)'); g.addColorStop(0.65, 'rgba(90,80,70,0.55)'); g.addColorStop(1, 'rgba(90,80,70,0)');
    x.fillStyle = g; x.beginPath(); x.arc(hx, hy, R, 0, 7); x.fill();
    x.strokeStyle = 'rgba(25,25,30,0.75)'; x.lineWidth = 2.4;
    for (let k = 0; k < 6; k++) { const a = rand(0, 7); let px = hx, py = hy; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += Math.cos(a + rand(-0.5, 0.5)) * rand(10, 22); py += Math.sin(a + rand(-0.5, 0.5)) * rand(10, 22); x.lineTo(px, py); } x.stroke(); }
    b.tex.needsUpdate = true; b.tv -= 1.5; b.sv += (0.5 - hit.u) * 1.6;
    FX.sparks(hit.point, 10, [1, 0.9, 0.6], 5);
    for (let k = 0; k < 5; k++) FX.alpha.spawn({ x: hit.point.x, y: hit.point.y, z: hit.point.z, vx: rand(-3, 3), vy: rand(-1, 3), vz: rand(-3, 3), size: rand(0.06, 0.12), life: 0.8, r: 0.95, g: 0.95, b: 0.92, a: 1, grav: 10, cell: 3, vr: 8 });
    SFX.boardHit(); HUD.hitMarker('head');
    b.hp -= dmg; if (b.hp <= 0) this.answer(p, hit.board);
  },
  markBoard(p, i, good) {
    const b = p.boards[i], x = b.x, cx = TXW / 2, cy = TXH / 2;
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = good ? 'rgba(40,200,90,0.45)' : 'rgba(230,50,40,0.45)'; x.fillRect(0, 0, TXW, TXH);
    x.lineWidth = 26; x.strokeStyle = good ? '#1f9d4a' : '#d7261e'; x.lineCap = 'round'; x.beginPath();
    if (good) { x.moveTo(cx - 90, cy); x.lineTo(cx - 22, cy + 64); x.lineTo(cx + 105, cy - 72); } else { x.moveTo(cx - 75, cy - 75); x.lineTo(cx + 75, cy + 75); x.moveTo(cx + 75, cy - 75); x.lineTo(cx - 75, cy + 75); }
    x.stroke(); x.globalCompositeOperation = 'source-over'; b.tex.needsUpdate = true;
  },
  detachBoard(p, i, extra) {
    const b = p.boards[i]; if (!b.attached) return; b.attached = false;
    const o = b.node; this.scene.attach(o); // تسقط اللوحة وحدها وتبقى السلسلة معلّقة
    this.falling.push({ o, b, t: 0, vel: p.vel.clone().multiplyScalar(0.3).add(extra || new V3(rand(-1, 1), 1.2, rand(-1, 1))), av: new V3(rand(-2, 2), rand(-1.2, 1.2), rand(-2.2, 2.2)) });
  },
  answer(p, i) {
    if (p.answered || p.tried.includes(i)) return;
    const ok = i === p.correct; p.tried.push(i);
    this.markBoard(p, i, ok); HUD.markAnswer(p, i, ok);
    if (ok) {
      p.answered = true; HUD.resolveQuestion(p, true);
      p.events.push({ t: 0.35, fn: () => {
        FX.explosion(p.pos.clone(), 1.5); SFX.explosion(p.pos, 1.2);
        p.boards.forEach((b, k) => this.detachBoard(p, k, new V3((k - 1) * 2 + rand(-1, 1), 2, rand(-1, 1))));
        p.state = 'dying'; p.t = 0; p.vel.set(rand(-3, 3), 2.5, rand(-3, 3)); p.spin = rand(1.2, 2.4) * (Math.random() < 0.5 ? -1 : 1);
        if (p.engine) { p.engine.stop(); p.engine = null; }
      } });
      Game.onCorrect(p);
    } else {
      p.events.push({ t: 0.4, fn: () => this.detachBoard(p, i) });
      p.fireT = Math.max(p.fireT, 3);
      Game.onWrong(p, i);
      if (p.tried.length >= p.n - 1) this.lose(p); // لم يبق إلا الصحيح: يُكشف الجواب وتنصرف الطائرة
    }
  },
  // ينتهي السؤال دون إجابة صحيحة: يظهر الجواب الصحيح ثم تنصرف الطائرة
  lose(p) {
    if (p.answered) return; p.answered = true;
    p.events.push({ t: 0.5, fn: () => { this.markBoard(p, p.correct, true); HUD.markAnswer(p, p.correct, true); } });
    p.events.push({ t: 2.6, fn: () => { HUD.resolveQuestion(p, false); this.leave(p); } });
    Game.onLost(p); this.spawnT = 3.4;
  },
  aimInfo() {
    const cam = Game.camera, o = cam.position, d = cam.getWorldDirection(new V3()), hit = this.raycast(o, d, 400);
    if (!hit || hit.part !== 'board') return null;
    const w = worldRaycast(o, d, hit.t); if (w && w.t < hit.t) return null;
    return { text: optLabel(hit.plane.q.opts[hit.board]), color: hit.plane.boards[hit.board].col };
  },
};
const optText = (o) => String(o.t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const optLabel = (o) => [o.e, optText(o)].filter(Boolean).join(' ');
