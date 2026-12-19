#!/usr/bin/env python3
"""
battery_monitor.py — reads the INA219 on the battery line (I2C 0x40, shunt 0.1 Ω),
publishes /run/battery.json for the dashboard / pi_bridge.py, and shuts the Pi down
cleanly before the 1S3P pack is empty.

Install on the Pi:
    sudo raspi-config nonint do_i2c 0      # enable I2C (GPIO2 = SDA, GPIO3 = SCL)
    pip install smbus2
    sudo cp battery_monitor.py /usr/local/bin/ && sudo chmod +x /usr/local/bin/battery_monitor.py
    sudo cp battery-monitor.service /etc/systemd/system/ && sudo systemctl enable --now battery-monitor

Wiring: INA219 VIN+ → pack B+ (after the BMS), VIN− → power-board BAT+.
Positive current = discharging, negative = charging.
"""
import json, os, subprocess, time
from smbus2 import SMBus

BUS, ADDR, R_SHUNT = 1, 0x40, 0.1
CUTOFF_V = 3.30          # shut down below this (under load) …
CUTOFF_HOLD_S = 30       # … for this long
OUT = '/run/battery.json'
# open-circuit-ish voltage → state of charge for NCR18650B-class cells (rough, under ~0.3C load)
CURVE = [(3.00, 0), (3.30, 5), (3.45, 12), (3.55, 22), (3.62, 32), (3.68, 42), (3.74, 52),
         (3.80, 62), (3.87, 72), (3.95, 82), (4.05, 92), (4.15, 100)]


def soc(v):
    if v <= CURVE[0][0]:
        return 0.0
    for (v0, p0), (v1, p1) in zip(CURVE, CURVE[1:]):
        if v <= v1:
            return p0 + (p1 - p0) * (v - v0) / (v1 - v0)
    return 100.0


def read_word(bus, reg):
    hi, lo = bus.read_i2c_block_data(ADDR, reg, 2)
    return (hi << 8) | lo


def main():
    low_since = None
    with SMBus(BUS) as bus:
        bus.write_i2c_block_data(ADDR, 0x00, [0x19, 0x9F])   # 16 V range, ±320 mV shunt, 12-bit, continuous
        v_f = None
        while True:
            raw_v = read_word(bus, 0x02)
            v = ((raw_v >> 3) * 4) / 1000.0                  # bus voltage, 4 mV LSB
            raw_s = read_word(bus, 0x01)
            if raw_s & 0x8000:
                raw_s -= 1 << 16
            i = raw_s * 10e-6 / R_SHUNT                      # shunt 10 µV LSB → A
            v_f = v if v_f is None else 0.85 * v_f + 0.15 * v
            state = {'v': round(v_f, 3), 'i': round(i, 3), 'w': round(v_f * i, 2),
                     'pct': round(soc(v_f), 1), 'charging': i < -0.05, 't': int(time.time())}
            tmp = OUT + '.tmp'
            with open(tmp, 'w') as f:
                json.dump(state, f)
            os.replace(tmp, OUT)
            if v_f < CUTOFF_V and not state['charging']:
                low_since = low_since or time.time()
                if time.time() - low_since > CUTOFF_HOLD_S:
                    subprocess.call(['sync'])
                    subprocess.call(['shutdown', '-h', 'now'])
                    return
            else:
                low_since = None
            time.sleep(1)


if __name__ == '__main__':
    main()
