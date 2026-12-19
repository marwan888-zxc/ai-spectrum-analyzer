#!/usr/bin/env python3
"""
pi_bridge.py - streams the live spectrum + AI decision from the RTL-SDR to the
presentation site (Live mode) over WebSocket.

On the Raspberry Pi:
    pip install pyrtlsdr numpy websockets tflite-runtime
    python3 pi_bridge.py --freq 945e6 --model model_v3.tflite
Then in the site: X -> "Live من الـ Pi" -> ws://<pi-ip>:8765 -> connect.

Message (JSON, ~10 per second):
    {f0, fs, psd[512] (dBFS), rssi, snr, unit, cls, conf, probs[8], alert, battery}
"""
import argparse, asyncio, json
import numpy as np
from rtlsdr import RtlSdr
import websockets

CLASSES = ['BPSK', 'QPSK', 'PSK8', 'QAM16', 'QAM64', 'FM', 'GMSK', 'OQPSK']
TAU = 0.85          # confidence threshold (same as the decision engine)
NFFT = 512


def load_model(path):
    if not path:
        return None
    try:
        try:
            from tflite_runtime.interpreter import Interpreter
        except ImportError:
            from tensorflow.lite.python.interpreter import Interpreter
        it = Interpreter(model_path=path)
        it.allocate_tensors()
        print('[ok] model loaded:', path)
        return it
    except Exception as e:  # keep streaming the spectrum even without a model
        print('[warn] model not loaded:', e)
        return None


def classify(it, iq):
    """Same preprocessing contract as training: DC removal + per-frame RMS normalisation."""
    if it is None:
        return None, None, None
    x = iq[:1024] - np.mean(iq[:1024])
    x = x / max(float(np.sqrt(np.mean(np.abs(x) ** 2))), 1e-12)
    frame = np.stack([x.real, x.imag], axis=-1).astype(np.float32)[None, ...]   # (1, 1024, 2)
    inp, out = it.get_input_details()[0], it.get_output_details()[0]
    if inp['dtype'] == np.int8:
        s, z = inp['quantization']
        frame = np.clip(np.round(frame / s + z), -128, 127).astype(np.int8)
    it.set_tensor(inp['index'], frame)
    it.invoke()
    p = it.get_tensor(out['index'])[0].astype(np.float32)
    if out['dtype'] == np.int8:
        s, z = out['quantization']
        p = (p - z) * s
    k = int(np.argmax(p))
    return CLASSES[k], float(p[k]), [float(v) for v in p]


def read_battery():
    """Latest reading written by battery_monitor.py (None if it is not running)."""
    try:
        with open('/run/battery.json') as f:
            return json.load(f)
    except Exception:
        return None


def psd_db(iq):
    w = np.hanning(NFFT)
    segs = iq[: (len(iq) // NFFT) * NFFT].reshape(-1, NFFT) * w
    P = np.mean(np.abs(np.fft.fftshift(np.fft.fft(segs, axis=1), axes=1)) ** 2, axis=0) / np.sum(w ** 2) / NFFT
    return 10 * np.log10(P + 1e-15)


class Decision:
    """FSM: an alert needs 3 consecutive anomalous frames; it clears after 8 calm ones."""
    def __init__(self):
        self.base, self.n, self.bad, self.calm, self.low, self.alert = None, 0, 0, 0, 0, None

    def step(self, floor_db, conf):
        if self.n < 40:                                   # learn the quiet noise floor first
            self.base = floor_db if self.base is None else 0.9 * self.base + 0.1 * floor_db
            self.n += 1
            return None
        d_nf = floor_db - self.base
        self.low = self.low + 1 if (conf is not None and conf < TAU) else 0
        anomalous = d_nf > 6 or self.low >= 5
        self.bad, self.calm = (self.bad + 1, 0) if anomalous else (0, self.calm + 1)
        if self.alert is None and self.bad >= 3:
            self.alert = 'JAMMING · BARRAGE (ΔNF %+.1f dB)' % d_nf if d_nf > 6 else 'UNKNOWN SIGNAL (conf < 0.85)'
        elif self.alert and self.calm >= 8:
            self.alert = None
        return self.alert


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--freq', type=float, default=945e6)
    ap.add_argument('--rate', type=float, default=2.4e6)
    ap.add_argument('--gain', default='auto')
    ap.add_argument('--ppm', type=int, default=0)
    ap.add_argument('--bw', type=float, default=200e3, help='signal bandwidth used for the SNR estimate')
    ap.add_argument('--model', default='')
    ap.add_argument('--port', type=int, default=8765)
    ap.add_argument('--gpio', action='store_true', help='drive the LEDs/buzzer (GPIO17/27/22)')
    a = ap.parse_args()

    sdr = RtlSdr()
    sdr.sample_rate, sdr.center_freq = a.rate, a.freq
    sdr.gain = 'auto' if a.gain == 'auto' else float(a.gain)
    if a.ppm:
        sdr.freq_correction = a.ppm
    model, fsm, clients = load_model(a.model), Decision(), set()

    leds = None
    if a.gpio:
        try:
            from gpiozero import LED, Buzzer
            leds = (LED(17), LED(27), Buzzer(22))
        except Exception as e:
            print('[warn] GPIO disabled:', e)

    async def handler(ws, path=None):
        clients.add(ws)
        try:
            await ws.wait_closed()
        finally:
            clients.discard(ws)

    await websockets.serve(handler, '0.0.0.0', a.port)
    print('[ok] streaming %.3f MHz on ws://<pi-ip>:%d' % (a.freq / 1e6, a.port))
    loop = asyncio.get_running_loop()
    f = (np.arange(NFFT) - NFFT / 2) / NFFT * a.rate
    inband = np.abs(f) <= a.bw / 2
    try:
        while True:
            iq = await loop.run_in_executor(None, sdr.read_samples, 131072)
            P = psd_db(iq)
            lin = 10 ** (P / 10)
            noise = float(np.median(lin[~inband]))
            snr = 10 * np.log10(max(float(np.mean(lin[inband])) / max(noise, 1e-15) - 1, 1e-3))
            rssi = 10 * np.log10(float(np.mean(np.abs(iq) ** 2)) + 1e-15)
            cls, conf, probs = classify(model, iq)
            alert = fsm.step(10 * np.log10(noise), conf)
            if cls is not None and conf < TAU:
                cls = 'UNKNOWN'
            if leds:
                leds[0].value, leds[1].value, leds[2].value = (alert is None), (alert is not None), (alert is not None)
            msg = json.dumps({'f0': a.freq, 'fs': a.rate, 'psd': [round(float(v), 1) for v in P], 'rssi': rssi, 'snr': snr,
                              'unit': 'dBFS', 'cls': cls or 'NO MODEL', 'conf': conf, 'probs': probs, 'alert': alert,
                              'battery': read_battery()})
            for ws in list(clients):
                try:
                    await ws.send(msg)
                except Exception:
                    clients.discard(ws)
    finally:
        sdr.close()


if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
