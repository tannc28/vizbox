"""Street sets: Hanoi old quarter, Saigon, wet market, street food corner, Tet street."""
from lib import *  # noqa: F401,F403


def spec(id, label, category, tags, far, mid, near):
    return dict(id=id, label=label, category=category, tags=tags, far=far, mid=mid, near=near)


def city_far(L, seed, sun=(238, 60), dsun=(120, 236), moon=(470, 56), tops=(178, 160, 138), clouds=None, wins=1.0):
    kw = {} if clouds is None else {"clouds": clouds}
    sky(L, sun=sun, dsun=dsun, moon=moon, seed=seed, **kw)
    r = rnd(seed, "puff")
    for i, (col, top) in enumerate(zip(("#C9D5D7", "#B8C6CC", "#A6B8C0"), tops)):
        city_band(L, 10 + i * 5, seed + str(i), top, 22 + i * 2, col, 24, 48, wins=wins * .6 if i == 2 else 0, tanks=i >= 1)
        if i == 2:
            pf = "".join(ell(round(r.uniform(0, 640)), round(top + 24 + r.uniform(0, 26)), round(r.uniform(8, 16)), round(r.uniform(5, 9))) for _ in range(7))
            L.add(13 + i * 5, mix(col, "#9DB39A", .35), pf, .75)
        haze(L, 14 + i * 5, 110, op=.85 if i < 2 else .5)


def street_light(L):
    """Morning light shafts, grime at the base of the facades, a little mist in the calm centre."""
    shafts(L, 61, [(40, 55), (130, 40), (230, 20)], y0=150)
    L.add(18, L.lin("gr", 0, 190, 0, 300, [(0, SH, 0), (1, SH, .2)], raw=True), rect(0, 190, 640, 110))
    if L.day:
        L.add(62, L.lin("mi", 0, 244, 0, 300, [(0, "#FFF3DC", 0), (1, "#FFF3DC", .16)], raw=True), rect(150, 244, 340, 56))
    night_veil(L, 63, .1)


def foliage_corner(L, rng, x0=470, x1=660, y0=-14, y1=30, z=50, n=11):
    cl = [(rng.uniform(x0, x1), rng.uniform(y0, y1), rng.uniform(14, 26)) for _ in range(n)]
    canopy(L, z, cl, lightx=x1 - 60)
    if x1 > 600:
        L.line(z - .1, "#4A3F45", 2, "M650 14Q590 18 540 26M600 20Q585 36 582 50", .9)
    else:
        L.line(z - .1, "#4A3F45", 2, "M-10 14Q50 18 100 26M40 20Q55 36 58 50", .9)


def near_pole(L, x=598, top=74):
    """A near electric pole with a street lamp arm and its light."""
    pc = "#5E5A66"
    L.add(30, pc, rect(x - 1, top, 5.4, 282) + rect(x - 7, 340, 17, 16) + rect(x - 18, top + 2, 46, 2.6) + rect(x - 12, top + 10, 36, 2.2))
    L.shade(31, rect(x + 2, top, 2.4, 282) + rect(x + 5, 340, 5, 16), .3)
    L.add(31, "#8C9593", rect(x + 8, top + 24, 13, 17))
    L.shade(31.1, rect(x + 15, top + 24, 6, 17), .25)
    L.line(32, pc, 2, "M%s %sQ%s %s %s %s" % (x, top + 18, x - 8, top + 6, x - 24, top + 4))
    L.add(32, "#4A4650", poly([(x - 38, top + 5), (x - 14, top + 5), (x - 19, top + 13), (x - 33, top + 13)]))
    L.add(33, "#F5ECD2" if L.day else "#FFE7A8", ell(x - 26.5, top + 13.5, 6, 2), raw=not L.day)
    glow(L, 34, x - 26, top + 20, 64, .6)
    glow(L, 5, x - 20, 340, 70, .5, ry=22)
    wires(L, 36, "M%s %sQ300 %s -8 %sM%s %sQ300 %s -8 %s" % (x, top + 8, top + 38, top + 18, x, top + 12, top + 50, top + 30), .8, 1)
    if not L.night:
        L.shade(5, poly([(x - 2, 352), (x + 5, 352), (x - 38, 330), (x - 50, 333)]), .14)


def scooter(L, x, base, col="#C7726B", z=40, flip=False):
    """A parked scooter seen from the side (about 70 long)."""
    s = -1 if flip else 1
    X = lambda v: x + s * v  # noqa: E731
    wh = "".join(ell(X(v), base - 9, 9) for v in (10, 58))
    L.add(z, "#3E3A44", wh)
    L.add(z + .1, "#9A98A0", "".join(ell(X(v), base - 9, 3.5) for v in (10, 58)))
    body = "M%s %sQ%s %s %s %sL%s %sQ%s %s %s %sL%s %sz" % (
        f(X(4)), f(base - 14), f(X(6)), f(base - 30), f(X(22)), f(base - 30), f(X(40)), f(base - 24), f(X(54)), f(base - 40), f(X(62)), f(base - 24),
        f(X(64)), f(base - 14))
    L.add(z + .2, col, body)
    L.shade(z + .3, rect(min(X(4), X(64)), base - 18, 60, 4), .2)
    L.add(z + .2, "#4A4650", poly([(X(14), base - 31), (X(38), base - 31), (X(36), base - 36), (X(16), base - 36)]))
    L.line(z + .2, "#4A4650", 2, seg(X(54), base - 40, X(50), base - 58) + seg(X(44), base - 58, X(56), base - 58))
    L.add(z + .3, "#F1E6C8" if L.day else "#FFE7A8", ell(X(55), base - 46, 2.5), raw=not L.day)
    if not L.night:
        L.shade(1, poly([(min(X(0), X(68)), base), (max(X(0), X(68)), base), (max(X(0), X(68)) + 40, base + 10), (min(X(0), X(68)) + 30, base + 12)]), .14)


# ---------------------------------------------------------------- Hanoi old quarter
HANOI = [
    (0, 78, 96, "ochre", "gable", 3, True, "closed", None, None),
    (78, 92, 104, "terra", "tile", 3, True, "open", (ACC["teal"], ACC["cream"]), "#4F6B5E"),
    (170, 64, 152, "cream", "flat", 2, False, "closed", None, None),
    (234, 100, 142, "sage", "tile", 2, False, "closed", None, None),
    (334, 70, 158, "mustard", "flat", 2, False, "closed", None, None),
    (404, 88, 134, "pink", "gable", 3, False, "closed", None, None),
    (492, 76, 90, "teal", "tile", 3, True, "open", (ACC["red"], ACC["cream"]), "#B5654F"),
    (568, 72, 76, "ochre", "flat", 3, True, "closed", None, "#5B7A6A"),
]


def houses(L, rng, rows):
    for x, w, top, c, rk, nf, det, mode, awn, sign in rows:
        tube_house(L, rng, x, w, top, FACADES[c], nf, rk, det, mode, awn, sign)
        cast(L, x, w, 40, op=.15 if det else .09)


def hanoi_far(L):
    city_far(L, "hanoi", moon=(380, 50))


def hanoi_mid(L):
    rng = rnd("hanoi-mid")
    ground(L)
    houses(L, rng, HANOI)
    big_tree(L, rng)
    pole(L, 168, 112)
    pole(L, 548, 106)
    wires(L, 60, sag(168, 115, 548, 109, 17) + sag(168, 118, 548, 112, 13) + sag(168, 124, 548, 120, 10) + sag(168, 111, 548, 115, 21) +
          "M168 115Q80 134 -6 112M168 120Q90 140 -6 126M548 111Q600 128 646 100M548 117Q604 138 646 124"
          "M548 118Q530 140 508 156M548 122Q566 144 584 150M168 120Q150 140 132 170M168 124Q186 150 196 168"
          "M160 116C150 130 176 134 182 142M556 112C540 126 566 132 572 140")
    street_light(L)


def hanoi_near(L):
    rng = rnd("hanoi-near")
    potted(L, rng, 42, 355, 1.0, kind="leafy")
    potted(L, rng, 88, 356, .6, pot="#D2C7B0", kind="bush")
    near_pole(L)
    stool(L, 622, 352, "#C7726B", 11)
    stool(L, 626, 333, "#6F92B4", 9, z=42)
    foliage_corner(L, rng)


# ---------------------------------------------------------------- Saigon
SAIGON = [
    (0, 70, 70, "teal", "flat", 4, True, "open", (ACC["gold"], ACC["cream"]), "#B5654F"),
    (70, 56, 88, "pink", "flat", 4, True, "closed", None, "#4F6B5E"),
    (126, 60, 120, "mustard", "flat", 3, False, "closed", None, None),
    (186, 84, 150, "white", "flat", 2, False, "closed", None, None),
    (270, 64, 136, "sage", "flat", 3, False, "closed", None, None),
    (334, 80, 156, "cream", "tile", 2, False, "closed", None, None),
    (414, 62, 124, "blue", "flat", 3, False, "closed", None, None),
    (476, 58, 84, "terra", "flat", 4, True, "open", (ACC["teal"], ACC["cream"]), "#D9B35E"),
    (534, 106, 60, "ochre", "flat", 5, True, "closed", None, "#5B7A6A"),
]


def saigon_far(L):
    sky(L, sun=(420, 64), dsun=(540, 240), moon=(150, 56), seed="saigon", clouds=((200, 60, 1), (380, 40, .8), (90, 110, .9)))
    towers_band(L, 10, "sg0", "#C6D2D6", [(-6, 40, 110), (60, 30, 132), (110, 44, 88), (200, 36, 120), (300, 26, 76), (340, 48, 100),
                                          (420, 34, 124), (480, 44, 80), (560, 38, 110), (600, 46, 130)], wins=False)
    haze(L, 12, 90, op=.8)
    towers_band(L, 15, "sg1", "#B2C1C8", [(20, 46, 128), (90, 38, 146), (160, 30, 110), (232, 52, 98), (318, 22, 62), (312, 34, 80),
                                          (380, 50, 106), (470, 40, 120), (540, 52, 144), (610, 36, 130)])
    L.add(16, "#B2C1C8", poly([(329, 62), (329, 44), (331, 40), (333, 44), (333, 62)]))
    haze(L, 17, 110, op=.55)
    city_band(L, 20, "sg2", 214, 12, "#A6B8C0", 26, 46, wins=.6)
    haze(L, 21, 160, op=.4)


def saigon_mid(L):
    rng = rnd("saigon-mid")
    ground(L)
    houses(L, rng, SAIGON)
    big_tree(L, rng, x=600, side="right", top=10, trunk="#7A6A5C")
    pole(L, 150, 106)
    wires(L, 60, sag(150, 109, 520, 104, 16) + sag(150, 114, 520, 108, 12) + sag(150, 120, 520, 116, 9) +
          "M150 109Q70 128 -6 106M150 114Q70 138 -6 122M150 118Q130 140 118 160M150 120Q170 146 186 160"
          "M142 110C132 124 158 130 164 138M520 104L524 300")
    L.add(50, "#5B565F", rect(519, 100, 3.4, 200))
    street_light(L)


def saigon_near(L):
    rng = rnd("saigon-near")
    scooter(L, 6, 352, "#6F92B4")
    potted(L, rng, 100, 356, .55, pot="#B9795B", kind="bush")
    scooter(L, 556, 354, "#C7726B")
    potted(L, rng, 618, 356, .8, kind="leafy")


# ---------------------------------------------------------------- wet market
def market_far(L):
    city_far(L, "market", sun=(470, 64), moon=(200, 54), tops=(166, 150, 136), wins=.6)


UMBR = [(70, 168, 62, "#C4766A"), (566, 162, 66, "#7FA39A"), (180, 196, 40, "#D9B35E")]


def umbrella(L, x, y, r, c, z=40):
    """A big faded market umbrella with alternating panels and a pole."""
    L.add(z, "#6E625C", rect(x - 1.5, y, 3, 300 - y))
    ribs = [x - r + 2 * r * k / 6 for k in range(7)]
    a, b = "", ""
    for k in range(6):
        p = poly([(x, y - r * .45), (ribs[k], y), (ribs[k + 1], y)])
        if k % 2:
            a += p
        else:
            b += p
    L.add(z + .1, c, a)
    L.add(z + .1, lm(c, .45), b)
    L.add(z + .2, c, "".join(ell((ribs[k] + ribs[k + 1]) / 2, y, r / 6, 3) for k in range(6)))
    L.shade(z + .3, poly([(x, y - r * .45), (x + r, y), (x, y)]), .12)
    if not L.night:
        L.shade(0.6, ell(x + r * .5, 304, r * 1.1, 6), .12)


def stall(L, rng, x, w, top=262, z=30, goods=("#8BA67A", "#C97E64", "#D9B35E", "#B9707F", "#E3A29B")):
    """A market table with heaps of produce in low baskets."""
    L.add(z, "#9B7A5E", rect(x, top, w, 6))
    L.shade(z + .1, rect(x, top + 6, w, 32), .2)
    L.add(z, "#7D6250", rect(x + 4, top + 6, 4, 32) + rect(x + w - 8, top + 6, 4, 32))
    k, bx, bs, hl = 0, x + 6, "", ""
    while bx < x + w - 16:
        bw = round(rng.uniform(17, 24))
        bs += poly([(bx, top), (bx + bw, top), (bx + bw - 2, top - 6), (bx + 2, top - 6)])
        L.add(z + .3, goods[k % len(goods)], "M%d %dq%g %d %d 0" % (bx + 1, top - 5, bw / 2 - 1, -20, bw - 2))
        hl += rect(bx + 5, top - 12, 3, 2) + rect(bx + bw - 9, top - 9, 2, 2)
        bx += bw + 3
        k += 1
    L.add(z + .2, "#B89A70", bs)
    L.light(z + .4, hl, .5)
    if not L.night:
        L.shade(0.6, poly([(x, 300), (x + w, 300), (x + w + 30, 314), (x + 26, 314)]), .12)


def market_mid(L):
    rng = rnd("market-mid")
    ground(L, "#CDC4B2", "#B3A897", seams=False)
    L.add(1, "#7F8FA0", ell(380, 330, 70, 5) + ell(200, 345, 50, 4), .1)
    # the market hall: a long roof on posts, its dim interior, a back row of stalls under faded tarps
    L.add(10, "#CDBFA6", rect(0, 150, 640, 150))
    L.add(11, L.lin("in", 0, 150, 0, 300, [(0, SH, .35), (.5, SH, .05)], raw=True), rect(0, 150, 640, 150))
    tarps = [ACC["red"], ACC["teal"], ACC["gold"], ACC["blue"], ACC["green"], ACC["rose"], ACC["teal"], ACC["red"]]
    rr = rnd("market-back")
    for i, x in enumerate(range(0, 640, 80)):
        c = tarps[i] if not 170 < x < 470 else calm(tarps[i], .45)
        L.add(11.5, c, poly([(x + 2, 174), (x + 78, 174), (x + 82, 192), (x - 2, 192)]))
        L.add(11.6, "#A58C70" if not 170 < x < 470 else calm("#A58C70", .3), rect(x + 6, 232, 68, 30))
        for row, y in enumerate((214, 226) if not 170 < x < 470 else ()):
            for k in range(6):
                gc = (ACC["green"], ACC["gold"], ACC["red"], ACC["rose"])[(i + k + row) % 4]
                L.add(11.7, gc if not 170 < x < 470 else calm(gc, .45), rect(x + 8 + k * 11, y + rr.randint(-2, 2), 9, 8))
    L.shade(11.8, "".join(rect(x + 2, 192, 76, 6) for x in range(0, 640, 80)) + rect(0, 262, 640, 38), .2)
    L.line(11.9, "#6E625C", .8, "".join(vline(x + 20, 192, 14) + vline(x + 60, 192, 10) for x in range(0, 640, 80)), .7)
    L.add(11.9, "#B89A70", "".join(ell(x + 20, 210, 6, 4) for x in range(0, 640, 80)))
    for x in (60, 190, 320, 450, 580):
        L.add(12, "#8E8A80", rect(x - 3, 150, 6, 150))
        L.shade(12.1, rect(x, 150, 3, 150), .25)
    roofc = "#B8B4A6"
    L.add(14, roofc, poly([(-10, 156), (650, 156), (650, 138), (-10, 138)]))
    L.line(14.1, SH, .8, "".join(vline(x, 139, 16) for x in range(-6, 650, 9)), .15)
    L.light(14.2, rect(-10, 138, 660, 3), .5)
    L.add(14.2, dm(roofc, .35), rect(-10, 156, 660, 5))
    L.add(13, "#C9C4B4", poly([(-10, 138), (650, 138), (610, 110), (30, 110)]))
    L.shade(13.1, poly([(400, 110), (610, 110), (650, 138), (420, 138)]), .12)
    # hanging bulbs over the aisle
    pts = [(130, 176), (255, 180), (385, 178), (515, 176)]
    L.line(20, "#5C5964", .8, "".join(vline(x, 160, y - 160) for x, y in pts), .8)
    L.add(21, "#E9DFC4" if L.day else LIT, "".join(ell(x, y + 2, 3) for x, y in pts), raw=not L.day)
    for x, y in pts:
        glow(L, 21.5, x, y + 10, 70, .45)
    stall(L, rng, 10, 150)
    stall(L, rng, 480, 150)
    stall(L, rng, 250, 140, top=270, goods=("#A9B88A", "#C9A27A"))
    for x, y, r, c in UMBR:
        umbrella(L, x, y, r, c)
    night_veil(L, 63, .1)


def basket(L, rng, x, base, r, goods, z=20):
    L.add(z, "#A9875E", poly([(x - r, base - r * .7), (x + r, base - r * .7), (x + r * .8, base), (x - r * .8, base)]))
    L.line(z + .1, "#7D6040", .7, "".join(hline(x - r * .9, base - r * .7 + k * 4, r * 1.8) for k in range(1, int(r * .7 / 4) + 1)), .5)
    L.shade(z + .1, poly([(x + r * .2, base - r * .7), (x + r, base - r * .7), (x + r * .8, base), (x + r * .15, base)]), .2)
    L.add(z + .2, goods, "".join(ell(x + rng.uniform(-r * .75, r * .75), base - r * .7 - rng.uniform(0, r * .35), r * .28) for _ in range(7)))
    L.light(z + .3, "".join(ell(x + rng.uniform(-r * .7, r * .4), base - r * .9, r * .1) for _ in range(4)), .4)
    if not L.night:
        L.shade(1, ell(x + r * .9, base, r * 1.2, 3), .15)


def market_near(L):
    rng = rnd("market-near")
    basket(L, rng, 30, 356, 26, "#8BA67A")
    basket(L, rng, 86, 352, 18, "#C97E64")
    basket(L, rng, 560, 356, 22, "#D9B35E")
    basket(L, rng, 612, 352, 26, "#B9707F")
    L.add(20, "#6F92B4", rect(500, 330, 34, 24))
    L.shade(20.1, rect(522, 330, 12, 24), .25)
    L.line(20.2, "#4E6A8A", .8, "".join(hline(502, y, 30) for y in (336, 342, 348)), .6)


# ---------------------------------------------------------------- street food corner
def food_far(L):
    city_far(L, "food", sun=(220, 60), dsun=(130, 240), moon=(380, 52), tops=(186, 168, 150))


def food_mid(L):
    rng = rnd("food-mid")
    ground(L, vp=360)
    # a corner building: the long face to the right, the short face turning away at the left
    tube_house(L, rng, 0, 120, 118, FACADES["mustard"], 3, "flat", True, "open", (ACC["red"], ACC["cream"]), "#B5654F")
    L.add(10, "#C7AC6A", poly([(120, 118), (160, 128), (160, 300), (120, 300)]))
    L.shade(10.1, poly([(120, 118), (160, 128), (160, 300), (120, 300)]), .22)
    tube_house(L, rng, 160, 90, 150, FACADES["cream"], 2, "tile", False)
    tube_house(L, rng, 250, 110, 166, FACADES["sage"], 2, "flat", False)
    tube_house(L, rng, 360, 90, 146, FACADES["pink"], 2, "gable", False)
    tube_house(L, rng, 450, 96, 108, FACADES["terra"], 3, "tile", True, "open", (ACC["teal"], ACC["cream"]), "#4F6B5E")
    tube_house(L, rng, 546, 94, 92, FACADES["teal"], 3, "flat", True, "closed")
    for x, w, h, det in ((0, 160, 40, 1), (160, 90, 30, 0), (250, 110, 26, 0), (360, 90, 30, 0), (450, 190, 40, 1)):
        cast(L, x, w, h, op=.15 if det else .09)
    round_tree(L, rng, 600, 300, 120, 44)
    string_lights(L, 64, 0, 170, 640, 160, 14, 22)
    street_light(L)


def low_table(L, x, base, w=54, c="#B9C4C9", z=30):
    L.add(z, c, rect(x - w / 2, base - 26, w, 4))
    L.add(z, dm(c, .2), rect(x - w / 2 + 4, base - 22, 3, 22) + rect(x + w / 2 - 7, base - 22, 3, 22))
    L.shade(z + .1, rect(x - w / 2, base - 22, w, 2), .2)
    L.add(z + .2, "#F1E6D2", ell(x - 10, base - 27, 7, 2.5) + ell(x + 10, base - 27, 7, 2.5))
    L.add(z + .3, "#E8C88A", ell(x - 10, base - 28, 4, 1.2) + ell(x + 10, base - 28, 4, 1.2))
    if not L.night:
        L.shade(1, poly([(x - w / 2, base), (x + w / 2, base), (x + w / 2 + 30, base + 4), (x - w / 2 + 30, base + 4)]), .14)


def food_near(L):
    rng = rnd("food-near")
    # a noodle cart with a glass case at the left
    L.add(30, "#8B7A6A", rect(6, 290, 90, 40))
    L.shade(30.1, rect(70, 290, 26, 40), .2)
    L.add(30.2, "#D6E2E6", rect(10, 258, 82, 32), .7)
    L.light(30.3, rect(14, 260, 12, 28), .5)
    L.add(30.2, "#C97E64", ell(30, 282, 10, 6) + ell(60, 283, 12, 6))
    L.add(30.3, "#6E625C", rect(6, 254, 90, 4))
    L.add(30.4, "#B8B0A6", rect(76, 236, 20, 22) + ell(86, 236, 10, 3))
    L.line(30.5, "#FFFFFF", 1.4, "M80 232q-4-8 2-14M88 230q-4-8 2-14", L.pick(.5, .4, .25), raw=True)
    L.add(30.5, "#3E3A44", ell(20, 333, 9) + ell(82, 333, 9))
    if not L.day:
        glow(L, 31, 50, 270, 60, .5)
    if not L.night:
        L.shade(1, poly([(6, 340), (96, 340), (140, 352), (50, 352)]), .15)
    low_table(L, 560, 354)
    stool(L, 524, 354, "#6F92B4", 9)
    stool(L, 604, 354, "#C7726B", 9)
    stool(L, 150, 356, "#C7726B", 8)
    foliage_corner(L, rng, 500, 660, -20, 20, n=12)


# ---------------------------------------------------------------- Tet street
TET = [
    (0, 84, 92, "ochre", "tile", 3, True, "open", ("#D9584A", "#F2D08A"), "#C9463A"),
    (84, 86, 110, "cream", "gable", 3, True, "closed", None, "#D9584A"),
    (170, 74, 150, "pink", "flat", 2, False, "closed", None, None),
    (244, 96, 140, "mustard", "tile", 2, False, "closed", None, None),
    (340, 70, 156, "white", "flat", 2, False, "closed", None, None),
    (410, 84, 132, "sage", "gable", 3, False, "closed", None, None),
    (494, 72, 96, "terra", "tile", 3, True, "open", ("#D9584A", "#F2D08A"), "#C9463A"),
    (566, 74, 80, "teal", "flat", 3, True, "closed", None, "#D9584A"),
]


def tet_far(L):
    city_far(L, "tet", sun=(400, 58), moon=(220, 54))


def tet_mid(L):
    rng = rnd("tet-mid")
    ground(L)
    houses(L, rng, TET)
    # plain red and gold banners strung across the street (no writing)
    for y, c in ((112, "#C9463A"), (126, "#E0B04A")):
        L.line(58, "#6E5A55", .8, sag(0, y - 4, 640, y - 8, 4), .8)
    flags = ""
    gold = ""
    for k in range(24):
        x = 6 + k * 26.5
        y = 110 + 4 * (1 - ((x - 320) / 320) ** 2)
        p = poly([(x, y), (x + 14, y), (x + 7, y + 12)])
        if k % 2:
            flags += p
        else:
            gold += p
    L.add(59, "#C9463A", flags)
    L.add(59, "#E0B04A", gold)
    lanterns(L, [(40, 196), (126, 200), (532, 198), (604, 194), (250, 160), (390, 160)], 8)
    street_light(L)


def peach(L, rng, x, base, z=50):
    """A peach blossom tree in a pot: dark twisting branches, small pink flowers clustered along them."""
    R = round
    L.add(z, "#5E4A44", poly([(x - 5, base - 30), (x - 9, base - 80), (x - 2, base - 130), (x + 3, base - 128), (x - 2, base - 80), (x + 4, base - 30)]))
    # branches: (start, control, end)
    br = [((x - 6, base - 90), (x - 30, base - 110), (x - 52, base - 170)), ((x - 2, base - 120), (x + 30, base - 140), (x + 64, base - 150)),
          ((x, base - 128), (x + 12, base - 180), (x - 4, base - 214)), ((x - 30, base - 130), (x - 64, base - 136), (x - 80, base - 120)),
          ((x + 20, base - 138), (x + 34, base - 176), (x + 46, base - 196)), ((x - 40, base - 150), (x - 30, base - 190), (x - 26, base - 206))]
    L.line(z, "#5E4A44", 2, "".join("M%d %dQ%d %d %d %d" % (a[0], a[1], c[0], c[1], e[0], e[1]) for a, c, e in br))
    pts = []
    for a, c, e in br:
        for k in range(6):
            t = .25 + k * .15
            px = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * e[0]
            py = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * e[1]
            pts.append((R(px + rng.uniform(-7, 7)), R(py + rng.uniform(-7, 7))))
    L.add(z + .1, "#E89AAD", "".join(ell(px, py, 5, 4) for px, py in pts))
    L.add(z + .2, "#F8D6DE", "".join(ell(px - 1, py - 1, 2) for px, py in pts[::2]))
    L.add(z + .3, "#C2546E", "".join(rect(px, py, 2, 2) for px, py in pts[1::3]))
    L.add(z + .4, "#C9463A", rect(x - 24, base - 32, 48, 32))
    L.shade(z + .5, rect(x + 6, base - 32, 18, 32), .25)
    L.add(z + .5, "#E0B04A", rect(x - 26, base - 36, 52, 5))
    if not L.night:
        L.shade(1, poly([(x - 24, base), (x + 24, base), (x + 80, base - 8), (x + 30, base - 12)]), .15)


def kumquat(L, rng, x, base, z=50):
    L.add(z, "#B5654F", poly([(x - 20, base - 28), (x + 20, base - 28), (x + 16, base), (x - 16, base)]))
    L.shade(z + .1, poly([(x + 4, base - 28), (x + 20, base - 28), (x + 16, base), (x + 4, base)]), .25)
    cl = [(x + rng.uniform(-22, 22), base - 50 - rng.uniform(-18, 26), rng.uniform(10, 16)) for _ in range(8)]
    canopy(L, z + .1, cl, lightx=x + 10, tones=("#3F5E3F", "#56794E", "#7F9F62", "#B5C786"))
    L.add(z + .5, "#F0A13C", "".join(ell(round(cx + rng.uniform(-8, 8)), round(cy + rng.uniform(-6, 6)), 3) for cx, cy, r in cl for _ in range(2)))
    L.add(z + .6, "#C9463A", "".join(rect(cx - 2, cy - 14, 4, 7) for cx, cy, r in cl[:3]))
    if not L.night:
        L.shade(1, poly([(x - 16, base), (x + 16, base), (x + 60, base - 6), (x + 24, base - 10)]), .15)


def tet_near(L):
    rng = rnd("tet-near")
    peach(L, rng, 56, 356)
    kumquat(L, rng, 586, 356)
    lanterns(L, [(618, 120), (586, 140)], 10, cord=30)


SETS = [
    spec("hanoi-old-quarter-street", "Hanoi old quarter street", "street",
         ["hanoi", "old-quarter", "tube-house", "street", "vietnam", "shophouse", "wires", "city"], hanoi_far, hanoi_mid, hanoi_near),
    spec("saigon-street", "Saigon street", "street",
         ["saigon", "ho-chi-minh", "street", "city", "high-rise", "motorbike", "traffic", "vietnam", "shophouse"], saigon_far, saigon_mid, saigon_near),
    spec("wet-market", "Wet market", "street",
         ["market", "wet-market", "cho", "stall", "vegetables", "vietnam", "street", "shopping"], market_far, market_mid, market_near),
    spec("street-food-corner", "Street food corner", "street",
         ["street-food", "food", "pho", "stool", "low-table", "vietnam", "night-market", "corner"], food_far, food_mid, food_near),
    spec("tet-decorated-street", "Tet decorated street", "festival",
         ["tet", "lunar-new-year", "peach-blossom", "lantern", "banner", "festival", "vietnam", "street", "kumquat"], tet_far, tet_mid, tet_near),
]
