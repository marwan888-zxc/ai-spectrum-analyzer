/* app.js — modes, presentation engine, 3D lab, mission files, render hooks. */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const D = window.DATA, Wd = window.WORLD, AU = window.AUDIO, DS = window.DASH;
const body = document.body, stage = $('#stage'), callsvg = $('#callsvg'), subs = $('#subsLine');
if (!window.THREE || !THREE.OrbitControls) { $('#gateMsg').textContent = 'محرك الـ 3D محمّلش. اتأكد من الإنترنت واعمل Reload.'; return; }
try { Wd.init($('#gl')); } catch (e) { $('#gateMsg').textContent = 'المتصفح ده مش قادر يشغّل WebGL، فالـ 3D مش هيظهر هنا.'; console.error(e); return; }
DS.init($('#dash'));
const NR = Object.fromEntries(D.NARR.map(n => [n.id, n]));
const SC = D.SCENES;
const INT = [.12, .5, .62, .55, .75, .85, .7, .7, .8, .6, .92, .65, .95, .8, .7, .35, .78, 1];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = Wd.ease, eo = x => 1 - Math.pow(1 - x, 3);
let mode = 'gate', RENDER = false;

/* ================= presentation engine ================= */
const lastIn = sc => Math.max(0, ...[...sc.html.matchAll(/data-in="([\d.]+)"/g)].map(m => +m[1]));
const est = i => { const sc = SC[i]; return Math.max(AU.narr.clean(NR[sc.id].text).length / 13.5 + 1.4, lastIn(sc) + 1.8); };
const NUMK = ['xray', 'explode', 'sdrOpen', 'piOpen', 'lcdOpen', 'ghost', 'dev', 'waves', 'chaos', 'cnn', 'cnnPulse', 'spin', 'ped', 'alert', 'lightbar'];
const starts = []; { let s = Object.assign({}, Wd.DEF); SC.forEach((sc, i) => { starts[i] = Object.assign({}, s); (sc.w || []).forEach(k => Object.assign(s, k)); delete s.t; }); }
function evalW(i, lt) {
  const s0 = starts[i], kf = SC[i].w || [], out = Object.assign({}, s0);
  NUMK.concat(['focus', 'cnnHi']).forEach(key => {
    const pts = [[0, s0[key]]]; kf.forEach(k => { if (key in k) { if (k.t === 0) pts[0] = [0, k[key]]; else pts.push([k.t, k[key]]); } });
    if (typeof pts[0][1] === 'number' && NUMK.includes(key)) {
      let v = pts[pts.length - 1][1]; for (let j = 0; j < pts.length - 1; j++) { const [ta, va] = pts[j], [tb, vb] = pts[j + 1]; if (lt < tb) { v = va + (vb - va) * ease(clamp((lt - ta) / Math.max(.001, tb - ta), 0, 1)); break; } }
      if (lt < pts[0][0]) v = pts[0][1]; out[key] = v;
    } else { let v = pts[0][1]; pts.forEach(p => { if (lt >= p[0]) v = p[1]; }); out[key] = v; }
  });
  return out;
}
function camOf(i, lt) {
  const kf = SC[i].cam, F = []; let prev = { az: 0, el: 6, d: 450, tx: 0, ty: 0, tz: 0, focus: null, cnn: 0 };
  kf.forEach(k => { prev = Object.assign({}, prev, k); F.push(prev); });
  let a = F[0], b = F[0], u = 0;
  for (let j = 0; j < F.length; j++) { if (lt >= F[j].t) { a = F[j]; b = F[j + 1] || F[j]; u = b === a ? 0 : ease(clamp((lt - a.t) / (b.t - a.t), 0, 1)); } }
  const L = (k) => a[k] + (b[k] - a[k]) * u;
  const foc = u > .5 ? b.focus : a.focus;
  const base = foc ? Wd.nodeCenter(foc) : new THREE.Vector3(0, 0, 0);
  const tgt = base.clone().add(new THREE.Vector3(L('tx'), L('ty'), L('tz')));
  return { pos: Wd.orbit(L('az'), L('el'), L('d'), tgt), tgt };
}
const P = { i: -1, t0: 0, lt: 0, paused: false, pauseAt: 0, auto: true, voiceDone: true, voiceEnd: 0, prevCam: null, durs: SC.map((s, i) => est(i)), k: SC.map(() => 1), els: null };
function applyManifest() { const M = AU.narr.manifest || {}; SC.forEach((sc, i) => { const m = M[sc.id]; if (!m || !m.speech) return; const spEst = AU.narr.clean(NR[sc.id].text).length / 13.5; P.k[i] = clamp(spEst / m.speech, .7, 1.35); P.durs[i] = Math.max(m.dur + .9, (lastIn(sc) + 1.8) / P.k[i]); }); }
function buildOverlay(i) {
  const sc = SC[i]; stage.innerHTML = `<div class="scene">${sc.html}</div>`; callsvg.innerHTML = '';
  const vs = [...stage.querySelectorAll('.v')].map(el => ({ el, tin: +(el.dataset.in || 0), tout: el.dataset.out ? +el.dataset.out : null, fx: el.dataset.fx || 'fade', call: el.classList.contains('call'), bar: el.dataset.bar ? +el.dataset.bar : null }));
  const counts = [...stage.querySelectorAll('[data-count]')].map(el => ({ el, to: +el.dataset.count, dec: +(el.dataset.dec || 0), pre: el.dataset.pre || '', tin: +(el.dataset.in || 0), dur: +(el.dataset.dur || 1.4), tail: el.querySelector('small') ? el.querySelector('small').outerHTML : '' }));
  const draws = [...stage.querySelectorAll('[data-draw]')].map(el => { const host = el.closest('.v'); el.style.strokeDasharray = '1'; el.style.strokeDashoffset = '1'; return { el, tin: host ? +(host.dataset.in || 0) + .3 : 0 }; });
  const calls = vs.filter(v => v.call).map(v => { const ln = document.createElementNS('http://www.w3.org/2000/svg', 'path'); ln.setAttribute('fill', 'none'); ln.setAttribute('stroke', '#41f0ff'); ln.setAttribute('stroke-width', '1.5'); const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '4'); dot.setAttribute('fill', '#41f0ff'); callsvg.append(ln, dot); v.ln = ln; v.dot = dot; return v; });
  P.els = { vs, counts, draws, calls };
}
function fxStyle(v, k, lt) {
  const e = ease(k), el = v.el; el.style.opacity = k <= 0 ? 0 : e;
  if (v.call) { el.style.transform = `translate(-50%,-50%) scale(${.85 + .15 * e})`; return; }
  if (v.bar !== null) { el.style.width = (v.bar * eo(k)) + '%'; el.style.opacity = 1; return; }
  let tf = '', fl = '';
  switch (v.fx) {
    case 'up': tf = `translateY(${(1 - e) * 40}px)`; fl = `blur(${(1 - e) * 8}px)`; break;
    case 'left': tf = `translateX(${-(1 - e) * 70}px)`; break;
    case 'right': tf = `translateX(${(1 - e) * 70}px)`; break;
    case 'zoom': tf = `scale(${.7 + .3 * eo(k)})`; fl = `blur(${(1 - e) * 10}px)`; break;
    case 'blur': fl = `blur(${(1 - e) * 16}px)`; tf = `scale(${1.06 - .06 * e})`; break;
    case 'glitch': { const j = k < 1 ? ((Math.sin(Math.floor(lt * 40) * 12.9898) * 43758.5) % 1) : 0; tf = `translate(${j * 18}px,${-j * 6}px) skewX(${j * 8}deg)`; el.style.opacity = k < 1 ? (Math.floor(lt * 30) % 3 ? e : e * .3) : 1; el.style.textShadow = k < 1 ? `${-j * 8}px 0 #ff5bd6, ${j * 8}px 0 #41f0ff` : ''; break; }
    default: tf = `translateY(${(1 - e) * 14}px)`;
  }
  el.style.transform = tf; el.style.filter = fl;
}
const fmt = (n, d) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
function updateOverlay(lt) {
  const E = P.els; if (!E) return;
  E.vs.forEach(v => { const kin = clamp((lt - v.tin) / .7, 0, 1), kout = v.tout !== null ? clamp((lt - v.tout) / .5, 0, 1) : 0; fxStyle(v, kin * (1 - kout), lt); });
  E.counts.forEach(c => { const k = eo(clamp((lt - c.tin) / c.dur, 0, 1)); c.el.innerHTML = c.pre + fmt(c.to * k, c.dec) + c.tail; });
  E.draws.forEach(d => { d.el.style.strokeDashoffset = String(1 - eo(clamp((lt - d.tin) / 1.8, 0, 1))); });
  const fl = SC[P.i].id === 's01' ? 0 : Math.max(0, .5 * (1 - lt / .45)); $('#flash').style.opacity = fl;
}
const anchorCache = {};
function updateCalls() {
  const E = P.els; if (!E) return; const W = window.innerWidth;
  E.calls.forEach(v => {
    const el = v.el, op = +el.style.opacity || 0; if (op <= .01) { v.ln.setAttribute('opacity', 0); v.dot.setAttribute('opacity', 0); return; }
    let wp; if (el.dataset.anchor) wp = anchorCache[el.dataset.anchor] || (anchorCache[el.dataset.anchor] = Wd.nodeCenter(el.dataset.anchor)); else { const [x, y, z] = el.dataset.pt.split(',').map(Number); wp = Wd.devPoint(x, y, z); }
    const p = Wd.project(wp); const sc = Math.min(1, W / 1400); const lx = clamp(p.x + (+el.dataset.dx || 0) * sc, 90, W - 90), ly = clamp(p.y + (+el.dataset.dy || 0) * sc, 80, window.innerHeight - 140);
    el.style.left = lx + 'px'; el.style.top = ly + 'px';
    const r = el.getBoundingClientRect(); const ex = clamp(p.x, r.left, r.right), ey = p.y < r.top ? r.top : p.y > r.bottom ? r.bottom : ly; const tx = p.x < r.left ? r.left : p.x > r.right ? r.right : ex;
    v.ln.setAttribute('d', `M${p.x} ${p.y} L${tx} ${ey}`); v.ln.setAttribute('opacity', op * (p.vis ? 1 : 0)); v.dot.setAttribute('cx', p.x); v.dot.setAttribute('cy', p.y); v.dot.setAttribute('opacity', op * (p.vis ? 1 : 0));
  });
}
function setSub(line) { if (!line) { subs.classList.remove('on'); return; } subs.textContent = line; subs.classList.add('on'); }
function enterScene(i, now, silent) {
  const prev = P.i; if (prev >= 0 && prev !== i) { const pd = P.durs[prev] * P.k[prev]; Wd.apply(evalW(prev, pd), now); P.prevCam = camOf(prev, pd); } else P.prevCam = null;
  P.i = i; P.t0 = now; P.lt = 0; P.voiceDone = false; P.voiceEnd = 0; P.paused = false; for (const k in anchorCache) delete anchorCache[k];
  buildOverlay(i); body.classList.toggle('cine', !!SC[i].cine); $('#railTitle').textContent = NR[SC[i].id].title;
  $$('.tick').forEach((t, k) => t.classList.toggle('done', k < i));
  DS.autoCycle = !!SC[i].dash; if (SC[i].dash) DS.setPreset(0);
  if (!silent) {
    AU.intensity = INT[i] || .5; (SC[i].beats || []).forEach(b => AU.sfx(b.s, b.t / P.k[i]));
    AU.narr.speak(NR[SC[i].id], setSub, () => { P.voiceDone = true; P.voiceEnd = P.lt; });
  }
  $('#playBtn').innerHTML = ICON.pause;
}
function sceneFrame(ltReal, t) {
  const i = P.i, lt = ltReal * P.k[i], st = evalW(i, lt); Wd.apply(st, t); for (const k in anchorCache) delete anchorCache[k];
  let cam = camOf(i, lt);
  if (P.prevCam) { const b = ease(clamp(lt / 1.3, 0, 1)); cam = { pos: P.prevCam.pos.clone().lerp(cam.pos, b), tgt: P.prevCam.tgt.clone().lerp(cam.tgt, b) }; }
  Wd.setCam(cam.pos, cam.tgt);
  const dsh = SC[i].dash; const dv = dsh ? clamp((lt - dsh) / .8, 0, 1) : 0; const dash = $('#dash');
  if (dsh && dv > 0) { dash.hidden = false; dash.style.opacity = dv; dash.style.pointerEvents = 'none'; stage.style.zIndex = 26; } else if (mode === 'show') { dash.hidden = true; dash.style.opacity = 1; stage.style.zIndex = ''; }
  updateOverlay(lt); return st;
}
function showTick(now) {
  if (P.i < 0) return;
  if (!P.paused) P.lt = now - P.t0;
  const st = sceneFrame(P.lt, now);
  $$('.tick .fill')[P.i].style.width = clamp(P.lt / P.durs[P.i] * 100, 0, 100) + '%';
  if (P.auto && !P.paused && P.voiceDone && P.lt * P.k[P.i] >= lastIn(SC[P.i]) + 1.6 && P.lt >= P.voiceEnd + .8 && !P.endDone) go(P.i + 1);
  return st;
}
function go(i, skipX) {
  if (!skipX && window.X && P.i >= 0 && i === P.i + 1 && X.after[SC[P.i].id] && mode === 'show') { const id = SC[P.i].id; AU.narr.stop(); setSub(null); if (i >= SC.length) P.endDone = true; X.run(X.after[id], () => { if (i < SC.length) go(i, true); }); return; }
  if (i < 0 || i >= SC.length) { if (i >= SC.length) P.endDone = true; return; } P.endDone = false; AU.narr.stop(); setSub(null); enterScene(i, performance.now() / 1000); }
function togglePause() { if (mode !== 'show') return; P.paused = !P.paused; if (P.paused) { P.pauseAt = performance.now() / 1000; } else { P.t0 += performance.now() / 1000 - P.pauseAt; } AU.narr.pause(P.paused); $('#playBtn').innerHTML = P.paused ? ICON.play : ICON.pause; toast(P.paused ? 'إيقاف مؤقت' : 'تشغيل'); }

/* ================= 3D lab ================= */
const LAB = { focus: 'device', cur: Object.assign({}, Wd.DEF), explode: 0, xray: 0, fly: null, rot: true, hover: null };
const VIEW = { device: [-28, 12], front: [20, 10], leds: [-15, 8], buzzer: [15, 8], lightbar: [0, 14], lcd: [35, 14], 'lcd-glass': [35, 14], 'lcd-touch': [35, 14], 'lcd-panel': [35, 14], 'lcd-back': [35, 14], 'lcd-drv': [150, 20],
  pi: [195, 26], soc: [200, 40], ram: [205, 38], usb: [235, 26], eth: [230, 24], gpio: [190, 42], wifi: [190, 36], power: [175, 30], sd: [150, 22],
  sdr: [25, 34], case: [25, 30], r820t2: [10, 50], rtl2832u: [20, 50], tcxo: [10, 50], sma: [-40, 20], antenna: [25, 8], back: [160, 16], kick: [130, 10], cnn: [-25, 14] };
const anc = id => { const out = []; let n = Wd.nodes[id]; while (n) { out.unshift(n.id); n = Wd.nodes[n.parent]; } return out; };
const name = id => (D.PARTS[id] || { ar: id }).ar;
function labTarget(id) {
  const path = anc(id), inP = x => path.includes(x), cnn = inP('cnn');
  return { explode: id === 'device' ? LAB.explode : 1, sdrOpen: inP('sdr') && id !== 'sdr' ? 1 : (id === 'sdr' ? 1 : 0), piOpen: inP('pi') ? 1 : 0, lcdOpen: inP('lcd') ? 1 : 0,
    ghost: id === 'device' || cnn ? 0 : 1, focus: id === 'device' ? null : id, dev: cnn ? 0 : 1, cnn: cnn ? 1 : 0, ped: cnn ? 0 : 1, waves: .12, xray: id === 'device' ? LAB.xray : 0,
    cnnHi: id.startsWith('cnn-') ? D.CNN_LAYERS.findIndex(l => 'cnn-' + l.id === id) : -1, cnnPulse: 1, lightbar: 1, spin: 0 };
}
function setFocus(id, instant) {
  if (!Wd.nodes[id]) return; LAB.focus = id; AU.sfx('click'); AU.sfx('whoosh');
  const v = VIEW[id] || VIEW[(Wd.nodes[id] || {}).parent] || (id.startsWith('cnn') ? [-20, 14] : [20, 20]);
  LAB.fly = { t0: performance.now() / 1000, dur: instant ? 0 : 1.2, p0: Wd.camera.position.clone(), c0: Wd.controls.target.clone(), az: v[0], el: v[1] };
  renderCrumbs(); renderInfo(); $$('.tree button').forEach(b => b.setAttribute('aria-current', b.dataset.id === id));
  closeHolo(); const pt = D.PARTS[id]; if (pt && pt.schem) setTimeout(() => { if (LAB.focus === id && mode === 'lab') openHolo(pt.schem); }, 1300);
  try { localStorage.setItem('labFocus', id); } catch (e) {}
}
function renderCrumbs() { const path = anc(LAB.focus); $('#crumbs').innerHTML = path.map((id, k) => `${k ? '<i>›</i>' : ''}<button data-id="${id}">${name(id)}</button>`).join(''); $$('#crumbs button').forEach(b => b.onclick = () => setFocus(b.dataset.id)); }
function renderInfo() {
  const id = LAB.focus, p = D.PARTS[id] || { ar: id, en: '', p: '', spec: [] }, n = Wd.nodes[id];
  const kids = (n.kids || []).filter(k => D.PARTS[k]);
  let h = `<h2>${p.ar}</h2><div class="en">${p.en || ''}</div><p>${p.p || ''}</p>`;
  if (p.spec && p.spec.length) h += `<table class="spec">${p.spec.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
  if (p.role && p.role !== '—') h += `<h5>دوره في النظام</h5><p>${p.role}</p>`;
  if (p.cnn) h += `<div class="kids"><button data-go="cnn">ادخل جوه الـ CNN ⟵</button></div>`;
  if (p.schem) h += `<div class="kids"><button data-holo="${p.schem}">اعرض المخطط الداخلي</button></div>`;
  if (p.calc) h += `<h5>حاسبة طول الهوائي (λ/4)</h5><label class="cap" for="fq">التردد بالميجاهرتز</label><input id="fq" type="number" value="100" min="1" max="2000" style="width:100%;font:16px var(--mono);padding:8px;border-radius:8px;border:1px solid var(--line2);background:#060c1c;color:#fff;margin:6px 0"><div class="stat" id="fqOut" style="font-size:28px"></div>`;
  if (kids.length) h += `<h5>جوّاه</h5><div class="kids">${kids.map(k => `<button data-go="${k}">${name(k)}</button>`).join('')}</div>`;
  if (n.parent) h += `<div class="kids" style="margin-top:12px"><button data-go="${n.parent}" style="background:none">↑ ارجع لـ ${name(n.parent)}</button></div>`;
  const el = $('#labInfo'); el.innerHTML = h;
  el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => setFocus(b.dataset.go)); el.querySelectorAll('[data-holo]').forEach(b => b.onclick = () => openHolo(b.dataset.holo));
  const fq = el.querySelector('#fq'); if (fq) { const upd = () => { const f = +fq.value || 100; const L = 75 / f; $('#fqOut').textContent = L >= 1 ? L.toFixed(2) + ' m' : (L * 100).toFixed(1) + ' cm'; }; fq.oninput = upd; upd(); }
}
function openHolo(k) { const S = D.SCHEM[k]; if (!S) return; const h = $('#holo'); h.hidden = false; h.innerHTML = `<button class="ibtn x" aria-label="إغلاق" id="holoX">${ICON.x}</button><h3>${S.t}</h3><div class="sub ltr" style="text-align:right">${S.s}</div>${S.svg()}`; $('#holoX').onclick = closeHolo; AU.sfx('rise'); }
function closeHolo() { $('#holo').hidden = true; }
function buildTree() {
  const rec = id => { const n = Wd.nodes[id], kids = (n.kids || []).filter(k => D.PARTS[k]); const extra = id === 'soc' ? ['cnn'] : []; const all = kids.concat(extra);
    return `<li><button data-id="${id}">${name(id)}${D.PARTS[id] && D.PARTS[id].en ? `<em>${(D.PARTS[id].en.split('·')[0] || '').trim().slice(0, 18)}</em>` : ''}</button>${all.length ? `<ul>${all.map(rec).join('')}</ul>` : ''}</li>`; };
  $('#tree').innerHTML = `<ul>${rec('device')}</ul>`; $$('#tree button').forEach(b => b.onclick = () => setFocus(b.dataset.id));
}
function labTick(t, dt) {
  const tg = labTarget(LAB.focus), c = LAB.cur, k = 1 - Math.exp(-dt * 4.5);
  NUMK.forEach(key => { if (typeof tg[key] === 'number') c[key] = (c[key] == null ? tg[key] : c[key]) + (tg[key] - c[key]) * k; });
  c.focus = tg.focus; c.cnnHi = tg.cnnHi; Wd.apply(c, t);
  if (LAB.fly) { const f = LAB.fly, u = f.dur ? clamp((t - f.t0) / f.dur, 0, 1) : 1, e = ease(u); const id = LAB.focus;
    const tgt = id.startsWith('cnn') && id !== 'cnn' ? Wd.nodeCenter(id) : id === 'cnn' ? new THREE.Vector3(0, 0, 0) : Wd.nodeCenter(id);
    const R = id === 'cnn' ? 260 : Math.max(id === 'device' ? 170 : 26, Wd.nodeRadius(id)); const d = R * (id === 'device' ? 2.7 : id.startsWith('cnn-') ? 4.6 : id === 'antenna' ? 3.8 : 2.9);
    const pos = Wd.orbit(f.az, f.el, d, tgt); Wd.camera.position.copy(f.p0.clone().lerp(pos, e)); Wd.controls.target.copy(f.c0.clone().lerp(tgt, e)); Wd.camera.lookAt(Wd.controls.target);
    if (u >= 1) LAB.fly = null; } else { Wd.controls.autoRotate = LAB.rot && LAB.focus === 'device'; Wd.controls.autoRotateSpeed = .6; Wd.controls.update(); }
}
function bindLab() {
  const cv = $('#gl'); let down = null;
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointermove', e => { if (mode !== 'lab') return; const path = Wd.pick(e.clientX, e.clientY); const id = pickCandidate(path); if (id !== LAB.hover) { LAB.hover = id; Wd.hoverId = id; Wd.hover(id); cv.style.cursor = id ? 'pointer' : 'grab'; } });
  cv.addEventListener('pointerup', e => { if (mode !== 'lab' || !down) return; const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]); down = null; if (moved > 6) return; const id = pickCandidate(Wd.pick(e.clientX, e.clientY)); if (id) setFocus(id); });
  $('#labExplode').oninput = e => { LAB.explode = e.target.value / 100; };
  $('#labXray').onclick = e => { LAB.xray = LAB.xray ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', !!LAB.xray); };
  $('#labRot').onclick = e => { LAB.rot = !LAB.rot; e.currentTarget.setAttribute('aria-pressed', LAB.rot); };
  $('#labReset').onclick = () => { LAB.explode = 0; LAB.xray = 0; $('#labExplode').value = 0; $('#labXray').setAttribute('aria-pressed', false); setFocus('device'); };
}
function pickCandidate(path) {
  if (!path) return null; const f = LAB.focus;
  const kid = path.find(id => Wd.nodes[id] && Wd.nodes[id].parent === f && D.PARTS[id]); if (kid) return kid;
  const fp = Wd.nodes[f] ? Wd.nodes[f].parent : null; const sib = path.find(id => Wd.nodes[id] && Wd.nodes[id].parent === fp && id !== f && D.PARTS[id]); if (sib) return sib;
  const lvl1 = path.find(id => Wd.nodes[id] && Wd.nodes[id].parent === 'device' && D.PARTS[id]); return lvl1 && lvl1 !== f ? lvl1 : null;
}

/* ================= mission files ================= */
function buildFiles() {
  const t = (head, rows, cls) => `<div class="tscroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${cls && cls[i] ? ` class="${cls[i]}"` : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const sec = [
   ['ov', 'نظرة عامة', 'Overview', `<p>محلل شبكات لاسلكية ذكي بيجمع <b>Software Defined Radio</b> مع <b>الذكاء الاصطناعي</b> على كمبيوتر Edge صغير. بيلقط الإشارات من الهوا، يصنّف نوع الـ Modulation، ويكشف التداخل والسلوك الغريب في الطيف لحظياً ومن غير إنترنت.</p>
     <p class="note">الرسالة في جملة: <span class="ltr">"A $30 SDR + a 31K-parameter CNN at the edge: honest about what it can classify, validated on real signals, and ready to grow."</span></p>
     <h3 style="margin:14px 0 8px">الفريق</h3><div class="team">${['Ali Mohamed Ali', 'Ashraf Mohamed AbdulLatif', 'Marwan Walid Ghanem', 'Mazen Adel Mohamed', 'Nada Hamdy Eid'].map(n => `<div class="ltr" style="text-align:right">${n}<small>Communication & Computer Dept.</small></div>`).join('')}</div>
     <p style="margin-top:12px">تحت إشراف: <b>أ.د. عماد تمام</b> و <b>أ.د. أحمد الشافعي</b> · كلية الهندسة، جامعة النهضة ببني سويف.</p>`],
   ['prob', 'المشكلة والأهداف', 'Problem & objectives', `<p>الطيف اللاسلكي مزدحم والتداخل بيأثر على جودة الخدمة. أجهزة الـ Spectrum Analyzer الاحترافية سعرها من حوالي $5,000 لأكتر من $100,000، ومحتاجة خبير RF يقرا الشاشة ويحلل يدوياً.</p>
     <ul><li>استقبال الإشارات بـ SDR منخفض التكلفة.</li><li>معالجة واستخلاص خصائص من الزمن والتردد.</li><li>تصنيف تلقائي بالـ Deep Learning.</li><li>كشف التداخل والسلوك الشاذ.</li><li>قرار وعرض لحظي على Dashboard، على الـ Edge.</li></ul>`],
   ['arch', 'المعمارية: 5 طبقات', '5-layer pipeline', t(['الطبقة', 'الاسم', 'الوظيفة'], [['L1', 'Data Capture & Hardware Interface', 'RTL-SDR → raw I/Q (pyrtlsdr async buffering)'], ['L2', 'Pre-processing & Feature Extraction', 'DC-offset removal · framing · Hann · STFT · RMS normalization'], ['L3', 'AI Classification Engine', '1D-CNN v3 → 8-class modulation probabilities'], ['L4', 'Post-processing & Hybrid Decision Engine', 'confidence τ ≥ 0.85 · FSM smoothing · Isolation Forest · threat logic'], ['L5', 'Spectrum Analytics & Dashboard', 'RSSI / SNR / OBW · waterfall · alerts (PyQt6 + pyqtgraph)']]) + `<p>تلات Threads: Capture و Inference و GUI، بينهم Queues عشان ولا frame يضيع.</p>`],
   ['hw', 'الهاردوير', 'Hardware', t(['المكوّن', 'القرار', 'السبب'], [['RTL-SDR Blog V3', 'R820T2 + RTL2832U · 2.4 MS/s · ≈ $30', 'استقبال فقط يكفي المحلل · رخيص · مجتمع كبير'], ['Raspberry Pi 4B · 8 GB', 'Edge host', 'الموديل صغير جداً · Linux كامل للـ Python stack'], ['microSD 64 GB A2', 'U3 / V30', 'الـ random I/O أهم من المساحة'], ['Waveshare 7" HDMI (H)', '1024×600 · capacitive touch', 'HDMI يتجنب مشاكل الـ DSI drivers'], ['USB extension + ferrite', 'RF hygiene', 'يبعد الـ SDR عن ضوضاء الـ Pi'], ['LEDs + buzzer + 2N2222', 'GPIO alerts', 'إنذار بصري وصوتي']]) + t(['GPIO', 'Pin', 'الوظيفة'], [['GPIO17', '11', 'LED أخضر · OK'], ['GPIO27', '13', 'LED أحمر · ALERT'], ['GPIO22', '15', 'Buzzer عبر 2N2222 (قاعدة 1 kΩ)'], ['GPIO18', '12', 'WS2812B light bar (إضافة D3)']], [0, 'n', 0])],
   ['d3', 'تصميم D3 · Compact Panel', 'Enclosure', t(['الطبقة (من قدام لورا)', 'mm'], [['Front wall PETG', '3.0'], ['Waveshare 7" module', '8.0'], ['Brass standoffs M2.5', '2.5'], ['Pi 4B: PCB + USB stack', '17.4'], ['Air gap (cooling)', '4.1'], ['Back wall PETG', '3.0'], ['<b>المجموع</b>', '<b>38.0 ✓</b>']], [0, 'n']) + `<p>210 × 150 × 38 mm · PETG 0.2 mm · يتطبع على طابعة 220 mm قطعة واحدة · Kickstand 15° · VESA 75 · الـ RTL-SDR متركّب مباشرة في USB 3 بتاع الـ Pi (من غير كابل).</p>`],
   ['ai', 'الذكاء الاصطناعي', 'Dataset · preprocessing · model', `<p><b>RadioML 2018.01A:</b> 2,555,904 frame · 24 Modulation · 26 مستوى SNR من −20 لـ +30 dB · كل frame = 1024 عينة I/Q بشكل (1024, 2).</p>
     <p><b>الـ 8 فئات:</b> BPSK, QPSK, PSK8, QAM16, QAM64, FM, GMSK, OQPSK (indices 3, 4, 5, 12, 14, 21, 22, 23 → 0–7). <b>التدريب:</b> SNR ≥ 0 dB · class-balanced · 80/10/10 stratified · seed 42 · Adam 1e-3 · batch 128 · ≤ 30 epochs · early stopping 5.</p>
     <p><b>عقد التجهيز:</b> قسمة كل frame على √mean(I²+Q²) مع حد أدنى 1e-12، ونفس الدالة بالظبط وقت التشغيل.</p>` + t(['#', 'الطبقة', 'Output', 'Params'], D.CNN_LAYERS.map((l, i) => [i + 1, `<span class="ltr">${l.name}</span>`, `<span class="ltr">${l.shape}</span>`, l.params.toLocaleString('en-US')]).concat([['', '<b>المجموع</b>', '', '<b>31,368</b>']]), [0, 0, 'n', 'n']) + `<p class="note">أشكال الطبقات مستنتجة من عدد البارامترات المنشور: v3 = 31,368 و v1 = 2,119,816 و v2 = 2,120,328، والحساب بيطابقهم بالظبط (Conv1D 64 k=7 ثم Conv1D 64 k=5 مع MaxPool 2 مرتين).</p>`],
   ['res', 'النتايج', 'Results', t(['Model', 'Design', 'Params', 'Size', 'Test acc. (SNR ≥ 0)'], [['v1', 'Flatten, no BN', '2,119,816', '8.09 MB', '96.99 %'], ['v2', 'Flatten + BN', '2,120,328', '8.09 MB', '≈ 62.47 % (collapse)'], ['<b>v3</b>', '<b>GAP + BN</b>', '<b>31,368</b>', '<b>122.5 KB</b>', '<b>97.32 %</b>']], [0, 0, 'n', 'n', 'n']) + t(['SNR', 'Accuracy (v3)'], [['< −8 dB', '≈ 12–13 % (chance)'], ['0 dB', '≈ 85 %'], ['2 dB', '≈ 91 %'], ['6 dB', '≈ 97 %'], ['8 dB', '≈ 99 %'], ['> 12 dB', '≈ 100 %']], ['n', 'n']) + `<p>من غير seed كانت الدقة بين 90.64 % و 97.22 % (فرق 6.58 نقطة). الحل: seed لـ Python و NumPy و TensorFlow = 42.</p>`],
   ['gen', 'اختبار التعميم', 'Independent synthetic test', t(['Class', 'BPSK', 'QPSK', 'GMSK', 'PSK8', 'QAM64', 'QAM16', 'FM', 'OQPSK'], [['Accuracy', '≈100%', '≈100%', '≈100%', '≈91%', '≈77%', '≈28%', '≈0%', '≈0%']]) + `<p>8,800 frame (11 SNR × 8 فئات × 100) · seed 123 · RRC β = 0.35 · 8 sps · AWGN فقط. الإجمالي ≈ 63 %.</p><ul><li><b>H1 (label mismatch):</b> اترفض، والـ label_mapping.json بيتحفظ مع كل موديل.</li><li><b>H2 (GAP يمسح توقيت OQPSK):</b> فرضية مدعومة لسه مش مثبتة. التجربة الحاسمة: v1 على نفس الداتا + ablation QPSK ضد OQPSK.</li><li><b>FM → GMSK:</b> غالباً من الـ generator (ضوضاء محدودة بدل صوت).</li></ul>`],
   ['risk', 'المخاطر والحدود', 'Risks', t(['#', 'المشكلة', 'الخطورة'], [['1', 'Sim-to-real gap: الموديل مشافش capture حقيقي', 'حرجة'], ['2', '2.4 GHz خارج مدى الـ RTL-SDR (Wi-Fi / BT / Zigbee)', 'حرجة (نطاق)'], ['3', 'FM و OQPSK بيفشلوا على الـ synthetic', 'عالية'], ['4', 'Modulation ≠ Protocol', 'عالية'], ['5', 'TFLite والـ latency والـ INT8 لسه متقاسوش', 'عالية'], ['6', 'ضعيف تحت 0 dB', 'متوسطة'], ['7', 'مقارنة بـ seed واحد', 'متوسطة'], ['8', 'RSSI نسبي dBFS مش dBm', 'متوسطة']], ['n', 0, 0])],
   ['next', 'الخطة الجاية', 'Roadmap & acceptance', `<ol><li>IQSource بـ backend للتسجيلات + TFLite float32/INT8 وقياس على الـ Pi.</li><li>تشغيل الهاردوير + تسجيل FM و GSM900 + Front-end adapter (filter → resample → DC → RMS).</li><li>v4: augmentation (CFO, SRO, fading, IQ imbalance) + مدى SNR أوسع + multi-seed.</li><li>L4: τ + FSM + كشف تداخل بالطاقة + Isolation Forest.</li><li>Productization: تشغيل تلقائي أقل من 60 ثانية + الـ enclosure.</li></ol>` + t(['المقياس', 'الهدف'], [['Inference latency on Pi', 'measured, well under 2 s end-to-end'], ['INT8 accuracy drop', '< 1 pp'], ['Live FM / GSM classification', '≥ 90 % on labeled real captures'], ['Sample loss (10 min)', 'zero'], ['Alert flicker', 'none']])],
   ['qa', 'أسئلة اللجنة', 'Examiner Q&A', `<div class="qa">${D.QA.map(q => `<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}</div>`],
   ['src', 'المصادر', 'Sources', `<ul><li>Project book · Faculty of Engineering, Nahda University (Communication & Computer Dept.).</li><li>AI-Driven Smart Wireless Network Analyzer · Project summary (Oct 2026).</li><li>DeepSig RadioML 2018.01A dataset description.</li></ul>`]
  ];
  $('#files').innerHTML = `<div class="doc"><h1>ملفات المهمة</h1><div class="en-title">AI-Driven Smart Wireless Network Analyzer · Signal Classification & Interference Detection using SDR</div>
   <nav class="toc">${sec.map(s => `<a href="#f-${s[0]}">${s[1]}</a>`).join('')}</nav>${sec.map(s => `<section id="f-${s[0]}"><h2>${s[1]} <small>${s[2]}</small></h2>${s[3]}</section>`).join('')}</div>`;
  $$('#files .toc a').forEach(a => a.onclick = e => { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth' }); });
}

/* ================= modes / UI ================= */
const ICON = { play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>', x: '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>' };
function setMode(m, fromHash) {
  mode = m; $$('.mode').forEach(b => b.setAttribute('aria-current', b.dataset.mode === m));
  $('#lab').hidden = m !== 'lab'; $('#dash').hidden = m !== 'dash'; $('#files').hidden = m !== 'files'; $('#rail').hidden = m !== 'show'; $('#subs').hidden = m !== 'show';
  $('#dash').style.opacity = 1; $('#dash').style.pointerEvents = ''; stage.style.zIndex = '';
  if (m !== 'show') { AU.narr.stop(); setSub(null); stage.innerHTML = ''; callsvg.innerHTML = ''; P.els = null; body.classList.remove('cine'); $('#flash').style.opacity = 0; P.i = -1; DS.autoCycle = false; }
  closeHolo(); Wd.controls.enabled = m === 'lab'; Wd.hover(null); Wd.hoverId = null;
  if (m === 'lab') { let f = 'device'; try { f = localStorage.getItem('labFocus') || 'device'; } catch (e) {} if (!Wd.nodes[f]) f = 'device'; LAB.cur = evalW(0, 0); Object.assign(LAB.cur, { dev: 1, ped: 1, waves: .12 }); setFocus(f); AU.intensity = .3; }
  if (m === 'dash') { DS.sound = true; AU.intensity = .25; } else DS.sound = false;
  if (m === 'files') AU.intensity = .15;
  if (m === 'show') { AU.intensity = .5; }
  const hash = { show: 'show', lab: 'lab', dash: 'dashboard', files: 'files' }[m]; if (hash && !fromHash && location.hash !== '#' + hash) { try { history.replaceState(null, '', '#' + hash); } catch (e) {} }
}
function startShow(from) { $('#gate').classList.add('gone'); setTimeout(() => $('#gate').hidden = true, 1300); AU.unlock(); AU.startMusic(); setMode('show'); if (!from && window.X && X.before && X.before.length) X.run(X.before, () => go(0)); else go(from || 0); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1400); }
function buildRail() { $('#ticks').innerHTML = SC.map((s, i) => `<button class="tick" data-i="${i}" aria-label="${NR[s.id].title}" title="${i + 1}. ${NR[s.id].title}"><span class="fill"></span></button>`).join(''); $$('.tick').forEach(b => b.onclick = () => go(+b.dataset.i)); }
function voiceStatus() {
  const v = AU.narr.pickVoice(), hasMp3 = Object.keys(AU.narr.manifest).length > 0;
  const el = $('#voiceNote'); if (hasMp3) el.innerHTML = 'الصوت: <b style="color:var(--green)">Microsoft Shakir · مصري Neural (مسجّل)</b>';
  else if (v) el.innerHTML = `الصوت: <b style="color:var(--green)">${v.name}</b>`;
  else el.innerHTML = 'مفيش صوت عربي على المتصفح ده. للصوت المصري الطبيعي افتح الموقع على <b>Microsoft Edge</b> (صوت Shakir). الترجمة هتظهر في كل الأحوال.';
  const sel = $('#voiceSel'); sel.innerHTML = AU.narr.voices.map(x => `<option ${v && x.name === v.name ? 'selected' : ''}>${x.name}</option>`).join('') || '<option>لا يوجد صوت عربي</option>';
}
function bindUI() {
  $$('.mode').forEach(b => b.onclick = () => { if (b.dataset.mode === 'show') { if (mode !== 'show') startShow(0); } else { AU.unlock(); AU.startMusic(); setMode(b.dataset.mode); $('#gate').hidden = true; } });
  $('#btnStart').onclick = () => startShow(0);
  $('#btnRec').onclick = () => { body.classList.add('render'); try { document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} startShow(0); }; $('#btnLab').onclick = () => { $('#gate').hidden = true; AU.unlock(); AU.startMusic(); setMode('lab'); };
  $('#btnDash').onclick = () => { $('#gate').hidden = true; AU.unlock(); AU.startMusic(); setMode('dash'); }; $('#btnFiles').onclick = () => { $('#gate').hidden = true; setMode('files'); };
  $('#nextBtn').onclick = () => go(P.i + 1); $('#prevBtn').onclick = () => go(P.i - 1); $('#playBtn').onclick = togglePause;
  const tg = (id, fn) => { const b = $(id); b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); fn(on); }; };
  tg('#tVoice', on => { AU.narr.on = on; if (!on) AU.narr.stop(); toast(on ? 'الصوت شغال' : 'الصوت مقفول'); });
  tg('#tMusic', on => { AU.musicOn = on; AU.sfxOn = on; toast(on ? 'الموسيقى والمؤثرات شغالة' : 'الموسيقى مقفولة'); });
  tg('#tSubs', on => body.classList.toggle('nosubs', !on));
  $('#tFull').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => toast('الـ Fullscreen مش متاح هنا')); } catch (e) { toast('الـ Fullscreen مش متاح هنا'); } };
  $('#tHelp').onclick = () => $('#help').hidden = false; $('#helpX').onclick = () => $('#help').hidden = true;
  $('#voiceSel').onchange = e => { try { localStorage.setItem('voiceName', e.target.value); } catch (er) {} AU.narr.pickVoice(); voiceStatus(); };
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    if (window.X && X.key(e)) return;
    const k = e.key;
    if (!$('#help').hidden && (k === 'Escape' || k === '?')) { $('#help').hidden = true; return; }
    if (k === '?' || k === 'h' || k === 'H') { $('#help').hidden = false; return; }
    if (mode === 'show') { if (['ArrowRight', 'PageDown', 'n', 'N', 'Enter'].includes(k)) { e.preventDefault(); go(P.i + 1); } else if (['ArrowLeft', 'PageUp', 'b', 'B'].includes(k)) { e.preventDefault(); go(P.i - 1); } else if (k === ' ' || k === 'p' || k === 'P') { e.preventDefault(); togglePause(); } }
    if (mode === 'lab' && k === 'Escape') { const n = Wd.nodes[LAB.focus]; if (n && n.parent) setFocus(n.parent); }
    if (k === 'l' || k === 'L') setMode('lab'); if (k === 'd' || k === 'D') setMode('dash'); if (k === 'f' || k === 'F') $('#tFull').click(); if (k === 'm' || k === 'M') $('#tMusic').click(); if (k === 'v' || k === 'V') $('#tVoice').click();
    if (k === 'Escape' && mode !== 'lab') closeHolo();
  });
  let peek; window.addEventListener('pointermove', e => { if (e.clientY < 90 || e.clientY > window.innerHeight - 90) { body.classList.add('hud-peek'); clearTimeout(peek); peek = setTimeout(() => body.classList.remove('hud-peek'), 2200); } });
  window.addEventListener('resize', () => Wd.resize());
  window.addEventListener('hashchange', route);
}
function route() { const h = location.hash.slice(1); if (h === 'lab') { $('#gate').hidden = true; setMode('lab', true); } else if (h === 'dashboard') { $('#gate').hidden = true; setMode('dash', true); } else if (h === 'files') { $('#gate').hidden = true; setMode('files', true); } }

/* ================= main loop ================= */
let lastT = performance.now() / 1000, lastScreen = 0;
function idleState(t) { Wd.apply({ dev: 1, ped: 1, waves: .45, lightbar: 1, spin: Math.sin(t * .15) * 35 }, t); const tg = new THREE.Vector3(0, 70, 0); Wd.setCam(Wd.orbit(-12, 4, 820, tg), tg); }
function frame(t, dt) {
  if (window.X && X.frame(t, dt)) return;
  if (mode === 'show') showTick(t); else if (mode === 'lab') labTick(t, dt); else idleState(t);
  if (t - lastScreen > .07 || RENDER) { Wd.drawScreen(t); lastScreen = t; }
  if (!$('#dash').hidden) DS.update(t);
  Wd.render(); if (mode === 'show') updateCalls();
}
function loop() { requestAnimationFrame(loop); if (RENDER) return; const t = performance.now() / 1000, dt = Math.min(.1, t - lastT); lastT = t; frame(t, dt); }

/* ================= render hooks (video export) ================= */
window.__R = {
  setup(cfg) {
    RENDER = true; body.classList.add('render'); $('#gate').hidden = true; AU.narr.on = false; setMode('show');
    applyManifest(); P.durs = cfg.durs || P.durs; P.voice = cfg.voice || null; P.starts = []; let s = 0; P.durs.forEach((d, i) => { P.starts[i] = s; s += d; }); P.total = s; P.i = -1; return { total: s, starts: P.starts, durs: P.durs };
  },
  frame(T) {
    let i = P.starts.findIndex((s, k) => T >= s && T < s + P.durs[k]); if (i < 0) i = SC.length - 1;
    if (i !== P.i) enterScene(i, P.starts[i], true);
    P.lt = T - P.starts[i]; const sc = SC[i];
    const mf = (AU.narr.manifest || {})[sc.id];
    if (mf && mf.lines) { const L = mf.lines; let cur = null; for (let j = 0; j < L.length; j++) { const end = j < L.length - 1 ? L[j + 1].t : L[j].t + L[j].d + .5; if (P.lt >= L[j].t - .05 && P.lt < end) cur = L[j].text; } setSub(cur); }
    else { const lines = AU.narr.split(NR[sc.id].text), tot = lines.reduce((a, l) => a + l.length, 0), vs = { start: .4, dur: tot / 13.5 }; const u = (P.lt - vs.start) / vs.dur; if (u < 0 || u > 1.02) setSub(null); else { let acc = 0; for (const l of lines) { acc += l.length / tot; if (u <= acc) { setSub(l); break; } } } }
    $$('.tick .fill').forEach(() => {}); frame(T, 1 / 30); return i;
  },
  timeline() { return SC.map((sc, i) => ({ id: sc.id, start: P.starts[i], dur: P.durs[i], beats: (sc.beats || []).map(b => ({ t: b.t / P.k[i], s: b.s })), intensity: INT[i] })); },
  soundtrack: async () => AU.renderSoundtrack(window.__R.timeline(), P.total)
};

window.APP = { go: i => go(i), next: () => go(P.i + 1), prev: () => go(P.i - 1), toggle: togglePause, pause: on => { if (mode === 'show' && P.i >= 0 && P.paused !== on) togglePause(); }, start: from => { $('#gate').hidden = true; if (mode !== 'show') startShow(from || 0); else go(from || 0); }, setMode, lab: id => { $('#gate').hidden = true; setMode('lab'); if (id && Wd.nodes[id]) setFocus(id); }, mode: () => mode, toast, state: () => ({ mode, i: P.i, n: SC.length, lt: P.lt, dur: P.i >= 0 ? P.durs[P.i] : 0, paused: P.paused }) };
/* ================= boot ================= */
buildRail(); buildTree(); buildFiles(); bindUI(); bindLab();
AU.narr.loadManifest().then(() => { applyManifest(); voiceStatus(); }); if ('speechSynthesis' in window) { speechSynthesis.onvoiceschanged = voiceStatus; } voiceStatus();
document.fonts && document.fonts.ready.then(() => { Wd.repaintDecals(); });
$('#gateMsg').textContent = ''; $('#btnStart').disabled = false;
route(); requestAnimationFrame(loop);
})();
