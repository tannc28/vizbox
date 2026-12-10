"""Outdoor sets: park with a lake, countryside rice fields, beach, snowy street."""
import math

from lib import *  # noqa: F401,F403
from streets import spec, foliage_corner


def water(L, z, top, bottom, c1="#A9C9D3", c2="#8DB4C4", seed="w", n=10):
    """A still water surface: a gradient, the sky's light near the horizon, soft ripple lines."""
    r = rnd(seed)
    g = L.lin("wt", 0, top, 0, bottom, [(0, c1), (1, c2)])
    L.add(z, g, rect(0, top, 640, bottom - top))
    L.light(z + .1, rect(0, top, 640, 2), .5)
    d = "".join(hline(round(r.uniform(-20, 620)), round(r.uniform(top + 4, bottom - 2)), round(r.uniform(20, 60))) for _ in range(n))
    L.line(z + .2, HI, 1, d, .35)


def grass(L, top="#A9BD8A", bottom="#8FA672", z=0):
    g = L.lin("p", 0, 296, 0, 360, [(0, top), (1, bottom)])
    L.add(z, g, rect(0, 296, 640, 64))
    L.light(z + .1, rect(0, 296, 640, 2), .35)


def tufts(L, rng, z, n, x0, x1, y0, y1, c="#7E9A63"):
    d = ""
    for _ in range(n):
        x, y = round(rng.uniform(x0, x1)), round(rng.uniform(y0, y1))
        d += poly([(x - 4, y), (x - 1, y - 7), (x, y - 1), (x + 2, y - 8), (x + 4, y)])
    L.add(z, c, d)


def bench(L, x, z=40, c="#9B7A5E"):
    L.add(z, c, rect(x, 266, 70, 5) + rect(x, 252, 70, 4) + rect(x, 244, 70, 4))
    L.add(z + .1, "#5E5A66", rect(x + 6, 248, 3, 50) + rect(x + 61, 248, 3, 50) + rect(x + 4, 271, 5, 27) + rect(x + 61, 271, 5, 27))
    L.light(z + .2, rect(x, 244, 70, 1.5) + rect(x, 266, 70, 1.5), .35)
    cast(L, x, 70, 30, op=.14)


# ---------------------------------------------------------------- park with a lake
def park_far(L):
    sky(L, sun=(420, 64), dsun=(500, 228), moon=(150, 56), seed="park")
    city_band(L, 10, "park-c", 196, 18, "#C2CFD3", 20, 40, wins=.4, base=250)
    haze(L, 11, 140, op=.6)
    tree_line(L, 12, "park-t", 236, 20, "#A3B59C", step=(12, 22))
    haze(L, 13, 180, op=.4)
    water(L, 14, 240, 300, seed="park-w")
    L.add(14.3, "#8FA79B", "".join(ell(x, 241, w, 3) for x, w in ((60, 50), (240, 70), (470, 60))), .35)
    if not L.night:
        sx = 220 if L.day else 140
        L.light(14.4, poly([(sx - 26, 242), (sx + 26, 242), (sx + 12, 300), (sx - 12, 300)]), .35)
    else:
        L.add(14.4, "#F4F0DC", poly([(146, 242), (158, 242), (156, 290), (148, 290)]), .3, raw=True)


def park_mid(L):
    rng = rnd("park-mid")
    grass(L)
    # a paved path curving into the distance
    L.add(1, "#D6CDBB", "M200 360Q290 320 330 300H410Q380 320 380 360z")
    L.shade(1.1, "M380 360Q380 320 410 300h-8Q372 320 370 360z", .15)
    L.add(1, "#C4B79E", rect(0, 294, 640, 6))
    L.light(1.2, rect(0, 294, 640, 1.5), .35)
    tufts(L, rng, 2, 18, 0, 640, 312, 358)
    round_tree(L, rng, 70, 300, 70, 58, n=11)
    round_tree(L, rng, 150, 300, 50, 36, n=8, tones=("#4F6E4F", "#76955F", "#A5BF7C", "#CBD993"))
    round_tree(L, rng, 560, 300, 80, 60, n=11)
    round_tree(L, rng, 470, 300, 46, 30, n=7, tones=("#4F6E4F", "#76955F", "#A5BF7C", "#CBD993"))
    bench(L, 236)
    lamp_post(L, 440, 170, arm=1)
    night_veil(L, 63, .1)


def park_near(L):
    rng = rnd("park-near")
    # flower beds at both edges
    for x0, x1 in ((0, 110), (540, 640)):
        bed = "".join(ell(round(rng.uniform(x0 + 8, x1 - 8)), round(rng.uniform(330, 352)), round(rng.uniform(10, 16)), round(rng.uniform(7, 10))) for _ in range(6))
        L.add(20, LEAF[0], bed)
        L.add(20.1, LEAF[1], "".join(ell(round(rng.uniform(x0 + 8, x1 - 8)), round(rng.uniform(326, 346)), round(rng.uniform(6, 10)), 5) for _ in range(6)))
        L.add(20.2, "#E3A29B", "".join(rect(round(rng.uniform(x0 + 4, x1 - 4)), round(rng.uniform(322, 350)), 3, 3) for _ in range(9)))
        L.add(20.2, "#F2D489", "".join(rect(round(rng.uniform(x0 + 4, x1 - 4)), round(rng.uniform(322, 350)), 3, 3) for _ in range(6)))
    foliage_corner(L, rng, -20, 150, -20, 24, n=10)


# ---------------------------------------------------------------- countryside rice fields
def rice_far(L):
    sky(L, sun=(450, 70), dsun=(520, 220), moon=(160, 56), seed="rice")
    hill_band(L, 10, "rice-h0", 190, 70, "#B5C6C8", n=4)
    haze(L, 11, 100, op=.7)
    hill_band(L, 12, "rice-h1", 214, 50, "#A7BBB2", n=5)
    haze(L, 13, 140, op=.6)
    tree_line(L, 14, "rice-t", 240, 16, "#98AE8E", step=(8, 16))
    haze(L, 15, 190, op=.35)


def paddies(L, rng, z=1):
    """Stepped paddies from the tree line down to the ground: alternating greens, some flooded strips."""
    rows = [(240, 252, "#B7C98E"), (252, 266, "#A9BD7E"), (266, 282, "#BBC995"), (282, 300, "#9FB777")]
    for i, (y0, y1, c) in enumerate(rows):
        L.add(z, c, rect(0, y0, 640, y1 - y0))
        L.light(z + .1, rect(0, y0, 640, 1.5), .35)
    d = ""
    for y0, y1, _ in rows:
        for k in range(int((y1 - y0) / 4)):
            d += hline(0, y0 + 3 + k * 4, 640)
    L.line(z + .2, "#7E9A63", .6, d, .35)
    # flooded strips that mirror the sky
    L.add(z + .3, "#C9D9DA" if L.day else ("#E9B994" if L.dusk else "#3A4A70"), rect(60, 256, 170, 7) + rect(400, 270, 200, 8), .9, raw=not L.day)


def buffalo(L, x, y, z=30):
    """A small water buffalo far in the field (seen from the side)."""
    c = "#6E6670"
    L.add(z, c, ell(x, y, 13, 7) + rect(x - 10, y + 2, 3, 8) + rect(x + 6, y + 2, 3, 8) + ell(x + 15, y - 2, 5, 4))
    L.line(z + .1, c, 1.2, "M%s %sq4-4 8 0" % (x + 12, y - 5))
    L.shade(z + .1, ell(x + 3, y + 3, 10, 3), .2)


def bamboo(L, rng, x, h=200, z=50, n=7):
    """A clump of bamboo: tall culms and drooping leaf blades."""
    culms = ""
    for k in range(n):
        cx = x + (k - n / 2) * 6
        top = 300 - h * rng.uniform(.7, 1)
        culms += poly([(cx - 1.5, 300), (cx + rng.uniform(-6, 6) - 1, top), (cx + rng.uniform(-6, 6) + 1, top), (cx + 1.5, 300)])
    L.add(z, "#8FA06A", culms)
    L.line(z + .1, "#6F7F4E", .8, "".join(hline(x - n * 3 - 2, y, n * 6 + 4) for y in range(300 - 40, int(300 - h * .8), -34)), .4)
    lv = ""
    for _ in range(26):
        bx, by = x + rng.uniform(-30, 30), 300 - h * rng.uniform(.45, 1)
        a = rng.uniform(.3, 2.8)
        lv += leaf(bx, by, bx + math.cos(a) * 18, by + math.sin(a) * 10 + 6, 2.6)
    L.add(z + .2, "#5F8255", lv)
    L.add(z + .3, "#9BBA78", "".join(leaf(x + rng.uniform(-28, 10), 300 - h * rng.uniform(.5, .95), x + rng.uniform(-40, 0), 300 - h * rng.uniform(.4, .9), 2) for _ in range(8)), .8)
    if not L.night:
        L.shade(0.5, poly([(x - 20, 300), (x + 20, 300), (x + 120, 330), (x + 60, 334)]), .14)


def rice_mid(L):
    rng = rnd("rice-mid")
    paddies(L, rng)
    # dike path across the front
    L.add(2, "#CDBB98", rect(0, 296, 640, 64))
    g = L.lin("p", 0, 300, 0, 360, [(0, "#B4C687"), (1, "#97AE6E")])
    L.add(2.1, g, "M0 312Q320 300 640 316V360H0z")
    L.line(2.2, "#7E9A63", .8, "".join(hline(0, y, 640) for y in (324, 334, 346)), .35)
    L.light(2.2, rect(0, 296, 640, 2), .4)
    # a village house with a tile roof at the left
    x = 40
    L.add(10, "#E3D6BC", rect(x, 236, 86, 60))
    L.shade(10.1, rect(x + 70, 236, 16, 60), .15)
    L.add(10.2, "#B9765E", poly([(x - 8, 238), (x + 94, 238), (x + 78, 212), (x + 8, 212)]))
    L.shade(10.3, poly([(x + 60, 212), (x + 78, 212), (x + 94, 238), (x + 66, 238)]), .2)
    L.add(10.3, "#6E5A55", rect(x + 34, 256, 18, 40))
    L.win(10.4, rect(x + 10, 254, 14, 14), .1)
    L.win(10.4, rect(x + 60, 254, 12, 14), .6)
    glow(L, 10.5, x + 17, 262, 30, .5)
    buffalo(L, 470, 274)
    bamboo(L, rng, 590, 230)
    bamboo(L, rng, 170, 140, n=5)
    night_veil(L, 63, .1)


def rice_near(L):
    rng = rnd("rice-near")
    for x0, x1 in ((0, 120), (520, 640)):
        bl = ""
        for _ in range(16):
            x = rng.uniform(x0, x1)
            a = rng.uniform(-2.0, -1.1)
            ln = rng.uniform(26, 50)
            bl += leaf(x, 360, x + math.cos(a) * ln, 360 + math.sin(a) * ln, 2.2)
        L.add(20, "#7E9A63", bl)
        L.add(20.1, "#A9BD7E", "".join(leaf(rng.uniform(x0, x1), 360, rng.uniform(x0, x1), rng.uniform(318, 336), 1.8) for _ in range(8)), .9)
        L.add(20.2, "#E3C277", "".join(ell(round(rng.uniform(x0 + 6, x1 - 6)), round(rng.uniform(316, 336)), 2, 4) for _ in range(7)), .9)


# ---------------------------------------------------------------- beach
def beach_far(L):
    sky(L, sun=(220, 70), dsun=(320, 214), moon=(440, 56), seed="beach", clouds=((120, 60, 1), (470, 40, .8), (560, 110, .9)))
    hill_band(L, 10, "beach-i", 212, 26, "#AEBFC4", n=3, x0=400, x1=660)
    sea = {"day": ("#9EC3CF", "#7FAEC0"), "dusk": ("#E2AE98", "#8E8AA6"), "night": ("#3A4A72", "#25314F")}[L.m]
    L.add(11, L.lin("sea", 0, 214, 0, 300, [(0, sea[0]), (1, sea[1])], raw=True), rect(0, 214, 640, 146))
    haze(L, 12, 150, 300, .25)
    r = rnd("beach-r")
    L.line(13, HI, 1, "".join(hline(round(r.uniform(-20, 620)), round(r.uniform(222, 296)), round(r.uniform(14, 50))) for _ in range(14)), .35)
    sx = {"day": 220, "dusk": 320, "night": 440}[L.m]
    if L.night:
        L.line(14, "#F4F0DC", 1.5, "".join(hline(sx - 18 + k * 3, 222 + k * 9, 36 - k * 6) for k in range(6)), .45, raw=True)
    else:
        L.add(14, "#FFF6D6", poly([(sx - 22, 216), (sx + 22, 216), (sx + 10, 300), (sx - 10, 300)]), L.pick(.3, .45, .2), raw=True)
    L.light(15, rect(0, 213, 640, 2), .5)


def beach_mid(L):
    rng = rnd("beach-mid")
    # sand, wet sand and the foam of the waves
    L.add(0, L.lin("p", 0, 268, 0, 360, [(0, "#E8D8B4"), (1, "#D9C49C")]), rect(0, 268, 640, 92))
    L.add(0.1, "#C9B89A", "M0 268Q160 280 320 272T640 270V286Q480 292 320 288T0 284z", .8)
    L.light(0.2, "M0 266Q160 278 320 270T640 268v4Q480 280 320 276T0 274z", .5)
    L.line(0.3, "#FFFFFF", 1.5, "M0 270Q80 266 160 271M240 272q60-5 120-1M420 270q70-4 160 0", L.pick(.7, .6, .35), raw=True)
    L.shade(1, "".join(ell(round(rng.uniform(0, 640)), round(rng.uniform(306, 356)), round(rng.uniform(6, 16)), 2) for _ in range(8)), .1)
    # a beach umbrella and a deck chair at the left, palms at the right
    x = 120
    L.add(30, "#8A7461", poly([(x - 1, 300), (x + 1, 300), (x + 9, 196), (x + 7, 196)]))
    L.add(30.1, "#E07A5F", "M%s 206Q%s 160 %s 186z" % (x - 54, x + 8, x + 70))
    L.add(30.2, "#F4EEE2", "M%s 194Q%s 172 %s 196L%s 200z" % (x - 30, x + 2, x + 14, x + 8))
    L.add(30.2, "#F4EEE2", "M%s 190Q%s 176 %s 188L%s 196z" % (x + 34, x + 46, x + 58, x + 40))
    L.shade(30.3, "M%s 196Q%s 180 %s 186L%s 201z" % (x + 20, x + 50, x + 70, x + 8), .15)
    L.shade(0.5, ell(x + 30, 304, 64, 9), L.pick(.16, .18, 0))
    L.add(31, "#7FA6B8", poly([(150, 296), (210, 268), (216, 272), (160, 298)]) + rect(156, 284, 62, 4))
    L.add(31.1, "#9B7A5E", rect(160, 288, 3, 12) + rect(208, 286, 3, 14))
    palm(L, 560, 300, 170, lean=-24, s=1.1)
    palm(L, 610, 300, 130, lean=14, s=.9)
    for x in (540, 610):
        L.shade(0.5, ell(x + 40, 306, 50, 6), L.pick(.15, .17, 0))
    night_veil(L, 63, .1)


def beach_near(L):
    rng = rnd("beach-near")
    # a sand bucket and shells, palm fronds hanging into the top-left corner
    L.add(20, "#6F92B4", poly([(30, 330), (58, 330), (54, 356), (34, 356)]))
    L.shade(20.1, poly([(46, 330), (58, 330), (54, 356), (46, 356)]), .2)
    L.line(20.2, "#4E6A8A", 1.2, "M30 330q14-18 28 0")
    L.add(20.3, "#E3A29B", ell(84, 352, 6, 3) + ell(600, 350, 5, 3))
    L.add(20.3, "#F4EEE2", ell(102, 354, 4, 2.4) + ell(570, 354, 4, 2.4))
    fr = ""
    for a in (20, 40, 62, 84):
        r = math.radians(a)
        fr += leaf(-10, -10, -10 + math.cos(r) * 140, -10 + math.sin(r) * 120, 14)
    L.add(30, "#5F8255", fr)
    L.add(30.1, "#9BBA78", "".join(leaf(-8, -8, -8 + math.cos(math.radians(a)) * 110, -8 + math.sin(math.radians(a)) * 95, 5) for a in (28, 52, 74)), .8)
    L.line(30.2, "#4F6E4A", 1, "".join(seg(-10, -10, -10 + math.cos(math.radians(a)) * 130, -10 + math.sin(math.radians(a)) * 110) for a in (20, 40, 62, 84)), .6)


# ---------------------------------------------------------------- snowy street
SNOW = "#F4F6FA"


def snow_house(L, rng, x, w, top, c, z=10, detail=True):
    base = c if detail else calm(c, .25)
    L.add(z, base, rect(x, top, w, 300 - top))
    L.shade(OVZ, rect(x + w - 6, top, 6, 300 - top), .12)
    peak = top - w * .42
    L.add(z + .1, "#8A6E66", poly([(x - 6, top + 2), (x + w / 2, peak), (x + w + 6, top + 2)]))
    L.add(z + .2, SNOW, poly([(x - 8, top + 2), (x + w / 2, peak - 2), (x + w + 8, top + 2), (x + w + 4, top + 7), (x + w * .7, top + 2), (x + w * .5, top + 8), (x + w * .25, top + 3), (x - 6, top + 8)]))
    L.shade(z + .3, poly([(x + w / 2, peak - 2), (x + w + 8, top + 2), (x + w + 4, top + 7), (x + w / 2, top + 2)]), .1)
    L.add(z + .1, "#7A6656", rect(round(x + w * .7), round(peak + 10), 8, 18))
    L.add(z + .2, SNOW, rect(round(x + w * .7) - 1, round(peak + 8), 10, 4))
    n = max(1, int((w - 8) / 24))
    floors = max(1, int((300 - top - 50) / 36))
    for k in range(floors):
        y = top + 14 + k * 36
        for c_ in range(n):
            wx = round(x + 8 + (w - 16) * (c_ + .5) / n - 6)
            u = rng.random()
            L.add(z + .3, "#F1E9DA", rect(wx - 2, y - 2, 16, 24))
            L.win(z + .4, rect(wx, y, 12, 20), u * .6, dark="#6E7F8C")
            L.add(z + .5, SNOW, rect(wx - 3, y + 20, 18, 3))
            if L.night and L.lit(u * .6):
                L.add(z - .2, LIT, rect(wx - 6, y - 6, 24, 32), .12, raw=True)
    dx = round(x + w * .3)
    L.add(z + .3, "#7A4E44" if detail else calm("#7A4E44", .2), rect(dx, 262, 18, 38))
    L.add(z + .4, SNOW, rect(dx - 4, 258, 26, 4))


def snow_far(L):
    sky(L, sun=(450, 70), dsun=(160, 236), moon=(460, 56), seed="snow", clouds=((160, 56, 1.2), (330, 34, .9), (520, 90, 1)))
    hill_band(L, 10, "snow-h", 214, 50, "#D7DEE6", n=4)
    haze(L, 11, 120, op=.5)
    r = rnd("snow-p")
    d, sn = "", ""
    for x in range(-10, 650, 16):
        x, h, w = round(x + r.uniform(-4, 4)), round(r.uniform(24, 40)), round(r.uniform(12, 18))
        d += poly([(x - w / 2, 262), (x, 262 - h), (x + w / 2, 262)])
        sn += poly([(x - w / 5, 262 - h * .6), (x, 262 - h), (x + w / 5, 262 - h * .6)])
    L.add(12, "#9FB0AE", d + rect(-10, 258, 660, 102))
    L.add(12.1, SNOW, sn, .9)
    haze(L, 13, 160, op=.45)


def snow_mid(L):
    rng = rnd("snow-mid")
    L.add(0, L.lin("p", 0, 300, 0, 360, [(0, "#EEF1F5"), (1, "#DCE2EA")]), rect(0, 296, 640, 64))
    L.add(0.1, "#C9D2DC", "M0 300Q200 312 400 302T640 304V310Q420 312 200 318T0 308z", .7)
    L.light(0.2, rect(0, 296, 640, 2), .5)
    for x, w, top, c, det in ((0, 96, 150, "#C98B76", True), (96, 80, 178, "#DDB872", True), (176, 92, 196, "#A9BCCB", False),
                              (268, 104, 190, "#E8E4DA", False), (372, 86, 200, "#ADBE9C", False), (458, 90, 172, "#DDB7A4", True),
                              (548, 92, 148, "#B9806A", True)):
        snow_house(L, rng, x, w, top, c, detail=det)
        cast(L, x, w, 30, op=.12 if det else .08)
    pine(L, 160, 300, 90, 52, z=50, snow=True)
    pine(L, 492, 300, 70, 40, z=50, snow=True)
    lamp_post(L, 420, 184, arm=-1)
    night_veil(L, 63, .08)


def snow_near(L):
    rng = rnd("snow-near")
    # snowflakes over the whole frame (kept small), a snowy bench and a snowman-free mound at the edges
    fl = "".join(rect(round(rng.uniform(4, 636)), round(rng.uniform(4, 350)), 2, 2) for _ in range(46))
    L.add(60, "#FFFFFF", fl, L.pick(.85, .8, .7), raw=True)
    L.add(20, "#E6EBF2", "M0 360V326Q40 306 90 322T150 360z")
    L.shade(20.1, "M60 360Q100 330 150 360z", .1)
    L.add(20, "#E6EBF2", "M640 360V320Q600 308 560 326T500 360z")
    pine(L, 600, 336, 120, 64, z=30, snow=True)


SETS = [
    spec("park", "Park with a lake", "nature", ["park", "lake", "trees", "bench", "garden", "outdoor", "nature", "green"], park_far, park_mid, park_near),
    spec("countryside-rice-fields", "Countryside rice fields", "nature",
         ["countryside", "rice", "paddy", "field", "bamboo", "buffalo", "village", "vietnam", "rural"], rice_far, rice_mid, rice_near),
    spec("beach", "Beach", "nature", ["beach", "sea", "sand", "palm", "umbrella", "holiday", "summer", "outdoor", "coast"], beach_far, beach_mid, beach_near),
    spec("snowy-street", "Snowy street", "world", ["snow", "winter", "street", "pine", "cold", "christmas", "town", "outdoor"], snow_far, snow_mid, snow_near),
]
