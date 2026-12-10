"""Street and indoor sets of the "sets" pack."""
from lib import *  # noqa: F401,F403


def spec(id, label, category, tags, far, mid, near):
    return dict(id=id, label=label, category=category, tags=tags, far=far, mid=mid, near=near)


def towers_lights(l, towers, r):
    if l.m == "day":
        return
    pts = []
    for x, top, w in towers:
        for _ in range(w // 8):
            wx, wy = x + r.randint(3, max(4, w - 7)), r.randint(top + 6, 290)
            pts.append(f"M{wx} {wy}h2v3h-2z")
    l.D("".join(pts), "lit", op=.7)


# ---------------------------------------------------------------- streets
def hanoi():
    s = "hanoi"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(500, 66), dsun=(110, 232))
        skyline(l, r, "haze", tmin=170, tmax=236, wmin=28, wmax=48, peaks=True)
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        ground(l)
        terrace(l, r, ws=(38, 54), hs=(122, 176), signs=("red", "yellow", "blue", "orange", "green", "teal"))
        l.R(94, 70, 5, 230, "K", o=True)
        l.R(560, 80, 5, 220, "K", o=True)
        wires(l, [74, 86, 100], "D", sag=16)
        return l

    def near(m):
        l = Lay(m)
        l.R(18, 120, 11, 180, "K", o=True)
        l.C(26, 100, 52, "leaf", o=True)
        l.C(-8, 150, 36, "leaf", o=True)
        l.C(58, 142, 32, "leaf", o=True)
        lamp(l, 598, 150)
        return l

    return spec("hanoi-old-quarter-street", "Hanoi old quarter street", "street",
                ["hanoi", "old-quarter", "tube-house", "street", "vietnam", "shophouse", "wires", "city"], far, mid, near)


def saigon():
    s = "saigon"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(80, 60), dsun=(540, 238))
        tw = []
        x = 0
        while x < 640:
            w = r.randint(26, 46)
            top = r.randint(70, 205)
            tw.append((x, top, w))
            l.R(x, top, w, 300 - top, "haze")
            if r.random() < .3:
                l.R(x + w / 2 - 1, top - 20, 2, 20, "haze")
            x += w
        towers_lights(l, tw, rnd(s + "w"))
        l.R(0, 280, 640, 20, "D", op=.55)
        bx = 14
        rr = rnd(s + "bikes")
        d = ""
        while bx < 630:
            d += f"M{bx} 290h12v-5h-5v-4h-3v4h-4zM{bx - 1} 291h4v4h-4zM{bx + 9} 291h4v4h-4z"
            bx += rr.randint(22, 60)
        l.D(d, "dark", op=.45)
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        ground(l)
        terrace(l, r, ws=(46, 66), hs=(78, 118), roles=("L", "M", "L", "D"), fl=30, signs=("blue", "red", "yellow", "teal", "orange"), bal=.2, pitched=.1)
        tree(l, 170, 300, 56, 26)
        tree(l, 480, 300, 56, 26)
        wires(l, [92, 106], "D", span=(0, 640), sag=12)
        l.R(300, 90, 4, 210, "K", o=True)
        return l

    def near(m):
        l = Lay(m)
        lamp(l, 36, 150)
        bush(l, 584, 300, 24)
        l.R(612, 190, 4, 110, "D", o=True)
        l.R(600, 176, 28, 16, "blue", o=True)
        return l

    return spec("saigon-street", "Saigon street", "street",
                ["saigon", "ho-chi-minh", "street", "city", "high-rise", "motorbike", "traffic", "vietnam", "shophouse"], far, mid, near)


def market():
    s = "market"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(540, 62), dsun=(520, 236))
        skyline(l, r, "haze", tmin=190, tmax=240, wmin=36, wmax=60, peaks=True)
        l.P([0, 180, 80, 150, 160, 180, 240, 150, 320, 180, 400, 150, 480, 180, 560, 150, 640, 180, 640, 300, 0, 300], "haze")
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        ground(l)
        cols = ["red", "blue", "yellow", "green"]
        for i in range(4):
            x = 6 + i * 158
            w = 148
            l.R(x + 6, 156, 5, 144, "K", o=True)
            l.R(x + w - 12, 156, 5, 144, "K", o=True)
        for i in range(4):
            x = 6 + i * 158
            w = 148
            pts = [x - 6, 134, x + w + 6, 134, x + w + 10, 168]
            xx = x + w + 10
            while xx > x - 10:
                pts += [xx - 8, 160, xx - 16, 168]
                xx -= 16
            l.P(pts, cols[i], o=True, op=.85)
        for i in range(4):
            x = 6 + i * 158
            l.R(x + 8, 262, 132, 8, "K", o=True)
            l.R(x + 12, 270, 5, 30, "K")
            l.R(x + 123, 270, 5, 30, "K")
        pc = ["green", "orange", "red", "yellow", "green", "orange"]
        for i in range(4):
            x = 6 + i * 158
            for k in range(5):
                l.C(x + 22 + k * 25, 255, 8, pc[(k + i) % 6], o=True)
        for i in range(4):
            x = 6 + i * 158
            l.L(x + 74, 168, x + 74, 188, "K", 1)
            l.E(x + 74, 196, 6, 9, "red" if i % 2 else "orange", o=True)
        return l

    def near(m):
        l = Lay(m)
        l.E(46, 292, 36, 10, "M", o=True)
        l.R(10, 270, 72, 22, "M", o=True)
        l.D("M18 270v22M34 270v22M50 270v22M66 270v22", "K", op=.0)
        for k in range(4):
            l.C(22 + k * 17, 268, 9, ["orange", "green", "red", "yellow"][k], o=True)
        l.R(574, 252, 56, 48, "K", o=True)
        l.R(574, 252, 56, 8, "M", o=True)
        l.R(584, 228, 40, 24, "M", o=True)
        l.S("M574 276h56M584 240h40", "K", 1.2, .6)
        return l

    return spec("wet-market", "Wet market", "street",
                ["market", "wet-market", "cho", "stall", "vegetables", "vietnam", "street", "shopping"], far, mid, near)


def streetfood():
    s = "food"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(130, 64), dsun=(520, 236))
        skyline(l, r, "haze", tmin=150, tmax=220, wmin=30, wmax=52, peaks=True)
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        ground(l)
        l.R(0, 124, 640, 176, "L", o=True)
        l.R(0, 118, 640, 10, "D", o=True)
        for x in (30, 250, 470):
            l.R(x, 200, 90, 100, "D", o=True)
            l.R(x + 6, 206, 78, 40, "glass", o=True)
        l.P([20, 170, 620, 170, 640, 196, 0, 196], "red", o=True, op=.8)
        xx = 0
        d = ""
        while xx < 640:
            d += f"M{xx} 170h20l-5 26h-10z"
            xx += 40
        l.D(d, "white", op=.7)
        l.S("M0 140Q160 168 320 140T640 140", "K", 1)
        bl = [(x, 148 + (6 if (x // 70) % 2 else 0)) for x in range(40, 640, 70)]
        for x, y in bl:
            l.C(x, y, 3.5, "lit" if m != "day" else "yellow")
        glows(l, bl, 20)
        l.R(408, 236, 96, 44, "M", o=True)
        l.R(404, 232, 104, 8, "D", o=True)
        l.E(440, 228, 20, 8, "metal" if False else "D", o=True)
        l.C(480, 262, 7, "D", o=True)
        l.C(430, 284, 8, "dark", o=True)
        l.C(488, 284, 8, "dark", o=True)
        l.R(456, 190, 3, 42, "K")
        l.P([420, 192, 496, 192, 458, 170], "red", o=True)
        return l

    def near(m):
        l = Lay(m)
        for x0, dx in ((8, 1), (548, 1)):
            l.R(x0 + 6, 270, 70, 5, "D", o=True)
            l.R(x0 + 12, 275, 5, 25, "D")
            l.R(x0 + 65, 275, 5, 25, "D")
            l.E(x0 + 26, 266, 9, 4, "white", o=True)
            l.E(x0 + 52, 266, 9, 4, "red", o=True)
        for x in (-4, 66, 536, 606):
            l.R(x + 4, 276, 22, 5, "blue" if (x // 10) % 2 else "red", o=True, op=.9)
            l.R(x + 6, 281, 4, 19, "blue" if (x // 10) % 2 else "red", op=.9)
            l.R(x + 20, 281, 4, 19, "blue" if (x // 10) % 2 else "red", op=.9)
        return l

    return spec("street-food-corner", "Street food corner", "street",
                ["street-food", "food", "pho", "stool", "low-table", "vietnam", "night-market", "corner"], far, mid, near)


def tet():
    s = "tet"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(520, 62), dsun=(110, 234))
        skyline(l, r, "haze", tmin=170, tmax=236, wmin=28, wmax=48, peaks=True)
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        ground(l)
        terrace(l, r, ws=(40, 54), hs=(122, 170), roles=("L", "M", "M", "L"), signs=("red", "red", "yellow", "red"), bal=.3)
        l.S("M0 70Q160 100 320 72T640 78", "K", 1)
        lp = [(x, 92 + (x // 70 % 2) * 6) for x in range(30, 640, 70)]
        lanterns(l, lp, 8)
        glows(l, [(x, y + 4) for x, y in lp], 22)
        for x in (150, 360, 540):
            l.R(x, 120, 16, 74, "red", o=True)
        l.D("".join(f"M{x} 120h16v5h-16zM{x} 189h16v5h-16z" for x in (150, 360, 540)), "yellow")
        l.D("".join(f"M{x - 2} 232h5v68h-5z" for x in (60, 270, 500)), "K", o=True)
        l.S("".join(f"M{x} 252L{x - 26} 224M{x} 244L{x + 28} 216M{x} 262L{x + 24} 250" for x in (60, 270, 500)), "K", 2.5)
        rr = rnd(s + "blossom")
        for x in (60, 270, 500):
            for _ in range(7):
                l.C(x + rr.randint(-32, 32), 222 + rr.randint(-18, 22), rr.randint(6, 9), "pink", o=True, op=.95)
        return l

    def near(m):
        l = Lay(m)
        l.S("M-6 18Q60 34 120 76", "K", 6)
        l.S("M30 30Q50 8 74 2M80 58Q110 38 130 30", "K", 3)
        rr = rnd(s + "nb")
        for _ in range(10):
            l.C(rr.randint(10, 140), rr.randint(14, 90), rr.randint(6, 10), "pink", o=True)
        l.S("M640 36Q560 62 480 30", "K", 1)
        lp = [(x, 56 + (x // 10 % 3) * 6) for x in (500, 540, 590, 626)]
        lanterns(l, lp, 9)
        glows(l, lp, 22)
        l.P([584, 300, 622, 300, 628, 268, 578, 268], "orange", o=True)
        l.C(603, 240, 28, "leaf", o=True)
        for dx, dy in ((-12, 0), (10, -6), (-2, 14), (14, 12), (-14, -14)):
            l.C(603 + dx, 238 + dy, 4, "orange", o=True)
        return l

    return spec("tet-decorated-street", "Tet decorated street", "festival",
                ["tet", "lunar-new-year", "peach-blossom", "lantern", "banner", "festival", "vietnam", "street", "kumquat"], far, mid, near)


# ---------------------------------------------------------------- indoors
def room(l, m, wall="L", floor="M"):
    l.R(0, 0, 640, 300, wall)
    l.R(0, 300, 640, 60, floor)
    l.R(0, 288, 640, 12, "gline", op=.6)
    l.R(0, 299, 640, 3, "gline")
    l.R(0, 318, 640, 2, "white", op=.35)


def window(l, m, x, y, w, h, seed, curtains="pink"):
    r = rnd(seed + "win")
    l.R(x - 5, y - 5, w + 10, h + 10, "D", o=True)
    l.R(x, y, w, h, "sky")
    if m == "night":
        stars(l, seed + str(x), 5, y + h - 10) if False else None
        l.D("".join(f"M{x + r.randint(6, w - 8)} {y + r.randint(6, h // 2)}h2v2h-2z" for _ in range(5)), "moon", op=.8)
        l.C(x + w * .75, y + 18, 8, "moon")
        l.C(x + w * .75 + 4, y + 15, 7, "sky")
    elif m == "dusk":
        l.C(x + w * .3, y + h - 20, 12, "sunc", op=.8)
    else:
        l.C(x + w * .72, y + 20, 9, "sunc", op=.8)
    d = ""
    xx = x
    while xx < x + w - 8:
        bw = r.randint(10, 22)
        bh = r.randint(14, int(h * .5))
        d += f"M{xx} {y + h}v{-bh}h{min(bw, x + w - xx)}v{bh}z"
        xx += bw
    l.D(d, "haze")
    l.S(f"M{x + w / 2} {y}V{y + h}M{x} {y + h / 2}H{x + w}", "D", 2)
    if curtains:
        l.R(x - 20, y - 10, 20, h + 34, curtains, o=True, op=.55)
        l.R(x + w, y - 10, 20, h + 34, curtains, o=True, op=.55)
        l.R(x - 24, y - 12, w + 48, 4, "K", o=True)


def hanging_lamp(l, x, y=70, r=0):
    l.L(x, 0, x, y, "K", 1.2)
    l.P([x - 22, y + 14, x - 8, y, x + 8, y, x + 22, y + 14], "yellow", o=True, op=.9)
    if l.m != "day":
        halo(l, x, y + 18, 80)


def frame(l, x, y, w, h, c="blue"):
    l.R(x, y, w, h, "M", o=True)
    l.R(x + 4, y + 4, w - 8, h - 8, c, op=.45)


def living():
    s = "living"

    def far(m):
        l = Lay(m)
        room(l, m, "L", "M")
        window(l, m, 400, 74, 120, 100, s, "teal")
        frame(l, 90, 84, 48, 36, "blue")
        frame(l, 150, 96, 30, 40, "green")
        hanging_lamp(l, 290, 66)
        return l

    def mid(m):
        l = Lay(m)
        l.R(18, 214, 142, 52, "teal", o=True, op=.8, rx=8)
        l.R(10, 244, 164, 36, "teal", o=True, op=.9, rx=8)
        l.R(4, 232, 26, 50, "teal", o=True, rx=8)
        l.R(158, 232, 26, 50, "teal", o=True, rx=8)
        l.R(30, 232, 34, 22, "yellow", o=True, op=.7, rx=6)
        l.R(14, 280, 6, 20, "K")
        l.R(168, 280, 6, 20, "K")
        l.R(212, 140, 68, 160, "M", o=True)
        l.S("M212 190h68M212 240h68", "K", 1.5, .6)
        l.D("M218 168h8v22h-8zM232 174h8v16h-8zM246 166h8v24h-8zM224 218h10v22h-10zM240 224h8v16h-8zM256 216h10v24h-10z", "red", op=.8)
        l.D("M262 172h8v18h-8zM220 262h8v18h-8zM236 266h10v14h-10z", "blue", op=.8)
        l.R(474, 258, 128, 42, "M", o=True)
        l.R(470, 252, 136, 8, "K", o=True)
        l.R(496, 188, 84, 58, "D", o=True)
        l.R(502, 194, 72, 46, "blue" if m != "day" else "sky", op=.85)
        l.R(526, 246, 6, 6, "D")
        if m != "day":
            l.C(538, 218, 60, "blue", op=.06)
            l.C(538, 218, 36, "blue", op=.08)
        return l

    def near(m):
        l = Lay(m)
        plant(l, 28, 300, 1.5)
        l.R(606, 150, 3, 150, "D")
        l.P([588, 150, 628, 150, 618, 118, 598, 118], "yellow", o=True, op=.9)
        l.R(594, 296, 30, 4, "D", o=True)
        if m != "day":
            halo(l, 608, 134, 64)
        return l

    return spec("home-living-room", "Home living room", "home",
                ["living-room", "home", "sofa", "tv", "house", "indoor", "family", "interior"], far, mid, near)


def kitchen():
    s = "kitchen"

    def far(m):
        l = Lay(m)
        room(l, m, "L", "M")
        l.R(0, 150, 640, 130, "glass", op=.55)
        l.D("".join(f"M{x} 150V280" for x in range(0, 640, 40)), "gline", 0) if False else l.S("".join(f"M{x} 150V280" for x in range(20, 640, 40)) + "M0 215H640", "gline", 1, .5)
        window(l, m, 270, 60, 100, 70, s, "yellow")
        l.R(400, 70, 150, 6, "K", o=True)
        for i, c in enumerate(("red", "green", "yellow", "orange", "blue")):
            l.R(410 + i * 26, 50, 16, 20, c, o=True, op=.85)
        l.S("M60 78H200", "K", 1.5)
        for x in (80, 120, 160):
            l.L(x, 78, x, 100, "D", 2)
            l.E(x, 106, 6, 8, "D", o=True)
        hanging_lamp(l, 320, 6) if False else None
        if m != "day":
            halo(l, 300, 110, 90)
        return l

    def mid(m):
        l = Lay(m)
        l.R(0, 108, 214, 52, "M", o=True)
        l.S("M54 108V160M107 108V160M160 108V160", "K", 1, .5)
        l.R(0, 250, 300, 50, "M", o=True)
        l.S("M60 250V300M120 250V300M180 250V300M240 250V300", "K", 1, .5)
        l.R(-4, 240, 308, 12, "D", o=True)
        l.R(112, 236, 50, 6, "D", o=True)
        l.S("M142 236V218Q142 210 152 210", "D", 3)
        l.E(222, 228, 20, 10, "D", o=True)
        l.R(204, 216, 36, 12, "dark", o=True, op=.7)
        l.R(552, 150, 76, 150, "D", o=True)
        l.S("M552 214H628", "K", 1.5, .6)
        l.R(560, 170, 4, 30, "dark", op=.6)
        l.R(560, 226, 4, 30, "dark", op=.6)
        l.C(260, 232, 7, "red", o=True)
        l.C(274, 234, 6, "orange", o=True)
        return l

    def near(m):
        l = Lay(m)
        l.R(10, 262, 66, 6, "K", o=True)
        l.R(16, 268, 5, 32, "K")
        l.R(66, 268, 5, 32, "K")
        l.E(43, 258, 14, 5, "white", o=True)
        l.R(574, 266, 36, 6, "K", o=True)
        l.R(578, 272, 5, 28, "K")
        l.R(600, 272, 5, 28, "K")
        plant(l, 612, 266, .6, "red")
        return l

    return spec("home-kitchen", "Home kitchen", "home",
                ["kitchen", "home", "cooking", "counter", "stove", "fridge", "house", "interior"], far, mid, near)


def bedroom():
    s = "bedroom"

    def far(m):
        l = Lay(m)
        room(l, m, "glass", "M")
        window(l, m, 470, 70, 100, 96, s, "pink")
        frame(l, 230, 70, 56, 40, "orange")
        frame(l, 296, 80, 36, 50, "teal")
        hanging_lamp(l, 150, 60)
        return l

    def mid(m):
        l = Lay(m)
        l.R(10, 196, 12, 92, "K", o=True)
        l.R(14, 262, 174, 24, "M", o=True)
        l.R(22, 240, 160, 24, "white", o=True)
        l.R(70, 236, 112, 28, "blue", o=True, op=.75)
        l.E(46, 234, 20, 9, "white", o=True)
        l.R(176, 270, 6, 30, "K")
        l.R(14, 286, 6, 14, "K")
        l.R(206, 250, 36, 50, "M", o=True)
        l.S("M206 276h36", "K", 1.2, .6)
        l.R(222, 232, 4, 18, "D")
        l.P([210, 232, 238, 232, 232, 212, 216, 212], "yellow", o=True, op=.9)
        if m != "day":
            halo(l, 224, 226, 56)
        l.R(496, 130, 104, 170, "M", o=True)
        l.S("M548 130V300", "K", 1.5, .7)
        l.R(538, 210, 4, 22, "K")
        l.R(554, 210, 4, 22, "K")
        return l

    def near(m):
        l = Lay(m)
        plant(l, 26, 300, 1.3)
        l.R(588, 262, 36, 38, "teal", o=True, op=.7, rx=6)
        l.E(606, 262, 18, 5, "teal", o=True, op=.9)
        return l

    return spec("bedroom", "Bedroom", "home",
                ["bedroom", "bed", "sleep", "home", "wardrobe", "house", "interior", "night"], far, mid, near)


def office():
    s = "office"

    def far(m):
        l = Lay(m)
        room(l, m, "L", "D")
        for i, x in enumerate((60, 470)):
            window(l, m, x, 64, 116, 100, s + str(i), None)
        l.R(0, 0, 640, 18, "D", o=True)
        for x in (120, 320, 520):
            l.R(x - 30, 14, 60, 5, "lit" if m != "day" else "white", o=True)
        l.R(250 + 8 + 20, 190, 0, 0, "white") if False else None
        return l

    def mid(m):
        l = Lay(m)
        for x in (14, 470):
            l.R(x, 248, 150, 7, "M", o=True)
            l.R(x + 6, 255, 6, 45, "D", o=True)
            l.R(x + 138, 255, 6, 45, "D", o=True)
            l.R(x + 44, 206, 44, 32, "D", o=True)
            l.R(x + 48, 210, 36, 24, "blue" if m != "day" else "sky", op=.9)
            l.R(x + 63, 238, 6, 10, "D")
            l.R(x + 100, 238, 26, 10, "D", o=True)
        l.R(168, 210, 8, 90, "teal", o=True, op=.5)
        l.R(458, 210, 8, 90, "teal", o=True, op=.5)
        l.R(250, 130, 130, 62, "white", o=True)
        l.R(250, 192, 130, 4, "D", o=True)
        return l

    def near(m):
        l = Lay(m)
        plant(l, 30, 300, 1.4, "teal")
        l.R(572, 270, 52, 30, "D", o=True)
        l.R(578, 244, 40, 26, "D", o=True)
        l.R(584, 232, 28, 14, "white", o=True)
        return l

    return spec("office", "Office", "work",
                ["office", "desk", "work", "computer", "workplace", "indoor", "business", "interior"], far, mid, near)


def classroom():
    s = "class"

    def far(m):
        l = Lay(m)
        room(l, m, "L", "M")
        l.R(176, 66, 288, 100, "M", o=True)
        l.R(184, 74, 272, 84, "leaf", o=True)
        l.R(176, 166, 288, 6, "K", o=True)
        l.C(540, 74, 20, "white", o=True)
        l.S("M540 74V62M540 74L550 78", "D", 2)
        window(l, m, 26, 74, 88, 90, s, None)
        hanging_lamp(l, 320, 0) if False else None
        if m != "day":
            l.R(100, 16, 440, 4, "lit", op=.6)
        return l

    def mid(m):
        l = Lay(m)
        for x in (10, 86, 478, 554):
            l.R(x, 248, 58, 6, "M", o=True)
            l.R(x + 4, 254, 5, 46, "D")
            l.R(x + 49, 254, 5, 46, "D")
            l.R(x + 8, 232, 30, 8, "red" if x % 2 else "blue", o=True, op=.8)
        l.R(250, 250, 140, 8, "K", o=True)
        l.R(256, 258, 8, 42, "K", o=True)
        l.R(376, 258, 8, 42, "K", o=True)
        l.R(290, 232, 28, 18, "orange", o=True)
        l.R(326, 238, 12, 12, "yellow", o=True)
        return l

    def near(m):
        l = Lay(m)
        l.R(18, 266, 4, 34, "D")
        l.R(8, 296, 24, 4, "D", o=True)
        l.C(20, 248, 18, "blue", o=True)
        l.S("M2 248H38M20 230V266", "D", 1, .5)
        l.R(574, 276, 48, 10, "red", o=True)
        l.R(578, 286, 44, 10, "green", o=True)
        l.R(570, 296, 50, 4, "blue", o=True)
        return l

    return spec("classroom", "Classroom", "work",
                ["classroom", "school", "blackboard", "desk", "student", "teacher", "indoor", "education"], far, mid, near)


def ward():
    s = "ward"

    def far(m):
        l = Lay(m)
        room(l, m, "L", "D")
        l.R(0, 200, 640, 88, "glass", op=.6)
        l.S("M0 216H640", "D", 3, .6)
        window(l, m, 430, 76, 110, 90, s, None)
        l.S("".join(f"M430 {y}H540" for y in range(86, 166, 10)), "L", 3, .8)
        l.R(0, 0, 640, 18, "D", o=True)
        for x in (130, 330):
            l.R(x - 30, 14, 60, 5, "lit" if m != "day" else "white", o=True)
        return l

    def mid(m):
        l = Lay(m)
        for x, flip in ((14, 1), (506, -1)):
            hx = x if flip == 1 else x + 114
            l.R(x, 266, 120, 8, "D", o=True)
            l.R(x + 4, 274, 5, 26, "D")
            l.R(x + 111, 274, 5, 26, "D")
            l.R(x + 8, 246, 104, 20, "white", o=True)
            l.R(x + 44 if flip == 1 else x + 8, 242, 68, 24, "blue", o=True, op=.55)
            l.E(x + 22 if flip == 1 else x + 98, 244, 16, 7, "white", o=True)
            l.R(hx - (3 if flip == 1 else 3), 214, 6, 56, "D", o=True)
        l.R(150, 96, 130, 4, "D")
        l.R(150, 100, 130, 168, "teal", op=.28)
        l.S("".join(f"M{x} 100V268" for x in range(165, 280, 20)), "teal", 1, .5)
        l.R(358, 150, 3, 150, "D")
        l.R(346, 296, 28, 4, "D", o=True)
        l.R(340, 132, 22, 28, "white", o=True, rx=5)
        l.S("M351 160V184", "L", 1)
        return l

    def near(m):
        l = Lay(m)
        l.R(14, 262, 38, 6, "M", o=True)
        l.R(14, 232, 6, 34, "M", o=True)
        l.R(20, 268, 4, 32, "M")
        l.R(46, 268, 4, 32, "M")
        l.R(570, 252, 54, 34, "D", o=True)
        l.R(574, 256, 46, 8, "white", o=True)
        l.C(582, 292, 7, "dark", o=True)
        l.C(612, 292, 7, "dark", o=True)
        l.R(576, 232, 22, 20, "teal", o=True, op=.8)
        return l

    return spec("hospital-ward", "Hospital ward", "work",
                ["hospital", "ward", "clinic", "bed", "health", "patient", "nurse", "indoor", "medical"], far, mid, near)


SETS_A = [hanoi(), saigon(), market(), streetfood(), tet(), living(), kitchen(), bedroom(), office(), classroom(), ward()]
