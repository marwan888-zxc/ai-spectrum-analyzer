/* dashboard.js — Layer 5 mock-up driven by a simulated RF feed (clearly labelled as simulation). */
window.DASH = (function () {
'use strict';
const D = {}; let root, els = {}, preset = 0, t0 = 0, logT = 0, fsm = 'NORMAL', fsmN = 0, anom = .12, hist = new Array(90).fill(.12), lastAlert = -99;
const CL = ['BPSK', 'QPSK', 'PSK8', 'QAM16', 'QAM64', 'FM', 'GMSK', 'OQPSK'];
const P = [
 { name: 'FM broadcast', f: '98.500 MHz', cls: 5, conf: .95, sig: [[.5, .07, 50]], snr: 24, rssi: -38, obw: '≈ 200 kHz', anom: .1, note: 'wideband FM' },
 { name: 'GSM900 downlink', f: '945.200 MHz', cls: 6, conf: .91, sig: [[.3, .02, 40], [.62, .02, 36]], burst: 1, snr: 17, rssi: -55, obw: '≈ 200 kHz', anom: .14, note: 'GMSK · TDMA bursts' },
 { name: 'QPSK test link', f: '433.920 MHz', cls: 1, conf: .97, sig: [[.5, .03, 46]], snr: 21, rssi: -47, obw: '≈ 150 kHz', anom: .1, note: 'bench signal' },
 { name: 'Meteor-M2 LRPT', f: '137.900 MHz', cls: 7, conf: .41, sig: [[.5, .025, 22]], snr: 9, rssi: -71, obw: '≈ 120 kHz', anom: .2, note: 'OQPSK · known v3 weakness → below τ' },
 { name: 'ADS-B', f: '1090.000 MHz', cls: -1, conf: .3, sig: [[.5, .012, 30]], burst: 2, snr: 12, rssi: -60, obw: '≈ 2 MHz', anom: .22, note: 'PPM · not a trained class → KPI only' },
 { name: 'Interference injected', f: '433.920 MHz', cls: 1, conf: .62, sig: [[.5, .03, 44], [.53, .09, 34]], jam: 1, snr: 6, rssi: -41, obw: '≈ 600 kHz', anom: .78, note: 'wideband jammer on top of QPSK' }
];
D.presets = P;
function $(s) { return root.querySelector(s); }
D.init = function (el) {
  root = el; el.innerHTML = `
  <div class="dgrid">
   <div class="dp c12"><div class="dhead"><h2>لوحة التحكم الحية</h2><span class="sim">SIMULATED RF FEED · NOT LIVE HARDWARE</span><div class="presets" id="dPresets">${P.map((p, i) => `<button class="chip" data-p="${i}" aria-pressed="${i === 0}">${p.name}</button>`).join('')}</div></div>
    <div class="cap" style="margin-top:6px">البيانات هنا محاكاة بتطبّق منطق الـ Decision Engine الحقيقي (τ = 0.85 + FSM + Isolation Forest). أرقام الموديل في الكارت تحت حقيقية من تقرير المشروع.</div></div>
   <div class="dp c8"><h4>Spectrum · PSD <span class="tag" id="dFreq">CF 98.500 MHz · SPAN 2.4 MHz</span></h4><canvas id="dSpec" height="210"></canvas></div>
   <div class="dp c4"><h4>التصنيف · 1D-CNN v3 <span class="tag">L3</span></h4><div class="big-class" id="dCls">FM</div><div class="cap" id="dConf" style="margin:2px 0 8px"></div><div id="dProbs"></div></div>
   <div class="dp c8"><h4>Waterfall · STFT <span class="tag">Hann · 1024</span></h4><canvas id="dWf" height="230"></canvas></div>
   <div class="dp c4"><h4>Constellation <span class="tag">I/Q</span></h4><canvas id="dConst" height="230"></canvas></div>
   <div class="dp c6"><h4>KPIs <span class="tag">L5</span></h4><div class="kpis" id="dKpi"></div><div class="cap" style="margin-top:6px">RSSI بوحدة dBFS نسبية (من غير معايرة)، مش dBm.</div></div>
   <div class="dp c6"><h4>Decision Engine <span class="tag">L4</span></h4><div class="fsm" id="dFsm"><span class="st" data-s="NORMAL">NORMAL</span><span>→</span><span class="st" data-s="SUSPECT">SUSPECT</span><span>→</span><span class="st" data-s="ALERT">ALERT</span><span class="st" data-s="UNCERTAIN">UNCERTAIN</span></div>
    <div class="probrow top" style="grid-template-columns:90px minmax(0,1fr) 60px;margin-top:10px"><span>confidence</span><div class="bar" style="position:relative"><i id="dConfBar"></i><span style="position:absolute;left:85%;top:-3px;bottom:-3px;width:2px;background:#ffbe55"></span></div><span class="pct">τ 0.85</span></div>
    <div class="probrow" style="grid-template-columns:90px minmax(0,1fr) 60px"><span>iForest</span><div class="bar"><i id="dAnBar" style="background:#ffbe55"></i></div><span class="pct" id="dAn">0.12</span></div><canvas id="dAnPlot" height="70" style="margin-top:6px"></canvas></div>
   <div class="dp c6"><h4>سجل الأحداث <span class="tag">alerts.log</span></h4><div class="log" id="dLog"></div></div>
   <div class="dp c3"><h4>GPIO <span class="tag">BCM</span></h4><div class="gpio" style="flex-direction:column;gap:10px"><div class="p"><span class="led" id="gOk"></span>GPIO17 · OK</div><div class="p"><span class="led" id="gAl"></span>GPIO27 · ALERT</div><div class="p"><span class="led" id="gBz" style="border-radius:3px"></span>GPIO22 · Buzzer</div><div class="p"><span class="led" id="gLb" style="width:44px;border-radius:4px"></span>GPIO18 · Light bar</div></div></div>
   <div class="dp c3"><h4>الموديل <span class="tag">real figures</span></h4><table class="spec model-card"><tr><td>Model</td><td>1D-CNN v3</td></tr><tr><td>Params</td><td>31,368</td></tr><tr><td>Size</td><td>122.5 KB</td></tr><tr><td>Acc. SNR≥0</td><td>97.32 %</td></tr><tr><td>Input</td><td>(1024, 2)</td></tr></table></div>
  </div>`;
  els = { spec: $('#dSpec'), wf: $('#dWf'), cons: $('#dConst'), an: $('#dAnPlot'), cls: $('#dCls'), conf: $('#dConf'), probs: $('#dProbs'), kpi: $('#dKpi'), log: $('#dLog'), freq: $('#dFreq') };
  els.probs.innerHTML = CL.map(c => `<div class="probrow"><span>${c}</span><div class="bar"><i></i></div><span class="pct">0</span></div>`).join('');
  root.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => D.setPreset(+b.dataset.p)));
  D.setPreset(0);
};
D.setPreset = function (i) { preset = i; root.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === i)); els.freq.textContent = `CF ${P[i].f} · SPAN 2.4 MHz`; log('i', 'TUNE', `${P[i].name} · ${P[i].f} · ${P[i].note}`); };
function log(k, tag, msg) { const d = document.createElement('div'); const now = new Date(); d.innerHTML = `<span>${now.toTimeString().slice(0, 8)}</span><span class="${k}">${tag}</span><span></span>`; d.lastChild.textContent = msg; els.log.prepend(d); while (els.log.children.length > 40) els.log.lastChild.remove(); }
function fit(c) { const w = c.clientWidth, h = c.clientHeight || +c.getAttribute('height'); const pr = Math.min(window.devicePixelRatio || 1, 2); if (c.width !== Math.round(w * pr)) { c.width = Math.round(w * pr); c.height = Math.round(h * pr); } const g = c.getContext('2d'); g.setTransform(pr, 0, 0, pr, 0, 0); return [g, w, h]; }
function cmap(v) { const S = [[5, 10, 24], [22, 42, 120], [18, 140, 200], [60, 215, 210], [250, 230, 90], [250, 90, 50]]; v = Math.max(0, Math.min(1, v)) * 5; const i = Math.floor(v), f = v - i, a = S[i], b = S[Math.min(i + 1, 5)]; return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`; }
let wfBuf = null;
D.autoCycle = false;
D.update = function (t) {
  if (!root || root.hidden) return;
  if (D.autoCycle) { const want = Math.floor(t / 3.2) % P.length; if (want !== preset) D.setPreset(want); }
  const p = P[preset], NB = 220, row = new Float32Array(NB), burstOn = !p.burst || (p.burst === 1 ? (t % .577) < .5 : (t % 1.3) < .08);
  for (let i = 0; i < NB; i++) { const x = i / NB; let v = -100 + Math.random() * 4; p.sig.forEach(s => { const d = (x - s[0]) / s[1]; let a = s[2]; if (!burstOn) a *= .15; const pv = -100 + a * Math.exp(-.5 * Math.pow(Math.abs(d), p.cls === 5 ? 3 : 2)) + Math.random() * 2.5; if (pv > v) v = pv; }); if (p.jam) v = Math.max(v, -100 + 30 * (Math.abs(x - .53) < .09 ? 1 : 0) + Math.random() * 6); row[i] = v; }
  // spectrum
  let [g, w, h] = fit(els.spec); g.clearRect(0, 0, w, h); g.fillStyle = '#060c18'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(110,205,255,.12)';
  for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, k * h / 6); g.lineTo(w, k * h / 6); g.stroke(); } for (let k = 1; k < 10; k++) { g.beginPath(); g.moveTo(k * w / 10, 0); g.lineTo(k * w / 10, h); g.stroke(); }
  const yv = v => Math.max(2, Math.min(h - 2, (-35 - v) / 70 * h));
  g.beginPath(); for (let i = 0; i < NB; i++) { const x = i / (NB - 1) * w; i ? g.lineTo(x, yv(row[i])) : g.moveTo(x, yv(row[i])); } g.lineTo(w, h); g.lineTo(0, h); g.closePath(); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(65,240,255,.45)'); gr.addColorStop(1, 'rgba(65,240,255,0)'); g.fillStyle = gr; g.fill();
  g.beginPath(); for (let i = 0; i < NB; i++) { const x = i / (NB - 1) * w; i ? g.lineTo(x, yv(row[i])) : g.moveTo(x, yv(row[i])); } g.strokeStyle = p.jam ? '#ff6b5e' : '#41f0ff'; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = '#93a7cb'; g.font = '11px "JetBrains Mono",monospace'; g.fillText('-35 dBFS', 6, 14); g.fillText('-105', 6, h - 6);
  // waterfall
  [g, w, h] = fit(els.wf); if (!wfBuf || wfBuf.width !== Math.round(w)) { wfBuf = document.createElement('canvas'); wfBuf.width = Math.round(w); wfBuf.height = Math.round(h); const b = wfBuf.getContext('2d'); b.fillStyle = '#050a12'; b.fillRect(0, 0, wfBuf.width, wfBuf.height); }
  const wb = wfBuf.getContext('2d'); wb.drawImage(wfBuf, 0, 0, wfBuf.width, wfBuf.height - 2, 0, 2, wfBuf.width, wfBuf.height - 2); const bw = wfBuf.width / NB; for (let i = 0; i < NB; i++) { wb.fillStyle = cmap((row[i] + 102) / 60); wb.fillRect(i * bw, 0, bw + 1, 2); }
  g.drawImage(wfBuf, 0, 0, w, h);
  // classification with decision logic
  const conf = Math.max(.05, Math.min(.995, p.conf + (Math.random() - .5) * .04)); const probs = CL.map((c, i) => i === p.cls ? conf : (1 - conf) / 7 * (.4 + Math.random() * 1.2));
  const s = probs.reduce((a, b) => a + b, 0); probs.forEach((v, i) => probs[i] = v / s);
  let top = 0; probs.forEach((v, i) => { if (v > probs[top]) top = i; });
  els.cls.textContent = p.cls < 0 ? 'UNKNOWN' : CL[top]; els.cls.style.color = probs[top] < .85 ? '#ffbe55' : '#fff';
  els.conf.textContent = probs[top] < .85 ? `ثقة ${(probs[top] * 100).toFixed(1)}% أقل من τ = 0.85 → مفيش قرار` : `ثقة ${(probs[top] * 100).toFixed(1)}% · ${p.note}`;
  [...els.probs.children].forEach((r, i) => { r.classList.toggle('top', i === top); r.querySelector('i').style.width = (probs[i] * 100).toFixed(1) + '%'; r.querySelector('.pct').textContent = (probs[i] * 100).toFixed(1); });
  // constellation
  [g, w, h] = fit(els.cons); g.fillStyle = 'rgba(6,12,24,.35)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(110,205,255,.15)'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  const R = Math.min(w, h) * .36, nz = 1 / Math.pow(10, p.snr / 20) * .9; g.fillStyle = p.jam ? 'rgba(255,107,94,.8)' : 'rgba(65,240,255,.85)';
  for (let k = 0; k < 140; k++) { let x, y; const c = p.cls;
    if (c === 1 || c === 7) { x = Math.random() < .5 ? .7 : -.7; y = Math.random() < .5 ? .7 : -.7; } else if (c === 0) { x = Math.random() < .5 ? 1 : -1; y = 0; }
    else if (c === 5 || c === 6 || c < 0) { const a = Math.random() * 6.283; x = Math.cos(a) * .85; y = Math.sin(a) * .85; } else { const a = (Math.floor(Math.random() * 8)) * Math.PI / 4; x = Math.cos(a); y = Math.sin(a); }
    if (p.jam) { x += (Math.random() - .5) * .9; y += (Math.random() - .5) * .9; }
    x += (Math.random() + Math.random() - 1) * nz; y += (Math.random() + Math.random() - 1) * nz; g.fillRect(w / 2 + x * R - 1.2, h / 2 - y * R - 1.2, 2.4, 2.4); }
  // anomaly + FSM
  anom += ((p.anom + (Math.random() - .5) * .05) - anom) * .12; hist.push(anom); hist.shift();
  $('#dAn').textContent = anom.toFixed(2); $('#dAnBar').style.width = (anom * 100).toFixed(0) + '%'; $('#dConfBar').style.width = (probs[top] * 100).toFixed(1) + '%';
  [g, w, h] = fit(els.an); g.clearRect(0, 0, w, h); g.fillStyle = '#060c18'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,77,94,.5)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, h * .4); g.lineTo(w, h * .4); g.stroke(); g.setLineDash([]);
  g.beginPath(); hist.forEach((v, i) => { const x = i / (hist.length - 1) * w, y = h * (1 - v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = anom > .6 ? '#ff6b5e' : '#41f0ff'; g.lineWidth = 1.6; g.stroke();
  let next = probs[top] < .85 && anom < .6 ? 'UNCERTAIN' : anom > .6 ? (fsm === 'SUSPECT' || fsm === 'ALERT' ? (++fsmN > 18 ? 'ALERT' : 'SUSPECT') : 'SUSPECT') : 'NORMAL';
  if (anom <= .6) fsmN = 0; if (next !== fsm) { if (next === 'ALERT') { log('a', 'ALERT', `anomaly ${anom.toFixed(2)} · ${p.name} → GPIO27 + buzzer`); lastAlert = t; } else if (next === 'SUSPECT') log('w', 'SUSPECT', `anomaly rising ${anom.toFixed(2)}`); else if (next === 'UNCERTAIN') log('w', 'HOLD', `conf ${(probs[top] * 100).toFixed(0)}% < τ · no decision`); else log('i', 'OK', `${CL[top]} · conf ${(probs[top] * 100).toFixed(0)}%`); fsm = next; }
  root.querySelectorAll('#dFsm .st').forEach(e => { const on = e.dataset.s === fsm; e.className = 'st' + (on ? ' on' + (fsm === 'ALERT' ? ' bad' : fsm === 'NORMAL' ? '' : ' warn') : ''); });
  const blink = (t % .4) < .2;
  $('#gOk').style.background = fsm === 'NORMAL' ? '#3ddc84' : '#123'; $('#gOk').style.boxShadow = fsm === 'NORMAL' ? '0 0 12px #3ddc84' : 'none';
  $('#gAl').style.background = fsm === 'ALERT' && blink ? '#ff4d5e' : '#311'; $('#gAl').style.boxShadow = fsm === 'ALERT' && blink ? '0 0 14px #ff4d5e' : 'none';
  $('#gBz').style.background = fsm === 'ALERT' && blink ? '#ffbe55' : '#221'; $('#gLb').style.background = fsm === 'ALERT' ? (blink ? '#ff4d5e' : '#511') : fsm === 'NORMAL' ? '#41f0ff' : '#ffbe55';
  if (fsm === 'ALERT' && window.AUDIO && t - lastAlert > 2.6 && D.sound) { lastAlert = t; window.AUDIO.sfx('alarm'); }
  els.kpi.innerHTML = [['RSSI', (p.rssi + (Math.random() - .5) * 2).toFixed(1), 'dBFS rel.'], ['SNR', (p.snr + (Math.random() - .5)).toFixed(1), 'dB est.'], ['OBW', p.obw, ''], ['Occupancy', (p.jam ? 64 : 31 + Math.sin(t) * 3).toFixed(0) + '%', 'of span']].map(k => `<div class="kpi"><small>${k[0]}</small><b>${k[1]}</b><em>${k[2]}</em></div>`).join('');
};
return D;
})();
