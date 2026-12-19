#!/usr/bin/env python3
"""
cad.py — parametric enclosure for the AI Spectrum Analyzer (Design D3 · Compact Panel)
with an internal 3 x 18650 battery bay.

Run:   pip install manifold3d numpy
       python3 cad.py            -> writes stl/*.stl, drawings/*.svg, parts.json

Coordinate system (mm), same as the 3D model on the site:
  x : -105 … +105  (left → right, seen from the front)
  y :    0 … 150   (bottom → top)
  z :    0 … 38    (back face → front face)

All dimensions below are the single source of truth. Measure your own parts with
calipers before printing — especially the power-bank board (P_BOARD_*) and the LCD.
"""
import json, math, os, struct
import numpy as np
from manifold3d import Manifold as M, CrossSection as CS, JoinType

# ---------------------------------------------------------------- parameters
W, H, D = 210.0, 150.0, 38.0          # outside envelope
R_OUT = 12.0                          # corner radius
WALL = 2.5                            # side walls
T_BACK = 3.0                          # back plate
T_FRONT = 3.0                         # front plate
Z_TRAY = D - T_FRONT                  # tray height 35

# LCD — Waveshare 7inch HDMI LCD (C): 164.90 x 106.96 x 8, active 154.21 x 85.92
LCD_W, LCD_H, LCD_D = 164.90, 106.96, 8.0
LCD_CY = H - 12.0 - LCD_H / 2          # 84.52
WIN_W, WIN_H, WIN_R = 158.0, 90.0, 2.0  # front window

# Raspberry Pi 4 (85 x 56), mounted component-side toward the back plate
PI_CX, PI_CY = -45.0, 109.0
PI_PCB_Z = 23.1                       # component-side face of the PCB (standoff top)
PI_HOLES = [(3.5, 3.5), (61.5, 3.5), (3.5, 52.5), (61.5, 52.5)]

# battery: 3 x NCR18650B (max Ø18.5 x 65.3 mm with tube) in 1S3P
CELL_D, CELL_L = 18.5, 65.3
CELL_N = 3
CELL_PITCH = 19.6
CELL_Y0 = 14.0                        # centre of the lowest cell
CELL_X0, CELL_X1 = -28.0, 41.0        # inner length 69 (cells + nickel strips + fish paper)
CELL_FLOOR = 1.2                      # plastic under the cells
CELL_CZ = T_BACK + CELL_FLOOR + CELL_D / 2   # 13.45 → cell top at 22.70

# power-bank board (IP5328P class, 65 x 32.5 mm) slides into printed rails
P_BOARD_X0, P_BOARD_X1 = -101.5, -36.5
P_BOARD_Y0, P_BOARD_Y1 = 14.0, 46.5
P_BOARD_Z = 5.0                       # underside of the PCB
P_BOARD_T = 1.6
USBC_Y, USBC_Z = 30.25, 9.0           # charge port cut in the left wall
BTN_Y, BTN_Z = 58.0, 14.0             # power button (Ø7 panel push-button)

# misc
SCREW_BOSSES = [(-97, 8), (97, 8), (-97, 142), (97, 142)]   # M3 heat-set inserts
VESA = [(-37.5, 70.0), (37.5, 70.0), (-37.5, 145.0), (37.5, 145.0)]  # 75 x 75, M4 inserts
SMA_X, SMA_Z = 85.0, 19.0
LEDS = [(-88, 18), (-76, 18), (-64, 18)]
BUZZER = (86.0, 16.0)
LIGHTBAR = (0.0, 143.6, 120.0, 2.4)
HINGE_Y, HINGE_Z = 100.0, -4.0
SDR_SADDLES = [(30.0, 110.0), (60.0, 110.0)]
LCD_CLAMP_BOSSES = [(-88, 40), (88, 40), (-88, 128), (88, 128)]

SEG = 64
OUT = os.path.dirname(os.path.abspath(__file__))


# ---------------------------------------------------------------- helpers
def rrect(w, h, r):
    r = min(r, w / 2 - .01, h / 2 - .01)
    return CS.square([w - 2 * r, h - 2 * r], True).offset(r, JoinType.Round, 2.0, SEG)


def slab(w, h, r, z0, z1, cx=0.0, cy=0.0):
    return M.extrude(rrect(w, h, r), z1 - z0).translate([cx, cy, z0])


def box(x0, x1, y0, y1, z0, z1):
    return M.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0])


def cylz(x, y, r, z0, z1, seg=48):
    return M.cylinder(z1 - z0, r, r, seg).translate([x, y, z0])


def cylx(y, z, r, x0, x1, seg=64):
    return M.cylinder(x1 - x0, r, r, seg).rotate([0, 90, 0]).translate([x0, y, z])


def cyly(x, z, r, y0, y1, seg=48):
    return M.cylinder(y1 - y0, r, r, seg).rotate([-90, 0, 0]).translate([x, y0, z])


def union(parts):
    from manifold3d import OpType
    return M.batch_boolean(list(parts), OpType.Add)


def write_stl(m, path):
    mesh = m.to_mesh()
    v = np.asarray(mesh.vert_properties, dtype=np.float32)[:, :3]
    t = np.asarray(mesh.tri_verts, dtype=np.int64)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    n = np.cross(b - a, c - a); n /= (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
    data = np.zeros(len(t), dtype=[('n', '<f4', 3), ('a', '<f4', 3), ('b', '<f4', 3), ('c', '<f4', 3), ('x', '<u2')])
    data['n'], data['a'], data['b'], data['c'] = n, a, b, c
    with open(path, 'wb') as f:
        f.write(b'AI Spectrum Analyzer D3'.ljust(80, b' ')); f.write(struct.pack('<I', len(t))); f.write(data.tobytes())


def pi_world(hx, hy):
    """Pi hole (board coords, origin bottom-left, 85x56) → device xy (board flipped about x)."""
    return PI_CX + (hx - 42.5), PI_CY - (hy - 28.0)


def keepout(x, y, w, h):
    """True if a vent slot centred at x,y (w x h) would hit an internal feature."""
    feats = [(px, py, 5.5) for px, py in (pi_world(*p) for p in PI_HOLES)]
    feats += [(sx, sy, 9.0) for sx, sy in SDR_SADDLES] + [(vx, vy, 7.5) for vx, vy in VESA]
    for fx, fy, fr in feats:
        if abs(x - fx) < w / 2 + fr and abs(y - fy) < h / 2 + fr:
            return True
    if abs(y - HINGE_Y) < h / 2 + 6 and 22 < abs(x) < 46:      # hinge brackets
        return True
    return False


# ---------------------------------------------------------------- parts
def back_shell():
    outer = slab(W, H, R_OUT, 0, Z_TRAY, 0, H / 2)
    cavity = slab(W - 2 * WALL, H - 2 * WALL, R_OUT - WALL, T_BACK, Z_TRAY + 1, 0, H / 2)
    s = outer - cavity
    add, cut = [], []
    # screw bosses (merge into the corners) — M3 inserts Ø4.0 x 6
    for x, y in SCREW_BOSSES:
        add.append(cylz(x, y, 4.0, T_BACK - .01, Z_TRAY))
        cut.append(cylz(x, y, 2.0, Z_TRAY - 6, Z_TRAY + 1))
    # VESA 75 bosses — M4 inserts Ø5.6 x 6
    for x, y in VESA:
        add.append(cylz(x, y, 5.0, T_BACK - .01, T_BACK + 6))
        cut.append(cylz(x, y, 2.8, -1, T_BACK + 6.5))
    # Pi standoffs — M2.5 inserts Ø3.6
    for hx, hy in PI_HOLES:
        x, y = pi_world(hx, hy)
        add.append(cylz(x, y, 3.0, T_BACK - .01, PI_PCB_Z))
        cut.append(cylz(x, y, 1.8, PI_PCB_Z - 5, PI_PCB_Z + 1))
    # SDR saddles (foam pad on top)
    for x, y in SDR_SADDLES:
        add.append(box(x - 3, x + 3, y - 17, y + 17, T_BACK - .01, 13.0))
        cut.append(cylx(y, 19.0, 15.2, x - 4, x + 4))
    # battery cradle 1S3P
    yb0 = CELL_Y0 - CELL_D / 2 - 1.0
    yb1 = CELL_Y0 + (CELL_N - 1) * CELL_PITCH + CELL_D / 2 + 1.0
    add.append(box(CELL_X0 - 2, CELL_X1 + 2, yb0, yb1, T_BACK - .01, CELL_CZ))
    for i in range(CELL_N):
        cut.append(cylx(CELL_Y0 + i * CELL_PITCH, CELL_CZ, CELL_D / 2 + .25, CELL_X0, CELL_X1))
    for sx in (-8.0, 26.0):                               # velcro / strap tunnels (12 x 3)
        cut.append(box(sx - 6, sx + 6, yb0 - 1, yb1 + 1, T_BACK + .2, T_BACK + 3.2))
    cut.append(box(CELL_X0 - 3, CELL_X0 + 6, yb0 + 2, yb1 - 2, CELL_CZ - 4, CELL_CZ + 1))   # wire exits
    # power-board rails with 1.8 mm grooves
    for ya, yb, gy0, gy1 in ((P_BOARD_Y0 - 3.5, P_BOARD_Y0 + .5, P_BOARD_Y0 - .5, P_BOARD_Y0 + .6),
                             (P_BOARD_Y1 - .5, P_BOARD_Y1 + 3.5, P_BOARD_Y1 - .6, P_BOARD_Y1 + .5)):
        add.append(box(P_BOARD_X0, P_BOARD_X1, ya, yb, T_BACK - .01, P_BOARD_Z + P_BOARD_T + 1.6))
        cut.append(box(P_BOARD_X0 - 1, P_BOARD_X1 + 1, gy0, gy1, P_BOARD_Z - .05, P_BOARD_Z + P_BOARD_T + .25))
    add.append(box(P_BOARD_X1 + .3, P_BOARD_X1 + 2.3, P_BOARD_Y0 + 4, P_BOARD_Y1 - 4, T_BACK - .01, P_BOARD_Z + .6))  # end stop
    # hinge brackets on the outside (kickstand pin Ø4)
    for sgn in (-1, 1):
        add.append(box(sgn * 25 if sgn > 0 else -43, 43 if sgn > 0 else -25, HINGE_Y - 4.5, HINGE_Y + 4.5, -7, .01))
    cut.append(cylx(HINGE_Y, HINGE_Z, 2.1, -50, 50))
    s = union([s] + add)
    # back vents: 2 rows x 21 slots 3 x 14 behind the Pi / SDR
    for yv in (108.0, 128.0):
        for i in range(21):
            xv = -90 + i * 9
            if not keepout(xv, yv, 3, 14):
                cut.append(slab(3, 14, 1.5, -1, T_BACK + 1, xv, yv))
    # wall openings
    cut.append(M.extrude(rrect(11, 5, 2.4), 10).rotate([0, -90, 0]).translate([-W / 2 + 4, USBC_Y, USBC_Z]))  # USB-C (charge)
    cut.append(cylx(BTN_Y, BTN_Z, 3.6, -W / 2 - 1, -W / 2 + WALL + 1))                                           # power button
    cut.append(cyly(SMA_X, SMA_Z, 3.3, H - WALL - 1, H + 1))                                                    # SMA bulkhead
    s = s - union(cut)
    return s


def front_shell():
    p = slab(W, H, R_OUT, Z_TRAY, D, 0, H / 2)
    add = []
    # locating lip that keys into the tray (0.3 mm clearance)
    lip_o = slab(W - 2 * WALL - .6, H - 2 * WALL - .6, R_OUT - WALL - .3, Z_TRAY - 2, Z_TRAY + .01, 0, H / 2)
    lip_i = slab(W - 2 * WALL - 3.0, H - 2 * WALL - 3.0, R_OUT - WALL - 1.5, Z_TRAY - 3, Z_TRAY + 1, 0, H / 2)
    lip = lip_o - lip_i
    for x, y in SCREW_BOSSES:                                     # notch the lip at the bosses
        lip = lip - cylz(x, y, 5.0, Z_TRAY - 3, Z_TRAY + 1)
    add.append(lip)
    for x, y in LCD_CLAMP_BOSSES:                                 # bosses for the LCD clamps (M2.5)
        add.append(cylz(x, y, 3.5, Z_TRAY - 6, Z_TRAY + .01))
    p = union([p] + add)
    cut = [slab(WIN_W, WIN_H, WIN_R, Z_TRAY - 7, D + 1, 0, LCD_CY),
           slab(LCD_W + .6, LCD_H + .6, 1.0, Z_TRAY - 7, Z_TRAY + 1.0, 0, LCD_CY),   # LCD pocket 1 mm deep
           slab(LIGHTBAR[2], LIGHTBAR[3], 1.1, Z_TRAY - 3, D + 1, LIGHTBAR[0], LIGHTBAR[1])]
    for x, y in LCD_CLAMP_BOSSES:
        cut.append(cylz(x, y, 1.8, Z_TRAY - 7, Z_TRAY - 1))
    for x, y in LEDS:
        cut.append(cylz(x, y, 2.6, Z_TRAY - 3, D + 1))
    for x, y in SCREW_BOSSES:                                      # M3 countersunk
        cut.append(cylz(x, y, 1.7, Z_TRAY - 3, D + 1))
        cut.append(M.cylinder(1.8, 1.7, 3.3, 32).translate([x, y, D - 1.8 + .001]))
    bx, by = BUZZER; pitch = 2.9
    for j in range(-6, 7):
        for i in range(-6, 7):
            x = i * pitch + (pitch / 2 if j & 1 else 0); y = j * pitch * .866
            if math.hypot(x, y) < 8 - 1.2:
                cut.append(cylz(bx + x, by + y, .55, Z_TRAY - 1, D + 1, 12))
    return p - union(cut)


def kickstand():
    w, L, t = 100.0, 104.0, 4.0
    plate = slab(w, L, 6, 0, t, 0, -L / 2)
    knuckle = cylx(0, t / 2 + 1.0, 4.5, -24.5, 24.5) + box(-24.5, 24.5, -6, 0, 0, t)
    k = plate + knuckle
    k = k - box(-51, -24.5, -5.5, 6, -1, 10) - box(24.5, 51, -5.5, 6, -1, 10)   # clear the brackets
    k = k - cylx(0, t / 2 + 1.0, 2.15, -30, 30)                                   # Ø4 pin
    k = k - box(-46, 46, -L + 2, -L + 5, t - 1.6, t + 1)                          # rubber strip groove 3 mm
    return k


def lcd_clamp():
    c = slab(18, 8, 2, 0, 2.0) - cylz(-5, 0, 1.4, -1, 3)
    return c


def battery_spacer():
    """Fish-paper / insulator end cap printed in TPU or PETG (2 per pack)."""
    w = CELL_N * CELL_PITCH + 2
    s = box(-1, 1, -w / 2, w / 2, 0, CELL_D + 2)
    for i in range(CELL_N):
        s = s - cylx(-w / 2 + 1 + CELL_D / 2 + .55 + i * CELL_PITCH, CELL_D / 2 + 1, 4.0, -2, 2)
    return s


# ---------------------------------------------------------------- drawings
def svg_layout(path):
    S = 4.0
    pad = 120
    Wp, Hp = W * S + pad * 2, H * S + pad * 2 + 30
    X = lambda x: pad + (x + W / 2) * S
    Y = lambda y: pad + (H - y) * S
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {Wp:.0f} {Hp:.0f}" font-family="Consolas,monospace" font-size="13">',
         '<rect width="100%" height="100%" fill="#0b1224"/>',
         '<style>.o{fill:none;stroke:#93a7cb;stroke-width:2}.p{stroke-width:1.5}.d{stroke:#ffbe55;stroke-width:1}.t{fill:#eaf3ff}.k{fill:#93a7cb}</style>']
    def rect(x0, y0, x1, y1, col, lab=None, sub=None, rx=2, op=.18):
        o.append(f'<rect x="{X(x0):.1f}" y="{Y(y1):.1f}" width="{(x1 - x0) * S:.1f}" height="{(y1 - y0) * S:.1f}" rx="{rx * S:.1f}" fill="{col}" fill-opacity="{op}" stroke="{col}" class="p"/>')
        if lab:
            o.append(f'<text x="{X((x0 + x1) / 2):.1f}" y="{Y((y0 + y1) / 2) - (4 if sub else -4):.1f}" text-anchor="middle" class="t" font-weight="700">{lab}</text>')
        if sub:
            o.append(f'<text x="{X((x0 + x1) / 2):.1f}" y="{Y((y0 + y1) / 2) + 14:.1f}" text-anchor="middle" class="k" font-size="11">{sub}</text>')
    def dim(x0, y0, x1, y1, txt, off=0, vert=False):
        if vert:
            xx = X(x0) + off
            o.append(f'<line x1="{xx}" y1="{Y(y0)}" x2="{xx}" y2="{Y(y1)}" class="d"/><text x="{xx - 6}" y="{(Y(y0) + Y(y1)) / 2}" fill="#ffbe55" text-anchor="middle" transform="rotate(-90 {xx - 6} {(Y(y0) + Y(y1)) / 2})">{txt}</text>')
        else:
            yy = Y(y0) + off
            o.append(f'<line x1="{X(x0)}" y1="{yy}" x2="{X(x1)}" y2="{yy}" class="d"/><text x="{(X(x0) + X(x1)) / 2}" y="{yy - 6}" fill="#ffbe55" text-anchor="middle">{txt}</text>')
    o.append(f'<rect x="{X(-W / 2)}" y="{Y(H)}" width="{W * S}" height="{H * S}" rx="{R_OUT * S}" class="o"/>')
    o.append(f'<rect x="{X(-W / 2 + WALL)}" y="{Y(H - WALL)}" width="{(W - 2 * WALL) * S}" height="{(H - 2 * WALL) * S}" rx="{(R_OUT - WALL) * S}" class="o" stroke-dasharray="6 5" stroke-opacity=".5"/>')
    rect(-LCD_W / 2, LCD_CY - LCD_H / 2, LCD_W / 2, LCD_CY + LCD_H / 2, '#41f0ff', None, None, 1, .05)
    o.append(f'<text x="{X(0)}" y="{Y(LCD_CY + LCD_H / 2) + 16}" text-anchor="middle" fill="#41f0ff" font-size="12">LCD 164.9 × 106.96 (z 27–35) — outline only</text>')
    rect(PI_CX - 42.5, PI_CY - 28, PI_CX + 42.5, PI_CY + 28, '#3ddc84', 'Raspberry Pi 4', '85 × 56 · z 7–24.5')
    rect(5, 95, 80, 125, '#a07cff', 'RTL-SDR V3', '≈ 75 × 30 · z 14–24')
    yb0 = CELL_Y0 - CELL_D / 2
    for i in range(CELL_N):
        cy = CELL_Y0 + i * CELL_PITCH
        rect(CELL_X0 + 1.85, cy - CELL_D / 2, CELL_X0 + 1.85 + CELL_L, cy + CELL_D / 2, '#ff5bd6', f'18650 #{i + 1}', 'Ø18.5 × 65.3', CELL_D / 2)
    rect(P_BOARD_X0, P_BOARD_Y0, P_BOARD_X1, P_BOARD_Y1, '#ffbe55', 'Power board', 'IP5328P · 65 × 32.5')
    rect(-98, 52, -68, 62, '#ff4d5e', 'BMS 1S', None)
    rect(-64, 47, -44, 65, '#ff4d5e', 'INA219', None)
    for x, y in VESA:
        o.append(f'<circle cx="{X(x)}" cy="{Y(y)}" r="{5 * S}" fill="none" stroke="#eaf3ff" stroke-opacity=".6"/><circle cx="{X(x)}" cy="{Y(y)}" r="{2.8 * S}" fill="#eaf3ff" fill-opacity=".25"/>')
    for x, y in SCREW_BOSSES:
        o.append(f'<circle cx="{X(x)}" cy="{Y(y)}" r="{4 * S}" fill="#93a7cb" fill-opacity=".3"/>')
    o.append(f'<rect x="{X(-W / 2) - 8}" y="{Y(USBC_Y + 2.5)}" width="12" height="{5 * S}" fill="#ffbe55"/><text x="{X(-W / 2) - 12}" y="{Y(USBC_Y) + 4}" text-anchor="end" fill="#ffbe55">USB-C charge</text>')
    o.append(f'<circle cx="{X(-W / 2) - 2}" cy="{Y(BTN_Y)}" r="10" fill="#3ddc84"/><text x="{X(-W / 2) - 16}" y="{Y(BTN_Y) + 4}" text-anchor="end" fill="#3ddc84">PWR</text>')
    o.append(f'<circle cx="{X(SMA_X)}" cy="{Y(H) - 2}" r="12" fill="#ffbe55"/><text x="{X(SMA_X)}" y="{Y(H) - 20}" text-anchor="middle" fill="#ffbe55">SMA</text>')
    dim(-W / 2, 0, W / 2, 0, '210', 36)
    dim(W / 2, 0, W / 2, H, '150', 40, True)
    dim(CELL_X0, yb0 - 1, CELL_X1, yb0 - 1, '69 (battery bay)', 22)
    dim(P_BOARD_X0, P_BOARD_Y0, P_BOARD_X1, P_BOARD_Y0, '65', 22)
    dim(-W / 2, 70, -W / 2, 145, '75 VESA', -40, True)
    o.append(f'<text x="{pad}" y="{Hp - 18}" class="k">View from the FRONT with front shell + LCD removed · scale 4 px/mm · units mm</text></svg>')
    open(path, 'w').write('\n'.join(o))


def svg_section(path):
    S = 9.0; pad = 60
    Wp, Hp = 150 * S + pad * 2, D * S + pad * 2 + 40
    X = lambda y: pad + y * S
    Z = lambda z: pad + (D - z) * S
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {Wp:.0f} {Hp:.0f}" font-family="Consolas,monospace" font-size="15">',
         '<rect width="100%" height="100%" fill="#0b1224"/>']
    def r(y0, y1, z0, z1, col, lab):
        o.append(f'<rect x="{X(y0)}" y="{Z(z1)}" width="{(y1 - y0) * S}" height="{(z1 - z0) * S}" fill="{col}" fill-opacity=".25" stroke="{col}"/>')
        if lab:
            o.append(f'<text x="{X((y0 + y1) / 2)}" y="{Z((z0 + z1) / 2) + 5}" text-anchor="middle" fill="#eaf3ff" font-size="13">{lab}</text>')
    r(0, 150, 0, 3, '#93a7cb', 'back plate 3')
    r(0, 150, 35, 38, '#93a7cb', 'front 3')
    r(0, 2.5, 3, 35, '#93a7cb', None); r(147.5, 150, 3, 35, '#93a7cb', None)
    r(LCD_CY - LCD_H / 2, LCD_CY + LCD_H / 2, 27, 35, '#41f0ff', 'LCD 8')
    r(PI_CY - 28, PI_CY + 28, 7, 24.5, '#3ddc84', 'Pi 4 (components ↓)')
    for i in range(CELL_N):
        cy = CELL_Y0 + i * CELL_PITCH
        o.append(f'<circle cx="{X(cy)}" cy="{Z(CELL_CZ)}" r="{CELL_D / 2 * S}" fill="#ff5bd6" fill-opacity=".3" stroke="#ff5bd6"/>')
    o.append(f'<text x="{X(CELL_Y0 + CELL_PITCH)}" y="{Z(CELL_CZ) + 5}" text-anchor="middle" fill="#eaf3ff">18650 ×3</text>')
    o.append(f'<line x1="{X(70)}" y1="{Z(22.7)}" x2="{X(70)}" y2="{Z(27)}" stroke="#ffbe55"/><text x="{X(71)}" y="{Z(24.85) + 5}" fill="#ffbe55">4.3 gap</text>')
    o.append(f'<text x="{pad}" y="{Hp - 20}" fill="#93a7cb">Section at x = 0 (looking from the right) · z ↑ = toward the screen · cell top z 22.7 · LCD back z 27 · units mm</text></svg>')
    open(path, 'w').write('\n'.join(o))


# ---------------------------------------------------------------- main
if __name__ == '__main__':
    os.makedirs(os.path.join(OUT, 'stl'), exist_ok=True)
    os.makedirs(os.path.join(OUT, 'drawings'), exist_ok=True)
    parts = {
        'back_shell': (back_shell(), 'PETG', 1, 'back plate on the bed · tree supports only for the hinge brackets'),
        'front_shell': (front_shell(), 'PETG', 1, 'outer face on the bed (textured PEI gives a matte face) · no supports'),
        'kickstand': (kickstand(), 'PETG', 1, 'flat · no supports'),
        'lcd_clamp': (lcd_clamp(), 'PETG', 4, 'flat · print 4'),
        'battery_end_spacer': (battery_spacer(), 'TPU 95A or PETG', 2, 'on its side · print 2'),
    }
    info = {}
    for name, (m, mat, qty, orient) in parts.items():
        if name == 'kickstand':
            m = m.rotate([0, 0, 0])
        write_stl(m, os.path.join(OUT, 'stl', name + '.stl'))
        bb = m.bounding_box()
        vol = m.volume() / 1000.0
        info[name] = {'material': mat, 'qty': qty, 'orientation': orient,
                      'bbox_mm': [round(bb[3] - bb[0], 1), round(bb[4] - bb[1], 1), round(bb[5] - bb[2], 1)],
                      'solid_cm3': round(vol, 1),
                      'est_g_20pct_infill': round(vol * 1.27 * .62 * qty, 0)}
        print(f'{name:20s} bbox {info[name]["bbox_mm"]}  solid {vol:7.1f} cm3  ≈{info[name]["est_g_20pct_infill"]:.0f} g  tris {m.num_tri()}')
    svg_layout(os.path.join(OUT, 'drawings', 'layout_front.svg'))
    svg_section(os.path.join(OUT, 'drawings', 'section_x0.svg'))
    json.dump(info, open(os.path.join(OUT, 'parts.json'), 'w'), indent=2, ensure_ascii=False)
