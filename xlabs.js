/* ==================================================================
   X · labs — jamming game · constellation lab · sonification
   ================================================================== */
(function () {
'use strict';
const X = window.X, T3 = window.THREE, AU = window.AUDIO, D = window.DATA;
const { $, $$, h, clamp, sm, esc } = X, { V, pts, glow, sprite, beam, lights, tower, MONO, ARF, ADD } = X.T;
const nowS = () => performance.now() / 1000;
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const interpCurve = (C, x) => { if (x <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (x <= C[i][0]) { const a = C[i - 1], b = C[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return C[C.length - 1][1]; };
const sig = x => 1 / (1 + Math.exp(-x));
const fspl = (km, mhz) => 20 * Math.log10(Math.max(km, .005)) + 20 * Math.log10(mhz) + 32.44;
const db = x => 10 * Math.log10(Math.max(x, 1e-30)), lin = d => Math.pow(10, d / 10);

/* ---------------- sonification: hear a modulation ---------------- */
X.sonify = function (kind, dur) {
  const H = X.snd.H(); if (!H || !AU.sfxOn) return; const c = H.c, t0 = c.currentTime + .03; dur = dur || 2.6; const end = t0 + dur;
  const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.2, t0 + .04); g.gain.setValueAtTime(.2, end - .12); g.gain.linearRampToValueAtTime(0, end); H.out(H.B, g, 1, .25);
  if (kind === 'NOISE') { const n = H.noiseSrc(H.B, t0, dur), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = .5; n.connect(bp); bp.connect(g); return; }
  if (kind === 'PPM') { for (let t = t0; t < end - .3; t += .45) for (let k = 0; k < 14; k++) { if (Math.random() < .5) continue; const tt = t + k * .02, o = H.osc(H.B, 'square', 1090, tt, .012), gg = c.createGain(); gg.gain.setValueAtTime(.6, tt); gg.gain.setValueAtTime(0, tt + .011); o.connect(gg); gg.connect(g); } return; }
  const o = H.osc(H.B, kind === 'FM' ? 'sine' : 'triangle', 440, t0, dur); o.connect(g);
  if (kind === 'FM') { o.frequency.setValueAtTime(520, t0); [[4.5, 90], [.9, 140]].forEach(([f, d]) => { const l = H.osc(H.B, 'sine', f, t0, dur), lg = c.createGain(); lg.gain.value = d; l.connect(lg); lg.connect(o.frequency); }); return; }
  const M = { BPSK: 2, QPSK: 4, PSK8: 8, OQPSK: 4, GMSK: 2, QAM16: 16, QAM64: 16 }[kind] || 4, baud = { GMSK: 14, OQPSK: 10 }[kind] || 8, smooth = kind === 'GMSK' || kind === 'OQPSK';
  for (let t = t0; t < end; t += 1 / baud) { const m = SCALE[(Math.random() * M) | 0] + (M === 2 ? 0 : 0); if (smooth) o.frequency.setTargetAtTime(mtof(m), t, .03); else o.frequency.setValueAtTime(mtof(m), t); }
};

/* =====================================================================
   1) JAMMING GAME
   ===================================================================== */
const NB = 128, SPAN = 2.4e6, F0 = 945.0, Nch = -72, Nb = Nch - 10.3;
const JT = { barrage: 'Barrage · واسع', spot: 'Spot · نغمة', sweep: 'Sweep · بيكنس' };
const JM = {
  kind: 'lab', gl: true, intensity: .35, title: 'لعبة الـ Jamming',
  build() {
    const S = this, sc = S.sc = new T3.Scene(); sc.background = new T3.Color(0x02050d); sc.fog = new T3.FogExp2(0x02050d, .0006); lights(sc);
    S.cam = new T3.PerspectiveCamera(50, innerWidth / innerHeight, 1, 8000);
    const gd = new T3.Mesh(new T3.CircleGeometry(980, 96), new T3.MeshStandardMaterial({ color: 0x050b18, roughness: 1 })); gd.rotation.x = -Math.PI / 2; sc.add(gd);
    const pg = new T3.PolarGridHelper(980, 16, 10, 96, 0x173459, 0x0c1a33); pg.position.y = .4; sc.add(pg);
    // device
    const dv = S.dev = new T3.Group(); sc.add(dv);
    const body = new T3.Mesh(new T3.BoxGeometry(60, 44, 10), new T3.MeshStandardMaterial({ color: 0x1a2233, metalness: .35, roughness: .5 })); body.position.y = 34; body.rotation.y = .5; dv.add(body);
    const scrM = new T3.MeshBasicMaterial({ color: 0x0b3a52, toneMapped: false }); const scr = new T3.Mesh(new T3.PlaneGeometry(52, 32), scrM); scr.position.z = 5.1; body.add(scr); S.scrM = scrM;
    body.add(beam(V(24, 22, 0), V(24, 92, 0), .9, new T3.MeshStandardMaterial({ color: 0xc9d6ea, metalness: .9, roughness: .25 })));
    S.leds = [0x3dffa6, 0xffbe55, 0xff4d5e].map((c, i) => { const m = new T3.Mesh(new T3.SphereGeometry(1.6, 12, 8), new T3.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(-20 + i * 6, -18, 5.4); body.add(m); const gl = glow(c, 16); gl.position.copy(m.position); body.add(gl); return { m, gl, c }; });
    S.bar = new T3.Mesh(new T3.BoxGeometry(46, 2, 2), new T3.MeshBasicMaterial({ color: 0x41f0ff, toneMapped: false })); S.bar.position.set(0, 23, 4); body.add(S.bar);
    S.shield = new T3.Mesh(new T3.SphereGeometry(70, 32, 16), new T3.MeshBasicMaterial(Object.assign({ color: 0xff4d5e, opacity: 0, wireframe: true, toneMapped: false }, ADD))); S.shield.position.y = 34; dv.add(S.shield);
    const dl = sprite([{ t: 'جهازنا', f: ARF(90), c: '#41f0ff', y: 128, glow: '#41f0ff' }], 130); dl.position.set(0, 140, 0); dv.add(dl);
    // tower
    S.tw = V(-520, 0, -320); const tw = tower(new T3.MeshStandardMaterial({ color: 0x9fb4d6, metalness: .6, roughness: .4, emissive: 0x0b1a33 }), 200, 18); tw.position.copy(S.tw); sc.add(tw);
    const tl = sprite([{ t: 'برج GSM900', f: ARF(84), c: '#41f0ff', y: 92 }, { t: '945.0 MHz · GMSK', f: MONO(60, 600), c: '#eaf3ff', y: 186 }], 220); tl.position.set(S.tw.x, 280, S.tw.z); sc.add(tl);
    S.tr = new T3.Mesh(new T3.RingGeometry(.95, 1, 96), new T3.MeshBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: 0, side: T3.DoubleSide, toneMapped: false }, ADD))); S.tr.rotation.x = -Math.PI / 2; S.tr.position.set(S.tw.x, 190, S.tw.z); sc.add(S.tr);
    // drone jammer
    const dr = S.drone = new T3.Group(); sc.add(dr); const red = new T3.MeshStandardMaterial({ color: 0x5a1018, emissive: 0x6a0a14, metalness: .4, roughness: .4 });
    dr.add(new T3.Mesh(new T3.BoxGeometry(24, 8, 24), red)); S.rot = [];
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { dr.add(beam(V(0, 0, 0), V(a * 22, 2, b * 22), 1.3, red)); const r = new T3.Mesh(new T3.CircleGeometry(11, 24), new T3.MeshBasicMaterial(Object.assign({ color: 0xaab4c8, opacity: .25, side: T3.DoubleSide }, ADD))); r.rotation.x = -Math.PI / 2; r.position.set(a * 22, 4, b * 22); dr.add(r); S.rot.push(r); });
    dr.add(glow(0xff4d5e, 60)); S.aura = new T3.Mesh(new T3.IcosahedronGeometry(1, 2), new T3.MeshBasicMaterial(Object.assign({ color: 0xff4d5e, opacity: .2, wireframe: true, toneMapped: false }, ADD))); dr.add(S.aura);
    const jl = sprite([{ t: 'JAMMER · اسحبني', f: ARF(80), c: '#ff4d5e', y: 128, glow: '#ff4d5e' }], 150); jl.position.y = 52; dr.add(jl);
    S.pick = new T3.Mesh(new T3.SphereGeometry(48, 10, 8), new T3.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); dr.add(S.pick);
    S.sl = pts(60, 9, 0x41f0ff); sc.add(S.sl); S.jl = pts(60, 10, 0xff4d5e); sc.add(S.jl);
    S.ray = new T3.Raycaster(); S.plane = new T3.Plane(V(0, 1, 0), 0);
  },
  open(ui) {
    const S = this;
    ui.innerHTML = `<div class="jm-vig" id="jmVig"></div><div class="jm-ban" id="jmBan"><b class="ltr">⚠ JAMMING DETECTED</b><span id="jmBanT"></span></div>
      <div class="jm-side pe"><div class="xk ltr">INTERACTIVE · JAMMING GAME</div><h2>لعبة الـ Jamming</h2>
      <p class="jm-goal"><b>التحدي:</b> اقطع إشارة الـ GSM عن الجهاز (LINK LOST) <b>من غير ما يكشفك</b>. اسحب الـ Drone الأحمر وغيّر نوع التشويش وقوته.</p>
      <div class="jm-badges"><div class="jm-b" id="jmLink"><small class="ltr">LINK</small><b class="ltr">OK</b></div><div class="jm-b" id="jmDet"><small class="ltr">DETECTION</small><b class="ltr">CLEAR</b></div></div>
      <canvas id="jmSp" width="640" height="170"></canvas><canvas id="jmWf" width="640" height="110"></canvas><div class="jm-ax ltr"><span>943.8</span><span>945.0 MHz</span><span>946.2</span></div>
      <div class="jm-m ltr"><span>J/S</span><b id="mJS">—</b><span>SINR</span><b id="mSINR">—</b><span>ΔNoise floor</span><b id="mNF">—</b><span>Peak excess</span><b id="mPE">—</b><span>Classifier</span><b id="mCls">—</b><span>Anomaly score</span><b id="mAS">—</b></div>
      <div class="jm-score"><i id="mBar"></i></div>
      <div class="jm-ctl"><div class="seg" id="jmType">${Object.keys(JT).map(k => `<button data-t="${k}">${JT[k]}</button>`).join('')}</div>
      <label>قوة الـ Jammer <b class="ltr" id="jmPv"></b><input type="range" id="jmP" min="0" max="40" step="1"></label>
      <div class="jm-row"><button class="xb" id="jmOn"></button><button class="xb" id="jmReset">إعادة</button></div></div>
      <div class="jm-msg" id="jmMsg"></div><div class="jm-log ltr" id="jmLog"></div></div>`;
    S.ui = ui; S.sp = $('#jmSp', ui).getContext('2d'); S.wf = $('#jmWf', ui).getContext('2d'); S.wf.fillStyle = '#050a12'; S.wf.fillRect(0, 0, 640, 110);
    S.reset(); S.bindUI();
    if (!S.ctl) { S.ctl = new T3.OrbitControls(S.cam, $('#xgl')); S.ctl.enableDamping = true; S.ctl.maxPolarAngle = 1.42; S.ctl.minDistance = 250; S.ctl.maxDistance = 2600; }
    S.ctl.enabled = true; S.ctl.target.set(-60, 30, -40); S.cam.position.set(560, 560, 820);
    const cv = $('#xgl'); S.drag = false;
    const ndc = e => new T3.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    S.pd = e => { S.ray.setFromCamera(ndc(e), S.cam); if (S.ray.intersectObject(S.pick, false).length) { S.drag = true; S.ctl.enabled = false; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); AU.sfx('click'); } };
    S.pm = e => { if (!S.drag) return; S.ray.setFromCamera(ndc(e), S.cam); const p = new T3.Vector3(); if (S.ray.ray.intersectPlane(S.plane, p)) { const r = Math.hypot(p.x, p.z); if (r > 900) p.multiplyScalar(900 / r); if (r < 30) p.multiplyScalar(30 / Math.max(r, 1)); S.drone.position.x = p.x; S.drone.position.z = p.z; } };
    S.pu = () => { if (S.drag) { S.drag = false; S.ctl.enabled = true; } };
    cv.addEventListener('pointerdown', S.pd); addEventListener('pointermove', S.pm); addEventListener('pointerup', S.pu);
  },
  close() { if (this.ctl) this.ctl.enabled = false; const cv = $('#xgl'); cv.removeEventListener('pointerdown', this.pd); removeEventListener('pointermove', this.pm); removeEventListener('pointerup', this.pu); },
  reset() { const S = this; S.st = { on: true, type: 'barrage', pj: 20, alert: false, cnt: 0, clr: 0, frame: 0, lostT: 0, won: false, t0: nowS(), lastBuzz: 0 }; S.drone.position.set(420, 26, 300); S.base = null; if (S.ui) { $('#jmLog', S.ui).innerHTML = ''; S.msg('اسحب الـ Drone ناحية الجهاز وشوف إيه اللي بيحصل.'); } },
  bindUI() {
    const S = this, u = S.ui, st = S.st;
    const sync = () => { $$('#jmType button', u).forEach(b => b.classList.toggle('on', b.dataset.t === S.st.type)); $('#jmP', u).value = S.st.pj; $('#jmPv', u).textContent = S.st.pj + ' dBm (' + (Math.pow(10, S.st.pj / 10) >= 1000 ? (Math.pow(10, S.st.pj / 10) / 1000).toFixed(1) + ' W' : Math.round(Math.pow(10, S.st.pj / 10)) + ' mW') + ')'; $('#jmOn', u).textContent = S.st.on ? 'اقفل الـ Jammer' : 'شغّل الـ Jammer'; };
    $$('#jmType button', u).forEach(b => b.onclick = () => { S.st.type = b.dataset.t; AU.sfx('click'); sync(); });
    $('#jmP', u).oninput = e => { S.st.pj = +e.target.value; sync(); };
    $('#jmOn', u).onclick = () => { S.st.on = !S.st.on; sync(); };
    $('#jmReset', u).onclick = () => { S.reset(); sync(); };
    S.sync = sync; sync();
  },
  msg(t, cls) { const m = $('#jmMsg', this.ui); if (m) { m.innerHTML = t; m.className = 'jm-msg ' + (cls || ''); } },
  log(t) { const L = $('#jmLog', this.ui); if (!L) return; const el = nowS() - this.st.t0; L.insertAdjacentHTML('afterbegin', `<div><span>${String(Math.floor(el / 60)).padStart(2, '0')}:${(el % 60).toFixed(1).padStart(4, '0')}</span> ${t}</div>`); while (L.children.length > 6) L.lastChild.remove(); },
  physics(t) {
    const S = this, st = S.st, d = S.drone.position, ds = Math.hypot(S.tw.x, S.tw.z) * .002, dj = Math.max(.02, Math.hypot(d.x, d.z) * .002);
    const Sd = 58 - fspl(ds, F0), J = st.on ? st.pj + 3 - fspl(dj, F0) : -200;
    const Jin = st.type === 'spot' ? J : J - 10.8, SINR = Sd - db(lin(Nch) + lin(Jin));
    // PSD per bin (dBm / 18.75 kHz)
    const P = new Float32Array(NB), B = new Float32Array(NB), sb = Sd - 8, swb = ((t % 1.1) / 1.1) * NB | 0, spb = Math.round(NB / 2 + 60e3 / (SPAN / NB));
    for (let i = 0; i < NB; i++) {
      const df = (i - (NB - 1) / 2) / NB * SPAN; const base = lin(Nb) + lin(sb) * Math.exp(-Math.pow(df / 7e4, 2)) + lin(sb - 12) * Math.exp(-Math.pow((df - 6e5) / 7e4, 2)); B[i] = db(base);
      let jb = 0; if (st.on) { if (st.type === 'barrage') jb = lin(J - 21.1); else if (st.type === 'spot') jb = i === spb ? lin(J) : 0; else jb = Math.abs(i - swb) < 1 ? lin(J) : 0; }
      P[i] = db(base + jb);
    }
    const med = a => { const s = [...a].sort((x, y) => x - y); return s[NB >> 1]; };
    const dNF = med(P) - med(B); let pe = 0; for (let i = 0; i < NB; i++) pe = Math.max(pe, P[i] - B[i]);
    const conf = clamp(interpCurve(D.SNR_CURVE, SINR) / 100 + (Math.random() - .5) * .012, .12, .999);
    const score = Math.max(sig((dNF - 3) / 1.2), sig((pe - 6) / 1.5), sig((.9 - conf) / .04));
    return { Sd, J, Jin, SINR, P, B, dNF, pe, conf, score, JS: J - Sd };
  },
  tick(lt, dt, t) {
    const S = this, st = S.st; S.ctl.update();
    S.rot.forEach((r, i) => r.rotation.z = t * 40 + i); S.drone.position.y = 26 + Math.sin(t * 2.2) * 3;
    const ph = (t * .6) % 1, rs = 20 + ph * 700; S.tr.scale.set(rs, rs, 1); S.tr.material.opacity = (1 - ph) * .4;
    const m = S.physics(t); S.m = m;
    // detection FSM at 10 Hz
    st.acc = (st.acc || 0) + dt;
    if (st.acc >= .1) { st.acc = 0; st.frame++;
      if (m.score > .6) { st.cnt++; st.clr = 0; } else { st.cnt = 0; if (m.score < .4) st.clr++; }
      const link = m.SINR > 9 ? 'OK' : m.SINR > 0 ? 'DEGRADED' : 'LOST';
      if (!st.alert && st.cnt >= 3) { st.alert = true; st.alertT = t; const kind = m.dNF > 3 ? 'BARRAGE' : st.type === 'sweep' && m.pe > 6 ? 'SWEEP' : 'NARROWBAND / SPOT'; S.kind = kind; AU.sfx('alarm'); st.lastBuzz = t; S.log(`⚠ JAMMING DETECTED · ${kind} · ΔNF ${m.dNF.toFixed(1)} dB`);
        S.msg(link === 'OK' ? `الجهاز كشفك <b>قبل</b> ما تأثر على الاتصال (FSM: تلات frames ورا بعض = 0.3 ثانية).` : `الجهاز كشفك وإنت بتحاول تقطع الإشارة 😉 · مفيش طريقة تقطعها من غير ما يحس.`, 'bad'); }
      if (st.alert && st.clr >= 8) { st.alert = false; S.log('✓ CLEAR · الطيف رجع طبيعي'); S.msg('التشويش اختفى والجهاز رجع للوضع الطبيعي.', 'ok'); }
      if (link === 'LOST' && !st.alert) { st.lostT += .1; if (st.lostT > 1 && !st.won) { st.won = true; S.log('🏆 LINK LOST من غير كشف'); S.msg('🏆 عملتها! قطعت الإشارة من غير ما تتكشف. ده بالظبط سبب إننا محتاجين v4 وتسجيلات حقيقية.', 'ok'); } } else st.lostT = 0;
      S.link = link; S.ui && S.hud(m);
      if (st.frame % 1 === 0) S.draw(m);
    }
    if (st.alert && t - st.lastBuzz > 2.6) { AU.sfx('alarm'); st.lastBuzz = t; }
    // visuals
    const blink = (t * 4) % 1 < .5, lk = S.link || 'OK';
    S.leds[0].m.material.color.setHex(!st.alert && lk === 'OK' ? 0x3dffa6 : 0x0b2a1e); S.leds[0].gl.material.opacity = !st.alert && lk === 'OK' ? 1 : 0;
    S.leds[1].m.material.color.setHex(lk === 'DEGRADED' ? 0xffbe55 : 0x2a2210); S.leds[1].gl.material.opacity = lk === 'DEGRADED' ? 1 : 0;
    S.leds[2].m.material.color.setHex(st.alert && blink ? 0xff4d5e : 0x2a0a0e); S.leds[2].gl.material.opacity = st.alert && blink ? 1 : 0;
    S.bar.material.color.setHex(st.alert ? (blink ? 0xff4d5e : 0x551018) : 0x41f0ff); S.scrM.color.setHex(st.alert ? 0x3a0a12 : 0x0b3a52);
    S.shield.material.opacity = st.alert ? .18 + .12 * Math.sin(t * 10) : 0;
    const jr = clamp((m.Jin - Nch + 20) / 40, 0, 1), as = 30 + jr * 160; S.aura.scale.set(as, as, as); S.aura.material.opacity = st.on ? .08 + jr * .25 : 0; S.aura.rotation.y = t * .5;
    const lp = (Pt, A, Bv, k, amp) => { const a = Pt.geometry.attributes.position.array; for (let i = 0; i < 60; i++) { const s = ((i / 60) + t * k) % 1; a[i * 3] = A.x + (Bv.x - A.x) * s; a[i * 3 + 1] = A.y + (Bv.y - A.y) * s + Math.sin(s * 40 - t * 12) * amp; a[i * 3 + 2] = A.z + (Bv.z - A.z) * s; } Pt.geometry.attributes.position.needsUpdate = true; };
    lp(S.sl, V(S.tw.x, 190, S.tw.z), V(0, 60, 0), .25, 4); S.sl.material.opacity = clamp((m.SINR + 5) / 30, .1, 1);
    lp(S.jl, S.drone.position, V(0, 40, 0), .5, 6 * (st.type === 'barrage' ? 1 : .4)); S.jl.material.opacity = st.on ? .15 + jr * .85 : 0;
    $('#jmVig', S.ui).style.opacity = st.alert ? .55 + .25 * Math.sin(t * 8) : 0; const ban = $('#jmBan', S.ui); ban.classList.toggle('on', st.alert); if (st.alert) $('#jmBanT', S.ui).textContent = S.kind + ' · ΔNF ' + m.dNF.toFixed(1) + ' dB · conf ' + (m.conf * 100).toFixed(0) + '%';
    X.gl().render(S.sc, S.cam);
  },
  hud(m) {
    const u = this.ui, set = (id, v, c) => { const e = $(id, u); if (e) { e.textContent = v; if (c != null) e.className = c; } };
    const cls = m.conf >= .85 ? 'GMSK' : 'UNKNOWN';
    set('#mJS', (this.st.on ? m.JS.toFixed(1) : '—') + ' dB'); set('#mSINR', m.SINR.toFixed(1) + ' dB', m.SINR > 9 ? 'ok' : m.SINR > 0 ? 'warn' : 'bad'); set('#mNF', '+' + Math.max(0, m.dNF).toFixed(1) + ' dB', m.dNF > 3 ? 'bad' : ''); set('#mPE', '+' + Math.max(0, m.pe).toFixed(1) + ' dB', m.pe > 6 ? 'bad' : '');
    set('#mCls', cls + ' · ' + (m.conf * 100).toFixed(1) + '%', cls === 'UNKNOWN' ? 'bad' : 'ok'); set('#mAS', m.score.toFixed(2), m.score > .6 ? 'bad' : '');
    const bar = $('#mBar', u); bar.style.width = (m.score * 100) + '%'; bar.classList.toggle('hot', m.score > .6);
    const L = $('#jmLink b', u), Dd = $('#jmDet b', u); L.textContent = this.link; $('#jmLink', u).className = 'jm-b ' + ({ OK: 'ok', DEGRADED: 'warn', LOST: 'bad' }[this.link]); Dd.textContent = this.st.alert ? 'ALERT' : 'CLEAR'; $('#jmDet', u).className = 'jm-b ' + (this.st.alert ? 'bad' : 'ok');
  },
  draw(m) {
    const g = this.sp, W = 640, H = 170, lo = -100, hi = -20, y = v => H - (clamp(v, lo, hi) - lo) / (hi - lo) * H;
    g.fillStyle = '#04081a'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(110,205,255,.1)'; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(0, k * H / 8); g.lineTo(W, k * H / 8); g.stroke(); }
    const path = (A, col, fill) => { g.beginPath(); for (let i = 0; i < NB; i++) { const x = i / (NB - 1) * W, v = A[i] + (fill ? (Math.random() - .5) * 2 : 0); i ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); } g.strokeStyle = col; g.lineWidth = fill ? 1.6 : 1; g.stroke(); if (fill) { g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fillStyle = fill; g.fill(); } };
    path(m.B, 'rgba(147,167,203,.45)'); path(m.P, this.st.alert ? '#ff4d5e' : '#41f0ff', this.st.alert ? 'rgba(255,77,94,.12)' : 'rgba(65,240,255,.08)');
    g.fillStyle = 'rgba(234,243,255,.6)'; g.font = '11px JetBrains Mono, monospace'; g.fillText('baseline', 8, 14);
    const w = this.wf; w.drawImage(w.canvas, 0, 0, W, 109, 0, 1, W, 109); const row = w.createImageData(W, 1);
    for (let x = 0; x < W; x++) { const v = (clamp(m.P[Math.floor(x / W * NB)] + (Math.random() - .5) * 2, lo, hi) - lo) / (hi - lo), c = X.cmap(v); row.data.set([c[0], c[1], c[2], 255], x * 4); } w.putImageData(row, 0, 0);
  }
};
X.register('jammer', JM);

/* =====================================================================
   2) CONSTELLATION LAB
   ===================================================================== */
const MODS = ['BPSK', 'QPSK', 'PSK8', 'QAM16', 'QAM64', 'GMSK'];
const MOD_AR = { BPSK: 'بت واحدة لكل symbol: أقوى واحدة ضد الـ noise.', QPSK: '2 بت لكل symbol: موجودة في الأقمار الصناعية و LTE.', PSK8: '3 بت لكل symbol: النقط بقت أقرب لبعض، فمحتاجة SNR أعلى.', QAM16: '4 بت: السعة والطور بيتغيروا مع بعض.', QAM64: '6 بت: أسرع بكتير، بس أي noise بيلخبطها.', GMSK: 'Constant envelope (اللي بيستخدمه GSM): كل النقط على دايرة واحدة.' };
function ideal(m) {
  if (m === 'GMSK') return Array.from({ length: 64 }, (_, i) => [Math.cos(i / 64 * Math.PI * 2), Math.sin(i / 64 * Math.PI * 2)]);
  if (m === 'BPSK' || m === 'QPSK' || m === 'PSK8') { const M = { BPSK: 2, QPSK: 4, PSK8: 8 }[m], o = M === 4 ? Math.PI / 4 : 0; return Array.from({ length: M }, (_, k) => [Math.cos(2 * Math.PI * k / M + o), Math.sin(2 * Math.PI * k / M + o)]); }
  const M = m === 'QAM16' ? 16 : 64, L = Math.sqrt(M), n = Math.sqrt(2 * (M - 1) / 3), out = []; for (let i = 0; i < L; i++) for (let j = 0; j < L; j++) out.push([(2 * i - L + 1) / n, (2 * j - L + 1) / n]); return out;
}
function erfc(x) { const z = Math.abs(x), t = 1 / (1 + .5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? r : 2 - r; }
const Qf = x => .5 * erfc(x / Math.SQRT2);
function serTheory(m, g) { if (m === 'BPSK') return Qf(Math.sqrt(2 * g)); if (m === 'QPSK') { const p = Qf(Math.sqrt(g)); return 1 - (1 - p) * (1 - p); } if (m === 'PSK8') return Math.min(1, 2 * Qf(Math.sqrt(2 * g) * Math.sin(Math.PI / 8))); if (m === 'QAM16' || m === 'QAM64') { const M = m === 'QAM16' ? 16 : 64, p = 2 * (1 - 1 / Math.sqrt(M)) * Qf(Math.sqrt(3 * g / (M - 1))); return 1 - (1 - p) * (1 - p); } return null; }
const SCL = 60, NP = 4200;
const CN = {
  kind: 'lab', gl: true, intensity: .3, title: 'Constellation Lab',
  build() {
    const S = this, sc = S.sc = new T3.Scene(); sc.background = new T3.Color(0x02040c); S.cam = new T3.PerspectiveCamera(45, innerWidth / innerHeight, 1, 5000);
    const lm = new T3.LineBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .45 }, ADD)), seg = (a, b, m) => { const g = new T3.BufferGeometry().setFromPoints([a, b]); sc.add(new T3.Line(g, m || lm)); };
    seg(V(-115, 0, 0), V(115, 0, 0)); seg(V(0, -115, 0), V(0, 115, 0)); seg(V(0, 0, 0), V(0, 0, -260), new T3.LineBasicMaterial(Object.assign({ color: 0xa07cff, opacity: .5 }, ADD)));
    const cp = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; cp.push(V(Math.cos(a) * SCL, Math.sin(a) * SCL, 0)); } sc.add(new T3.Line(new T3.BufferGeometry().setFromPoints(cp), new T3.LineBasicMaterial(Object.assign({ color: 0x93a7cb, opacity: .25 }, ADD))));
    const gr = new T3.GridHelper(240, 12, 0x173459, 0x0c1a33); gr.rotation.x = Math.PI / 2; gr.material.transparent = true; gr.material.opacity = .4; sc.add(gr);
    [['I', 124, 0], ['Q', 0, 124]].forEach(([t, x, y]) => { const s = sprite([{ t, f: MONO(160), c: '#41f0ff', y: 128 }], 34); s.position.set(x, y, 0); sc.add(s); });
    const tl = sprite([{ t: 'TIME →', f: MONO(90), c: '#a07cff', y: 128 }], 60); tl.position.set(0, -14, -250); sc.add(tl);
    const g = new T3.BufferGeometry(); const pos = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) pos[i * 3 + 2] = -100; g.setAttribute('position', new T3.BufferAttribute(pos, 3)); g.setAttribute('aCol', new T3.BufferAttribute(new Float32Array(NP * 3), 3));
    S.mat = new T3.ShaderMaterial({ uniforms: { uT: { value: 0 }, uSp: { value: 95 }, uAge: { value: 2.6 }, uPR: { value: 1 } }, transparent: true, depthWrite: false, blending: T3.AdditiveBlending,
      vertexShader: `attribute vec3 aCol; uniform float uT, uSp, uAge, uPR; varying vec3 vC; varying float vA;
        void main(){ float age = uT - position.z; vec3 p = vec3(position.xy, -age * uSp); vA = clamp(1.0 - age / uAge, 0.0, 1.0); vC = aCol; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (age < 0.05 ? 16.0 : 8.0) * uPR * 170.0 / -mv.z; }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.08, d) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * a, a); }` });
    S.P = new T3.Points(g, S.mat); S.P.frustumCulled = false; sc.add(S.P);
    S.mk = new T3.InstancedMesh(new T3.TorusGeometry(2.8, .38, 6, 24), new T3.MeshBasicMaterial(Object.assign({ color: 0xffffff, opacity: .85, toneMapped: false }, ADD)), 64); sc.add(S.mk); S.du = new T3.Object3D();
    S.from = Array.from({ length: 64 }, () => [0, 0, 0]); S.to = S.from.map(a => a.slice());
  },
  open(ui) {
    const S = this; S.mat.uniforms.uPR.value = X.gl().getPixelRatio();
    S.p = { mod: 'QPSK', snr: 18, ch: 'awgn', K: 6, fd: 30, cfo: 0, pn: 0, eq: false, son: false, view: '3d' };
    S.w = 0; S.acc = 0; S.ev = .01; S.ser = 0; S.hr = [1, 0]; S.phi = 0; S.th = 0; S.last = null; S.tT = 0; S.sAcc = 0; S.morph = 1;
    ui.innerHTML = `<div class="cn-side pe"><div class="xk ltr">LAB · CONSTELLATION</div><h2>Constellation Lab</h2><p class="cn-desc" id="cnDesc"></p>
      <div class="seg wrap" id="cnMod">${MODS.map(m => `<button data-m="${m}" class="ltr">${m === 'PSK8' ? '8PSK' : m === 'QAM16' ? '16QAM' : m === 'QAM64' ? '64QAM' : m}</button>`).join('')}</div>
      <label>SNR <b class="ltr" id="cnSv"></b><input type="range" id="cnSnr" min="-5" max="30" step="1"></label>
      <div class="seg" id="cnCh"><button data-c="awgn" class="ltr">AWGN</button><button data-c="rayleigh" class="ltr">Rayleigh</button><button data-c="rician" class="ltr">Rician</button></div>
      <label id="cnKl">Rician K-factor <b class="ltr" id="cnKv"></b><input type="range" id="cnK" min="0" max="15" step="1"></label>
      <label id="cnFl">سرعة الـ Fading (Doppler) <b class="ltr" id="cnFv"></b><input type="range" id="cnFd" min="0" max="100" step="1"></label>
      <label>CFO <b class="ltr" id="cnCv"></b><input type="range" id="cnCfo" min="0" max="2" step=".05"></label>
      <label>Phase noise <b class="ltr" id="cnPv"></b><input type="range" id="cnPn" min="0" max="4" step=".1"></label>
      <div class="jm-row"><button class="xb" id="cnEq"></button><button class="xb" id="cnSon"></button></div>
      <div class="seg" id="cnView"><button data-v="3d">3D Tunnel</button><button data-v="2d">2D</button><button data-v="side">الزمن</button></div>
      <div class="jm-m ltr"><span>EVM</span><b id="cEvm">—</b><span>SNR (from EVM)</span><b id="cSnr">—</b><span>SER measured</span><b id="cSer">—</b><span>SER theory (AWGN)</span><b id="cTh">—</b></div></div>`;
    S.ui = ui;
    const sync = () => { const p = S.p; $$('#cnMod button', ui).forEach(b => b.classList.toggle('on', b.dataset.m === p.mod)); $$('#cnCh button', ui).forEach(b => b.classList.toggle('on', b.dataset.c === p.ch)); $$('#cnView button', ui).forEach(b => b.classList.toggle('on', b.dataset.v === p.view));
      $('#cnSnr', ui).value = p.snr; $('#cnSv', ui).textContent = p.snr + ' dB'; $('#cnK', ui).value = p.K; $('#cnKv', ui).textContent = p.K + ' dB'; $('#cnFd', ui).value = p.fd; $('#cnFv', ui).textContent = p.fd + '%'; $('#cnCfo', ui).value = p.cfo; $('#cnCv', ui).textContent = p.cfo.toFixed(2) + '°/sym'; $('#cnPn', ui).value = p.pn; $('#cnPv', ui).textContent = p.pn.toFixed(1) + '° rms';
      $('#cnKl', ui).hidden = p.ch !== 'rician'; $('#cnFl', ui).hidden = p.ch === 'awgn'; $('#cnEq', ui).textContent = p.eq ? 'Equalizer: شغال ✓' : 'Equalizer: مقفول'; $('#cnEq', ui).classList.toggle('on', p.eq); $('#cnSon', ui).textContent = p.son ? '🔊 الصوت شغال' : '🔊 اسمع الإشارة'; $('#cnSon', ui).classList.toggle('on', p.son); $('#cnDesc', ui).textContent = MOD_AR[p.mod]; };
    $$('#cnMod button', ui).forEach(b => b.onclick = () => { S.setMod(b.dataset.m); sync(); });
    $$('#cnCh button', ui).forEach(b => b.onclick = () => { S.p.ch = b.dataset.c; S.hr = [1, 0]; S.phi = 0; sync(); });
    $$('#cnView button', ui).forEach(b => b.onclick = () => { S.view(b.dataset.v); sync(); });
    $('#cnSnr', ui).oninput = e => { S.p.snr = +e.target.value; sync(); }; $('#cnK', ui).oninput = e => { S.p.K = +e.target.value; sync(); }; $('#cnFd', ui).oninput = e => { S.p.fd = +e.target.value; sync(); };
    $('#cnCfo', ui).oninput = e => { S.p.cfo = +e.target.value; sync(); }; $('#cnPn', ui).oninput = e => { S.p.pn = +e.target.value; sync(); };
    $('#cnEq', ui).onclick = () => { S.p.eq = !S.p.eq; sync(); }; $('#cnSon', ui).onclick = () => { S.p.son = !S.p.son; S.sound(S.p.son); sync(); };
    S.setMod('QPSK', true); sync();
    if (!S.ctl) { S.ctl = new T3.OrbitControls(S.cam, $('#xgl')); S.ctl.enableDamping = true; S.ctl.minDistance = 80; S.ctl.maxDistance = 900; }
    S.ctl.enabled = true; S.view('3d', true);
  },
  close() { if (this.ctl) this.ctl.enabled = false; this.sound(false); },
  setMod(m, instant) { const S = this; S.p.mod = m; S.I = ideal(m); const cur = S.from.map((f, i) => { const k = S.morph; return [f[0] + (S.to[i][0] - f[0]) * k, f[1] + (S.to[i][1] - f[1]) * k, f[2] + (S.to[i][2] - f[2]) * k]; }); S.from = cur; S.to = Array.from({ length: 64 }, (_, i) => m === 'GMSK' ? [0, 0, 0] : i < S.I.length ? [S.I[i][0], S.I[i][1], 1] : [0, 0, 0]); S.morph = instant ? 1 : 0; S.mt0 = nowS(); S.ev = .01; S.ser = 0; },
  view(v, instant) { const S = this; S.p.view = v; const P = { '3d': [V(170, 105, 170), V(0, 0, -70)], '2d': [V(0, 0, 250), V(0, 0, 0)], side: [V(300, 30, -110), V(0, 0, -110)] }[v]; S.fly = { t0: nowS(), d: instant ? .01 : 1, fp: S.cam.position.clone(), tp: P[0], ft: S.ctl.target.clone(), tt: P[1] }; },
  sound(on) {
    const S = this; if (S.snd) { try { S.snd.o.stop(); S.snd.n.stop(); } catch (e) {} S.snd = null; } if (!on) return;
    const H = X.snd.H(); if (!H) return; const c = H.c, t = c.currentTime + .02, o = H.osc(H.B, 'triangle', 440, t, 3600), g = c.createGain(), n = H.noiseSrc(H.B, t, 3600), ng = c.createGain(), lp = c.createBiquadFilter();
    g.gain.value = 0; ng.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 2600; o.connect(g); n.connect(lp); lp.connect(ng); H.out(H.B, g, .9, .2); H.out(H.B, ng, 1, .05); S.snd = { o, g, n, ng, c };
  },
  tick(lt, dt, t) {
    const S = this, p = S.p, U = S.mat.uniforms; U.uT.value = lt;
    if (S.fly) { const u = sm((nowS() - S.fly.t0) / S.fly.d); S.cam.position.lerpVectors(S.fly.fp, S.fly.tp, u); S.ctl.target.lerpVectors(S.fly.ft, S.fly.tt, u); if (u >= 1) S.fly = null; }
    S.ctl.update();
    // markers morph
    S.morph = sm((nowS() - S.mt0) / .6); for (let i = 0; i < 64; i++) { const f = S.from[i], to = S.to[i], k = S.morph, x = f[0] + (to[0] - f[0]) * k, y = f[1] + (to[1] - f[1]) * k, s = f[2] + (to[2] - f[2]) * k; S.du.position.set(x * SCL, y * SCL, .5); S.du.scale.setScalar(Math.max(.001, s)); S.du.updateMatrix(); S.mk.setMatrixAt(i, S.du.matrix); } S.mk.instanceMatrix.needsUpdate = true;
    // symbols
    const g = Math.pow(10, p.snr / 10), sg = Math.sqrt(1 / (2 * g)), rho = Math.exp(-p.fd / 100 * .03), K = Math.pow(10, p.K / 10), pos = S.P.geometry.attributes.position.array, col = S.P.geometry.attributes.aCol.array, I = S.I, M = I.length, gm = p.mod === 'GMSK';
    S.acc += dt * 760; let n = Math.min(80, Math.floor(S.acc)); S.acc -= n;
    while (n-- > 0) {
      let k = -1, x; if (gm) { S.th += (Math.random() < .5 ? 1 : -1) * Math.PI / 8; x = [Math.cos(S.th), Math.sin(S.th)]; } else { k = (Math.random() * M) | 0; x = I[k]; }
      let hr = S.hr, h = [1, 0];
      if (p.ch !== 'awgn') { const s2 = Math.sqrt((1 - rho * rho) / 2); hr = S.hr = [rho * hr[0] + s2 * gauss(), rho * hr[1] + s2 * gauss()]; h = p.ch === 'rayleigh' ? hr : [Math.sqrt(K / (K + 1)) + Math.sqrt(1 / (K + 1)) * hr[0], Math.sqrt(1 / (K + 1)) * hr[1]]; }
      S.phi += (p.cfo + p.pn * gauss()) * Math.PI / 180; const r = [Math.cos(S.phi), Math.sin(S.phi)], hc = [h[0] * r[0] - h[1] * r[1], h[0] * r[1] + h[1] * r[0]];
      let y = [hc[0] * x[0] - hc[1] * x[1] + sg * gauss(), hc[0] * x[1] + hc[1] * x[0] + sg * gauss()];
      if (p.eq) { const d2 = hc[0] * hc[0] + hc[1] * hc[1] || 1e-9; y = [(y[0] * hc[0] + y[1] * hc[1]) / d2, (y[1] * hc[0] - y[0] * hc[1]) / d2]; }
      let err = false, dk = 0; if (!gm) { let best = 1e9; for (let j = 0; j < M; j++) { const e = (y[0] - I[j][0]) ** 2 + (y[1] - I[j][1]) ** 2; if (e < best) { best = e; dk = j; } } err = dk !== k; }
      const e2 = (y[0] - x[0]) ** 2 + (y[1] - x[1]) ** 2; S.ev = S.ev * .996 + e2 * .004; S.ser = S.ser * .998 + (err ? .002 : 0);
      const w = S.w; pos[w * 3] = y[0] * SCL; pos[w * 3 + 1] = y[1] * SCL; pos[w * 3 + 2] = lt;
      const cc = new T3.Color(); if (err) cc.setRGB(1, .25, .3); else cc.setHSL(gm ? .5 : (k / M) * .85, .85, .6); col[w * 3] = cc.r; col[w * 3 + 1] = cc.g; col[w * 3 + 2] = cc.b; S.w = (w + 1) % NP;
      S.last = { k: gm ? Math.floor(((S.th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) : dk, e: Math.sqrt(e2) };
    }
    S.P.geometry.attributes.position.needsUpdate = true; S.P.geometry.attributes.aCol.needsUpdate = true;
    // sound: one note per symbol at 8 baud, detuned by the error
    if (S.snd && S.last) { S.sAcc += dt; if (S.sAcc > (gm ? 1 / 12 : 1 / 8)) { S.sAcc = 0; const c = S.snd.c, tt = c.currentTime, f = mtof(SCALE[S.last.k % 16]) * Math.pow(2, (gauss() * S.last.e * .9) / 12); if (gm) S.snd.o.frequency.setTargetAtTime(f, tt, .03); else S.snd.o.frequency.setValueAtTime(f, tt); S.snd.g.gain.cancelScheduledValues(tt); S.snd.g.gain.setValueAtTime(.16, tt); S.snd.g.gain.setTargetAtTime(gm ? .12 : .03, tt + .02, .07); S.snd.ng.gain.setTargetAtTime(.22 / Math.sqrt(1 + g), tt, .1); } }
    S.tT += dt; if (S.tT > .15) { S.tT = 0; const u = S.ui, evm = Math.sqrt(S.ev), th = gm ? null : serTheory(p.mod, g), set = (id, v) => { const e = $(id, u); if (e) e.textContent = v; };
      set('#cEvm', (evm * 100).toFixed(1) + '%'); set('#cSnr', (-20 * Math.log10(Math.max(evm, 1e-4))).toFixed(1) + ' dB'); set('#cSer', gm ? '—' : (S.ser * 100).toFixed(2) + '%'); set('#cTh', th == null ? '—' : (th * 100).toFixed(th < .001 ? 4 : 2) + '%' + (p.ch !== 'awgn' || p.cfo || p.pn ? ' *' : '')); }
    X.gl().render(S.sc, S.cam);
  }
};
X.register('constel', CN);
})();
