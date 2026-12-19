/* world.js — space environment, the D3 analyzer with a drill-down part tree, and the CNN visualizer.
   Units: millimetres. Device centre at the origin, front face toward +Z. */
window.WORLD = (function () {
'use strict';
const T3 = THREE, DEG = Math.PI / 180, V3 = (x, y, z) => new T3.Vector3(x, y, z);
if (T3.ColorManagement) T3.ColorManagement.legacyMode = false;

let renderer, scene, camera, controls, clockT = 0;
const W = { nodes: {}, state: {}, anchors: {} };

/* ---------------- helpers ---------------- */
function rrTo(p, w, h, r, cx, cy) {
  r = Math.max(0.3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01));
  const x = cx - w / 2, y = cy - h / 2;
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  p.lineTo(x + w, y + h - r); p.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  p.lineTo(x + r, y + h); p.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(x, y + r); p.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return p;
}
function plateGeo(w, h, r, depth, holes, b, cx, cy) {
  b = b == null ? 0.6 : b; cx = cx || 0; cy = cy || 0;
  const s = rrTo(new T3.Shape(), w - 2 * b, h - 2 * b, Math.max(r - b, 0.4), cx, cy);
  (holes || []).forEach(hd => {
    if (hd.c) { const p = new T3.Path(); p.absarc(hd.c[1], hd.c[2], hd.c[0] + b, 0, Math.PI * 2, true); s.holes.push(p); }
    else { const [hw, hh, hr, hx, hy] = hd.rr; s.holes.push(rrTo(new T3.Path(), hw + 2 * b, hh + 2 * b, hr + b, hx, hy)); }
  });
  const g = new T3.ExtrudeGeometry(s, { depth: Math.max(depth - 2 * b, 0.05), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 18 });
  g.translate(0, 0, b); return g;
}
function ringGeo(w, h, r, t, depth, cx, cy) {
  const s = rrTo(new T3.Shape(), w, h, r, cx, cy);
  s.holes.push(rrTo(new T3.Path(), w - 2 * t, h - 2 * t, Math.max(r - t, 0.5), cx, cy));
  return new T3.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 });
}
const mesh = (g, m) => new T3.Mesh(g, m);
function box(w, h, d, m, r) {
  const g = r ? new T3.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01)) : new T3.BoxGeometry(w, h, d);
  return mesh(g, m);
}
const cyl = (r, h, m, seg, rt) => mesh(new T3.CylinderGeometry(rt == null ? r : rt, r, h, seg || 32), m);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const cylZ = (r, h, m, s) => { const o = cyl(r, h, m, s); o.rotation.x = Math.PI / 2; return o; };
const cylX = (r, h, m, s) => { const o = cyl(r, h, m, s); o.rotation.z = Math.PI / 2; return o; };
function grp(id, parent, ...kids) { const g = new T3.Group(); g.name = id; kids.forEach(k => g.add(k)); if (parent) parent.add(g); return g; }

/* ---------------- materials ---------------- */
const std = o => new T3.MeshStandardMaterial(o), phys = o => new T3.MeshPhysicalMaterial(o);
const M = {
  shell: phys({ color: 0x1c2027, roughness: .55, metalness: .05, clearcoat: .35, clearcoatRoughness: .45, envMapIntensity: .7 }),
  shellIn: std({ color: 0x15181d, roughness: .8 }),
  pcb: std({ color: 0x0f6a35, roughness: .42, metalness: .05 }), pcbBlk: std({ color: 0x16181b, roughness: .45 }), pcbBlue: std({ color: 0x1b2f6b, roughness: .45 }),
  metal: std({ color: 0xdde1e6, roughness: .22, metalness: 1 }), alu: std({ color: 0xc2c6cc, roughness: .32, metalness: .92 }),
  gold: std({ color: 0xe0b25a, roughness: .24, metalness: 1 }), nickel: std({ color: 0xc8ccd1, roughness: .2, metalness: 1 }),
  black: std({ color: 0x131417, roughness: .5 }), hole: std({ color: 0x050506, roughness: .95 }), chip: std({ color: 0x1b1c1f, roughness: .35 }),
  ivory: std({ color: 0xe8e2d2, roughness: .5 }), usb3: std({ color: 0x1f5fd6, roughness: .5 }), rubber: std({ color: 0x0c0c0d, roughness: .95 }),
  lcdBack: std({ color: 0x9aa0a8, roughness: .42, metalness: .85 }), backlight: std({ color: 0xdfe9ff, emissive: 0x8fb4ff, emissiveIntensity: .5, roughness: .6 }),
  glassBlack: phys({ color: 0x040506, roughness: .06, clearcoat: 1, clearcoatRoughness: .03 }),
  glassClear: phys({ color: 0xffffff, roughness: .03, transparent: true, opacity: .07, clearcoat: 1, depthWrite: false }),
  touch: std({ color: 0x8fdcff, transparent: true, opacity: .14, roughness: .2, depthWrite: false, side: T3.DoubleSide }),
  cable: std({ color: 0x15161a, roughness: .62 }), coax: std({ color: 0x24272c, roughness: .5 }), brass: std({ color: 0xc9a24f, roughness: .3, metalness: 1 }),
  diffuser: std({ color: 0x41f0ff, emissive: 0x41f0ff, emissiveIntensity: 2.2, roughness: .4 }),
  red: std({ color: 0xff3b30, emissive: 0xff2a20, emissiveIntensity: 2 }), green: std({ color: 0x3ddc84, emissive: 0x2fd070, emissiveIntensity: 2 })
};

/* ---------------- decals ---------------- */
function rrCtx(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, t, x, y, size, o) {
  o = o || {}; c.font = `${o.w || 600} ${size * s}px ${o.mono ? '"JetBrains Mono",monospace' : '"Unbounded","Alexandria",sans-serif'}`;
  c.fillStyle = o.color || '#d6dce3'; c.textAlign = o.align || 'left'; c.textBaseline = 'middle'; c.fillText(t, x * s, y * s);
}
const decals = [];
function decal(w, h, draw, ppm) {
  ppm = ppm || 10; const cv = document.createElement('canvas'); cv.width = Math.min(2048, Math.round(w * ppm)); cv.height = Math.min(2048, Math.round(h * ppm));
  const tex = new T3.CanvasTexture(cv); tex.encoding = T3.sRGBEncoding; tex.anisotropy = 8;
  const mat = std({ map: tex, transparent: true, roughness: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const d = { cv, tex, draw, s: cv.width / w }; decals.push(d); paint(d);
  return mesh(new T3.PlaneGeometry(w, h), mat);
}
function paint(d) { const c = d.cv.getContext('2d'); c.clearRect(0, 0, d.cv.width, d.cv.height); d.draw(c, d.s); d.tex.needsUpdate = true; }

/* ---------------- live LCD texture (simulated feed) ---------------- */
const SC = document.createElement('canvas'); SC.width = 1024; SC.height = 600; const sg = SC.getContext('2d');
const WF = document.createElement('canvas'); WF.width = 680; WF.height = 322; const wg = WF.getContext('2d'); wg.fillStyle = '#050a12'; wg.fillRect(0, 0, 680, 322);
const screenTex = new T3.CanvasTexture(SC); screenTex.encoding = T3.sRGBEncoding; screenTex.anisotropy = 8;
const screenMat = new T3.MeshBasicMaterial({ map: screenTex, toneMapped: false });
const CL = ['BPSK', 'QPSK', 'PSK8', 'QAM16', 'QAM64', 'FM', 'GMSK', 'OQPSK'];
const SIM = { cls: 6, probs: [], anomaly: .14, hist: new Array(60).fill(.14), last: -1 };
function simAt(t) { // deterministic in t
  const slot = Math.floor(t / 4.5), cls = (slot * 5 + 6) % 8, alertOn = (t % 17) > 14.2;
  let seed = slot * 9301 + 49297; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const top = .9 + r() * .08, w = CL.map(() => r()); w[cls] = 0; const sum = w.reduce((a, b) => a + b, 0);
  const probs = w.map(x => x / sum * (1 - top)); probs[cls] = top;
  return { cls, probs, alert: alertOn };
}
W.sim = simAt;
function cmap(v) { const S = [[5, 10, 24], [22, 42, 120], [18, 140, 200], [60, 215, 210], [250, 230, 90], [250, 90, 50]]; v = Math.max(0, Math.min(1, v)) * 5; const i = Math.floor(v), f = v - i, a = S[i], b = S[Math.min(i + 1, 5)]; return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`; }
function drawScreen(t) {
  const st = simAt(t), NB = 170, row = new Float32Array(NB);
  const sigs = [[.16, .010, 44], [.37, .028, 33], [.58, .006, 52]]; if (st.alert) sigs.push([.8, .016, 34]);
  for (let i = 0; i < NB; i++) { const x = i / NB; let v = -101 + Math.random() * 4.5; sigs.forEach(s => { const fc = s[0] + .004 * Math.sin(t / 2.3 + s[0] * 9), d = (x - fc) / s[1], p = -101 + s[2] * Math.exp(-.5 * d * d) + Math.random() * 2.5; if (p > v) v = p; }); row[i] = v; }
  wg.drawImage(WF, 0, 0, 680, 320, 0, 2, 680, 320); for (let i = 0; i < NB; i++) { wg.fillStyle = cmap((row[i] + 103) / 56); wg.fillRect(i * 4, 0, 4, 2); }
  SIM.anomaly += ((st.alert ? .74 : .14 + .05 * Math.sin(t / 1.7)) - SIM.anomaly) * .25; SIM.hist.push(SIM.anomaly); SIM.hist.shift();
  const g = sg; g.fillStyle = '#060a10'; g.fillRect(0, 0, 1024, 600); g.fillStyle = '#0d141d'; g.fillRect(0, 0, 1024, 40);
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '700 17px "Unbounded",Arial'; g.fillStyle = '#41f0ff'; g.fillText('AI SPECTRUM ANALYZER', 16, 21);
  g.font = '500 12.5px "JetBrains Mono",monospace'; g.fillStyle = '#8da2b8'; g.fillText('CF 433.920 MHz  SPAN 2.4 MHz  FS 2.4 MS/s', 300, 21);
  g.textAlign = 'right'; g.fillStyle = '#ffbe55'; g.fillText('SIMULATED FEED', 906, 21); g.fillStyle = (t % 1) < .6 ? '#3ddc84' : '#1b4f34'; g.beginPath(); g.arc(928, 21, 5, 0, 7); g.fill(); g.textAlign = 'left'; g.fillStyle = '#3ddc84'; g.fillText('LIVE', 940, 21);
  const px = 16, py = 52, pw = 680, ph = 172; g.fillStyle = '#0a1119'; g.fillRect(px, py, pw, ph); g.strokeStyle = '#17222e'; g.lineWidth = 1;
  for (let k = 0; k <= 5; k++) { const y = py + Math.round(k * ph / 5) + .5; g.beginPath(); g.moveTo(px, y); g.lineTo(px + pw, y); g.stroke(); }
  for (let k = 0; k <= 8; k++) { const x = px + Math.round(k * pw / 8) + .5; g.beginPath(); g.moveTo(x, py); g.lineTo(x, py + ph); g.stroke(); }
  const yOf = v => py + Math.min(ph, Math.max(0, (-40 - v) / 70 * ph));
  g.beginPath(); for (let i = 0; i < NB; i++) { const x = px + i * 4 + 2, y = yOf(row[i]); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.lineTo(px + pw, py + ph); g.lineTo(px, py + ph); g.closePath(); const gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, 'rgba(63,224,234,.42)'); gr.addColorStop(1, 'rgba(63,224,234,0)'); g.fillStyle = gr; g.fill();
  g.beginPath(); for (let i = 0; i < NB; i++) { const x = px + i * 4 + 2, y = yOf(row[i]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = '#3fe0ea'; g.lineWidth = 1.6; g.stroke();
  g.drawImage(WF, px, 262, pw, 322); g.strokeStyle = '#1d2a38'; g.strokeRect(px + .5, 262.5, pw - 1, 321);
  const rx = 712, rw = 296; g.fillStyle = '#0a1119'; g.fillRect(rx, 52, rw, 532);
  g.font = '600 11px "JetBrains Mono"'; g.fillStyle = '#6b7d90'; g.fillText('MODULATION · 1D-CNN v3', rx + 14, 72);
  g.font = '700 46px "Unbounded",Arial'; g.fillStyle = '#f1f5f9'; g.fillText(CL[st.cls], rx + 14, 116);
  g.textAlign = 'right'; g.font = '600 16px "JetBrains Mono"'; g.fillStyle = '#41f0ff'; g.fillText((st.probs[st.cls] * 100).toFixed(1) + ' %', rx + rw - 14, 150);
  g.textAlign = 'left'; g.font = '500 11px "JetBrains Mono"';
  CL.forEach((c, i) => { const y = 176 + i * 20; g.fillStyle = i === st.cls ? '#e6edf3' : '#71849a'; g.fillText(c, rx + 14, y); g.fillStyle = '#131d28'; g.fillRect(rx + 74, y - 4, rw - 140, 8); g.fillStyle = i === st.cls ? '#41f0ff' : '#2c5a85'; g.fillRect(rx + 74, y - 4, Math.max(1, (rw - 140) * st.probs[i]), 8); });
  g.font = '600 11px "JetBrains Mono"'; g.fillStyle = '#6b7d90'; g.fillText('ANOMALY · ISOLATION FOREST', rx + 14, 356);
  g.font = '700 28px "Unbounded",Arial'; g.fillStyle = st.alert ? '#ff6b5e' : '#e6edf3'; g.fillText(SIM.anomaly.toFixed(2), rx + 14, 392);
  g.fillStyle = st.alert ? 'rgba(255,107,94,.18)' : 'rgba(61,220,132,.14)'; rrCtx(g, rx + rw - 104, 378, 90, 26, 13); g.fill(); g.fillStyle = st.alert ? '#ff6b5e' : '#3ddc84'; g.textAlign = 'center'; g.font = '700 12px "JetBrains Mono"'; g.fillText(st.alert ? 'ALERT' : 'NORMAL', rx + rw - 59, 391);
  const sx = rx + 14, sy = 414, sw = rw - 28, sh = 52; g.fillStyle = '#0d1620'; g.fillRect(sx, sy, sw, sh);
  g.beginPath(); SIM.hist.forEach((v, i) => { const x = sx + i / 59 * sw, y = sy + sh * (1 - v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = st.alert ? '#ff6b5e' : '#41f0ff'; g.lineWidth = 1.6; g.stroke();
  g.textAlign = 'left'; [['SNR', '18.4 dB'], ['RSSI', '-47 dBFS'], ['OCC', '31 %']].forEach((k, i) => { const x = rx + 14 + i * 92, y = 486; g.fillStyle = '#0f1923'; g.fillRect(x, y, 84, 60); g.font = '600 10px "JetBrains Mono"'; g.fillStyle = '#6b7d90'; g.fillText(k[0], x + 8, y + 15); g.font = '700 15px "Unbounded",Arial'; g.fillStyle = '#e6edf3'; g.fillText(k[1], x + 8, y + 40); });
  screenTex.needsUpdate = true; return st;
}
W.drawScreen = drawScreen;

/* ---------------- LED ---------------- */
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.22, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
const leds = [];
function buildLED(color, kind) {
  const g = new T3.Group(); g.add(at(cylZ(3.6, 1.4, M.black, 28), 0, 0, .7));
  const dm = std({ color, emissive: color, emissiveIntensity: 1.8, roughness: .25 });
  const dome = mesh(new T3.SphereGeometry(2.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dm); dome.rotation.x = Math.PI / 2; dome.position.z = 1.3; g.add(dome);
  const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex, color, blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: .85 }));
  sp.scale.set(18, 18, 1); sp.position.z = 3.2; g.add(sp); leds.push({ dm, sp, kind }); return g;
}

/* ---------------- parts ---------------- */
function buildLCD() {
  const g = new T3.Group();
  const glass = grp('lcd-glass', g); const fr = mesh(plateGeo(164.9, 106.96, 2.2, 1.8, [{ rr: [154.21, 85.92, .4, 0, 0] }], .3), M.glassBlack); fr.position.z = -1.8; glass.add(fr);
  const gl = mesh(new T3.PlaneGeometry(154.5, 86.2), M.glassClear); gl.position.z = -.04; gl.renderOrder = 2; glass.add(gl);
  const touch = grp('lcd-touch', g); const tp = mesh(new T3.PlaneGeometry(154.2, 85.9), M.touch); tp.position.z = -.6; touch.add(tp);
  const panel = grp('lcd-panel', g); const scr = mesh(new T3.PlaneGeometry(154.21, 85.92), screenMat); scr.position.z = -.9; panel.add(scr); panel.add(at(box(156, 88, .8, M.black), 0, 0, -1.4));
  const back = grp('lcd-back', g); back.add(at(box(158, 98, 1.6, M.backlight, .4), 0, 0, -2.8)); back.add(at(box(161, 101, 2.2, M.lcdBack, .8), 0, 0, -4.8));
  const drv = grp('lcd-drv', g); drv.add(at(box(112, 44, 1.6, M.pcbBlk, .5), 18, -20, -6.8)); drv.add(at(box(11.5, 15, 4.6, M.metal, .6), 74, -25, -9.9)); drv.add(at(box(8, 7.5, 3, M.metal, .5), 74, -6, -9.1)); drv.add(at(box(30, 14, 1.2, M.chip), 0, -18, -8.2)); drv.add(at(box(40, 12, .3, std({ color: 0xc98a2b, roughness: .5 })), -45, -40, -6.1));
  g.userData.layers = { 'lcd-glass': [glass, 24], 'lcd-touch': [touch, 16], 'lcd-panel': [panel, 8], 'lcd-back': [back, 0], 'lcd-drv': [drv, -10] };
  g.userData.anchors = { hdmi: V3(80.5, -25, -9.9) }; return g;
}
function buildPi() {
  const g = new T3.Group(), P = (x, y) => [x - 42.5, y - 28], zt = 1.4;
  const holes = [[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]];
  g.add(mesh(plateGeo(85, 56, 3, 1.4, holes.map(h => ({ c: [1.35, ...P(h[0], h[1])] })), .2), M.pcb));
  holes.forEach(h => { g.add(at(mesh(new T3.RingGeometry(1.35, 3, 24), M.gold), ...P(h[0], h[1]), zt + .02)); g.add(at(cylZ(2.3, 2.5, M.brass, 6), ...P(h[0], h[1]), -1.25)); });
  const soc = grp('soc', g); soc.add(at(box(15, 15, 1.2, M.chip), ...P(29, 32), zt + .6));
  const sink = new T3.Group(); soc.add(sink); sink.add(at(box(14, 14, 1.4, M.alu, .3), ...P(29, 32), zt + 1.9)); for (let i = 0; i < 6; i++) sink.add(at(box(.9, 14, 6, M.alu), P(29, 32)[0] - 6.2 + i * 2.48, P(29, 32)[1], zt + 5.6));
  const dieLab = decal(13, 13, (c, s) => { c.fillStyle = '#1b1c1f'; c.fillRect(0, 0, 13 * s, 13 * s); txt(c, s, 'BROADCOM', 6.5, 4, 1.6, { align: 'center', color: '#c9ced6', w: 700 }); txt(c, s, 'BCM2711', 6.5, 7, 2, { align: 'center', color: '#fff', w: 700, mono: true }); txt(c, s, 'B0T', 6.5, 9.8, 1.3, { align: 'center', color: '#9aa', mono: true }); }, 30);
  at(dieLab, ...P(29, 32), zt + 1.22); soc.add(dieLab); soc.userData.sink = sink;
  const ram = grp('ram', g); ram.add(at(box(10, 14, 1.2, M.chip), ...P(44, 32), zt + .6)); const rl = decal(9, 12, (c, s) => { txt(c, s, 'LPDDR4', 4.5, 4, 1.5, { align: 'center', mono: true }); txt(c, s, '8 GB', 4.5, 7, 2, { align: 'center', w: 700 }); }, 30); at(rl, ...P(44, 32), zt + 1.22); ram.add(rl);
  const usb = grp('usb', g); [[27, M.usb3], [45.75, M.black]].forEach(([yc, tongue]) => { usb.add(at(box(17.5, 14.6, 16, M.metal, .4), ...P(78.8, yc), zt + 8)); [4.2, 11.8].forEach(zz => { usb.add(at(box(.8, 12.6, 5.4, M.hole), ...P(87.6, yc), zt + zz)); usb.add(at(box(.9, 11, 1.7, tongue), ...P(87.7, yc), zt + zz - .9)); }); });
  usb.add(at(box(8, 8, 1, M.chip), ...P(62, 37), zt + .5));
  const eth = grp('eth', g); eth.add(at(box(21.5, 16, 13.5, M.metal, .4), ...P(76.25, 10.25), zt + 6.75)); eth.add(at(box(1, 12, 9, M.hole), ...P(87.1, 10.25), zt + 6)); eth.add(at(box(7, 7, 1, M.chip), ...P(58, 13), zt + .5));
  const pw = grp('power', g); pw.add(at(box(9, 7.3, 3.2, M.metal, 1.2), ...P(11.2, 2.4), zt + 1.6)); pw.add(at(box(5, 5, .9, M.chip), ...P(13, 13), zt + .45));
  [26, 39.5].forEach(x => g.add(at(box(7, 7.5, 3, M.metal, .6), ...P(x, 2.6), zt + 1.5)));
  g.add(at(box(7, 12, 6, M.black, .6), ...P(53.5, 6.5), zt + 3));
  const gpio = grp('gpio', g); gpio.add(at(box(51, 5, 2.5, M.black), ...P(32.5, 52.5), zt + 1.25));
  const pins = new T3.InstancedMesh(new T3.BoxGeometry(.64, .64, 8.5), M.gold, 40), mm = new T3.Matrix4(); let n = 0;
  for (let c = 0; c < 20; c++) for (let r = 0; r < 2; r++) { const [x, y] = P(32.5 - 24.13 + c * 2.54, 52.5 - 1.27 + r * 2.54); mm.makeTranslation(x, y, zt + 4.25); pins.setMatrixAt(n++, mm); } gpio.add(pins);
  const wifi = grp('wifi', g); const can = box(10, 12, 1.6, M.metal, .3); at(can, ...P(8, 44), zt + .8); wifi.add(can); wifi.userData.lid = can;
  g.add(at(box(4, 22, 5.5, M.ivory), ...P(3.8, 28), zt + 2.75)); g.add(at(box(4, 22, 5.5, M.ivory), ...P(45.5, 14), zt + 2.75));
  g.add(at(box(1.2, 1.6, .6, M.red), ...P(1.6, 8), zt + .3)); g.add(at(box(1.2, 1.6, .6, M.green), ...P(1.6, 11.5), zt + .3));
  const sd = grp('sd', g); sd.add(at(box(12, 11.5, 1.4, M.metal), ...P(6, 28), -.7)); sd.add(at(box(4, 11, .8, M.pcbBlue), ...P(-1.5, 28), -.5));
  const silk = decal(44, 6, (c, s) => { txt(c, s, 'Raspberry Pi 4 Model B', .5, 2.1, 2.2, { color: '#f2f2f2', w: 700 }); txt(c, s, '© Raspberry Pi 2018', .5, 4.6, 1.4, { color: '#e6e6e6', w: 500 }); }, 22);
  at(silk, ...P(25, 45), zt + .03); g.add(silk);
  g.userData.anchors = { usb3: V3(...P(88.5, 27), zt + 4.2), usbc: V3(...P(11.2, -.8), zt + 1.6), hdmi0: V3(...P(26, -.8), zt + 1.5) };
  return g;
}
function buildSDR() {
  const g = new T3.Group();
  const cs = grp('case', g); const top = box(64, 30, 5, M.alu, 1.6); top.position.z = 2.5; const bot = box(64, 30, 5, M.alu, 1.6); bot.position.z = -2.5;
  const capL = box(3.2, 31, 11, M.black, 1.2), capR = box(3.2, 31, 11, M.black, 1.2); capL.position.x = -33.6; capR.position.x = 33.6; cs.add(top, bot, capL, capR);
  const lab = decal(54, 24, (c, s) => { txt(c, s, 'RTL-SDR.COM', 2, 5, 4.2, { color: '#1a1c20', w: 700 }); txt(c, s, 'BLOG V3 · R820T2 · RTL2832U', 2, 11.5, 2.3, { color: '#2a2d33', mono: true }); txt(c, s, '1 PPM TCXO · SMA · BIAS-T', 2, 15.5, 2.3, { color: '#2a2d33', mono: true }); txt(c, s, '500 kHz – 1.766 GHz', 2, 20.5, 2.5, { color: '#1a1c20', mono: true, w: 700 }); }, 14);
  lab.position.z = 2.53; lab.rotation.z = Math.PI; top.add(lab);
  cs.userData.parts = { top, bot, capL, capR };
  const pcb = grp('sdrpcb', g); pcb.add(box(60, 26, 1.2, M.pcbBlk, .4));
  const r8 = grp('r820t2', g); r8.add(at(box(6, 6, 1, M.chip), -10, 2, 1.1)); r8.add(at(decal(5.6, 5.6, (c, s) => { txt(c, s, 'R820T2', 2.8, 2.4, 1, { align: 'center', mono: true, color: '#cfd5dd' }); }, 40), -10, 2, 1.62));
  const rt = grp('rtl2832u', g); rt.add(at(box(8, 8, 1, M.chip), 10, 0, 1.1)); rt.add(at(decal(7.6, 7.6, (c, s) => { txt(c, s, 'RTL2832U', 3.8, 3.4, 1.05, { align: 'center', mono: true, color: '#cfd5dd' }); }, 40), 10, 0, 1.62));
  const tc = grp('tcxo', g); tc.add(at(box(3.2, 2.5, 1, M.metal, .3), -1, -8, 1.1));
  [[-20, -8], [-17, 8], [4, 9], [20, -9], [24, 6], [-24, 4]].forEach(([x, y], i) => g.add(at(box(i % 2 ? 1.6 : 2, i % 2 ? .8 : 1.2, .6, i % 3 ? M.chip : M.ivory), x, y, .9)));
  const sma = grp('sma', g); const nut = cylX(4.2, 1.8, M.gold, 6); at(nut, -36.1, 0, 0); const bar = cylX(3.15, 7.2, M.gold, 28); at(bar, -40.6, 0, 0); sma.add(nut, bar);
  g.add(at(box(12, 12.2, 4.6, M.metal, .4), 41.2, 0, 0)); g.add(at(box(.6, 11, 1.8, M.black), 47.2, 0, -.6));
  g.userData.anchors = { sma: V3(-44.5, 0, 0), usb: V3(47.4, 0, 0) };
  return g;
}
function buildBulkhead() { const g = new T3.Group(); g.add(at(cyl(5.2, .8, M.gold, 32), 0, .4, 0)); g.add(at(cyl(4.6, 2.4, M.gold, 6), 0, 2, 0)); g.add(at(cyl(3.15, 7.5, M.gold, 28), 0, 6.9, 0)); g.add(at(cyl(3.6, 6, M.gold, 6), 0, -3.4, 0)); return g; }
function buildAntenna(len) {
  const g = new T3.Group(); g.add(at(cyl(4.4, 6.5, M.nickel, 6), 0, 3.25, 0)); g.add(at(cyl(4.2, 11, M.black, 28), 0, 12, 0)); g.add(at(mesh(new T3.SphereGeometry(4.2, 24, 16), M.black), 0, 17.5, 0));
  const up = new T3.Group(); up.position.y = 17.5; up.rotation.z = -.14; g.add(up); up.add(at(cyl(3.6, 12, M.black, 24), 0, 6, 0));
  const radii = [3, 2.6, 2.2, 1.85, 1.5, 1.2], seg = (len - 30) / radii.length; radii.forEach((r, i) => up.add(at(cyl(r, seg + 2, M.nickel, 20), 0, 12 + seg * i + seg / 2, 0)));
  up.add(at(mesh(new T3.SphereGeometry(2.2, 16, 12), M.nickel), 0, 12 + seg * radii.length + 1.4, 0)); return g;
}
function buildBattery() {
  // 3 x NCR18650B (Ø18.5 x 65.3) in 1S3P + IP5328P power board + 1S BMS + INA219 gauge (coords = device mm)
  const g = new T3.Group(), wrap = std({ color: 0x1f9a78, roughness: .32, metalness: .15 }), nickel = std({ color: 0xc9ccd2, metalness: .9, roughness: .3 });
  const cells = grp('cells', g), cz = 13.45, ys = [14, 33.6, 53.2];
  ys.forEach(y => { cells.add(at(cylX(9.25, 64.3, wrap, 40), 6.5, y, cz)); cells.add(at(cylX(9.0, .5, nickel, 40), 6.5 + 32.4, y, cz)); cells.add(at(cylX(3.6, 1.0, nickel, 24), 6.5 + 33, y, cz)); cells.add(at(cylX(9.0, .5, nickel, 40), 6.5 - 32.4, y, cz)); });
  [-26.6, 39.9].forEach(x => cells.add(at(box(.3, 47, 8, nickel), x, 33.6, cz)));
  const lab = decal(40, 12, (c, s) => { txt(c, s, 'NCR18650B · 3350 mAh', 1, 5, 3, { mono: true, w: 700, color: '#e9fff7' }); txt(c, s, '3.6 V · 1S3P · 36 Wh', 1, 10, 2.6, { mono: true, color: '#c9f3e6' }); }, 18);
  at(lab, 6.5, 53.2, cz + 9.3); cells.add(lab);
  const cr = grp('cradle', g); cr.add(at(box(73, 60, 10.45, M.shell, .6), 6.5, 33.9, 3 + 5.2));
  const pm = grp('pmod', g); pm.add(at(box(65, 32.5, 1.6, M.pcbBlk, .4), -69, 30.25, 5.8));
  pm.add(at(box(7.4, 9, 3.2, M.metal, .8), -98, 30.25, 8.2)); [21.5, 39].forEach(y => pm.add(at(box(14, 13.2, 6.6, M.metal, .5), -43.5, y, 9.9)));
  pm.add(at(box(10, 10, 4, M.black, 1), -78, 22, 8.6)); pm.add(at(box(6, 6, 1, M.chip), -64, 33, 7.1));
  [0, 1, 2, 3].forEach(i => pm.add(at(box(1.6, 1, .6, M.green), -86 + i * 3.2, 42, 6.9)));
  pm.add(at(decal(22, 6, (c, s) => { txt(c, s, 'IP5328P · 5V 3.1A', .5, 4, 2.6, { mono: true, color: '#d9dde5' }); }, 18), -66, 18, 6.62));
  const bms = grp('bms', g); bms.add(at(box(30, 10, 1.2, M.pcbBlue || M.pcb, .3), -83, 57, 4.2)); bms.add(at(box(4, 3, 1, M.chip), -88, 57, 5.3)); bms.add(at(box(4, 3, 1, M.chip), -78, 57, 5.3));
  const ina = grp('ina', g); ina.add(at(box(20, 18, 1.6, M.pcbBlue || M.pcb, .4), -54, 56, 4.4)); ina.add(at(box(6.5, 2.5, 1, M.chip), -54, 56, 5.7)); ina.add(at(box(2.5, 6, 1, M.black), -60, 56, 5.7));
  return g;
}
function grilleHoles(cx, cy, R) { const out = [], p = 2.9; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const x = i * p + (j & 1 ? p / 2 : 0), y = j * p * .866; if (Math.hypot(x, y) < R - 1.2) out.push({ c: [.55, cx + x, cy + y] }); } return out; }
function cable(pts, r, m) { return mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts, false, 'catmullrom', .35), 64, r, 10, false), m); }

/* ---------------- the D3 device ---------------- */
function buildDevice() {
  const Wd = 210, H = 150, D = 38, Tw = 3;
  const rig = new T3.Group(); const dev = new T3.Group(); dev.position.set(0, -75, -19); rig.add(dev);
  const reg = (id, obj, parent, explode) => { obj.userData.nodeId = id; W.nodes[id] = { id, obj, parent, kids: [], explode: explode || V3(0, 0, 0), base: obj.position.clone() }; if (parent) W.nodes[parent].kids.push(id); return obj; };
  reg('device', dev, null);
  // rear housing: walls + back plate
  const back = new T3.Group(); dev.add(back); reg('back', back, 'device', V3(0, 0, -42));
  back.add(at(mesh(ringGeo(Wd, H, 12, 2.5, D - 2 * Tw, 0, H / 2), M.shell), 0, 0, Tw));
  const bk = [], ko = [[-84, 133.5, 5.5], [-26, 133.5, 5.5], [-84, 84.5, 5.5], [-26, 84.5, 5.5], [30, 110, 9], [60, 110, 9], [-37.5, 145, 7.5], [37.5, 145, 7.5]];
  [108, 128].forEach(y => { for (let i = 0; i < 21; i++) { const x = -90 + i * 9; if (ko.some(([fx, fy, fr]) => Math.abs(x - fx) < 1.5 + fr && Math.abs(y - fy) < 7 + fr) || (Math.abs(y - 100) < 13 && Math.abs(x) > 22 && Math.abs(x) < 46)) continue; bk.push({ rr: [3, 14, 1.5, x, y] }); } });
  [[-37.5, 70], [37.5, 70], [-37.5, 145], [37.5, 145]].forEach(p => bk.push({ c: [2.3, p[0], p[1]] }));
  back.add(mesh(plateGeo(Wd, H, 12, Tw, bk, .6, 0, H / 2), M.shell));
  [[-37.5, 70], [37.5, 70], [-37.5, 145], [37.5, 145]].forEach(p => back.add(at(cylZ(3.6, 1, M.brass, 24), p[0], p[1], -.5)));
  back.add(at(box(3.2, 11, 5, M.hole, 1), -104, 30.25, 9)); back.add(at(cylX(3.5, 3.2, M.green, 24), -105.6, 58, 14)); [-34, 34].forEach(x => back.add(at(box(18, 9, 7, M.shell, 2), x, 100, -3.5))); back.add(at(cylX(2, 92, M.metal, 20), 0, 100, -4));
  const rl = decal(78, 30, (c, s) => { c.strokeStyle = '#cfd6de'; c.lineWidth = .35 * s; rrCtx(c, .5 * s, .5 * s, 77 * s, 29 * s, 2 * s); c.stroke(); c.fillStyle = '#41f0ff'; c.fillRect(.5 * s, .5 * s, 3 * s, 29 * s); txt(c, s, 'AI SPECTRUM ANALYZER', 6, 5.5, 3.2, { w: 700 }); txt(c, s, 'MODEL D3 · COMPACT PANEL', 6, 11, 2.4, { mono: true }); txt(c, s, 'CHARGE USB-C PD 18W · 3×18650 36 Wh · RF IN SMA 50 Ω', 6, 16.5, 2.2, { mono: true, w: 500 }); txt(c, s, 'Pi 4B · RTL-SDR V3 · 7" HDMI', 6, 21, 2.2, { mono: true, w: 500 }); txt(c, s, 'Nahda University · Faculty of Engineering', 6, 25.8, 2.1, { mono: true, w: 500 }); }, 12);
  rl.rotation.y = Math.PI; at(rl, 0, 22, -.03); back.add(rl);
  // front shell
  const scrY = H - 12 - 106.96 / 2;
  const fh = [{ rr: [158, 90, 2, 0, scrY] }, { rr: [120, 2.4, 1.1, 0, 143.6] }]; [-88, -76, -64].forEach(x => fh.push({ c: [2.6, x, 18] })); fh.push(...grilleHoles(86, 16, 8));
  const front = new T3.Group(); front.position.z = D - Tw; dev.add(front); reg('front', front, 'device', V3(0, 0, 118));
  front.add(mesh(plateGeo(Wd, H, 12, Tw, fh, .6, 0, H / 2), M.shell));
  const lb = new T3.Group(); front.add(lb); reg('lightbar', lb, 'front'); lb.add(at(box(120, 2.4, 2.4, M.diffuser, 1), 0, 143.6, 1.4));
  const ledG = new T3.Group(); front.add(ledG); reg('leds', ledG, 'front'); [[0x3aa8ff, 'pwr'], [0x3ddc84, 'ok'], [0xff3b30, 'alert']].forEach(([c, k], i) => ledG.add(at(buildLED(c, k), [-88, -76, -64][i], 18, Tw)));
  const bz = new T3.Group(); front.add(bz); reg('buzzer', bz, 'front'); bz.add(at(cylZ(6.5, 8, M.black, 32), 86, 16, -4)); bz.add(at(cylZ(8.2, .3, std({ color: 0x41f0ff, transparent: true, opacity: 0 }), 32), 86, 16, Tw + .1));
  const chin = decal(200, 26, (c, s) => { [['PWR', 12], ['OK', 24], ['ALERT', 36]].forEach(([t, x]) => txt(c, s, t, x, 18.5, 2.1, { mono: true, align: 'center' })); txt(c, s, 'AI SPECTRUM ANALYZER', 100, 10.5, 3.6, { w: 700, align: 'center' }); txt(c, s, 'EDGE AI · RTL-SDR · 1D-CNN', 100, 16.5, 2.2, { mono: true, align: 'center', color: '#41f0ff' }); c.strokeStyle = '#41f0ff'; c.lineWidth = .45 * s; c.beginPath(); c.arc(186 * s, 10 * s, 9.6 * s, 0, 7); c.stroke(); }, 10);
  at(chin, 0, 13, Tw + .03); front.add(chin);
  // LCD
  const lcd = buildLCD(); at(lcd, 0, scrY, D - Tw); dev.add(lcd); reg('lcd', lcd, 'device', V3(0, 0, 78));
  Object.entries(lcd.userData.layers).forEach(([id, [o, dz]]) => reg(id, o, 'lcd', V3(0, 0, dz)));
  // Pi
  const pi = buildPi(); pi.rotation.x = Math.PI; at(pi, -45, 109, 24.5); dev.add(pi); reg('pi', pi, 'device', V3(0, 0, 36));
  ['soc', 'ram', 'usb', 'gpio', 'wifi', 'power', 'eth', 'sd'].forEach(id => { const o = pi.getObjectByName(id); reg(id, o, 'pi'); });
  // SDR plugged into the Pi's USB 3 port
  dev.updateMatrixWorld(true);
  const pU = dev.worldToLocal(pi.localToWorld(pi.userData.anchors.usb3.clone()));
  const sdr = buildSDR(); sdr.rotation.z = Math.PI; at(sdr, pU.x - 6 + 47.4, pU.y, pU.z); dev.add(sdr); reg('sdr', sdr, 'device', V3(52, 0, 36));
  ['case', 'r820t2', 'rtl2832u', 'tcxo', 'sma'].forEach(id => reg(id, sdr.getObjectByName(id), 'sdr'));
  // battery bay (bottom, behind the LCD)
  const bat = buildBattery(); dev.add(bat); reg('battery', bat, 'device', V3(0, -46, -30));
  ['cells', 'pmod', 'bms', 'ina', 'cradle'].forEach(id => reg(id, bat.getObjectByName(id), 'battery'));
  // antenna on the top wall
  const ant = new T3.Group(); dev.add(ant); reg('antenna', ant, 'device', V3(0, 70, 0));
  ant.add(at(buildBulkhead(), 85, H, 19)); ant.add(at(buildAntenna(160), 85, H + 8, 19));
  // kickstand hinged on the back
  const kick = new T3.Group(); dev.add(kick); reg('kick', kick, 'device', V3(0, 0, -60));
  const kp = new T3.Group(); kp.position.set(0, 100, -5); kp.rotation.x = 28 * DEG; kick.add(kp);
  kp.add(at(box(100, 104, 4, M.shell, 1.6), 0, -52, -2)); kp.add(at(box(100, 3, 7, M.rubber, 1), 0, -104, -2));
  // cables (hidden while exploded)
  dev.updateMatrixWorld(true);
  const toDev = (o, k) => dev.worldToLocal(o.localToWorld(o.userData.anchors[k].clone()));
  const sS = toDev(sdr, 'sma'), pC = toDev(pi, 'usbc'), pH = toDev(pi, 'hdmi0'), lH = toDev(lcd, 'hdmi');
  W.cables = [cable([sS, V3(sS.x + 6, sS.y + 4, sS.z), V3(92, 118, 19), V3(85, H - 7, 19)], 1.4, M.coax),
    cable([V3(-36, 21.5, 9.9), V3(-32.5, 24, 10), V3(-32.5, 70, 12), V3(-95, 78, 14), V3(-96, 128, 16), V3(-90, 144, pC.z), V3(pC.x, 145, pC.z), V3(pC.x, pC.y + 1, pC.z)], 1.9, M.cable),
    cable([pH, V3(pH.x, Math.min(pH.y + 7, 145), pH.z - 2), V3(-20, 141, 23), V3(96, 132, 23), V3(97, 80, 23), V3(lH.x + 9, lH.y, lH.z), V3(lH.x + 1, lH.y, lH.z)], 2.6, M.cable)];
  W.cables.forEach(c => dev.add(c));
  W.rig = rig; W.dev = dev; W.pi = pi; W.sdr = sdr; W.lcd = lcd; W.kickPivot = kp;
  return rig;
}

/* ---------------- per-node materials for ghosting ---------------- */
function ownerOf(o) { while (o && !(o.userData && o.userData.nodeId)) o = o.parent; return o ? o.userData.nodeId : null; }
function prepareGhosts() {
  Object.values(W.nodes).forEach(n => { n.mats = []; });
  const cache = new Map();
  W.dev.traverse(o => {
    if (!(o.isMesh || o.isInstancedMesh) || o.material === screenMat) return;
    const id = ownerOf(o); if (!id) return; const n = W.nodes[id]; const key = id + ':' + o.material.uuid;
    let m = cache.get(key); if (!m) { m = o.material.clone(); m.userData.baseOpacity = o.material.opacity; m.userData.baseTransparent = o.material.transparent; cache.set(key, m); n.mats.push(m); }
    o.material = m;
  });
}
function isAnc(a, b) { let n = W.nodes[b]; while (n) { if (n.parent === a) return true; n = W.nodes[n.parent]; } return false; }
let lastGhostKey = '';
function applyGhost(focus, amt, xray) {
  xray = xray || 0; const key = focus + ':' + amt.toFixed(3) + ':' + xray.toFixed(3); if (key === lastGhostKey) return; lastGhostKey = key;
  const ghostA = 1 - .93 * amt;
  Object.values(W.nodes).forEach(n => {
    let a = 1;
    if (focus && amt > 0) {
      if (n.id === focus || isAnc(focus, n.id)) a = 1; else if (isAnc(n.id, focus)) a = 1 - .45 * amt; else a = ghostA;
    }
    if (xray > 0 && (n.id === 'front' || n.id === 'back' || n.id === 'kick' || isAnc('front', n.id) || isAnc('back', n.id))) a *= 1 - .88 * xray;
    n._a = a;
    n.mats.forEach(m => { const bo = m.userData.baseOpacity, bt = m.userData.baseTransparent; const want = bo * a; const tr = bt || a < .999;
      if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = want; m.depthWrite = !tr || (a > .999 && !bt); });
  });
}

/* ---------------- CNN visualizer ---------------- */
function heatTex(cols, rows, kind, seed) {
  const c = document.createElement('canvas'); c.width = Math.max(8, cols * 4); c.height = rows * 2; const x = c.getContext('2d'); let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (kind === 'iq') { x.fillStyle = '#050b18'; x.fillRect(0, 0, c.width, c.height); ['#41f0ff', '#a07cff'].forEach((col, k) => { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); for (let r = 0; r < c.height; r++) { const v = Math.sin(r * .21 + k * 1.3) * Math.cos(r * .013) * .42; const xx = (k + .5) / 2 * c.width + v * c.width / 2; r ? x.lineTo(xx, r) : x.moveTo(xx, r); } x.stroke(); }); }
  else { const ph = []; for (let i = 0; i < cols; i++) ph.push([rnd() * 6, .02 + rnd() * .2, rnd()]);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const p = ph[i]; let v = .5 + .5 * Math.sin(r * p[1] + p[0]) * Math.cos(r * p[1] * .37 + p[2] * 4); v = kind === 'bn' ? v * .8 + .1 : Math.max(0, v * 1.3 - .3); x.fillStyle = cmap(v); x.fillRect(i * 4, r * 2, 4, 2); } }
  const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.magFilter = T3.NearestFilter; return t;
}
function buildCNN() {
  const g = new T3.Group(); g.visible = false; const L = window.DATA.CNN_LAYERS; const items = [];
  const hL = n => 30 + Math.sqrt(n / 1024) * 140, wC = c => c > 2 ? 32 : 5;
  const xs = [-250, -192, -150, -108, -56, -14, 26, 80, 136, 205];
  const cfg = { in: [1024, 2, 'iq'], c1: [1024, 64, 'conv'], b1: [1024, 64, 'bn'], p1: [512, 64, 'conv'], c2: [512, 64, 'conv'], b2: [512, 64, 'bn'], p2: [256, 64, 'conv'] };
  L.forEach((l, i) => {
    const o = new T3.Group(); o.position.x = xs[i]; g.add(o);
    let mat;
    if (cfg[l.id]) { const [len, ch, kind] = cfg[l.id], h = hL(len), w = wC(ch), dpt = 36;
      mat = std({ color: 0xffffff, map: heatTex(Math.min(ch, 64), 128, kind, 1000 + i * 77), emissive: 0x41f0ff, emissiveIntensity: .0, roughness: .5, transparent: true, opacity: .96 });
      const side = std({ color: kind === 'bn' ? 0x4b2f8a : 0x0d3550, emissive: kind === 'bn' ? 0x2a1460 : 0x06283a, roughness: .6, transparent: true, opacity: .9 });
      const b = mesh(new T3.BoxGeometry(w, h, dpt), [side, side, side, side, mat, side]); o.add(b); o.userData.size = [w, h, dpt];
    } else {
      const n = l.id === 'gap' ? 64 : l.id === 'd1' ? 128 : 8, colsN = l.id === 'out' ? 1 : l.id === 'gap' ? 2 : 4, rowsN = Math.ceil(n / colsN), sz = l.id === 'out' ? 9 : 3.2, gap = l.id === 'out' ? 13 : 4.4;
      mat = std({ color: l.id === 'out' ? 0x41f0ff : 0x7f9cff, emissive: l.id === 'out' ? 0x41f0ff : 0x3f5cff, emissiveIntensity: .25, roughness: .4 });
      const im = new T3.InstancedMesh(new T3.BoxGeometry(sz, sz, sz), mat, n), m4 = new T3.Matrix4(); let k = 0;
      for (let r = 0; r < rowsN; r++) for (let c = 0; c < colsN && k < n; c++) { m4.makeTranslation((c - (colsN - 1) / 2) * gap, (rowsN / 2 - r - .5) * gap, 0); im.setMatrixAt(k++, m4); }
      o.add(im); o.userData.size = [colsN * gap, rowsN * gap, sz]; o.userData.im = im;
      if (l.id === 'out') { o.userData.outMats = []; const labs = window.DATA.CLASSES; labs.forEach((lab, j) => { const d = decal(26, 7, (c, s) => txt(c, s, lab, 0, 3.5, 4, { mono: true, w: 700, color: '#eaf3ff' }), 12); d.position.set(10, (rowsN / 2 - j - .5) * gap, 0); o.add(d); }); }
    }
    o.userData.mat = mat; o.userData.nodeId = 'cnn-' + l.id; W.nodes['cnn-' + l.id] = { id: 'cnn-' + l.id, obj: o, parent: 'cnn', kids: [], explode: V3(), base: o.position.clone(), mats: [] }; items.push(o);
  });
  // frustum connections
  const lp = []; for (let i = 0; i < items.length - 1; i++) { const a = items[i], b = items[i + 1], [wa, ha, da] = a.userData.size, [wb, hb, db] = b.userData.size;
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sy, sz]) => { lp.push(a.position.x + wa / 2, sy * ha / 2, sz * da / 2, b.position.x - wb / 2, sy * hb / 2, sz * db / 2); }); }
  const lg = new T3.BufferGeometry(); lg.setAttribute('position', new T3.Float32BufferAttribute(lp, 3));
  const lines = new T3.LineSegments(lg, new T3.LineBasicMaterial({ color: 0x41f0ff, transparent: true, opacity: .28, blending: T3.AdditiveBlending, depthWrite: false })); g.add(lines);
  const pulse = mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ color: 0x41f0ff, transparent: true, opacity: .25, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide })); pulse.rotation.y = Math.PI / 2; pulse.scale.set(60, 190, 1); g.add(pulse);
  W.nodes.cnn = { id: 'cnn', obj: g, parent: 'soc', kids: L.map(l => 'cnn-' + l.id), explode: V3(), base: g.position.clone(), mats: [], virtual: true };
  W.cnn = { g, items, lines, pulse };
  return g;
}

/* ---------------- space ---------------- */
function buildSpace() {
  const sky = mesh(new T3.SphereGeometry(5000, 48, 24), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, uniforms: { uT: { value: 0 }, uG: { value: 1 } },
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform float uT,uG;
    float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
    void main(){vec3 d=normalize(vD);float t=uT*.004;
      float a=fbm(d*2.2+vec3(t,0.,0.)),b=fbm(d*4.5-vec3(0.,t,1.7)),band=exp(-pow((d.y+.25*d.x)*2.6,2.));
      vec3 c=vec3(.006,.008,.022);
      c+=vec3(.32,.14,.62)*pow(a,3.2)*1.25*(.35+band);
      c+=vec3(.04,.42,.55)*pow(b,4.)*1.15*(.25+band);
      c+=vec3(.9,.4,.75)*pow(a*b,6.)*1.4*band;
      c*=uG;c=c/(1.+c);gl_FragColor=vec4(c,1.);}` }));
  W.sky = sky;
  const N = 9000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N); let s = 3;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { const u = r() * 2 - 1, th = r() * 6.283, rad = 1500 + r() * 3000, q = Math.sqrt(1 - u * u);
    pos.set([Math.cos(th) * q * rad, u * rad, Math.sin(th) * q * rad], i * 3); const k = r(); const c = k < .7 ? [1, 1, 1] : k < .85 ? [.6, .8, 1] : k < .95 ? [1, .85, .6] : [.8, .6, 1];
    col.set(c, i * 3); sz[i] = .6 + Math.pow(r(), 6) * 5.5; }
  const sgeo = new T3.BufferGeometry(); sgeo.setAttribute('position', new T3.BufferAttribute(pos, 3)); sgeo.setAttribute('color', new T3.BufferAttribute(col, 3)); sgeo.setAttribute('sz', new T3.BufferAttribute(sz, 1));
  const stars = new T3.Points(sgeo, new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { uT: { value: 0 }, uPR: { value: 1 } },
    vertexShader: 'attribute float sz;varying vec3 vC;varying float vA;uniform float uT,uPR;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);float tw=.65+.35*sin(uT*1.7+position.x*.013+position.y*.021);vA=tw;gl_PointSize=sz*uPR*2.2;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec3 vC;varying float vA;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=smoothstep(.5,0.,d);a=a*a;gl_FragColor=vec4(vC,a*vA);}', vertexColors: true }));
  scene.add(stars); W.stars = stars;
  // signal ribbons
  W.ribbons = [];
  const kinds = [[0, 0x41f0ff], [1, 0xa07cff], [2, 0xff5bd6], [3, 0x3dffa6], [4, 0xffbe55], [1, 0x41f0ff], [0, 0xa07cff]];
  kinds.forEach(([k, c], i) => {
    const m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide,
      uniforms: { uT: { value: 0 }, uK: { value: k }, uC: { value: new T3.Color(c) }, uA: { value: 0 }, uChaos: { value: 0 }, uSeed: { value: i * 1.7 } },
      vertexShader: `uniform float uT,uK,uChaos,uSeed;varying vec2 vU;varying float vAmp;
        float h(float x){return fract(sin(x*91.3+uSeed)*4375.5);}
        void main(){vU=uv;vec3 p=position;float x=p.x*.012-uT*(2.2+uSeed*.2);float sym=floor(x/3.14159);float a=28.;float y;
          if(uK<.5){y=sin(x*(1.+.6*sin(x*.15)));}
          else if(uK<1.5){y=sin(x+step(.5,h(sym))*3.14159);}
          else if(uK<2.5){y=(floor(h(sym)*4.)/1.5-1.)*sin(x);}
          else if(uK<3.5){y=sin(x+.8*sin(x*.31));}
          else {y=step(.75,h(sym))*sin(x*4.);}
          y+=uChaos*(h(floor(x*3.))-.5)*1.6;vAmp=abs(y);
          p.y+=y*a+sin(p.x*.0011+uSeed)*120.;p.z+=cos(p.x*.0009+uSeed*2.)*260.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform vec3 uC;uniform float uA,uChaos;varying vec2 vU;varying float vAmp;void main(){float e=1.-abs(vU.y*2.-1.);float f=smoothstep(0.,.15,vU.x)*smoothstep(1.,.85,vU.x);vec3 c=mix(uC,vec3(1.,.25,.3),uChaos*.75);gl_FragColor=vec4(c*(1.+vAmp*.4),pow(e,1.6)*f*uA);}` });
    const rb = mesh(new T3.PlaneGeometry(5200, 7, 600, 1), m); rb.position.set(0, (i - 3) * 95, -200 + (i % 3) * 260); rb.rotation.y = (i - 3) * .07; rb.frustumCulled = false;
    scene.add(rb); W.ribbons.push(rb);
  });
  // radio rings
  W.rings = []; for (let i = 0; i < 6; i++) { const m = new T3.MeshBasicMaterial({ color: [0x41f0ff, 0xa07cff, 0xff5bd6][i % 3], transparent: true, opacity: 0, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide });
    const rg = mesh(new T3.RingGeometry(.97, 1, 96), m); rg.position.set([-900, 700, -300, 1100, -1300, 300][i], [300, -200, 500, 250, -350, -500][i], [-1400, -900, -2000, -1600, -1200, -800][i]); rg.lookAt(0, 0, 3000); scene.add(rg); W.rings.push(rg); }
  // holographic pedestal
  const ped = mesh(new T3.CircleGeometry(190, 96), new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 1 } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vP;uniform float uT,uA;void main(){float r=length(vP)/190.;float a=atan(vP.y,vP.x);
      float rings=smoothstep(.04,0.,abs(fract(r*9.-uT*.25)-.5)-.44)*.5;float spokes=smoothstep(.02,0.,abs(fract(a*12./6.2832)-.5)-.47)*.18*step(.35,r);
      float edge=smoothstep(.03,0.,abs(r-.97))*1.2+smoothstep(.02,0.,abs(r-.62))*.5;float fade=smoothstep(1.,.6,r);
      float sweep=pow(max(0.,cos(a-uT*.9)),24.)*step(r,1.)*.7;
      vec3 c=vec3(.25,.94,1.)*(rings*fade+spokes*fade+edge+sweep*fade)+vec3(.6,.45,1.)*edge*.4;gl_FragColor=vec4(c,(rings*fade+spokes*fade+edge+sweep*fade+.05*fade)*uA);}` }));
  ped.rotation.x = -Math.PI / 2; ped.position.y = -112; scene.add(ped); W.ped = ped;
  const beam = mesh(new T3.CylinderGeometry(150, 180, 110, 64, 1, true), new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide, uniforms: { uA: { value: 1 } },
    vertexShader: 'varying float vY;void main(){vY=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float vY;uniform float uA;void main(){gl_FragColor=vec4(.25,.9,1.,pow(1.-vY,3.)*.13*uA);}' }));
  beam.position.y = -57; scene.add(beam); W.beam = beam;
}

/* ---------------- init ---------------- */
W.init = function (canvas) {
  renderer = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, document.documentElement.classList.contains('phone') ? 1.25 : 2));
  renderer.outputEncoding = T3.sRGBEncoding; renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene = new T3.Scene(); W.scene = scene;
  const pm = new T3.PMREMGenerator(renderer); scene.environment = pm.fromScene(new T3.RoomEnvironment(), .04).texture;
  camera = new T3.PerspectiveCamera(32, 1, 2, 12000); camera.position.set(0, 40, 520); W.camera = camera;
  controls = new T3.OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 40; controls.maxDistance = 2400; controls.enabled = false; W.controls = controls;
  scene.add(new T3.HemisphereLight(0xbfd8ff, 0x1a1030, .45));
  const key = new T3.DirectionalLight(0xffffff, 1.5); key.position.set(260, 420, 520); scene.add(key);
  const rc = new T3.DirectionalLight(0x41f0ff, 1.4); rc.position.set(-500, 160, -400); scene.add(rc);
  const rv = new T3.DirectionalLight(0xa07cff, 1.2); rv.position.set(520, -60, -380); scene.add(rv);
  const fill = new T3.PointLight(0x7fb0ff, .6, 900); fill.position.set(0, -60, 300); scene.add(fill);
  buildSpace();
  // bake the procedural nebula once into a cube map: same look, a fraction of the per-frame cost
  try { const rt = new T3.WebGLCubeRenderTarget(1024, { generateMipmaps: false }); rt.texture.encoding = T3.sRGBEncoding; const cc = new T3.CubeCamera(1, 10000, rt);
    const only = new T3.Scene(); W.sky.material.uniforms.uT.value = 40; W.sky.material.uniforms.uG.value = .42; only.add(W.sky); cc.update(renderer, only); only.remove(W.sky); scene.background = rt.texture; W.skyBaked = true; } catch (e) { scene.add(W.sky); }
  scene.add(buildDevice()); prepareGhosts(); W.rig.add(buildCNN());
  W.resize(); return W;
};
W.resize = function () { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); W.stars.material.uniforms.uPR.value = renderer.getPixelRatio(); };
W.renderer = () => renderer;

/* ---------------- state application ---------------- */
const DEF = { xray: 0, explode: 0, sdrOpen: 0, piOpen: 0, lcdOpen: 0, ghost: 0, focus: null, dev: 1, waves: 0, chaos: 0, cnn: 0, cnnPulse: 1, spin: 0, ped: 1, alert: 0, lightbar: 1, cnnHi: -1 };
W.DEF = DEF;
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
W.ease = ease;
W.apply = function (s, t) {
  s = Object.assign({}, DEF, s); W.state = s; clockT = t;
  // device visibility + spin
  W.rig.visible = s.dev > .01 || s.cnn > .01; W.dev.visible = s.dev > .01; const dv = ease(Math.min(1, s.dev));
  W.dev.scale.setScalar(.85 + .15 * dv); W.rig.rotation.y = s.spin * DEG;
  // explode level-1 parts
  const e = ease(Math.min(1, Math.max(0, s.explode)));
  ['front', 'lcd', 'pi', 'sdr', 'antenna', 'back', 'kick', 'battery'].forEach(id => { const n = W.nodes[id]; n.obj.position.copy(n.base).addScaledVector(n.explode, e); });
  W.cables.forEach(c => c.visible = e < .02 && s.dev > .5);
  // LCD layers
  const lo = ease(Math.min(1, s.lcdOpen)); Object.keys(W.lcd.userData.layers).forEach(id => { const n = W.nodes[id]; n.obj.position.copy(n.base).addScaledVector(n.explode, lo); });
  // Pi: heatsink + wifi lid lift (component side is local +Z)
  const po = ease(Math.min(1, s.piOpen)); const sink = W.pi.getObjectByName('soc').userData.sink; sink.position.z = po * 16; W.pi.getObjectByName('wifi').userData.lid.position.z = 2.2 + po * 9;
  // SDR case open
  const so = ease(Math.min(1, s.sdrOpen)), cp = W.sdr.getObjectByName('case').userData.parts;
  cp.top.position.set(0, -so * 34, 2.5 + so * 9); cp.bot.position.set(0, so * 34, -2.5 - so * 9); cp.capL.position.x = -33.6 - so * 12; cp.capR.position.x = 33.6 + so * 12;
  // ghosting
  applyGhost(s.focus, Math.min(1, s.ghost) * (s.dev > .5 ? 1 : 0), s.xray || 0);
  if (s.dev < .999) Object.values(W.nodes).forEach(n => n.mats.forEach(m => { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = Math.min(m.opacity, dv); }));
  if (s.dev < .999) lastGhostKey = '';
  { const la = (W.nodes['lcd-panel']._a == null ? 1 : W.nodes['lcd-panel']._a) * dv; const tr = la < .999; if (screenMat.transparent !== tr) { screenMat.transparent = tr; screenMat.needsUpdate = true; } screenMat.opacity = la; }
  // LEDs
  leds.forEach(l => { let on = 1; if (l.kind === 'ok') on = (t % .9) < .14 ? 1 : .45; if (l.kind === 'alert') on = s.alert > .5 ? ((t % .3) < .15 ? 1 : .15) : .06; l.dm.emissiveIntensity = .2 + 2 * on; l.sp.material.opacity = .9 * on * dv; });
  const lbc = s.alert > .5 ? new T3.Color(0xff3b30) : new T3.Color(0x41f0ff); M.diffuser.color.copy(lbc); M.diffuser.emissive.copy(lbc);
  W.nodes.lightbar.mats.forEach(m => { m.color.copy(lbc); m.emissive.copy(lbc); m.emissiveIntensity = (1.2 + (s.alert > .5 ? 1.6 * ((t % .3) < .15 ? 1 : .2) : .8 + .4 * Math.sin(t * 2))) * s.lightbar; });
  // space
  W.sky.material.uniforms.uT.value = t; W.stars.material.uniforms.uT.value = t;
  W.ribbons.forEach(r => { r.material.uniforms.uT.value = t; r.material.uniforms.uA.value = s.waves * .9; r.material.uniforms.uChaos.value = s.chaos; r.visible = s.waves > .01; });
  W.rings.forEach((rg, i) => { const ph = ((t * .22 + i * .17) % 1); rg.scale.setScalar(40 + ph * 900); rg.material.opacity = (1 - ph) * .5 * s.waves; rg.visible = s.waves > .01; });
  W.ped.material.uniforms.uT.value = t; W.ped.material.uniforms.uA.value = s.ped * (1 - s.cnn); W.beam.material.uniforms.uA.value = s.ped * (1 - s.cnn); W.ped.visible = W.beam.visible = s.ped > .01;
  // CNN
  const C = W.cnn, cv = ease(Math.min(1, s.cnn)); C.g.visible = cv > .01; C.g.scale.setScalar(.6 + .4 * cv);
  C.lines.material.opacity = .28 * cv; const span = 520, px = -270 + ((t * 120) % span); C.pulse.position.x = px; C.pulse.material.opacity = .22 * cv * s.cnnPulse;
  const st = simAt(t);
  C.items.forEach((o, i) => { const m = o.userData.mat; const near = Math.max(0, 1 - Math.abs(o.position.x - px) / 40) * s.cnnPulse; const hi = s.cnnHi === i ? 1 : 0;
    m.emissiveIntensity = (o.userData.im ? .25 : 0) + near * .9 + hi * .8; m.opacity = o.userData.im ? 1 : .96 * cv; m.transparent = true;
    if (o.userData.im && i === C.items.length - 1) { const im = o.userData.im, col = new T3.Color(); for (let k = 0; k < 8; k++) { col.setRGB(k === st.cls ? 1 : .16, k === st.cls ? 1 : .3, k === st.cls ? 1 : .55); im.setColorAt(k, col); } im.instanceColor.needsUpdate = true; } });
  return st;
};

/* ---------------- camera helpers ---------------- */
W.nodeCenter = function (id) {
  const n = W.nodes[id]; if (!n) return V3(0, 0, 0); n.obj.updateMatrixWorld(true);
  const b = new T3.Box3().setFromObject(n.obj); return b.isEmpty() ? n.obj.getWorldPosition(V3()) : b.getCenter(V3());
};
W.nodeRadius = function (id) { const n = W.nodes[id]; const b = new T3.Box3().setFromObject(n.obj); return b.isEmpty() ? 30 : b.getBoundingSphere(new T3.Sphere()).radius; };
W.orbit = function (az, el, d, target) { const a = az * DEG, e = el * DEG; return V3(target.x + d * Math.cos(e) * Math.sin(a), target.y + d * Math.sin(e), target.z + d * Math.cos(e) * Math.cos(a)); };
W.setCam = function (pos, target) { camera.position.copy(pos); camera.lookAt(target); controls.target.copy(target); };
W.project = function (v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * window.innerWidth, y: (1 - p.y) / 2 * window.innerHeight, vis: p.z < 1 && p.z > -1 }; };
W.devPoint = function (x, y, z) { W.dev.updateMatrixWorld(true); return W.dev.localToWorld(V3(x + 0, y + 75, z + 19)); };

/* ---------------- picking ---------------- */
const ray = new T3.Raycaster(), ndc = new T3.Vector2();
W.pick = function (cx, cy) {
  ndc.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const roots = []; if (W.dev.visible) roots.push(W.dev); if (W.cnn.g.visible) roots.push(W.cnn.g);
  const hits = ray.intersectObjects(roots, true);
  for (const h of hits) { if (h.object.material && h.object.material.opacity < .2) continue; const path = []; let o = h.object; while (o) { if (o.userData && o.userData.nodeId) path.push(o.userData.nodeId); o = o.parent; } if (path.length) return path; }
  return null;
};
const hoverBox = new T3.BoxHelper(undefined, 0x41f0ff); hoverBox.material.transparent = true; hoverBox.material.opacity = .9; hoverBox.material.depthTest = false; hoverBox.renderOrder = 50; hoverBox.visible = false;
W.hover = function (id) { if (!hoverBox.parent) scene.add(hoverBox); if (!id || !W.nodes[id]) { hoverBox.visible = false; return; } hoverBox.setFromObject(W.nodes[id].obj); hoverBox.visible = true; };
W.render = function () { if (hoverBox.visible && W.hoverId) hoverBox.setFromObject(W.nodes[W.hoverId].obj); renderer.render(scene, camera); };
W.repaintDecals = () => decals.forEach(paint);
return W;
})();
