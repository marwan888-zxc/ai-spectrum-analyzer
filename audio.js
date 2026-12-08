/* audio.js — synthesized trailer SFX + music bed (live or offline-rendered) and the narrator. */
window.AUDIO = (function () {
'use strict';
const A = {};
let ctx = null, bus = null;

function makeBus(c, dest) {
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .25;
  const master = c.createGain(); master.gain.value = .9; master.connect(comp); comp.connect(dest);
  const music = c.createGain(); music.gain.value = .55; music.connect(master);
  const sfx = c.createGain(); sfx.gain.value = .9; sfx.connect(master);
  const voice = c.createGain(); voice.gain.value = 1; voice.connect(master);
  const rev = c.createConvolver(); const len = c.sampleRate * 3.2, ir = c.createBuffer(2, len, c.sampleRate);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = r() * Math.pow(1 - i / len, 3.2); }
  rev.buffer = ir; const revG = c.createGain(); revG.gain.value = .45; rev.connect(revG); revG.connect(master);
  let ns = 5; const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = ((ns = (ns * 16807) % 2147483647) / 2147483647) * 2 - 1;
  return { c, master, music, sfx, voice, rev, noise: nb };
}
function env(g, t, a, peak, d, end) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(end || .0001, .0001), t + a + d); }
function noiseSrc(B, t, dur) { const n = B.c.createBufferSource(); n.buffer = B.noise; n.loop = true; n.start(t, Math.random() * 1.5); n.stop(t + dur + .05); return n; }
function osc(B, type, f, t, dur) { const o = B.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + .05); return o; }
function out(B, node, gain, send) { const g = B.c.createGain(); g.gain.value = gain; node.connect(g); g.connect(B.sfx); if (send) { const s = B.c.createGain(); s.gain.value = send; g.connect(s); s.connect(B.rev); } return g; }

const SFX = {
  whoosh(B, t) { const n = noiseSrc(B, t, 1.1), bp = B.c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(260, t); bp.frequency.exponentialRampToValueAtTime(4200, t + .55); bp.frequency.exponentialRampToValueAtTime(900, t + 1.05);
    const g = B.c.createGain(); env(g, t, .35, .55, .7); n.connect(bp); bp.connect(g); out(B, g, .9, .35); },
  impact(B, t) { const o = osc(B, 'sine', 70, t, 1.6); o.frequency.exponentialRampToValueAtTime(32, t + 1.2); const g = B.c.createGain(); env(g, t, .006, 1, 1.5); o.connect(g); out(B, g, .95, .5);
    const n = noiseSrc(B, t, .5), lp = B.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5000, t); lp.frequency.exponentialRampToValueAtTime(200, t + .4); const g2 = B.c.createGain(); env(g2, t, .003, .6, .45); n.connect(lp); lp.connect(g2); out(B, g2, .7, .6); },
  hit(B, t) { const o = osc(B, 'sine', 140, t, .5); o.frequency.exponentialRampToValueAtTime(42, t + .25); const g = B.c.createGain(); env(g, t, .002, .9, .45); o.connect(g); out(B, g, .8, .2);
    const n = noiseSrc(B, t, .25), hp = B.c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500; const g2 = B.c.createGain(); env(g2, t, .002, .35, .18); n.connect(hp); hp.connect(g2); out(B, g2, .6, .4); },
  braam(B, t) { [55, 55 * 1.5, 110, 55 * 1.007].forEach((f, i) => { const o = osc(B, 'sawtooth', f, t, 3.4); const lp = B.c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6; lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(1400, t + .35); lp.frequency.exponentialRampToValueAtTime(260, t + 3.2);
    const g = B.c.createGain(); env(g, t, .05, i === 3 ? .18 : .22, 3.2); o.connect(lp); lp.connect(g); out(B, g, .8, .7); }); SFX.impact(B, t); },
  rise(B, t) { const d = 2.2, n = noiseSrc(B, t, d), bp = B.c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(7000, t + d);
    const g = B.c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + d * .95); g.gain.linearRampToValueAtTime(0, t + d); n.connect(bp); bp.connect(g); out(B, g, .7, .5);
    const o = osc(B, 'sawtooth', 110, t, d); o.frequency.exponentialRampToValueAtTime(880, t + d); const lp = B.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; const g2 = B.c.createGain(); g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(.12, t + d * .95); g2.gain.linearRampToValueAtTime(0, t + d); o.connect(lp); lp.connect(g2); out(B, g2, .7, .4); },
  servo(B, t) { const o = osc(B, 'square', 160, t, .7); o.frequency.linearRampToValueAtTime(240, t + .6); const lp = B.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const g = B.c.createGain(); env(g, t, .02, .12, .6); o.connect(lp); lp.connect(g); out(B, g, .8, .15);
    [0, .62].forEach(dt => { const n = noiseSrc(B, t + dt, .06), hp = B.c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500; const g2 = B.c.createGain(); env(g2, t + dt, .001, .5, .05); n.connect(hp); hp.connect(g2); out(B, g2, .6, .2); }); },
  warp(B, t) { const o = osc(B, 'sine', 1400, t, 1.4); o.frequency.exponentialRampToValueAtTime(50, t + 1.2); const g = B.c.createGain(); env(g, t, .02, .4, 1.25); o.connect(g); out(B, g, .7, .5); SFX.whoosh(B, t); },
  drop(B, t) { const o = osc(B, 'sine', 90, t, 2); o.frequency.exponentialRampToValueAtTime(28, t + 1.6); const g = B.c.createGain(); env(g, t, .01, .9, 1.8); o.connect(g); out(B, g, .9, .4); },
  alarm(B, t) { for (let i = 0; i < 6; i++) { const tt = t + i * .3, o = osc(B, 'square', 2300, tt, .15); const g = B.c.createGain(); env(g, tt, .004, .16, .14); o.connect(g); out(B, g, .5, .15); } },
  click(B, t) { const o = osc(B, 'sine', 1800, t, .06); const g = B.c.createGain(); env(g, t, .001, .12, .05); o.connect(g); out(B, g, .5, 0); },
  drone() {}
};

/* music: 96 BPM, dark minor progression; intensity 0..1 adds layers */
const BPM = 96, BEAT = 60 / BPM, CH = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function scheduleMusic(B, t0, t1, from, intensityAt) {
  // t0..t1 = context times; from = song time at t0
  const step = BEAT / 4; let k = Math.ceil(from / step);
  for (;; k++) { const st = k * step, ct = t0 + (st - from); if (ct >= t1) break; if (ct < t0 - .001) continue;
    const I = intensityAt(st), bar = Math.floor(st / (BEAT * 4)), chord = CH[Math.floor(bar / 2) % 4], s16 = k % 16;
    if (s16 === 0 && bar % 2 === 0) chord.forEach((m, i) => { [0, 7].forEach(det => { const o = osc(B, 'sawtooth', mtof(m - 12) * (1 + det / 1200), ct, BEAT * 8); const lp = B.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500 + I * 900; const g = B.c.createGain(); g.gain.setValueAtTime(0, ct); g.gain.linearRampToValueAtTime(.035, ct + 1.2); g.gain.linearRampToValueAtTime(0, ct + BEAT * 8); o.connect(lp); lp.connect(g); g.connect(B.music); const sd = B.c.createGain(); sd.gain.value = .5; g.connect(sd); sd.connect(B.rev); }); });
    if (s16 % 2 === 0 && I > .15) { const o = osc(B, 'sawtooth', mtof(chord[0] - 24), ct, step * 1.6); const lp = B.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(220 + I * 500, ct); lp.Q.value = 5; const g = B.c.createGain(); env(g, ct, .005, .16 * I, step * 1.5); o.connect(lp); lp.connect(g); g.connect(B.music); }
    if ((s16 === 0 || s16 === 8 || (s16 === 10 && I > .7)) && I > .35) { const o = osc(B, 'sine', 120, ct, .4); o.frequency.exponentialRampToValueAtTime(40, ct + .18); const g = B.c.createGain(); env(g, ct, .002, .8 * I, .32); o.connect(g); g.connect(B.music); }
    if ((s16 === 4 || s16 === 12) && I > .55) { const n = noiseSrc(B, ct, .25), bp = B.c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; const g = B.c.createGain(); env(g, ct, .002, .25 * I, .2); n.connect(bp); bp.connect(g); g.connect(B.music); const sd = B.c.createGain(); sd.gain.value = .4; g.connect(sd); sd.connect(B.rev); }
    if (I > .45) { const n = noiseSrc(B, ct, .06), hp = B.c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000; const g = B.c.createGain(); env(g, ct, .001, (s16 % 4 === 2 ? .09 : .04) * I, .05); n.connect(hp); hp.connect(g); g.connect(B.music); }
    if (s16 % 4 === 0 && I > .25) { const arp = [0, 12, 7, 12][(k / 4 | 0) % 4]; const o = osc(B, 'triangle', mtof(chord[(k / 4 | 0) % 3] + arp), ct, step * 3); const g = B.c.createGain(); env(g, ct, .004, .05 * I, step * 2.8); o.connect(g); g.connect(B.music); const sd = B.c.createGain(); sd.gain.value = .6; g.connect(sd); sd.connect(B.rev); }
  }
}

/* ---------- live ---------- */
A.unlock = function () { if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); bus = makeBus(ctx, ctx.destination); A.bus = bus; };
A.sfx = function (name, delay) { if (!ctx || !A.sfxOn) return; const f = SFX[name]; if (f) f(bus, ctx.currentTime + (delay || 0) + .01); };
A.H = () => bus ? { B: bus, c: ctx, osc, noiseSrc, env, out } : null;
A.sfxOn = true; A.musicOn = true; A.intensity = .0;
let musicTimer = null, songT = 0, lastCtx = 0;
A.startMusic = function () { if (!ctx || musicTimer) return; songT = 0; lastCtx = ctx.currentTime; let sched = ctx.currentTime;
  musicTimer = setInterval(() => { const now = ctx.currentTime; const ahead = now + .35; if (sched < now) sched = now; if (ahead > sched) { const from = songT + (sched - lastCtx); scheduleMusic(bus, sched, ahead, from, () => A.musicOn ? A.intensity : 0); sched = ahead; } }, 60); };
A.duck = function (on) { if (!bus) return; bus.music.gain.setTargetAtTime(on ? .3 : .55, ctx.currentTime, .25); };

/* ---------- offline soundtrack (used to build the video) ---------- */
A.renderSoundtrack = async function (timeline, total, sr) {
  // timeline: [{start, dur, beats:[{t,s}], intensity}]
  sr = sr || 44100; const oc = new OfflineAudioContext(2, Math.ceil(total * sr), sr), B = makeBus(oc, oc.destination);
  B.music.gain.value = .42;
  const intensityAt = t => { const sc = timeline.find(s => t >= s.start && t < s.start + s.dur); return sc ? sc.intensity : 0; };
  scheduleMusic(B, 0, total, 0, intensityAt);
  timeline.forEach(sc => sc.beats.forEach(b => { const f = SFX[b.s]; if (f && sc.start + b.t < total - .2) f(B, sc.start + b.t + .01); }));
  const buf = await oc.startRendering();
  const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 4, true);
  for (let i = 0, o = 44; i < n; i++, o += 4) { dv.setInt16(o, Math.max(-1, Math.min(1, L[i])) * 32767, true); dv.setInt16(o + 2, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  let bin = ''; const u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); window.__snd = btoa(bin); return window.__snd.length;
};

/* ---------- narrator ---------- */
const N = A.narr = { manifest: {}, voice: null, voices: [], on: true, mode: 'none', cur: null };
N.clean = t => t.replace(/\[[a-z ]+\]\s*/gi, '').trim();
N.split = function (t) { t = N.clean(t); const parts = t.split(/(?<=[\.\?؟!…])\s+/); const out = []; parts.forEach(p => { if (p.length > 120) { const sub = p.split(/(?<=،)\s+/); let buf = ''; sub.forEach(s => { if ((buf + ' ' + s).length > 110 && buf) { out.push(buf.trim()); buf = s; } else buf += ' ' + s; }); if (buf.trim()) out.push(buf.trim()); } else if (p.trim()) out.push(p.trim()); }); return out; };
N.pickVoice = function () {
  if (!('speechSynthesis' in window)) return null; const vs = speechSynthesis.getVoices(); N.voices = vs.filter(v => /^ar/i.test(v.lang));
  const pref = [v => /shakir/i.test(v.name), v => /salma/i.test(v.name), v => /ar[-_]EG/i.test(v.lang) && /natural|online/i.test(v.name), v => /ar[-_]EG/i.test(v.lang), v => /hoda/i.test(v.name), v => /^ar/i.test(v.lang)];
  let saved = null; try { saved = localStorage.getItem('voiceName'); } catch (e) {}
  if (saved) { const v = N.voices.find(x => x.name === saved); if (v) return (N.voice = v); }
  for (const f of pref) { const v = N.voices.find(f); if (v) return (N.voice = v); } return (N.voice = null);
};
N.loadManifest = async function () { if (window.VOICE_MANIFEST) { N.manifest = window.VOICE_MANIFEST; return; } try { const r = await fetch('manifest.json', { cache: 'no-store' }); if (r.ok) N.manifest = await r.json(); } catch (e) { N.manifest = {}; } };
N.stop = function () { if (N.cur) { N.cur.cancelled = true; if (N.cur.audio) { N.cur.audio.pause(); } } N.cur = null; try { speechSynthesis.cancel(); } catch (e) {} A.duck(false); };
N.pause = function (p) { if (!N.cur) return; if (N.cur.audio) { p ? N.cur.audio.pause() : N.cur.audio.play().catch(() => {}); } else { try { p ? speechSynthesis.pause() : speechSynthesis.resume(); } catch (e) {} } };
/* speak(scene, onLine(text|null), onEnd) */
N.speak = function (sc, onLine, onEnd) {
  N.stop(); const lines = N.split(sc.text), job = { cancelled: false }; N.cur = job; const done = () => { if (job.cancelled) return; N.cur = null; A.duck(false); onLine(null); onEnd(); };
  const mf = N.manifest[sc.id];
  if (N.on && mf && mf.file) { const au = new Audio(mf.file); job.audio = au; A.duck(true); N.mode = 'mp3';
    if (ctx && !au._src && location.protocol !== 'file:') { try { const src = ctx.createMediaElementSource(au); src.connect(bus.voice); au._src = src; } catch (e) {} }
    const tot = lines.reduce((a, l) => a + l.length, 0); let lastL = undefined; const tick = () => { if (job.cancelled) return; let cur = null; if (mf.lines) { const L = mf.lines, ct = au.currentTime; for (let j = 0; j < L.length; j++) { const end = j < L.length - 1 ? L[j + 1].t : L[j].t + L[j].d + .5; if (ct >= L[j].t - .05 && ct < end) cur = L[j].text; } } else { const d = au.duration || mf.dur || 1, p = au.currentTime / d; let acc = 0; for (const l of lines) { acc += l.length / tot; if (p <= acc) { cur = l; break; } } } if (cur !== lastL) { lastL = cur; onLine(cur); } if (!au.ended) requestAnimationFrame(tick); };
    au.onended = done; au.onerror = () => { job.audio = null; ttsOrTimer(); }; au.play().then(() => requestAnimationFrame(tick)).catch(() => { job.audio = null; ttsOrTimer(); }); return; }
  ttsOrTimer();
  function ttsOrTimer() {
    if (N.on && N.voice && 'speechSynthesis' in window) { N.mode = 'tts'; A.duck(true); let i = 0;
      const next = () => { if (job.cancelled) return; if (i >= lines.length) return done(); const u = new SpeechSynthesisUtterance(lines[i]); u.voice = N.voice; u.lang = N.voice.lang; u.rate = 1.04; u.pitch = 1; u.volume = 1; onLine(lines[i]);
        let fired = false; const fin = () => { if (fired) return; fired = true; clearTimeout(guard); i++; next(); }; u.onend = fin; u.onerror = fin; const guard = setTimeout(fin, lines[i].length / 9 * 1000 + 2500); speechSynthesis.speak(u); };
      next(); return; }
    N.mode = 'timer'; let i = 0; const next = () => { if (job.cancelled) return; if (i >= lines.length) return done(); onLine(lines[i]); const d = lines[i].length / 13.5 * 1000 + 350; i++; job.timer = setTimeout(next, d); }; next();
  }
};
A.SFX = SFX;
return A;
})();
