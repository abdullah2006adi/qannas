#!/usr/bin/env python3
"""يبني لعبة الدرس في ../../dars من ملفات الساحة المشتركة (../saha/src) وملفات الدرس (src)."""
import json, os, re, shutil, time
H = os.path.dirname(os.path.abspath(__file__)); S = f'{H}/../saha/src'; OUT = f'{H}/../../dars'
rd = lambda p: open(p, encoding='utf-8').read()
def sub(t, a, b, n=1):
    assert t.count(a) >= 1, a[:80]
    return t.replace(a, b) if n == 0 else t.replace(a, b, n)
ver = time.strftime('%y%m%d%H%M')
cfg = rd(f'{S}/00_config.js')
w = rd(f'{S}/08_weapons.js')
# بلا قنبلة: كانت تصيب الجواب الصحيح وحدها، ولا يصح ذلك في سؤال عليه درجة
w = sub(w, "this.order = [loadout.primary, loadout.secondary, 'he'];", "this.order = [loadout.primary, loadout.secondary];")
w = sub(w, "this.hasGrenade = true; this.thrown = false;", "this.hasGrenade = false; this.thrown = false;")
w = sub(w, "if (Input.hit('Digit4') || Input.hit('Numpad4')) { if (!this.hasGrenade) HUD.hint('استعملت قنبلتك الوحيدة', 1.6); else this.equip('he'); }", '')
hud = rd(f'{S}/11_hud.js')
pl = rd(f'{S}/07_player.js')
# أول حركة بعد حجز المؤشر تأتي أحياناً قفزة كبيرة فينقلب النظر إلى أعلى: نتجاهل ربع الثانية الأول
pl = sub(pl, "if (this.locked) this.lockErrors = 0;", "if (this.locked) { this.lockErrors = 0; this.lockAt = performance.now(); this.mx = this.my = 0; }")
pl = sub(pl, "const mx = e.movementX || 0, my = e.movementY || 0;", "if (performance.now() - (this.lockAt || 0) < 250) return;\n      const mx = e.movementX || 0, my = e.movementY || 0;")
hud = sub(hud, "arrows: new Map(),", "arrows: new Map(), cards: new Map(),")
hud = sub(hud, "const q = $('#qcards'); if (q) q.style.display = 'none';", "this.qWrap = $('#qcards');")
hud = sub(hud, "this.arrowWrap.innerHTML = ''; this.arrows.clear();", "this.arrowWrap.innerHTML = ''; this.arrows.clear(); this.qWrap.innerHTML = ''; this.cards.clear();")
a = hud.index("    const n = Game.required, c = Game.kills;"); b = hud.index("    this.prog.innerHTML = html;")
hud = hud[:a] + """    let html = '<div class="plabel">الأسئلة</div><div class="dots">';
    for (let i = 0; i < Game.required; i++) html += `<i class="${Game.res[i] === true ? 'on' : Game.res[i] === false ? 'no' : i === Game.k ? 'cur' : ''}"></i>`;
    html += '</div>';
""" + hud[b:]
hud = sub(hud, "  addFeed(text, cls) {", """  // بطاقة السؤال وفيها الخيارات بألوان اللوحات نفسها وترتيبها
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
  addFeed(text, cls) {""")
hud = sub(hud, "Bots.aimInfo()", "Planes.aimInfo()")
hud = sub(hud, "for (const b of Bots.list) {", "for (const b of Planes.list) {\n      if (b.answered || (b.state !== 'enter' && b.state !== 'hover')) continue;")
hud = sub(hud, "b.pos.y + 1.1", "b.pos.y - 1.5")
hud = sub(hud, "Math.abs(y) > 0.92", "Math.abs(y) > 1.05")
hud = sub(hud, "this.dmgWrap.innerHTML = ''; this.feed.innerHTML = '';", "this.dmgWrap.innerHTML = '';")
main = rd(f'{H}/src/12_main.js')
sm = rd(f'{S}/12_main.js'); a = sm.index('    THREE.ShaderChunk.tonemapping_pars_fragment ='); b = sm.index('    renderer.toneMapping = ')
main = main.replace('/*__TONE__*/', sm[a:b].strip())
cm = json.load(open(f'{H}/../saha/assets/charmeta.json'))
assets = rd(f'{H}/src/03b_assets.js').replace('/*__WMETA__*/', rd(f'{H}/weaponMeta.json')).replace('/*__CMETA__*/', json.dumps({'desert': cm['desert']})).replace('/*__VER__*/', ver)
pl = sub(pl, "this.lockErrors++;", "this.lockErrors++; if (this.lockErrors < 3 && Game.state === 'playing') setTimeout(() => { if (!this.locked) this.lock(); }, 350);")
P = [('config', cfg), ('dars', rd(f'{H}/src/00_dars.js'))] + [(n, rd(f'{S}/{n}.js')) for n in ('01_util', '02_audio', '03_textures')] + [('assets', assets), ('04_world', rd(f'{S}/04_world.js')), ('06_effects', rd(f'{S}/06_effects.js')), ('player', pl), ('weapons', w), ('08b_hands', rd(f'{S}/08b_hands.js')), ('planes', rd(f'{H}/src/09_planes.js')), ('10_projectiles', rd(f'{S}/10_projectiles.js')), ('hud', hud), ('11_touch', rd(f'{S}/11_touch.js')), ('main', main)]
js = "(function(){\n'use strict';\n" + '\n'.join(f'// ---- {n} ----\n{t}' for n, t in P) + '\n})();'
t = rd(f'{S}/template.html')
css = t[t.index('<style>') + 7:t.index('</style>')].replace('/*__FONTS__*/', rd(f'{H}/fonts.css')) + rd(f'{H}/src/dars.css')
hb = t[t.index('<div id="hud">'):t.index('<div id="rotate">')]
page = rd(f'{H}/src/page.html').replace('/*__CSS__*/', css).replace('<!--HUD-->', hb).replace('__VER__', ver)
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(f'{OUT}/assets')
for f in os.listdir(f'{H}/assets'): shutil.copy(f'{H}/assets/{f}', f'{OUT}/assets/{f}')
shutil.copytree(f'{H}/icons', f'{OUT}/icons'); shutil.copy(f'{H}/src/manifest.webmanifest', f'{OUT}/manifest.webmanifest')
shutil.copy(f'{H}/../saha/build/three.bundle.min.js', f'{OUT}/three.js')
open(f'{OUT}/game.js', 'w', encoding='utf-8').write(js); open(f'{OUT}/index.html', 'w', encoding='utf-8').write(page)
print('built', ver, {f: round(os.path.getsize(os.path.join(d, f)) / 1024) for d, _, fs in os.walk(OUT) for f in fs})
