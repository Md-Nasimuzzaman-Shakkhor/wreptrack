from figure import *

# ═════════════════════════════ BICEPS ═════════════════════════════

def curl(equip="barbell", grip=None, fa=-38):
    b = Body((200, 191), ta=-90, th=90, sh=90, ua=88, fa=fa, ua2=80, fa2=fa + 10, hl={"biceps"}, head=-90)
    e = {"barbell": lambda c: plate(c, 20), "ez": ezbar, "db": dbell}[equip](b.wr)
    return b.svg() + e + (inset(grip) if grip else "")


def incline_curl():
    hip = (232, 236)
    b = Body(hip, ta=-145, th=25, sh=100, ua=95, fa=40, hl={"biceps"}, head=-140)
    off = (-b.n[0] * 22, -b.n[1] * 22)
    d = unit(b.hip, b.sho)
    a0 = (b.hip[0] + off[0], b.hip[1] + off[1])
    a1 = (b.sho[0] + off[0] + d[0] * 28, b.sho[1] + off[1] + d[1] * 28)
    s = [line(a0, a1, 16, GUN), line((a0[0] - 18, a0[1]), (a0[0] + 40, a0[1]), 16, GUN), line((a0[0] + 8, a0[1] + 8), (a0[0] + 8, FLOOR), 8, GUN),
         line((a1[0], a1[1] + 8), (a1[0] - 6, FLOOR), 8, GUN), b.svg(), dbell(b.wr)]
    return "".join(s)


def preacher_curl(machine=False):
    b = Body((150, 264), ta=-70, th=0, sh=90, ua=25, fa=-70, hl={"biceps"}, head=-60)
    s = [seat(105, 185, 282), pad((190, 250), (262, 176), 22), post(226, 240, FLOOR, 12), post(180, 280, FLOOR, 8)]
    if machine:
        s += [stack(340, 150, w=30), line((262, 176), (340, 176), 4, STEEL)]
    s.append(b.svg())
    s.append(ezbar(b.wr) if not machine else circle(b.wr, 9, GUN, TITAN, 3))
    return "".join(s)


def cable_curl():
    b = Body((170, 191), ta=-90, th=90, sh=90, ua=88, fa=-30, hl={"biceps"}, head=-90)
    p = (310, 326)
    s = [stack(352, 160, w=30), pulley(p), line((352, 326), p, 2.5, STEEL), cable(p, b.wr), b.svg(), circle(b.wr, 8, GUN, TITAN, 3)]
    return "".join(s)


def concentration_curl():
    b = Body((150, 262), ta=-42, th=-5, sh=90, ua=82, fa=-65, hl={"biceps"}, head=-35, th2=-14, sh2=80)
    s = [seat(105, 195, 282), b.svg(), dbell(b.wr)]
    return "".join(s)


def spider_curl():
    hip = (130, 262)
    b = Body(hip, ta=-48, th=140, sh=95, ua=105, fa=60, hl={"biceps"}, head=-40, far_leg=True)
    s = [line((118, 290), (232, 190), 18, GUN), line((190, 224), (206, FLOOR), 8, GUN), line((130, 296), (110, FLOOR), 8, GUN), b.svg(), dbell(b.wr)]
    return "".join(s)


def cross_body_curl():
    b = Body((200, 191), ta=-90, th=90, sh=90, ua=75, fa=-155, hl={"biceps"}, head=-90)
    return b.svg() + dbell(b.wr) + arc_arrow(b.wr[0] + 16, b.wr[1] + 30, 28, 60, -60)[:0]


# ═════════════════════════════ TRICEPS ═════════════════════════════

def pushdown(handle="bar", grip=None):
    b = Body((170, 191), ta=-92, th=90, sh=90, ua=95, fa=15, hl={"triceps"}, head=-90)
    top = (260, 64)
    s = [stack(352, 60, w=30), line((352, 70), (top[0] + 10, top[1]), 2.5, STEEL), pulley(top), cable(top, b.wr), b.svg()]
    if handle == "rope":
        w = b.wr
        s += [line(w, (w[0] + 14, w[1] + 14), 5, TITAN), line(w, (w[0] - 14, w[1] + 14), 5, TITAN), circle(w, 6, GUN, TITAN, 2)]
    elif handle == "single":
        s.append(circle(b.wr, 7, GUN, TITAN, 3))
    else:
        s.append(circle(b.wr, 9, GUN, TITAN, 3))
    if grip:
        s.append(inset(grip))
    return "".join(s)


def overhead_cable_ext():
    b = Body((170, 191), ta=-90, th=90, sh=90, ua=-80, fa=130, hl={"triceps"}, head=-92)
    p = (110, 326)
    s = [stack(34, 160, w=30), pulley(p), line((64, 326), p, 2.5, STEEL), cable(p, b.wr), b.svg(), circle(b.wr, 8, GUN, TITAN, 3)]
    return "".join(s)


def db_overhead_ext():
    b = Body((190, 264), ta=-92, th=0, sh=90, ua=-85, fa=155, hl={"triceps"}, head=-92)
    s = [seat(140, 225, 282, back=(138, 170)), b.svg(), dbell(b.wr)]
    return "".join(s)


def skull_crusher(ez=False):
    s_, b = None, None
    b = Body((250, 240), ta=180, th=25, sh=100, ua=-92, fa=-170, hl={"triceps"}, head=180)
    s = [bench((110, 262), (300, 262)), b.svg(), ezbar(b.wr) if ez else plate(b.wr, 19)]
    return "".join(s)


def close_grip_bench():
    b = Body((250, 240), ta=180, th=25, sh=100, ua=-88, fa=-92, hl={"triceps", "chest"}, head=180)
    s = [post(88, 130, FLOOR, 6), post(158, 130, FLOOR, 6), line((82, 130), (164, 130), 6, GUN), bench((110, 262), (300, 262)), b.svg(),
         plate(b.wr, 20), inset("close")]
    return "".join(s)


def kickback():
    b = Body((170, 196), ta=-14, th=75, sh=105, ua=-165, fa=-172, ua2=95, fa2=90, hl={"triceps"}, head=-28)
    s = [bench((112, 276), (232, 276), legs=True)[:0], b.svg(), dbell(b.wr)]
    return "".join(s)


def assisted_dip():
    b = Body((200, 170), ta=-92, th=60, sh=112, ua=100, fa=70, hl={"triceps"}, head=-92)
    s = [line((130, 160), (190, 160), 8, STEEL), line((210, 160), (270, 160), 8, STEEL), post(130, 160, FLOOR, 8), post(270, 160, FLOOR, 8),
         pad((178, 278), (250, 278), 14), post(214, 285, FLOOR, 12), b.svg()]
    return "".join(s)


# ═════════════════════════════ LEGS ═════════════════════════════

def squat():
    b = Body((160, 268), ta=-62, th=-8, sh=88, ua=70, fa=-110, ua2=70, fa2=-110, hl={"quads", "glutes"}, head=-65)
    sho = b.sho
    s = [post(70, 120, FLOOR, 6), post(112, 120, FLOOR, 6), line((64, 120), (118, 120), 6, GUN), b.svg(), plate((sho[0] - 8, sho[1] - 4), 22)]
    return "".join(s)


def leg_press():
    b = Body((190, 232), ta=140, th=-30, sh=-75, ua=-20, fa=10, hl={"quads"}, head=140, foot=-15)
    d = unit(b.hip, b.sho)
    off = (-b.n[0] * 24, -b.n[1] * 24)
    a0 = (b.hip[0] + off[0] + d[0] * -26, b.hip[1] + off[1] + d[1] * -26)
    a1 = (b.sho[0] + off[0] + d[0] * 30, b.sho[1] + off[1] + d[1] * 30)
    r0, rd_ = (96, 334), (0.7071, -0.7071)
    t = (b.an[0] - r0[0]) * rd_[0] + (b.an[1] - r0[1]) * rd_[1]
    rp = (r0[0] + t * rd_[0], r0[1] + t * rd_[1])
    end = (r0[0] + 300 * rd_[0], r0[1] + 300 * rd_[1])
    s = [line(r0, end, 12, GUN), line(a0, a1, 18, GUN), line((a0[0], a0[1] + 6), (a0[0] - 10, FLOOR), 8, GUN),
         line(rp, (b.an[0] + (b.an[0] - rp[0]) * 0.9, b.an[1] + (b.an[1] - rp[1]) * 0.9), 14, STEEL), b.svg()]
    return "".join(s)


def hack_squat():
    b = Body((160, 232), ta=-72, th=20, sh=100, ua=70, fa=70, hl={"quads"}, head=-72)
    s = [line((66, 330), (170, 110), 16, GUN), line((250, 336), (300, 336), 8, GUN), line((120, 336), (310, 336), 14, GUN),
         pad((132, 190), (160, 150), 12), b.svg()]
    return "".join(s)


def leg_extension():
    b = Body((150, 258), ta=-96, th=0, sh=-12, ua=95, fa=60, hl={"quads"}, head=-96)
    s = [seat(105, 185, 278, back=(100, 160)), stack(332, 190, w=30), b.svg(), pad((b.an[0] + 6, b.an[1] - 10), (b.an[0] + 6, b.an[1] + 14), 16),
         line((b.an[0] + 14, b.an[1]), (340, b.an[1]), 4, STEEL), arc_arrow(b.kn[0] + 34, b.kn[1] + 36, 44, 100, 10)[:0]]
    return "".join(s)


def seated_leg_curl():
    b = Body((150, 258), ta=-96, th=0, sh=75, ua=95, fa=60, hl={"hams"}, head=-96)
    s = [seat(105, 185, 278, back=(100, 160)), stack(332, 190, w=30), pad((b.kn[0] + 2, b.kn[1] - 18), (b.kn[0] + 2, b.kn[1] - 2), 16), b.svg(),
         pad((b.an[0] - 6, b.an[1] - 14), (b.an[0] + 12, b.an[1] + 8), 14)]
    return "".join(s)


def lying_leg_curl():
    b = Body((150, 236), ta=185, th=-3, sh=-100, ua=150, fa=130, hl={"hams"}, head=185, foot=0)
    s = [line((90, 252), (290, 252), 16, GUN), post(110, 258, FLOOR, 8), post(270, 258, FLOOR, 8), stack(332, 190, w=30),
         pad((b.an[0] + 2, b.an[1] - 18), (b.an[0] + 2, b.an[1] + 8), 14), b.svg()]
    return "".join(s)


def rdl():
    b = Body((170, 190), ta=-35, th=85, sh=95, ua=95, fa=88, hl={"hams", "glutes"}, head=-45)
    return b.svg() + plate(b.wr, 22)


def lunge():
    b = Body((200, 196), ta=-90, th=60, sh=95, th2=150, sh2=60, ua=92, fa=90, ua2=92, fa2=90, hl={"quads", "glutes"}, head=-90, foot=0, foot2=-60)
    return b.svg() + dbell(b.wr)


def bulgarian():
    b = Body((200, 200), ta=-88, th=55, sh=100, th2=-130, sh2=30, ua=92, fa=90, hl={"quads", "glutes"}, head=-88, foot=0)
    s = [bench((92, 282), (160, 282), legs=True), b.svg(), dbell(b.wr)]
    return "".join(s)


def standing_calf():
    b = Body((200, 180), ta=-90, th=90, sh=90, ua=80, fa=90, hl={"calves"}, head=-90, foot=-35)
    sho = b.sho
    s = [pad((sho[0] - 24, sho[1] - 6), (sho[0] + 24, sho[1] - 6), 18), post(sho[0] + 40, sho[1] - 14, FLOOR, 12), line((sho[0] - 26, sho[1] - 14), (sho[0] + 40, sho[1] - 14), 8, GUN),
         poly([(b.an[0] - 40, FLOOR - 12), (b.an[0] + 50, FLOOR - 12), (b.an[0] + 50, FLOOR), (b.an[0] - 40, FLOOR)], GUN, STEEL, 2), b.svg()]
    return "".join(s)


def seated_calf():
    b = Body((170, 262), ta=-90, th=-10, sh=95, ua=60, fa=80, hl={"calves"}, head=-90, foot=-40)
    s = [seat(120, 200, 282, legs=True), pad((b.kn[0] - 8, b.kn[1] - 18), (b.kn[0] + 18, b.kn[1] - 18), 18), line((b.kn[0] + 30, b.kn[1] - 18), (b.kn[0] + 90, b.kn[1] - 6), 6, GUN),
         stack(330, 210, w=30), b.svg()]
    return "".join(s)


def hip_thrust():
    b = Body((230, 236), ta=200, th=-45, sh=95, ua=0, fa=0, hl={"glutes"}, head=205, arms=False)
    s = [bench((84, 232), (150, 232), legs=True), b.svg(), plate((b.hip[0] - 2, b.hip[1] - 22), 22)]
    return "".join(s)
