/* ==================================================================
   X · 3D experiences — the signal journey (one-shot) · spectrum city ·
   finale (gold burst + credits + QR)
   ================================================================== */
(function () {
'use strict';
const X = window.X, T3 = window.THREE, AU = window.AUDIO, D = window.DATA;
const { $, $$, h, clamp, sm, esc } = X;
const V = (x, y, z) => new T3.Vector3(x, y, z);
const ADD = { transparent: true, depthWrite: false, blending: T3.AdditiveBlending };
const nowS = () => performance.now() / 1000;

/* ---------------- shared helpers ---------------- */
let GLOW = null;
function glowTex() { if (GLOW) return GLOW; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,255,255,.8)'); r.addColorStop(.5, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); GLOW = new T3.CanvasTexture(c); return GLOW; }
function pts(n, size, color, vc) {
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(n * 3), 3));
  if (vc) g.setAttribute('color', new T3.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const p = new T3.Points(g, new T3.PointsMaterial(Object.assign({ size, map: glowTex(), color: color == null ? 0xffffff : color, vertexColors: !!vc, sizeAttenuation: true, toneMapped: false }, ADD))); p.frustumCulled = false; return p;
}
function glow(color, s) { const sp = new T3.Sprite(new T3.SpriteMaterial(Object.assign({ map: glowTex(), color, toneMapped: false }, ADD))); sp.scale.set(s, s, 1); return sp; }
const MONO = (px, w) => `${w || 700} ${px}px "JetBrains Mono", Consolas, monospace`;
const ARF = (px, w) => `${w || 700} ${px}px "Alexandria", "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif`;
function textTex(lines, W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(l => { g.font = l.f; g.fillStyle = l.c || '#eaf3ff'; g.shadowColor = l.glow || 'transparent'; g.shadowBlur = l.glow ? 16 : 0; g.fillText(l.t, W / 2, l.y); }); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; }
function sprite(lines, w, W, H) { W = W || 1024; H = H || 256; const s = new T3.Sprite(new T3.SpriteMaterial({ map: textTex(lines, W, H), transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(w, w * H / W, 1); return s; }
function plane(lines, w, W, H) { W = W || 1024; H = H || 256; return new T3.Mesh(new T3.PlaneGeometry(w, w * H / W), new T3.MeshBasicMaterial({ map: textTex(lines, W, H), transparent: true, depthWrite: false, toneMapped: false })); }
function beam(a, b, r, mat, seg) { const d = b.clone().sub(a), L = d.length(); const m = new T3.Mesh(new T3.CylinderGeometry(r, r, L, seg || 6), mat); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; }
function lights(sc, k) { sc.add(new T3.HemisphereLight(0x8fb8ff, 0x0a0f1e, k || .9)); const d = new T3.DirectionalLight(0xffffff, 1.1); d.position.set(300, 600, 250); sc.add(d); }
/* Catmull-Rom through timed keyframes [[t, v0, v1, …], …] */
function keys(K, t) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
  const u = clamp((t - b[0]) / ((c[0] - b[0]) || 1), 0, 1), s = u * u * (3 - 2 * u) * .4 + u * .6, out = [];
  for (let k = 1; k < b.length; k++) { const p0 = a[k], p1 = b[k], p2 = c[k], p3 = d[k]; out.push(.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s * s * s)); }
  return out;
}
function tower(mt, H, W) {
  const g = new T3.Group(), P = [[1, 1], [1, -1], [-1, -1], [-1, 1]], top = W * .2;
  P.forEach(([a, b]) => g.add(beam(V(a * W, 0, b * W), V(a * top, H, b * top), W * .07, mt)));
  const n = 10; for (let k = 0; k < n; k++) { const y0 = H * k / n, y1 = H * (k + 1) / n, w0 = W - (W - top) * k / n, w1 = W - (W - top) * (k + 1) / n; for (let s = 0; s < 4; s++) { const [a, b] = P[s], [c, d] = P[(s + 1) % 4]; g.add(beam(V(a * w0, y0, b * w0), V(c * w1, y1, d * w1), W * .025, mt)); g.add(beam(V(a * w1, y1, b * w1), V(c * w1, y1, d * w1), W * .025, mt)); } }
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, p = new T3.Mesh(new T3.BoxGeometry(W * .3, H * .12, W * .12), mt); p.position.set(Math.sin(a) * top * 2, H * .93, Math.cos(a) * top * 2); p.rotation.y = a; g.add(p); }
  return g;
}
X.T = { V, pts, glow, sprite, plane, beam, lights, keys, tower, MONO, ARF, ADD, glowTex };

/* =====================================================================
   1) THE SIGNAL JOURNEY — one continuous shot, tower → antenna → tuner →
      ADC → USB → 1D-CNN → decision
   ===================================================================== */
const PROBS = [.002, .003, .001, .001, .002, .003, .987, .001]; // GMSK wins (illustrative)
const KO = [ // outdoor camera: t, pos xyz, look xyz
  [0, 320, 120, 330, 0, 170, 0], [2.4, 130, 215, 150, 0, 200, 0], [4.0, 24, 222, -70, 12, 184, -320],
  [6.2, 22, 176, -540, 26, 140, -860], [7.8, 27, 140, -846, 26, 133, -900], [8.6, 26, 134.5, -894, 26, 133, -905]];
const KI = [ // inner camera
  [8.6, 0, 14, 80, 0, 4, -40], [10.6, 0, 17, -210, 0, 6, -330], [12.2, 0, 12, -430, 0, -10, -530], [13.6, 14, 40, -505, 0, -30, -570],
  [15.0, 0, 22, -650, 0, 0, -770], [16.6, -22, 32, -880, 0, -8, -965], [18.2, 0, 8, -1062, 0, 0, -1160], [20.2, 0, 6, -1380, 0, 0, -1480],
  [21.6, 0, 0, -1500, 0, 0, -1600], [23.0, 0, 0, -1620, 0, 0, -1720], [24.4, 0, 0, -1815, 0, 0, -1915], [25.8, 0, 0, -2000, 0, 0, -2100],
  [27.2, 0, 4, -2120, 0, 0, -2240], [28.6, 0, 14, -2182, 0, 4, -2290], [31.0, 0, 16, -2192, 0, 4, -2290], [33.5, 0, 18, -2200, 0, 4, -2290]];
const CAPS = [
  [.5, 4.2, '<b class="ltr">935.2 MHz · GSM900 DOWNLINK</b><span>إشارة GSM طالعة من البرج… بسرعة الضوء</span>', 'bl'],
  [4.4, 8.4, '<b class="ltr">300,000 km/s</b><span>الموجة رايحة على الـ Antenna بتاعة جهازنا</span>', 'bl'],
  [8.8, 11.8, '<b class="ltr">ANTENNA → SMA → COAX</b><span>دخلنا جوه الجهاز</span>', 'tr'],
  [12.0, 15.2, '<b class="ltr">R820T2 · RF TUNER</b><span>بيخلط الإشارة مع الـ LO وينزّلها لتردد أوطى (IF)</span>', 'tr'],
  [15.4, 18.6, '<b class="ltr">RTL2832U · 8-bit ADC · 2.4 MS/s</b><span>الموجة بقت أرقام: عينات I و Q</span>', 'tr'],
  [18.8, 21.4, '<b class="ltr">USB 2.0 → RASPBERRY PI 4</b><span>العينات طايرة على العقل</span>', 'tr'],
  [21.6, 28.3, '<b class="ltr">1D-CNN v3 · 31,368 PARAMETERS</b><span>كل طبقة بتشوف نمط أعمق في شكل الموجة</span>', 'tl'],
  [28.7, 33.5, '<b class="ltr">GMSK · 98.7% → GSM900</b><span>τ ≥ 0.85 ✓ · FSM 3/3 ✓ · LED أخضر</span><em>مثال توضيحي</em>', 'c']];
const J = {
  kind: 'cine', gl: true, dur: 33.5, intensity: .95, title: 'رحلة الإشارة',
  build() {
    const S = this; S.cam = new T3.PerspectiveCamera(55, innerWidth / innerHeight, .5, 9000);
    /* ---------- outdoor ---------- */
    const o = S.out = new T3.Scene(); o.background = new T3.Color(0x02040c); o.fog = new T3.FogExp2(0x02040c, .00075); lights(o);
    const grid = new T3.GridHelper(5000, 125, 0x1d4a80, 0x0c1a33); grid.material.transparent = true; grid.material.opacity = .5; o.add(grid);
    const st = pts(2400, 9, 0x9fc4ff), sp = st.geometry.attributes.position.array;
    for (let i = 0; i < 2400; i++) { const th = Math.random() * Math.PI * 2, ph = .05 + Math.random() * 1.2, r = 3200 + Math.random() * 1200; sp[i * 3] = r * Math.cos(th) * Math.cos(ph); sp[i * 3 + 1] = r * Math.sin(ph); sp[i * 3 + 2] = r * Math.sin(th) * Math.cos(ph) - 600; }
    o.add(st);
    const mt = new T3.MeshStandardMaterial({ color: 0x9fb4d6, metalness: .7, roughness: .35, emissive: 0x0b1a33 });
    const tw = tower(mt, 224, 20); o.add(tw);
    S.beacon = glow(0xff3344, 34); S.beacon.position.set(0, 230, 0); o.add(S.beacon);
    S.rings = []; for (let i = 0; i < 5; i++) { const r = new T3.Mesh(new T3.RingGeometry(.96, 1, 128), new T3.MeshBasicMaterial(Object.assign({ color: 0x41f0ff, side: T3.DoubleSide, opacity: 0, toneMapped: false }, ADD))); r.rotation.x = -Math.PI / 2; r.position.y = 208; o.add(r); S.rings.push(r); }
    const dv = new T3.Group(); dv.position.set(0, 0, -900); o.add(dv);
    const body = new T3.Mesh(new T3.BoxGeometry(64, 46, 10), new T3.MeshStandardMaterial({ color: 0x1a2233, metalness: .35, roughness: .5 })); body.position.y = 40; body.rotation.x = -.2; dv.add(body);
    S.scr = document.createElement('canvas'); S.scr.width = 160; S.scr.height = 100; S.scrG = S.scr.getContext('2d'); S.scrG.fillStyle = '#050a12'; S.scrG.fillRect(0, 0, 160, 100); S.scrT = new T3.CanvasTexture(S.scr);
    const scr = new T3.Mesh(new T3.PlaneGeometry(56, 35), new T3.MeshBasicMaterial({ map: S.scrT, toneMapped: false })); scr.position.z = 5.1; body.add(scr);
    const metal = new T3.MeshStandardMaterial({ color: 0xc9d6ea, metalness: .9, roughness: .25 });
    body.add(beam(V(26, 23, 0), V(26, 95, 0), .9, metal)); const tipG = glow(0x9ff8ff, 14); tipG.position.set(26, 95, 0); body.add(tipG);
    [[0x3dffa6, -20], [0xffbe55, -14], [0xff4d5e, -8]].forEach(([c, x]) => { const l = new T3.Mesh(new T3.SphereGeometry(1.1, 12, 8), new T3.MeshBasicMaterial({ color: c, toneMapped: false })); l.position.set(x, -19.5, 5.3); body.add(l); });
    const stand = new T3.Mesh(new T3.BoxGeometry(30, 40, 3), new T3.MeshStandardMaterial({ color: 0x111827 })); stand.position.set(0, 20, -14); stand.rotation.x = .45; dv.add(stand);
    dv.updateMatrixWorld(true); S.tip = body.localToWorld(V(26, 95, 0)); S.A = V(0, 214, -6);
    S.rib = pts(1400, 6, null, true); o.add(S.rib);
    S.pk = glow(0xc8fdff, 30); o.add(S.pk);
    /* ---------- inner world ---------- */
    const n = S.inn = new T3.Scene(); n.background = new T3.Color(0x010309); n.fog = new T3.FogExp2(0x010309, .0019); lights(n, .7);
    const dust = pts(1600, 2.6, 0x3a6aa8), dp = dust.geometry.attributes.position.array; for (let i = 0; i < 1600; i++) { dp[i * 3] = (Math.random() - .5) * 460; dp[i * 3 + 1] = (Math.random() - .5) * 320; dp[i * 3 + 2] = 100 - Math.random() * 2600; } dust.material.opacity = .55; n.add(dust);
    // coax tunnel
    for (let z = 40, k = 0; z > -450; z -= 14, k++) { const r = new T3.Mesh(new T3.TorusGeometry(34, .7, 6, 48), new T3.MeshBasicMaterial(Object.assign({ color: k % 2 ? 0xd98b4a : 0x41f0ff, opacity: k % 2 ? .5 : .28, toneMapped: false }, ADD))); r.position.z = z; n.add(r); }
    const braid = new T3.MeshBasicMaterial(Object.assign({ color: 0xd98b4a, opacity: .35, toneMapped: false }, ADD)); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; n.add(beam(V(Math.cos(a) * 31, Math.sin(a) * 31, 40), V(Math.cos(a) * 31, Math.sin(a) * 31, -450), .35, braid)); }
    // chips
    const chip = (z, a, b) => { const g = new T3.Group(); g.position.z = z; const base = new T3.Mesh(new T3.BoxGeometry(200, 18, 150), new T3.MeshStandardMaterial({ color: 0x0d1424, metalness: .6, roughness: .4 })); base.position.y = -46; g.add(base);
      const e = new T3.LineSegments(new T3.EdgesGeometry(base.geometry), new T3.LineBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .7 }, ADD))); e.position.copy(base.position); g.add(e);
      const pin = new T3.InstancedMesh(new T3.BoxGeometry(4, 3, 10), new T3.MeshStandardMaterial({ color: 0xd8b25a, metalness: .9, roughness: .3 }), 80), du = new T3.Object3D(); let q = 0;
      for (let i = 0; i < 20; i++) { const x = -90 + i * 9.5; [[x, -80, 0], [x, 80, 0], [-105, -71 + i * 7.5, 1], [105, -71 + i * 7.5, 1]].forEach(([px, pz, rot]) => { du.position.set(px, -52, pz); du.rotation.y = rot ? Math.PI / 2 : 0; du.updateMatrix(); pin.setMatrixAt(q++, du.matrix); }); }
      g.add(pin); const lab = plane([{ t: a, f: MONO(150), c: '#bfe9ff', y: 120 }, { t: b, f: MONO(56, 500), c: '#41f0ff', y: 228 }], 160, 1024, 300); lab.rotation.x = -Math.PI / 2; lab.position.set(0, -36.8, 0); g.add(lab); n.add(g); return g; };
    chip(-520, 'R820T2', 'RF TUNER · 24 MHz – 1.766 GHz'); chip(-940, 'RTL2832U', '8-bit ADC · 2.4 MS/s · USB');
    S.lo = pts(320, 4, 0xa07cff); n.add(S.lo); S.mix = glow(0xd9c8ff, 60); S.mix.position.set(0, 0, -520); n.add(S.mix);
    // inner ribbon (RF → IF)
    S.NI = 2200; S.rin = pts(S.NI, 2.4, null, true); n.add(S.rin); S.zi = new Float32Array(S.NI); S.ph = new Float32Array(S.NI);
    let acc = 0; for (let i = 0; i < S.NI; i++) { const z = 80 - i * (1080 / S.NI); S.zi[i] = z; acc += (1080 / S.NI) / (z > -520 ? 15 : 50) * Math.PI * 2; S.ph[i] = acc; }
    // ADC stems + dots
    S.NS = 22; S.stems = new T3.InstancedMesh(new T3.CylinderGeometry(.5, .5, 1, 6), new T3.MeshBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .8, toneMapped: false }, ADD)), S.NS); n.add(S.stems);
    S.sdots = pts(S.NS, 5, 0xffffff); n.add(S.sdots); S.du = new T3.Object3D();
    // I/Q particle streams
    S.NQ = 700; S.iq = pts(S.NQ, 2.6, null, true); n.add(S.iq); S.iqb = Array.from({ length: S.NQ }, (_, i) => [Math.random(), Math.round(Math.random() * 7) / 7 * 2 - 1, i % 2]);
    const ic = S.iq.geometry.attributes.color.array; S.iqb.forEach((b, i) => { const c = b[2] ? [1, .36, .84] : [.25, .94, 1]; ic.set(c, i * 3); });
    // USB tunnel
    const fr = new T3.LineBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .35 }, ADD)); for (let z = -1120; z > -1470; z -= 22) { const f = new T3.LineSegments(new T3.EdgesGeometry(new T3.PlaneGeometry(80, 50)), fr); f.position.z = z; n.add(f); }
    const strip = new T3.MeshBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .8, toneMapped: false }, ADD)); [-38, 38].forEach(x => n.add(beam(V(x, 24, -1110), V(x, 24, -1470), .6, strip)));
    const ul = sprite([{ t: 'USB 2.0 · 480 Mb/s', f: MONO(84), c: '#41f0ff', y: 128, glow: '#41f0ff' }], 70); ul.position.set(0, 40, -1170); n.add(ul);
    // CNN layers
    S.L = []; const dummy = new T3.Object3D();
    const grid8 = (z, spc, sz, name) => { const im = new T3.InstancedMesh(new T3.BoxGeometry(sz, sz, sz * .6), new T3.MeshBasicMaterial({ toneMapped: false }), 64), P = []; for (let i = 0; i < 64; i++) { const x = (i % 8 - 3.5) * spc, y = (Math.floor(i / 8) - 3.5) * spc; const hole = Math.abs(i % 8 - 3.5) < 1 && Math.abs(Math.floor(i / 8) - 3.5) < 1; dummy.position.set(x, y, z); dummy.scale.setScalar(hole ? .0001 : 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, new T3.Color(0x0e2a4a)); P.push(V(x, y, z)); } dummy.scale.setScalar(1); n.add(im); const l = { im, P, z, w: P.map(() => Math.random()) }; S.L.push(l); label(name, z, 3.5 * spc + 22); return l; };
    const ring = (z, R, cnt, s, name) => { const im = new T3.InstancedMesh(new T3.IcosahedronGeometry(s, 1), new T3.MeshBasicMaterial({ toneMapped: false }), cnt), P = []; for (let i = 0; i < cnt; i++) { const a = i / cnt * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R; dummy.position.set(x, y, z); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, new T3.Color(0x0e2a4a)); P.push(V(x, y, z)); } n.add(im); const l = { im, P, z, w: P.map(() => Math.random()) }; S.L.push(l); label(name, z, R + 20); return l; };
    const frame = (z, name) => { const f = new T3.LineSegments(new T3.EdgesGeometry(new T3.PlaneGeometry(100, 100)), new T3.LineBasicMaterial(Object.assign({ color: 0xa07cff, opacity: .6 }, ADD))); f.position.z = z; n.add(f); label(name, z, 60, '#a07cff'); };
    const label = (t, z, y, c) => { const s = sprite([{ t, f: MONO(70), c: c || '#bfe9ff', y: 128, glow: 'rgba(65,240,255,.6)' }], 74); s.position.set(0, y, z); n.add(s); };
    S.wave = pts(512, 2.4, null, true); n.add(S.wave); label('INPUT · I/Q · 1024 × 2', -1560, 40);
    const wc = S.wave.geometry.attributes.color.array; for (let i = 0; i < 512; i++) wc.set(i < 256 ? [.25, .94, 1] : [1, .36, .84], i * 3);
    const c1 = grid8(-1660, 11, 7.5, 'Conv1D · 64 · k=7'); frame(-1715, 'BatchNorm'); const p1 = grid8(-1770, 8, 5, 'MaxPool · 2');
    const c2 = grid8(-1860, 11, 7.5, 'Conv1D · 64 · k=5'); frame(-1915, 'BatchNorm'); const p2 = grid8(-1970, 8, 5, 'MaxPool · 2');
    const gp = ring(-2060, 46, 64, 2.2, 'GAP · 16,384 → 64'), d1 = ring(-2160, 66, 128, 1.8, 'Dense · 128');
    // sparse connections
    const conn = (A, B, k) => { const pos = []; for (let i = 0; i < k; i++) { const a = A.P[(Math.random() * A.P.length) | 0], b = B.P[(Math.random() * B.P.length) | 0]; pos.push(a.x, a.y, a.z, b.x, b.y, b.z); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); const l = new T3.LineSegments(g, new T3.LineBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .06 }, ADD))); n.add(l); return l; };
    S.conns = [[conn(c1, p1, 160), -1715], [conn(p1, c2, 200), -1815], [conn(c2, p2, 160), -1915], [conn(p2, gp, 220), -2015], [conn(gp, d1, 260), -2110]];
    // softmax bars
    S.bars = D.CLASSES.map((c, k) => { const g = new T3.BoxGeometry(9, 1, 6); g.translate(0, .5, 0); const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: k === 6 ? 0x3dffa6 : 0x2a6f9a, toneMapped: false })); m.position.set((k - 3.5) * 16, -30, -2290); n.add(m); const l = sprite([{ t: c, f: MONO(80), c: k === 6 ? '#3dffa6' : '#93a7cb', y: 128 }], 26); l.position.set((k - 3.5) * 16, -38, -2290); n.add(l); return m; });
    const ol = sprite([{ t: 'SOFTMAX · 8 CLASSES', f: MONO(70), c: '#bfe9ff', y: 128 }], 74); ol.position.set(0, -52, -2290); n.add(ol);
    S.win = glow(0x3dffa6, 1); S.win.position.set(2 * 16 + 8, 40, -2288); n.add(S.win);
  },
  open(ui) {
    ui.innerHTML = '<div class="jf" id="jfW"></div><div class="jf green" id="jfG"></div><div class="jf black" id="jfB"></div><div class="xtag ltr">ONE-SHOT · SIGNAL JOURNEY</div>';
    this.f = { w: $('#jfW', ui), g: $('#jfG', ui), b: $('#jfB', ui) }; this.fc = 0;
    this.cues = [[0, 'braam'], [2.2, 'rise'], [2.5, 'whoosh'], [8.25, 'warp'], [11.9, 'whoosh'], [13.3, 'hit'], [15.2, 'whoosh'], [16.4, 'servo'], [18.6, 'whoosh'], [19.8, 'rise'], [22.9, 'hit'], [24.3, 'hit'], [25.7, 'hit'], [27.1, 'hit'], [28.6, 'braam'], [28.6, 'impact'], [31.3, 'drop']];
  },
  tick(lt) {
    const S = this, cam = S.cam, r = X.gl(), t = lt;
    X.cue(this, lt, this.cues); X.caps(CAPS, lt);
    if (lt < 8.6) {
      const k = keys(KO, lt); cam.position.set(k[0], k[1], k[2]); cam.lookAt(k[3], k[4], k[5]);
      S.beacon.material.opacity = (t % 1.2) < .5 ? 1 : .08;
      S.rings.forEach((rg, i) => { const ph = (t * .45 + i / 5) % 1, s = 10 + ph * 950; rg.scale.set(s, s, 1); rg.material.opacity = (1 - ph) * .45; });
      const A = S.A, B = S.tip, P = S.rib.geometry.attributes.position.array, C = S.rib.geometry.attributes.color.array, N = 1400, dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, L = Math.hypot(dx, dy, dz), u = sm((t - 2.2) / 6.4);
      const at = s => { const ph = s * L / 38 * Math.PI * 2 - t * 9, amp = 9 * Math.sqrt(Math.max(0, Math.sin(Math.PI * s))) + .5; return [A.x + dx * s + Math.cos(ph) * amp * .5, A.y + dy * s + Math.sin(ph) * amp - Math.sin(Math.PI * s) * 30, A.z + dz * s]; };
      for (let i = 0; i < N; i++) { const s = i / (N - 1), p = at(s), e = Math.exp(-Math.pow((s - u) * 22, 2)); P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; C[i * 3] = .14 + e; C[i * 3 + 1] = .5 + e * .6; C[i * 3 + 2] = .8 + e * .3; }
      S.rib.geometry.attributes.position.needsUpdate = true; S.rib.geometry.attributes.color.needsUpdate = true;
      const pp = at(u); S.pk.position.set(pp[0], pp[1], pp[2]); S.pk.material.opacity = t > 2.2 ? 1 : 0;
      if ((S.fc++ & 1) === 0) { const g = S.scrG; g.drawImage(S.scr, 0, 0, 160, 99, 0, 1, 160, 99); for (let x = 0; x < 160; x++) { const v = .15 + Math.random() * .15 + .8 * Math.exp(-Math.pow((x - 80) / 6, 2)), c = X.cmap(v); g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(x, 0, 1, 1); } S.scrT.needsUpdate = true; }
      S.f.w.style.opacity = sm((lt - 8.15) / .45);
      r.render(S.out, cam);
    } else {
      const k = keys(KI, lt); cam.position.set(k[0], k[1], k[2]); cam.lookAt(k[3], k[4], k[5]);
      S.f.w.style.opacity = 1 - sm((lt - 8.6) / .7);
      // ribbon RF → IF
      const P = S.rin.geometry.attributes.position.array, C = S.rin.geometry.attributes.color.array;
      for (let i = 0; i < S.NI; i++) { const z = S.zi[i], ph = S.ph[i] - t * 10, rf = z > -520, amp = rf ? 9 : 13; P[i * 3] = Math.cos(ph) * amp * .45; P[i * 3 + 1] = Math.sin(ph) * amp; P[i * 3 + 2] = z; const fade = z < -860 ? clamp((z + 1000) / 140, 0, 1) : 1; C[i * 3] = (rf ? .3 : .55) * fade; C[i * 3 + 1] = (rf ? .95 : .8) * fade; C[i * 3 + 2] = 1 * fade; }
      S.rin.geometry.attributes.position.needsUpdate = true; S.rin.geometry.attributes.color.needsUpdate = true;
      const LP = S.lo.geometry.attributes.position.array; for (let i = 0; i < 320; i++) { const s = i / 319, x = 170 * (1 - s), ph = x / 6 - t * 8; LP[i * 3] = x; LP[i * 3 + 1] = Math.sin(ph) * 7 * (1 - s * .5) - 8 * (1 - s); LP[i * 3 + 2] = -520 + Math.cos(ph) * 3; } S.lo.geometry.attributes.position.needsUpdate = true;
      const mp = .7 + .3 * Math.sin(t * 9); S.mix.scale.set(34 * mp, 34 * mp, 1);
      // ADC sampling
      const DP = S.sdots.geometry.attributes.position.array;
      for (let j = 0; j < S.NS; j++) { const z = -860 - j * 9.2, ph = (S.ph[0] + 0) + 0, i = clamp(Math.round((80 - z) / (1080 / S.NI)), 0, S.NI - 1), y = Math.sin(S.ph[i] - t * 10) * 13, q = Math.round(y / 13 * 3.5) / 3.5 * 13; S.du.position.set(0, q / 2, z); S.du.scale.set(1, Math.max(.01, Math.abs(q)), 1); S.du.updateMatrix(); S.stems.setMatrixAt(j, S.du.matrix); DP[j * 3] = 0; DP[j * 3 + 1] = q; DP[j * 3 + 2] = z; }
      S.stems.instanceMatrix.needsUpdate = true; S.sdots.geometry.attributes.position.needsUpdate = true;
      const QP = S.iq.geometry.attributes.position.array; S.iqb.forEach((b, i) => { QP[i * 3] = b[2] ? 16 : -16; QP[i * 3 + 1] = b[1] * 12; QP[i * 3 + 2] = -1060 - ((b[0] * 440 + t * 160) % 440); }); S.iq.geometry.attributes.position.needsUpdate = true;
      // input waveform
      const WP = S.wave.geometry.attributes.position.array; for (let i = 0; i < 512; i++) { const q = i >= 256, s = (i % 256) / 255, x = -80 + s * 160, ph = s * 26 - t * 6; WP[i * 3] = x; WP[i * 3 + 1] = (q ? -14 : 14) + (q ? Math.sin(ph) : Math.cos(ph)) * 9; WP[i * 3 + 2] = -1560; } S.wave.geometry.attributes.position.needsUpdate = true;
      // layer activations ride with the camera
      const cz = cam.position.z, col = new T3.Color();
      S.L.forEach(l => { const d = cz - l.z; if (d > 420 || d < -260) return; const a = Math.exp(-Math.pow((d - 50) / 55, 2)) + (d < 50 ? .28 : 0); l.w.forEach((w, i) => { const v = clamp(w * a * 1.15, 0, 1) * .85; col.setRGB(.05 + v * v * 1.1, .16 + v * .95, .3 + v * .75 - v * v * .3); l.im.setColorAt(i, col); }); l.im.instanceColor.needsUpdate = true; });
      S.conns.forEach(([ln, z]) => { const d = cz - z; ln.material.opacity = .04 + .22 * Math.exp(-Math.pow((d - 40) / 70, 2)) + (d < 0 ? .05 : 0); });
      const g = sm((lt - 28.4) / 1.2); S.bars.forEach((b, k) => { b.scale.y = 3 + PROBS[k] * 46 * g; });
      const wg = sm((lt - 29.2) / .6) * (.85 + .15 * Math.sin(t * 6)); S.win.scale.set(40 * wg + .01, 40 * wg + .01, 1);
      S.f.g.style.opacity = sm((lt - 31.2) / .8) * .55; S.f.b.style.opacity = sm((lt - 32.6) / .8);
      r.render(S.inn, cam);
    }
  },
  skip() { return false; }
};
X.register('journey', J);

/* =====================================================================
   2) SPECTRUM CITY — every emitter around the device, live-ish
   ===================================================================== */
const riverX = z => -120 + 190 * Math.sin(z / 1400) + 60 * Math.sin(z / 530);
const fspl = (km, mhz) => 20 * Math.log10(Math.max(km, .01)) + 20 * Math.log10(mhz) + 32.44;
const KIND = { FM: ['#ffbe55', 0xffbe55, 'FM'], GSM: ['#41f0ff', 0x41f0ff, 'GMSK'], ADSB: ['#ff5bd6', 0xff5bd6, 'PPM'], SAT: ['#a07cff', 0xa07cff, 'OQPSK'], INT: ['#ff4d5e', 0xff4d5e, 'NOISE'] };
const KIND_AR = { FM: 'إذاعة FM', GSM: 'GSM900', ADSB: 'طيارة ADS-B', SAT: 'قمر صناعي', INT: 'تداخل' };
function emitters() {
  const E = [
    { id: 'fm1', k: 'FM', name: 'محطة إذاعة FM', f: 95.0, mod: 'FM (WBFM)', out: 'FM', conf: .99, ptx: 77, pos: V(-2300, 0, -1700), hgt: 420 },
    { id: 'fm2', k: 'FM', name: 'محطة إذاعة FM', f: 104.2, mod: 'FM (WBFM)', out: 'FM', conf: .98, ptx: 74, pos: V(-500, 0, 3000), hgt: 380 }];
  [[-1250, -300, 935.2], [-650, 900, 937.6], [-1750, 700, 940.4], [900, -1300, 945.0], [2400, 1400, 951.8]].forEach((p, i) => E.push({ id: 'gsm' + i, k: 'GSM', name: 'برج GSM900', f: p[2], mod: 'GMSK', out: 'GMSK', conf: .95 + Math.random() * .04, ptx: 58, pos: V(p[0], 0, p[1]), hgt: 170 }));
  [[0, 0, 2600, 950, .05], [-1500, 800, 1700, 700, -.07], [1200, -900, 2100, 820, .06]].forEach((p, i) => E.push({ id: 'ads' + i, k: 'ADSB', plane: 1, name: 'طيارة (ADS-B)', f: 1090, mod: 'PPM (Mode-S)', out: 'UNKNOWN', conf: .41, rule: 'Band plan: 1090 MHz = ADS-B', ptx: 54, path: p, a0: Math.random() * 6.28, pos: V(0, 0, 0), hgt: 0 }));
  E.push({ id: 'sat', k: 'SAT', sat: 1, name: 'القمر Meteor-M2', f: 137.9, mod: 'QPSK/OQPSK (LRPT)', out: 'OQPSK', conf: .62, note: 'ثقة واطية: محتاج v4', ptx: 37, km: 850, pos: V(0, 2600, 0), hgt: 0 });
  E.push({ id: 'int', k: 'INT', name: 'مصدر تداخل مجهول', f: 948.6, mod: '؟', out: 'ANOMALY', conf: .81, rule: 'Isolation Forest score 0.81', ptx: 30, pos: V(700, 0, 1750), hgt: 90 });
  return E;
}
const CITY = {
  kind: 'lab', gl: true, intensity: .4, title: 'Spectrum City',
  build() {
    const S = this, sc = S.sc = new T3.Scene(); sc.background = new T3.Color(0x020510); sc.fog = new T3.FogExp2(0x020510, .00016); lights(sc, .8);
    S.cam = new T3.PerspectiveCamera(50, innerWidth / innerHeight, 2, 30000);
    const gnd = new T3.Mesh(new T3.PlaneGeometry(10000, 10000), new T3.MeshStandardMaterial({ color: 0x050b18, roughness: 1 })); gnd.rotation.x = -Math.PI / 2; sc.add(gnd);
    const grid = new T3.GridHelper(10000, 100, 0x173459, 0x0b1830); grid.material.transparent = true; grid.material.opacity = .45; grid.position.y = .5; sc.add(grid);
    // the Nile
    const seg = 140, pos = [], idx = []; for (let i = 0; i <= seg; i++) { const z = -5000 + i * 10000 / seg, x = riverX(z), w = 85 + 15 * Math.sin(i * .7); pos.push(x - w, 1, z, x + w, 1, z); if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const rg = new T3.BufferGeometry(); rg.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals();
    sc.add(new T3.Mesh(rg, new T3.MeshBasicMaterial({ color: 0x0b3d6e, transparent: true, opacity: .9, side: T3.DoubleSide })));
    const rl = sprite([{ t: 'النيل · NILE', f: ARF(90), c: '#6fb8ff', y: 128 }], 520); rl.position.set(riverX(-2600), 80, -2600); sc.add(rl);
    const cl = sprite([{ t: 'بني سويف', f: ARF(110), c: '#93a7cb', y: 128 }], 640); cl.position.set(-1300, 420, -2300); sc.add(cl);
    // buildings
    const N = 1500, im = new T3.InstancedMesh((() => { const g = new T3.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); return g; })(), new T3.MeshStandardMaterial({ color: 0xffffff, roughness: .85, metalness: .15 }), N), du = new T3.Object3D(), col = new T3.Color(), win = [];
    let k = 0, guard = 0; while (k < N && guard++ < 60000) { const x = (Math.random() - .5) * 8000, z = (Math.random() - .5) * 8000, rx = riverX(z); let p = 0; if (x < rx - 130) p = Math.exp(-Math.hypot(x + 1100, z) / 1500); else if (x > rx + 130) p = .75 * Math.exp(-Math.hypot(x - 1700, z - 500) / 1300); if (Math.random() > p) continue; if (Math.hypot(x - 1500, z - 500) < 140) continue;
      const hgt = 10 + Math.pow(Math.random(), 3) * 110, w = 14 + Math.random() * 26, d = 14 + Math.random() * 26; du.position.set(x, 0, z); du.scale.set(w, hgt, d); du.rotation.y = (Math.random() < .5 ? 0 : .1); du.updateMatrix(); im.setMatrixAt(k, du.matrix); col.setHSL(.6 + Math.random() * .04, .35, .09 + Math.random() * .08); im.setColorAt(k, col); win.push(x + (Math.random() - .5) * w * .6, hgt + 1.5, z + (Math.random() - .5) * d * .6); k++; }
    im.count = k; sc.add(im);
    const wp = pts(win.length / 3, 7, 0xffc870); wp.geometry.attributes.position.array.set(win); wp.material.opacity = .75; sc.add(wp);
    // our device (edge node)
    S.dev = V(1500, 0, 500);
    const ped = new T3.Mesh(new T3.CylinderGeometry(46, 52, 16, 6), new T3.MeshStandardMaterial({ color: 0x0e2238, emissive: 0x0a4a66, metalness: .5, roughness: .4 })); ped.position.copy(S.dev).setY(8); sc.add(ped);
    const core = glow(0x9ff8ff, 120); core.position.copy(S.dev).setY(40); sc.add(core); S.core = core;
    sc.add(beam(S.dev.clone().setY(16), S.dev.clone().setY(520), 3, new T3.MeshBasicMaterial(Object.assign({ color: 0x9ff8ff, opacity: .45, toneMapped: false }, ADD)), 8));
    const dl = sprite([{ t: 'جهازنا · EDGE NODE', f: ARF(96), c: '#41f0ff', y: 128, glow: '#41f0ff' }], 440); dl.position.copy(S.dev).setY(600); sc.add(dl);
    const det = new T3.Mesh(new T3.RingGeometry(3290, 3300, 160), new T3.MeshBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .25, side: T3.DoubleSide, toneMapped: false }, ADD))); det.rotation.x = -Math.PI / 2; det.position.copy(S.dev).setY(3); sc.add(det);
    S.sweep = new T3.Mesh(new T3.CircleGeometry(3300, 64, 0, .45), new T3.MeshBasicMaterial(Object.assign({ color: 0x41f0ff, opacity: .07, side: T3.DoubleSide, toneMapped: false }, ADD))); S.sweep.rotation.x = -Math.PI / 2; S.sweep.position.copy(S.dev).setY(4); sc.add(S.sweep);
    // emitters
    S.E = emitters(); S.picks = [];
    const mast = new T3.MeshStandardMaterial({ color: 0x9fb4d6, metalness: .6, roughness: .4, emissive: 0x0b1a33 });
    S.E.forEach(e => {
      const [hex, num] = KIND[e.k], g = new T3.Group(); sc.add(g); e.g = g;
      if (e.plane) { const b = new T3.Group(), wm = new T3.MeshStandardMaterial({ color: 0xe8eef8, emissive: 0x223344, metalness: .4, roughness: .4 }); const f = new T3.Mesh(new T3.CylinderGeometry(5, 4, 70, 10), wm); f.rotation.x = Math.PI / 2; b.add(f); b.add(new T3.Mesh(new T3.BoxGeometry(86, 2, 14), wm)); const tl = new T3.Mesh(new T3.BoxGeometry(28, 2, 8), wm); tl.position.z = -30; b.add(tl); const fin = new T3.Mesh(new T3.BoxGeometry(2, 14, 10), wm); fin.position.set(0, 7, -30); b.add(fin); b.add(glow(num, 90)); g.add(b); e.body = b; e.trail = []; const tg = new T3.BufferGeometry(); tg.setAttribute('position', new T3.BufferAttribute(new Float32Array(60 * 3), 3)); e.tl = new T3.Line(tg, new T3.LineBasicMaterial(Object.assign({ color: num, opacity: .5 }, ADD))); e.tl.frustumCulled = false; sc.add(e.tl); }
      else if (e.sat) { const b = new T3.Group(), m = new T3.MeshStandardMaterial({ color: 0xd8dce6, metalness: .8, roughness: .3 }); b.add(new T3.Mesh(new T3.BoxGeometry(30, 30, 50), m)); const pm = new T3.MeshStandardMaterial({ color: 0x1a3a8a, emissive: 0x0a1a44, metalness: .3, roughness: .5 }); [-1, 1].forEach(s => { const p = new T3.Mesh(new T3.BoxGeometry(110, 2, 40), pm); p.position.x = s * 75; b.add(p); }); b.add(glow(num, 160)); g.add(b); e.body = b; }
      else { const tw = e.k === 'INT' ? new T3.Mesh(new T3.ConeGeometry(10, e.hgt, 6), new T3.MeshStandardMaterial({ color: 0x552028, emissive: 0x440a12 })) : tower(mast, e.hgt, e.k === 'FM' ? 22 : 13); if (e.k === 'INT') tw.position.y = e.hgt / 2; g.add(tw); g.position.copy(e.pos);
        const bm = beam(V(0, 0, 0), V(0, 900, 0), e.k === 'FM' ? 9 : 6, new T3.MeshBasicMaterial(Object.assign({ color: num, opacity: .22, toneMapped: false }, ADD)), 8); g.add(bm); e.beam = bm;
        const rr = new T3.Mesh(new T3.RingGeometry(.95, 1, 96), new T3.MeshBasicMaterial(Object.assign({ color: num, opacity: 0, side: T3.DoubleSide, toneMapped: false }, ADD))); rr.rotation.x = -Math.PI / 2; rr.position.y = 4; g.add(rr); e.ring = rr; const tg = glow(num, 70); tg.position.y = e.hgt; g.add(tg); }
      const lb = sprite([{ t: e.name, f: ARF(86), c: hex, y: 92 }, { t: e.f.toFixed(1) + ' MHz', f: MONO(70, 600), c: '#eaf3ff', y: 190 }], 330); lb.position.y = (e.plane || e.sat) ? 110 : e.hgt + 160; g.add(lb);
      const pk = new T3.Mesh(new T3.SphereGeometry(e.sat ? 260 : 150, 10, 8), new T3.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); pk.position.y = (e.plane || e.sat) ? 0 : e.hgt / 2; pk.userData.e = e; g.add(pk); S.picks.push(pk);
      const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.BufferAttribute(new Float32Array(64 * 3), 3)); e.link = new T3.Line(lg, new T3.LineBasicMaterial(Object.assign({ color: num, opacity: 0 }, ADD))); e.link.frustumCulled = false; sc.add(e.link);
      e.pkt = glow(num, 60); e.pkt.material.opacity = 0; sc.add(e.pkt); e.ph = Math.random(); e.det = -99;
    });
    S.ray = new T3.Raycaster();
  },
  open(ui) {
    const S = this;
    ui.innerHTML = `<div class="ct-side pe"><div class="xk ltr">SPECTRUM CITY · SIMULATED</div><h2>Spectrum City</h2><p class="ct-sub">تمثيل توضيحي لمدينة حوالين الجهاز. المواقع والإشارات محاكاة، لكن الحسابات (FSPL والـ band plan) حقيقية.</p>
      <div class="ct-leg">${Object.keys(KIND).map(k => `<span><i style="background:${KIND[k][0]}"></i>${KIND_AR[k]}</span>`).join('')}</div>
      <div class="ct-h">اللي الجهاز اكتشفه <b class="ltr" id="ctN">0</b></div><div class="ct-list" id="ctList"></div><p class="ct-tip">اسحب عشان تلف · Scroll عشان تقرّب · اضغط على أي مصدر</p></div>
      <div class="ct-info pe" id="ctInfo" hidden></div><div class="ct-sp pe"><canvas id="ctSp" width="1200" height="120"></canvas><div class="ct-ax ltr"><span>24 MHz</span><span>100</span><span>300</span><span>1 GHz</span><span>1.766 GHz</span></div></div>`;
    S.ui = ui; S.spc = $('#ctSp', ui).getContext('2d'); S.sel = null; S.found = new Set(); S.fc = 0;
    if (!S.ctl) { S.ctl = new T3.OrbitControls(S.cam, $('#xgl')); S.ctl.enableDamping = true; S.ctl.maxPolarAngle = 1.45; S.ctl.minDistance = 300; S.ctl.maxDistance = 11000; }
    S.ctl.enabled = true; S.ctl.target.set(500, 0, 300); S.cam.position.set(5200, 3600, 6400); S.fly = { t0: nowS(), d: 3.2, fp: S.cam.position.clone(), tp: V(2900, 1700, 3700), ft: S.ctl.target.clone(), tt: V(500, 0, 300) };
    S.E.forEach(e => { e.det = -99; });
    S.down = null; const cv = $('#xgl');
    S.pd = e => { S.down = [e.clientX, e.clientY]; }; S.pu = e => { if (!S.down || Math.hypot(e.clientX - S.down[0], e.clientY - S.down[1]) > 6) return; const m = new T3.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); S.ray.setFromCamera(m, S.cam); const hit = S.ray.intersectObjects(S.picks, false)[0]; if (hit) S.select(hit.object.userData.e); };
    cv.addEventListener('pointerdown', S.pd); cv.addEventListener('pointerup', S.pu);
  },
  close() { if (this.ctl) this.ctl.enabled = false; const cv = $('#xgl'); cv.removeEventListener('pointerdown', this.pd); cv.removeEventListener('pointerup', this.pu); },
  wpos(e) { return e.plane || e.sat ? e.g.position : e.pos.clone().setY(e.hgt); },
  rx(e) { const km = e.km || this.wpos(e).distanceTo(this.dev) * .002; return { km, p: e.ptx - fspl(km, e.f) }; },
  outTxt(e) { return e.out === 'UNKNOWN' ? `UNKNOWN (${Math.round(e.conf * 100)}%) → ${e.rule}` : e.out === 'ANOMALY' ? `ANOMALY · ${e.rule}` : `${e.out} · ${(e.conf * 100).toFixed(1)}%${e.note ? ' · ' + e.note : ''}`; },
  select(e) {
    const S = this; S.sel = e; AU.sfx('click'); const r = S.rx(e), I = $('#ctInfo', S.ui); I.hidden = false;
    I.innerHTML = `<button class="xb xl-x" aria-label="إغلاق">✕</button><div class="xk ltr" style="color:${KIND[e.k][0]}">${e.k} · ${e.f.toFixed(1)} MHz</div><h3>${esc(e.name)}</h3>
      <div class="ct-kv"><span>الـ Modulation الحقيقي</span><b class="ltr">${esc(e.mod)}</b><span>قرار الجهاز</span><b class="ltr ${e.out === 'UNKNOWN' || e.out === 'ANOMALY' ? 'warn' : 'ok'}">${esc(S.outTxt(e))}</b><span>المسافة</span><b class="ltr">${r.km.toFixed(2)} km</b><span>القدرة عند الجهاز</span><b class="ltr">${r.p.toFixed(1)} dBm</b></div>
      <div class="ct-act"><button class="xb big" id="ctSnd">🔊 اسمعها</button><button class="xb" id="ctGo">ركّز الكاميرا</button></div>`;
    $('.xl-x', I).onclick = () => { I.hidden = true; S.sel = null; }; $('#ctSnd', I).onclick = () => X.sonify && X.sonify(KIND[e.k][2]);
    $('#ctGo', I).onclick = () => { const p = S.wpos(e); S.fly = { t0: nowS(), d: 1.4, fp: S.cam.position.clone(), tp: p.clone().add(V(700, 520, 900)), ft: S.ctl.target.clone(), tt: p.clone() }; };
  },
  tick(lt, dt, t) {
    const S = this;
    if (S.fly) { const u = sm((nowS() - S.fly.t0) / S.fly.d); S.cam.position.lerpVectors(S.fly.fp, S.fly.tp, u); S.ctl.target.lerpVectors(S.fly.ft, S.fly.tt, u); if (u >= 1) S.fly = null; }
    S.ctl.update();
    const sw = (t * .55) % (Math.PI * 2); S.sweep.rotation.z = sw; S.core.material.opacity = .75 + .25 * Math.sin(t * 3);
    S.E.forEach(e => {
      if (e.plane) { const [cx, cz, R, alt, w] = e.path, a = e.a0 + t * w; e.g.position.set(cx + Math.cos(a) * R, alt, cz + Math.sin(a) * R); const nx = cx + Math.cos(a + w * .2) * R, nz = cz + Math.sin(a + w * .2) * R; e.body.lookAt(nx, alt, nz); e.trail.unshift(e.g.position.clone()); if (e.trail.length > 60) e.trail.pop(); const tp = e.tl.geometry.attributes.position.array; e.trail.forEach((p, i) => tp.set([p.x, p.y, p.z], i * 3)); e.tl.geometry.setDrawRange(0, e.trail.length); e.tl.geometry.attributes.position.needsUpdate = true; }
      else if (e.sat) { const u = ((t / 80) + .25) % 1; e.g.position.set(-5200 + u * 10400, 2600, -2600 + u * 5200); e.body.rotation.y = t * .2; }
      else { const ph = (t * .5 + e.ph) % 1, s = 40 + ph * 520; e.ring.scale.set(s, s, 1); e.ring.material.opacity = (1 - ph) * .5; }
      const wp = S.wpos(e), dx = wp.x - S.dev.x, dz = wp.z - S.dev.z; let bear = Math.atan2(-dz, dx); if (bear < 0) bear += Math.PI * 2; const diff = (sw + .45 - bear + Math.PI * 4) % (Math.PI * 2);
      if (diff < .06 && t - e.det > 1) { e.det = t; if (!S.found.has(e.id)) { S.found.add(e.id); S.list(); } }
      const on = e.det > 0, A = wp, B = S.dev.clone().setY(60), M = A.clone().lerp(B, .5); M.y += 500 + A.distanceTo(B) * .12; const cv = new T3.QuadraticBezierCurve3(A, M, B);
      if (on) { const lp = e.link.geometry.attributes.position.array; for (let i = 0; i < 64; i++) { const p = cv.getPoint(i / 63); lp[i * 3] = p.x; lp[i * 3 + 1] = p.y; lp[i * 3 + 2] = p.z; } e.link.geometry.attributes.position.needsUpdate = true; e.link.material.opacity = .14 + .5 * Math.exp(-(t - e.det) * 1.6) + (S.sel === e ? .3 : 0); const u = (t * .45 + e.ph) % 1; e.pkt.position.copy(cv.getPoint(u)); e.pkt.material.opacity = .9; }
    });
    if ((S.fc++ % 3) === 0) S.spec(t);
    X.gl().render(S.sc, S.cam);
  },
  list() { const S = this, L = $('#ctList', S.ui); if (!L) return; $('#ctN', S.ui).textContent = S.found.size; L.innerHTML = S.E.filter(e => S.found.has(e.id)).map(e => { const r = S.rx(e); return `<button data-id="${e.id}"><i style="background:${KIND[e.k][0]}"></i><span>${esc(e.name)}<small class="ltr">${e.f.toFixed(1)} MHz · ${r.p.toFixed(0)} dBm</small></span><b class="ltr ${e.out === 'UNKNOWN' || e.out === 'ANOMALY' ? 'warn' : ''}">${e.out}</b></button>`; }).join(''); $$('button', L).forEach(b => b.onclick = () => S.select(S.E.find(e => e.id === b.dataset.id))); },
  spec(t) {
    const S = this, g = S.spc, W = 1200, H = 120, lo = Math.log10(24), hi = Math.log10(1766), xf = f => (Math.log10(f) - lo) / (hi - lo) * W, yp = p => H - clamp((p + 120) / 120, 0, 1) * (H - 8);
    g.fillStyle = 'rgba(3,7,18,1)'; g.fillRect(0, 0, W, H); g.beginPath(); g.moveTo(0, H); for (let x = 0; x < W; x += 3) g.lineTo(x, yp(-112 + Math.random() * 5)); g.lineTo(W, H); g.fillStyle = 'rgba(65,240,255,.08)'; g.fill();
    S.E.forEach(e => { if (!S.found.has(e.id)) return; const r = S.rx(e), x = xf(e.f), y = yp(r.p + (Math.random() - .5) * 2); g.strokeStyle = KIND[e.k][0]; g.lineWidth = S.sel === e ? 3 : 1.6; g.shadowColor = KIND[e.k][0]; g.shadowBlur = 8; g.beginPath(); g.moveTo(x, H); g.lineTo(x, y); g.stroke(); g.shadowBlur = 0; });
    const cx = ((t * .08) % 1) * W; g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(cx, 0, 1.5, H);
  }
};
X.register('city', CITY);

/* =====================================================================
   3) FINALE — gold burst · credits roll · QR hold
   ===================================================================== */
function credits(T) {
  const P = (a, b) => `<div class="fn-p"><b>${esc(a)}</b>${b ? `<small>${esc(b)}</small>` : ''}</div>`;
  return `<div class="fn-k ltr">AI-DRIVEN SMART WIRELESS NETWORK ANALYZER</div><p class="fn-sub ltr">Signal Classification and Interference Detection using SDR</p>
  <h3>فكرة وتنفيذ</h3>${T.members.map(m => P(m.n, m.r)).join('')}<h3>إشراف</h3>${T.sup.map(s => P(s.n, s.r)).join('')}<h3>الجهة</h3>${P(T.org)}
  <h3>الهاردوير</h3><div class="fn-t ltr">RTL-SDR Blog V3 · Raspberry Pi 4 (8 GB) · 7" Touch Display · PETG Enclosure</div>
  <h3>الذكاء الاصطناعي</h3><div class="fn-t ltr">1D-CNN v3 · 31,368 params · TensorFlow / Keras → TFLite · RadioML 2018.01A (DeepSig)</div>
  <h3>البرمجيات</h3><div class="fn-t ltr">Python · NumPy · pyrtlsdr · PyQt6 · pyqtgraph · Isolation Forest</div>
  <h3>العرض</h3><div class="fn-t ltr">three.js · Web Audio · Microsoft Shakir Neural (ar-EG)</div><div class="fn-big">شكراً</div>`;
}
function qrSvg(url) { try { if (typeof window.qrcode !== 'function' || !url) return ''; const q = window.qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag(6, 2); } catch (e) { return ''; } }
X.register('finale', {
  kind: 'cine', gl: true, dur: 24, hold: true, intensity: 1, title: 'الختام',
  build() {
    const S = this; S.sc = new T3.Scene(); S.sc.background = new T3.Color(0x010207); S.cam = new T3.PerspectiveCamera(55, innerWidth / innerHeight, 1, 6000);
    const N = 26000, dir = new Float32Array(N * 3), gal = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      let x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, z = Math.random() * 2 - 1; const l = Math.hypot(x, y, z) || 1, sp = (60 + Math.random() * 240) * Math.pow(Math.random(), .4); dir.set([x / l * sp, y / l * sp * .7, z / l * sp], i * 3);
      const arm = i % 3, r = 18 + Math.pow(Math.random(), .7) * 280, th = r * .019 + arm * 2.094 + (Math.random() - .5) * .55; gal.set([r * Math.cos(th), (Math.random() - .5) * (8 + 46 * Math.exp(-r / 60)), r * Math.sin(th)], i * 3); seed[i] = Math.random();
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(dir, 3)); g.setAttribute('aGal', new T3.BufferAttribute(gal, 3)); g.setAttribute('aSeed', new T3.BufferAttribute(seed, 1));
    S.mat = new T3.ShaderMaterial({ uniforms: { uT: { value: 0 }, uS: { value: 0 }, uPR: { value: 1 } }, transparent: true, depthWrite: false, blending: T3.AdditiveBlending,
      vertexShader: `attribute vec3 aGal; attribute float aSeed; uniform float uT, uS, uPR; varying float vA; varying vec3 vC;
        void main(){ float e = 1.0 - exp(-uT * 1.7); vec3 b = position * e; float a = uT * 0.09; float c = cos(a), s = sin(a);
          vec3 gp = vec3(c * aGal.x - s * aGal.z, aGal.y, s * aGal.x + c * aGal.z); vec3 p = mix(b, gp, uS);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float tw = 0.6 + 0.4 * sin(uT * 3.0 + aSeed * 60.0);
          gl_PointSize = (1.2 + aSeed * 2.4) * tw * uPR * 260.0 / -mv.z; vA = tw; vC = mix(vec3(1.0, 0.72, 0.3), vec3(1.0, 0.95, 0.82), aSeed); if (aSeed > 0.94) vC = vec3(0.45, 0.95, 1.0); }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC * a * vA, a * vA); }` });
    const P = new T3.Points(g, S.mat); P.frustumCulled = false; S.sc.add(P);
    S.ring = new T3.Mesh(new T3.RingGeometry(.92, 1, 160), new T3.MeshBasicMaterial(Object.assign({ color: 0xffc870, side: T3.DoubleSide, toneMapped: false }, ADD))); S.ring.rotation.x = -Math.PI / 2.3; S.sc.add(S.ring);
    S.core = glow(0xffd58a, 120); S.sc.add(S.core);
  },
  open(ui) {
    const T = X.team(); if (!T.url && /^https?:/.test(location.protocol) && !/^(127\.0\.0\.1|localhost)(:|$)/.test(location.host)) T.url = location.origin + location.pathname; const qr = qrSvg(T.url); this.mat.uniforms.uPR.value = X.gl().getPixelRatio();
    ui.innerHTML = `<div class="fn-t1" id="fnT1"><span>من طيف مش شايفينه…</span><b>لذكاء تقدر تمسكه في إيدك</b></div><div class="fn-roll" id="fnRoll"><div class="fn-in">${credits(T)}</div></div>
      <div class="fn-end pe" id="fnEnd"><div class="fn-qr">${qr || ''}</div><div class="fn-ec"><div class="xk ltr">THANK YOU</div><h2>شكراً لحضراتكم</h2><p>امسح الكود وشوف المشروع كامل: العرض، والمعمل 3D، والـ Dashboard.</p>${T.url ? `<div class="fn-url ltr">${esc(T.url)}</div>` : ''}
      <div class="fn-btns"><button class="xb big" id="fnQA">أسئلة اللجنة</button><button class="xb" id="fnAsk">اسأل الجهاز</button><button class="xb" id="fnX">كل التجارب</button></div></div></div>`;
    this.el = { t1: $('#fnT1', ui), roll: $('#fnRoll', ui), inn: $('.fn-in', ui), end: $('#fnEnd', ui) };
    $('#fnQA', ui).onclick = () => X.open('qa'); $('#fnAsk', ui).onclick = () => X.open('ask'); $('#fnX', ui).onclick = () => X.launcher();
    this.cues = [[0, 'drop'], [0, 'impact'], [.05, 'braam'], [3.8, 'rise'], [20.6, 'hit']];
  },
  tick(lt, dt, t) {
    const S = this; X.cue(this, lt, this.cues);
    S.mat.uniforms.uT.value = lt; S.mat.uniforms.uS.value = sm((lt - 2.2) / 6.5);
    const rs = 4 + lt * 520; S.ring.scale.set(rs, rs, 1); S.ring.material.opacity = Math.max(0, 1 - lt / 1.4);
    const cg = 120 * (1.4 - sm(lt / 2)) + 30 * (.8 + .2 * Math.sin(lt * 2)); S.core.scale.set(cg, cg, 1);
    const a = lt * .05, r = 300 + Math.min(lt, 24) * 6; S.cam.position.set(Math.sin(a) * r, 70 + 40 * Math.sin(lt * .12), Math.cos(a) * r); S.cam.lookAt(0, 0, 0);
    S.el.t1.classList.toggle('on', lt > .5 && lt < 4.2);
    const p = clamp((lt - 4.2) / 16.2, 0, 1), Hh = S.el.inn.offsetHeight || 1200; S.el.inn.style.transform = `translateY(${(innerHeight - p * (innerHeight + Hh)).toFixed(1)}px)`; S.el.roll.style.opacity = lt > 4 && lt < 21 ? 1 : 0;
    S.el.end.classList.toggle('on', lt >= 20.6);
    X.gl().render(S.sc, S.cam);
  },
  skip() { const lt = nowS() - this.t0; if (lt < 20.6) { this.t0 -= (20.6 - lt); return true; } return false; }
});
})();
