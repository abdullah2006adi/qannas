(function(){
'use strict';
// ---- config ----
// ===================== الإعدادات العامة =====================
// الحركة والتصويب والإصابة: قيم اللعبة الأولى كما هي. المأخوذ من نسخة الساحة: شكل الأسلحة والشخصيات والساحة والشاشة الرئيسية.
const CFG = {
  fovY: 74,              // زاوية الرؤية العمودية للمشهد
  vmFov: 60,             // زاوية رؤية السلاح (مجسمات الأسلحة الجديدة مضبوطة عليها)
  gravity: 20,
  jumpVel: 7.1,
  stepHeight: 0.5,
  playerRadius: 0.32,
  standHull: 1.78,
  crouchHull: 1.22,
  standEye: 1.62,
  crouchEye: 1.02,
  crouchSpeedMul: 0.36,
  maxHealth: 100,
  aimAssist: 2.2,        // هامش الإصابة حول الخصم بالدرجات: يجعل الخصم هدفاً واسعاً كلوحات اللعبة الأولى
};

// المستويات: إطلاق الخصوم كإطلاق طائرات اللعبة الأولى (رصاص مرئي يمكن تفاديه، وضرر خفيف)
const DIFFS = {
  easy: {
    key: 'easy', name: 'سهل', bots: 2, hp: 2,
    fireInterval: [3.0, 3.9], burst: 2, burstGap: 0.16, bulletSpeed: 24, bulletDmg: 3,
    spread: 1.7, lead: 0.0, spawnDelay: 2.6, move: 0.75, relocate: [9, 13], dist: [13, 22],
  },
  medium: {
    key: 'medium', name: 'متوسط', bots: 3, hp: 3,
    fireInterval: [3.0, 4.0], burst: 2, burstGap: 0.13, bulletSpeed: 30, bulletDmg: 4,
    spread: 1.15, lead: 0.45, spawnDelay: 2.0, move: 1.0, relocate: [7, 11], dist: [13, 24],
  },
  hard: {
    key: 'hard', name: 'صعب', bots: 4, hp: 3,
    fireInterval: [2.9, 3.7], burst: 3, burstGap: 0.11, bulletSpeed: 36, bulletDmg: 4,
    spread: 0.95, lead: 0.75, spawnDelay: 1.6, move: 1.25, relocate: [5.5, 9], dist: [14, 26],
  },
};

// الأسلحة: أرقام اللعبة الأولى كما هي (model = المجسم الجديد المستعمل للشكل فقط)
const WEAPONS = {
  ak: {
    kind: 'rifle', name: 'كلاشنكوف', model: 'ak', auto: true, interval: 0.1, mag: 30, mags: 4, reload: 1.7, draw: 0.62,
    dmg: 1, spreadBase: 0.22, spreadMove: 2.8, spreadAir: 5.5, spreadFire: 0.42, maxFireSpread: 3.4,
    kick: 0.95, kickYaw: 0.5, kickMax: 8, speed: 4.55, sound: 'ak',
  },
  m4: {
    kind: 'rifle', name: 'رشاش M4', model: 'm4', auto: true, interval: 0.1, mag: 30, mags: 4, reload: 1.8, draw: 0.62,
    dmg: 1, spreadBase: 0.18, spreadMove: 2.4, spreadAir: 5.5, spreadFire: 0.36, maxFireSpread: 3.0,
    kick: 0.8, kickYaw: 0.38, kickMax: 7, speed: 4.7, sound: 'm4',
  },
  deagle: {
    kind: 'pistol', name: 'المسدس الأبيض', model: 'deagle', auto: true, interval: 0.15, mag: 10, mags: 4, reload: 1.45, draw: 0.5,
    dmg: 2, spreadBase: 0.28, spreadMove: 2.6, spreadAir: 5, spreadFire: 1.4, maxFireSpread: 3.0,
    kick: 2.6, kickYaw: 0.7, kickMax: 7, speed: 5.0, sound: 'deagle',
  },
  elites: {
    kind: 'dual', name: 'المسدسان', model: 'kimber', auto: true, interval: 0.12, mag: 10, mags: 4, reload: 3.5, draw: 0.55,
    dmg: 1, spreadBase: 0.32, spreadMove: 2.2, spreadAir: 4.5, spreadFire: 0.5, maxFireSpread: 2.6,
    kick: 0.95, kickYaw: 0.45, kickMax: 6, speed: 5.0, sound: 'elites',
  },
  he: {
    kind: 'grenade', name: 'القنبلة', model: 'grenade', auto: false, interval: 1, mag: 1, reload: 0, draw: 0.45,
    speed: 5.2, radius: 4.5,
  },
};

// الخرائط: الساحة المستوية للتجربة، وخريطة اللعبة الأولى محفوظة كما هي
const MAPS = {
  arena: { key: 'arena', name: 'الساحة المستوية', sub: 'ساحة التجربة الحالية' },
  town: { key: 'town', name: 'الحي القديم', sub: 'خريطة اللعبة الأولى' },
};

const CHARACTERS = {
  gutrah:   { name: 'صاحب الغترة' },
  robe:     { name: 'صاحب الثوب' },
  desert:   { name: 'جندي الصحراء' },
  plaid:    { name: 'المقاتل الجوّال' },
  muscle:   { name: 'المقاتل القوي' },
  redcap:   { name: 'صاحب القبعة الحمراء' },
  terror:   { name: 'الملثّم' },
  business: { name: 'رجل الأعمال' },
  asian:    { name: 'الرجل الآسيوي' },
  doctor:   { name: 'الطبيب' },
  forest:   { name: 'جندي الغابة' },
  police:   { name: 'الشرطي' },
  swat:     { name: 'القوات الخاصة' },
};
const CHAR_KEYS = Object.keys(CHARACTERS);

// مستويات الخصوم

// ---- dars ----
// ===================== إعدادات لعبة الدرس: طائرات تحمل ثلاث لوحات =====================
// مستوى الدرس: 0 (صف 1–2) · 1 (3–4) · 2 (5–8) · 3 (9–12). الأرقام مأخوذة من مستويي «سهل» و«متوسط» في اللعبة الأولى
const LEVELS = [
  { fireInterval: [5.5, 7], burst: 1, burstGap: 0.2, bulletSpeed: 20, bulletDmg: 2, spread: 2.2, lead: 0, rocketEvery: null, rocketDmg: 0, wrongPenalty: 5, boardHP: 1, hoverDist: [14, 16.5], hoverAlt: [7.5, 9], planeMove: 0.45, relocate: [16, 22], firstFire: 9 },
  { fireInterval: [4.5, 6], burst: 1, burstGap: 0.2, bulletSpeed: 22, bulletDmg: 3, spread: 2.0, lead: 0, rocketEvery: null, rocketDmg: 0, wrongPenalty: 5, boardHP: 2, hoverDist: [14.5, 17], hoverAlt: [7.5, 9.5], planeMove: 0.55, relocate: [13, 18], firstFire: 8 },
  { fireInterval: [3.0, 3.9], burst: 2, burstGap: 0.16, bulletSpeed: 24, bulletDmg: 3, spread: 1.7, lead: 0, rocketEvery: null, rocketDmg: 0, wrongPenalty: 10, boardHP: 2, hoverDist: [15, 17.5], hoverAlt: [8, 10], planeMove: 0.7, relocate: [10, 14], firstFire: 7 },
  { fireInterval: [2.4, 3.2], burst: 3, burstGap: 0.13, bulletSpeed: 28, bulletDmg: 4, spread: 1.3, lead: 0.35, rocketEvery: [11, 15], rocketDmg: 10, wrongPenalty: 10, boardHP: 3, hoverDist: [15.5, 18.5], hoverAlt: [8, 11], planeMove: 0.9, relocate: [8, 12], firstFire: 6 },
];
// ترتيب الألوان الثابت في ألعاب الدروس من اليمين: أحمر ثم أزرق ثم أخضر
const OPT_COLORS = ['#ef4444', '#2563eb', '#16a34a'];
const DEMO = { lvl: 2, rounds: [
  { q: 'كم عدد أركان الإسلام؟', opts: [{ t: 'خمسة' }, { t: 'ستة' }, { t: 'أربعة' }], a: 0 },
  { q: 'الركن الثاني من أركان الإسلام:', opts: [{ t: 'الصلاة' }, { t: 'الزكاة' }, { t: 'الحج' }], a: 0 },
  { q: 'الصوم الواجب يكون في شهر:', opts: [{ t: 'رمضان' }, { t: 'شعبان' }, { t: 'رجب' }], a: 0 },
  { q: 'يجب الحج على المستطيع في العمر:', opts: [{ t: 'مرة واحدة' }, { t: 'كل عام' }, { t: 'مرتين' }], a: 0 },
  { q: 'كم عدد الصلوات المفروضة في اليوم والليلة؟', opts: [{ t: 'خمس' }, { t: 'ثلاث' }, { t: 'ست' }], a: 0 },
] };

// ---- 01_util ----
// ===================== أدوات مساعدة =====================
const V3 = THREE.Vector3;
const _v1 = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3();
const _q1 = new THREE.Quaternion();
const _m1 = new THREE.Matrix4();

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const DEG = Math.PI / 180;
const randRange = (r) => (Array.isArray(r) ? rand(r[0], r[1]) : r);

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// تخزين آمن في المتصفح
const store = {
  get(key, def) {
    try {
      const v = localStorage.getItem('qa_sniper_' + key);
      return v == null ? def : JSON.parse(v);
    } catch (e) { return def; }
  },
  set(key, val) {
    try { localStorage.setItem('qa_sniper_' + key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  },
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const FONT = "Cairo, 'Segoe UI', Tahoma, 'Noto Sans Arabic', Arial, sans-serif";

// تقسيم النص العربي إلى أسطر بحيث يناسب مستطيلاً
function fitText(ctx, text, maxW, maxH, maxSize, minSize, weight) {
  const words = String(text).trim().split(/\s+/);
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = `${weight || 800} ${size}px ${FONT}`;
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW || !cur) cur = test;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    const lh = size * 1.18;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (lines.length * lh <= maxH && widest <= maxW) return { size, lines, lh };
  }
  ctx.font = `${weight || 800} ${minSize}px ${FONT}`;
  return { size: minSize, lines: [text], lh: minSize * 1.18 };
}

function drawCenteredLines(ctx, fit, cx, cy, color, stroke) {
  ctx.font = `${800} ${fit.size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  const total = fit.lines.length * fit.lh;
  fit.lines.forEach((line, i) => {
    const y = cy - total / 2 + fit.lh * (i + 0.5) + fit.size * 0.06;
    if (stroke) { ctx.lineWidth = stroke.w; ctx.strokeStyle = stroke.c; ctx.strokeText(line, cx, y); }
    ctx.fillStyle = color;
    ctx.fillText(line, cx, y);
  });
}

// اختبار تقاطع شعاع مع صندوق محوري
function rayAABB(ox, oy, oz, dx, dy, dz, b, maxT) {
  let tmin = 0, tmax = maxT, nAxis = -1, nSign = 0;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  const mn = [b.minX, b.minY, b.minZ], mx = [b.maxX, b.maxY, b.maxZ];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < mn[i] || o[i] > mx[i]) return null;
    } else {
      const inv = 1 / d[i];
      let t1 = (mn[i] - o[i]) * inv, t2 = (mx[i] - o[i]) * inv;
      let s = -1;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; s = 1; }
      if (t1 > tmin) { tmin = t1; nAxis = i; nSign = s; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
  }
  if (nAxis < 0) return null; // البداية داخل الصندوق
  const n = [0, 0, 0];
  n[nAxis] = nSign;
  return { t: tmin, nx: n[0], ny: n[1], nz: n[2] };
}

// تقاطع شعاع مع أسطوانة عمودية
function rayCylinder(ox, oy, oz, dx, dy, dz, c, maxT) {
  const px = ox - c.x, pz = oz - c.z;
  const a = dx * dx + dz * dz;
  if (a < 1e-9) return null;
  const b = 2 * (px * dx + pz * dz);
  const cc = px * px + pz * pz - c.r * c.r;
  const disc = b * b - 4 * a * cc;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  if (t < 0 || t > maxT) {
    // ربما من الأعلى
    if (dy < 0) {
      const tt = (c.y1 - oy) / dy;
      if (tt > 0 && tt < maxT) {
        const hx = px + dx * tt, hz = pz + dz * tt;
        if (hx * hx + hz * hz < c.r * c.r) return { t: tt, nx: 0, ny: 1, nz: 0 };
      }
    }
    return null;
  }
  const hy = oy + dy * t;
  if (hy < c.y0) return null;
  if (hy > c.y1) {
    if (dy < 0) {
      const tt = (c.y1 - oy) / dy;
      if (tt > 0 && tt < maxT) {
        const hx = px + dx * tt, hz = pz + dz * tt;
        if (hx * hx + hz * hz < c.r * c.r) return { t: tt, nx: 0, ny: 1, nz: 0 };
      }
    }
    return null;
  }
  const hx = px + dx * t, hz = pz + dz * t;
  const l = Math.hypot(hx, hz) || 1;
  return { t, nx: hx / l, ny: 0, nz: hz / l };
}

// أقصر مسافة بين قطعتين مستقيمتين
function segSegDist2(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (a <= 1e-9 && e <= 1e-9) { s = t = 0; }
  else if (a <= 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  const cx = p1.x + d1x * s - (p2.x + d2x * t);
  const cy = p1.y + d1y * s - (p2.y + d2y * t);
  const cz = p1.z + d1z * s - (p2.z + d2z * t);
  return { d2: cx * cx + cy * cy + cz * cz, s, t };
}

// ---- 02_audio ----
// ===================== الأصوات (مُولَّدة برمجياً) =====================
const SFX = {
  ctx: null, master: null, sfxBus: null, enabled: store.get('sound', true), noise: null,
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) { this.ctx = null; return; }
    const ctx = this.ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.85 : 0;
    this.master.connect(comp); comp.connect(ctx.destination);
    this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.master);
    // ضوضاء بيضاء
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // ضوضاء بنية للمحركات
    const bbuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const bd = bbuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    this.brown = bbuf;
    this.makeReverb();
    this.loadSamples();
  },
  // صدى خارجي (انعكاسات المباني ثم ذيل منتشر)
  makeReverb() {
    const ctx = this.ctx, sr = ctx.sampleRate, len = Math.floor(sr * 2.4);
    const ir = ctx.createBuffer(2, len, sr);
    const refl = [[0.031, 0.55], [0.058, 0.45], [0.087, 0.38], [0.122, 0.32], [0.171, 0.24], [0.232, 0.18], [0.31, 0.12]];
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (const [t, a] of refl) {
        const i0 = Math.floor((t + Math.random() * 0.008) * sr);
        for (let k = 0; k < 90 && i0 + k < len; k++) d[i0 + k] += (Math.random() * 2 - 1) * a * Math.exp(-k / 18);
      }
      for (let i = 0; i < len; i++) { const t = i / sr; d[i] += (Math.random() * 2 - 1) * 0.22 * Math.exp(-t * 2.6) * Math.min(1, t / 0.06); }
    }
    const conv = ctx.createConvolver(); conv.normalize = true; conv.buffer = ir;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
    const wet = ctx.createGain(); wet.gain.value = 0.6;
    conv.connect(lp); lp.connect(hp); hp.connect(wet); wet.connect(this.master);
    this.reverb = conv;
  },
  // تسجيلات حقيقية (مكتبة أصوات أسلحة حرة الاستخدام CC0)
  loadSamples() {
    this.samples = {};
    if (typeof ASSETS === 'undefined' || !ASSETS.sounds) return;
    for (const [name, b64] of Object.entries(ASSETS.sounds)) {
      try {
        const bin = atob(b64), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        this.ctx.decodeAudioData(u.buffer, (ab) => {
          const d = ab.getChannelData(0), n = Math.min(d.length, Math.floor(ab.sampleRate * 0.12));
          let off = 0;
          for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.004) { off = Math.max(0, i / ab.sampleRate - 0.001); break; }
          if (name.startsWith('u_')) off = 0;
          this.samples[name] = { buf: ab, off };
        }, () => {});
      } catch (e) { /* */ }
    }
  },
  has(name) { return !!(this.samples && this.samples[name]); },
  play(name, o = {}) {
    const sm = this.samples && this.samples[name];
    if (!sm || !this.ctx) return null;
    const ctx = this.ctx, t0 = ctx.currentTime + (o.at || 0);
    const src = ctx.createBufferSource(); src.buffer = sm.buf; src.playbackRate.value = o.rate || 1;
    const g = ctx.createGain(); g.gain.value = o.gain != null ? o.gain : 1;
    src.connect(g); g.connect(o.dest || this.sfxBus);
    if (o.rev && this.reverb) { const rs = ctx.createGain(); rs.gain.value = o.rev; g.connect(rs); rs.connect(this.reverb); }
    if (o.loop) { src.loop = true; src.loopStart = o.loop[0]; src.loopEnd = o.loop[1]; }
    if (o.dur) src.start(t0, sm.off + (o.off || 0), o.dur); else src.start(t0, sm.off + (o.off || 0));
    src._g = g;
    return src;
  },
  startAmbience() {
    if (this.amb || !this.ctx) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.4;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 320; bp.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0.035;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ctx.createGain(); lg.gain.value = 160;
    lfo.connect(lg); lg.connect(bp.frequency);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.11;
    const lg2 = ctx.createGain(); lg2.gain.value = 0.015;
    lfo2.connect(lg2); lg2.connect(g.gain);
    src.connect(lp); lp.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(); lfo.start(); lfo2.start();
    this.amb = g;
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  setEnabled(on) {
    this.enabled = on; store.set('sound', on);
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.05);
  },
  get t() { return this.ctx ? this.ctx.currentTime : 0; },
  listener(camera) {
    if (!this.ctx) return;
    const L = this.ctx.listener;
    const p = camera.position;
    camera.getWorldDirection(_v1);
    _v2.set(0, 1, 0).applyQuaternion(camera.quaternion);
    if (L.positionX) {
      const t = this.ctx.currentTime;
      L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
      L.forwardX.setTargetAtTime(_v1.x, t, 0.02); L.forwardY.setTargetAtTime(_v1.y, t, 0.02); L.forwardZ.setTargetAtTime(_v1.z, t, 0.02);
      L.upX.setTargetAtTime(_v2.x, t, 0.02); L.upY.setTargetAtTime(_v2.y, t, 0.02); L.upZ.setTargetAtTime(_v2.z, t, 0.02);
    } else {
      L.setPosition(p.x, p.y, p.z);
      L.setOrientation(_v1.x, _v1.y, _v1.z, _v2.x, _v2.y, _v2.z);
    }
  },
  panner(pos, ref = 8, roll = 1.1) {
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse';
    p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 400;
    if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; }
    else p.setPosition(pos.x, pos.y, pos.z);
    p.connect(this.sfxBus);
    return p;
  },
  // صوت ضوضاء مُرشّح
  nz({ at = 0, dur = 0.2, type = 'lowpass', f = 1000, f2 = null, q = 0.7, g = 0.5, atk = 0.002, dest = null, brown = false, rate = 1 }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = brown ? this.brown : this.noise;
    src.playbackRate.value = rate;
    const flt = ctx.createBiquadFilter();
    flt.type = type; flt.frequency.setValueAtTime(f, t0); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    const gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(g, t0 + atk);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(gn); gn.connect(dest || this.sfxBus);
    src.start(t0, Math.random() * Math.max(0, 1.9 - dur)); src.stop(t0 + dur + 0.05);
  },
  tone({ at = 0, dur = 0.2, type = 'sine', f = 440, f2 = null, g = 0.3, atk = 0.005, dest = null }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), t0 + dur);
    const gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(g, t0 + atk);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(dest || this.sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  // ===== أصوات الأسلحة =====
  // ===== أصوات المستخدم: طلقة فردية، ثم مقطع الطلقات المتتابعة إذا استمر الضغط =====
  BURST: { ak: [1.98, 1.0], m4: [1.45, 1.0], elites: [3.02, 1.0], deagle: [1.34, 1.0] },
  SHOT_GAIN: { ak: 1.0, m4: 1.0, elites: 1.0, deagle: 1.0 },
  gun: {},
  fade(src, t = 0.06) {
    if (!src) return;
    try { const now = this.ctx.currentTime; src._g.gain.cancelScheduledValues(now); src._g.gain.setValueAtTime(src._g.gain.value, now); src._g.gain.linearRampToValueAtTime(0.0001, now + t); src.stop(now + t + 0.02); } catch (e) { /* */ }
  },
  shot(kind, interval = 0.1) {
    if (!this.ctx) return;
    const single = 'u_s_' + kind, burst = 'u_b_' + kind;
    if (this.has(single)) {
      const now = this.ctx.currentTime;
      const st = this.gun[kind] || (this.gun[kind] = { last: -9, single: null, burst: null, interval });
      const cont = now - st.last < interval * 1.8 + 0.04;
      st.last = now; st.interval = interval;
      if (st.burst) return;
      const gain = this.SHOT_GAIN[kind];
      if (cont && this.has(burst)) {
        const [bodyEnd] = this.BURST[kind];
        this.fade(st.single, 0.05); st.single = null;
        const ls = Math.min(0.35, bodyEnd * 0.3), le = bodyEnd - 0.12;
        st.burst = this.play(burst, { gain, off: Math.min(interval, 0.15), loop: le - ls > 0.25 ? [ls, le] : null });
        this.burstTick();
        return;
      }
      this.fade(st.single, 0.04);
      st.single = this.play(single, { gain });
      return;
    }
    const v = rand(0.92, 1.08);
    if (kind === 'ak') {
      this.nz({ dur: 0.012, type: 'highpass', f: 3000, g: 0.5 });
      this.nz({ dur: 0.2, type: 'lowpass', f: 2600 * v, f2: 500, g: 0.9 });
      this.tone({ dur: 0.14, f: 120 * v, f2: 42, g: 0.75, type: 'sine' });
      this.nz({ at: 0.02, dur: 0.55, type: 'bandpass', f: 700, q: 0.6, g: 0.14 });
    } else if (kind === 'm4') {
      this.nz({ dur: 0.01, type: 'highpass', f: 3500, g: 0.45 });
      this.nz({ dur: 0.15, type: 'lowpass', f: 3800 * v, f2: 700, g: 0.8 });
      this.tone({ dur: 0.11, f: 140 * v, f2: 55, g: 0.6 });
      this.nz({ at: 0.02, dur: 0.5, type: 'bandpass', f: 900, q: 0.6, g: 0.12 });
    } else if (kind === 'deagle') {
      this.nz({ dur: 0.015, type: 'highpass', f: 2500, g: 0.6 });
      this.nz({ dur: 0.32, type: 'lowpass', f: 2100 * v, f2: 300, g: 1.0 });
      this.tone({ dur: 0.26, f: 95 * v, f2: 32, g: 0.95 });
      this.nz({ at: 0.03, dur: 0.9, type: 'bandpass', f: 520, q: 0.5, g: 0.2 });
    } else if (kind === 'elites') {
      this.nz({ dur: 0.01, type: 'highpass', f: 3500, g: 0.4 });
      this.nz({ dur: 0.1, type: 'lowpass', f: 4800 * v, f2: 900, g: 0.65 });
      this.tone({ dur: 0.08, f: 190 * v, f2: 80, g: 0.45 });
      this.nz({ at: 0.02, dur: 0.38, type: 'bandpass', f: 1100, q: 0.6, g: 0.1 });
    }
  },
  // نهاية الطلقات المتتابعة: ينتقل إلى آخر المقطع (الطلقة الأخيرة وصداها)
  endBurst(kind) {
    const st = this.gun[kind];
    if (!st || !st.burst) return;
    this.fade(st.burst, 0.05); st.burst = null;
    this.play('u_b_' + kind, { gain: this.SHOT_GAIN[kind], off: Math.max(0, this.BURST[kind][0] - 0.1) });
  },
  stopGuns() { for (const k in this.gun) { const st = this.gun[k]; this.fade(st.burst, 0.04); st.burst = null; } },
  burstTick() {
    if (this._bt) return;
    this._bt = setInterval(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime; let any = false;
      for (const k in this.gun) {
        const st = this.gun[k];
        if (!st.burst) continue;
        if (now - st.last > st.interval * 1.6 + 0.05) this.endBurst(k); else any = true;
      }
      if (!any) { clearInterval(this._bt); this._bt = null; }
    }, 25);
  },
  equipSnd(key) {
    const g = { ak: 1.5, m4: 1.4, elites: 1.5, deagle: 2.4, he: 6 }[key] || 1;
    if (this.has('u_eq_' + key)) this.play('u_eq_' + key, { gain: g }); else this.switchWpn();
  },
  dry(kind) {
    const nm = kind === 'rifle' ? 'dry_r' : 'dry_p';
    if (this.has(nm)) { this.play(nm, { gain: 0.8 }); return; }
    this.nz({ dur: 0.04, type: 'bandpass', f: 2800, q: 3, g: 0.35 }); this.tone({ dur: 0.03, f: 1800, g: 0.08, type: 'square' });
  },
  cancelReload() { for (const n of this.reloadNodes || []) { try { n.stop(); } catch (e) { /* */ } } this.reloadNodes = []; },
  click(at = 0, f = 2400, g = 0.35) { this.nz({ at, dur: 0.035, type: 'bandpass', f, q: 4, g }); this.tone({ at, dur: 0.02, f: f * 0.8, g: g * 0.25, type: 'triangle' }); },
  reloadSeq(wk, dur) {
    this.cancelReload();
    if (this.has('u_r_' + wk)) { const n = this.play('u_r_' + wk, { gain: 1 }); if (n) this.reloadNodes.push(n); return; }
    const set = { ak: ['ak_out', 'ak_in', 'ak_bolt'], m4: ['m4_out', 'm4_in', 'm4_bolt'], deagle: ['p45_out', 'p45_in', 'p45_slide'], elites: ['p9_out', 'p9_in', 'p9_slide'] }[wk];
    if (set && this.has(set[0])) {
      const rifle = wk === 'ak' || wk === 'm4';
      const times = rifle ? [0.17, 0.56, 0.77] : [0.15, 0.57, 0.8];
      set.forEach((nm, i) => { const n = this.play(nm, { at: times[i] * dur, gain: 0.95, rate: rand(0.97, 1.03) }); if (n) this.reloadNodes.push(n); });
      if (wk === 'elites') [0, 1].forEach((i) => { const n = this.play(set[i], { at: times[i] * dur + 0.12, gain: 0.8, rate: rand(0.95, 1.05) }); if (n) this.reloadNodes.push(n); });
      return;
    }
    const kind = wk === 'ak' || wk === 'm4' ? 'rifle' : 'pistol';
    const k = dur;
    this.click(0.1 * k, 1900, 0.3);          // إخراج المخزن
    this.nz({ at: 0.16 * k, dur: 0.12, type: 'bandpass', f: 600, q: 1, g: 0.12 });
    this.click(0.55 * k, 2600, 0.42);         // إدخال المخزن
    this.click(0.6 * k, 1500, 0.25);
    if (kind === 'rifle') { this.click(0.82 * k, 2000, 0.4); this.click(0.88 * k, 2900, 0.35); }
    else this.click(0.86 * k, 3200, 0.35);    // سحب الأقسام
  },
  switchWpn() { this.nz({ dur: 0.12, type: 'bandpass', f: 900, q: 0.8, g: 0.14 }); this.click(0.08, 2600, 0.22); },
  STEPS: [0.01, 0.42, 0.73, 1.04, 1.36, 1.67, 2.08, 2.64, 3.05, 3.36, 3.67],
  step() {
    if (this.has('u_steps')) { this.stepI = ((this.stepI || 0) + 1 + Math.floor(Math.random() * 3)) % this.STEPS.length; this.play('u_steps', { off: this.STEPS[this.stepI], dur: 0.3, gain: 1.1 }); return; } this.nz({ dur: 0.09, type: 'lowpass', f: rand(420, 650), q: 0.8, g: 0.16, brown: false }); this.nz({ dur: 0.05, type: 'bandpass', f: 2500, q: 1, g: 0.03 }); },
  land() {
    if (this.has('u_jump')) { this.play('u_jump', { off: 0.75, gain: 1 }); return; } this.nz({ dur: 0.16, type: 'lowpass', f: 380, q: 0.9, g: 0.35 }); },
  jump() {
    if (this.has('u_jump')) { this.play('u_jump', { off: 0, dur: 0.68, gain: 1 }); return; } this.nz({ dur: 0.1, type: 'bandpass', f: 700, q: 0.8, g: 0.08 }); },
  hurt() {
    this.nz({ dur: 0.18, type: 'lowpass', f: 420, q: 1, g: 0.7 });
    this.nz({ dur: 0.1, type: 'bandpass', f: 1200, q: 1.5, g: 0.25 });
    this.tone({ dur: 0.18, f: 70, f2: 40, g: 0.5 });
  },
  boardHit() {
    this.tone({ dur: 0.14, f: 1350, f2: 1200, g: 0.12, type: 'triangle' });
    this.tone({ dur: 0.1, f: 2300, g: 0.06 });
    this.nz({ dur: 0.05, type: 'bandpass', f: 3000, q: 2, g: 0.2 });
  },
  hitBody() { this.tone({ dur: 0.08, f: 3400, g: 0.05, type: 'triangle' }); this.nz({ dur: 0.04, type: 'highpass', f: 4000, g: 0.12 }); },
  impact() { this.nz({ dur: 0.06, type: 'bandpass', f: rand(1500, 2600), q: 1.4, g: 0.05 }); },
  correct() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone({ at: i * 0.085, dur: 0.45, f, g: 0.18, type: 'triangle' }));
    this.tone({ at: 0.34, dur: 0.7, f: 1318.5, g: 0.1, type: 'sine' });
  },
  wrong() {
    this.tone({ dur: 0.22, f: 220, f2: 180, g: 0.2, type: 'square' });
    this.tone({ at: 0.22, dur: 0.38, f: 165, f2: 110, g: 0.2, type: 'square' });
  },
  whiz(pos) {
    if (!this.ctx) return;
    const p = this.panner(pos, 3, 1.6);
    this.nz({ dur: 0.22, type: 'bandpass', f: 3200, f2: 1100, q: 2.5, g: 0.35, dest: p });
  },
  planeGun(pos) {
    if (!this.ctx) return;
    const p = this.panner(pos, 14, 1.0);
    if (this.has('far_1')) { this.play(pick(['far_1', 'far_2']), { dest: p, gain: 1.15, rate: rand(0.86, 1.0), rev: 0.22 }); return; }
    this.nz({ dur: 0.08, type: 'lowpass', f: 1800, f2: 400, g: 0.9, dest: p });
    this.tone({ dur: 0.07, f: 160, f2: 60, g: 0.5, dest: p });
  },
  rocket(pos) {
    if (!this.ctx) return;
    const p = this.panner(pos, 14, 1.0);
    this.nz({ dur: 0.9, type: 'bandpass', f: 600, f2: 1500, q: 0.7, g: 0.7, dest: p });
  },
  grenadeBoom(pos) {
    if (!this.ctx) return;
    if (this.has('u_boom')) { this.play('u_boom', { gain: 1.2, dest: this.panner(pos, 22, 0.6) }); return; }
    this.explosion(pos, 0.9);
  },
  explosion(pos, big = 1) {
    if (!this.ctx) return;
    const p = pos ? this.panner(pos, 18, 0.9) : this.sfxBus;
    if (this.has('far_1')) {
      this.play('far_1', { dest: p, gain: 1.4, rate: 0.34 * rand(0.9, 1.1), rev: 0.55 });
      this.play('far_2', { dest: p, gain: 0.9, rate: 0.52 * rand(0.9, 1.1), rev: 0.3 });
    }
    this.nz({ dur: 1.4 * big, type: 'lowpass', f: 1600, f2: 120, q: 0.6, g: 0.8, dest: p, atk: 0.004 });
    this.tone({ dur: 0.8 * big, f: 70, f2: 24, g: 1.0, dest: p });
    this.nz({ at: 0.05, dur: 1.8 * big, type: 'lowpass', f: 400, f2: 80, q: 0.5, g: 0.5, dest: p, brown: true });
  },
  pin() { this.click(0, 3400, 0.3); this.tone({ at: 0.02, dur: 0.25, f: 4200, g: 0.04 }); },
  throwWhoosh() { this.nz({ dur: 0.3, type: 'bandpass', f: 400, f2: 1400, q: 1.2, g: 0.25 }); },
  ui() { this.tone({ dur: 0.06, f: 900, g: 0.08, type: 'triangle' }); },
  uiSelect() { this.tone({ dur: 0.08, f: 660, g: 0.1, type: 'triangle' }); this.tone({ at: 0.06, dur: 0.12, f: 990, g: 0.1, type: 'triangle' }); },
  win() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => this.tone({ at: i * 0.12, dur: 0.5, f, g: 0.16, type: 'triangle' }));
    [523.25, 659.25, 783.99].forEach((f) => this.tone({ at: 0.86, dur: 1.4, f, g: 0.1, type: 'sine' }));
  },
  lose() {
    [392, 349.2, 311.1, 261.6].forEach((f, i) => this.tone({ at: i * 0.22, dur: 0.6, f, g: 0.16, type: 'triangle' }));
  },
  countdown(final) { this.tone({ dur: final ? 0.4 : 0.15, f: final ? 1046 : 660, g: 0.15, type: 'triangle' }); },
  // ===== محرك الطائرة (صوت مستمر موضعي) =====
  engine(pos) {
    if (!this.ctx) return null;
    const ctx = this.ctx;
    const p = this.panner(pos, 12, 1.2);
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(p);
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.8;
    src.connect(bp); bp.connect(g);
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 78;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340;
    const og = ctx.createGain(); og.gain.value = 0.5;
    osc.connect(lp); lp.connect(og); og.connect(g);
    src.start(); osc.start();
    g.gain.setTargetAtTime(0.5, ctx.currentTime, 0.5);
    return {
      update(x, y, z, speed) {
        const t = ctx.currentTime;
        if (p.positionX) { p.positionX.setTargetAtTime(x, t, 0.05); p.positionY.setTargetAtTime(y, t, 0.05); p.positionZ.setTargetAtTime(z, t, 0.05); }
        else p.setPosition(x, y, z);
        osc.frequency.setTargetAtTime(72 + speed * 1.6, t, 0.2);
        bp.frequency.setTargetAtTime(480 + speed * 12, t, 0.2);
      },
      stop() {
        const t = ctx.currentTime;
        g.gain.setTargetAtTime(0.0001, t, 0.4);
        setTimeout(() => { try { src.stop(); osc.stop(); p.disconnect(); } catch (e) { /* */ } }, 2500);
      },
    };
  },
};

// ---- 03_textures ----
// ===================== الخامات المرسومة برمجياً =====================
let MAX_ANISO = 4;
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texFrom(c, opts = {}) {
  const t = new THREE.CanvasTexture(c);
  if (opts.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = opts.aniso || MAX_ANISO;
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
function grain(x, w, h, amt, colorAmt = 0) {
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() * 2 - 1) * amt;
    d[i] += n + (Math.random() * 2 - 1) * colorAmt;
    d[i + 1] += n;
    d[i + 2] += n + (Math.random() * 2 - 1) * colorAmt;
  }
  x.putImageData(img, 0, 0);
}
// بقعة دائرية متكررة الحواف (لتكرار الخامة بلا فواصل)
function blot(x, w, h, cx, cy, r, color, a) {
  for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
    const px = cx + ox * w, py = cy + oy * h;
    if (px + r < 0 || px - r > w || py + r < 0 || py - r > h) continue;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${color},${a})`);
    g.addColorStop(1, `rgba(${color},0)`);
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
}
function crackLine(x, sx, sy, len, col, wid) {
  x.strokeStyle = col; x.lineWidth = wid; x.beginPath(); x.moveTo(sx, sy);
  let ang = rand(0, Math.PI * 2), px = sx, py = sy;
  for (let i = 0; i < len; i++) {
    ang += rand(-0.6, 0.6); px += Math.cos(ang) * 4; py += Math.sin(ang) * 4; x.lineTo(px, py);
  }
  x.stroke();
}

const TEX = {};

function makeTextures() {
  // ---------- حجر رملي ----------
  TEX.sandstone = (() => {
    const W = 512, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#978d77'; x.fillRect(0, 0, W, H);
    let y = 0; const rows = [];
    while (y < H) { let rh = randInt(24, 36); if (H - y < 44) rh = H - y; rows.push([y, rh]); y += rh; }
    const block = (bx, by, bw, bh, r, g, b) => {
      const m = 2;
      x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(bx + m, by + m, bw - 2 * m, bh - 2 * m);
      for (let i = 0; i < 5; i++) {
        const k = rand(0.78, 1.1);
        x.fillStyle = `rgba(${(r * k) | 0},${(g * k) | 0},${(b * k * 0.97) | 0},${rand(0.15, 0.4)})`;
        x.fillRect(bx + m + rand(0, bw * 0.7), by + m + rand(0, bh * 0.6), rand(4, bw * 0.55), rand(3, bh * 0.55));
      }
      x.fillStyle = 'rgba(255,246,222,0.28)'; x.fillRect(bx + m, by + m, bw - 2 * m, 2);
      x.fillStyle = 'rgba(70,52,28,0.38)'; x.fillRect(bx + m, by + bh - m - 2, bw - 2 * m, 2);
      x.fillStyle = 'rgba(70,52,28,0.22)'; x.fillRect(bx + bw - m - 2, by + m, 2, bh - 2 * m);
      if (Math.random() < 0.3) { x.fillStyle = 'rgba(90,70,40,0.35)'; x.beginPath(); x.arc(bx + rand(5, bw - 5), by + rand(5, bh - 5), rand(1.5, 4), 0, 7); x.fill(); }
    };
    for (const [ry, rh] of rows) {
      let bx = -randInt(0, 60);
      while (bx < W) {
        const bw = randInt(44, 104);
        const tone = rand(0.84, 1.08);
        const r = Math.round(214 * tone + rand(-6, 6)), g = Math.round(203 * tone + rand(-6, 6)), b = Math.round(174 * tone + rand(-8, 8));
        block(bx, ry, bw, rh, r, g, b);
        if (bx + bw > W) block(bx - W, ry, bw, rh, r, g, b);
        if (bx < 0) block(bx + W, ry, bw, rh, r, g, b);
        bx += bw;
      }
    }
    for (let i = 0; i < 18; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(30, 120), Math.random() < 0.5 ? '110,90,60' : '235,225,200', rand(0.05, 0.14));
    grain(x, W, H, 9, 3);
    return texFrom(c);
  })();

  // ---------- لياسة ----------
  TEX.plaster = (() => {
    const W = 512, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#e1d8c3'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(20, 140), Math.random() < 0.55 ? '170,156,128' : '246,240,226', rand(0.06, 0.18));
    for (let i = 0; i < 6; i++) { // آثار مياه
      const sx = rand(0, W), sw = rand(8, 40);
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(120,100,70,0.18)'); g.addColorStop(1, 'rgba(120,100,70,0)');
      x.fillStyle = g; x.fillRect(sx, 0, sw, rand(H * 0.3, H));
    }
    for (let i = 0; i < 7; i++) crackLine(x, rand(0, W), rand(0, H), randInt(6, 20), 'rgba(90,72,48,0.45)', 1);
    // مواضع سقطت فيها اللياسة فظهر الطوب
    for (let k = 0; k < 3; k++) {
      const px = rand(40, W - 160), py = rand(40, H - 120), pw = rand(70, 140), ph = rand(40, 90);
      x.save(); x.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.35) { const rr = 1 + rand(-0.25, 0.25); x.lineTo(px + pw / 2 + Math.cos(a) * pw / 2 * rr, py + ph / 2 + Math.sin(a) * ph / 2 * rr); }
      x.closePath(); x.clip();
      x.fillStyle = '#8f846d'; x.fillRect(px - 10, py - 10, pw + 20, ph + 20);
      for (let ry = py - 10; ry < py + ph + 10; ry += 13) for (let rx = px - 10 - ((ry / 13) % 2) * 14; rx < px + pw + 10; rx += 28) {
        const t = rand(0.85, 1.05); x.fillStyle = `rgb(${(196 * t) | 0},${(176 * t) | 0},${(140 * t) | 0})`; x.fillRect(rx + 1.5, ry + 1.5, 25, 10);
      }
      x.restore();
      x.strokeStyle = 'rgba(120,105,80,0.6)'; x.lineWidth = 2; x.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.35) { const rr = 1.02 + rand(-0.2, 0.2); x.lineTo(px + pw / 2 + Math.cos(a) * pw / 2 * rr, py + ph / 2 + Math.sin(a) * ph / 2 * rr); }
      x.closePath(); x.stroke();
    }
    grain(x, W, H, 7, 2);
    return texFrom(c);
  })();

  // ---------- أرض رملية ----------
  TEX.ground = (() => {
    const W = 1024, H = 1024, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#cbbfa3'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(60, 260), '138,124,100', rand(0.05, 0.15));
    for (let i = 0; i < 60; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(40, 200), '238,232,216', rand(0.06, 0.2));
    for (let i = 0; i < 120; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(8, 40), '112,100,80', rand(0.06, 0.16));
    for (let i = 0; i < 900; i++) { // حصى
      const px = rand(0, W), py = rand(0, H), r = rand(0.8, 2.6);
      x.fillStyle = 'rgba(70,58,40,0.35)'; x.beginPath(); x.ellipse(px + 1, py + 1, r, r * 0.8, 0, 0, 7); x.fill();
      const t = randInt(150, 220); x.fillStyle = `rgba(${t},${t - 12},${t - 32},0.85)`; x.beginPath(); x.ellipse(px, py, r, r * 0.8, 0, 0, 7); x.fill();
    }
    for (let i = 0; i < 14; i++) crackLine(x, rand(0, W), rand(0, H), randInt(10, 30), 'rgba(95,80,58,0.35)', 1.2);
    grain(x, W, H, 12, 3);
    return texFrom(c);
  })();

  // ---------- خرسانة ----------
  TEX.concrete = (() => {
    const W = 512, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#bcb4a2'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(20, 120), Math.random() < 0.6 ? '110,98,78' : '210,200,180', rand(0.06, 0.2));
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(60,52,40,${rand(0.1, 0.4)})`; x.fillRect(rand(0, W), rand(0, H), rand(1, 3), rand(1, 3)); }
    for (let i = 0; i < 5; i++) crackLine(x, rand(0, W), rand(0, H), randInt(8, 22), 'rgba(70,60,45,0.5)', 1);
    grain(x, W, H, 10, 2);
    return texFrom(c);
  })();

  // ---------- صناديق خشبية فاتحة ----------
  TEX.crate = (() => {
    const W = 256, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#d9bd88'; x.fillRect(0, 0, W, H);
    const planks = 4, ph = H / planks;
    for (let i = 0; i < planks; i++) {
      const tone = rand(0.92, 1.06);
      x.fillStyle = `rgb(${(222 * tone) | 0},${(193 * tone) | 0},${(140 * tone) | 0})`;
      x.fillRect(0, i * ph + 1, W, ph - 2);
      for (let k = 0; k < 9; k++) { // عروق الخشب
        x.strokeStyle = `rgba(150,110,60,${rand(0.12, 0.3)})`; x.lineWidth = rand(0.6, 1.4);
        x.beginPath();
        const y0 = i * ph + rand(4, ph - 4), amp = rand(1, 4), fr = rand(0.01, 0.04), ph0 = rand(0, 6);
        for (let px = 0; px <= W; px += 4) x.lineTo(px, y0 + Math.sin(px * fr + ph0) * amp);
        x.stroke();
      }
      x.fillStyle = 'rgba(110,80,40,0.55)'; x.fillRect(0, i * ph, W, 2);
    }
    // إطار
    x.strokeStyle = 'rgba(150,115,65,0.9)'; x.lineWidth = 16; x.strokeRect(8, 8, W - 16, H - 16);
    x.strokeStyle = 'rgba(90,65,30,0.6)'; x.lineWidth = 2; x.strokeRect(16, 16, W - 32, H - 32); x.strokeRect(1, 1, W - 2, H - 2);
    x.fillStyle = '#5a4a38';
    [[10, 10], [W - 10, 10], [10, H - 10], [W - 10, H - 10], [W / 2, 10], [W / 2, H - 10], [10, H / 2], [W - 10, H / 2]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.2, 0, 7); x.fill(); });
    for (let i = 0; i < 10; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 50), '120,90,50', rand(0.05, 0.12));
    grain(x, W, H, 8, 2);
    return texFrom(c);
  })();

  TEX.pallet = (() => {
    const W = 128, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#2b2116'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) { x.fillStyle = `rgb(${randInt(110, 135)},${randInt(82, 98)},${randInt(52, 64)})`; x.fillRect(0, i * 26 + 2, W, 20); }
    grain(x, W, H, 12);
    return texFrom(c);
  })();

  // ---------- أكياس رمل ----------
  TEX.sandbag = (() => {
    const W = 256, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#bfa77a'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(110,90,55,0.22)'; x.lineWidth = 1;
    for (let i = 0; i < W; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
    for (let i = 0; i < H; i += 3) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    for (let i = 0; i < 16; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 40), Math.random() < 0.5 ? '110,90,55' : '230,215,180', rand(0.08, 0.2));
    x.strokeStyle = 'rgba(80,60,35,0.55)'; x.lineWidth = 2; x.setLineDash([4, 3]);
    x.beginPath(); x.moveTo(0, H * 0.12); x.lineTo(W, H * 0.12); x.stroke(); x.setLineDash([]);
    grain(x, W, H, 10);
    return texFrom(c);
  })();

  // ---------- براميل ----------
  const barrel = (r, g, b, rusty) => {
    const W = 256, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 60), Math.random() < 0.6 ? '110,60,30' : '255,255,255', rand(0.05, rusty ? 0.35 : 0.14));
    for (let i = 0; i < 40; i++) { // سيلان صدأ
      const sx = rand(0, W), sy = rand(0, H * 0.7), len = rand(10, 80);
      const gr = x.createLinearGradient(0, sy, 0, sy + len);
      gr.addColorStop(0, `rgba(120,58,25,${rand(0.15, rusty ? 0.6 : 0.35)})`); gr.addColorStop(1, 'rgba(120,58,25,0)');
      x.fillStyle = gr; x.fillRect(sx, sy, rand(1, 4), len);
    }
    const rib = (y) => {
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, y, W, 7);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, y - 3, W, 3);
    };
    rib(H * 0.33); rib(H * 0.66);
    x.fillStyle = 'rgba(30,20,10,0.5)'; x.fillRect(0, 0, W, 8); x.fillRect(0, H - 10, W, 10);
    const gr = x.createLinearGradient(0, H * 0.75, 0, H);
    gr.addColorStop(0, 'rgba(90,70,45,0)'); gr.addColorStop(1, 'rgba(90,70,45,0.55)');
    x.fillStyle = gr; x.fillRect(0, H * 0.75, W, H * 0.25);
    grain(x, W, H, 8);
    return texFrom(c);
  };
  TEX.barrelBlue = barrel(64, 126, 158, false);
  TEX.barrelWhite = barrel(206, 205, 196, false);
  TEX.barrelRust = barrel(112, 56, 32, true);
  TEX.barrelTop = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#5b4a3a'; x.fillRect(0, 0, W, W);
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3;
    [56, 44, 30].forEach((r) => { x.beginPath(); x.arc(64, 64, r, 0, 7); x.stroke(); });
    x.fillStyle = '#3a2e24'; x.beginPath(); x.arc(84, 44, 7, 0, 7); x.fill();
    for (let i = 0; i < 12; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(6, 30), '130,70,30', rand(0.1, 0.4));
    grain(x, W, W, 10);
    return texFrom(c);
  })();

  // ---------- واجهة محل خضراء ----------
  TEX.shopFront = (() => {
    const W = 512, H = 256, c = cnv(W, H), x = c.getContext('2d');
    const frame = '#2d6a5c';
    x.fillStyle = frame; x.fillRect(0, 0, W, H);
    const glass = (gx, gy, gw, gh) => {
      const g = x.createLinearGradient(gx, gy, gx + gw, gy + gh);
      g.addColorStop(0, '#1d2d31'); g.addColorStop(0.45, '#33484c'); g.addColorStop(0.55, '#24363a'); g.addColorStop(1, '#162226');
      x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
      x.fillStyle = 'rgba(255,255,255,0.06)';
      x.beginPath(); x.moveTo(gx + gw * 0.2, gy); x.lineTo(gx + gw * 0.45, gy); x.lineTo(gx + gw * 0.15, gy + gh); x.lineTo(gx, gy + gh); x.closePath(); x.fill();
    };
    const cols = [[10, 110], [128, 110], [246, 110]];
    cols.forEach(([gx, gw]) => { glass(gx, 12, gw, 70); glass(gx, 92, gw, 150); });
    glass(372, 12, 128, 70);
    x.fillStyle = '#1b2c2b'; x.fillRect(372, 92, 128, 164); // باب
    glass(384, 104, 104, 90);
    x.fillStyle = '#c9c1aa'; x.fillRect(470, 180, 10, 4);
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3);
    grain(x, W, H, 7);
    return texFrom(c, { repeat: false });
  })();

  // ---------- باب معدني منزلق ----------
  TEX.shutter = (() => {
    const W = 256, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#9d9a90'; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8) {
      x.fillStyle = 'rgba(40,40,40,0.35)'; x.fillRect(0, y, W, 2);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, y + 2, W, 1);
    }
    for (let i = 0; i < 20; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 60), Math.random() < 0.5 ? '110,80,50' : '60,60,60', rand(0.06, 0.2));
    x.fillStyle = 'rgba(40,40,40,0.6)'; x.fillRect(0, H - 14, W, 14);
    grain(x, W, H, 8);
    return texFrom(c, { repeat: false });
  })();

  // ---------- نوافذ (أطلس من 4 أنواع) ----------
  TEX.windows = (() => {
    const W = 512, H = 256, c = cnv(W, H), x = c.getContext('2d');
    const cell = (i, draw) => { x.save(); x.translate(i * 128, 0); draw(); x.restore(); };
    const glassFill = (gx, gy, gw, gh) => {
      const g = x.createLinearGradient(gx, gy, gx + gw, gy + gh);
      g.addColorStop(0, '#1b2328'); g.addColorStop(0.5, '#3a4a52'); g.addColorStop(1, '#141a1e');
      x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
    };
    cell(0, () => { // زجاج بإطار فاتح
      x.fillStyle = '#d9d2c0'; x.fillRect(4, 4, 120, 248);
      glassFill(16, 16, 96, 224);
      x.fillStyle = '#d9d2c0'; x.fillRect(60, 16, 8, 224); x.fillRect(16, 110, 96, 8);
    });
    cell(1, () => { // درف خشبية زرقاء مغلقة
      x.fillStyle = '#41606e'; x.fillRect(4, 4, 120, 248);
      for (let y = 12; y < 244; y += 10) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(10, y, 108, 3); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(10, y + 3, 108, 2); }
      x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(62, 4, 4, 248);
      for (let i = 0; i < 10; i++) blot(x, 128, 256, rand(0, 128), rand(0, 256), rand(8, 30), '200,200,190', rand(0.08, 0.2));
    });
    cell(2, () => { // زجاج مع حماية حديدية
      x.fillStyle = '#6b5a45'; x.fillRect(4, 4, 120, 248);
      glassFill(14, 14, 100, 228);
      x.fillStyle = '#2a2a2a';
      for (let i = 0; i < 6; i++) x.fillRect(18 + i * 18, 14, 4, 228);
      x.fillRect(14, 60, 100, 4); x.fillRect(14, 190, 100, 4);
    });
    cell(3, () => { // درف خضراء نصف مفتوحة
      x.fillStyle = '#2f5a48'; x.fillRect(4, 4, 120, 248);
      glassFill(30, 14, 68, 228);
      for (let y = 12; y < 244; y += 10) { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(6, y, 22, 3); x.fillRect(100, y, 22, 3); }
    });
    grain(x, W, H, 6);
    return texFrom(c, { repeat: false });
  })();

  // ---------- درابزين الشرفة المزخرف ----------
  TEX.balcony = (() => {
    const W = 256, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    const col = '#8c7556';
    x.fillStyle = col; x.fillRect(0, 0, W, 14); x.fillRect(0, H - 12, W, 12);
    x.strokeStyle = col; x.lineWidth = 6;
    for (let i = 0; i <= 8; i++) { const px = i * 32; x.beginPath(); x.moveTo(px, 14); x.lineTo(px, H - 12); x.stroke(); }
    x.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const cx = i * 32 + 16, cy = 64;
      x.beginPath(); x.moveTo(cx, cy - 34); x.lineTo(cx + 13, cy); x.lineTo(cx, cy + 34); x.lineTo(cx - 13, cy); x.closePath(); x.stroke();
      x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.stroke();
    }
    const img = x.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) { const n = rand(-14, 14); d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(img, 0, 0);
    return texFrom(c);
  })();

  // ---------- ملصقات جدارية ----------
  TEX.posters = (() => {
    const W = 512, H = 176, c = cnv(W, H), x = c.getContext('2d');
    const cols = ['#c23b2a', '#2a6fb0', '#2f8a4a', '#b08a2a'];
    for (let i = 0; i < 4; i++) {
      x.save(); x.translate(i * 128, 0);
      x.fillStyle = '#e8e1cf'; x.fillRect(6, 6, 116, 164);
      x.fillStyle = cols[i]; x.fillRect(12, 12, 104, 34);
      x.fillStyle = 'rgba(40,40,40,0.75)';
      for (let k = 0; k < 9; k++) x.fillRect(rand(14, 30), 56 + k * 12, rand(60, 96), 4);
      for (let k = 0; k < 6; k++) blot(x, 128, 176, rand(0, 128), rand(0, 176), rand(8, 30), '140,120,80', rand(0.08, 0.25));
      x.restore();
    }
    grain(x, W, H, 6);
    return texFrom(c, { repeat: false });
  })();

  // ---------- عبارات على الجدران ----------
  TEX.graffiti = (() => {
    const W = 512, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    const words = [['العلم نور', 70, 140, '#b0261d'], ['اقرأ', 400, 90, '#1f5fa0']];
    words.forEach(([t, px, py, col]) => {
      x.font = `900 64px ${FONT}`; x.textAlign = 'center'; x.direction = 'rtl';
      x.fillStyle = col; x.globalAlpha = 0.78;
      x.save(); x.translate(px + 120 * (t === 'اقرأ' ? 0 : 1), py); x.rotate(-0.06); x.fillText(t, 0, 0); x.restore();
    });
    x.globalAlpha = 1;
    return texFrom(c, { repeat: false });
  })();

  // ---------- النخيل ----------
  TEX.frond = (() => {
    const W = 128, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    for (let i = 0; i < 110; i++) {
      const t = i / 110, y = 14 + t * (H - 22);
      const len = (1 - Math.pow(t - 0.35, 2) * 1.6) * 60;
      const g = (88 + t * 38 + rand(-10, 10)) | 0;
      const dry = Math.random() < 0.12;
      x.strokeStyle = dry ? `rgb(${rand(140, 165) | 0},${rand(118, 135) | 0},${rand(62, 80) | 0})` : `rgb(${(62 + t * 28) | 0},${g},${(38 + t * 10) | 0})`;
      x.lineWidth = rand(3.5, 6.5);
      x.beginPath(); x.moveTo(64, y); x.lineTo(64 - len, y + len * 0.55); x.stroke();
      x.beginPath(); x.moveTo(64, y); x.lineTo(64 + len, y + len * 0.55); x.stroke();
    }
    x.strokeStyle = '#7c7a3a'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, H); x.stroke();
    return texFrom(c, { repeat: false });
  })();
  TEX.trunk = (() => {
    const W = 64, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#7a6750'; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 12) {
      x.fillStyle = 'rgba(40,30,20,0.5)'; x.fillRect(0, y, W, 3);
      x.fillStyle = 'rgba(200,180,150,0.2)'; x.fillRect(0, y + 3, W, 2);
      for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(50,40,25,0.3)'; x.fillRect(rand(0, W), y + 4, rand(4, 10), 6); }
    }
    grain(x, W, H, 10);
    return texFrom(c);
  })();

  // ---------- قبة/قوس ----------
  TEX.dome = TEX.plaster;
  makeExtraTextures();

  // ---------- ثقب الرصاصة ----------
  TEX.hole = (() => {
    const W = 64, c = cnv(W, W), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(15,12,10,1)'); g.addColorStop(0.25, 'rgba(25,20,15,0.95)'); g.addColorStop(0.45, 'rgba(60,50,40,0.6)'); g.addColorStop(1, 'rgba(60,50,40,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, W);
    x.strokeStyle = 'rgba(20,15,10,0.6)'; x.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { const a = rand(0, 7); x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * rand(12, 22), 32 + Math.sin(a) * rand(12, 22)); x.stroke(); }
    return texFrom(c, { repeat: false });
  })();

  // ---------- أطلس الجسيمات ----------
  TEX.particles = (() => {
    const W = 256, c = cnv(W, W), x = c.getContext('2d');
    x.clearRect(0, 0, W, W);
    // 0: دخان
    (() => {
      const ox = 0, oy = 0;
      for (let i = 0; i < 26; i++) {
        const px = ox + 64 + rand(-26, 26), py = oy + 64 + rand(-26, 26), r = rand(18, 36);
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(ox, oy, 128, 128);
      }
    })();
    // 1: شرارة/وهج
    (() => {
      const ox = 128, oy = 0;
      const g = x.createRadialGradient(ox + 64, oy + 64, 0, ox + 64, oy + 64, 62);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,240,200,0.9)'); g.addColorStop(0.4, 'rgba(255,200,120,0.3)'); g.addColorStop(1, 'rgba(255,160,60,0)');
      x.fillStyle = g; x.fillRect(ox, oy, 128, 128);
    })();
    // 2: لهب
    (() => {
      const ox = 0, oy = 128;
      for (let i = 0; i < 18; i++) {
        const px = ox + 64 + rand(-22, 22), py = oy + 64 + rand(-22, 22), r = rand(16, 34);
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, 'rgba(255,250,220,0.55)'); g.addColorStop(0.4, 'rgba(255,190,90,0.35)'); g.addColorStop(1, 'rgba(255,90,20,0)');
        x.fillStyle = g; x.fillRect(ox, oy, 128, 128);
      }
    })();
    // 3: شظية
    (() => {
      const ox = 128, oy = 128;
      x.fillStyle = 'rgba(255,255,255,1)';
      x.beginPath();
      const n = 7;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = rand(26, 50); x.lineTo(ox + 64 + Math.cos(a) * r, oy + 64 + Math.sin(a) * r); }
      x.closePath(); x.fill();
    })();
    return texFrom(c, { repeat: false, srgb: false });
  })();

  // ---------- وميض الفوهة ----------
  TEX.flash = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.translate(64, 64);
    for (let i = 0; i < 7; i++) {
      x.rotate((Math.PI * 2) / 7 + rand(-0.2, 0.2));
      const len = rand(40, 62);
      const g = x.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(1, 'rgba(255,140,30,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, -7); x.lineTo(len, 0); x.lineTo(0, 7); x.closePath(); x.fill();
    }
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 34);
    g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.5, 'rgba(255,200,100,0.7)'); g.addColorStop(1, 'rgba(255,120,30,0)');
    x.fillStyle = g; x.fillRect(-64, -64, 128, 128);
    return texFrom(c, { repeat: false, srgb: false });
  })();

  // ---------- خامات الأسلحة والشخصيات ----------
  TEX.gunMetal = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#4a4b4e'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 30; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(4, 24), Math.random() < 0.5 ? '28,28,30' : '125,125,128', rand(0.08, 0.25));
    grain(x, W, W, 10);
    return texFrom(c);
  })();
  TEX.wood = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#8b4a24'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = `rgba(${randInt(50, 80)},${randInt(22, 36)},10,${rand(0.2, 0.5)})`; x.lineWidth = rand(0.8, 2.2);
      x.beginPath(); const y0 = rand(0, W), amp = rand(1, 4), fr = rand(0.03, 0.08), p0 = rand(0, 6);
      for (let px = 0; px <= W; px += 3) x.lineTo(px, y0 + Math.sin(px * fr + p0) * amp);
      x.stroke();
    }
    for (let i = 0; i < 8; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(10, 40), '190,110,60', rand(0.08, 0.2));
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.rail = (() => {
    const W = 128, H = 64, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#2b2c2e'; x.fillRect(0, 0, W, H);
    for (let i = 4; i < W; i += 12) { x.fillStyle = '#121314'; x.fillRect(i, 8, 6, H - 16); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(i + 6, 8, 1, H - 16); }
    grain(x, W, H, 6);
    return texFrom(c);
  })();
  TEX.plaid = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#b89a6e'; x.fillRect(0, 0, W, W);
    x.globalAlpha = 0.45;
    for (let i = 0; i < W; i += 32) {
      x.fillStyle = '#6b4a2e'; x.fillRect(i, 0, 10, W); x.fillRect(0, i, W, 10);
      x.fillStyle = '#e9dcc2'; x.fillRect(i + 18, 0, 3, W); x.fillRect(0, i + 18, W, 3);
      x.fillStyle = '#8a2f22'; x.fillRect(i + 24, 0, 2, W); x.fillRect(0, i + 24, W, 2);
    }
    x.globalAlpha = 1;
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.fabricDark = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#2a3242'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 40; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(6, 22), Math.random() < 0.5 ? '18,22,30' : '60,70,88', rand(0.1, 0.35));
    x.strokeStyle = 'rgba(0,0,0,0.15)';
    for (let i = 0; i < W; i += 2) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 8, W); x.stroke(); }
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.glove = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#26272a'; x.fillRect(0, 0, W, W);
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1;
    for (let i = 0; i < W; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    for (let i = 0; i < 18; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(6, 26), '80,80,84', rand(0.1, 0.3));
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.skin = (() => {
    const W = 64, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#b98461'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 20; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(4, 16), Math.random() < 0.5 ? '150,95,65' : '210,160,125', rand(0.1, 0.25));
    grain(x, W, W, 5);
    return texFrom(c);
  })();
}

// لوحة نصية (لافتة)
function signTexture(text, bg, fg, w = 512, h = 150, border = '#ffffff') {
  const c = cnv(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = border; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12);
  const fit = fitText(x, text, w - 50, h - 30, 96, 30, 900);
  drawCenteredLines(x, fit, w / 2, h / 2, fg);
  for (let i = 0; i < 8; i++) blot(x, w, h, rand(0, w), rand(0, h), rand(10, 50), '90,70,40', rand(0.05, 0.15));
  grain(x, w, h, 6);
  return texFrom(c, { repeat: false });
}

// ===== خرائط التضاريس (normal maps) من سطوع الخامة =====
function normalFromCanvas(src, strength = 2.5, blur = 1) {
  const w = src.width, h = src.height;
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  let L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (sd[i * 4] * 0.299 + sd[i * 4 + 1] * 0.587 + sd[i * 4 + 2] * 0.114) / 255;
  for (let b = 0; b < blur; b++) {
    const T = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = ((y + h - 1) % h) * w, y1 = y * w, y2 = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const x0 = (x + w - 1) % w, x2 = (x + 1) % w;
        T[y1 + x] = (L[y0 + x0] + L[y0 + x] + L[y0 + x2] + L[y1 + x0] + L[y1 + x] * 2 + L[y1 + x2] + L[y2 + x0] + L[y2 + x] + L[y2 + x2]) / 10;
      }
    }
    L = T;
  }
  const c = cnv(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) {
    const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, yr = y * w;
    for (let xx = 0; xx < w; xx++) {
      const nx = (L[yr + (xx + w - 1) % w] - L[yr + (xx + 1) % w]) * strength;
      const ny = (L[yd + xx] - L[yu + xx]) * strength;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const i = (yr + xx) * 4;
      d[i] = (nx * inv * 0.5 + 0.5) * 255; d[i + 1] = (ny * inv * 0.5 + 0.5) * 255; d[i + 2] = (inv * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  return texFrom(c, { srgb: false });
}

// غيوم (ضوضاء متكررة الحواف)
function makeCloudTexture() {
  const N = 256, c = cnv(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data;
  const grid = (g) => { const a = new Float32Array(g * g); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
  const octs = [[4, 0.5], [8, 0.25], [16, 0.13], [32, 0.07], [64, 0.04]].map(([g, a]) => ({ g, a, v: grid(g) }));
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
    let v = 0;
    for (const o of octs) {
      const fx = (xx / N) * o.g, fy = (y / N) * o.g;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
      const g = o.g, A = o.v;
      const a = A[(y0 % g) * g + (x0 % g)], b = A[(y0 % g) * g + ((x0 + 1) % g)];
      const cc = A[((y0 + 1) % g) * g + (x0 % g)], dd = A[((y0 + 1) % g) * g + ((x0 + 1) % g)];
      v += o.a * lerp(lerp(a, b, tx), lerp(cc, dd, tx), ty);
    }
    const i = (y * N + xx) * 4;
    d[i] = d[i + 1] = d[i + 2] = Math.min(255, v * 255); d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = texFrom(c, { srgb: false });
  t.anisotropy = 1;
  return t;
}

function makeExtraTextures() {
  // باب خشبي مقوّس
  TEX.door = (() => {
    const W = 128, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    x.save(); x.beginPath(); x.moveTo(0, H); x.lineTo(0, 64); x.arc(64, 64, 64, Math.PI, 0); x.lineTo(W, H); x.closePath(); x.clip();
    x.fillStyle = '#5a3a22'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${randInt(70, 100)},${randInt(42, 60)},${randInt(22, 34)},0.9)`; x.fillRect(i * 14 + 1, 0, 12, H); }
    x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(62, 0, 4, H);
    x.fillStyle = '#2a2a2a'; for (const yy of [110, 200]) x.fillRect(4, yy, W - 8, 7);
    x.fillStyle = '#1b1b1b'; for (let k = 0; k < 18; k++) { x.beginPath(); x.arc(10 + (k % 9) * 13.5, k < 9 ? 113 : 203, 2.2, 0, 7); x.fill(); }
    x.fillStyle = '#c9a646'; x.beginPath(); x.arc(52, 160, 4, 0, 7); x.fill(); x.beginPath(); x.arc(76, 160, 4, 0, 7); x.fill();
    for (let i = 0; i < 10; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(8, 30), '200,170,120', rand(0.05, 0.14));
    x.restore();
    grain(x, W, H, 8);
    return texFrom(c, { repeat: false });
  })();
  // مظلة قماشية مخططة
  TEX.awning = (() => {
    const W = 256, H = 128, c = cnv(W, H), x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e9e1c8' : '#2f6b4f'; x.fillRect(i * 32, 0, 32, H); }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(8, 40), '120,100,70', rand(0.05, 0.16));
    x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, H - 14); x.quadraticCurveTo(i * 32 + 16, H + 6, i * 32 + 32, H - 14); x.lineTo(i * 32 + 32, H); x.lineTo(i * 32, H); x.fill(); }
    grain(x, W, H, 8);
    return texFrom(c);
  })();
  // أعشاب جافة
  TEX.weeds = (() => {
    const W = 128, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) {
      const bx0 = rand(20, 108), len = rand(30, 110), lean = rand(-28, 28);
      x.strokeStyle = Math.random() < 0.6 ? `rgb(${randInt(150, 190)},${randInt(130, 160)},${randInt(80, 105)})` : `rgb(${randInt(90, 120)},${randInt(100, 125)},${randInt(50, 70)})`;
      x.lineWidth = rand(1.2, 2.6);
      x.beginPath(); x.moveTo(bx0, H); x.quadraticCurveTo(bx0 + lean * 0.3, H - len * 0.6, bx0 + lean, H - len); x.stroke();
    }
    return texFrom(c, { repeat: false });
  })();
  TEX.clouds = makeCloudTexture();
  // خرائط التضاريس
  TEX.nSandstone = normalFromCanvas(TEX.sandstone.image, 3.2, 1);
  TEX.nPlaster = normalFromCanvas(TEX.plaster.image, 1.6, 2);
  TEX.nGround = normalFromCanvas(TEX.ground.image, 2.4, 1);
  TEX.nConcrete = normalFromCanvas(TEX.concrete.image, 2.0, 1);
  TEX.nCrate = normalFromCanvas(TEX.crate.image, 3.0, 1);
  TEX.nSandbag = normalFromCanvas(TEX.sandbag.image, 2.5, 1);
  TEX.nShutter = normalFromCanvas(TEX.shutter.image, 3.0, 0);
}

// ---- assets ----
// ===================== تحميل المجسمات (ملفات منفصلة يحفظها المتصفح) =====================
const ASSETS = { weapons: {}, sounds: null, handsBin: null, handsMeta: null, weaponMeta: {"ak": {"name": "ak", "groups": {"mag": {"min": [-0.0144, -0.16, -0.1916], "max": [0.0144, 0.0324, -0.0482], "tris": 2432, "parts": 5}, "body": {"min": [-0.0245, -0.0974, -0.5503], "max": [0.0378, 0.0915, 0.3297], "tris": 14960, "parts": 60}}, "muzzle": [-0.0003, 0.0359, -0.5503], "tris": 17392, "sizeKB": 612}, "deagle": {"name": "deagle", "groups": {"body": {"min": [-0.0211, -0.0809, -0.1665], "max": [0.0163, 0.0702, 0.1035], "tris": 3847, "parts": 9}, "slide": {"min": [-0.0227, 0.0234, -0.136], "max": [0.0227, 0.0703, 0.0794], "tris": 2234, "parts": 4}, "mag": {"min": [-0.0109, -0.0849, 0.0087], "max": [0.0109, 0.043, 0.0756], "tris": 1586, "parts": 1}}, "muzzle": [0, 0.0512, -0.1665], "tris": 7667, "sizeKB": 296}}, charMeta: {"desert": {"forearm": [0.515999972820282, 0.2750000059604645, 0.18000000715255737], "hand": [0.40799999237060547, 0.27799999713897705, 0.2160000056028366], "upperarm": [0.6349999904632568, 0.3199999928474426, 0.0860000029206276]}} };
const b64ToBuffer = (b) => b;
const Assets = {
  weapons: {}, hands: null, loader: null, envMap: null,
  init() { this.loader = new THREE.GLTFLoader(); this.loader.setMeshoptDecoder(THREE.MeshoptDecoder); },
  async get(name, type) {
    for (let k = 0; ; k++) {
      try { const r = await fetch('assets/' + name + '?v=2612290315'); if (!r.ok) throw new Error(r.status); return await r[type || 'arrayBuffer'](); }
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

// ---- 04_world ----
// ===================== بناء الساحة =====================
const MAT = {};
const SUN_DIR = new V3(-0.48, 0.74, 0.47).normalize(); // اتجاه الشمس (من المشهد نحو الشمس)
const FOG_COLOR = 0xdcdedb;

// إظلام أسفل الجدران والأجسام قرب الأرض (إظلال محيطي تقريبي)
function wallAO(mat, k = 0.4) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n{ float vt = 1.0 - abs(vWN.y); diffuseColor.rgb *= mix(1.0, mix(' + (1 - k).toFixed(2) + ', 1.0, smoothstep(0.0, 1.45, vWP.y)), vt); }');
  };
  mat.customProgramCacheKey = () => 'wallao' + k;
  return mat;
}
function makeMaterials() {
  const L = (o, ao = 0.4) => wallAO(new THREE.MeshLambertMaterial(o), ao);
  const n = (t, k = 1) => ({ normalMap: t, normalScale: new THREE.Vector2(k, k) });
  MAT.ground = new THREE.MeshLambertMaterial(Object.assign({ map: TEX.ground }, n(TEX.nGround, 0.9)));
  MAT.sandstone = L(Object.assign({ map: TEX.sandstone }, n(TEX.nSandstone, 1.1)));
  MAT.sandstoneDark = L(Object.assign({ map: TEX.sandstone, color: 0xd8ccb4 }, n(TEX.nSandstone, 1.1)));
  MAT.plaster = L(Object.assign({ map: TEX.plaster }, n(TEX.nPlaster, 0.8)));
  MAT.plasterWarm = L(Object.assign({ map: TEX.plaster, color: 0xf4e4c6 }, n(TEX.nPlaster, 0.8)));
  MAT.plasterWhite = L(Object.assign({ map: TEX.plaster, color: 0xfff8ec }, n(TEX.nPlaster, 0.8)));
  MAT.concrete = L(Object.assign({ map: TEX.concrete }, n(TEX.nConcrete, 0.9)));
  MAT.crate = L(Object.assign({ map: TEX.crate }, n(TEX.nCrate, 1.0)), 0.35);
  MAT.pallet = L({ map: TEX.pallet });
  MAT.sandbag = L(Object.assign({ map: TEX.sandbag }, n(TEX.nSandbag, 1.0)));
  MAT.door = L({ map: TEX.door, alphaTest: 0.5 });
  MAT.awning = new THREE.MeshLambertMaterial({ map: TEX.awning, side: THREE.DoubleSide });
  MAT.weeds = new THREE.MeshLambertMaterial({ map: TEX.weeds, alphaTest: 0.4, side: THREE.DoubleSide });
  MAT.bulb = new THREE.MeshBasicMaterial({ color: 0xfff2c0 });
  MAT.dish = wallAO(new THREE.MeshLambertMaterial({ color: 0xe7e4dc, side: THREE.DoubleSide }), 0.2);
  MAT.barrelBlue = wallAO(new THREE.MeshStandardMaterial({ map: TEX.barrelBlue, roughness: 0.55, metalness: 0.35 }), 0.35);
  MAT.barrelWhite = wallAO(new THREE.MeshStandardMaterial({ map: TEX.barrelWhite, roughness: 0.55, metalness: 0.35 }), 0.35);
  MAT.barrelRust = wallAO(new THREE.MeshStandardMaterial({ map: TEX.barrelRust, roughness: 0.7, metalness: 0.3 }), 0.35);
  MAT.barrelTop = L({ map: TEX.barrelTop });
  MAT.shopFront = L({ map: TEX.shopFront });
  MAT.shutter = L(Object.assign({ map: TEX.shutter }, n(TEX.nShutter, 0.9)));
  MAT.windows = L({ map: TEX.windows });
  MAT.balcony = L({ map: TEX.balcony, alphaTest: 0.5, side: THREE.DoubleSide });
  MAT.posters = L({ map: TEX.posters });
  MAT.graffiti = L({ map: TEX.graffiti, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  MAT.frond = L({ map: TEX.frond, alphaTest: 0.45, side: THREE.DoubleSide });
  MAT.trunk = L({ map: TEX.trunk });
  MAT.darkMetal = L({ color: 0x3a3835 });
  MAT.metal = wallAO(new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.5, metalness: 0.45 }), 0.2);
  MAT.woodDark = L({ map: TEX.pallet, color: 0x9a8670 });
  MAT.car = L({ color: 0x9b8f6e });
  MAT.carDark = L({ color: 0x2b2a28 });
}

// إسقاط إحداثيات الخامة حسب العالم (لتكرار متناسق بلا تمطيط)
function worldUV(geo, scale) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let u, v;
    if (ny >= nx && ny >= nz) { u = x; v = z; }
    else if (nx >= nz) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u / scale; uv[i * 2 + 1] = v / scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function remapUV(geo, r) { // r = [u0,v0,u1,v1]
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1]));
}

class Builder {
  constructor() { this.parts = new Map(); this.colliders = []; this.noShadow = new Set(); }
  push(key, geo) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key).push(g);
  }
  // صندوق: x,z مركز، y القاعدة
  box(key, x, y, z, w, h, d, o = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (o.uvRect) remapUV(geo, o.uvRect);
    _m1.makeRotationY(o.ry || 0).setPosition(x, y + h / 2, z);
    geo.applyMatrix4(_m1);
    if (!o.faceUV) worldUV(geo, o.uvs || 3);
    this.push(key, geo);
    if (o.col !== false) this.collide(x, y, z, w, h, d, o.ry || 0, o.tag);
    return geo;
  }
  collide(x, y, z, w, h, d, ry = 0, tag) {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
    const b = { minX: x - hw, maxX: x + hw, minY: y, maxY: y + h, minZ: z - hd, maxZ: z + hd, tag };
    this.colliders.push(b);
    return b;
  }
  cyl(key, x, y, z, r0, r1, h, o = {}) {
    const geo = new THREE.CylinderGeometry(r1, r0, h, o.seg || 14, 1, !!o.open);
    if (o.rx || o.rz) { _m1.makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)); geo.applyMatrix4(_m1); }
    geo.translate(x, y + h / 2, z);
    if (o.worldUV) worldUV(geo, o.uvs || 3);
    this.push(key, geo);
    if (o.col) this.colliders.push({ cyl: true, x, z, r: Math.max(r0, r1), y0: y, y1: y + h, minX: x - r0, maxX: x + r0, minZ: z - r0, maxZ: z + r0, minY: y, maxY: y + h });
    return geo;
  }
  // لوح مسطح على وجه جدار: side = 'n','s','e','w'
  panel(key, side, cx, cy, cz, w, h, uvRect, off = 0.03) {
    const geo = new THREE.PlaneGeometry(w, h);
    if (uvRect) remapUV(geo, uvRect);
    const ry = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side];
    const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
    _m1.makeRotationY(ry).setPosition(cx + nx * off, cy, cz + nz * off);
    geo.applyMatrix4(_m1);
    this.push(key, geo);
  }
  finish(scene) {
    const meshes = [];
    for (const [key, list] of this.parts) {
      const merged = THREE.mergeGeometries(list, false);
      if (!merged) { console.warn('merge failed', key); continue; }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, MAT[key]);
      mesh.castShadow = !this.noShadow.has(key);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      meshes.push(mesh);
    }
    return meshes;
  }
}

const WIN = (i) => [i / 4, 0, (i + 1) / 4, 1];
const POSTER = (i) => [i / 4, 0, (i + 1) / 4, 1];

// مبنى مع تفاصيل
function building(B, o) {
  const { x0, x1, z0, z1, h } = o;
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const mat = o.mat || 'sandstone';
  B.box(mat, cx, 0, cz, w, h, d, { uvs: o.uvs || 3.2 });
  // حافة السطح
  if (o.parapet !== false) {
    const t = 0.25, ph = 0.55, pm = o.parapetMat || 'concrete';
    B.box(pm, cx, h, z0 + t / 2, w, ph, t, { col: false });
    B.box(pm, cx, h, z1 - t / 2, w, ph, t, { col: false });
    B.box(pm, x0 + t / 2, h, cz, t, ph, d - 2 * t, { col: false });
    B.box(pm, x1 - t / 2, h, cz, t, ph, d - 2 * t, { col: false });
  }
  // أفاريز الطوابق
  const fh = o.floorH || 3.4;
  for (let fy = fh; fy < h - 1; fy += fh) {
    B.box('concrete', cx, fy - 0.08, cz, w + 0.16, 0.18, d + 0.16, { col: false, uvs: 2 });
  }
  // النوافذ
  const sides = o.windows || {};
  for (const side of Object.keys(sides)) {
    const cfg = sides[side];
    const along = side === 'n' || side === 's';
    const len = along ? w : d;
    const n = cfg.n || Math.max(1, Math.floor(len / 3.2));
    const startFloor = cfg.fromFloor != null ? cfg.fromFloor : 1;
    for (let f = startFloor; f * fh + 1 < h; f++) {
      for (let i = 0; i < n; i++) {
        if (cfg.skip && cfg.skip(f, i)) continue;
        const t = (i + 0.5) / n;
        const px = along ? x0 + t * w : (side === 'e' ? x1 : x0);
        const pz = along ? (side === 's' ? z1 : z0) : z0 + t * d;
        const wy = f * fh + 1.45;
        const variant = cfg.variant != null ? (typeof cfg.variant === 'function' ? cfg.variant(f, i) : cfg.variant) : randInt(0, 3);
        B.panel('windows', side, px, wy, pz, 1.0, 1.55, WIN(variant), 0.035);
        // عتبة النافذة
        const sx = { s: 0, n: 0, e: 0.12, w: -0.12 }[side], sz = { s: 0.12, n: -0.12, e: 0, w: 0 }[side];
        B.box('concrete', px + sx, wy - 0.88, pz + sz, along ? 1.25 : 0.25, 0.1, along ? 0.25 : 1.25, { col: false, uvs: 2 });
        B.box('concrete', px + sx * 0.6, wy + 0.8, pz + sz * 0.6, along ? 1.32 : 0.16, 0.16, along ? 0.16 : 1.32, { col: false, uvs: 2 });
      }
    }
  }
}

function crate(B, x, y, z, s = 1.15, ry = 0) {
  B.box('crate', x, y, z, s, s, s, { faceUV: true, ry });
}
function pallet(B, x, z, w, d) {
  B.box('pallet', x, 0, z, w, 0.14, d, { uvs: 1.2 });
}
function barrel(B, x, z, kind, y = 0) {
  const key = { blue: 'barrelBlue', white: 'barrelWhite', rust: 'barrelRust' }[kind];
  B.cyl(key, x, y, z, 0.3, 0.3, 0.92, { col: true, seg: 18, open: true });
  const top = new THREE.CircleGeometry(0.3, 18);
  top.rotateX(-Math.PI / 2); top.translate(x, y + 0.92, z);
  B.push('barrelTop', top);
}
function sandbagPile(B, x0, x1, z, rows, depth = 0.95) {
  const bw = 0.64, bh = 0.27;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw * 0.5;
    for (let xx = x0 + off; xx + bw * 0.5 < x1; xx += bw) {
      for (let k = 0; k < 2; k++) {
        const g = new THREE.BoxGeometry(bw * 0.98, bh, depth * 0.48, 3, 2, 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { // تدوير الحواف لتبدو كأكياس
          const px = p.getX(i) / (bw * 0.5), py = p.getY(i) / (bh * 0.5), pz = p.getZ(i) / (depth * 0.24);
          const k2 = 1 - 0.18 * (px * px * 0.6 + pz * pz * 0.5);
          p.setY(i, p.getY(i) * k2);
          p.setX(i, p.getX(i) * (1 - 0.1 * py * py));
        }
        g.computeVertexNormals();
        g.rotateY(rand(-0.05, 0.05));
        g.translate(xx + bw / 2, r * bh * 0.92 + bh / 2, z - depth / 4 + k * depth / 2);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 0.5);
        B.push('sandbag', g);
      }
    }
  }
  B.collide((x0 + x1) / 2, 0, z, x1 - x0, rows * bh * 0.92, depth);
}
function palm(B, x, z, hgt = 8, lean = 0.1, leanDir = 0) {
  const segs = 6;
  let px = x, py = 0, pz = z;
  const dx = Math.cos(leanDir), dz = Math.sin(leanDir);
  for (let i = 0; i < segs; i++) {
    const segH = hgt / segs;
    const r0 = lerp(0.24, 0.15, i / segs), r1 = lerp(0.24, 0.15, (i + 1) / segs);
    const bend = lean * (i / segs) * (i / segs) * 2.2;
    const g = new THREE.CylinderGeometry(r1, r0, segH, 9, 1, true);
    g.rotateZ(-bend * dx); g.rotateX(bend * dz);
    g.translate(px, py + segH / 2, pz);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), uv.getY(k) * segH / 2.5);
    B.push('trunk', g);
    px += Math.sin(bend) * segH * dx; pz += Math.sin(bend) * segH * dz; py += Math.cos(bend) * segH;
  }
  if (Math.hypot(px - x, pz - z) < 2) B.colliders.push({ cyl: true, x, z, r: 0.26, y0: 0, y1: hgt, minX: x - 0.26, maxX: x + 0.26, minZ: z - 0.26, maxZ: z + 0.26, minY: 0, maxY: hgt });
  const n = 13;
  for (let i = 0; i < n; i++) {
    const len = rand(3.4, 4.6), wid = rand(1.0, 1.3);
    const g = new THREE.PlaneGeometry(wid, len, 1, 7);
    const p = g.attributes.position;
    const droop = rand(0.5, 1.15);
    for (let k = 0; k < p.count; k++) {
      const t = (p.getY(k) + len / 2) / len; // 0 عند القاعدة
      const yy = t * len;
      p.setXYZ(k, p.getX(k) * (0.5 + 0.5 * Math.sin(t * Math.PI * 0.95 + 0.15)), 0, yy);
      p.setY(k, Math.sin(t * 1.2) * 1.0 - droop * t * t * 2.4 + Math.abs(p.getX(k)) * -0.35);
    }
    g.computeVertexNormals();
    const yaw = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
    g.rotateY(yaw);
    g.translate(px, py - 0.1, pz);
    B.push('frond', g);
  }
}

function car(B, x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  let p = at(0, 0);
  B.box('car', p[0], 0.35, p[1], 1.8, 0.75, 4.3, { ry, col: false });
  p = at(0, 0.5);
  B.box('car', p[0], 1.1, p[1], 1.65, 0.6, 2.0, { ry, col: false });
  B.box('carDark', p[0], 1.14, p[1], 1.68, 0.5, 1.6, { ry, col: false });
  [[-0.85, 1.4], [0.85, 1.4], [-0.85, -1.4], [0.85, -1.4]].forEach(([a, b]) => {
    const q = at(a, b);
    B.cyl('carDark', q[0], 0.0, q[1], 0.36, 0.36, 0.26, { rz: Math.PI / 2, seg: 12 });
  });
  B.collide(x, 0, z, 2.0, 1.7, 4.5, ry);
}

function powerPole(B, x, z, h = 8.5) {
  B.cyl('woodDark', x, 0, z, 0.14, 0.11, h, { seg: 8 });
  B.box('woodDark', x, h - 0.8, z, 1.8, 0.12, 0.12, { col: false });
  B.colliders.push({ cyl: true, x, z, r: 0.15, y0: 0, y1: h, minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15, minY: 0, maxY: h });
  return new V3(x, h - 0.75, z);
}
function antenna(B, x, y, z) {
  B.cyl('darkMetal', x, y, z, 0.03, 0.03, 2.2, { seg: 5 });
  for (let i = 0; i < 5; i++) B.box('darkMetal', x, y + 1.3 + i * 0.18, z, 1.2 - i * 0.18, 0.025, 0.025, { col: false });
}
function waterTank(B, x, y, z) {
  B.cyl('metal', x, y, z, 0.55, 0.55, 1.2, { seg: 14 });
  B.cyl('darkMetal', x, y + 1.2, z, 0.56, 0.2, 0.15, { seg: 14 });
}
function acUnit(B, side, x, y, z) {
  const along = side === 'n' || side === 's';
  const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
  B.box('metal', x + nx * 0.25, y, z + nz * 0.25, along ? 0.85 : 0.5, 0.55, along ? 0.5 : 0.85, { col: false, uvs: 1 });
}

// باب مقوس بإطار حجري بارز
function archDoor(B, side, cx, cz, w = 1.5, h = 2.6, frameMat = 'sandstone') {
  const ry = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side];
  const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
  const fw = 0.2, r = w / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-r - fw, 0); sh.lineTo(r + fw, 0); sh.lineTo(r + fw, h - r); sh.absarc(0, h - r, r + fw, 0, Math.PI, false); sh.lineTo(-r - fw, 0);
  const hole = new THREE.Path();
  hole.moveTo(-r, 0); hole.lineTo(-r, h - r); hole.absarc(0, h - r, r, Math.PI, 0, true); hole.lineTo(r, 0); hole.lineTo(-r, 0);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false, curveSegments: 10 });
  _m1.makeRotationY(ry).setPosition(cx, 0, cz);
  g.applyMatrix4(_m1);
  worldUV(g, 3);
  B.push(frameMat, g);
  B.panel('door', side, cx, h / 2, cz, w, h, [0, 0, 1, 1], 0.025);
  B.box('concrete', cx + nx * 0.22, 0, cz + nz * 0.22, side === 'e' || side === 'w' ? 0.44 : w + 0.6, 0.16, side === 'e' || side === 'w' ? w + 0.6 : 0.44, { uvs: 2 });
}
function wallLamp(B, side, x, y, z) {
  const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
  const along = side === 'n' || side === 's';
  B.box('darkMetal', x + nx * 0.2, y, z + nz * 0.2, along ? 0.05 : 0.4, 0.05, along ? 0.4 : 0.05, { col: false, uvs: 1 });
  B.cyl('darkMetal', x + nx * 0.38, y - 0.2, z + nz * 0.38, 0.12, 0.05, 0.2, { seg: 10 });
  const b = new THREE.SphereGeometry(0.07, 10, 8); b.translate(x + nx * 0.38, y - 0.21, z + nz * 0.38); B.push('bulb', b);
}
function weeds(B, x, z, s = 1) {
  for (let k = 0; k < 2; k++) {
    const g = new THREE.PlaneGeometry(0.9 * s, 0.55 * s);
    g.translate(0, 0.275 * s, 0); g.rotateY(k * Math.PI / 2 + rand(-0.3, 0.3)); g.translate(x, 0, z);
    B.push('weeds', g);
  }
}
function dish(B, x, y, z, ry) {
  B.cyl('darkMetal', x, y, z, 0.03, 0.03, 0.6, { seg: 5 });
  const g = new THREE.SphereGeometry(0.42, 14, 6, 0, Math.PI * 2, 0, 0.75);
  g.scale(1, 0.45, 1); g.rotateX(-Math.PI / 2 + 0.35); g.rotateY(ry); g.translate(x, y + 0.75, z);
  B.push('dish', g);
}
function rubble(B, x, z, n = 6) {
  for (let i = 0; i < n; i++) {
    const s = rand(0.12, 0.38);
    B.box('concrete', x + rand(-0.7, 0.7), 0, z + rand(-0.5, 0.5), s * rand(0.8, 1.6), s * rand(0.4, 0.8), s * rand(0.8, 1.4), { ry: rand(0, 3), col: false, uvs: 1 });
  }
}

// الأسوار الحجرية بالأقواس
function archGate(B) {
  const shape = new THREE.Shape();
  const W = 40, H = 10.5;
  shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(W / 2, H); shape.lineTo(-W / 2, H); shape.lineTo(-W / 2, 0);
  const archHole = (cx, w, h) => {
    const p = new THREE.Path();
    p.moveTo(cx - w / 2, 0); p.lineTo(cx - w / 2, h - w / 2);
    p.absarc(cx, h - w / 2, w / 2, Math.PI, 0, true);
    p.lineTo(cx + w / 2, 0); p.lineTo(cx - w / 2, 0);
    shape.holes.push(p);
  };
  archHole(0, 6.4, 8.2); archHole(-9, 3.4, 5.6); archHole(9, 3.4, 5.6);
  archHole(-15.5, 2.4, 4.2); archHole(15.5, 2.4, 4.2);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: false, curveSegments: 14 });
  geo.translate(2.5, 0, -66);
  worldUV(geo, 3.2);
  B.push('sandstone', geo);
  // شرفات علوية
  for (let i = -19; i <= 19; i += 1.6) B.box('sandstone', 2.5 + i, H, -64.7, 0.8, 0.7, 2.6, { col: false });
  // القبة
  const drum = new THREE.CylinderGeometry(6.2, 6.2, 3.2, 28, 1, false);
  drum.translate(2.5, H + 1.6, -74); worldUV(drum, 3); B.push('plasterWarm', drum);
  const dome = new THREE.SphereGeometry(6.4, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, 1.15, 1); dome.translate(2.5, H + 3.2, -74); worldUV(dome, 3); B.push('plasterWarm', dome);
  B.cyl('darkMetal', 2.5, H + 3.2 + 7.3, -74, 0.08, 0.04, 2.2, { seg: 6 });
}

const WORLD = { colliders: [], bounds: null };

function buildTown(scene) {
  const B = new Builder();
  B.noShadow.add('ground');
  B.noShadow.add('graffiti');
  B.noShadow.add('bulb');

  // الأرض
  const ground = new THREE.PlaneGeometry(700, 700, 1, 1);
  ground.rotateX(-Math.PI / 2);
  worldUV(ground, 14);
  B.push('ground', ground);

  // ---------- المبنى الركني (يسار الأمام) ----------
  building(B, {
    x0: -17, x1: -4, z0: -17, z1: -5, h: 7.4, mat: 'sandstone', floorH: 3.6,
    windows: {
      s: { n: 3, variant: (f, i) => [0, 2, 0][i], skip: (f, i) => i === 1 },
      e: { n: 3, variant: (f, i) => (f === 0 ? 2 : i === 1 ? 1 : 0), fromFloor: 0, skip: (f, i) => f === 0 && i === 2 },
    },
  });
  B.box('plaster', -13.5, 7.4, -14, 7, 3.0, 6, { uvs: 3 }); // طابق علوي خلفي
  B.panel('windows', 's', -13.5, 9.0, -11, 1.0, 1.5, WIN(3), 0.03);
  B.panel('shutter', 's', -14.2, 1.35, -5, 3.0, 2.7, [0, 0, 1, 1]);
  B.panel('shopFront', 's', -8.7, 1.45, -5, 5.2, 2.75, [0, 0, 1, 1]);
  { // مظلة قماشية فوق المحل
    const g = new THREE.PlaneGeometry(5.6, 1.5, 1, 4);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const v = (pa.getY(i) + 0.75) / 1.5; pa.setZ(i, -Math.sin(v * Math.PI) * 0.06); }
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2 + 0.42); g.translate(-8.7, 3.0, -4.34);
    B.push('awning', g);
    B.box('darkMetal', -11.4, 2.55, -3.72, 0.04, 0.04, 1.3, { col: false });
    B.box('darkMetal', -6.0, 2.55, -3.72, 0.04, 0.04, 1.3, { col: false });
  }
  B.panel('posters', 'e', -4, 1.3, -14.6, 0.75, 1.05, POSTER(0));
  B.cyl('darkMetal', -4.12, 0, -5.4, 0.05, 0.05, 7.6, { seg: 6 }); // ماسورة
  acUnit(B, 'e', -4, 5.6, -12.6);
  antenna(B, -9, 7.95, -8); antenna(B, -15, 10.4, -15);
  waterTank(B, -6.5, 7.4, -15.5);
  // رصيف مرتفع أمام المبنى
  B.box('concrete', -10.1, 0, -3.8, 13.8, 0.42, 2.4, { uvs: 2.5 });
  B.box('concrete', -3.1, 0, -4.4, 0.6, 0.42, 1.2, { uvs: 2.5 });

  // ---------- يسار الزقاق ----------
  building(B, {
    x0: -38, x1: -17, z0: -17, z1: -5, h: 6.6, mat: 'plaster', floorH: 3.3,
    windows: { s: { n: 5, fromFloor: 1 } },
  });
  B.panel('shutter', 's', -20, 1.3, -5, 2.6, 2.6, [0, 0, 1, 1]);
  B.panel('shutter', 's', -26, 1.3, -5, 2.6, 2.6, [0, 0, 1, 1]);
  B.panel('posters', 's', -22.8, 1.4, -5, 0.75, 1.05, POSTER(1));
  B.panel('posters', 's', -23.7, 1.5, -5, 0.75, 1.05, POSTER(3));

  // ---------- جنوب الزقاق وغرب الساحة ----------
  building(B, {
    x0: -38, x1: -9, z0: 3, z1: 24, h: 6.2, mat: 'sandstone', floorH: 3.1,
    windows: { n: { n: 6, fromFloor: 1 }, e: { n: 4, fromFloor: 1 } },
  });
  B.panel('graffiti', 'n', -14.5, 1.6, 3, 5.0, 2.5, [0, 0, 1, 1], 0.04);
  B.panel('posters', 'n', -11.2, 1.45, 3, 0.75, 1.05, POSTER(2));
  B.panel('posters', 'n', -12.1, 1.35, 3, 0.75, 1.05, POSTER(0));
  B.panel('shutter', 'e', -9, 1.3, 9.5, 2.4, 2.6, [0, 0, 1, 1]);
  B.panel('windows', 'e', -9, 1.4, 5.3, 1.0, 1.55, WIN(2), 0.035);

  // ---------- جنوب الساحة ----------
  building(B, {
    x0: -9, x1: 6, z0: 13, z1: 26, h: 6.6, mat: 'sandstoneDark', floorH: 3.3,
    windows: { n: { n: 4, fromFloor: 1 } },
  });
  B.panel('shutter', 'n', -5.5, 1.3, 13, 2.8, 2.6, [0, 0, 1, 1]);
  B.panel('shopFront', 'n', 1.5, 1.45, 13, 5.0, 2.75, [0, 0, 1, 1]);
  building(B, {
    x0: 6, x1: 26, z0: 13, z1: 26, h: 8.4, mat: 'plaster', floorH: 3.4,
    windows: { n: { n: 5, fromFloor: 1 } },
  });
  B.panel('shutter', 'n', 9.5, 1.3, 13, 2.8, 2.6, [0, 0, 1, 1]);
  B.panel('windows', 'n', 13.4, 1.4, 13, 1.0, 1.55, WIN(2), 0.035);
  antenna(B, 12, 8.95, 18); waterTank(B, 18, 8.4, 20);

  // ---------- شرق الساحة ----------
  building(B, {
    x0: 13, x1: 28, z0: -6, z1: 13, h: 9.0, mat: 'plasterWarm', floorH: 3.2,
    windows: { w: { n: 5, fromFloor: 1, skip: (f, i) => f === 1 && i === 2 } },
  });
  B.panel('shutter', 'w', 13, 1.3, 1.5, 3.0, 2.6, [0, 0, 1, 1]);
  B.panel('shutter', 'w', 13, 1.3, 7.5, 3.0, 2.6, [0, 0, 1, 1]);
  acUnit(B, 'w', 13, 4.6, 4.5); acUnit(B, 'w', 13, 7.6, -2.5);
  antenna(B, 20, 9.55, 2);

  // ---------- مبنى الشرفات (يمين الشارع) ----------
  building(B, {
    x0: 9, x1: 24, z0: -28, z1: -6, h: 10.4, mat: 'plaster', floorH: 3.4,
    windows: { w: { n: 6, fromFloor: 1, variant: (f, i) => (i % 2 ? 0 : 3) }, s: { n: 2, fromFloor: 1 } },
  });
  B.panel('shutter', 'w', 9, 1.3, -9.5, 3.0, 2.6, [0, 0, 1, 1]);
  B.panel('shutter', 'w', 9, 1.3, -14.5, 3.0, 2.6, [0, 0, 1, 1]);
  B.panel('shopFront', 'w', 9, 1.45, -21, 5.0, 2.75, [0, 0, 1, 1]);
  for (const fy of [3.4, 6.8]) { // شرفات
    for (const zc of [-11.5, -19.5]) {
      B.box('concrete', 8.4, fy - 0.05, zc, 1.2, 0.16, 4.2, { col: false, uvs: 2 });
      B.panel('balcony', 'w', 7.8, fy + 0.6, zc, 4.2, 1.05, [0, 0, 1, 1], 0.0);
      B.panel('balcony', 's', 8.4, fy + 0.6, zc + 2.1, 1.2, 1.05, [0, 0, 0.3, 1], 0.0);
      B.panel('balcony', 'n', 8.4, fy + 0.6, zc - 2.1, 1.2, 1.05, [0, 0, 0.3, 1], 0.0);
    }
  }
  antenna(B, 14, 10.95, -12); antenna(B, 18, 10.95, -20); waterTank(B, 20, 10.4, -9);
  // رصيف مرتفع بجانب الشارع
  B.box('concrete', 6.6, 0, -8.35, 4.8, 0.42, 8.3, { uvs: 2.5 });

  // ---------- الشارع الشمالي (خارج منطقة اللعب) ----------
  building(B, { x0: -15, x1: -4, z0: -38, z1: -17, h: 9.2, mat: 'plasterWhite', floorH: 3.0, windows: { e: { n: 5, fromFloor: 0 } } });
  building(B, { x0: -15, x1: -5, z0: -60, z1: -38, h: 7.0, mat: 'sandstone', floorH: 3.4, windows: { e: { n: 5, fromFloor: 0 } } });
  building(B, { x0: 9, x1: 22, z0: -58, z1: -28, h: 8.2, mat: 'sandstoneDark', floorH: 3.2, windows: { w: { n: 7, fromFloor: 0 } } });
  antenna(B, -9, 9.75, -25); antenna(B, 15, 8.75, -40);
  archGate(B);
  // حاجز إسمنتي ينهي منطقة الحركة شمالاً
  for (let xx = -3.4; xx <= 8.4; xx += 1.7) {
    const y0 = xx > 4.2 ? 0.42 : 0;
    B.box('concrete', xx, y0, -12.9, 1.6, 0.85, 0.6, { uvs: 2 });
  }

  // ---------- الغطاء: صناديق وبراميل وأكياس ----------
  pallet(B, 7.2, 4.4, 2.5, 2.5);
  crate(B, 6.62, 0.14, 3.82); crate(B, 7.78, 0.14, 3.82); crate(B, 6.62, 0.14, 4.98); crate(B, 7.78, 0.14, 4.98);
  crate(B, 7.7, 1.29, 3.9, 1.15, 0.12);
  pallet(B, -5.0, 8.6, 2.5, 1.35);
  crate(B, -5.58, 0.14, 8.6); crate(B, -4.42, 0.14, 8.6); crate(B, -5.5, 1.29, 8.65, 1.15, -0.08);
  pallet(B, 1.0, -8.6, 2.5, 1.35);
  crate(B, 0.42, 0.14, -8.6); crate(B, 1.58, 0.14, -8.6);
  pallet(B, -14.2, -3.6, 2.5, 1.35);
  crate(B, -14.78, 0.14, -3.6); crate(B, -13.62, 0.14, -3.6);
  crate(B, 11.4, 0, 9.9); crate(B, 11.4, 1.15, 9.9, 1.15, 0.2);
  crate(B, -1.0, 0, 1.2, 1.1, 0.35);
  barrel(B, 4.75, -3.45, 'blue'); barrel(B, 5.45, -3.1, 'white');
  barrel(B, -1.6, 11.4, 'rust'); barrel(B, -0.95, 11.85, 'rust');
  barrel(B, 12.2, 7.4, 'white'); barrel(B, -11.3, 2.35, 'rust'); barrel(B, -12.6, -3.9, 'white');
  barrel(B, 0.1, 1.85, 'blue');
  sandbagPile(B, 9.5, 12.6, -5.45, 3);
  // صناديق داكنة
  B.box('woodDark', 8.1, 0.42, -5.2, 1.3, 1.1, 1.0, { uvs: 1.2 });
  // ركام
  B.box('concrete', -6.6, 0, -1.4, 1.3, 0.22, 0.7, { ry: 0.4, uvs: 1.5 });
  B.box('concrete', -7.4, 0, -0.8, 0.9, 0.16, 0.6, { ry: -0.3, uvs: 1.5 });
  B.box('concrete', 3.1, 0, 10.6, 1.1, 0.18, 0.6, { ry: 0.9, uvs: 1.5 });

  // نهاية الزقاق
  car(B, -22.5, -0.6, 0.15);
  palm(B, -27, -1, 8.8, 0.15, 0.4); palm(B, -33, 1.5, 9.5, 0.1, 2.0);
  // نخيل في الشارع وقرب القوس
  palm(B, -2.6, -38, 8.6, 0.14, 2.6); palm(B, 7.6, -34, 9.2, 0.12, 0.3);
  palm(B, -1.2, -55, 9.6, 0.1, 1.2); palm(B, 6.4, -52, 10.2, 0.14, -0.3);
  palm(B, 31, 2, 10.5, 0.1, 0.5); palm(B, 33, -12, 11, 0.12, 2.5); palm(B, 30, 18, 9.5, 0.1, 1);
  palm(B, -12, 30, 10, 0.12, 2); palm(B, 4, 31, 9.5, 0.1, 0.6);
  // أعمدة كهرباء
  const poleA = powerPole(B, -19.5, 2.4), poleB = powerPole(B, 2.5, 12.4, 8.0);
  WORLD.wires = [[poleA, new V3(-9, 6.1, 3)], [poleB, new V3(13, 7.4, 10)], [poleB, new V3(-4, 6.4, 13)], [poleA, new V3(-17, 6.4, -5)],
    [new V3(-4, 6.8, -9), new V3(9, 7.2, -11)], [new V3(-4, 7.0, -13.5), new V3(9, 8.4, -19)], [new V3(-9, 5.8, 8), new V3(13, 7.0, 0.5)], [new V3(-4.2, 6.9, -6), new V3(13, 8.2, -5.8)]];

  // ---------- تفاصيل إضافية للواقعية ----------
  archDoor(B, 'e', -9, 7.2, 1.5, 2.7);
  archDoor(B, 'n', -2.4, 13, 1.4, 2.6, 'sandstoneDark');
  archDoor(B, 'n', -20.5, 3, 1.4, 2.6);
  archDoor(B, 's', -29.5, -5, 1.4, 2.5, 'plaster');
  archDoor(B, 'w', 13, -3.4, 1.5, 2.7, 'plasterWarm');
  archDoor(B, 'n', 11.9, 13, 1.3, 2.6, 'plaster');
  wallLamp(B, 's', -12.2, 3.4, -5); wallLamp(B, 'e', -4, 3.3, -10.5); wallLamp(B, 'w', 13, 3.5, 4.5);
  wallLamp(B, 'n', 4.5, 3.3, 13); wallLamp(B, 'w', 9, 3.4, -17); wallLamp(B, 'n', -12.5, 3.2, 3);
  [[-8.6, 4], [-8.6, 11.5], [-3.6, 12.6], [5.5, 12.6], [12.6, 11.6], [12.6, -1.5], [12.6, 6.5], [-3.7, -7.0], [-16.5, 2.6], [-12.8, -2.3],
   [3.5, -12.3], [4.0, -4.0], [-3.6, -11.8], [10.4, 12.6], [-6.8, 12.5], [0.8, 12.6]].forEach(([x, z]) => weeds(B, x, z, rand(0.8, 1.25)));
  dish(B, -8, 7.4, -14, 2.4); dish(B, 18, 9.0, 8, -1.2); dish(B, 15, 10.4, -24, 0.6); dish(B, -20, 6.6, -12, 2.8);
  rubble(B, -6.9, -1.0, 7); rubble(B, 12.0, 12.2, 5); rubble(B, -17.4, 2.4, 6); rubble(B, 3.3, -12.0, 5);
  // ألواح خشبية مسندة للجدار
  B.box('pallet', -8.75, 0, 9.2, 0.14, 1.25, 1.2, { ry: 0.0, uvs: 1.2 });
  B.box('pallet', 12.78, 0, 2.9, 0.14, 1.2, 1.2, { uvs: 1.2 });
  // أنابيب تصريف ووحدات تكييف إضافية
  B.cyl('darkMetal', 12.9, 0, -5.6, 0.05, 0.05, 9, { seg: 6 });
  B.cyl('darkMetal', -8.9, 0, 3.4, 0.05, 0.05, 6.2, { seg: 6 });
  acUnit(B, 's', -15.2, 4.6, -5); acUnit(B, 'n', 9.6, 4.4, 13); acUnit(B, 'e', -9, 4.2, 9.8); acUnit(B, 'w', 9, 7.7, -14);

  // ---------- مدينة بعيدة ----------
  const inPlay = (x, z) => (x > -40 && x < 30 && z > -62 && z < 28) || (x > -6 && x < 12 && z < -60 && z > -80);
  for (let i = 0; i < 110; i++) {
    const ang = rand(0, Math.PI * 2), dist = rand(48, 150);
    const x = 2 + Math.cos(ang) * dist, z = -5 + Math.sin(ang) * dist;
    if (inPlay(x, z)) continue;
    const w = rand(8, 20), d = rand(8, 20), h = dist > 100 ? rand(8, 26) : rand(6, 16);
    const mat = pick(['plaster', 'plasterWarm', 'plasterWhite', 'sandstone', 'sandstoneDark']);
    B.box(mat, x, 0, z, w, h, d, { col: false, uvs: 4 });
    if (Math.random() < 0.4) antenna(B, x + rand(-2, 2), h, z + rand(-2, 2));
  }

  // ---------- جدران خفية تحدد منطقة الحركة ----------
  B.collide(-18.3, 0, -1, 0.6, 30, 8, 0, 'invisible');    // نهاية الزقاق
  B.collide(2.5, 0, -12.9, 13, 30, 0.6, 0, 'invisible');   // نهاية الشارع

  const meshes = B.finish(scene);
  WORLD.colliders = B.colliders;
  WORLD.meshes = meshes;
  buildGroundAO(scene);

  // لافتات (نصوص من تصميمنا)
  const addSign = (text, bg, fg, x, y, z, ry, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: signTexture(text, bg, fg, 512, Math.round(512 * h / w)) }));
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true;
    scene.add(m);
  };
  addSign('مكتبة المعرفة', '#f1eee4', '#1d3d7a', -8.7, 4.6, -4.96, 0, 2.6, 0.95);
  addSign('سوق السلام', '#b3261e', '#fff4e0', 12.96, 4.0, 4.5, -Math.PI / 2, 2.4, 0.7);
  addSign('مخبز الحي', '#2d6a4f', '#fff', 8.96, 3.0, -21, -Math.PI / 2, 2.6, 0.7);
  addSign('بقالة النور', '#f2e8cf', '#7a1f1f', 1.5, 3.2, 12.96, Math.PI, 2.6, 0.8);

  // أسلاك الكهرباء
  const wireMat = new THREE.LineBasicMaterial({ color: 0x2a2622 });
  for (const [a, b] of WORLD.wires) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.6; pts.push(p);
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }

  // السماء
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      sunDir: { value: SUN_DIR },
      top: { value: new THREE.Color(0x6aa2d8) },
      mid: { value: new THREE.Color(0xb8d1e6) },
      horizon: { value: new THREE.Color(FOG_COLOR) },
      clouds: { value: TEX.clouds },
      uTime: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform sampler2D clouds; uniform float uTime; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.2, h));
        col = mix(col, top, smoothstep(0.18, 0.75, h));
        if (h < 0.0) col = horizon;
        if (h > 0.0) {
          vec2 cuv = d.xz / (h + 0.1) * 0.16 + vec2(uTime * 0.0025, uTime * 0.001);
          float n1 = texture2D(clouds, cuv).r;
          float n2 = texture2D(clouds, cuv * 2.3 + 0.37).r;
          float n = n1 * 0.72 + n2 * 0.28;
          float cov = smoothstep(0.5, 0.78, n) * smoothstep(0.015, 0.2, h);
          vec3 cc = mix(vec3(1.0, 0.99, 0.96), vec3(0.74, 0.77, 0.83), smoothstep(0.62, 0.92, n) * 0.7);
          col = mix(col, cc, cov * 0.9);
        }
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.96, 0.85) * (pow(s, 1200.0) * 8.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.12);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);
  WORLD.sky = sky;

  scene.fog = new THREE.Fog(FOG_COLOR, 38, 210);

  // الإضاءة
  const hemi = new THREE.HemisphereLight(0xc6daf0, 0xa88b62, 1.02);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe9c6, 4.3);
  sun.position.copy(SUN_DIR).multiplyScalar(80).add(new V3(0, 0, 0));
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -48; sc.right = 48; sc.top = 48; sc.bottom = -48; sc.near = 10; sc.far = 200;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);
  WORLD.sun = sun; WORLD.hemi = hemi;

  // حدود تقريبية لمنطقة اللعب (للطائرات والتحقق)
  WORLD.playCenter = new V3(1.5, 0, 2);
  WORLD.spawn = { x: 2.2, z: 8.2, yaw: 0.24 };
  return WORLD;
}

// ===== استعلامات التصادم =====
function worldRaycast(o, d, maxT) {
  let best = null;
  const cols = WORLD.colliders;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (c.tag === 'invisible') continue;
    const r = c.cyl ? rayCylinder(o.x, o.y, o.z, d.x, d.y, d.z, c, maxT) : rayAABB(o.x, o.y, o.z, d.x, d.y, d.z, c, maxT);
    if (r && (!best || r.t < best.t)) { best = r; maxT = r.t; }
  }
  // الأرض
  if (d.y < -1e-6) {
    const t = -o.y / d.y;
    if (t > 0 && t < maxT && (!best || t < best.t)) best = { t, nx: 0, ny: 1, nz: 0, ground: true };
  }
  return best;
}

// ===== ظلال محيطية مخبوزة على الأرض (عند أسفل الجدران والصناديق) =====
function buildGroundAO(scene) {
  const N = 320, size = 128, cx = 1.5, cz = -12, x0 = cx - size / 2, z0 = cz - size / 2, cell = size / N;
  const hf = new Float32Array(N * N);
  for (const c of WORLD.colliders) {
    if (c.tag === 'invisible') continue;
    const i0 = Math.max(0, Math.floor((c.minX - x0) / cell)), i1 = Math.min(N - 1, Math.floor((c.maxX - x0) / cell));
    const j0 = Math.max(0, Math.floor((c.minZ - z0) / cell)), j1 = Math.min(N - 1, Math.floor((c.maxZ - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (c.cyl) { const px = x0 + (i + 0.5) * cell - c.x, pz = z0 + (j + 0.5) * cell - c.z; if (px * px + pz * pz > c.r * c.r) continue; }
      if (c.maxY > hf[j * N + i]) hf[j * N + i] = c.maxY;
    }
  }
  const dirs = 10, steps = [0.3, 0.6, 1.0, 1.5, 2.2, 3.1, 4.3, 6.0];
  const cs = [], sn = [];
  for (let d = 0; d < dirs; d++) { const a = (d / dirs) * Math.PI * 2; cs.push(Math.cos(a)); sn.push(Math.sin(a)); }
  let ao = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (hf[j * N + i] > 0.05) { ao[j * N + i] = 0.5; continue; }
    let occ = 0;
    for (let d = 0; d < dirs; d++) {
      let m = 0;
      for (const st of steps) {
        const ii = Math.round(i + (cs[d] * st) / cell), jj = Math.round(j + (sn[d] * st) / cell);
        if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        const h = hf[jj * N + ii];
        if (h > 0) { const sv = h / Math.sqrt(h * h + st * st); if (sv > m) m = sv; }
      }
      occ += m;
    }
    ao[j * N + i] = occ / dirs;
  }
  for (let pass = 0; pass < 2; pass++) {
    const T = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let sum = 0, cnt = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        sum += ao[jj * N + ii]; cnt++;
      }
      T[j * N + i] = sum / cnt;
    }
    ao = T;
  }
  const c = cnv(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data;
  for (let i = 0; i < N * N; i++) { const v = Math.min(255, Math.pow(Math.min(1, ao[i] * 1.35), 0.85) * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  const tex = texFrom(c, { repeat: false, srgb: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color: 0x1e150b, alphaMap: tex, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.012, cz); m.renderOrder = 1;
  scene.add(m);
  WORLD.aoOverlay = m;
}

// ===================== الساحة المستوية (من نسخة التجربة) =====================
const ARENA = { half: 46, wallH: 4.2 };

function buildArena(scene) {
  const B = new Builder();
  B.noShadow.add('ground');
  const H = ARENA.half, WH = ARENA.wallH, T = 0.8;
  // الأرض
  const ground = new THREE.PlaneGeometry(700, 700, 1, 1);
  ground.rotateX(-Math.PI / 2);
  worldUV(ground, 14);
  B.push('ground', ground);
  // السور
  B.box('concrete', 0, 0, -H - T / 2, H * 2 + T * 2, WH, T, { uvs: 3 });
  B.box('concrete', 0, 0, H + T / 2, H * 2 + T * 2, WH, T, { uvs: 3 });
  B.box('concrete', -H - T / 2, 0, 0, T, WH, H * 2, { uvs: 3 });
  B.box('concrete', H + T / 2, 0, 0, T, WH, H * 2, { uvs: 3 });
  // أعمدة ركنية وإفريز علوي بسيط
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box('sandstone', sx * (H + T / 2), 0, sz * (H + T / 2), 1.6, WH + 0.6, 1.6, { uvs: 3, col: false });
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const p = i * (H / 4);
    B.box('sandstone', p, 0, -H - T / 2, 1.0, WH + 0.25, T + 0.25, { uvs: 3, col: false });
    B.box('sandstone', p, 0, H + T / 2, 1.0, WH + 0.25, T + 0.25, { uvs: 3, col: false });
    B.box('sandstone', -H - T / 2, 0, p, T + 0.25, WH + 0.25, 1.0, { uvs: 3, col: false });
    B.box('sandstone', H + T / 2, 0, p, T + 0.25, WH + 0.25, 1.0, { uvs: 3, col: false });
  }
  WORLD.colliders = B.colliders;
  WORLD.bounds = { minX: -H, maxX: H, minZ: -H, maxZ: H };
  B.finish(scene);

  // خطوط أرضية خفيفة كل عشرة أمتار (تساعد على الإحساس بالمسافة والسرعة)
  {
    const c = cnv(512, 512), x = c.getContext('2d');
    x.clearRect(0, 0, 512, 512);
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 5; x.strokeRect(2.5, 2.5, 507, 507);
    x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.moveTo(0, 256); x.lineTo(512, 256); x.stroke();
    const t = texFrom(c, { repeat: [H * 2 / 10, H * 2 / 10] });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(H * 2 / 10, H * 2 / 10);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1; scene.add(m);
  }

  // السماء
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      sunDir: { value: SUN_DIR },
      top: { value: new THREE.Color(0x6aa2d8) },
      mid: { value: new THREE.Color(0xb8d1e6) },
      horizon: { value: new THREE.Color(FOG_COLOR) },
      clouds: { value: TEX.clouds },
      uTime: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform sampler2D clouds; uniform float uTime; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.2, h));
        col = mix(col, top, smoothstep(0.18, 0.75, h));
        if (h < 0.0) col = horizon;
        if (h > 0.0) {
          vec2 cuv = d.xz / (h + 0.1) * 0.16 + vec2(uTime * 0.0025, uTime * 0.001);
          float n1 = texture2D(clouds, cuv).r;
          float n2 = texture2D(clouds, cuv * 2.3 + 0.37).r;
          float n = n1 * 0.72 + n2 * 0.28;
          float cov = smoothstep(0.5, 0.78, n) * smoothstep(0.015, 0.2, h);
          vec3 cc = mix(vec3(1.0, 0.99, 0.96), vec3(0.74, 0.77, 0.83), smoothstep(0.62, 0.92, n) * 0.7);
          col = mix(col, cc, cov * 0.9);
        }
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.96, 0.85) * (pow(s, 1200.0) * 8.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.12);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);
  WORLD.sky = sky;

  scene.fog = new THREE.Fog(FOG_COLOR, 38, 210);

  // الإضاءة
  const hemi = new THREE.HemisphereLight(0xc6daf0, 0xa88b62, 1.02);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe9c6, 4.3);
  sun.position.copy(SUN_DIR).multiplyScalar(80).add(new V3(0, 0, 0));
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -48; sc.right = 48; sc.top = 48; sc.bottom = -48; sc.near = 10; sc.far = 200;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);
  WORLD.sun = sun; WORLD.hemi = hemi;


  WORLD.playCenter = new V3(0, 0, 0);
  WORLD.spawn = { x: 0, z: 30, yaw: 0 };
  return WORLD;
}

// ===== استعلامات التصادم =====

// ===================== إدارة الخرائط: تُبنى كل خريطة مرة واحدة ثم يُبدَّل بينها =====================
const Maps = {
  cur: null, built: {}, scene: null,
  init(scene) { this.scene = scene; },
  use(key) {
    if (!MAPS[key]) key = 'arena';
    if (this.cur === key) return false;
    if (this.cur && this.built[this.cur]) this.built[this.cur].root.visible = false;
    let rec = this.built[key];
    for (const k of Object.keys(WORLD)) delete WORLD[k];
    if (!rec) {
      WORLD.colliders = []; WORLD.bounds = null;
      const root = new THREE.Group(); root.name = 'map-' + key;
      (key === 'town' ? buildTown : buildArena)(root);            // البنّاء يضيف عناصره إلى المجموعة ويضع الضباب عليها
      this.scene.add(root);
      WORLD.menuSpot = key === 'town' ? { x: 0, z: 3.2 } : { x: 0, z: 24 };
      rec = { root, fog: root.fog, data: Object.assign({}, WORLD), nav: null };
      this.built[key] = rec;
    } else Object.assign(WORLD, rec.data);
    rec.root.visible = true; this.scene.fog = rec.fog; this.cur = key;
    if (!rec.nav) rec.nav = Nav.build();
    Nav.cells = rec.nav;
    return true;
  },
};

// ===================== أماكن الوقوف المتاحة للجنود (شبكة تُملأ من نقطة بداية اللاعب) =====================
const Nav = {
  cell: 0.75, cells: [],
  // هل يصطدم جسم واقف في (x,z) بشيء من الخريطة؟
  blocked(x, z, r = 0.36) {
    const cols = WORLD.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY <= 0.5 || c.minY >= 1.7) continue;
      if (c.cyl) { const dx = x - c.x, dz = z - c.z, rr = r + c.r; if (dx * dx + dz * dz < rr * rr) return true; }
      else { const cx = clamp(x, c.minX, c.maxX), cz = clamp(z, c.minZ, c.maxZ), dx = x - cx, dz = z - cz; if (dx * dx + dz * dz < r * r) return true; }
    }
    return false;
  },
  // ارتفاع الأرض تحت النقطة (العتبات والأرصفة المنخفضة)
  ground(x, z) {
    let best = 0; const cols = WORLD.colliders, r = 0.25;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY > 0.5 || c.maxY <= best || c.tag === 'invisible') continue;
      if (c.cyl) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (c.r + r) * (c.r + r)) best = c.maxY; }
      else { const cx = clamp(x, c.minX, c.maxX), cz = clamp(z, c.minZ, c.maxZ), dx = x - cx, dz = z - cz; if (dx * dx + dz * dz < r * r) best = c.maxY; }
    }
    return best;
  },
  build() {
    const s = WORLD.spawn, c = this.cell, R = Math.ceil(64 / c), W = 2 * R + 1;
    const seen = new Uint8Array(W * W), out = [], q = [0, 0];
    seen[R * W + R] = 1;
    while (q.length) {
      const j = q.pop(), i = q.pop(); out.push(s.x + i * c, s.z + j * c);
      for (let k = 0; k < 4; k++) {
        const a = i + (k === 0 ? 1 : k === 1 ? -1 : 0), b = j + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (a < -R || a > R || b < -R || b > R) continue;
        const id = (a + R) * W + (b + R); if (seen[id]) continue; seen[id] = 1;
        if (!this.blocked(s.x + a * c, s.z + b * c, 0.5)) q.push(a, b);
      }
    }
    return new Float32Array(out);
  },
  // نقطة عشوائية للوقوف على بعد مناسب من اللاعب
  pick(px, pz, dmin, dmax, tries = 60) {
    const n = this.cells.length / 2; if (!n) return null;
    let best = null, bd = 1e9;
    for (let t = 0; t < tries; t++) {
      const i = (Math.random() * n) | 0, x = this.cells[i * 2], z = this.cells[i * 2 + 1], d = Math.hypot(x - px, z - pz);
      if (d >= dmin && d <= dmax) return { x, z, d };
      const off = d < dmin ? dmin - d : d - dmax; if (off < bd) { bd = off; best = { x, z, d }; }
    }
    return best;
  },
  // دفع دائرة خارج عناصر الخريطة (حتى لا يخترق الجندي الجدران)
  push(pos, r = 0.34) {
    const cols = WORLD.colliders;
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (c.maxY <= pos.y + 0.5 || c.minY >= pos.y + 1.7) continue;
        if (c.cyl) {
          const dx = pos.x - c.x, dz = pos.z - c.z, d2 = dx * dx + dz * dz, rr = r + c.r;
          if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1e-4; pos.x += (dx / d) * (rr - d); pos.z += (dz / d) * (rr - d); }
        } else {
          const cx = clamp(pos.x, c.minX, c.maxX), cz = clamp(pos.z, c.minZ, c.maxZ), dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 < 1e-8) {
              const pen = [pos.x - c.minX, c.maxX - pos.x, pos.z - c.minZ, c.maxZ - pos.z], m = Math.min(pen[0], pen[1], pen[2], pen[3]), k = pen.indexOf(m);
              if (k === 0) pos.x = c.minX - r; else if (k === 1) pos.x = c.maxX + r; else if (k === 2) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
            } else { const d = Math.sqrt(d2); pos.x += (dx / d) * (r - d); pos.z += (dz / d) * (r - d); }
          }
        }
      }
    }
  },
};

// ---- 06_effects ----
// ===================== المؤثرات: جسيمات، ثقوب، خطوط الرصاص، انفجارات =====================
class Particles {
  constructor(scene, max, additive) {
    this.max = max;
    this.additive = additive;
    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute('position', base.attributes.position);
    geo.setAttribute('uv', base.attributes.uv);
    this.aOff = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aMisc = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iOffset', this.aOff);
    geo.setAttribute('iColor', this.aCol);
    geo.setAttribute('iMisc', this.aMisc);
    geo.instanceCount = 0;
    const fc = new THREE.Color(FOG_COLOR);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: TEX.particles }, fogColor: { value: fc }, fogNear: { value: 38 }, fogFar: { value: 210 } },
      vertexShader: `attribute vec3 iOffset; attribute vec4 iColor; attribute vec3 iMisc;
        varying vec2 vUv; varying vec4 vColor; varying float vFog; uniform float fogNear; uniform float fogFar;
        void main(){
          vec4 mv = modelViewMatrix * vec4(iOffset, 1.0);
          float c = cos(iMisc.y), s = sin(iMisc.y);
          vec2 p = position.xy * iMisc.x;
          mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
          gl_Position = projectionMatrix * mv;
          float cell = iMisc.z;
          vUv = uv * 0.5 + vec2(mod(cell, 2.0) * 0.5, (1.0 - floor(cell / 2.0)) * 0.5);
          vColor = iColor;
          vFog = smoothstep(fogNear, fogFar, -mv.z);
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 fogColor; varying vec2 vUv; varying vec4 vColor; varying float vFog;
        void main(){
          vec4 t = texture2D(map, vUv);
          vec4 c = t * vColor;
          ${additive ? 'c.rgb *= (1.0 - vFog); if (c.a < 0.003) discard;' : 'c.rgb = mix(c.rgb, fogColor, vFog); if (c.a < 0.004) discard;'}
          gl_FragColor = c;
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 6 : 5;
    scene.add(this.mesh);
    this.list = [];
    this.pool = [];
  }
  spawn(o) {
    if (this.list.length >= this.max) return null;
    const p = this.pool.pop() || {};
    p.x = o.x; p.y = o.y; p.z = o.z;
    p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0;
    p.life = 0; p.max = o.life || 1;
    p.s0 = o.size || 1; p.s1 = o.size1 != null ? o.size1 : p.s0;
    p.r = o.r != null ? o.r : 1; p.g = o.g != null ? o.g : 1; p.b = o.b != null ? o.b : 1;
    p.r1 = o.r1 != null ? o.r1 : p.r; p.g1 = o.g1 != null ? o.g1 : p.g; p.b1 = o.b1 != null ? o.b1 : p.b;
    p.a = o.a != null ? o.a : 1;
    p.rot = o.rot != null ? o.rot : rand(0, 6.28); p.vr = o.vr || 0;
    p.grav = o.grav || 0; p.drag = o.drag || 0; p.cell = o.cell || 0;
    p.fadeIn = o.fadeIn || 0;
    p.floor = o.floor != null ? o.floor : -999;
    this.list.push(p);
    return p;
  }
  update(dt) {
    const L = this.list;
    let n = 0;
    const off = this.aOff.array, col = this.aCol.array, misc = this.aMisc.array;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.life += dt;
      if (p.life >= p.max) { this.pool.push(p); continue; }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k - p.grav * dt; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; }
      p.rot += p.vr * dt;
      const t = p.life / p.max;
      let a = p.a * (1 - t);
      if (p.fadeIn > 0 && p.life < p.fadeIn) a *= p.life / p.fadeIn;
      off[n * 3] = p.x; off[n * 3 + 1] = p.y; off[n * 3 + 2] = p.z;
      col[n * 4] = lerp(p.r, p.r1, t); col[n * 4 + 1] = lerp(p.g, p.g1, t); col[n * 4 + 2] = lerp(p.b, p.b1, t); col[n * 4 + 3] = a;
      misc[n * 3] = lerp(p.s0, p.s1, Math.sqrt(t)); misc[n * 3 + 1] = p.rot; misc[n * 3 + 2] = p.cell;
      L[n] = p; n++;
    }
    L.length = n;
    this.mesh.geometry.instanceCount = n;
    this.aOff.needsUpdate = true; this.aCol.needsUpdate = true; this.aMisc.needsUpdate = true;
  }
  clear() { for (const p of this.list) this.pool.push(p); this.list.length = 0; this.mesh.geometry.instanceCount = 0; }
}

const FX = {
  init(scene) {
    this.scene = scene;
    this.alpha = new Particles(scene, 900, false);
    this.add = new Particles(scene, 900, true);
    // ثقوب الرصاص
    this.decalMax = 90;
    this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshLambertMaterial({ map: TEX.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), this.decalMax);
    this.decals.count = 0; this.decals.frustumCulled = false; this.decals.receiveShadow = true;
    this.decals.renderOrder = 2;
    scene.add(this.decals);
    this.decalIdx = 0;
    // خطوط الرصاص
    this.tracers = [];
    const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, 0, -0.5);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 7;
      scene.add(m); this.tracers.push({ m, life: 0 });
    }
    // أضواء الانفجارات
    this.lights = [];
    for (let i = 0; i < 2; i++) {
      const l = new THREE.PointLight(0xffa040, 0, 30, 1.6);
      scene.add(l); this.lights.push({ l, life: 0, max: 1, peak: 0 });
    }
    this.muzzleLight = new THREE.PointLight(0xffc070, 0, 9, 2);
    scene.add(this.muzzleLight);
    this.muzzleT = 0;
  },
  clear() {
    this.alpha.clear(); this.add.clear();
    this.decals.count = 0; this.decalIdx = 0;
    for (const t of this.tracers) { t.m.visible = false; t.life = 0; }
    for (const l of this.lights) { l.l.intensity = 0; l.life = l.max; }
  },
  update(dt) {
    this.alpha.update(dt); this.add.update(dt);
    for (const t of this.tracers) {
      if (!t.m.visible) continue;
      t.life -= dt;
      if (t.life <= 0) t.m.visible = false;
      else t.m.material.opacity = 0.85 * (t.life / t.max);
    }
    for (const l of this.lights) {
      if (l.life >= l.max) { l.l.intensity = 0; continue; }
      l.life += dt;
      l.l.intensity = l.peak * Math.max(0, 1 - l.life / l.max);
    }
    if (this.muzzleT > 0) { this.muzzleT -= dt; this.muzzleLight.intensity = this.muzzleT > 0 ? 6 * (this.muzzleT / 0.05) : 0; }
  },
  flashLight(pos, peak, dur, color) {
    const l = this.lights.reduce((a, b) => (a.life / a.max > b.life / b.max ? a : b));
    l.l.position.copy(pos); l.l.color.set(color || 0xffa040);
    l.peak = peak; l.life = 0; l.max = dur;
  },
  muzzle(pos) { this.muzzleLight.position.copy(pos); this.muzzleT = 0.05; this.muzzleLight.intensity = 6; },
  decal(p, n) {
    const i = this.decalIdx % this.decalMax;
    this.decalIdx++;
    this.decals.count = Math.min(this.decalMax, this.decalIdx);
    _v1.set(n.x, n.y, n.z);
    _q1.setFromUnitVectors(new V3(0, 0, 1), _v1);
    const q2 = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), rand(0, 6.28));
    _q1.multiply(q2);
    _m1.compose(new V3(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006), _q1, new V3(1, 1, 1).multiplyScalar(rand(0.8, 1.25)));
    this.decals.setMatrixAt(i, _m1);
    this.decals.instanceMatrix.needsUpdate = true;
  },
  tracer(from, to, width = 0.012, life = 0.06, color = 0xffd28a) {
    const t = this.tracers.find((x) => !x.m.visible) || this.tracers[0];
    const len = from.distanceTo(to);
    t.m.position.copy(from);
    t.m.lookAt(to);
    t.m.scale.set(width, width, len);
    t.m.material.color.set(color);
    t.m.visible = true; t.life = life; t.max = life;
  },
  // غبار ارتطام الرصاصة
  impact(p, n, kind) {
    const sand = kind === 'ground' ? [0.62, 0.53, 0.38] : kind === 'metal' ? [0.5, 0.48, 0.45] : [0.66, 0.6, 0.48];
    for (let i = 0; i < 4; i++) {
      this.alpha.spawn({
        x: p.x + n.x * 0.05, y: p.y + n.y * 0.05, z: p.z + n.z * 0.05,
        vx: n.x * rand(0.6, 2) + rand(-0.5, 0.5), vy: n.y * rand(0.6, 2) + rand(0.1, 0.9), vz: n.z * rand(0.6, 2) + rand(-0.5, 0.5),
        size: rand(0.12, 0.25), size1: rand(0.5, 0.9), life: rand(0.5, 0.9), r: sand[0], g: sand[1], b: sand[2], a: 0.75, drag: 2.5, cell: 0, grav: -0.2,
      });
    }
    for (let i = 0; i < 4; i++) {
      this.alpha.spawn({
        x: p.x, y: p.y, z: p.z,
        vx: n.x * rand(1, 3) + rand(-1.5, 1.5), vy: n.y * rand(1, 3) + rand(0.5, 2.5), vz: n.z * rand(1, 3) + rand(-1.5, 1.5),
        size: rand(0.025, 0.05), life: rand(0.5, 0.9), r: sand[0] * 0.6, g: sand[1] * 0.6, b: sand[2] * 0.6, a: 1, grav: 12, cell: 3, vr: rand(-10, 10), floor: 0.01,
      });
    }
    if (kind === 'metal' || Math.random() < 0.3) {
      for (let i = 0; i < 4; i++) this.add.spawn({ x: p.x, y: p.y, z: p.z, vx: n.x * rand(2, 5) + rand(-2, 2), vy: n.y * rand(2, 5) + rand(0, 3), vz: n.z * rand(2, 5) + rand(-2, 2), size: rand(0.03, 0.06), life: rand(0.15, 0.3), r: 1, g: 0.8, b: 0.5, a: 1, grav: 9, cell: 1 });
    }
  },
  sparks(p, count = 8, color = [1, 0.85, 0.5], speed = 5) {
    for (let i = 0; i < count; i++) {
      this.add.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-1, 1) * speed, vy: rand(-0.4, 1) * speed, vz: rand(-1, 1) * speed, size: rand(0.06, 0.14), life: rand(0.18, 0.4), r: color[0], g: color[1], b: color[2], a: 1, grav: 8, cell: 1 });
    }
    this.add.spawn({ x: p.x, y: p.y, z: p.z, size: 0.9, size1: 0.3, life: 0.09, r: color[0], g: color[1], b: color[2], a: 1, cell: 1 });
  },
  explosion(pos, scale = 1, withLight = true) {
    const s = scale;
    this.add.spawn({ x: pos.x, y: pos.y, z: pos.z, size: 7 * s, size1: 10 * s, life: 0.16, r: 1, g: 0.9, b: 0.7, a: 1, cell: 1 });
    for (let i = 0; i < 14; i++) {
      this.add.spawn({
        x: pos.x + rand(-0.4, 0.4) * s, y: pos.y + rand(-0.4, 0.4) * s, z: pos.z + rand(-0.4, 0.4) * s,
        vx: rand(-1, 1) * 7 * s, vy: rand(-0.5, 1) * 7 * s, vz: rand(-1, 1) * 7 * s,
        size: rand(1.8, 3.4) * s, size1: rand(3.2, 5.4) * s, life: rand(0.45, 0.85), r: 1, g: 0.78, b: 0.4, r1: 0.9, g1: 0.25, b1: 0.05, a: 1, drag: 3.2, cell: 2, vr: rand(-2, 2),
      });
    }
    for (let i = 0; i < 16; i++) {
      this.alpha.spawn({
        x: pos.x + rand(-0.8, 0.8) * s, y: pos.y + rand(-0.5, 0.8) * s, z: pos.z + rand(-0.8, 0.8) * s,
        vx: rand(-1, 1) * 3 * s, vy: rand(0.5, 2.5) * s, vz: rand(-1, 1) * 3 * s,
        size: rand(2, 3.4) * s, size1: rand(5, 8) * s, life: rand(2.2, 3.6), r: 0.18, g: 0.16, b: 0.14, r1: 0.45, g1: 0.42, b1: 0.38, a: 0.8, drag: 1.5, cell: 0, vr: rand(-0.6, 0.6), fadeIn: 0.15,
      });
    }
    for (let i = 0; i < 18; i++) {
      this.alpha.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-1, 1) * 13 * s, vy: rand(-0.2, 1) * 13 * s, vz: rand(-1, 1) * 13 * s, size: rand(0.18, 0.45) * s, life: rand(1.2, 2.2), r: 0.12, g: 0.1, b: 0.08, a: 1, grav: 14, drag: 0.4, cell: 3, vr: rand(-8, 8), floor: 0.05 });
    }
    for (let i = 0; i < 26; i++) {
      this.add.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-1, 1) * 18 * s, vy: rand(-0.3, 1) * 18 * s, vz: rand(-1, 1) * 18 * s, size: rand(0.12, 0.28) * s, life: rand(0.4, 0.9), r: 1, g: 0.75, b: 0.35, a: 1, grav: 10, drag: 1, cell: 1 });
    }
    if (withLight) this.flashLight(pos, 40 * s, 0.6, 0xffa040);
  },
  smokePuff(p, s = 1, dark = 0.3) {
    this.alpha.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.3, 0.3), vy: rand(0.3, 0.9), vz: rand(-0.3, 0.3), size: 0.7 * s, size1: 2.4 * s, life: rand(1.2, 2), r: dark, g: dark * 0.95, b: dark * 0.9, a: 0.55, drag: 1, cell: 0, vr: rand(-0.5, 0.5) });
  },
};

// ---- player ----
// ===================== الإدخال واللاعب =====================
const Input = {
  down: new Set(), pressed: new Set(),
  mx: 0, my: 0, fireHeld: false, firePressed: false, wheel: 0, locked: false, fallback: false, lockErrors: 0,
  sens: store.get('sens', 1.0),
  gameKeys: new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ControlLeft', 'ControlRight', 'KeyC', 'Space', 'KeyR', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Tab', 'AltLeft', 'AltRight']),
  init(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (!Game.inPlay()) {
        if (e.code === 'Escape' && Game.state === 'paused') { /* اترك للقوائم */ }
        return;
      }
      if (this.gameKeys.has(e.code) || e.ctrlKey || e.altKey) e.preventDefault();
      if (e.code === 'Escape') { e.preventDefault(); Game.pause(); return; }
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    }, { capture: true });
    window.addEventListener('keyup', (e) => {
      if (Game.inPlay() && (this.gameKeys.has(e.code) || e.ctrlKey)) e.preventDefault();
      this.down.delete(e.code);
    }, { capture: true });
    window.addEventListener('blur', () => { this.down.clear(); this.fireHeld = false; this.adsHeld = false; if (Game.state === 'playing' && !Game.testMode) Game.pause(); });
    document.addEventListener('contextmenu', (e) => { if (Game.state !== 'menu' || e.target.tagName === 'CANVAS') e.preventDefault(); });
    window.addEventListener('mousedown', (e) => {
      if (!Game.inPlay()) return;
      if (!this.locked && !this.fallback && !Game.testMode) { this.lock(); return; }
      if (e.button === 0) { this.fireHeld = true; this.firePressed = true; e.preventDefault(); }
      if (e.button === 2) { this.adsHeld = true; e.preventDefault(); }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.fireHeld = false; if (e.button === 2) this.adsHeld = false; });
    window.addEventListener('mousemove', (e) => {
      if ((!this.locked && !this.fallback) || !Game.inPlay()) return;
      if (performance.now() - (this.lockAt || 0) < 250) return;
      const mx = e.movementX || 0, my = e.movementY || 0;
      if (Math.abs(mx) > 600 || Math.abs(my) > 600) return; // قفزات شاذة من بعض المتصفحات
      this.mx += mx; this.my += my;
    });
    window.addEventListener('wheel', (e) => {
      if (Game.inPlay()) {
        e.preventDefault();
        if (e.deltaY !== 0) this.wheel += Math.sign(e.deltaY);
      } else if (e.ctrlKey) e.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) { this.lockErrors = 0; this.lockAt = performance.now(); this.mx = this.my = 0; }
      if (!this.locked && Game.state === 'playing' && !Game.testMode && !this.fallback) Game.pause();
    });
    document.addEventListener('pointerlockerror', () => {
      this.locked = false;
      this.lockErrors++; if (this.lockErrors < 3 && Game.state === 'playing') setTimeout(() => { if (!this.locked) this.lock(); }, 350);
      if (this.lockErrors >= 3) this.fallback = true; // المتصفح يرفض حجز المؤشر: نكمل بدونه
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'playing' && !Game.testMode) Game.pause(); });
  },
  lock() {
    if (typeof Touch !== 'undefined' && Touch.enabled) return;
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* */ }
  },
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); },
  endFrame() { this.pressed.clear(); this.mx = 0; this.my = 0; this.firePressed = false; this.wheel = 0; },
  has(code) { return this.down.has(code); },
  hit(code) { return this.pressed.has(code); },
};

const STANCES = [
  { hull: 1.78, eye: 1.62, speed: 1 },     // وقوف
  { hull: 1.22, eye: 1.02, speed: 0.36 },  // انخفاض
  { hull: 0.62, eye: 0.42, speed: 0.2 },   // انبطاح
];
const Player = {
  pos: new V3(), vel: new V3(), yaw: 0, pitch: 0,
  onGround: true, crouching: false, stance: 0, hullH: 1.78, eyeH: 1.62, sprinting: false, viewY: 0,
  health: 100, alive: true, stepAcc: 0, landDip: 0,
  recoilP: 0, recoilY: 0, punchP: 0, punchY: 0, punchR: 0, shake: 0,
  deathT: 0,
  reset() {
    const s = WORLD.spawn;
    this.pos.set(s.x, 0, s.z); this.vel.set(0, 0, 0);
    this.yaw = s.yaw; this.pitch = 0.02;
    this.onGround = true; this.crouching = false; this.stance = 0; this.hullH = STANCES[0].hull; this.eyeH = STANCES[0].eye; this.sprinting = false; this.viewY = 0;
    this.health = CFG.maxHealth; this.alive = true; this.stepAcc = 0; this.landDip = 0;
    this.recoilP = this.recoilY = this.punchP = this.punchY = this.punchR = this.shake = 0;
    this.deathT = 0;
  },
  get speedH() { return Math.hypot(this.vel.x, this.vel.z); },
  hull() { return this.hullH; },
  eye() { return this.eyeH; },
  // مركز الجسم الذي تستهدفه الطائرات
  aimPoint(out) { return out.set(this.pos.x, this.pos.y + this.hull() * 0.62, this.pos.z); },
  collideXZ() {
    const r = CFG.playerRadius;
    const feet = this.pos.y, head = this.pos.y + this.hull();
    const stepY = feet + (this.onGround ? CFG.stepHeight : 0.22);
    const cols = WORLD.colliders;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (c.maxY <= stepY || c.minY >= head) continue;
        if (c.cyl) {
          const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
          const d2 = dx * dx + dz * dz, rr = r + c.r;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 0.0001;
            const push = rr - d;
            this.pos.x += (dx / d) * push; this.pos.z += (dz / d) * push;
            moved = true;
          }
        } else {
          const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
          let dx = this.pos.x - cx, dz = this.pos.z - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 < 1e-8) { // المركز داخل الصندوق: ادفع لأقرب وجه
              const pen = [this.pos.x - c.minX, c.maxX - this.pos.x, this.pos.z - c.minZ, c.maxZ - this.pos.z];
              const m = Math.min(...pen), k = pen.indexOf(m);
              if (k === 0) this.pos.x = c.minX - r; else if (k === 1) this.pos.x = c.maxX + r;
              else if (k === 2) this.pos.z = c.minZ - r; else this.pos.z = c.maxZ + r;
            } else {
              const d = Math.sqrt(d2), push = r - d;
              this.pos.x += (dx / d) * push; this.pos.z += (dz / d) * push;
            }
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  },
  support(maxY) {
    const r = CFG.playerRadius * 0.8;
    let best = 0;
    const cols = WORLD.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY > maxY || c.maxY <= best) continue;
      if (c.tag === 'invisible') continue;
      if (c.cyl) {
        const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
        if (dx * dx + dz * dz < (c.r + r) * (c.r + r)) best = c.maxY;
      } else {
        const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
        const dx = this.pos.x - cx, dz = this.pos.z - cz;
        if (dx * dx + dz * dz < r * r) best = c.maxY;
      }
    }
    return best;
  },
  canStand(toHull = CFG.standHull) {
    const r = CFG.playerRadius, y0 = this.pos.y + this.hullH, y1 = this.pos.y + toHull;
    for (const c of WORLD.colliders) {
      if (c.minY >= y1 || c.maxY <= y0) continue;
      const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
      const dx = this.pos.x - cx, dz = this.pos.z - cz;
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  },
  update(dt, weaponSpeed) {
    if (!this.alive) { this.updateDeath(dt); return; }
    // النظر بالماوس
    const s = 0.0021 * Input.sens * (1 - 0.42 * Weapons.adsT);
    this.yaw -= Input.mx * s;
    this.pitch -= Input.my * s;
    this.pitch = clamp(this.pitch, -1.53, 1.53);
    // الانخفاض
    let want = Touch.enabled ? Touch.stance : 0;
    if (Input.has('ControlLeft') || Input.has('ControlRight') || Input.has('KeyC')) want = Math.max(want, 1);
    if (want < this.stance) {
      if (this.canStand(STANCES[want].hull)) this.stance = want;
      else if (Touch.enabled) Touch.setStance(this.stance);
    } else this.stance = want;
    this.crouching = this.stance >= 1;
    this.hullH = damp(this.hullH, STANCES[this.stance].hull, 11, dt);
    this.eyeH = damp(this.eyeH, STANCES[this.stance].eye, this.stance === 2 || this.eyeH < 0.9 ? 6.5 : 13, dt);
    // الحركة
    let f = 0, sd = 0;
    if (Input.has('KeyW')) f += 1; if (Input.has('KeyS')) f -= 1;
    if (Input.has('KeyD')) sd += 1; if (Input.has('KeyA')) sd -= 1;
    if (Touch.moveX || Touch.moveY) { f -= Touch.moveY; sd += Touch.moveX; }
    const sy = Math.sin(this.yaw), cyw = Math.cos(this.yaw);
    let wx = -sy * f + cyw * sd, wz = -cyw * f - sy * sd;
    const wl = Math.hypot(wx, wz);
    let maxSp = weaponSpeed * STANCES[this.stance].speed * (1 - 0.3 * Weapons.adsT);
    this.sprinting = Touch.enabled && Touch.sprint && this.stance === 0 && f > 0.5 && Weapons.adsT < 0.15 && !Input.fireHeld;
    if (this.sprinting) maxSp *= 1.25;
    if (wl > 0) { const mag = Math.min(1, wl); wx = (wx / wl) * maxSp * mag; wz = (wz / wl) * maxSp * mag; }
    if (this.onGround) {
      const k = Math.min(1, (wl > 0 ? 11 : 9) * dt);
      this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    } else if (wl > 0) {
      const k = Math.min(1, 1.6 * dt);
      this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    }
    // القفز
    if (Input.hit('Space')) {
      if (this.stance === 2 || (Touch.enabled && this.stance === 1)) Touch.setStance(0); // زر القفز يرفع اللاعب من الانبطاح/الانخفاض
      else if (this.onGround) { this.vel.y = CFG.jumpVel; this.onGround = false; SFX.jump(); }
    }
    this.vel.y -= CFG.gravity * dt;
    // الحركة الأفقية بخطوات صغيرة
    const dist = Math.hypot(this.vel.x, this.vel.z) * dt;
    const n = Math.max(1, Math.ceil(dist / 0.12));
    const prevX = this.pos.x, prevZ = this.pos.z;
    for (let i = 0; i < n; i++) {
      this.pos.x += (this.vel.x * dt) / n; this.pos.z += (this.vel.z * dt) / n;
      this.collideXZ();
    }
    // تصحيح السرعة عند الاصطدام
    if (dt > 0) {
      const ax = (this.pos.x - prevX) / dt, az = (this.pos.z - prevZ) / dt;
      if (Math.abs(ax) < Math.abs(this.vel.x)) this.vel.x = ax;
      if (Math.abs(az) < Math.abs(this.vel.z)) this.vel.z = az;
    }
    // الحركة العمودية
    const allow = this.pos.y + (this.onGround ? CFG.stepHeight : 0.22);
    const sup = this.support(allow);
    const ny = this.pos.y + this.vel.y * dt;
    if (this.vel.y <= 0 && ny <= sup) {
      if (!this.onGround && this.vel.y < -5) { SFX.land(); this.landDip = Math.min(0.12, -this.vel.y * 0.012); }
      this.pos.y = sup; this.vel.y = 0; this.onGround = true;
    } else {
      this.pos.y = ny;
      if (ny > sup + 0.02) this.onGround = false;
    }
    if (this.pos.y < -1) { this.pos.y = 0; this.vel.y = 0; }
    // أصوات الخطوات
    const sp = this.speedH;
    if (this.onGround && !this.crouching && sp > 2.2) {
      this.stepAcc += sp * dt;
      if (this.stepAcc > 2.05) { this.stepAcc = 0; SFX.step(); }
    }
    // الارتداد يتعافى
    this.recoilP = damp(this.recoilP, 0, Weapons.firing ? 1.5 : 6, dt);
    this.recoilY = damp(this.recoilY, 0, Weapons.firing ? 1.5 : 6, dt);
    this.punchP = damp(this.punchP, 0, 9, dt); this.punchY = damp(this.punchY, 0, 9, dt); this.punchR = damp(this.punchR, 0, 7, dt);
    this.landDip = damp(this.landDip, 0, 8, dt);
    this.shake = Math.max(0, this.shake - dt * 1.8);
  },
  updateDeath(dt) {
    this.deathT += dt;
    const t = Math.min(1, this.deathT / 1.1);
    this.punchR = lerp(this.punchR, 0.9, t * 0.1);
  },
  applyCamera(cam, dt) {
    // تنعيم الصعود على الدرجات فقط
    if (this.pos.y < this.viewY || Math.abs(this.viewY - this.pos.y) > 1.0 || !this.onGround) this.viewY = this.pos.y;
    else this.viewY = damp(this.viewY, this.pos.y, 16, dt);
    let eye = this.eye() - this.landDip;
    if (!this.alive) eye = lerp(eye, 0.25, Math.min(1, this.deathT / 1.1));
    const sh = this.shake;
    cam.position.set(this.pos.x + (sh ? rand(-1, 1) * sh * 0.06 : 0), this.viewY + eye + (sh ? rand(-1, 1) * sh * 0.05 : 0), this.pos.z);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(this.pitch + (this.recoilP + this.punchP) * DEG, this.yaw + (this.recoilY + this.punchY) * DEG, this.punchR);
  },
  damage(amount, from) {
    if (!this.alive || Game.state !== 'playing') return;
    this.health = Math.max(0, this.health - amount);
    this.punchP += rand(1.5, 3); this.punchY += rand(-2, 2); this.punchR += rand(-0.03, 0.03);
    this.shake = Math.min(1, this.shake + 0.35);
    SFX.hurt();
    HUD.damage(amount, from);
    if (this.health <= 0) { this.alive = false; this.deathT = 0; Game.onDeath(); }
  },
};

// ---- weapons ----
// ===================== الأسلحة: المجسم في يد اللاعب، الإطلاق، الارتداد، الدقة، التعبئة، القنبلة =====================
// مولّد أرقام ثابت (نمط ارتداد ثابت لكل سلاح يمكن تعلّمه والتحكم به)
function kf(keys, t) {
  if (!keys) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; const u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * smooth(u); }
  }
  return keys[keys.length - 1][1];
}

// مواضع السلاح أمام الكاميرا (متر، -Z للأمام) وحركات التعبئة المتزامنة مع أصوات صاحب اللعبة
const VM = {
  ak: {
    hip: { p: [0.085, -0.125, -0.33], r: [0.03, 0.07, -0.02] }, ads: { p: [0, -0.0835, -0.27], r: [0, 0, 0] },
    kickZ: 0.028, kickRot: 0.03, eject: [0.03, 0.045, -0.02], flash: 0.16,
    hands: { r: { 0: 'R_ak', 2: 'R_ak_bolt' }, l: { 0: 'L_ak_guard', 1: 'L_ak_mag' } }, boltTravel: 0.07,
    reload: { dur: 1.72,
      gun: { x: [[0, 0], [0.14, -0.03], [1.48, -0.03], [1.72, 0]], y: [[0, 0], [0.14, 0.02], [0.7, 0.015], [0.76, 0.03], [0.86, 0.015], [1.3, 0.02], [1.37, 0.012], [1.45, 0.022], [1.72, 0]], z: [[0, 0], [0.14, 0.03], [1.27, 0.03], [1.36, 0.048], [1.44, 0.022], [1.5, 0.03], [1.72, 0]],
        rx: [[0, 0], [0.14, 0.2], [0.7, 0.17], [0.76, 0.23], [0.88, 0.18], [1.48, 0.16], [1.72, 0]], ry: [[0, 0], [0.14, 0.22], [1.48, 0.22], [1.72, 0]], rz: [[0, 0], [0.14, 0.42], [0.9, 0.42], [1.1, 0.22], [1.5, 0.22], [1.72, 0]] },
      mag: { y: [[0.05, 0], [0.16, -0.035], [0.34, -0.3], [0.5, -0.3], [0.68, -0.035], [0.75, 0]], z: [[0.05, 0], [0.16, -0.03], [0.34, -0.06], [0.5, -0.06], [0.68, -0.03], [0.75, 0]], rx: [[0.03, 0], [0.16, -0.38], [0.34, -0.5], [0.5, -0.5], [0.68, -0.38], [0.76, 0]] },
      lh: { mode: [[0, 0], [0.1, 1], [0.84, 1], [1.0, 0]] },                         // اليسرى: 0 = على الواقي، 1 = مع المخزن
      rh: { mode: [[0, 0], [0.96, 0], [1.2, 2], [1.47, 2], [1.7, 0]] },             // اليمنى: 2 = تسحب ذراع التعمير ثم تعود للمقبض
      bolt: [[1.27, 0], [1.37, 1], [1.43, 1], [1.46, 0]],
    },
  },
  m4: {
    hip: { p: [0.085, -0.135, -0.31], r: [0.03, 0.07, -0.02] }, ads: { p: [0, -0.1265, -0.25], r: [0, 0, 0] },
    kickZ: 0.022, kickRot: 0.024, eject: [0.03, 0.06, -0.03], flash: 0.14,
    hands: { r: 'R_m4', l: { 0: 'L_m4_guard', 1: 'L_m4_mag', 3: 'L_m4_release' } },
    reload: { dur: 1.83,
      gun: { x: [[0, 0], [0.12, -0.025], [1.62, -0.025], [1.83, 0]], y: [[0, 0], [0.12, 0.02], [0.72, 0.015], [0.78, 0.028], [0.9, 0.018], [0.96, 0.03], [1.06, 0.018], [1.83, 0]], z: [[0, 0], [0.12, 0.03], [1.57, 0.03], [1.62, 0.018], [1.7, 0.03], [1.83, 0]],
        rx: [[0, 0], [0.12, 0.2], [0.72, 0.17], [0.78, 0.22], [0.96, 0.2], [1.6, 0.14], [1.83, 0]], ry: [[0, 0], [0.12, 0.2], [1.6, 0.2], [1.83, 0]], rz: [[0, 0], [0.12, 0.4], [1.2, 0.4], [1.45, 0.52], [1.62, 0.52], [1.83, 0]] },
      mag: { y: [[0.03, 0], [0.3, -0.32], [0.5, -0.32], [0.75, 0]], z: [[0.03, 0], [0.3, 0.02], [0.5, 0.02], [0.75, 0]], rx: [[0.03, 0], [0.3, 0.12], [0.5, 0.12], [0.75, 0]] },
      lh: { mode: [[0, 0], [0.08, 1], [1.02, 1], [1.2, 3], [1.62, 3], [1.82, 0]] },      // 3 = زر تحرير الأقسام على الجانب الأيسر
      bolt: [[0, 0], [1.56, 0], [1.6, 0]],
    },
  },
  deagle: {
    hip: { p: [0.082, -0.105, -0.36], r: [0.01, 0.04, -0.02] }, ads: { p: [0, -0.0745, -0.36], r: [0, 0, 0] },
    kickZ: 0.03, kickRot: 0.2, eject: [0.02, 0.065, 0.0], flash: 0.13, slide: 0.045,
    hands: { r: 'R_deagle', l: { 1: 'L_deagle_mag' }, lIdle: 4 },
    reload: { dur: 1.49,   // المسدس يرتفع وفوهته للأعلى، واليد اليسرى تدفع المخزن الجديد من الأسفل
      gun: { x: [[0, 0], [0.14, -0.05], [1.25, -0.05], [1.49, 0]], y: [[0, 0], [0.14, 0.07], [1.04, 0.07], [1.1, 0.085], [1.2, 0.07], [1.29, 0.078], [1.49, 0]], z: [[0, 0], [0.14, 0.03], [1.28, 0.03], [1.31, 0.01], [1.49, 0]],
        rx: [[0, 0], [0.14, 0.72], [1.04, 0.72], [1.1, 0.8], [1.2, 0.7], [1.31, 0.4], [1.49, 0]], ry: [[0, 0], [0.14, 0.12], [1.25, 0.12], [1.49, 0]], rz: [[0, 0], [0.14, -0.22], [1.25, -0.22], [1.49, 0]] },
      mag: { y: [[0.02, 0], [0.3, -0.3], [0.72, -0.3], [1.06, 0]], z: [[0.02, 0], [0.3, 0.05], [0.72, 0.05], [1.06, 0]], rx: [[0, 0]] },
      lh: { mode: [[0, 4], [0.5, 4], [0.72, 1], [1.14, 1], [1.36, 4]] },                 // 4 = خارج الشاشة، 1 = تدفع المخزن الجديد
      slideRelease: 1.29,
    },
  },
  kimber: {
    hip: { p: [0, -0.1, -0.36], r: [0.0, 0.0, 0.0] }, ads: { p: [0, -0.063, -0.36], r: [0, 0, 0] },
    kickZ: 0.024, kickRot: 0.15, eject: [0.015, 0.07, -0.03], flash: 0.1, slide: 0.04, dualX: 0.105,
    hands: { r: 'R_kimber' },
    reload: { dur: 3.55,
      gun: { y: [[0, 0], [0.25, 0.03], [0.55, -0.02], [0.85, -0.3], [1.0, -0.3], [1.22, -0.01], [1.3, 0.012], [1.47, 0.0], [2.4, 0.01], [2.45, 0.022], [2.6, 0.01], [3.16, 0.012], [3.2, 0.03], [3.41, 0.012], [3.45, 0.03], [3.55, 0]], rx: [[0, 0], [0.25, 0.45], [0.8, 0.5], [1.22, 0.35], [3.1, 0.3], [3.55, 0]], rz: [[0, 0], [0.25, 0.25], [3.1, 0.25], [3.55, 0]] },
      mag: { y: [[0.04, 0], [0.4, -0.35], [1.0, -0.35], [1.23, 0]], rx: [[0, 0]] }, magDelayL: 0.1, slideRelease: 3.16, slideReleaseL: 3.41,
    },
  },
  grenade: { hip: { p: [0.105, -0.115, -0.33], r: [0, 0, 0] }, ads: { p: [0.105, -0.115, -0.33], r: [0, 0, 0] }, hands: { r: 'R_grenade' } },
};

const _vx = new THREE.Vector3(1, 0, 0);
const Weapons = {
  models: {}, order: [], cur: null, ammo: {}, reserve: {}, hasGrenade: true,
  state: 'idle', stateT: 0, stateDur: 0, nextFire: 0, time: 0, firing: false, fireSpread: 0, adsT: 0, ads: false,
  swayX: 0, swayY: 0, bobPhase: 0, kick: 0, airY: 0, dualSide: 0, sideKick: [0, 0],
  shells: [], thrown: false, lastWheel: 0, grenades: [], shotsFired: 0, shotsHit: 0, emptyT: 0,
  init(renderer) {
    this.vmScene = new THREE.Scene();
    this.vmCam = new THREE.PerspectiveCamera(CFG.vmFov, 1, 0.01, 10);
    this.vmHemi = new THREE.HemisphereLight(0xf3efe7, 0x8c7656, 1.15);
    this.vmSun = new THREE.DirectionalLight(0xfff0d8, 2.6);
    this.vmScene.add(this.vmHemi, this.vmSun, this.vmSun.target);
    // خريطة بيئة لانعكاسات المعدن (سماء الساحة + أرض رملية)
    const envScene = new THREE.Scene();
    const sky = WORLD.sky.clone(); sky.scale.setScalar(0.1); envScene.add(sky);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0xa48d68 }));
    g.rotation.x = -Math.PI / 2; g.position.y = -2; envScene.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    this.envMap = pm.fromScene(envScene, 0.04).texture;
    this.vmScene.environment = this.envMap; this.vmScene.environmentIntensity = 0.75;
    Assets.envMap = this.envMap;
    this.holder = new THREE.Group();
    this.vmScene.add(this.holder);
    // أغلفة الطلقات الفارغة
    const sg = new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 8); sg.rotateZ(Math.PI / 2);
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.3 });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sg, brass); m.visible = false; m.frustumCulled = false;
      this.vmScene.add(m); this.shells.push({ m, v: new V3(), w: new V3(), life: 0 });
    }
    // وميض الفوهة
    this.flashMat = new THREE.MeshBasicMaterial({ map: TEX.particles, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, color: 0xffd9a0 });
  },
  makeFlash(size) {
    const g = new THREE.PlaneGeometry(size, size);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5 + 0.5, uv.getY(i) * 0.5 + 0.5); // خلية الوميض في أطلس الجسيمات
    const grp = new THREE.Group();
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(g, this.flashMat); m.rotation.y = i * Math.PI / 2; m.renderOrder = 20; grp.add(m); }
    const front = new THREE.Mesh(g, this.flashMat); front.renderOrder = 20; grp.add(front); front.rotation.set(0, 0, 0);
    grp.children[0].rotation.set(0, Math.PI / 2, 0); grp.children[1].rotation.set(Math.PI / 2, 0, 0);
    grp.visible = false; grp.userData.t = 0;
    return grp;
  },
  buildVM(key) {
    const w = WEAPONS[key], cfg = VM[w.model];
    const root = new THREE.Group(), gun = new THREE.Group(); root.add(gun);
    const m = { key, w, cfg, root, gun, guns: [], flashes: [] };
    const addGun = (side) => {
      const inst = Assets.weaponInstance(w.model);
      const pivot = new THREE.Group(); pivot.add(inst.root); gun.add(pivot);
      const flash = this.makeFlash(cfg.flash || 0.12);
      if (inst.meta.muzzle) flash.position.set(inst.meta.muzzle[0], inst.meta.muzzle[1], inst.meta.muzzle[2] - 0.03);
      inst.root.add(flash);
      const gdef = { inst, pivot, flash, side, slideT: 0, kick: 0, magHome: inst.parts.mag ? inst.parts.mag.position.clone() : null };
      // اليدان (إن وُجد مجسمهما)
      Hands.attach(gdef, w, cfg);
      m.guns.push(gdef); return gdef;
    };
    if (w.kind === 'dual') { addGun(1); addGun(-1); m.guns[0].pivot.position.x = cfg.dualX; m.guns[1].pivot.position.x = -cfg.dualX; m.guns[1].pivot.scale.x = -1; }
    else addGun(1);
    return m;
  },
  setup(loadout) {
    for (const k in this.models) this.holder.remove(this.models[k].root);
    for (const h of Hands.list) h.mesh.geometry.dispose();
    Hands.list = [];
    this.order = [loadout.primary, loadout.secondary];
    this.models = {};
    for (const k of this.order) { const m = this.buildVM(k); m.root.visible = false; this.holder.add(m.root); this.models[k] = m; }
    this.ammo = { [loadout.primary]: WEAPONS[loadout.primary].mag, [loadout.secondary]: WEAPONS[loadout.secondary].mag, he: 1 };
    this.reserve = { [loadout.primary]: WEAPONS[loadout.primary].mag * (WEAPONS[loadout.primary].mags - 1), [loadout.secondary]: WEAPONS[loadout.secondary].mag * (WEAPONS[loadout.secondary].mags - 1) };
    this.hasGrenade = false; this.thrown = false;
    this.cur = null; this.state = 'idle'; this.fireSpread = 0; this.kick = 0; this.sideKick[0] = this.sideKick[1] = 0;
    this.shotsFired = 0; this.shotsHit = 0; this.emptyT = 0;
    for (const s of this.shells) { s.m.visible = false; s.life = 0; }
    this.clearGrenades();
    this.equip(loadout.primary, true);
  },
  noAmmoMsg() {
    const other = this.order.find((k) => k !== this.cur && k !== 'he' && (this.ammo[k] > 0 || this.reserve[k] > 0));
    return other ? 'انتهت أمشاط هذا السلاح — بدّل إلى ' + WEAPONS[other].name : (this.hasGrenade ? 'انتهت الذخيرة — بقيت القنبلة' : 'انتهت الذخيرة');
  },
  get speed() { return WEAPONS[this.cur] ? WEAPONS[this.cur].speed : 5; },
  equip(key, instant) {
    if (key === 'he' && !this.hasGrenade) return false;
    if (key === this.cur && !instant) return false;
    if (this.state === 'throw') return false;
    if (this.state === 'reload') SFX.cancelReload();
    SFX.stopGuns();
    if (this.cur && this.models[this.cur]) this.models[this.cur].root.visible = false;
    this.cur = key;
    const m = this.models[key];
    m.root.visible = true;
    for (const g of m.guns) { if (g.inst.parts.mag) { g.inst.parts.mag.position.copy(g.magHome); g.inst.parts.mag.rotation.set(0, 0, 0); g.inst.parts.mag.visible = true; } }
    this.state = 'draw'; this.stateT = 0; this.stateDur = instant ? 0.4 : WEAPONS[key].draw;
    Touch.ads = false;
    if (Touch.onWeapon) Touch.onWeapon(key);
    this.nextFire = Math.max(this.nextFire, this.time + 0.05);
    if (!instant) SFX.equipSnd(key);
    HUD.weapon();
    if (key === 'he') HUD.hint(`اضغط ${FIRE_WORD()} لرمي القنبلة — تصيب أقرب خصم أمامك تلقائياً`, 3);
    return true;
  },
  cycle(dir) {
    if (this.time - this.lastWheel < 0.12) return;
    this.lastWheel = this.time;
    const avail = this.order.filter((k) => k !== 'he' || this.hasGrenade);
    let i = avail.indexOf(this.cur);
    i = (i + dir + avail.length) % avail.length;
    this.equip(avail[i]);
  },
  startReload() {
    const w = WEAPONS[this.cur];
    if (!w || this.cur === 'he' || this.state === 'reload' || this.state === 'throw') return;
    if (this.ammo[this.cur] >= w.mag) return;
    if (!(this.reserve[this.cur] > 0)) { HUD.hint(this.noAmmoMsg(), 2.2); return; }
    this.state = 'reload'; this.stateT = 0; this.stateDur = w.reload; this.reloadEmpty = this.ammo[this.cur] === 0;
    Touch.ads = false;
    SFX.reloadSeq(this.cur, w.reload);
    HUD.hint('', 0);
  },
  // انتشار الرصاص الحالي بالدرجات: معادلة اللعبة الأولى كما هي
  spreadNow() {
    const w = WEAPONS[this.cur]; if (!w || this.cur === 'he') return 0;
    let spread = w.spreadBase + this.fireSpread;
    const sp = Player.speedH;
    spread += w.spreadMove * clamp((sp - 0.9) / Math.max(0.5, w.speed - 0.9), 0, 1);
    if (!Player.onGround) spread += w.spreadAir;
    if (Player.stance === 2) spread *= 0.55;
    else if (Player.crouching && Player.onGround) spread *= 0.72;
    spread *= 1 - 0.65 * this.adsT;
    return spread;
  },
  update(dt) {
    this.time += dt;
    if (Player.alive) {
      if (Input.hit('Digit1') || Input.hit('Numpad1')) this.equip(this.order[0]);
      if (Input.hit('Digit2') || Input.hit('Numpad2')) this.equip(this.order[1]);
      
      if (Input.wheel) this.cycle(Input.wheel > 0 ? 1 : -1);
      if (Input.hit('KeyR')) this.startReload();
    }
    // التصويب بالمنظار (الزر الأيمن على الحاسوب، وزر المنظار على الجوال)
    const canAds = this.cur !== 'he' && this.state !== 'reload' && this.state !== 'throw' && this.state !== 'draw' && Player.alive && !Player.sprinting;
    this.ads = canAds && (Input.adsHeld || Touch.ads);
    this.adsT = damp(this.adsT, this.ads ? 1 : 0, 13, dt);
    if (this.adsT < 0.002) this.adsT = 0;
    this.stateT += dt;
    const w = WEAPONS[this.cur];
    if (this.state === 'draw' && this.stateT >= this.stateDur) this.state = 'idle';
    if (this.state === 'reload' && this.stateT >= this.stateDur) {
      const take = Math.min(w.mag - this.ammo[this.cur], this.reserve[this.cur] || 0);
      this.ammo[this.cur] += take; this.reserve[this.cur] -= take; this.state = 'idle'; HUD.ammo();
    }
    if (this.state === 'throw') this.updateThrow(dt);
    this.firing = false;
    if (Player.alive && Game.state === 'playing' && this.state === 'idle' && (Input.fireHeld || Input.firePressed)) this.tryFire();
    this.fireSpread = damp(this.fireSpread, 0, this.firing ? 0.5 : 6.5, dt);
    this.animate(dt);
    this.updateShells(dt);
    this.updateGrenades(dt);
    // نفاد كل الذخيرة والقنبلة = خسارة
    if (Game.state === 'playing' && this.state === 'idle' && !this.hasGrenade && !this.grenades.length && this.cur !== 'he'
      && this.order.every((k) => k === 'he' || (this.ammo[k] <= 0 && !(this.reserve[k] > 0)))) {
      this.emptyT = (this.emptyT || 0) + dt;
      if (this.emptyT > 1.2) { this.emptyT = 0; Game.onDeath('ammo'); }
    } else this.emptyT = 0;
  },
  tryFire() {
    const key = this.cur, w = WEAPONS[key];
    if (key === 'he') { if (Input.firePressed) this.startThrow(); return; }
    if (!w.auto && !Input.firePressed) return;
    if (this.time < this.nextFire) return;
    if (this.ammo[key] <= 0) { if (Input.firePressed || this.reserve[key] > 0) SFX.dry(w.kind); this.nextFire = this.time + 0.3; this.startReload(); return; }
    this.nextFire = this.time + w.interval;
    this.ammo[key]--;
    this.firing = true;
    this.shoot(w);
    HUD.ammo();
    if (this.ammo[key] === 0) HUD.hint(this.reserve[key] > 0 ? `اضغط ${RELOAD_WORD()} لتعبئة السلاح` : this.noAmmoMsg(), 2.2);
  },
  shoot(w) {
    const cam = Game.camera;
    const spread = this.spreadNow();
    const dir = cam.getWorldDirection(new V3());
    const right = new V3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new V3().setFromMatrixColumn(cam.matrixWorld, 1);
    const r = Math.tan(Math.sqrt(Math.random()) * spread * DEG), a = Math.random() * Math.PI * 2;
    dir.addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    const m = this.models[this.cur];
    const gi = w.kind === 'dual' ? this.dualSide : 0, g = m.guns[gi];
    const res = Game.shootRay(cam.position.clone(), dir, w.dmg);
    this.shotsFired++; if (res.hitBot) this.shotsHit++;
    // نقطة الفوهة في العالم (تقريبية) لخط الرصاصة والضوء
    const side = w.kind === 'dual' ? (gi === 0 ? 1 : -1) : 1;
    const muzzle = cam.position.clone().addScaledVector(right, (w.kind === 'dual' ? 0.17 : 0.11) * side).addScaledVector(up, -0.09).addScaledVector(cam.getWorldDirection(new V3()), 0.55);
    FX.muzzle(muzzle);
    if (res.point && Math.random() < 0.5) FX.tracer(muzzle, res.point, 0.014, 0.05);
    // الارتداد
    this.fireSpread = Math.min(w.maxFireSpread, this.fireSpread + w.spreadFire);
    const steady = (1 - 0.3 * this.adsT) * (Player.stance === 2 ? 0.7 : 1);
    Player.recoilP = Math.min(w.kickMax, Player.recoilP + w.kick * rand(0.75, 1.1) * steady);
    Player.recoilY += rand(-1, 1) * w.kickYaw * steady;
    SFX.shot(w.sound, w.interval);
    // حركة المجسم
    if (w.kind === 'dual') { this.sideKick[gi] = 1; this.dualSide = 1 - this.dualSide; }
    else this.kick = Math.min(1.6, this.kick + (w.kind === 'pistol' ? 1.6 : 1));
    g.flash.visible = true; g.flash.userData.t = 0.045; g.flash.rotation.z = rand(0, 6.28); g.flash.scale.setScalar(rand(0.8, 1.25));
    g.slideT = 1;
    this.ejectShell(g, side);
  },
  ejectShell(g, dirSign) {
    const e = g.inst.meta && this.models[this.cur].cfg.eject; if (!e) return;
    const s = this.shells.find((x) => !x.m.visible) || this.shells[0];
    g.inst.root.updateWorldMatrix(true, false);
    s.m.position.set(e[0], e[1], e[2]).applyMatrix4(g.inst.root.matrixWorld);
    s.v.set(rand(0.7, 1.2) * dirSign, rand(0.7, 1.1), rand(0.05, 0.3));
    s.w.set(rand(-20, 20), rand(-20, 20), rand(-20, 20));
    s.life = 0.55; s.m.visible = true;
  },
  updateShells(dt) {
    for (const s of this.shells) {
      if (!s.m.visible) continue;
      s.life -= dt;
      if (s.life <= 0) { s.m.visible = false; continue; }
      s.v.y -= 5.5 * dt;
      s.m.position.addScaledVector(s.v, dt);
      s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; s.m.rotation.z += s.w.z * dt;
    }
  },
  animate(dt) {
    const m = this.models[this.cur];
    if (!m) return;
    const cam = Game.camera, w = m.w, cfg = m.cfg;
    // إضاءة نموذج السلاح بحسب اتجاه النظر
    _q1.copy(cam.quaternion).invert();
    this.vmSun.position.copy(SUN_DIR).applyQuaternion(_q1).multiplyScalar(5);
    this.vmHemi.position.set(0, 1, 0).applyQuaternion(_q1);
    // تمايل السلاح واهتزازه وارتداده: قيم اللعبة الأولى
    const mx = Game.state === 'playing' ? Input.mx : 0, my = Game.state === 'playing' ? Input.my : 0;
    this.swayX = damp(this.swayX, clamp(-mx * 0.0005, -0.045, 0.045), 9, dt);
    this.swayY = damp(this.swayY, clamp(my * 0.0005, -0.045, 0.045), 9, dt);
    const sp = Player.onGround ? Player.speedH : 0;
    const spf = clamp(sp / 5, 0, 1);
    this.bobPhase += dt * (3 + sp * 1.55);
    const bobX = Math.sin(this.bobPhase) * 0.008 * spf;
    const bobY = -Math.abs(Math.cos(this.bobPhase)) * 0.011 * spf;
    const idle = Math.sin(this.time * 1.7) * 0.0016;
    this.airY = damp(this.airY, clamp(-Player.vel.y * 0.0045, -0.035, 0.035), 8, dt);
    this.kick = damp(this.kick, 0, 13, dt);
    this.sideKick[0] = damp(this.sideKick[0], 0, 16, dt);
    this.sideKick[1] = damp(this.sideKick[1], 0, 16, dt);
    let ox = 0, oy = 0, oz = 0, rx = 0, ry = 0, rz = 0;
    const st = this.state, tn = this.stateDur > 0 ? clamp(this.stateT / this.stateDur, 0, 1) : 1;
    if (st === 'draw') {
      const k = smooth(tn);
      oy -= (1 - k) * 0.24; rx -= (1 - k) * 0.8; rz += (1 - k) * 0.25;
    }
    const kind = w.kind, pist = kind === 'pistol';
    // حركة التعبئة للمجسمات الجديدة، موزونة على مدة التعبئة الأصلية
    const R = cfg.reload; let t = this.stateT;
    if (st === 'reload' && R) {
      t = this.stateT * ((R.dur || this.stateDur) / this.stateDur);
      const G = R.gun; ox += kf(G.x, t); oy += kf(G.y, t); oz += kf(G.z, t); rx += kf(G.rx, t); ry += kf(G.ry, t); rz += kf(G.rz, t);
    }
    if (!Player.alive) { oy -= Math.min(0.4, Player.deathT * 0.4); }
    const a = smooth(this.adsT), na = 1 - 0.75 * a;
    const hp = cfg.hip.p, ap = cfg.ads.p, hr = cfg.hip.r, ar = cfg.ads.r;
    const prone = Player.stance === 2 ? (1 - a) * 0.025 : 0;
    m.gun.position.set(
      lerp(hp[0], ap[0], a) + ox + (this.swayX + bobX) * na,
      lerp(hp[1], ap[1], a) + oy + (this.swayY + bobY + idle) * na + this.airY - prone,
      lerp(hp[2], ap[2], a) + oz + this.kick * (pist ? 0.05 : 0.032) * (1 - 0.4 * a));
    m.gun.rotation.set(
      lerp(hr[0], ar[0], a) + rx + this.kick * (pist ? 0.16 : 0.055) * (1 - 0.5 * a),
      lerp(hr[1], ar[1], a) + ry + this.swayX * 1.4 * na,
      lerp(hr[2], ar[2], a) + rz + this.swayX * 0.7 * na);
    // الأجزاء المتحركة لكل مجسم
    for (let gi = 0; gi < m.guns.length; gi++) {
      const g = m.guns[gi], parts = g.inst.parts, isL = g.side < 0;
      g.slideT = damp(g.slideT, 0, 26, dt);
      if (kind === 'dual') { g.pivot.position.z = this.sideKick[gi] * 0.04; g.pivot.rotation.x = this.sideKick[gi] * 0.14; g.pivot.position.x = g.side * lerp(cfg.dualX, cfg.dualX * 0.62, a); }
      let magY = 0, magZ = 0, magRX = 0, tt = t - (isL ? (R && R.magDelayL) || 0 : 0);
      if (st === 'reload' && R && R.mag) { magY = kf(R.mag.y, tt); magZ = kf(R.mag.z, tt); magRX = kf(R.mag.rx, tt); }
      if (parts.mag) { parts.mag.position.set(g.magHome.x, g.magHome.y + magY, g.magHome.z + magZ); parts.mag.rotation.x = magRX; }
      // أقسام المسدس: ترجع مع كل طلقة، وتبقى للخلف عند فراغ المخزن حتى تحريرها
      if (parts.slide) {
        let back = g.slideT;
        const empty = this.ammo[this.cur] === 0;
        if (st === 'reload') { const rel = isL ? R.slideReleaseL || R.slideRelease : R.slideRelease; back = this.reloadEmpty ? (t < rel ? 1 : Math.max(0, 1 - (t - rel) / 0.05)) : 0; }
        else if (empty && st !== 'draw') back = 1;
        parts.slide.position.z = back * (cfg.slide || 0.04);
      }
      if (parts.bolt) { let b = g.slideT * 0.6; if (st === 'reload' && R.bolt) b = kf(R.bolt, t); parts.bolt.position.z = b * 0.05; }
      if (g.flash.visible) { g.flash.userData.t -= dt; if (g.flash.userData.t <= 0) g.flash.visible = false; }
      Hands.update(g, m, st, t, dt);
    }
    if (kind === 'grenade') this.animateGrenade(m, dt);
  },
  // ===== القنبلة (كاللعبة الأولى): قنبلة واحدة تطير بقوس نحو أقرب خصم أمامك وتصيبه تلقائياً =====
  startThrow() {
    if (!this.hasGrenade || this.state !== 'idle') return;
    const target = Bots.grenadeTarget();
    if (!target) { HUD.hint('لا يوجد خصم الآن — احتفظ بقنبلتك', 2); return; }
    this.state = 'throw'; this.stateT = 0; this.stateDur = 0.95; this.thrown = false;
    this.throwTarget = target;
    target.grenadeIncoming = true;
    SFX.pin(); HUD.hint('', 0);
  },
  animateGrenade(m, dt) {
    const g = m.guns[0]; const t = this.state === 'throw' ? clamp(this.stateT / this.stateDur, 0, 1) : 0;
    const p = g.pivot; let ex = 0; p.position.set(0, 0, 0);
    // القنبلة قائمة: رأسها للأعلى وذراع الأمان تحت راحة اليد اليمنى
    if (!this.nadeQ) this.nadeQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, -1), new V3(1, 0, 0), new V3(0, -1, 0)));
    if (this.state === 'throw') {
      // توقيت اللعبة الأولى: نزع المسمار، سحب اليد للخلف، الرمي، ثم نزول اليد
      if (t < 0.22) { p.position.set(0, t * 0.1, 0); }
      else if (t < 0.48) { const k = smooth((t - 0.22) / 0.26); p.position.set(0.05 * k, 0.022 + 0.07 * k, 0.17 * k); ex = 0.4 * k; }
      else if (t < 0.62) { const k = smooth((t - 0.48) / 0.14); p.position.set(0.05 - 0.08 * k, 0.092 + 0.06 * k, 0.17 - 0.27 * k); ex = 0.4 - 0.6 * k; }
      else { const k = smooth((t - 0.62) / 0.38); p.position.set(-0.03 - 0.03 * k, 0.152 - 0.5 * k, -0.1 + 0.1 * k); ex = -0.2; }
    }
    p.quaternion.setFromAxisAngle(_vx, ex).multiply(this.nadeQ);
    const gone = this.state === 'throw' && this.thrown;
    for (const k in g.inst.parts) g.inst.parts[k].visible = !gone;      // بعد الرمي تبقى اليد وحدها لحظة ثم تنزل
  },
  updateThrow() {
    const t = clamp(this.stateT / this.stateDur, 0, 1);
    if (!this.thrown && t > 0.53) { this.thrown = true; this.releaseGrenade(); }
    if (this.stateT >= this.stateDur) {
      this.state = 'idle';
      this.hasGrenade = false; this.ammo.he = 0;
      HUD.weapon();
      this.equip(this.order[0]);
    }
  },
  releaseGrenade() {
    SFX.throwWhoosh();
    const cam = Game.camera;
    const dir = cam.getWorldDirection(new V3());
    const right = new V3().setFromMatrixColumn(cam.matrixWorld, 0);
    const start = cam.position.clone().addScaledVector(dir, 0.5).addScaledVector(right, 0.15);
    const inst = Assets.weaponInstance('grenade'); const g = new THREE.Group(); g.add(inst.root); g.scale.setScalar(2.2);
    g.position.copy(start);
    Game.scene.add(g);
    const bot = this.throwTarget;
    const dist = start.distanceTo(bot.pos);
    this.grenades.push({ g, start, bot, t: 0, dur: clamp(dist / 26, 0.85, 1.5), lift: dist * 0.14 + 1.6, trail: 0 });
  },
  updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const gr = this.grenades[i];
      gr.t += dt / gr.dur;
      const bot = gr.bot;
      const alive = bot && Bots.list.indexOf(bot) >= 0;
      const target = alive ? new V3(bot.pos.x, bot.pos.y + 0.9, bot.pos.z) : gr.lastTarget || gr.g.position.clone();
      gr.lastTarget = target.clone();
      const t = Math.min(1, gr.t);
      const mid = gr.start.clone().lerp(target, 0.5); mid.y += gr.lift;
      const p = new V3().copy(gr.start).multiplyScalar((1 - t) * (1 - t)).addScaledVector(mid, 2 * (1 - t) * t).addScaledVector(target, t * t);
      gr.g.position.copy(p);
      gr.g.rotation.x += dt * 9; gr.g.rotation.z += dt * 5;
      gr.trail -= dt;
      if (gr.trail <= 0) {
        gr.trail = 0.016;
        FX.add.spawn({ x: p.x, y: p.y, z: p.z, size: 0.5, size1: 0.1, life: 0.35, r: 1, g: 0.85, b: 0.4, a: 0.9, cell: 1 });
        FX.alpha.spawn({ x: p.x, y: p.y, z: p.z, vy: 0.4, size: 0.25, size1: 0.9, life: 0.8, r: 0.6, g: 0.6, b: 0.6, a: 0.35, cell: 0 });
      }
      if (gr.t >= 1) {
        Game.scene.remove(gr.g);
        FX.explosion(p, 0.8);
        SFX.grenadeBoom(p);
        Game.explode(p, alive ? bot : null);
        this.grenades.splice(i, 1);
      }
    }
  },
  clearGrenades() { for (const gr of this.grenades) Game.scene.remove(gr.g); this.grenades.length = 0; },
};

// ---- 08b_hands ----
// ===================== يدا اللاعب: قبضات مضبوطة على كل سلاح (أصابع تلتف حول المقبض والواقي والمخزن) =====================
// كل «قبضة» = شكل اليد (مواضع الرؤوس) + موضع الرسغ بالنسبة للسلاح. الانتقال بين قبضتين يمزج الشكل والموضع معاً.
const Hands = {
  mat: null, tint: { arm: [0.86, 0.68, 0.58], hand: [0.86, 0.68, 0.58] }, sleeve: 0, list: [], sides: null, grasps: null,
  init() {
    if (this.grasps || !ASSETS.handsBin || !ASSETS.handsMeta) return;
    const buf = b64ToBuffer(ASSETS.handsBin), M = ASSETS.handsMeta;
    this.sides = {}; this.grasps = {};
    for (const s in M.sides) {
      const d = M.sides[s], n = d.nv;
      const uv16 = new Uint16Array(buf, d.uv, n * 2), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = uv16[i] / 65535;
      const h8 = new Uint8Array(buf, d.hand, n), hand = new Float32Array(n); for (let i = 0; i < n; i++) hand[i] = h8[i] / 255;
      const sleeve = new Float32Array(n); for (let i = 0; i < n; i++) sleeve[i] = 1 - smooth(clamp((hand[i] - 0.2) / 0.07, 0, 1));
      this.sides[s] = { nv: n, index: new THREE.BufferAttribute(new Uint16Array(buf, d.idx, d.ni), 1), uv: new THREE.BufferAttribute(uv, 2), hand, sleeve };
    }
    for (const k in M.grasps) {
      const g = M.grasps[k], n = this.sides[g.side].nv;
      const p16 = new Int16Array(buf, g.pos, n * 3), n8 = new Int8Array(buf, g.nrm, n * 3);
      const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) { pos[i] = p16[i] * M.scale; nrm[i] = n8[i] / 127; }
      this.grasps[k] = { name: k, side: g.side, part: g.part, pos, nrm, p: new THREE.Vector3().fromArray(g.p), q: new THREE.Quaternion().fromArray(g.q), elbow: g.elbow };
    }
  },
  material() {
    if (this.mat) return this.mat;
    const src = Assets.hands && Assets.hands.R_rifle ? Assets.hands.R_rifle.material : null;
    this.mat = new THREE.MeshStandardMaterial({ map: src ? src.map : null, normalMap: src ? src.normalMap || null : null, roughness: 0.62, metalness: 0, vertexColors: true });
    if (this.mat.normalMap) this.mat.normalScale.set(0.7, 0.7);
    return this.mat;
  },
  // يد جديدة (R أو L): شبكة بمواضع قابلة للتحديث داخل مجموعة تمثل الرسغ
  make(side) {
    const S = this.sides[side], g = new THREE.BufferGeometry();
    g.setIndex(S.index); g.setAttribute('uv', S.uv);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S.nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(S.nv * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(S.nv * 3), 3));
    const mesh = new THREE.Mesh(g, this.material()); mesh.frustumCulled = false;
    const wrap = new THREE.Group(); wrap.add(mesh);
    const h = { side, wrap, mesh, a: null, b: null, u: -1 };
    this.list.push(h); this.paint(h);
    return h;
  },
  paint(h) {
    const c = h.mesh.geometry.attributes.color, S = this.sides[h.side], hv = S.hand, a = this.tint.arm, b = this.tint.hand, sl = this.sleeve > 0;
    for (let i = 0; i < c.count; i++) {
      // مع الكم: حد واضح عند طرف الكم مع ظل خفيف تحته. بلا كم: تدرّج ناعم
      const k = sl ? 1 - S.sleeve[i] : smooth(clamp((hv[i] - 0.25) / 0.5, 0, 1));
      const sh = sl ? 1 - 0.28 * Math.exp(-Math.pow((hv[i] - 0.3) / 0.05, 2)) : 1;
      c.setXYZ(i, (a[0] + (b[0] - a[0]) * k) * sh, (a[1] + (b[1] - a[1]) * k) * sh, (a[2] + (b[2] - a[2]) * k) * sh);
    }
    c.needsUpdate = true;
  },
  // لون اليد والساعد من ألوان الشخصية المختارة (قفاز، كمّ، بشرة)
  setCharacter(key) {
    const cm = (ASSETS.charMeta || {})[key];
    const lin = (v) => v.map((x) => Math.pow(x, 2.2) / 0.6);
    if (cm) this.tint = { arm: lin(cm.forearm), hand: lin(cm.hand) }; else this.tint = { arm: [0.86, 0.68, 0.58], hand: [0.86, 0.68, 0.58] };
    // شخصية بكمّ طويل إذا اختلف لون الساعد عن لون اليد اختلافاً واضحاً
    const d = cm ? Math.hypot(cm.forearm[0] - cm.hand[0], cm.forearm[1] - cm.hand[1], cm.forearm[2] - cm.hand[2]) : 0;
    this.sleeve = d > 0.1 ? 0.0055 : 0;
    this.list = this.list.filter((h) => h.wrap.parent);
    for (const h of this.list) { this.paint(h); const A = h.a, B = h.b, u = h.u; h.a = null; if (A) this.shape(h, A, B, u); }
  },
  // شكل اليد: مزج بين قبضتين
  shape(h, A, B, u) {
    if (!B || u <= 0.0005) { B = A; u = 0; } else if (u >= 0.9995) { A = B; u = 0; }
    if (h.a === A && h.b === B && Math.abs(h.u - u) < 0.002) return;
    h.a = A; h.b = B; h.u = u;
    const P = h.mesh.geometry.attributes.position, N = h.mesh.geometry.attributes.normal, p = P.array, n = N.array;
    if (u === 0) { p.set(A.pos); n.set(A.nrm); }
    else { const pa = A.pos, pb = B.pos, na = A.nrm, nb = B.nrm, v = 1 - u; for (let i = 0; i < p.length; i++) { p[i] = pa[i] * v + pb[i] * u; n[i] = na[i] * v + nb[i] * u; } }
    // الكُمّ: ننفخ الساعد قليلاً فيظهر حدّ الكم عند الرسغ
    if (this.sleeve > 0) { const sw = this.sides[h.side].sleeve, t = this.sleeve; for (let i = 0, j = 0; i < sw.length; i++, j += 3) { const k = sw[i] * t; if (k > 0) { p[j] += n[j] * k; p[j + 1] += n[j + 1] * k; p[j + 2] += n[j + 2] * k; } } }
    P.needsUpdate = true; N.needsUpdate = true;
  },
  // موضع الرسغ لقبضة ما، مع متابعة الجزء المتحرك (المخزن) إن كانت القبضة عليه
  target(g, G, outP, outQ) {
    outP.copy(G.p); outQ.copy(G.q);
    const part = G.part !== 'body' ? g.inst.parts[G.part] : null;
    if (part) { // القبضة محسوبة والجزء في مكانه الأصلي: نطبّق عليها حركة الجزء الحالية
      const home = G.part === 'mag' && g.magHome ? g.magHome : _hz;
      outP.sub(home).applyQuaternion(part.quaternion).add(part.position); outQ.premultiply(part.quaternion);
    }
  },
  attach(g, w, cfg) {
    if (!this.grasps) return;
    const H = cfg.hands || {};
    const build = (side, def) => {
      if (!def) return null;
      if (typeof def === 'string') def = { 0: def };
      const modes = {}; let any = false;
      for (const k in def) if (this.grasps[def[k]]) { modes[k] = this.grasps[def[k]]; any = true; }
      if (!any) return null;
      const h = this.make(side); h.modes = modes; g.inst.root.add(h.wrap); return h;
    };
    g.rh = build('R', H.r); if (g.rh) { g.rh.idle = 0; g.rh.sign = 1; }
    g.lh = build('L', H.l); if (g.lh) { g.lh.idle = H.lIdle || 0; g.lh.sign = -1; }
    if (g.rh) this.place(g, g.rh, null, m_dummy, 'idle', 0);
    if (g.lh) this.place(g, g.lh, null, m_dummy, 'idle', 0);
  },
  // وضع اليد لرقم «الحالة»: 0 موضعها الأساسي، 1 مع المخزن، 2 ذراع التعمير، 3 زر تحرير الأقسام، 4 بعيدة تحت الشاشة
  modeTarget(g, h, id, cfg, t, outP, outQ) {
    const M = h.modes, R = cfg.reload;
    let G = M[id];
    if (id === 4 || !G) { // خارج الشاشة: شكل قبضة المخزن (أو الأساسية) منخفضاً إلى جهة اليد
      G = M[1] || M[0] || M[Object.keys(M)[0]]; this.target(g, G, outP, outQ); outP.x += h.sign * 0.1; outP.y -= 0.34; outP.z += 0.06; return G;
    }
    this.target(g, G, outP, outQ);
    if (id === 2 && R && R.bolt) outP.z += kf(R.bolt, t) * (cfg.boltTravel || 0.05);
    return G;
  },
  place(g, h, keys, cfg, st, t) {
    let a = h.idle, b = h.idle, u = 0;
    if (st === 'reload' && keys) {
      a = b = keys[0][1];
      for (let k = 1; k < keys.length; k++) { if (t <= keys[k][0]) { a = keys[k - 1][1]; b = keys[k][1]; u = smooth(clamp((t - keys[k - 1][0]) / Math.max(1e-6, keys[k][0] - keys[k - 1][0]), 0, 1)); break; } a = b = keys[k][1]; u = 0; }
    }
    if (a === b) u = 0;
    const GA = this.modeTarget(g, h, a, cfg, t, _hp1, _hq1);
    if (u > 0) {
      const GB = this.modeTarget(g, h, b, cfg, t, _hp2, _hq2);
      h.wrap.position.lerpVectors(_hp1, _hp2, u); h.wrap.quaternion.slerpQuaternions(_hq1, _hq2, u);
      // قوس جانبي أثناء الانتقال حتى لا تخترق اليد السلاح
      const arc = Math.sin(u * Math.PI); h.wrap.position.x += h.sign * arc * 0.045; h.wrap.position.y -= arc * 0.015;
      this.shape(h, GA, GB, u);
    } else { h.wrap.position.copy(_hp1); h.wrap.quaternion.copy(_hq1); this.shape(h, GA, null, 0); }
    h.wrap.visible = !(a === 4 && b === 4);
  },
  update(g, m, st, t, dt) {
    const R = m.cfg.reload;
    if (g.rh) this.place(g, g.rh, R && R.rh ? R.rh.mode : null, m.cfg, st, t);
    if (g.lh) this.place(g, g.lh, R && R.lh ? R.lh.mode : null, m.cfg, st, t);
  },
};
const m_dummy = {};
const _hp1 = new THREE.Vector3(), _hp2 = new THREE.Vector3(), _hq1 = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _hz = new THREE.Vector3();

// ---- planes ----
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

// ---- 10_projectiles ----
// ===================== قذائف الطائرات =====================
const Projectiles = {
  list: [],
  init(scene) {
    this.scene = scene;
    const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, 0, 0.5);
    this.tracerGeo = tg;
    this.tracerMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.tracerCore = new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    // صاروخ
    const rocket = new THREE.Group();
    const bodyM = new THREE.MeshLambertMaterial({ color: 0xd8d6d0 });
    const tipM = new THREE.MeshLambertMaterial({ color: 0xb83a24 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 10), bodyM); b.rotation.x = Math.PI / 2; rocket.add(b);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 10), tipM); tip.rotation.x = Math.PI / 2; tip.position.z = 0.8; rocket.add(tip);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.24), bodyM); f.position.z = -0.55; f.rotation.z = (i * Math.PI) / 2; f.position.x = Math.sin((i * Math.PI) / 2) * 0.12; f.position.y = Math.cos((i * Math.PI) / 2) * 0.12; rocket.add(f); }
    this.rocketProto = rocket;
  },
  clear() { for (const p of this.list) this.scene.remove(p.mesh); this.list = []; },
  fireAtPlayer(from, speed, dmg, spread, lead, kind) {
    const target = Player.aimPoint(new V3());
    const dist = from.distanceTo(target);
    const tof = dist / speed;
    target.x += Player.vel.x * tof * lead;
    target.z += Player.vel.z * tof * lead;
    // انحراف عشوائي على قرص عمودي على اتجاه الإطلاق
    const dir = target.clone().sub(from).normalize();
    const a = new V3(0, 1, 0).cross(dir).normalize();
    const b = dir.clone().cross(a).normalize();
    const r = Math.sqrt(Math.random()) * spread, ang = Math.random() * Math.PI * 2;
    target.addScaledVector(a, Math.cos(ang) * r).addScaledVector(b, Math.sin(ang) * r * 0.8);
    const vel = target.sub(from).normalize().multiplyScalar(speed);
    let mesh;
    if (kind === 'rocket') {
      mesh = this.rocketProto.clone();
    } else {
      mesh = new THREE.Group();
      const glow = new THREE.Mesh(this.tracerGeo, this.tracerMat); glow.scale.set(0.12, 0.12, 2.6); mesh.add(glow);
      const core = new THREE.Mesh(this.tracerGeo, this.tracerCore); core.scale.set(0.045, 0.045, 2.2); mesh.add(core);
      mesh.children.forEach((c) => { c.renderOrder = 7; c.frustumCulled = false; });
    }
    mesh.position.copy(from);
    mesh.lookAt(from.clone().sub(vel));
    this.scene.add(mesh);
    this.list.push({ kind, pos: from.clone(), vel, dmg, life: 0, mesh, whiz: false, trail: 0 });
  },
  update(dt) {
    const head = new V3(), feet = new V3();
    const r = CFG.playerRadius + 0.1;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life += dt;
      const prev = p.pos.clone();
      if (p.kind === 'rocket') p.vel.multiplyScalar(1 + dt * 0.35);
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.lookAt(p.pos.clone().sub(p.vel));
      if (p.kind === 'rocket') {
        p.mesh.lookAt(p.pos.clone().add(p.vel));
        p.trail -= dt;
        if (p.trail <= 0) {
          p.trail = 0.02;
          const back = p.vel.clone().normalize().multiplyScalar(-0.8).add(p.pos);
          FX.add.spawn({ x: back.x, y: back.y, z: back.z, size: rand(0.6, 0.9), size1: 0.2, life: 0.18, r: 1, g: 0.75, b: 0.35, a: 1, cell: 2 });
          FX.alpha.spawn({ x: back.x, y: back.y, z: back.z, vx: rand(-0.3, 0.3), vy: rand(0, 0.5), vz: rand(-0.3, 0.3), size: 0.5, size1: 1.8, life: rand(1.0, 1.6), r: 0.75, g: 0.73, b: 0.7, a: 0.5, cell: 0, drag: 1 });
        }
      }
      // إصابة اللاعب
      if (Player.alive && Game.state === 'playing') {
        feet.set(Player.pos.x, Player.pos.y + 0.15, Player.pos.z);
        head.set(Player.pos.x, Player.pos.y + Player.hull() - 0.05, Player.pos.z);
        const res = segSegDist2(prev, p.pos, feet, head);
        if (res.d2 < r * r) {
          const hp = prev.clone().lerp(p.pos, res.s);
          if (p.kind === 'rocket') this.explode(p, hp, true);
          else { Player.damage(p.dmg, prev); FX.sparks(hp, 4, [1, 0.4, 0.3], 2); }
          this.remove(i); continue;
        }
        // صوت مرور الرصاصة
        if (!p.whiz && res.d2 < 6.5 && p.kind === 'bullet') { p.whiz = true; SFX.whiz(p.pos); }
      }
      // اصطدام بالبيئة
      const seg = p.pos.clone().sub(prev);
      const len = seg.length();
      const wh = worldRaycast(prev, seg.divideScalar(len || 1), len);
      if (wh) {
        const hp = prev.clone().addScaledVector(seg, wh.t);
        const n = new V3(wh.nx, wh.ny, wh.nz);
        if (p.kind === 'rocket') this.explode(p, hp.addScaledVector(n, 0.2), false);
        else {
          FX.impact(hp, n, wh.ground ? 'ground' : 'wall');
          if (Math.random() < 0.6) FX.decal(hp, n);
          if (hp.distanceTo(Game.camera.position) < 14) SFX.impact();
        }
        this.remove(i); continue;
      }
      if (p.life > 5 || p.pos.y < -2) { this.remove(i); continue; }
    }
  },
  explode(p, at, direct) {
    FX.explosion(at, 0.7);
    SFX.explosion(at, 0.8);
    const target = Player.aimPoint(new V3());
    const d = at.distanceTo(target);
    const R = 3.4;
    if (direct) Player.damage(p.dmg, at);
    else if (d < R && Player.alive) {
      const dir = target.clone().sub(at);
      const len = dir.length();
      const block = worldRaycast(at, dir.divideScalar(len || 1), len);
      if (!block) Player.damage(Math.round(p.dmg * (1 - d / R) + 2), at);
    }
    if (d < 10) Player.shake = Math.min(1, Player.shake + (1 - d / 10) * 0.8);
  },
  remove(i) { this.scene.remove(this.list[i].mesh); this.list.splice(i, 1); },
};

// ---- hud ----
// ===================== واجهة اللعب =====================
const HUD = {
  arrows: new Map(), cards: new Map(), vign: 0, hintT: 0, hitT: 0, toastT: 0,
  init() {
    this.root = $('#hud');
    this.hpNum = $('#hpNum'); this.hpBar = $('#hpBar'); this.hpBox = $('#health');
    this.ammoNum = $('#ammoNum'); this.wName = $('#wName');
    this.slots = [$('#slot1'), $('#slot2'), $('#slot3')];
    this.prog = $('#progress'); this.feed = $('#feed');
    this.cross = $('#cross'); this.hitm = $('#hitmarker'); this.aim = $('#aimtip');
    this.toastEl = $('#toast'); this.hintEl = $('#hint'); this.vignEl = $('#vignette');
    this.dmgWrap = $('#dmgind'); this.arrowWrap = $('#arrows');
    this.mHp = $('#mHealth'); this.mHpNum = $('#mHpNum'); this.mHpBar = $('#mHpBar b');
    this.mSlots = [$('#mSlot0'), $('#mSlot1')];
    this.qWrap = $('#qcards');
  },
  show(on) { this.root.style.display = on ? 'block' : 'none'; document.body.classList.toggle('ingame', on); },
  reset() {
    this.dmgWrap.innerHTML = '';
    this.arrowWrap.innerHTML = ''; this.arrows.clear(); this.qWrap.innerHTML = ''; this.cards.clear();
    this.vign = 0; this.vignEl.style.opacity = 0;
    this.toastEl.className = ''; this.toastEl.textContent = '';
    this.hintEl.style.opacity = 0; this.aim.style.opacity = 0;
    this.health(); this.weapon(); this.progress();
  },
  health() {
    const h = Math.max(0, Math.round(Player.health));
    this.hpNum.textContent = h;
    this.hpBar.style.width = h + '%';
    this.hpBox.classList.toggle('low', h <= 30);
    this.hpBox.classList.toggle('mid', h > 30 && h <= 60);
    if (this.mHp) {
      this.mHpNum.textContent = h; this.mHpBar.style.width = h + '%';
      this.mHp.classList.toggle('low', h <= 30); this.mHp.classList.toggle('mid', h > 30 && h <= 60);
    }
  },
  weapon() {
    const k = Weapons.cur;
    if (!k) return;
    const w = WEAPONS[k];
    this.wName.textContent = w.name;
    this.slots.forEach((s, i) => {
      s.classList.toggle('on', Weapons.order[i] === k);
      s.classList.toggle('off', i === 2 && !Weapons.hasGrenade);
    });
    if (this.mSlots[0]) this.mSlots.forEach((s, i) => s.classList.toggle('on', Weapons.order[i] === k));
    if (Touch.enabled) Touch.onWeapon(k);
    this.ammo();
  },
  ammo() {
    const k = Weapons.cur;
    if (!k) return;
    const res = $('#ammoRes');
    if (k === 'he') { this.ammoNum.textContent = Weapons.hasGrenade ? '1' : '0'; this.ammoNum.classList.remove('low'); if (res) res.textContent = ''; return; }
    const a = Weapons.ammo[k], m = WEAPONS[k].mag;
    this.ammoNum.textContent = a;
    if (res) res.textContent = '/ ' + (Weapons.reserve[k] || 0);
    if (this.mSlots[0]) this.mSlots.forEach((s, i) => { const wk = Weapons.order[i]; s.querySelector('.am').innerHTML = Weapons.ammo[wk] + '<small>/' + (Weapons.reserve[wk] || 0) + '</small>'; s.classList.toggle('low', wk === k && a <= Math.max(2, Math.floor(m * 0.2))); });
    this.ammoNum.classList.toggle('low', a <= Math.max(2, Math.floor(m * 0.2)));
  },
  progress() {
    let html = '<div class="plabel">الأسئلة</div><div class="dots">';
    for (let i = 0; i < Game.required; i++) html += `<i class="${Game.res[i] === true ? 'on' : Game.res[i] === false ? 'no' : i === Game.k ? 'cur' : ''}"></i>`;
    html += '</div>';
    this.prog.innerHTML = html;
  },
  // بطاقة السؤال وفيها الخيارات بألوان اللوحات نفسها وترتيبها
  addQuestion(p) {
    this.qWrap.innerHTML = ''; this.cards.clear();
    const c = el('div', 'qcard');
    c.innerHTML = `<div class="qbody"><div class="qtext">${p.q.pic ? `<span class="qpic">${escapeHtml(p.q.pic)}</span> ` : ''}${escapeHtml(p.q.q)}</div><div class="qans">${p.q.opts.map((o, i) => `<span class="qa" data-i="${i}" style="--o:${OPT_COLORS[i % 3]}">${escapeHtml(optLabel(o))}</span>`).join('')}</div></div>`;
    this.qWrap.appendChild(c); requestAnimationFrame(() => c.classList.add('in')); this.cards.set(p.id, c);
  },
  markAnswer(p, i, ok) { const c = this.cards.get(p.id); if (c) c.querySelector(`.qa[data-i="${i}"]`).classList.add(ok ? 'good' : 'out'); },
  resolveQuestion(p, ok) {
    const c = this.cards.get(p.id); if (!c) return; this.cards.delete(p.id); c.classList.add(ok ? 'ok' : 'bad');
    setTimeout(() => { c.classList.remove('in'); c.classList.add('gone'); setTimeout(() => c.remove(), 400); }, ok ? 1500 : 300);
  },
  addFeed(text, cls) {
    const e = el('div', 'fd ' + (cls || ''), escapeHtml(text));
    this.feed.appendChild(e);
    while (this.feed.children.length > 4) this.feed.firstChild.remove();
    setTimeout(() => { e.style.transition = 'opacity .5s'; e.style.opacity = 0; setTimeout(() => e.remove(), 520); }, 3600);
  },
  toast(text, type) {
    this.toastEl.className = '';
    void this.toastEl.offsetWidth;
    this.toastEl.textContent = text;
    this.toastEl.className = 'show ' + (type || '');
    this.toastT = 2.4;
  },
  hint(text, dur) {
    if (!text) { this.hintEl.style.opacity = 0; this.hintT = 0; return; }
    this.hintEl.textContent = text; this.hintEl.style.opacity = 1; this.hintT = dur || 2;
  },
  hitMarker(kind) {
    this.hitm.className = 'show' + (kind === 'head' ? ' board' : kind === 'kill' ? ' kill' : '');
    this.hitT = kind === 'kill' ? 0.3 : 0.14;
  },
  damage(amount, from) {
    this.health();
    this.vign = Math.min(0.85, this.vign + 0.25 + amount * 0.02);
    if (from) {
      const cam = Game.camera;
      _q1.copy(cam.quaternion).invert();
      const d = from.clone().sub(cam.position).applyQuaternion(_q1);
      const ang = Math.atan2(d.x, -d.z);
      const e = el('div', 'dmg');
      e.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`;
      this.dmgWrap.appendChild(e);
      setTimeout(() => e.remove(), 1200);
    }
  },
  update(dt) {
    // مؤشر التصويب الديناميكي (معادلة اللعبة الأولى)
    const w = WEAPONS[Weapons.cur];
    let spread = 0;
    if (w && Weapons.cur !== 'he') {
      spread = w.spreadBase + Weapons.fireSpread + w.spreadMove * clamp((Player.speedH - 0.9) / Math.max(0.5, w.speed - 0.9), 0, 1) + (Player.onGround ? 0 : w.spreadAir);
      if (Player.crouching) spread *= 0.72;
    }
    const px = Math.tan(spread * DEG) / Math.tan((CFG.fovY / 2) * DEG) * (window.innerHeight / 2);
    this.cross.style.setProperty('--gap', clamp(4 + px, 4, 70).toFixed(1) + 'px');
    this.cross.style.opacity = Weapons.cur === 'he' || Weapons.state === 'reload' ? 0.35 : 1;
    this.cross.classList.toggle('ads', Weapons.adsT > 0.55);
    // علامة الإصابة
    if (this.hitT > 0) { this.hitT -= dt; if (this.hitT <= 0) this.hitm.className = ''; }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toastEl.classList.remove('show'); }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hintEl.style.opacity = 0; }
    this.vign = Math.max(0, this.vign - dt * 0.9);
    const lowHp = Player.health <= 30 && Player.alive ? 0.25 + Math.sin(performance.now() / 260) * 0.08 : 0;
    this.vignEl.style.opacity = Math.max(this.vign, lowHp).toFixed(3);
    // النص تحت المؤشر: اسم الخصم الذي يصيبه الإطلاق الآن
    const info = Game.state === 'playing' && Weapons.cur !== 'he' ? Planes.aimInfo() : null;
    this.cross.classList.toggle('on', !!info);
    if (info) {
      this.aim.textContent = info.text;
      this.aim.style.setProperty('--c', info.color);
      this.aim.style.opacity = 1;
      this.aim.classList.toggle('ads', Weapons.adsT > 0.5);
    } else this.aim.style.opacity = 0;
    // أسهم الخصوم خارج الشاشة
    const cam = Game.camera;
    const W = window.innerWidth, H = window.innerHeight;
    const live = new Set();
    for (const b of Planes.list) {
      if (b.answered || (b.state !== 'enter' && b.state !== 'hover')) continue;
      live.add(b);
      let a = this.arrows.get(b);
      const v = _hv.set(b.pos.x, b.pos.y - 1.5, b.pos.z).project(cam);
      let x = v.x, y = v.y;
      const behind = v.z > 1;
      if (behind) { x = -x; y = -y; }
      const off = behind || Math.abs(x) > 0.96 || Math.abs(y) > 1.05;
      if (!off) { if (a) a.style.opacity = 0; continue; }
      if (!a) { a = el('div', 'parrow', '<b></b>'); a.style.setProperty('--c', '#ff5a4d'); this.arrowWrap.appendChild(a); this.arrows.set(b, a); }
      if (behind && Math.abs(x) < 0.01 && Math.abs(y) < 0.01) x = 1;
      const ang = Math.atan2(y, x);
      const m = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.82, 1e-3);
      const sx = (x / m) * 0.5 + 0.5, sy = 0.5 - (y / m) * 0.5;
      a.style.opacity = 1;
      a.style.left = (sx * W).toFixed(0) + 'px'; a.style.top = (sy * H).toFixed(0) + 'px';
      a.style.setProperty('--r', (-ang) + 'rad');
    }
    for (const [b, a] of this.arrows) if (!live.has(b)) { a.remove(); this.arrows.delete(b); }
  },
};
const _hv = new THREE.Vector3();

// ---- 11_touch ----
// ===================== التحكم باللمس بنمط ببجي موبايل =====================
const Touch = {
  enabled: false, moveX: 0, moveY: 0, stance: 0, ads: false, sprint: false, sprintLock: false,
  joyId: null, lookId: null, fireId: null, fireLId: null,
  jcx: 0, jcy: 0, R: 60, lx: 0, ly: 0, fx: 0, fy: 0, armed: false, prevWeapon: null,
  init() {
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) this.enable();
    window.addEventListener('touchstart', () => { if (!this.enabled) this.enable(); }, { passive: true });
    const r = $('#touch');
    r.addEventListener('touchstart', (e) => this.onStart(e), { passive: false });
    r.addEventListener('touchmove', (e) => this.onMove(e), { passive: false });
    r.addEventListener('touchend', (e) => this.onEnd(e), { passive: false });
    r.addEventListener('touchcancel', (e) => this.onEnd(e), { passive: false });
    window.addEventListener('resize', () => this.layout());
    this.layout();
  },
  enable() {
    this.enabled = true;
    document.body.classList.add('touch');
    Input.fallback = true;
    this.layout();
  },
  // توزيع الأزرار حسب حجم الشاشة (الجوال والآيباد)
  layout() {
    const W = window.innerWidth, H = window.innerHeight;
    const s = clamp(Math.min(W, H) / 390, 0.9, 1.5);
    this.s = s;
    const put = (id, cx, cy, d, h) => {
      const e = $('#' + id); if (!e) return;
      e.style.width = d + 'px'; e.style.height = (h || d) + 'px';
      e.style.left = (cx - d / 2) + 'px'; e.style.top = (cy - (h || d) / 2) + 'px';
    };
    // اليمين
    put('tFire', W - 128 * s, H - 158 * s, 94 * s);
    put('tScope', W - 46 * s, H - 246 * s, 58 * s);
    put('tJump', W - 42 * s, H - 152 * s, 56 * s);
    put('tCrouch', W - 112 * s, H - 46 * s, 54 * s);
    put('tProne', W - 42 * s, H - 46 * s, 54 * s);
    put('tReload', W - 182 * s, H - 46 * s, 50 * s);
    put('tNade', W - 250 * s, H - 46 * s, 50 * s);
    put('tCancel', W - 250 * s, H - 108 * s, 42 * s);
    // اليسار
    this.R = 60 * s;
    this.jx0 = 132 * s; this.jy0 = H - 122 * s;
    put('tJoy', this.jx0, this.jy0, this.R * 2);
    put('tSprint', this.jx0, this.jy0 - this.R - 52 * s, 46 * s);
    put('tFireL', 150 * s, H - 262 * s, 66 * s);
    put('tPause', 30 * s, 30 * s, 40 * s);
    // الأسفل: خانات الأسلحة والعداد
    const sl = $('#mSlots');
    if (sl) { sl.style.left = (W / 2) + 'px'; sl.style.bottom = (30 * s) + 'px'; sl.style.setProperty('--s', s); }
    const hp = $('#mHealth');
    if (hp) { hp.style.left = (W / 2) + 'px'; hp.style.bottom = (8 * s) + 'px'; hp.style.setProperty('--s', s); }
    if (this.joyId === null) this.resetJoy();
  },
  resetJoy() {
    this.jcx = this.jx0; this.jcy = this.jy0;
    const j = $('#tJoy');
    if (j) { j.style.left = (this.jx0 - this.R) + 'px'; j.style.top = (this.jy0 - this.R) + 'px'; }
    this.knob(0, 0);
  },
  knob(dx, dy) { const k = $('#tKnob'); if (k) k.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; },
  onStart(e) {
    e.preventDefault();
    if (Game.state !== 'playing') return;
    SFX.init(); SFX.resume();
    const W = window.innerWidth, H = window.innerHeight;
    for (const t of e.changedTouches) {
      const b = t.target && t.target.closest ? t.target.closest('.tb, .mslot') : null;
      if (b) { this.button(b, t); continue; }
      const x = t.clientX, y = t.clientY;
      if (x < W * 0.45 && y > H * 0.3 && this.joyId === null) {
        this.joyId = t.identifier;
        if (this.sprintLock) { this.sprintLock = false; $('#tSprint').classList.remove('on'); }
        const d = Math.hypot(x - this.jx0, y - this.jy0);
        if (d > this.R * 1.6) { // عصا عائمة إذا بدأ اللمس بعيداً عنها
          this.jcx = x; this.jcy = y;
          const j = $('#tJoy'); j.style.left = (x - this.R) + 'px'; j.style.top = (y - this.R) + 'px';
        } else { this.jcx = this.jx0; this.jcy = this.jy0; }
        $('#tJoy').classList.add('act');
        this.moveJoy(x, y);
      } else if (this.lookId === null) {
        this.lookId = t.identifier; this.lx = x; this.ly = y;
      }
    }
  },
  moveJoy(x, y) {
    const R = this.R;
    let dx = x - this.jcx, dy = y - this.jcy;
    const l = Math.hypot(dx, dy);
    // منطقة قفل الجري فوق العصا
    this.armed = dy < -R * 1.5 && Math.abs(dx) < R * 0.8;
    $('#tSprint').classList.toggle('arm', this.armed);
    $('#tSprint').classList.toggle('show', dy < -R * 0.7 || this.sprintLock);
    this.sprint = this.armed || (l > R * 1.15 && dy < -R * 0.9);
    if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
    this.moveX = dx / R; this.moveY = dy / R;
    if (Math.hypot(this.moveX, this.moveY) < 0.12) { this.moveX = 0; this.moveY = 0; }
    this.knob(dx, dy);
  },
  button(b, t) {
    const I = Input, id = b.id;
    if (id === 'tFire') {
      I.fireHeld = true; I.firePressed = true;
      this.fireId = t.identifier; this.fx = t.clientX; this.fy = t.clientY;
      b.classList.add('on');
    } else if (id === 'tFireL') {
      I.fireHeld = true; I.firePressed = true;
      this.fireLId = t.identifier; b.classList.add('on');
    } else if (id === 'tScope') { this.ads = !this.ads; }
    else if (id === 'tJump') I.pressed.add('Space');
    else if (id === 'tCrouch') this.setStance(this.stance === 1 ? 0 : 1);
    else if (id === 'tProne') this.setStance(this.stance === 2 ? 0 : 2);
    else if (id === 'tReload') I.pressed.add('KeyR');
    else if (id === 'tNade') {
      if (!Weapons.hasGrenade) HUD.hint('استعملت قنبلتك الوحيدة', 1.6);
      else if (Weapons.cur !== 'he') { this.prevWeapon = Weapons.cur; I.pressed.add('Digit4'); }
    } else if (id === 'tCancel') {
      if (Weapons.cur === 'he' && Weapons.state !== 'throw') I.pressed.add(this.prevWeapon === Weapons.order[1] ? 'Digit2' : 'Digit1');
    } else if (id === 'mSlot0') I.pressed.add('Digit1');
    else if (id === 'mSlot1') I.pressed.add('Digit2');
    else if (id === 'tPause') Game.pause();
  },
  setStance(st) {
    this.stance = st;
    const c = $('#tCrouch'), p = $('#tProne');
    if (c) c.classList.toggle('on', st === 1);
    if (p) p.classList.toggle('on', st === 2);
  },
  onWeapon(key) {
    $('#tCancel').classList.toggle('show', key === 'he');
    $('#tNade').classList.toggle('on', key === 'he');
    $('#tNade').classList.toggle('off', !Weapons.hasGrenade && key !== 'he');
  },
  onMove(e) {
    e.preventDefault();
    const k = 2.6;
    for (const t of e.changedTouches) {
      if (t.identifier === this.joyId) this.moveJoy(t.clientX, t.clientY);
      else if (t.identifier === this.lookId) {
        Input.mx += (t.clientX - this.lx) * k; Input.my += (t.clientY - this.ly) * k;
        this.lx = t.clientX; this.ly = t.clientY;
      } else if (t.identifier === this.fireId) {
        // السحب على زر الإطلاق الأيمن يحرك التصويب كما في ببجي
        Input.mx += (t.clientX - this.fx) * k; Input.my += (t.clientY - this.fy) * k;
        this.fx = t.clientX; this.fy = t.clientY;
      }
    }
  },
  onEnd(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === this.joyId) {
        this.joyId = null;
        $('#tJoy').classList.remove('act');
        if (this.armed) {
          this.sprintLock = true; this.sprint = true; this.moveX = 0; this.moveY = -1;
          $('#tSprint').classList.add('on'); $('#tSprint').classList.remove('arm');
          this.resetJoy(); this.knob(0, -this.R);
        } else {
          this.moveX = 0; this.moveY = 0; this.sprint = false;
          $('#tSprint').classList.remove('show', 'arm');
          this.resetJoy();
        }
        this.armed = false;
      } else if (t.identifier === this.lookId) this.lookId = null;
      else if (t.identifier === this.fireId) { this.fireId = null; $('#tFire').classList.remove('on'); if (this.fireLId === null) Input.fireHeld = false; }
      else if (t.identifier === this.fireLId) { this.fireLId = null; $('#tFireL').classList.remove('on'); if (this.fireId === null) Input.fireHeld = false; }
    }
  },
  reset() {
    this.joyId = this.lookId = this.fireId = this.fireLId = null;
    this.moveX = this.moveY = 0; this.sprint = false; this.sprintLock = false; this.armed = false;
    this.ads = false;
    if (Input) Input.fireHeld = false;
    $$('#touch .tb').forEach((b) => b.classList.remove('on', 'arm', 'show'));
    this.setStance(0);
    const j = $('#tJoy'); if (j) j.classList.remove('act');
    if (this.jx0 != null) this.resetJoy();
  },
  get portrait() { return this.enabled && window.innerHeight > window.innerWidth; },
};
const FIRE_WORD = () => (Touch.enabled ? 'زر الإطلاق' : 'الزر الأيسر');
const RELOAD_WORD = () => (Touch.enabled ? 'زر التعبئة' : 'R');

// ---- main ----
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
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
      'vec3 CustomToneMapping( vec3 color ) { return color; }',
      `vec3 CustomToneMapping( vec3 color ) {
        vec3 c = ACESFilmicToneMapping( color );
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c = mix( vec3( l ), c, 0.96 );
        float w = smoothstep( 0.03, 0.6, l );
        c *= mix( vec3( 0.94, 0.985, 1.06 ), vec3( 1.025, 1.0, 0.965 ), w );
        c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.2 );
        return clamp( c, 0.0, 1.0 );
      }`);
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

})();