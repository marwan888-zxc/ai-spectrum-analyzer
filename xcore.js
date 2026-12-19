/* ==================================================================
   X · premiere extensions
   framework · launcher · cold open · team · Q&A · ask-the-device ·
   presenter view · live (Raspberry Pi over WebSocket)
   ================================================================== */
(function () {
'use strict';
const D = window.DATA, AU = window.AUDIO, T3 = window.THREE;
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const clean = t => String(t).replace(/\[[a-z ]+\]\s*/gi, '').trim();
const NR = Object.fromEntries(D.NARR.map(n => [n.id, n]));
const sIdx = id => D.SCENES.findIndex(s => s.id === id);
const nowS = () => performance.now() / 1000;
const pad = n => String(n).padStart(2, '0');

const X = window.X = { mods: {}, active: null, seq: null, before: ['coldopen'], after: { s09: ['journey'], s18: ['team', 'finale'] } };
Object.assign(X, { $, $$, h, clamp, sm, esc, store, clean, NR, sIdx, nowS });

/* ---------------- sound helpers (share the site's audio bus) ---------------- */
X.snd = {
  H() { try { AU.unlock(); } catch (e) {} return AU.H ? AU.H() : null; },
  noise(dur, f0, f1, vol, q) { const H = this.H(); if (!H || !AU.sfxOn) return null; const c = H.c, t = c.currentTime + .02, n = H.noiseSrc(H.B, t, dur), bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'bandpass'; bp.Q.value = q || .7; bp.frequency.setValueAtTime(f0, t); if (f1) bp.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .06); g.gain.setValueAtTime(vol, t + Math.max(.07, dur - .25)); g.gain.linearRampToValueAtTime(0, t + dur); n.connect(bp); bp.connect(g); H.out(H.B, g, 1, .15); return g; },
  tone(f, dur, type, vol, f1) { const H = this.H(); if (!H || !AU.sfxOn) return; const c = H.c, t = c.currentTime + .02, o = H.osc(H.B, type || 'sine', f, t, dur), g = c.createGain(); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); H.env(g, t, .02, vol, dur); o.connect(g); H.out(H.B, g, 1, .3); }
};
/* timed cue list [[t, sfxName | fn], …] fired once as the module clock passes them */
X.cue = function (m, lt, list) { while (m._cue < list.length && lt >= list[m._cue][0]) { const c = list[m._cue++]; if (typeof c[1] === 'function') c[1](); else AU.sfx(c[1]); } };
/* timed captions [[t0, t1, html, position], …] */
X.caps = function (list, lt) {
  const box = $('#xcap'); if (box._list !== list) { box.innerHTML = ''; box._list = list; box._items = list.map(c => { const e = h('div', 'xc ' + (c[3] || 'bl'), c[2]); box.appendChild(e); return e; }); }
  list.forEach((c, i) => box._items[i].classList.toggle('on', lt >= c[0] && lt < c[1]));
};
X.cmap = function (v) { const S = [[5, 10, 24], [22, 42, 120], [18, 140, 200], [60, 215, 210], [250, 230, 90], [250, 90, 50]]; v = clamp(v, 0, 1) * 5; const i = Math.floor(v), f = v - i, a = S[i], b = S[Math.min(i + 1, 5)]; return [a[0] + (b[0] - a[0]) * f | 0, a[1] + (b[1] - a[1]) * f | 0, a[2] + (b[2] - a[2]) * f | 0]; };
X.toast = msg => { const A = window.APP; if (A) A.toast(msg); };

/* ---------------- stage ---------------- */
const root = h('section', '', `<canvas id="xgl" aria-label="3D"></canvas><div id="xui"></div><div id="xcap" aria-live="polite"></div><div class="xfade" id="xfade"></div>
<div class="xbar"><button class="xb" id="xskip">تخطي <span class="ltr">⏭</span></button><button class="xb" id="xclose" aria-label="إغلاق">✕ إغلاق</button></div>`);
root.id = 'xroot'; root.hidden = true; document.body.appendChild(root);
$('#xskip').onclick = () => X.skip(); $('#xclose').onclick = () => X.close();

X.gl = function () {
  if (X._gl) return X._gl;
  const r = new T3.WebGLRenderer({ canvas: $('#xgl'), antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, document.documentElement.classList.contains('phone') ? 1.25 : 1.75)); r.outputEncoding = T3.sRGBEncoding; r.toneMapping = T3.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  X._gl = r; X.resize(); return r;
};
X.resize = function () { if (X._gl) X._gl.setSize(innerWidth, innerHeight, false); Object.values(X.mods).forEach(m => { if (m.cam) { m.cam.aspect = innerWidth / innerHeight; m.cam.updateProjectionMatrix(); } if (m.resize) m.resize(); }); };
addEventListener('resize', X.resize);

X.register = (name, mod) => { mod.name = name; X.mods[name] = mod; };
function show(mod, opts) {
  opts = opts || {};
  const prev = X.active; if (prev && prev !== mod && prev.close) prev.close();
  const ui = $('#xui'); ui.innerHTML = ''; ui.className = 'x-' + mod.name; const cap = $('#xcap'); cap.innerHTML = ''; cap._list = null;
  mod._kind = mod.kindFor ? mod.kindFor(opts) : mod.kind; mod._cue = 0; mod._ended = false; mod.holding = false; mod.opts = opts;
  root.hidden = false; root.className = (mod._kind === 'cine' ? 'cine ' : '') + (mod.gl ? 'uses3d' : 'flat');
  document.body.classList.add('xon'); document.body.classList.toggle('xcine', mod._kind === 'cine');
  $('#xskip').hidden = mod._kind !== 'cine'; $('#xclose').hidden = !!opts.seq && mod._kind === 'cine';
  if (mod.gl) { X.gl(); if (!mod.built) { mod.build(); mod.built = true; X.resize(); } }
  X.active = mod; mod.t0 = nowS();
  if (mod.intensity != null) AU.intensity = mod.intensity;
  mod.open(ui, opts);
}
function hide() { const m = X.active; if (m && m.close) m.close(); X.active = null; root.hidden = true; $('#xui').innerHTML = ''; $('#xcap').innerHTML = ''; $('#xcap')._list = null; document.body.classList.remove('xon', 'xcine'); }
X.hide = hide;
X.open = function (name, opts) {
  const mod = X.mods[name]; if (!mod) return; const A = window.APP;
  X.seq = null; $('#xlaunch') && ($('#xlaunch').hidden = true);
  if (A && A.mode() === 'show') A.pause(true);
  const g = $('#gate'); if (g) g.hidden = true;
  try { AU.unlock(); AU.startMusic(); } catch (e) {}
  show(mod, opts);
  try { history.replaceState(null, '', '#' + name); } catch (e) {}
};
X.close = function () {
  if (X.seq) { const s = X.seq; X.seq = null; hide(); if (s.done) s.done(); return; }
  hide(); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  const A = window.APP; if (A && A.mode() === 'gate') { const g = $('#gate'); g.hidden = false; g.classList.remove('gone'); }
};
X.run = function (list, done) {
  const names = list.filter(n => X.mods[n]); if (!names.length) { if (done) done(); return; }
  X.seq = { names, k: 0, done }; try { AU.unlock(); } catch (e) {} show(X.mods[names[0]], { seq: true });
};
X.next = function () {
  const s = X.seq, m = X.active;
  if (!s) { if (m && m.hold) { m.holding = true; $('#xskip').hidden = true; } else X.close(); return; }
  s.k++;
  if (s.k < s.names.length) { show(X.mods[s.names[s.k]], { seq: true }); return; }
  X.seq = null;
  if (m && m.hold) { m.holding = true; $('#xskip').hidden = true; $('#xclose').hidden = false; if (s.done) s.done(); }
  else { hide(); if (s.done) s.done(); }
};
X.skip = function () { const m = X.active; if (!m) return; if (m.skip && m.skip()) return; X.next(); };

/* main-loop hook (called from app.js frame) */
X.frame = function (t, dt) {
  if (X.presenter) { presTick(); return true; }
  bcTick(t);
  const m = X.active, A = window.APP, H = document.documentElement;
  const need = H.classList.contains('phone-port') && !H.classList.contains('force-desk') && ((m && m.gl) || (!m && A && (A.mode() === 'show' || A.mode() === 'lab')));
  if (need !== X._need) { X._need = need; document.body.classList.toggle('need-land', need); if (need && !m && A && A.mode() === 'show' && !A.state().paused) { A.pause(true); X._autoP = true; } else if (!need && X._autoP) { X._autoP = false; if (A && A.mode() === 'show' && A.state().paused) A.toggle(); } }
  if (need && !m && A && A.mode() === 'show' && !A.state().paused && A.state().i >= 0) { A.pause(true); X._autoP = true; }
  if (need && m) { m.t0 += dt; return true; }
  if (!m) return false;
  const lt = t - m.t0;
  if (m.tick) m.tick(lt, dt, t);
  if (m._kind === 'cine' && m.dur && lt >= m.dur && !m.holding && !m._ended) { m._ended = true; X.next(); }
  return true;
};
/* keyboard hook (called from app.js keydown) */
X.key = function (e) {
  const k = e.key, L = $('#xlaunch');
  if (X.presenter) return true;
  if (L && !L.hidden) { if (k === 'Escape' || k === 'x' || k === 'X') { L.hidden = true; return true; } return true; }
  if (!X.active) { if (k === 'x' || k === 'X') { X.launcher(); return true; } return false; }
  if (X.active.key && X.active.key(e)) return true;
  if (k === 'Escape') { X.close(); return true; }
  if (['ArrowRight', 'ArrowLeft', 'Enter', 'PageDown', 'n', 'N', ' '].includes(k) && X.active._kind === 'cine') { e.preventDefault(); if (!X.active.holding) X.skip(); return true; }
  if (k === 'f' || k === 'F' || k === 'm' || k === 'M') return false;
  return true;
};

/* ---------------- launcher ---------------- */
const LAUNCH = [
  ['journey', 'رحلة الإشارة', 'لقطة واحدة: من البرج لحد قرار الـ AI', 'CINEMATIC'],
  ['jammer', 'لعبة الـ Jamming', 'شوّش على الجهاز… وشوف هيكشفك إمتى', 'INTERACTIVE'],
  ['constel', 'Constellation Lab', 'Modulation و SNR و Fading بالـ 3D… واسمعها', 'LAB'],
  ['city', 'Spectrum City', 'مدينة كاملة من الإشارات حوالين الجهاز', '3D MAP'],
  ['ask', 'اسأل الجهاز', 'اكتب أي سؤال عن المشروع', 'ASSISTANT'],
  ['qa', 'أسئلة اللجنة', 'سؤال ← إجابة ← المشهد بتاعه', 'DEFENSE'],
  ['team', 'فريق العمل', 'الفريق والمشرفين', 'CREDITS'],
  ['coldopen', 'الافتتاحية', 'Cold open اللي قبل العرض', 'CINEMATIC'],
  ['finale', 'الختام', 'Credits و QR code', 'CINEMATIC'],
  ['live', 'Live من الـ Pi', 'Waterfall حي من الجهاز الحقيقي', 'HARDWARE'],
  ['presenter', 'Presenter View', 'شاشة المقدّم على شاشة تانية', 'TOOLS']
];
X.LAUNCH = LAUNCH;
X.launcher = function () {
  let L = $('#xlaunch');
  if (!L) {
    L = h('div', '', `<div class="xl-in"><button class="xb xl-x" aria-label="إغلاق">✕</button><div class="xl-k ltr">INTERACTIVE EXPERIENCES</div><h2>التجارب التفاعلية</h2><p class="xl-sub">كلها جوه نفس الموقع. اضغط <span class="kbd ltr">X</span> في أي وقت عشان تفتح القايمة دي، و <span class="kbd ltr">Esc</span> عشان ترجع.</p>
    <div class="xl-grid">${LAUNCH.map((l, i) => `<button class="xl-card" data-m="${l[0]}" style="--i:${i}"><span class="xl-tag ltr">${pad(i + 1)} · ${l[3]}</span><b>${l[1]}</b><small>${l[2]}</small></button>`).join('')}</div></div>`);
    L.id = 'xlaunch'; L.hidden = true; document.body.appendChild(L);
    $('.xl-x', L).onclick = () => L.hidden = true; L.onclick = e => { if (e.target === L) L.hidden = true; };
    $$('.xl-card', L).forEach(b => b.onclick = () => { L.hidden = true; AU.sfx('click'); if (b.dataset.m === 'presenter') X.openPresenter(); else X.open(b.dataset.m); });
  }
  L.hidden = !L.hidden; if (!L.hidden) AU.sfx('click');
};
function inject() {
  const rec = $('#btnRec');
  if (rec) { const b = h('button', 'cta xgate-btn', '<span aria-hidden="true">✦</span> التجارب التفاعلية'); b.id = 'btnX'; rec.after(b); b.onclick = () => X.launcher(); }
  const tools = $('.hud-tools');
  if (tools) { const b = h('button', 'ibtn xhud', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.5l2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2L3.5 11l6.2-2.3z"/></svg>'); b.title = 'التجارب التفاعلية (X)'; b.setAttribute('aria-label', 'التجارب التفاعلية'); b.onclick = () => X.launcher(); tools.prepend(b); }
}
X.modal = function (html) { let M = $('#xmodal'); if (!M) { M = h('div', ''); M.id = 'xmodal'; document.body.appendChild(M); M.onclick = e => { if (e.target === M) M.hidden = true; }; } M.innerHTML = `<div class="xm-in"><button class="xb xl-x" aria-label="إغلاق">✕</button>${html}</div>`; M.hidden = false; $('.xl-x', M).onclick = () => M.hidden = true; return M; };
X.copy = function (text, btn) { const ok = () => { if (btn) { const o = btn.textContent; btn.textContent = 'اتنسخ ✓'; setTimeout(() => btn.textContent = o, 1400); } }; try { navigator.clipboard.writeText(text).then(ok, () => {}); } catch (e) {} };

/* ================= COLD OPEN ================= */
X.register('coldopen', {
  kind: 'cine', dur: 11.6, intensity: .05, title: 'الافتتاحية',
  open(ui) {
    ui.innerHTML = `<canvas class="co-cv"></canvas><div class="co-scan"></div>
      <div class="co-hud ltr"><div><span class="co-dot"></span>RTL-SDR · R820T2 · SCANNING</div><div class="co-f"><b id="coF">24.000</b> MHz</div><div class="co-s" id="coS">NO SIGNAL</div></div>
      <div class="co-lock" id="coLock"><i></i><i></i><i></i><i></i><span class="ltr">SIGNAL LOCK · 935.200 MHz</span></div>
      <div class="co-cls ltr" id="coCls"><small>AI CLASSIFICATION · 1D-CNN v3</small><b>GMSK</b><span>GSM900 DOWNLINK</span></div>
      <div class="co-flash" id="coFl"></div>
      <div class="co-title" id="coTitle"><small class="ltr">GRADUATION PROJECT · NAHDA UNIVERSITY</small><h1 class="ltr">AI-DRIVEN SMART<br>WIRELESS NETWORK ANALYZER</h1><p>هنخليك تشوف الطيف اللي محدش شايفه</p></div>
      <div class="co-black" id="coBk"></div>`;
    const cv = this.cv = $('.co-cv', ui); cv.width = 384; cv.height = 216; this.g = cv.getContext('2d'); this.img = this.g.createImageData(384, 216);
    for (let i = 3; i < this.img.data.length; i += 4) this.img.data[i] = 255;
    this.pts = Array.from({ length: 700 }, () => ({ x: (Math.random() - .5) * 3, y: (Math.random() - .5) * 3, a: Math.random() * Math.PI * 2 }));
    this.el = { f: $('#coF', ui), s: $('#coS', ui), lock: $('#coLock', ui), cls: $('#coCls', ui), fl: $('#coFl', ui), t: $('#coTitle', ui), bk: $('#coBk', ui) };
    try { AU.duck(true); } catch (e) {}
    const S = X.snd;
    this.cues = [[0, () => S.noise(6.6, 2600, 1600, .12, .35)], [1.2, () => S.tone(700, .5, 'sine', .035, 1150)], [2.1, () => S.tone(1250, .45, 'sine', .03, 820)], [2.9, () => S.tone(880, .6, 'sine', .035, 1500)], [3.8, () => S.tone(1500, .4, 'sine', .028, 1250)], [4.6, () => S.tone(1100, .7, 'sine', .035, 935)], [5.75, 'hit'], [6.35, 'rise'], [8.6, 'braam'], [8.6, 'impact']];
  },
  close() { try { AU.duck(false); } catch (e) {} },
  tick(lt) {
    X.cue(this, lt, this.cues);
    const W = 384, H = 216, d = this.img.data, g = this.g, E = this.el;
    // waterfall: scroll down 2 rows, write 2 fresh rows
    d.copyWithin(W * 4 * 2, 0, W * 4 * (H - 2));
    const sig = sm((lt - 4.1) / 1.3) * (1 - sm((lt - 8.4) / .3)), cur = W / 2 + 150 * Math.sin(lt * 1.25) * (1 - sm((lt - 3.4) / 1.8));
    for (let r = 0; r < 2; r++) for (let x = 0; x < W; x++) {
      let v = .12 + Math.random() * .2 * (1 - sm((lt - 6) / 2)) + Math.random() * .05;
      v += .22 * Math.exp(-Math.pow((x - (90 + 30 * Math.sin(lt * .4))) / 3, 2)) + .16 * Math.exp(-Math.pow((x - 300) / 2.5, 2)) * (Math.sin(lt * 7) > 0);
      v += .9 * sig * Math.exp(-Math.pow(Math.abs(x - W / 2) / 10, 4)) * (.85 + Math.random() * .15);
      v += .35 * Math.exp(-Math.pow((x - cur) / 1.4, 2)) * (1 - sig);
      const c = X.cmap(v), o = (r * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
    }
    g.putImageData(this.img, 0, 0);
    // constellation converges on the constant-envelope ring (GMSK)
    const k = sm((lt - 6.4) / 1.5), vis = sm((lt - 6.2) / .5) * (1 - sm((lt - 8.4) / .25));
    if (vis > 0) {
      g.fillStyle = `rgba(2,4,12,${.72 * vis})`; g.fillRect(0, 0, W, H);
      g.fillStyle = `rgba(160,250,255,${.9 * vis})`;
      for (const p of this.pts) { p.a += .02; const x = W / 2 + 62 * (p.x * (1 - k) + Math.cos(p.a) * k), y = H / 2 + 62 * (p.y * (1 - k) + Math.sin(p.a) * k); g.fillRect(x, y, 1.4, 1.4); }
    }
    const f = lt < 5.6 ? 24 + (935.2 - 24) * sm(lt / 5.6) + (Math.random() - .5) * 6 * (1 - sm(lt / 5.6)) : 935.2;
    E.f.textContent = f.toFixed(3);
    E.s.textContent = lt < 4.3 ? 'NO SIGNAL' : lt < 5.75 ? 'CARRIER DETECTED…' : 'LOCKED';
    E.s.classList.toggle('ok', lt >= 5.75);
    E.lock.classList.toggle('on', lt >= 5.75 && lt < 8.5); E.cls.classList.toggle('on', lt >= 6.7 && lt < 8.5);
    E.fl.style.opacity = lt >= 8.6 ? Math.max(0, 1 - (lt - 8.6) / .9) : 0;
    E.t.classList.toggle('on', lt >= 8.62); this.cv.style.opacity = lt >= 8.6 ? .18 : 1;
    E.bk.style.opacity = sm((lt - 10.8) / .7);
  }
});

/* ================= TEAM ================= */
const TEAM_DEF = window.TEAM_DATA || { members: [], sup: [], org: '', url: '' };
X.team = function () { const b = JSON.parse(JSON.stringify(TEAM_DEF)), s = store.get('xteam', null); if (s) ['members', 'sup', 'org', 'url'].forEach(k => { if (s[k] != null) b[k] = s[k]; }); return b; };
const initial = n => (String(n || '?').replace(/^(أ\.?د\.?|د\.|م\.)\s*/, '').trim().charAt(0) || '?');
function teamHTML(T, seq) {
  const nM = T.members.length;
  return `<div class="tm-wrap ${seq ? 'seq' : ''}"><div class="tm-k ltr">THE TEAM BEHIND IT</div><h1>الفريق اللي عمل ده</h1>
  <div class="tm-grid">${T.members.map((m, i) => `<div class="tm-card" style="--d:${(i * .42 + .35).toFixed(2)}s"><div class="tm-av">${m.img ? `<img src="${esc(m.img)}" alt="">` : `<span>${esc(initial(m.n))}</span>`}<i></i></div><div class="tm-n">${esc(m.n)}</div><div class="tm-r">${esc(m.r)}</div><div class="tm-i ltr">${pad(i + 1)}</div></div>`).join('')}</div>
  <div class="tm-sup" style="--d:${(nM * .42 + .5).toFixed(2)}s"><span>تحت إشراف</span>${T.sup.map(s => `<div class="tm-s"><b>${esc(s.n)}</b><small>${esc(s.r)}</small></div>`).join('')}</div>
  <div class="tm-org" style="--d:${(nM * .42 + 1.1).toFixed(2)}s">${esc(T.org)}</div>
  ${seq ? '' : '<div class="tm-act pe"><button class="xb" id="tmEdit">تعديل الأسماء والصور</button></div>'}</div>`;
}
function resizeImg(file) { return new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 240; const g = c.getContext('2d'), s = Math.min(im.width, im.height); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 240, 240); res(c.toDataURL('image/jpeg', .85)); }; im.onerror = () => res(''); im.src = r.result; }; r.onerror = () => res(''); r.readAsDataURL(file); }); }
function teamEditor(ui, mod) {
  const T = X.team();
  const row = (m, i, kind) => `<div class="te-row" data-k="${kind}" data-i="${i}"><span class="ltr">${pad(i + 1)}</span><input class="xin" data-f="n" value="${esc(m.n)}" aria-label="الاسم"><input class="xin" data-f="r" value="${esc(m.r)}" aria-label="الدور">${kind === 'm' ? `<label class="xb te-img">صورة<input type="file" accept="image/*" data-f="img" hidden></label>` : ''}</div>`;
  const ed = h('div', 'te pe', `<h2>تعديل بيانات الفريق</h2><p class="te-note">التعديلات بتتحفظ في المتصفح ده بس. عشان تبقى ثابتة في فولدر العرض، عدّل ملف <code class="ltr">x/team-data.js</code>.</p>
    <h3>الأعضاء</h3>${T.members.map((m, i) => row(m, i, 'm')).join('')}<h3>المشرفين</h3>${T.sup.map((s, i) => row(s, i, 's')).join('')}
    <h3>الجهة</h3><input class="xin te-wide" id="teOrg" value="${esc(T.org)}"><h3>رابط الـ QR في الختام</h3><input class="xin te-wide ltr" id="teUrl" value="${esc(T.url)}">
    <div class="te-act"><button class="xb big" id="teSave">حفظ</button><button class="xb" id="teReset">رجوع للأصل</button><button class="xb" id="teCancel">إلغاء</button></div>`);
  ui.appendChild(ed);
  const imgs = {};
  $$('input[type=file]', ed).forEach(inp => inp.onchange = async () => { const i = +inp.closest('.te-row').dataset.i; if (inp.files[0]) { imgs[i] = await resizeImg(inp.files[0]); inp.parentNode.classList.add('on'); } });
  $('#teCancel', ed).onclick = () => ed.remove();
  $('#teReset', ed).onclick = () => { try { localStorage.removeItem('xteam'); } catch (e) {} KB = null; mod.open(ui, {}); };
  $('#teSave', ed).onclick = () => {
    const out = { members: [], sup: [], org: $('#teOrg', ed).value.trim(), url: $('#teUrl', ed).value.trim() };
    $$('.te-row', ed).forEach(r => { const i = +r.dataset.i, o = { n: $('[data-f=n]', r).value.trim(), r: $('[data-f=r]', r).value.trim() }; if (r.dataset.k === 'm') { o.img = imgs[i] != null ? imgs[i] : (T.members[i].img || ''); out.members.push(o); } else out.sup.push(o); });
    if (!store.set('xteam', out)) X.toast('مقدرتش أحفظ (التخزين مقفول في المتصفح ده)'); KB = null; mod.open(ui, {});
  };
}
X.register('team', {
  kind: 'cine', dur: 9.5, intensity: .7, title: 'فريق العمل',
  kindFor: o => o.seq ? 'cine' : 'lab',
  open(ui, o) {
    const T = X.team(); ui.innerHTML = teamHTML(T, !!o.seq);
    this.cues = T.members.map((m, i) => [i * .42 + .35, 'hit']).concat([[T.members.length * .42 + .5, 'rise']]);
    const e = $('#tmEdit', ui); if (e) e.onclick = () => teamEditor(ui, this);
  },
  tick(lt) { if (this.opts.seq) X.cue(this, lt, this.cues); }
});

/* ================= Q&A (committee) ================= */
const QA_SID = ['s07', 's11', 's11', 's11', 's10', 's12', 's16', 's16', 's14', 's04'];
const QA_EXTRA = [
  ['الـ Isolation Forest بيشتغل إزاي؟', 'خوارزمية unsupervised: بتبني أشجار بتقسيم عشوائي على الـ features (RSSI و SNR و occupancy و spectral flatness). الحالة الغريبة بتتعزل في خطوات أقل من الطبيعية، فالـ anomaly score بتاعها بيطلع أعلى. اتدربت على قراءات طبيعية بس، فمش محتاجة أمثلة تشويش عشان تكشفه.', 's14'],
  ['الـ Latency على الـ Pi كام؟', 'هدف الـ prototype إن الـ end-to-end يبقى أقل بكتير من ثانيتين (capture ← DSP ← CNN ← decision ← dashboard). الموديل نفسه 31K بارامتر بس، فالـ inference أسرع بكتير من الـ capture. القياس النهائي هيتعمل على الـ prototype بـ TFLite.', 's15'],
  ['إزاي بتحسبوا الـ RSSI والـ SNR؟', 'الـ RSSI من متوسط قدرة عينات الـ I/Q (dBFS) مع تعويض الـ gain. والـ SNR من الـ PSD: القدرة جوه عرض الإشارة مقارنة بالـ noise floor اللي بنقدّره من الـ median بتاع الـ bins اللي برّه الإشارة.', 's15'],
  ['ليه τ = 0.85 بالظبط؟', 'توازن بين الإنذارات الكاذبة والتغطية: عند SNR ≥ 0 dB أغلب التوقعات الصح ثقتها أعلى من 0.85. وده رقم مبدئي هيتظبط على تسجيلات حقيقية بـ ROC curve، ومع temperature scaling للـ calibration.', 's14'],
  ['إيه الفرق بين AWGN و Rayleigh و Rician؟', 'AWGN: ضوضاء بتتجمع على الإشارة بس. Rayleigh: multipath من غير خط رؤية مباشر، فالسعة بتتهز وبيحصل deep fades. Rician: فيه مسار مباشر قوي + multipath، والـ K-factor بيقيس قوته. تقدر تشوف التلاتة في الـ Constellation Lab.', 's10'],
  ['هتجربوا على إشارات حقيقية إيه؟', 'FM broadcast (88–108 MHz)، و GSM900 downlink (935–960 MHz، GMSK)، و ADS-B على 1090 MHz للـ KPIs. وكـ stretch goal: القمر Meteor-M2 على حوالي 137.9 MHz (OQPSK، محتاج v4).', 's17'],
  ['الموديل هيشتغل بـ TFLite؟', 'أيوه: الخطة تحويله لـ TFLite INT8، والهدف إن الدقة متقلش أكتر من 1 نقطة مئوية. ونفس الـ preprocessing contract (RMS normalization) لازم يتطبق بالظبط وقت التشغيل.', 's17'],
  ['الجهاز يقدر يحدد مكان مصدر التشويش؟', 'بجهاز واحد وأنتينا واحدة: لأ، يقدر يكشفه ويحدد نوعه وقوته بس. تحديد المكان محتاج كذا جهاز متزامنين (TDOA) أو antenna array، وده جزء من فكرة شبكة الـ Edge nodes في الخطوة الجاية.', 's17']
];
X.allQA = () => D.QA.map((q, i) => [q[0], q[1], QA_SID[i] || null]).concat(QA_EXTRA);
X.toScene = function (id) { const i = sIdx(id), A = window.APP; X.seq = null; hide(); if (A && i >= 0) A.start(i); };
X.register('qa', {
  kind: 'lab', title: 'أسئلة اللجنة', intensity: .15,
  open(ui, o) {
    const L = X.allQA();
    ui.innerHTML = `<div class="qa-wrap pe"><div class="qa-list"><div class="xk ltr">DEFENSE Q&amp;A · ${L.length}</div><h2>أسئلة اللجنة</h2><input class="xin" id="qaQ" placeholder="دوّر في الأسئلة…" aria-label="بحث في الأسئلة"><div class="qa-items" id="qaItems"></div></div><article class="qa-ans" id="qaAns"></article></div>`;
    const items = $('#qaItems', ui), ans = $('#qaAns', ui);
    const pick = i => {
      const q = L[i]; $$('.qa-it', items).forEach(b => b.classList.toggle('on', +b.dataset.i === i));
      ans.innerHTML = `<div class="qa-k ltr">Q${pad(i + 1)}</div><h1>${esc(q[0])}</h1><p>${esc(q[1])}</p><div class="qa-act">${q[2] ? `<button class="xb big" id="qaGo">▶ اعرض المشهد: ${esc(NR[q[2]].title)}</button>` : ''}<button class="xb" id="qaAsk">اسأل الجهاز سؤال تاني</button></div>`;
      ans.classList.remove('in'); void ans.offsetWidth; ans.classList.add('in'); AU.sfx('click');
      const g = $('#qaGo', ans); if (g) g.onclick = () => X.toScene(q[2]); $('#qaAsk', ans).onclick = () => X.open('ask');
    };
    const render = f => { const n = X.norm(f || ''); items.innerHTML = L.map((q, i) => (!n || X.norm(q[0] + ' ' + q[1]).includes(n)) ? `<button class="qa-it" data-i="${i}"><span class="ltr">${pad(i + 1)}</span>${esc(q[0])}</button>` : '').join('') || '<p class="qa-none">مفيش سؤال بالكلام ده.</p>'; $$('.qa-it', items).forEach(b => b.onclick = () => pick(+b.dataset.i)); };
    $('#qaQ', ui).oninput = e => render(e.target.value); render(); pick(o.item != null ? clamp(o.item, 0, L.length - 1) : 0);
  }
});

/* ================= ASK THE DEVICE (local retrieval over the project's own data) ================= */
X.norm = s => String(s).toLowerCase().replace(/[ً-ْٰـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, ' ').trim();
const STOP = new Set('في من على عن الي الى ان او ثم مع هو هي ده دي دا دول اللي الذي التي ايه ازاي ليه امتي فين كام هل يا ما لا مش بس كده يعني انا احنا انت انتو هم كان كانت بقي عشان علشان لو لما اي بتاع بتاعه بيه بيها عند كل the a an of to is are and or in on for what how why which does do with by it this that be you your'.split(' '));
const SYN = { دقه: 'accuracy', نسبه: 'accuracy', accuracy: 'accuracy', موديل: 'model', نموذج: 'model', model: 'model', سعر: 'price', تكلفه: 'price', تمن: 'price', دولار: 'price', price: 'price', cost: 'price', تردد: 'freq', ترددات: 'freq', رينج: 'freq', مدي: 'freq', frequency: 'freq', range: 'freq', واي: 'wifi', فاي: 'wifi', wifi: 'wifi', 'wi-fi': 'wifi', بلوتوث: 'bluetooth', انذار: 'alarm', انذارات: 'alarm', alarm: 'alarm', alert: 'alarm', ليد: 'led', بازر: 'buzzer', شاشه: 'screen', display: 'screen', lcd: 'screen', تدريب: 'train', اتدرب: 'train', اتدربت: 'train', training: 'train', داتا: 'data', بيانات: 'data', dataset: 'data', فريق: 'team', team: 'team', مشرف: 'sup', مشرفين: 'sup', دكتور: 'sup', supervisor: 'sup', تشويش: 'jam', jamming: 'jam', jammer: 'jam', تداخل: 'interf', interference: 'interf', طبقه: 'layer', طبقات: 'layer', layers: 'layer', معالج: 'cpu', soc: 'cpu', رام: 'ram', memory: 'ram', حجم: 'size', size: 'size', صغير: 'size', parameters: 'param', بارامتر: 'param', params: 'param', انتينا: 'antenna', هوائي: 'antenna', عينات: 'sample', samples: 'sample', sample: 'sample', تصنيف: 'classif', بيصنف: 'classif', classification: 'classif', تاخير: 'latency', سرعه: 'latency', latency: 'latency', خطر: 'risk', risk: 'risk', مكان: 'locat', location: 'locat', بيشوف: 'see', يشوف: 'see' };
const stem = w => { if (/^[a-z0-9.\-]+$/.test(w)) return w; for (const p of ['وال', 'بال', 'فال', 'كال', 'لل', 'ال']) if (w.startsWith(p) && w.length - p.length >= 3) return w.slice(p.length); if (w.length > 4 && /^[وب]/.test(w)) return w.slice(1); return w; };
const toks = s => X.norm(s).split(/[^a-z0-9ء-ي.\-]+/).map(w => w.replace(/^[.\-]+|[.\-]+$/g, '')).filter(Boolean).map(stem).filter(w => w.length > 1 && !STOP.has(w)).map(w => SYN[w] || w);
const tri = s => { const set = new Set(); s = ' ' + s + ' '; for (let i = 0; i < s.length - 2; i++) set.add(s.slice(i, i + 3)); return set; };
const jac = (a, b) => { let n = 0; a.forEach(x => { if (b.has(x)) n++; }); return n / ((a.size + b.size - n) || 1); };
const FACTS = [
  ['الأنواع اللي الموديل بيصنفها', '8 Modulations: BPSK و QPSK و 8PSK و 16QAM و 64QAM و FM و GMSK و OQPSK، مختارين من 24 نوع في RadioML 2018.01A.', 's12'],
  ['دقة الموديل', '97.32% عند SNR ≥ 0 dB على RadioML (النسخة v3). حوالي 99% عند 8 dB وقرب 100% فوق 12 dB. وعلى داتا synthetic مستقلة حوالي 63%، و FM و OQPSK وقعوا، وده بنقوله بصراحة.', 's13'],
  ['حجم الموديل وعدد البارامترات', '31,368 بارامتر و 122.5 KB بس، أصغر 68 مرة من v1 (Flatten) اللي كان فيه أكتر من مليونين بارامتر. السر في الـ Global Average Pooling.', 's11'],
  ['مدى الترددات وسرعة العينات', 'الـ R820T2 من حوالي 24 MHz لحد 1.766 GHz. الـ RTL2832U فيه ADC تمانية بت، لحد 2.4 MS/s بثبات، والـ TCXO دقته 1 PPM.', 's07'],
  ['الـ GPIO والـ LEDs والـ Buzzer', 'GPIO17 (Pin 11) للـ LED الأخضر، و GPIO27 (Pin 13) للأحمر، و GPIO22 (Pin 15) للـ Buzzer عن طريق ترانزستور 2N2222.', 's08'],
  ['الـ Threads في البرنامج', 'تلات Threads: Capture بـ pyrtlsdr async، و Inference بـ TFLite، و GUI بـ PyQt6 و pyqtgraph.', 's15'],
  ['طبقات السيستم الخمسة', 'L1 Capture ← L2 DSP (DC removal و framing و Hann و STFT و RMS) ← L3 1D-CNN ← L4 Decision (τ ≥ 0.85 و FSM و Isolation Forest) ← L5 Dashboard.', 's09'],
  ['شكل الجهاز والـ Enclosure', 'Design 3 · Compact Panel: مقاس 210 × 150 × 38 mm، خامة PETG، شاشة 7 إنش Touch، Kickstand وتثبيت VESA 75.', 's05'],
  ['تقسيم الداتا', '80/10/10 stratified، بـ Seed ثابت 42، و class-balanced، و SNR ≥ 0 dB بس.', 's12'],
  ['الخطوات الجاية', 'TFLite INT8 (هدف انخفاض دقة أقل من 1 نقطة)، وتسجيلات حقيقية FM و GSM900 و ADS-B، و front-end adapter، ونسخة v4، وبعدها التعرف على البروتوكولات وشبكة Edge nodes.', 's17'],
  ['التكلفة مقارنة بالأجهزة الاحترافية', 'الـ RTL-SDR بحوالي 30 دولار. أجهزة الـ spectrum monitoring الاحترافية بتبدأ من حوالي خمس آلاف دولار وممكن تعدّي المية ألف، ومحتاجة مهندس خبير يقرا الشاشة.', 's03'],
  ['الـ Dashboard بيعرض إيه', 'Waterfall و Spectrum، ونوع الإشارة ونسبة الثقة، و RSSI و SNR، وسجل الإنذارات، كله لحظي.', 's15']
];
let KB = null;
function kb() {
  if (KB) return KB;
  const T = X.team(), docs = [];
  X.allQA().forEach(q => docs.push({ kind: 'qa', title: q[0], text: q[1], sid: q[2], src: 'أسئلة اللجنة' }));
  Object.entries(D.PARTS).forEach(([id, p]) => docs.push({ kind: 'part', id, title: p.ar + (p.en ? ' · ' + p.en : ''), text: [p.p, p.role, (p.spec || []).map(s => s.join(': ')).join(' · ')].filter(Boolean).join(' — '), src: 'مكونات الجهاز' }));
  D.CNN_LAYERS.forEach(l => docs.push({ kind: 'layer', title: l.ar + ' · ' + l.name, text: `${l.note} الشكل: ${l.shape}، والبارامترات: ${l.params.toLocaleString('en-US')}.`, sid: 's11', src: 'طبقات الـ CNN' }));
  D.NARR.forEach(n => docs.push({ kind: 'scene', title: n.title, text: clean(n.text), sid: n.id, src: 'مشهد ' + n.title }));
  FACTS.forEach(f => docs.push({ kind: 'fact', title: f[0], text: f[1], sid: f[2], src: 'بيانات المشروع' }));
  docs.push({ kind: 'fact', title: 'فريق العمل والمشرفين', text: `الفريق: ${T.members.map(m => m.n).join('، ')}. تحت إشراف ${T.sup.map(s => s.n).join(' و ')}. ${T.org}.`, sid: 's18', src: 'فريق العمل', team: 1 });
  docs.forEach(d => { d.tk = toks(d.title + ' ' + d.title + ' ' + d.text); d.len = d.tk.length; d.tf = {}; d.tk.forEach(w => { d.tf[w] = (d.tf[w] || 0) + 1; }); d.tri = tri(X.norm(d.title)); });
  const df = {}; docs.forEach(d => Object.keys(d.tf).forEach(w => { df[w] = (df[w] || 0) + 1; }));
  KB = { docs, df, N: docs.length, avg: docs.reduce((a, d) => a + d.len, 0) / docs.length }; return KB;
}
X.search = function (q) {
  const K = kb(), qt = [...new Set(toks(q))], qtri = tri(X.norm(q));
  return K.docs.map(d => {
    let s = 0; qt.forEach(w => { const f = d.tf[w]; if (!f) return; const idf = Math.log(1 + (K.N - K.df[w] + .5) / (K.df[w] + .5)); s += idf * f * 2.2 / (f + 1.2 * (.25 + .75 * d.len / K.avg)); });
    s += (d.kind === 'qa' ? 7 : 3.5) * jac(qtri, d.tri); if (d.kind === 'qa' || d.kind === 'fact') s *= 1.18; if (d.kind === 'scene') s *= .85; return { d, s };
  }).sort((a, b) => b.s - a.s);
};
const SUGG = ['الدقة كام؟', 'ليه RTL-SDR؟', 'الجهاز يشوف Wi-Fi؟', 'إزاي بتمنعوا الإنذار الكاذب؟', 'مين المشرفين؟', 'الـ GAP عمل إيه؟', 'إيه أكبر خطر؟', 'الـ Buzzer على أنهي Pin؟'];
X.register('ask', {
  kind: 'lab', title: 'اسأل الجهاز', intensity: .2,
  open(ui) {
    ui.innerHTML = `<div class="ask-wrap pe"><div class="ask-head"><div class="ask-orb" id="askOrb"><i></i><i></i><i></i><b class="ltr">D3</b></div><div><div class="xk ltr">ASK THE DEVICE</div><h2>اسأل الجهاز</h2><p class="ask-sub">اسأل عن أي حاجة: الهاردوير، الموديل، النتايج، القيود… الإجابات جاية من بيانات المشروع نفسه، وشغالة من غير نت.</p></div></div>
      <div class="ask-log" id="askLog"></div><form class="ask-form" id="askF"><input class="xin" id="askIn" autocomplete="off" placeholder="مثلاً: ليه الموديل صغير كده؟" aria-label="سؤالك"><button class="xb big" type="submit">اسأل</button></form>
      <div class="ask-sug" id="askSug">${SUGG.map(s => `<button class="chip-x">${esc(s)}</button>`).join('')}</div></div>`;
    const log = $('#askLog', ui), inp = $('#askIn', ui), orb = $('#askOrb', ui);
    const say = q => {
      q = q.trim(); if (!q) return; inp.value = '';
      log.appendChild(h('div', 'ask-u', esc(q)));
      orb.classList.add('think'); AU.sfx('click');
      const res = X.search(q), top = res[0], ok = top && top.s >= 1.6;
      setTimeout(() => {
        orb.classList.remove('think');
        const b = h('div', 'ask-a'); log.appendChild(b);
        const text = ok ? top.d.text : 'السؤال ده مش لاقيله إجابة دقيقة في بيانات المشروع. جرّب تسأل عن الهاردوير أو الموديل أو النتايج أو القيود.';
        const body = h('p', ''); b.appendChild(body);
        let k = 0; const iv = setInterval(() => { k += 4; body.textContent = text.slice(0, k); log.scrollTop = log.scrollHeight; if (k >= text.length) { clearInterval(iv); finish(); } }, 16);
        const finish = () => {
          const act = h('div', 'ask-act');
          if (ok) { act.appendChild(h('span', 'ask-src', 'المصدر: ' + esc(top.d.src))); if (top.d.sid) { const g = h('button', 'xb', '▶ اعرض المشهد'); g.onclick = () => X.toScene(top.d.sid); act.appendChild(g); } if (top.d.kind === 'part') { const g = h('button', 'xb', 'افتحه في المعمل 3D'); g.onclick = () => { hide(); window.APP && window.APP.lab(top.d.id); }; act.appendChild(g); } }
          const rel = res.slice(ok ? 1 : 0, ok ? 4 : 3).filter(r => r.s > .8 && r.d.kind !== 'scene');
          rel.forEach(r => { const c = h('button', 'chip-x', esc(r.d.title)); c.onclick = () => say(r.d.title); act.appendChild(c); });
          b.appendChild(act); log.scrollTop = log.scrollHeight;
        };
      }, 520 + Math.random() * 300);
    };
    $('#askF', ui).onsubmit = e => { e.preventDefault(); say(inp.value); };
    $$('#askSug .chip-x', ui).forEach(c => c.onclick = () => say(c.textContent));
    setTimeout(() => { try { inp.focus(); } catch (e) {} }, 60);
  }
});

/* ================= LIVE (Raspberry Pi over WebSocket) ================= */
X.register('live', {
  kind: 'lab', title: 'Live من الـ Pi', intensity: .1,
  open(ui) {
    ui.innerHTML = `<div class="live-wrap pe"><header class="live-top"><div><div class="xk ltr">LIVE · RASPBERRY PI 4 · RTL-SDR</div><h2>Live من الجهاز الحقيقي</h2></div>
      <div class="live-conn"><input class="xin ltr" id="lvUrl" value="${esc(store.get('xliveurl', 'ws://raspberrypi.local:8765'))}" aria-label="عنوان الـ WebSocket"><button class="xb big" id="lvGo">اتصل</button><button class="xb" id="lvDemo">محاكاة</button></div><span class="live-st" id="lvSt">مش متصل</span></header>
      <div class="live-grid"><div class="live-plots"><canvas id="lvSp" width="900" height="260"></canvas><canvas id="lvWf" width="900" height="300"></canvas><div class="live-ax ltr" id="lvAx"></div></div>
      <aside class="live-side"><div class="lv-k">التصنيف</div><div class="lv-cls ltr" id="lvCls">—</div><div class="lv-conf"><i id="lvConf"></i></div>
        <div class="lv-row"><span>الثقة</span><b class="ltr" id="lvCf">—</b></div><div class="lv-row"><span>RSSI</span><b class="ltr" id="lvR">—</b></div><div class="lv-row"><span>SNR</span><b class="ltr" id="lvS">—</b></div><div class="lv-row"><span>التردد</span><b class="ltr" id="lvF">—</b></div><div class="lv-row"><span>البطارية</span><b class="ltr" id="lvB">—</b></div>
        <div class="lv-alert" id="lvA">لا يوجد إنذار</div>
        <details class="lv-help"><summary>إزاي أشغّلها؟</summary><p>1) على الـ Pi شغّل: <code class="ltr">python3 pi_bridge.py --freq 945e6</code><br>2) افتح العرض من الفولدر اللي على جهازك (ملف "تشغيل العرض")، واكتب IP الـ Pi هنا ودوس اتصل.<br>النسخة اللي على النت ممنوع تتصل بأجهزة الشبكة المحلية، فلازم النسخة اللي على جهازك.</p></details></aside></div></div>`;
    const sp = $('#lvSp', ui), wf = $('#lvWf', ui); this.sp = sp.getContext('2d'); this.wf = wf.getContext('2d'); this.wf.fillStyle = '#050a12'; this.wf.fillRect(0, 0, 900, 300); this.ui = ui;
    $('#lvGo', ui).onclick = () => this.connect($('#lvUrl', ui).value.trim());
    $('#lvDemo', ui).onclick = () => this.demo();
  },
  st(t, cls) { const e = $('#lvSt', this.ui); if (e) { e.textContent = t; e.className = 'live-st ' + (cls || ''); } },
  connect(url) {
    this.stop(); store.set('xliveurl', url);
    if (location.protocol === 'https:' && /^ws:/.test(url)) this.st('صفحة https مش هتقدر تتصل بـ ws:// — استخدم نسخة العرض اللي على جهازك', 'bad');
    let ws; try { ws = new WebSocket(url); } catch (e) { this.st('العنوان غلط', 'bad'); return; }
    this.ws = ws; this.st('بيتصل…');
    ws.onopen = () => this.st('متصل ✓', 'ok');
    ws.onerror = () => this.st('مقدرتش أتصل. اتأكد إن pi_bridge.py شغال وإنك على نفس الشبكة', 'bad');
    ws.onclose = () => { if (this.ws === ws) this.st('الاتصال اتقفل', 'bad'); };
    ws.onmessage = e => { try { this.feed(JSON.parse(e.data)); } catch (er) {} };
  },
  demo() {
    this.stop(); this.st('محاكاة (مش بيانات حقيقية)', 'demo'); let k = 0;
    this.iv = setInterval(() => {
      k++; const n = 512, psd = []; const jam = (k % 220) > 160;
      for (let i = 0; i < n; i++) { const df = (i - n / 2) / n * 2.4e6; let p = -92 + Math.random() * 3 + 52 * Math.exp(-Math.pow(df / 9e4, 2)) + 34 * Math.exp(-Math.pow((df - 6e5) / 9e4, 2)); if (jam) p = Math.max(p, -60 + Math.random() * 4); psd.push(p); }
      const conf = jam ? .42 + Math.random() * .1 : .95 + Math.random() * .04;
      this.feed({ f0: 945e6, fs: 2.4e6, psd, rssi: jam ? -31 : -44 + Math.random(), snr: jam ? 3 + Math.random() : 31 + Math.random() * 2, cls: conf >= .85 ? 'GMSK' : 'UNKNOWN', conf, alert: jam ? 'JAMMING · BARRAGE' : null });
    }, 100);
  },
  feed(m) {
    if (!this.sp || !m || !m.psd) return; const P = m.psd, n = P.length, W = 900, Hs = 260, g = this.sp, lo = -110, hi = -10;
    g.fillStyle = '#04081a'; g.fillRect(0, 0, W, Hs); g.strokeStyle = 'rgba(110,205,255,.12)'; g.lineWidth = 1; for (let y = 0; y < Hs; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.beginPath(); for (let i = 0; i < n; i++) { const x = i / (n - 1) * W, y = Hs - (clamp(P[i], lo, hi) - lo) / (hi - lo) * Hs; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = '#41f0ff'; g.lineWidth = 1.6; g.stroke(); g.lineTo(W, Hs); g.lineTo(0, Hs); g.closePath(); g.fillStyle = 'rgba(65,240,255,.08)'; g.fill();
    const w = this.wf; w.drawImage(w.canvas, 0, 0, W, 299, 0, 1, W, 299); const row = w.createImageData(W, 1);
    for (let x = 0; x < W; x++) { const v = (clamp(P[Math.floor(x / W * n)], lo, hi) - lo) / (hi - lo), c = X.cmap(v); row.data.set([c[0], c[1], c[2], 255], x * 4); } w.putImageData(row, 0, 0);
    const u = this.ui, f0 = m.f0 || 0, fs = m.fs || 0, set = (id, v) => { const e = $(id, u); if (e) e.textContent = v; };
    set('#lvCls', m.cls || '—'); set('#lvCf', m.conf != null ? (m.conf * 100).toFixed(1) + '%' : '—'); set('#lvR', m.rssi != null ? m.rssi.toFixed(1) + ' ' + (m.unit || 'dBm') : '—'); set('#lvS', m.snr != null ? m.snr.toFixed(1) + ' dB' : '—'); set('#lvF', f0 ? (f0 / 1e6).toFixed(3) + ' MHz' : '—'); set('#lvB', m.battery ? `${Math.round(m.battery.pct)}% · ${(+m.battery.v).toFixed(2)} V${m.battery.charging ? ' ⚡' : ''}` : '—');
    const cb = $('#lvConf', u); if (cb) { cb.style.width = ((m.conf || 0) * 100) + '%'; cb.classList.toggle('low', (m.conf || 0) < .85); }
    const a = $('#lvA', u); if (a) { a.textContent = m.alert ? '⚠ ' + m.alert : 'لا يوجد إنذار'; a.classList.toggle('on', !!m.alert); }
    const ax = $('#lvAx', u); if (ax && fs) ax.innerHTML = `<span>${((f0 - fs / 2) / 1e6).toFixed(2)}</span><span>${(f0 / 1e6).toFixed(2)} MHz</span><span>${((f0 + fs / 2) / 1e6).toFixed(2)}</span>`;
  },
  stop() { if (this.ws) { try { this.ws.close(); } catch (e) {} this.ws = null; } clearInterval(this.iv); },
  close() { this.stop(); this.sp = null; }
});

/* ================= PRESENTER VIEW ================= */
const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('spectrum-premiere') : null;
let lastBc = 0;
function bcTick(t) {
  if (!bc || t - lastBc < .25) return; lastBc = t; const A = window.APP; if (!A) return;
  const s = A.state(); s.type = 'state'; s.x = X.active ? X.active.name : null; s.xt = X.active ? t - X.active.t0 : 0; s.xdur = X.active ? (X.active.dur || 0) : 0; bc.postMessage(s);
}
if (bc && location.hash !== '#presenter') bc.onmessage = e => {
  const m = e.data, A = window.APP; if (!m || m.type !== 'cmd' || !A) return;
  try { AU.unlock(); } catch (er) {}
  switch (m.cmd) {
    case 'next': if (X.active) { if (X.active._kind === 'cine' && !X.active.holding) X.skip(); else X.close(); } else if (A.mode() === 'show') A.next(); break;
    case 'prev': if (!X.active && A.mode() === 'show') A.prev(); break;
    case 'toggle': if (!X.active) A.toggle(); break;
    case 'start': X.seq = null; hide(); $('#gate').hidden = true; if (A.mode() === 'show') A.go(0); else A.start(0); break;
    case 'go': X.seq = null; hide(); A.start(m.arg); break;
    case 'open': X.open(m.arg); break;
    case 'qa': X.open('qa', { item: m.arg }); break;
    case 'close': if (X.active) X.close(); break;
  }
};
X.openPresenter = function () {
  const url = location.href.split('#')[0] + '#presenter'; let w = null;
  try { w = window.open(url, 'spectrum-presenter', 'popup,width=1180,height=780'); } catch (e) {}
  if (w) { X.toast('اتفتحت شاشة المقدّم في نافذة جديدة'); return; }
  const M = X.modal(`<h2>Presenter View</h2><p>افتح الرابط ده في نافذة تانية في نفس المتصفح (وحطها على شاشة اللابتوب)، وسيب العرض الأساسي على البروجيكتور. الاتنين هيتزامنوا لوحدهم.</p><div class="xm-url ltr">${esc(url)}</div><button class="xb big" id="xmCopy">انسخ الرابط</button><p class="xm-note">في النسخة اللي على جهازك (ملف "تشغيل العرض")، الزرار بيفتحها على طول.</p>`);
  $('#xmCopy', M).onclick = e => X.copy(url, e.target);
};
let PZ = null;
function presenterInit() {
  X.presenter = true; document.body.classList.add('xpresenter');
  const P = h('div', ''); P.id = 'xpres'; document.body.appendChild(P);
  P.innerHTML = `<header class="pz-top"><div class="pz-brand"><b class="ltr">PRESENTER VIEW</b><small>شاشة المقدّم · متوصلة بشاشة العرض</small></div><div class="pz-clock ltr" id="pzClock">--:--</div><div class="pz-timer"><small>وقت العرض</small><span class="ltr" id="pzTimer">00:00</span><button class="xb" id="pzReset">تصفير</button></div><span class="pz-link" id="pzLink">مستني شاشة العرض…</span></header>
  <main class="pz-main"><section class="pz-now"><div class="pz-num ltr" id="pzNum">--/--</div><h1 id="pzTitle">—</h1><div class="pz-bar"><i id="pzBar"></i></div><p class="pz-notes" id="pzNotes">افتح العرض في النافذة التانية واضغط "ابدأ العرض".</p><div class="pz-next">التالي: <b id="pzNext">—</b></div>
    <div class="pz-ctrl"><button class="xb" data-c="prev">⏮ السابق</button><button class="xb big" data-c="toggle">⏯ إيقاف / تشغيل</button><button class="xb big" data-c="next">التالي ⏭</button><button class="xb" data-c="start">▶ ابدأ من المشهد الأول</button><button class="xb" data-c="close">✕ اقفل التجربة</button></div>
    <p class="pz-hint">مهم: اضغط مرة واحدة على شاشة العرض نفسها في الأول، عشان المتصفح يسمح بالصوت.</p></section>
    <aside class="pz-side"><h3>المشاهد</h3><div class="pz-list" id="pzScenes">${D.SCENES.map((s, i) => `<button data-i="${i}"><span class="ltr">${pad(i + 1)}</span>${esc(NR[s.id].title)}</button>`).join('')}</div>
    <h3>التجارب</h3><div class="pz-chips">${LAUNCH.filter(l => l[0] !== 'presenter').map(l => `<button class="chip-x" data-o="${l[0]}">${esc(l[1])}</button>`).join('')}</div>
    <h3>أسئلة اللجنة</h3><div class="pz-list" id="pzQA">${X.allQA().map((q, i) => `<button data-q="${i}"><span class="ltr">Q${pad(i + 1)}</span>${esc(q[0])}</button>`).join('')}</div></aside></main>`;
  const send = (cmd, arg) => { if (bc) bc.postMessage({ type: 'cmd', cmd, arg }); if (cmd === 'start' || cmd === 'go') { if (!PZ.t0) PZ.t0 = Date.now(); } };
  $$('[data-c]', P).forEach(b => b.onclick = () => send(b.dataset.c)); $$('[data-i]', P).forEach(b => b.onclick = () => send('go', +b.dataset.i));
  $$('[data-o]', P).forEach(b => b.onclick = () => send('open', b.dataset.o)); $$('[data-q]', P).forEach(b => b.onclick = () => send('qa', +b.dataset.q));
  $('#pzReset', P).onclick = () => { PZ.t0 = Date.now(); };
  addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'PageDown') send('next'); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') send('prev'); else if (e.key === ' ') { e.preventDefault(); send('toggle'); } });
  PZ = { s: null, last: 0, t0: 0, el: id => $(id, P) };
  if (bc) bc.onmessage = e => { const m = e.data; if (!m || m.type !== 'state') return; PZ.s = m; PZ.last = Date.now(); if (!PZ.t0 && m.mode === 'show' && (m.i >= 0 || m.x)) PZ.t0 = Date.now(); };
  else $('#pzLink', P).textContent = 'المتصفح ده مش بيدعم التزامن';
}
function presTick() {
  if (!PZ) return; const now = new Date(), e = PZ.el;
  e('#pzClock').textContent = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const el = PZ.t0 ? (Date.now() - PZ.t0) / 1000 : 0; e('#pzTimer').textContent = pad(Math.floor(el / 60)) + ':' + pad(Math.floor(el % 60));
  const live = Date.now() - PZ.last < 2000, lk = e('#pzLink'); lk.textContent = live ? 'متوصل بشاشة العرض ✓' : 'مستني شاشة العرض…'; lk.classList.toggle('ok', live);
  const s = PZ.s; if (!s || !live) return;
  const key = (s.x || '') + '|' + s.i + '|' + s.mode;
  if (s.x) { const L = LAUNCH.find(l => l[0] === s.x) || [s.x, s.x, '']; if (PZ.key !== key) { e('#pzNum').textContent = 'EXPERIENCE'; e('#pzTitle').textContent = L[1]; e('#pzNotes').textContent = L[2]; e('#pzNext').textContent = s.i >= 0 && s.i + 1 < s.n ? NR[D.SCENES[s.i + 1].id].title : '—'; } e('#pzBar').style.width = s.xdur ? clamp(s.xt / s.xdur * 100, 0, 100) + '%' : '100%'; }
  else if (s.mode === 'show' && s.i >= 0) { const id = D.SCENES[s.i].id; if (PZ.key !== key) { e('#pzNum').textContent = pad(s.i + 1) + '/' + pad(s.n); e('#pzTitle').textContent = NR[id].title; e('#pzNotes').textContent = clean(NR[id].text); e('#pzNext').textContent = s.i + 1 < s.n ? NR[D.SCENES[s.i + 1].id].title : (X.after[id] ? 'الفريق ← الختام' : '—'); $$('#pzScenes button').forEach((b, k) => b.classList.toggle('on', k === s.i)); } e('#pzBar').style.width = clamp(s.lt / (s.dur || 1) * 100, 0, 100) + '%'; e('#pzBar').classList.toggle('paused', !!s.paused); }
  else if (PZ.key !== key) { e('#pzNum').textContent = '--'; e('#pzTitle').textContent = { gate: 'الشاشة الرئيسية', lab: 'المعمل 3D', dash: 'الـ Dashboard', files: 'ملفات المشروع' }[s.mode] || '—'; e('#pzNotes').textContent = 'اضغط "ابدأ من المشهد الأول" أو اختار مشهد من القايمة.'; }
  PZ.key = key;
}

/* ---------------- phones: rotate prompt + swipe ---------------- */
(function () {
  const R = h('div', '', `<div class="xr-ph"><i></i></div><h2>لف الموبايل بالعرض</h2><p>العرض والـ 3D معمولين للشاشة العريضة. لف الموبايل وهتشوفه زي الكمبيوتر بالظبط.</p><button class="xb big" id="xrFs">ملء الشاشة بالعرض</button><button class="xr-skip" id="xrSkip">كمّل بالطول</button>`); R.id = 'xrot'; document.body.appendChild(R);
  const fs = $('#xrFs', R); if (!document.fullscreenEnabled) fs.hidden = true;
  fs.onclick = async () => { try { await document.documentElement.requestFullscreen(); } catch (e) {} try { await screen.orientation.lock('landscape'); } catch (e) {} };
  $('#xrSkip', R).onclick = () => { document.documentElement.classList.add('force-desk'); if (window.__vp) window.__vp(); };
  let sx = 0, sy = 0, st = 0;
  addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
  addEventListener('touchend', e => { const A = window.APP; if (!A || X.active || A.mode() !== 'show') return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Date.now() - st < 600 && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { if (dx < 0) A.next(); else A.prev(); } }, { passive: true });
})();

/* ---------------- boot ---------------- */
inject();
if (location.hash === '#presenter') presenterInit();
addEventListener('load', () => {
  if (X.presenter) return;
  const k = location.hash.slice(1); if (X.mods[k]) setTimeout(() => X.open(k), 400);
  addEventListener('hashchange', () => { const n = location.hash.slice(1); if (n === 'presenter') { location.reload(); return; } if (X.mods[n] && (!X.active || X.active.name !== n)) X.open(n); });
});
})();
