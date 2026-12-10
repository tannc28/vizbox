"""Outdoor and place sets of the "sets" pack."""
from lib import *  # noqa: F401,F403
from scenes_a import spec, towers_lights


def park():
    s = "park"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, ground="leaf", sun=(520, 60), dsun=(120, 232))
        hills(l, "haze", 300, [(100, 160, 60), (380, 200, 76), (580, 120, 50)])
        l.D("".join(f"M{x + 22} 262a22 22 0 1 0 -44 0z" for x in range(30, 640, 60)), "haze", op=.8)
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        ground(l, "leaf", curb=False)
        l.D("M-20 298Q320 236 660 298z", "water", o=True)
        l.S("M120 280h30M300 268h40M470 282h34M220 288h24", "white", 1.5, .6)
        trees(l, [(52, 300, 78, 36), (168, 300, 64, 30), (520, 300, 82, 38), (600, 300, 60, 28)])
        l.R(270, 276, 58, 5, "K", o=True)
        l.R(270, 256, 58, 4, "K", o=True)
        l.R(274, 281, 4, 19, "K")
        l.R(320, 281, 4, 19, "K")
        return l

    def near(m):
        l, r = Lay(m), rnd(s + "n")
        bush(l, 22, 300, 28)
        bush(l, 600, 300, 24)
        l.D("".join(f"M{x} {y}h4v4h-4z" for x, y in ((10, 280), (30, 288), (44, 276), (596, 282), (614, 290), (626, 278))), "pink")
        l.D("".join(f"M{x} {y}h4v4h-4z" for x, y in ((18, 292), (52, 288), (606, 274), (580, 292))), "yellow")
        lamp(l, 556, 156)
        return l

    return spec("park", "Park with a lake", "nature",
                ["park", "lake", "trees", "bench", "garden", "outdoor", "nature", "green"], far, mid, near)


def rice():
    s = "rice"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(120, 66), dsun=(520, 232), clouds=3)
        hills(l, "haze", 262, [(90, 180, 78), (360, 220, 100), (600, 150, 70)])
        l.D("M-20 262Q200 190 420 262z", "haze", op=.6)
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        l.R(0, 232, 640, 70, "leaf")
        l.R(0, 252, 640, 14, "leaf", op=.7)
        l.R(0, 278, 640, 16, "leaf", op=.7)
        l.R(0, 248, 640, 3, "gline", op=.8)
        l.R(0, 270, 640, 3, "gline", op=.8)
        l.R(0, 294, 640, 4, "gline", op=.8)
        l.R(0, 300, 640, 60, "ground")
        l.R(0, 299, 640, 3, "gline")
        br = rnd(s + "bamboo")
        stalks = [(x, 120 + br.randint(0, 50)) for x in range(18, 132, 15)]
        for x, top in stalks:
            l.R(x - 2, top, 4, 296 - top, "leaf", o=True)
        for x, top in stalks:
            for k in range(3):
                blade(l, x, top + 6 + k * 9, br.choice([-20, 10, 30, 150, 170, 200]), br.randint(18, 28))
        l.D("M-2 224a24 18 0 0 0 0 0z", "dark", op=0) if False else None
        bx = 468
        l.E(bx, 224, 17, 8, "dark", op=.55)
        l.R(bx + 12, 210, 10, 12, "dark", op=.55)
        l.R(bx - 14, 228, 3, 12, "dark", op=.55)
        l.R(bx + 8, 228, 3, 12, "dark", op=.55)
        l.S(f"M{bx + 14} 212q-8 -6 -12 0M{bx + 22} 214q6 -6 10 -2", "dark", 2, .55)
        l.R(380, 232, 34, 22, "M", o=True)
        l.P([374, 232, 397, 214, 420, 232], "K", o=True)
        l.R(392, 240, 10, 14, "D", o=True)
        l.S("".join(f"M{x} {y}h8" for x in range(150, 340, 38) for y in (262, 284)), "gline", 1.5, .6)
        l.S("M560 296Q566 230 556 170", "K", 5)
        l.D("M556 172Q520 160 500 182Q528 170 556 176zM556 172Q590 156 614 178Q584 168 556 176zM556 172Q540 140 522 138Q542 150 556 174zM556 172Q578 142 600 140Q578 152 556 174z", "leaf", o=True)
        return l

    def near(m):
        l = Lay(m)
        l.D("M0 300L6 268L12 300L18 262L24 300L30 270L36 300L44 274L50 300z", "leaf", o=True)
        l.D("M590 300L596 270L602 300L610 264L616 300L622 272L628 300L634 268L640 300z", "leaf", o=True)
        return l

    return spec("countryside-rice-fields", "Countryside rice fields", "nature",
                ["countryside", "rice", "paddy", "field", "bamboo", "buffalo", "village", "vietnam", "rural"], far, mid, near)


def beach():
    s = "beach"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, ground="ground", sun=(500, 60), dsun=(300, 206))
        l.R(0, 198, 640, 102, "water")
        l.R(0, 198, 640, 3, "white", op=.6)
        l.S("M60 224h40M200 240h60M420 226h50M520 252h44M120 262h50", "white", 2, .5)
        l.D("M380 198Q430 160 480 198z", "haze")
        l.P([160, 190, 190, 190, 184, 198, 166, 198], "K")
        l.P([176, 190, 176, 160, 188, 190], "white")
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        l.R(0, 280, 640, 80, "ground")
        l.S("M0 284Q40 276 80 284T160 284T240 284T320 284T400 284T480 284T560 284T640 284", "white", 3, .8)
        for x, lean in ((90, 24), (560, -26)):
            l.S(f"M{x} 300Q{x + lean / 3} 220 {x + lean} 150", "K", 6)
            fx = x + lean
            l.D(f"M{fx} 150Q{fx - 40} 126 {fx - 64} 150Q{fx - 30} 138 {fx} 154zM{fx} 150Q{fx + 40} 126 {fx + 64} 150Q{fx + 30} 138 {fx} 154zM{fx} 150Q{fx - 20} 116 {fx - 44} 112Q{fx - 14} 124 {fx} 154zM{fx} 150Q{fx + 20} 116 {fx + 44} 112Q{fx + 14} 124 {fx} 154z", "leaf", o=True)
        l.R(398, 212, 3, 88, "K")
        l.D("M356 214Q400 168 444 214z", "red", o=True)
        l.D("M400 170Q380 190 372 212L400 212zM400 170Q420 190 428 212L400 212z", "white", op=.9)
        return l

    def near(m):
        l = Lay(m)
        l.E(40, 296, 30, 14, "D", o=True)
        l.E(70, 300, 22, 10, "D", o=True)
        l.E(600, 298, 36, 12, "D", o=True)
        l.R(520, 292, 60, 6, "K", o=True)
        l.D("M120 296a5 4 0 1 0 10 0z", "pink", o=True)
        return l

    return spec("beach", "Beach", "nature",
                ["beach", "sea", "sand", "palm", "umbrella", "holiday", "summer", "outdoor", "coast"], far, mid, near)


def snowy():
    s = "snow"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, ground="white", sun=(520, 64), dsun=(110, 236), clouds=3)
        hills(l, "haze", 290, [(110, 180, 70), (420, 220, 86), (620, 100, 50)])
        pines(l, [(x, 296, 52, 26) for x in range(30, 640, 72)], tiers=2)
        flakes(l, s + "ff", 22)
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        l.R(0, 300, 640, 60, "white")
        l.R(0, 299, 640, 3, "gline")
        hl = terrace(l, r, ws=(46, 62), hs=(100, 140), roles=("L", "M", "D", "M"), shop=False, roof="snow", bal=0, pitched=1.0, wins=False, fl=36)
        l.R(0, 0, 0, 0, "D") if False else None
        for H in hl:
            if H["u"][1] < .5:
                l.R(H["x"] + H["w"] - 14, 300 - H["h"] - 30, 7, 20, "D", o=True)
                l.C(H["x"] + H["w"] - 10, 300 - H["h"] - 38, 5, "white", op=.7)
        for H in hl:
            top = 300 - H["h"]
            l.R(H["x"] + (H["w"] - 12) / 2, 300 - 42, 12, 42, "K", o=True)
        pines(l, [(150, 300, 70, 36), (440, 300, 70, 36)], snow=True)
        lamp(l, 304, 170)
        return l

    def near(m):
        l = Lay(m)
        pine(l, 34, 300, 130, 64, snow=True)
        l.C(596, 286, 16, "white", o=True)
        l.C(596, 262, 12, "white", o=True)
        l.C(596, 244, 9, "white", o=True)
        l.P([596, 244, 612, 247, 596, 249], "orange")
        l.D("M592 241h2v2h-2zM598 241h2v2h-2z", "dark")
        flakes(l, s + "nf", 18)
        return l

    return spec("snowy-street", "Snowy street", "world",
                ["snow", "winter", "street", "pine", "cold", "christmas", "town", "outdoor"], far, mid, near)


def airport():
    s = "airport"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, ground="D", sun=(560, 56), dsun=(90, 200))
        l.R(0, 232, 640, 68, "D", op=.7)
        l.R(70, 150, 22, 82, "haze")
        l.R(62, 140, 38, 14, "haze")
        l.E(340, 214, 110, 17, "white", o=True)
        l.P([252, 206, 232, 168, 250, 168, 286, 204], "white", o=True)
        l.P([330, 220, 400, 244, 380, 246, 306, 224], "white", o=True)
        l.D("".join(f"M{x} 208h6v5h-6z" for x in range(280, 430, 14)), "glass")
        l.R(0, 232, 640, 2, "gline")
        return l

    def mid(m):
        l = Lay(m)
        l.R(0, 0, 640, 50, "D", o=True)
        l.R(0, 50, 640, 8, "K", o=True, op=.6)
        l.D("".join(f"M{x} 58h5v242h-5z" for x in range(75, 640, 80)), "D", o=True)
        l.R(0, 299, 640, 3, "gline")
        l.R(0, 300, 640, 60, "ground")
        l.R(0, 318, 640, 2, "white", op=.5)
        for x in (24, 484):
            l.R(x, 246, 136, 54, "M", o=True)
            l.R(x - 4, 240, 144, 8, "D", o=True)
            l.R(x + 40, 194, 52, 34, "D", o=True)
            l.R(x + 44, 198, 44, 26, "sky", op=.9)
            l.R(x + 64, 228, 4, 14, "D")
        for x in (190, 380):
            l.L(x, 50, x, 76, "D", 1.2)
            l.R(x - 36, 76, 72, 24, "blue", o=True, op=.8)
        return l

    def near(m):
        l = Lay(m)
        l.R(14, 262, 46, 38, "red", o=True, op=.8, rx=6)
        l.R(30, 252, 14, 10, "red", o=True, op=.8)
        l.R(56, 270, 34, 30, "teal", o=True, op=.8, rx=5)
        l.S("M64 270V260H82V270", "D", 2)
        plant(l, 604, 300, 1.4)
        return l

    return spec("airport-terminal", "Airport terminal", "travel",
                ["airport", "terminal", "plane", "travel", "check-in", "luggage", "departure", "indoor"], far, mid, near)


def station():
    s = "station"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(520, 66), dsun=(110, 230))
        skyline(l, r, "haze", tmin=130, tmax=215, wmin=30, wmax=54, peaks=False)
        l.R(-10, 226, 660, 58, "M", o=True)
        l.R(-10, 252, 660, 8, "blue", op=.6)
        l.D("".join(f"M{x} 234h22v14h-22z" for x in range(2, 640, 44)), "glass")
        l.D("".join(f"M{x} 232h12v50h-12z" for x in range(30, 640, 176)), "D", o=True)
        l.R(0, 284, 640, 16, "D", op=.6)
        return l

    def mid(m):
        l = Lay(m)
        l.R(0, 60, 640, 20, "D", o=True)
        l.R(0, 80, 640, 6, "K", o=True, op=.6)
        l.D("".join(f"M{x} 86h10v214h-10z" for x in (50, 240, 430, 600)), "D", o=True)
        l.R(0, 300, 640, 60, "ground")
        l.R(0, 299, 640, 3, "gline")
        l.R(0, 310, 640, 4, "yellow", op=.8)
        l.L(330, 86, 330, 110, "D", 1.2)
        l.C(330, 124, 14, "white", o=True)
        l.S("M330 124V114M330 124L338 128", "D", 1.5)
        l.R(440, 96, 80, 24, "blue", o=True, op=.8)
        for x in (90, 520):
            l.R(x, 270, 60, 5, "K", o=True)
            l.R(x, 252, 60, 4, "K", o=True)
            l.R(x + 4, 275, 4, 25, "K")
            l.R(x + 52, 275, 4, 25, "K")
        return l

    def near(m):
        l = Lay(m)
        l.R(0, 0, 26, 300, "D", o=True)
        l.R(596, 260, 30, 40, "D", o=True)
        l.R(592, 254, 38, 8, "K", o=True)
        lamp(l, 574, 150)
        return l

    return spec("train-station", "Train station platform", "travel",
                ["train", "station", "platform", "railway", "travel", "commute", "outdoor", "transport"], far, mid, near)


def temple():
    s = "courtyard"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(540, 62), dsun=(110, 230))
        hills(l, "haze", 250, [(130, 170, 60), (520, 190, 70)])
        for cx in (200, 440):
            l.D(f"M{cx - 80} 214Q{cx - 46} 214 {cx - 34} 176L{cx + 34} 176Q{cx + 46} 214 {cx + 80} 214z", "haze")
            l.R(cx - 28, 214, 56, 40, "haze")
        return l

    def mid(m):
        l = Lay(m)
        trees(l, [(60, 224, 100, 44), (580, 224, 110, 48), (330, 224, 90, 40)])
        l.R(0, 224, 640, 76, "L", o=True)
        l.R(-4, 214, 648, 12, "K", o=True)
        l.D("".join(f"M{x} 214v12" for x in range(0, 640, 12)), "K", o=True)
        l.D("M262 300V248Q320 196 378 248V300z", "haze", o=True)
        l.R(0, 300, 640, 60, "ground")
        l.R(0, 299, 640, 3, "gline")
        l.S("".join(f"M{x} 300V360" for x in range(32, 640, 64)) + "M0 330H640", "gline", 1, .5)
        lp = [(150, 190), (500, 186), (590, 200)]
        lanterns(l, lp, 8, cord=40)
        glows(l, lp, 22)
        return l

    def near(m):
        l = Lay(m)
        l.S("M-6 40Q60 72 130 40", "K", 1)
        lp = [(x, 56 + (x % 3) * 4) for x in (10, 48, 90, 124)]
        lanterns(l, lp, 8)
        glows(l, lp, 20)
        l.P([588, 300, 626, 300, 630, 262, 584, 262], "D", o=True)
        l.C(607, 238, 24, "leaf", o=True)
        return l

    return spec("temple-courtyard-generic", "Courtyard with lanterns", "culture",
                ["courtyard", "temple", "pagoda", "lantern", "tiles", "garden", "traditional", "heritage", "asia"], far, mid, near)


def skyline_world():
    s = "world"

    def far(m):
        l, r = Lay(m), rnd(s + "f")
        sky(l, m, r, s, sun=(100, 62), dsun=(540, 232))
        tw = []
        x = 0
        while x < 640:
            w = r.randint(26, 46)
            top = r.randint(80, 200)
            tw.append((x, top, w))
            l.R(x, top, w, 300 - top, "haze")
            x += w
        l.P([300, 80, 306, 40, 312, 80], "haze")
        l.R(305, 20, 2, 24, "haze")
        l.D("M520 200a26 26 0 0 1 52 0z", "haze")
        towers_lights(l, tw, rnd(s + "w"))
        return l

    def mid(m):
        l, r = Lay(m), rnd(s + "m")
        ground(l)
        x = -10
        wn = Wins()
        roles = ["L", "M", "D", "M", "L"]
        i = 0
        tl = []
        while x < 640:
            w = r.randint(54, 82)
            h = r.randint(120, 230)
            tl.append((x, w, h, roles[i % 5]))
            x += w + 4
            i += 1
        for x, w, h, rl in tl:
            l.R(x, 300 - h, w, h, rl, o=True)
        for x, w, h, rl in tl:
            if h > 200:
                l.P([x, 300 - h, x + w / 2, 300 - h - 14, x + w, 300 - h], "D", o=True)
            for yy in range(300 - h + 12, 270, 28):
                for xx in range(int(x) + 9, int(x + w) - 12, 20):
                    wn.add(xx, yy, 8, 12, r.random())
        wn.emit(l, o=False, threshold={"day": 0, "dusk": .15, "night": .35}[m])
        trees(l, [(140, 300, 22, 14), (330, 300, 22, 14), (530, 300, 22, 14)])
        return l

    def near(m):
        l = Lay(m)
        lamp(l, 34, 150)
        l.R(596, 190, 4, 110, "D", o=True)
        l.R(588, 190, 20, 44, "dark", o=True)
        l.C(598, 200, 5, "red")
        l.C(598, 212, 5, "yellow")
        l.C(598, 224, 5, "green")
        bush(l, 560, 300, 18)
        return l

    return spec("city-skyline-world", "City skyline", "world",
                ["city", "skyline", "downtown", "skyscraper", "world", "urban", "street", "tower"], far, mid, near)


SETS_B = [park(), rice(), beach(), snowy(), airport(), station(), temple(), skyline_world()]
