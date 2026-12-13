"""Tiny drawing kit for the WRepTrack exercise illustrations (monochrome, faceless, angular).

Side view, figure faces RIGHT. Angles are degrees, 0 = right, 90 = down, -90 = up (SVG y points down).
A pose is described by joint angles; forward kinematics turns that into a body, so every figure has the
same proportions and a new exercise only needs new angles.
"""
import math

W = 400
FLOOR = 340
SHIFT = 26  # whole scene moves down so overhead lifts keep headroom
# palette (docs/DESIGN_SYSTEM.md)
BG, CARBON, GUN, STEEL, TITAN, PLAT = "#151719", "#1d2023", "#343A40", "#929BA5", "#C8CDD3", "#F4F4F4"
FAR, MID = "#4b535b", "#6b747d"

T, U, F, TH, SHN, NECK, HEAD_R = 82, 50, 48, 72, 72, 13, 19


def P(x, y):
    return (round(x, 1), round(y, 1))


def ang(p, length, a):
    r = math.radians(a)
    return P(p[0] + length * math.cos(r), p[1] + length * math.sin(r))


def unit(a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = math.hypot(dx, dy) or 1
    return (dx / d, dy / d)


def mix(a, b, t):
    return P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def pts(*ps):
    return " ".join(f"{x},{y}" for x, y in ps)


def line(a, b, w=3, c=TITAN, cap="round", extra=""):
    return f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{c}" stroke-width="{w}" stroke-linecap="{cap}" {extra}/>'


def poly(points, fill=GUN, stroke=None, sw=0, op=1):
    s = f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if stroke else ""
    return f'<polygon points="{pts(*points)}" fill="{fill}" fill-opacity="{op}"{s}/>'


def circle(c, r, fill="none", stroke=None, sw=0, op=1):
    s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    return f'<circle cx="{c[0]}" cy="{c[1]}" r="{r}" fill="{fill}" fill-opacity="{op}"{s}/>'


def limb(a, b, c, w):
    return line(a, b, w, c)


def chain(points, c, w):
    return f'<polyline points="{pts(*points)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


class Body:
    """Forward kinematics for one pose. All limb angles are absolute directions of the segment."""

    def __init__(self, hip, ta=-90, th=90, sh=90, ua=90, fa=90, th2=None, sh2=None, ua2=None, fa2=None,
                 head=None, foot=0, foot2=None, hl=(), arms=True, far_arm=True, far_leg=True):
        self.hip = P(*hip)
        self.ta = ta
        self.sho = ang(self.hip, T, ta)
        self.neck = ang(self.sho, NECK, head if head is not None else ta)
        self.head = ang(self.sho, NECK + HEAD_R, head if head is not None else ta)
        self.kn = ang(self.hip, TH, th)
        self.an = ang(self.kn, SHN, sh)
        self.el = ang(self.sho, U, ua)
        self.wr = ang(self.el, F, fa)
        th2 = th if th2 is None else th2
        sh2 = sh if sh2 is None else sh2
        ua2 = ua if ua2 is None else ua2
        fa2 = fa if fa2 is None else fa2
        self.kn2 = ang(self.hip, TH, th2)
        self.an2 = ang(self.kn2, SHN, sh2)
        self.el2 = ang(self.sho, U, ua2)
        self.wr2 = ang(self.el2, F, fa2)
        self.foot = foot
        self.foot2 = foot if foot2 is None else foot2
        self.hl, self.arms, self.far_arm, self.far_leg = set(hl), arms, far_arm, far_leg
        d = unit(self.hip, self.sho)
        self.n = (-d[1], d[0])  # "front" normal of the torso

    def _foot(self, an, sh, c):
        tip = ang(an, 24, self.foot)
        return line(an, tip, 13, c)

    def svg(self):
        hl, out = self.hl, []
        if self.far_leg:
            out += [chain([self.hip, self.kn2, self.an2], FAR, 15), self._foot(self.an2, 0, FAR)]
        if self.arms and self.far_arm:
            out.append(chain([self.sho, self.el2, self.wr2], FAR, 12))
        # torso: tapered slab
        n = self.n
        sw, hw = 16, 14
        tor = [
            P(self.sho[0] + n[0] * sw, self.sho[1] + n[1] * sw),
            P(self.hip[0] + n[0] * hw, self.hip[1] + n[1] * hw),
            P(self.hip[0] - n[0] * hw, self.hip[1] - n[1] * hw),
            P(self.sho[0] - n[0] * sw, self.sho[1] - n[1] * sw),
        ]
        out.append(poly(tor, MID, MID, 6))
        if "chest" in hl:
            a, b = mix(self.sho, self.hip, 0.12), mix(self.sho, self.hip, 0.42)
            o = (n[0] * 7, n[1] * 7)
            out.append(line((a[0] + o[0], a[1] + o[1]), (b[0] + o[0], b[1] + o[1]), 20, PLAT))
        if "back" in hl:
            a, b = mix(self.sho, self.hip, 0.08), mix(self.sho, self.hip, 0.78)
            o = (-n[0] * 7, -n[1] * 7)
            out.append(line((a[0] + o[0], a[1] + o[1]), (b[0] + o[0], b[1] + o[1]), 20, PLAT))
        if "glutes" in hl:
            out.append(circle((self.hip[0] - n[0] * 5, self.hip[1] - n[1] * 5), 17, PLAT))
        out.append(chain([self.hip, self.kn, self.an], PLAT if ("quads" in hl or "hams" in hl) else STEEL, 17))
        if "calves" in hl:
            out.append(line(mix(self.kn, self.an, 0.1), mix(self.kn, self.an, 0.9), 14, PLAT))
        out.append(self._foot(self.an, 0, STEEL))
        out.append(f'<circle cx="{self.head[0]}" cy="{self.head[1]}" r="{HEAD_R}" fill="{TITAN}"/>')
        out.append(line(self.sho, self.neck, 9, TITAN))
        if self.arms:
            out.append(chain([self.sho, self.el, self.wr], STEEL, 13))
            if "biceps" in hl or "triceps" in hl:
                out.append(line(mix(self.sho, self.el, 0.12), mix(self.sho, self.el, 0.92), 13, PLAT))
            if "forearms" in hl:
                out.append(line(mix(self.el, self.wr, 0.1), mix(self.el, self.wr, 0.95), 11, PLAT))
            if "delts" in hl:
                out.append(circle(self.sho, 14, PLAT))
            out.append(circle(self.wr, 7, TITAN))
        return "".join(out)


# ───────────────────────────── equipment ─────────────────────────────
def plate(c, r=21):
    return circle(c, r, GUN, TITAN, 3) + circle(c, 4.5, TITAN)


def dbell(c):
    return circle(c, 11, GUN, TITAN, 3) + circle(c, 3, TITAN)


def ezbar(c):
    return plate(c, 17) + f'<path d="M{c[0]+22} {c[1]} q5 -9 10 0 t10 0" fill="none" stroke="{TITAN}" stroke-width="3" stroke-linecap="round"/>'


def pulley(c, r=9):
    return circle(c, r, BG, STEEL, 3) + circle(c, 2.5, STEEL)


def cable(*ps):
    return chain(list(ps), STEEL, 2.5)


def stack(x, top, bottom=FLOOR, w=30, filled=0.5):
    h = bottom - top
    bands = int(h / 14)
    s = [f'<rect x="{x}" y="{top}" width="{w}" height="{h}" fill="{CARBON}" stroke="{GUN}" stroke-width="3"/>']
    for i in range(bands):
        y = bottom - (i + 1) * 14
        c = TITAN if i < bands * filled else GUN
        s.append(f'<rect x="{x+4}" y="{y+2}" width="{w-8}" height="9" fill="{c}"/>')
    return "".join(s)


def bench(a, b, legs=True, th=16):
    s = line(a, b, th, GUN) + line(a, b, 2.5, STEEL, extra='transform="translate(0,-7)"')
    if legs:
        for p in (a, b):
            s += line((p[0], p[1] + 8), (p[0], FLOOR), 6, GUN)
    return s


def seat(x1, x2, y, back=None, legs=True):
    s = line((x1, y), (x2, y), 16, GUN)
    if legs:
        s += line(((x1 + x2) / 2, y + 8), ((x1 + x2) / 2, FLOOR), 8, GUN)
        s += line((x1 + 6, FLOOR), (x2 - 6, FLOOR), 6, GUN)
    if back:
        s += line((x1, y), back, 14, GUN)
    return s


def pad(a, b, w=12):
    return line(a, b, w, GUN) + line(a, b, 2.5, STEEL)


def floor_line():
    return line((24, FLOOR + 4), (W - 24, FLOOR + 4), 3, GUN, cap="butt")


def post(x, top, bottom=FLOOR, w=6, c=GUN):
    return line((x, top), (x, bottom), w, c, cap="butt")


def inset(kind):
    """Small front-view grip icon (top-right): shows hand width / grip, which the side view cannot."""
    x0, y0, w, h = 318, 22 - SHIFT, 62, 34
    s = [f'<rect x="{x0}" y="{y0}" width="{w}" height="{h}" fill="{BG}" stroke="{GUN}" stroke-width="2"/>']
    by = y0 + 14
    s.append(line((x0 + 8, by), (x0 + w - 8, by), 3, STEEL))
    pos = {"wide": (x0 + 10, x0 + w - 10), "close": (x0 + 25, x0 + w - 25), "neutral": (x0 + 20, x0 + w - 20),
           "reverse": (x0 + 17, x0 + w - 17), "diamond": (x0 + 27, x0 + w - 27), "overhand": (x0 + 15, x0 + w - 15)}[kind]
    for x in pos:
        s.append(circle((x, by), 5.5, TITAN))
    if kind == "reverse":
        s.append(line((pos[0] - 6, by + 10), (pos[1] + 6, by + 10), 2, STEEL))
    if kind == "neutral":
        for x in pos:
            s.append(line((x, by - 9), (x, by + 9), 2, STEEL))
    if kind == "diamond":
        s.append(poly([(x0 + w / 2, by + 6), (x0 + w / 2 - 7, by + 14), (x0 + w / 2, by + 22), (x0 + w / 2 + 7, by + 14)], "none", STEEL, 2))
    return "".join(s)


def arc_arrow(cx, cy, r, a0, a1, c=STEEL):
    """Curved motion arrow from angle a0 to a1 (degrees)."""
    p0, p1 = ang((cx, cy), r, a0), ang((cx, cy), r, a1)
    sweep = 1 if a1 > a0 else 0
    large = 1 if abs(a1 - a0) > 180 else 0
    d = unit(ang((cx, cy), r, a1 - (6 if sweep else -6)), p1)
    h = 7
    left = (p1[0] - d[0] * h - d[1] * h * 0.6, p1[1] - d[1] * h + d[0] * h * 0.6)
    right = (p1[0] - d[0] * h + d[1] * h * 0.6, p1[1] - d[1] * h - d[0] * h * 0.6)
    return (f'<path d="M{p0[0]} {p0[1]} A{r} {r} 0 {large} {sweep} {p1[0]} {p1[1]}" fill="none" stroke="{c}" stroke-width="2.5" stroke-dasharray="5 5"/>'
            + f'<polygon points="{pts(p1, P(*left), P(*right))}" fill="{c}"/>')


def wrap(inner, label):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" role="img" aria-label="{label}">'
            f'<rect width="{W}" height="{W}" fill="{BG}"/>'
            f'<g opacity=".5">{"".join(line((x, 0), (x, W), 1, GUN, cap="butt") for x in range(40, W, 40))}'
            f'{"".join(line((0, y), (W, y), 1, GUN, cap="butt") for y in range(40, W, 40))}</g>'
            f'<g transform="translate(0,{SHIFT})">{floor_line()}{inner}</g></svg>')
