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
