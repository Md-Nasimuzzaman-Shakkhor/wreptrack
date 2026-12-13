from figure import *

# ═════════════════════════════ BACK ═════════════════════════════

def pulldown(kind="normal"):
    b = Body((200, 264), ta=-100, th=0, sh=90, ua=55, fa=-75, hl={"back"}, head=-95)
    if kind == "wide":
        b = Body((200, 264), ta=-100, th=0, sh=90, ua=40, fa=-85, hl={"back"}, head=-95)
    wr = b.wr
    bar_l = line((wr[0], wr[1]), (wr[0] + 0.1, wr[1] + 0.1), 2)  # placeholder (side view shows the bar end-on)
    top = (wr[0] - 4, 52)
    s = [stack(58, 60, w=30), line((73, 52), (top[0], top[1]), 2.5, STEEL), pulley(top), cable(top, wr)]
    s.append(seat(165, 235, 282))
    s.append(circle((270, 246), 9, GUN, STEEL, 3))
    s.append(b.svg())
    if kind == "close":
        s.append(poly([(wr[0] - 10, wr[1] - 8), (wr[0] + 10, wr[1] - 8), (wr[0], wr[1] + 4)], GUN, TITAN, 3))
    else:
        s.append(circle(wr, 9, GUN, TITAN, 3))
    s.append(inset({"wide": "wide", "close": "neutral", "normal": "overhand"}[kind]))
    return "".join(s)


def seated_row():
    b = Body((170, 284), ta=-95, th=-8, sh=-8, ua=95, fa=-3, hl={"back"}, head=-95)
    s = [stack(352, 160, w=30), pulley((345, 262)), cable(b.wr, (345, 262)), line((322, 238), (322, 300), 8, GUN),
         seat(120, 205, 302, legs=True), b.svg(), circle(b.wr, 8, GUN, TITAN, 3)]
    return "".join(s)


def chest_supported_row():
    b = Body((165, 252), ta=-62, th=0, sh=90, ua=120, fa=-12, hl={"back"}, head=-60)
    s = [seat(120, 200, 270), pad((228, 150), (222, 240), 20), post(240, 140, FLOOR, 8), line((240, 214), (262, 214), 8, GUN),
         b.svg(), circle(b.wr, 9, GUN, TITAN, 3)]
    return "".join(s)


def barbell_row():
    b = Body((170, 196), ta=-32, th=75, sh=105, ua=150, fa=95, hl={"back"}, head=-45)
    return plate(b.wr, 23) + b.svg() + plate(b.wr, 23)[:0]


def db_row():
    b = Body((130, 190), ta=-12, th=65, sh=95, th2=70, sh2=175, ua=135, fa=95, ua2=95, fa2=88, hl={"back"}, head=-25)
    s = [bench((88, 276), (262, 276), legs=True), b.svg(), dbell(b.wr)]
    return "".join(s)


def t_bar_row():
    b = Body((165, 196), ta=-30, th=75, sh=105, ua=150, fa=92, hl={"back"}, head=-45)
    wr = b.wr
    s = [line((330, FLOOR - 4), (wr[0], wr[1]), 6, STEEL), plate((318, FLOOR - 22), 23), b.svg(), circle(wr, 8, GUN, TITAN, 3)]
    return "".join(s)


def straight_arm_pulldown():
    b = Body((190, 191), ta=-78, th=80, sh=100, ua=55, fa=40, hl={"back"}, head=-72)
    wr = b.wr
    top = (240, 70)
    s = [stack(330, 60, w=30), line((330, 70), top, 2.5, STEEL), pulley(top), cable(top, wr), b.svg(), circle(wr, 8, GUN, TITAN, 3)]
    return "".join(s)


def pullup_body(assist=False):
    # hanging from a bar, chin above the bar
    b = Body((200, 196), ta=-90, th=88, sh=92, ua=-120, fa=-60, ua2=-120, fa2=-60, hl={"back"}, head=-90, foot=60)
    s = [line((120, 96), (280, 96), 8, STEEL), post(120, 96, FLOOR, 6), post(280, 96, FLOOR, 6)]
    if assist:
        s += [pad((150, 292), (250, 292), 12), post(200, 300, FLOOR, 10), post(160, 300, FLOOR, 6), post(240, 300, FLOOR, 6)]
    return "".join(s) + b.svg()


def _bar_figure(th, sh, extra=""):
    b = Body((200, 184), ta=-90, th=th, sh=sh, ua=-135, fa=-12, ua2=-125, fa2=-8, hl={"back"}, head=-90, foot=60)
    y = b.wr[1] - 4
    s = [line((124, y), (276, y), 8, STEEL), post(124, y, FLOOR, 6), post(276, y, FLOOR, 6), extra, b.svg()]
    return "".join(s)


def pull_up():
    return _bar_figure(95, 85)


def assisted_pull_up():
    pad_s = pad((196, 262), (262, 262), 14) + post(228, 270, FLOOR, 12) + line((262, 262), (262, 240), 6, GUN)
    return _bar_figure(70, 112, pad_s)


def deadlift():
    b = Body((185, 190), ta=-48, th=60, sh=108, ua=100, fa=90, hl={"back", "glutes"}, head=-55)
    wr = b.wr
    return plate((wr[0] + 2, FLOOR - 21), 21)[:0] + plate(wr, 23) + b.svg()


# ═════════════════════════════ CHEST ═════════════════════════════

def supine(ua=-88, fa=-92, hl=("chest",), equip="barbell", extra="", bench_y=262):
    b = Body((250, 240), ta=180, th=25, sh=100, ua=ua, fa=fa, hl=set(hl), head=180)
    s = [bench((110, bench_y), (300, bench_y)), b.svg()]
    wr = b.wr
    if equip == "barbell":
        s.append(plate(wr, 20))
    elif equip == "dumbbell":
        s.append(dbell(wr))
    return "".join(s) + extra, b


def bench_press(grip=None):
    s, b = supine()
    rack = post(88, 130, FLOOR, 6) + post(158, 130, FLOOR, 6) + line((82, 130), (164, 130), 6, GUN)
    out = rack + s
    if grip:
        out += inset(grip)
    return out


def incline_press(equip="barbell", angle=-150, bench_extra=True):
    hip = (245, 240)
    b = Body(hip, ta=angle, th=20, sh=100, ua=-85, fa=-95, hl={"chest"}, head=angle)
    d = unit(b.hip, b.sho)
    off = (-b.n[0] * 22, -b.n[1] * 22)
    a0 = (b.hip[0] + off[0], b.hip[1] + off[1])
    a1 = (b.sho[0] + off[0] + d[0] * 30, b.sho[1] + off[1] + d[1] * 30)
    s = [line(a0, a1, 16, GUN), line((a0[0] - 20, a0[1]), (a0[0] + 50, a0[1]), 16, GUN),
         line((a0[0] + 10, a0[1] + 8), (a0[0] + 10, FLOOR), 8, GUN), line((a1[0], a1[1] + 8), (a1[0] + 18, FLOOR), 8, GUN), b.svg()]
    s.append(plate(b.wr, 20) if equip == "barbell" else dbell(b.wr))
    return "".join(s)


def decline_press():
    hip = (270, 218)
    b = Body(hip, ta=170, th=40, sh=95, ua=-88, fa=-92, hl={"chest"}, head=170)
    off = (-b.n[0] * 22, -b.n[1] * 22)
    a0 = (b.hip[0] + off[0], b.hip[1] + off[1])
    a1 = (b.sho[0] + off[0] - 24, b.sho[1] + off[1] + 4)
    s = [line(a0, a1, 16, GUN), line((a0[0], a0[1] + 6), (a0[0], FLOOR), 8, GUN), line((a1[0], a1[1] + 6), (a1[0], FLOOR), 8, GUN),
         line((a0[0] + 14, a0[1] - 4), (a0[0] + 34, a0[1] + 40), 8, GUN), b.svg(), plate(b.wr, 20)]
    return "".join(s)


def dumbbell_fly():
    s, b = supine(ua=-95, fa=-75, equip="dumbbell")
    return s + arc_arrow(b.sho[0] + 22, b.sho[1] - 52, 34, -170, -10)


def cable_chest_fly():
    b = Body((200, 191), ta=-92, th=80, sh=100, ua=20, fa=-20, ua2=20, fa2=-20, hl={"chest"}, head=-90)
    p = (330, 110)
    s = [stack(352, 70, w=30), pulley(p), line((352, 80), p, 2.5, STEEL), cable(p, b.wr), b.svg(), circle(b.wr, 8, GUN, TITAN, 3),
         pulley((330, 240))[:0]]
    return "".join(s)


def pec_deck():
    b = Body((165, 262), ta=-92, th=0, sh=90, ua=-5, fa=-80, ua2=-5, fa2=-80, hl={"chest"}, head=-92)
    s = [seat(120, 195, 280, back=(118, 160)), post(262, 120, 340, 14), pad((262, 170), (262, 230), 22),
         line((262, 150), (300, 150), 8, GUN), stack(340, 190, w=30), b.svg()]
    return "".join(s)


def push_up(diamond=False):
    b = Body((206, 246), ta=-170, th=30, sh=30, ua=95, fa=92, ua2=95, fa2=92, hl={"chest", "triceps"} if diamond else {"chest"}, head=-172, foot=60)
    s = [b.svg()]
    if diamond:
        s.append(inset("diamond"))
    return "".join(s)


def machine_chest_press():
    b = Body((170, 262), ta=-92, th=0, sh=90, ua=-5, fa=0, ua2=-5, fa2=0, hl={"chest"}, head=-92)
    s = [seat(120, 205, 280, back=(118, 150)), post(300, 130, FLOOR, 12), pad((300, 160), (300, 215), 20),
         line((246, 188), (300, 188), 8, GUN), stack(350, 150, w=30), b.svg(), circle(b.wr, 9, GUN, TITAN, 3)]
    return "".join(s)


def smith_bench():
    s, b = supine()
    rails = post(150, 70, FLOOR, 7, STEEL) + post(100, 70, FLOOR, 7, STEEL)
    return rails + s + line((92, 142), (158, 142), 6, TITAN) + inset("overhand")


def cable_crossover():
    b = Body((200, 191), ta=-82, th=82, sh=98, ua=60, fa=45, hl={"chest"}, head=-80)
    p1 = (70, 80)
    s = [stack(32, 60, w=30), pulley(p1), line((47, 70), p1, 2.5, STEEL), pulley((330, 80)), stack(338, 60, w=30),
         cable(p1, b.wr), b.svg(), circle(b.wr, 8, GUN, TITAN, 3)]
    return "".join(s)


# ═════════════════════════════ SHOULDERS ═════════════════════════════

def seated_press(equip="dumbbell", back=True):
    b = Body((190, 264), ta=-92, th=0, sh=90, ua=-70, fa=-100, ua2=-70, fa2=-100, hl={"delts"}, head=-92)
    s = [seat(140, 225, 282, back=(138, 170) if back else None), b.svg()]
    s.append(dbell(b.wr) if equip == "dumbbell" else plate(b.wr, 20))
    return "".join(s)


def standing_press():
    b = Body((200, 191), ta=-90, th=90, sh=90, ua=-75, fa=-100, ua2=-75, fa2=-100, hl={"delts"}, head=-92)
    return b.svg() + plate(b.wr, 21)


def arnold():
    b = Body((200, 191), ta=-90, th=90, sh=90, ua=40, fa=-100, hl={"delts"}, head=-90)
    s = [b.svg(), dbell(b.wr), arc_arrow(b.wr[0] + 8, b.wr[1] - 26, 26, 150, 330)]
    return "".join(s)


def machine_press():
    b = Body((180, 264), ta=-92, th=0, sh=90, ua=-60, fa=-95, ua2=-60, fa2=-95, hl={"delts"}, head=-92)
    s = [seat(130, 215, 282, back=(128, 160)), post(300, 60, FLOOR, 12), line((218, 100), (300, 100), 8, GUN), stack(346, 150, w=30),
         b.svg(), circle(b.wr, 9, GUN, TITAN, 3)]
    return "".join(s)


def front_raise():
    b = Body((200, 191), ta=-90, th=90, sh=90, ua=-10, fa=-10, hl={"delts"}, head=-90)
    return b.svg() + dbell(b.wr) + arc_arrow(b.sho[0] + 10, b.sho[1] + 10, 56, 90, 0)[:0] + arc_arrow(b.sho[0] + 4, b.sho[1], 74, 60, 10)


def rear_delt_fly():
    b = Body((170, 196), ta=-25, th=75, sh=105, ua=95, fa=92, hl={"delts"}, head=-40)
    s = [b.svg(), dbell(b.wr), arc_arrow(b.wr[0] - 4, b.wr[1] - 70, 46, 120, 20)]
    return "".join(s)


def reverse_pec_deck():
    b = Body((165, 262), ta=-82, th=0, sh=90, ua=-8, fa=-10, hl={"delts"}, head=-82)
    s = [seat(120, 195, 280), pad((236, 178), (232, 250), 22), post(262, 120, FLOOR, 14), b.svg(), circle(b.wr, 9, GUN, TITAN, 3),
         arc_arrow(b.wr[0] + 10, b.wr[1] + 20, 40, 100, 200)[:0]]
    return "".join(s) + arc_arrow(300, 190, 40, 210, 320)[:0]


def face_pull():
    b = Body((200, 191), ta=-92, th=88, sh=92, ua=-30, fa=-170, hl={"delts"}, head=-90)
    p = (330, 92)
    s = [stack(352, 70, w=30), pulley(p), line((352, 80), p, 2.5, STEEL), cable(p, b.wr), b.svg(), circle(b.wr, 8, GUN, TITAN, 3)]
    return "".join(s)


def upright_row():
    b = Body((200, 191), ta=-90, th=90, sh=90, ua=-35, fa=130, hl={"delts"}, head=-90)
    return b.svg() + plate(b.wr, 20)


def lateral_raise_front(use_cable=False):
    """Front view figure, arms out to the sides."""
    cx = 200
    s = []
    s.append(chain([(cx - 14, 215), (cx - 16, 285), (cx - 18, 336)], STEEL, 15))
    s.append(chain([(cx + 14, 215), (cx + 16, 285), (cx + 18, 336)], STEEL, 15))
    s.append(poly([(cx - 34, 112), (cx + 34, 112), (cx + 22, 218), (cx - 22, 218)], MID, MID, 6))
    s.append(circle((cx, 80), 19, TITAN))
    l = [(cx - 34, 116), (cx - 80, 128), (cx - 124, 140)]
    r = [(cx + 34, 116), (cx + 80, 128), (cx + 124, 140)]
    s.append(chain(l, STEEL, 13) + chain(r, STEEL, 13))
    s.append(circle(l[0], 14, PLAT) + circle(r[0], 14, PLAT))
    s.append(chain(l[:2], PLAT, 13) + chain(r[:2], PLAT, 13))
    if use_cable:
        s.append(stack(350, 160, w=30) + pulley((340, 336)) + cable((340, 336), r[2]) + line((r[2][0] - 10, r[2][1]), (r[2][0] + 10, r[2][1]), 5, TITAN))
        s.append(dbell(l[2]))
    else:
        s.append(dbell(l[2]) + dbell(r[2]))
    s.append(arc_arrow(cx, 140, 138, 175, 150)[:0])
    return "".join(s)
