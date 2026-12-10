"""Travel and world sets: airport terminal, train station platform, courtyard with lanterns, city skyline."""
from lib import *  # noqa: F401,F403
from streets import spec, foliage_corner, near_pole


# ---------------------------------------------------------------- airport terminal
def plane(L, x, y, s=1.0, z=20, c="#E8ECEF"):
    """A parked airliner seen from the side, plain livery."""
    R = lambda v: round(v, 1)  # noqa: E731
    L.add(z, c, "M%s %sh%sq%s 0 %s %sq%s %s %s %sh%sq%s 0 %s %sz" % (
        R(x), R(y), R(150 * s), R(18 * s), R(24 * s), R(8 * s), R(-6 * s), R(8 * s), R(-24 * s), R(8 * s), R(-150 * s), R(-10 * s), R(-10 * s), R(-8 * s)))
    L.add(z + .1, c, poly([(x + 10 * s, y), (x + 4 * s, y - 26 * s), (x + 16 * s, y - 26 * s), (x + 32 * s, y)]))
    L.add(z + .1, dm(c, .15), poly([(x + 60 * s, y + 10 * s), (x + 110 * s, y + 10 * s), (x + 70 * s, y + 26 * s), (x + 54 * s, y + 26 * s)]))
    L.add(z + .2, "#7FA6B8", "".join(rect(round(x + (40 + k * 8) * s), round(y + 3 * s), 3, 3) for k in range(13)))
    L.shade(z + .2, rect(round(x), round(y + 12 * s), round(170 * s), round(4 * s)), .15)
    L.add(z + .3, "#5E6A78", rect(round(x + 30 * s), round(y + 16 * s), 3, 8) + rect(round(x + 130 * s), round(y + 16 * s), 3, 8))


def airport_far(L):
    sky(L, sun=(470, 60), dsun=(520, 200), moon=(170, 56), seed="air", clouds=((150, 70, 1), (360, 44, .8)))
    hill_band(L, 10, "air-h", 196, 24, "#B5C6C8", n=5)
    haze(L, 11, 120, op=.5)
    L.add(12, L.lin("tar", 0, 206, 0, 300, [(0, "#B9BDB8"), (1, "#A3A8A4")]), rect(0, 206, 640, 154))
    L.line(12.1, "#F4EEE2", 1.2, "".join(hline(x, 234, 22) for x in range(0, 640, 44)), .6)
    plane(L, 250, 196, .9)
    if not L.day:
        L.add(12.2, LIT, "".join(rect(x, 246, 2, 2) for x in range(10, 640, 30)), .9, raw=True)
    # the curtain wall: mullions, transoms and the ceiling structure
    L.add(30, "#8E979C", "".join(rect(x, 0, 6, 300) for x in range(0, 641, 80)) + rect(0, 120, 640, 4) + rect(0, 0, 640, 40))
    L.shade(30.1, "".join(rect(x + 4, 0, 2, 300) for x in range(0, 641, 80)), .2)
    L.light(30.2, "".join(poly([(x + 14, 40), (x + 30, 40), (x + 10, 300), (x - 6, 300)]) for x in range(0, 640, 80)), L.pick(.25, .25, 0))
    L.line(30.3, "#7A8288", 1.5, "".join(seg(x, 40, x + 40, 6) + seg(x + 40, 6, x + 80, 40) for x in range(0, 640, 80)) + hline(0, 6, 640), .8)
    L.add(31, "#C9CDD0", rect(0, 292, 640, 68))


def airport_mid(L):
    rng = rnd("air-mid")
    floor(L, "#D9DCD8", "#C3C7C4", boards=False)
    L.line(1, "#A9ADAA", .8, "".join(seg(xb, 300, 320 + (xb - 320) * 1.8, 360) for xb in range(-160, 820, 64)) + hline(0, 322, 640), .3)
    L.light(1.5, "".join(rect(x + 4, 304, 10, 50) for x in range(0, 640, 80)), L.pick(.25, .25, 0))
    # check-in counters at the left, a plain departures board, a row of seats at the right
    for x in (8, 98):
        L.add(30, "#C9B49A", rect(x, 248, 80, 52))
        L.add(30.1, "#E2E4E0", rect(x - 2, 244, 84, 6))
        L.shade(30.2, rect(x + 64, 248, 16, 52), .15)
        L.add(30.3, "#5E6A78", rect(x + 30, 226, 26, 18))
        L.add(30.4, "#8FA6D8" if not L.day else "#5D6E7E", rect(x + 32, 228, 22, 13), raw=not L.day)
    L.add(30, "#3E3A44", rect(24, 120, 150, 70))
    L.add(30.1, "#F2C14E" if not L.night else "#F6D58E", "".join(rect(34, y, 60, 4) for y in range(132, 184, 10)), .9, raw=L.night)
    L.add(30.1, "#8FB8DE", "".join(rect(102, y, 60, 4) for y in range(132, 184, 10)), .8)
    L.add(30.2, "#5E5A66", rect(96, 190, 6, 110))
    for x in range(470, 640, 30):
        L.add(32, "#6F92B4", rect(x, 262, 26, 8) + rect(x + 2, 240, 22, 24))
        L.shade(32.1, rect(x + 18, 240, 6, 30), .2)
    L.add(32.2, "#5E5A66", rect(470, 270, 170, 4) + "".join(rect(x, 274, 3, 26) for x in (480, 560, 630)))
    for x in (12, 98, 470):
        L.shade(1.6, poly([(x, 300), (x + 160 if x == 470 else x + 80, 300), (x + 190 if x == 470 else x + 104, 312), (x + 24, 312)]), .14)
    for x in (160, 320, 480):
        glow(L, 70, x, 50, 120, .35)
    night_veil(L, 80, .06)


def airport_near(L):
    rng = rnd("air-near")
    potted(L, rng, 40, 356, 1.0, kind="leafy", pot="#D2C7B0")
    # a suitcase and a trolley at the right edge
    L.add(30, "#D9584A", rect(566, 300, 40, 54))
    L.shade(30.1, rect(594, 300, 12, 54), .2)
    L.line(30.2, "#5E5A66", 2, "M576 300v-16h20v16")
    L.add(30.3, "#3E3A44", ell(572, 356, 3) + ell(600, 356, 3))
    L.add(30.2, "#E3C277", rect(566, 320, 40, 4))


# ---------------------------------------------------------------- train station platform
def station_far(L):
    sky(L, sun=(470, 64), dsun=(540, 230), moon=(200, 56), seed="station")
    city_band(L, 10, "st-c0", 180, 24, "#C9D5D7", 26, 44)
    haze(L, 11, 110, op=.7)
    city_band(L, 12, "st-c1", 206, 18, "#B2C1C8", 20, 40, wins=.6)
    haze(L, 13, 150, op=.4)
    # tracks in the distance, below the platform edge
    L.add(14, "#A3A8A4", rect(0, 252, 640, 108))
    L.line(14.1, "#6E6A70", 1.4, hline(0, 262, 640) + hline(0, 276, 640), .9)
    L.add(14.2, "#8E8A80", "".join(rect(x, 260, 3, 20) for x in range(0, 640, 12)), .6)


def train(L, x0, x1, z=10):
    """A commuter train standing at the platform, plain livery, window band."""
    c = "#D8DDE0"
    L.add(z, c, rect(x0, 180, x1 - x0, 104))
    L.add(z + .1, "#5A8F8A", rect(x0, 258, x1 - x0, 10) + rect(x0, 190, x1 - x0, 4))
    L.shade(z + .1, rect(x0, 270, x1 - x0, 14), .2)
    L.light(z + .1, rect(x0, 180, x1 - x0, 3), .5)
    k = 0
    for x in range(x0 + 10, x1 - 30, 42):
        L.win(z + .2, rect(x, 202, 30, 30), (k * .37) % 1, dark="#6F8590")
        k += 1
    for x in range(x0 + 110, x1, 170):
        L.add(z + .3, "#B9C2C4", rect(x, 200, 30, 70))
        L.add(z + .4, "#6F8590", rect(x + 4, 206, 9, 30) + rect(x + 17, 206, 9, 30))
        L.shade(z + .4, rect(x + 14, 200, 2, 70), .2)
    L.line(z + .5, "#5E5A66", 1, "".join(seg(x, 180, x + 20, 150) for x in (x0 + 60, x1 - 80)) + hline(0, 150, 640), .7)


def station_mid(L):
    rng = rnd("st-mid")
    train(L, -10, 300)
    # platform: concrete top, the yellow safety line, the edge face
    L.add(20, L.lin("p", 0, 284, 0, 360, [(0, "#D3CBB9"), (1, "#BCB2A0")]), rect(0, 284, 640, 76))
    L.add(20.1, "#E3C277", rect(0, 290, 640, 3))
    L.shade(20.2, rect(0, 284, 640, 3), .2)
    L.line(20.3, "#A39985", .8, "".join(seg(xb, 296, 320 + (xb - 320) * 1.7, 360) for xb in range(-200, 860, 70)) + hline(0, 318, 640), .3)
    # the canopy on columns
    L.add(30, "#8E979C", "".join(rect(x, 96, 6, 194) for x in (80, 300, 520)))
    L.shade(30.1, "".join(rect(x + 4, 96, 2, 194) for x in (80, 300, 520)), .25)
    L.add(31, "#A9B4AE", poly([(-10, 100), (650, 100), (650, 84), (-10, 72)]))
    L.add(31.1, dm("#A9B4AE", .3), rect(-10, 100, 660, 5))
    L.light(31.2, poly([(-10, 72), (650, 84), (650, 87), (-10, 75)]), .5)
    L.line(31.3, "#7A8288", 1.2, "".join(seg(x + 3, 110, x + 40, 100) + seg(x + 3, 110, x - 34, 100) for x in (80, 300, 520)), .8)
    # a hanging clock without numerals and a plain sign
    L.line(32, "#5E5A66", 1, vline(410, 105, 20))
    L.add(32.1, "#5E5A66", ell(410, 136, 12))
    L.add(32.2, "#F4EEE2", ell(410, 136, 9.5))
    L.line(32.3, "#3E3A44", 1.2, "M410 136v-7M410 136l5 3")
    L.add(32, "#4F6B8A", rect(160, 112, 90, 18))
    L.light(32.1, rect(164, 119, 82, 3), .35)
    # a bench
    L.add(40, "#9B7A5E", rect(390, 262, 80, 5) + rect(390, 246, 80, 4))
    L.add(40.1, "#5E5A66", rect(396, 250, 3, 40) + rect(461, 250, 3, 40))
    cast(L, 390, 80, 24, op=.12, y=292)
    for x in (100, 320, 540):
        glow(L, 70, x, 110, 100, .45)
        if not L.day:
            L.add(33, "#FFE7A8", rect(x - 20, 105, 40, 3), raw=True)
    night_veil(L, 80, .06)


def station_near(L):
    rng = rnd("st-near")
    L.add(30, "#7A8288", rect(612, 0, 14, 356) + rect(606, 340, 26, 16))
    L.shade(30.1, rect(620, 0, 6, 356), .25)
    L.add(30.2, "#6E6A70", rect(16, 300, 34, 54))
    L.add(30.3, "#4F6B5E", rect(14, 296, 38, 6))
    L.shade(30.3, rect(40, 302, 10, 52), .2)
    potted(L, rng, 90, 356, .55, kind="bush", pot="#B9795B")


# ---------------------------------------------------------------- courtyard with lanterns
RED = "#B5523F"
TILE = "#5F6E6A"


def curved_roof(L, x, w, y, h, z=20, c=TILE):
    """A tiled roof with up-turned eaves seen from the front."""
    L.add(z, c, "M%s %sQ%s %s %s %sH%sQ%s %s %s %sz" % (x - 16, y - 8, x, y, x + 10, y - h, x + w - 10, x + w, y, x + w + 16, y - 8))
    L.add(z, c, "M%s %sQ%s %s %s %sz" % (x - 16, y - 8, x + w / 2, y + 6, x + w + 16, y - 8))
    L.light(z + .1, "".join(vline(round(xx), y - h + 2, h - 4) for xx in range(x + 16, x + w - 10, 7)), .25)
    L.add(z + .2, dm(c, .25), rect(x + 6, y - h - 5, w - 12, 6))
    L.add(z + .2, dm(c, .25), "M%s %sq-8 -6 -12 -14q8 4 16 8z" % (x + 8, y - h - 2) + "M%s %sq8 -6 12 -14q-8 4 -16 8z" % (x + w - 8, y - h - 2))
    L.shade(z + .3, rect(x, y - 3, w, 6), .2)


def court_far(L):
    sky(L, sun=(450, 64), dsun=(520, 230), moon=(170, 56), seed="court")
    hill_band(L, 10, "court-h", 200, 40, "#B5C6C8", n=4)
    haze(L, 11, 120, op=.6)
    tree_line(L, 12, "court-t", 236, 24, "#9FB49A", step=(12, 22))
    haze(L, 13, 170, op=.3)


def court_mid(L):
    rng = rnd("court-mid")
    # brick-tiled courtyard
    L.add(0, L.lin("p", 0, 300, 0, 360, [(0, "#D6C3A6"), (1, "#C2AB8C")]), rect(0, 300, 640, 60))
    L.line(1, "#A88E72", .8, "".join(seg(xb, 300, 320 + (xb - 320) * 1.7, 360) for xb in range(-200, 860, 40)) +
           "".join(hline(0, y, 640) for y in (308, 318, 330, 345)), .35)
    L.light(1.1, rect(0, 300, 640, 2), .35)
    # side walls with tiled tops and round windows
    for x0, x1 in ((0, 190), (450, 640)):
        L.add(10, "#E6DCC6", rect(x0, 210, x1 - x0, 90))
        L.add(10.1, TILE, rect(x0 - 4, 202, x1 - x0 + 8, 10))
        L.shade(10.2, rect(x0, 212, x1 - x0, 5), .18)
        cx = (x0 + x1) / 2
        L.add(10.3, "#8A9B8C", ell(cx, 252, 22))
        L.line(10.4, "#E6DCC6", 2, hline(cx - 22, 252, 44) + vline(cx, 230, 44), .9)
    L.shade(10.3, rect(0, 280, 190, 20) + rect(450, 280, 190, 20), .1)
    # the gate pavilion at the back: red columns, a plain board, curved roof
    x, w = 214, 212
    L.add(15, "#E9DFC8", rect(x, 170, w, 130))
    L.shade(15.1, rect(x, 170, w, 130), .1)
    L.add(15.2, "#6E4A40", rect(x + 62, 200, 88, 100))
    L.add(15.3, "#8A5A48", rect(x + 66, 204, 39, 96) + rect(x + 107, 204, 39, 96))
    L.shade(15.4, rect(x + 107, 204, 39, 96), .15)
    L.add(16, RED, "".join(rect(x + xx, 166, 10, 134) for xx in (6, 50, 152, 196)))
    L.shade(16.1, "".join(rect(x + xx + 6, 166, 4, 134) for xx in (6, 50, 152, 196)), .2)
    L.add(16.2, "#4F4A44", "".join(rect(x + xx - 3, 288, 16, 12) for xx in (6, 50, 152, 196)))
    L.add(17, "#2F4A44", rect(x + 72, 172, 68, 20))
    L.add(17.1, "#D9A54A", rect(x + 74, 174, 64, 2) + rect(x + 74, 188, 64, 2))
    curved_roof(L, x - 6, w + 12, 168, 30)
    curved_roof(L, x + 30, w - 60, 128, 22, z=19)
    L.add(18.9, "#E9DFC8", rect(x + 40, 132, w - 80, 10))
    lanterns(L, [(x + 26, 196), (x + 186, 196)], 9)
    # a big frangipani-like tree at the left, pots of bonsai
    round_tree(L, rng, 120, 300, 90, 60, n=11)
    round_tree(L, rng, 560, 300, 70, 50, n=9, tones=("#4F6E4F", "#76955F", "#A5BF7C", "#CBD993"))
    L.add(40, "#B87455", rect(196, 280, 26, 20) + rect(418, 280, 26, 20))
    L.add(40.1, LEAF[1], ell(209, 272, 16, 8) + ell(431, 272, 16, 8))
    L.add(40.2, LEAF[2], ell(205, 268, 10, 4) + ell(427, 268, 10, 4), .9)
    night_veil(L, 63, .08)


def court_near(L):
    rng = rnd("court-near")
    lanterns(L, [(40, 60), (90, 84), (560, 80), (610, 56)], 12, cord=40)
    potted(L, rng, 40, 356, .9, kind="bush", pot="#4F6B8A")
    potted(L, rng, 606, 356, .9, kind="bush", pot="#4F6B8A")


# ---------------------------------------------------------------- city skyline
def skyline_far(L):
    sky(L, sun=(170, 70), dsun=(120, 226), moon=(480, 56), seed="skyline")
    towers_band(L, 10, "sk0", "#C6D2D6", [(-6, 50, 120), (60, 40, 150), (110, 30, 96), (160, 46, 136), (226, 28, 80), (270, 50, 150),
                                          (340, 36, 110), (390, 54, 70), (460, 40, 130), (510, 30, 100), (560, 50, 140), (612, 40, 116)], wins=False)
    L.add(10.5, "#C6D2D6", poly([(414, 70), (417, 30), (420, 70)]))
    haze(L, 12, 60, op=.7)
    towers_band(L, 15, "sk1", "#AEBEC6", [(10, 44, 170), (70, 56, 140), (140, 34, 186), (190, 60, 160), (270, 40, 196), (330, 48, 150),
                                          (400, 40, 176), (450, 60, 136), (530, 44, 170), (590, 56, 150)])
    haze(L, 16, 120, op=.4)


def glass_tower(L, rng, x, w, top, c="#9FB6C4", z=10, detail=True):
    base = c if detail else calm(c, .25)
    L.add(z, base, rect(x, top, w, 300 - top))
    L.shade(OVZ, rect(x + w * .7, top, w * .3, 300 - top), .15)
    L.light(OVZ + .5, rect(x, top, 2, 300 - top), .5)
    L.line(z + .2, HI, .8, "".join(hline(x, y, w) for y in range(top + 8, 260, 10)), .3 if detail else .2)
    L.add(z + .1, dm(base, .2), rect(x - 2, top - 6, w + 4, 6))
    lw = ""
    for y in range(top + 10, 256, 10):
        for xx in range(x + 4, x + w - 8, 10):
            u = rng.random()
            if L.lit(u * 1.3):
                lw += rect(xx, y, 6, 6)
    L.add(z + .3, LIT, lw, .85, raw=True)
    # glass reflection streak
    L.light(z + .3, poly([(x + w * .15, top), (x + w * .3, top), (x + w * .1, top + 80), (x + w * .02, top + 80)]), L.pick(.25, .25, 0))
    L.add(z + .4, "#6E6A70" if detail else calm("#6E6A70", .3), rect(x, 258, w, 42))
    L.add(z + .5, "#C9D6DC" if L.day else LIT, rect(x + 5, 264, w - 10, 32), 1 if L.day else L.pick(1, .6, .8), raw=not L.day)
    L.shade(z + .6, rect(x + 5, 264, w - 10, 6) + "".join(rect(xx, 264, 2, 32) for xx in range(x + 5 + 30, x + w - 10, 30)), .2)


def skyline_mid(L):
    rng = rnd("sk-mid")
    ground(L)
    for x, w, top, c, det in ((0, 90, 60, "#9FB6C4", True), (90, 70, 110, "#C9C2B4", True), (160, 80, 170, "#B8C4C8", False),
                              (240, 70, 150, "#D4CBB8", False), (310, 90, 176, "#A9BCCB", False), (400, 70, 140, "#C4C2BC", False),
                              (470, 70, 96, "#B9806A", True), (540, 100, 50, "#9FB6C4", True)):
        glass_tower(L, rng, x, w, top, c, detail=det)
        cast(L, x, w, 40, op=.14 if det else .08)
    for x in (130, 510):
        round_tree(L, rng, x, 300, 40, 26, n=7)
    lamp_post(L, 230, 190, arm=-1)
    lamp_post(L, 420, 190, arm=1)
    shafts(L, 61, [(60, 40), (200, 30)], y0=170)
    night_veil(L, 63, .08)


def skyline_near(L):
    rng = rnd("sk-near")
    near_pole(L)
    L.add(30, "#9EA3A6", rect(10, 318, 90, 38))
    L.shade(30.1, rect(80, 318, 20, 38), .2)
    L.light(30.1, rect(10, 318, 90, 2), .35)
    L.add(30.2, LEAF[0], "".join(ell(x, 316, 14, 10) for x in (24, 50, 76)))
    L.add(30.3, LEAF[2], "".join(ell(x - 4, 312, 8, 5) for x in (24, 50, 76)), .9)


SETS = [
    spec("airport-terminal", "Airport terminal", "travel",
         ["airport", "terminal", "plane", "travel", "check-in", "luggage", "departure", "indoor"], airport_far, airport_mid, airport_near),
    spec("train-station", "Train station platform", "travel",
         ["train", "station", "platform", "railway", "travel", "commute", "outdoor", "transport"], station_far, station_mid, station_near),
    spec("temple-courtyard-generic", "Courtyard with lanterns", "culture",
         ["courtyard", "temple", "pagoda", "lantern", "tiles", "garden", "traditional", "heritage", "asia"], court_far, court_mid, court_near),
    spec("city-skyline-world", "City skyline", "world",
         ["city", "skyline", "downtown", "skyscraper", "world", "urban", "street", "tower"], skyline_far, skyline_mid, skyline_near),
]
