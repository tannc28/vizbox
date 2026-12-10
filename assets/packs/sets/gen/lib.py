"""Painting helpers for the VizBox "sets" pack (see assets/packs/SETS-STYLE.md).

Every set is painted once with day colours (#rrggbb). A Layer resolves each colour for the time of day it is
drawn in: day keeps it, dusk warms it and pulls it a little darker, night mixes it 70% toward NAVY. Lit windows
and lamp light use LIT in every state. So the day, dusk and night pictures share one geometry.

Shapes with the same colour and opacity at the same depth (z) merge into one <path>; translucent overlays
(shade / light) carry a fixed colour and an opacity so they merge across surfaces of every colour.
"""
import math
import random

MODES = ("day", "dusk", "night")
NAVY = "#1E2A44"
LIT = "#F6D58E"
SH = "#4B3F58"        # the one shade colour: the side away from the light, cast shadows, grime
HI = "#FFF4D8"        # the one light colour: sunlit edges, sills, highlights
DUSK_WARM = "#F2A36E"
DUSK_DEEP = "#3E2C4E"
LIT_SHARE = {"day": 0.0, "dusk": 0.22, "night": 0.5}   # share of windows that are lit

# sky gradients (top -> horizon at y 300); the far layer and every window view use them
SKY = {
    "day": [(0, "#8DB1CB"), (.45, "#C2D7DC"), (.8, "#F0E6CA"), (1, "#F7E8C6")],
    "dusk": [(0, "#4F5D8E"), (.4, "#A88DAA"), (.74, "#EFA77C"), (1, "#F8CB8E")],
    "night": [(0, "#0B1230"), (.5, "#18264C"), (.85, "#34436C"), (1, "#4A5780")],
}
HAZE = {"day": "#F3E5C6", "dusk": "#F4C29A", "night": "#46557E"}
SUNGLOW = {"day": "#FFE9B4", "dusk": "#FFC27E"}


# ---------------------------------------------------------------- colour
def hx(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    A, B = hx(a), hx(b)
    return "#%02X%02X%02X" % tuple(max(0, min(255, round(A[i] * (1 - t) + B[i] * t))) for i in range(3))


def short(c):
    """#RRGGBB -> the nearest #RGB (flat paint colours only; gradients keep six digits)."""
    if not c.startswith("#") or len(c) != 7:
        return c
    return "#" + "".join("%X" % min(15, round(int(c[i:i + 2], 16) / 17)) for i in (1, 3, 5))


def tone(c, m):
    if m == "day":
        return c
    if m == "dusk":
        return mix(mix(c, DUSK_WARM, .2), DUSK_DEEP, .14)
    return mix(c, NAVY, .7)


def lm(c, t=.2):
    """An opaque lighter colour."""
    return mix(c, HI, t)


def dm(c, t=.2):
    """An opaque darker colour (cool)."""
    return mix(c, SH, t)


# ---------------------------------------------------------------- numbers and path data
def fo(v):
    """Opacity / offset: up to two decimals."""
    s = ("%.2f" % v).rstrip("0").rstrip(".")
    return s[1:] if s.startswith("0.") else (s or "0")


def f(v):
    if abs(v) >= 10:
        return str(int(round(v)))
    s = "%.1f" % v
    s = s[:-2] if s.endswith(".0") else s
    if s.startswith("0."):
        s = s[1:]
    elif s.startswith("-0."):
        s = "-" + s[2:]
    return "0" if s in ("-0", "") else s


def nj(*vals):
    """Join numbers for path data: no separator before a minus sign."""
    out = ""
    for v in vals:
        t = v if isinstance(v, str) else f(v)
        if out and not t.startswith("-") and out[-1] not in "MLHVQCAZmlhvqcaz":
            out += " "
        out += t
    return out


def rect(x, y, w, h):
    return "M" + nj(x, y) + "h" + f(w) + "v" + f(h) + "h" + f(-w)


def poly(pts):
    """A closed polygon (fills close by themselves): absolute start, then relative steps."""
    x0, y0 = round(pts[0][0], 1), round(pts[0][1], 1)
    d = "M" + nj(x0, y0)
    px, py = x0, y0
    rel = []
    for x, y in pts[1:]:
        x, y = round(x, 1), round(y, 1)
        rel += [round(x - px, 1), round(y - py, 1)]
        px, py = x, y
    return d + "l" + nj(*rel)


def ell(cx, cy, rx, ry=None):
    ry = rx if ry is None else ry
    a = "a" + nj(rx, ry) + " 0 10"
    return "M" + nj(cx - rx, cy) + a + f(2 * rx) + " 0" + a + f(-2 * rx) + " 0"


def seg(x1, y1, x2, y2):
    return "M" + nj(x1, y1) + "L" + nj(x2, y2)


def hline(x, y, w):
    return "M" + nj(x, y) + "h" + f(w)


def vline(x, y, h):
    return "M" + nj(x, y) + "v" + f(h)


def blob(rng, cx, cy, rx, ry, n=7, jit=.3):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        k = 1 + rng.uniform(-jit, jit)
        pts.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k))
    return poly(pts)


def leaf(bx, by, tx, ty, wid):
    mx, my = (bx + tx) / 2, (by + ty) / 2
    dx, dy = tx - bx, ty - by
    ln = math.hypot(dx, dy) or 1
    nx, ny = -dy / ln, dx / ln
    return "M" + nj(bx, by) + "Q" + nj(mx + nx * wid, my + ny * wid, tx, ty) + "Q" + nj(mx - nx * wid, my - ny * wid, bx, by)


# ---------------------------------------------------------------- layer
class Layer:
    """One <svg> of one set, in one time of day. z orders the merged paths."""

    def __init__(self, m, pfx):
        self.m, self.pfx = m, pfx
        self.night, self.dusk, self.day = m == "night", m == "dusk", m == "day"
        self.items, self.defs, self.solo = [], [], 0

    def pick(self, day, dusk, night):
        return {"day": day, "dusk": dusk, "night": night}[self.m]

    def col(self, c, raw=False):
        if c.startswith("url") or raw:
            return c
        return tone(c, self.m)

    def _ok(self, only):
        return only is None or self.m == only or (isinstance(only, tuple) and self.m in only)

    def add(self, z, c, d, op=1.0, raw=False, only=None, solo=False):
        if not d or not self._ok(only) or op <= 0:
            return
        key = ("f", self.col(c, raw), round(op, 2), 0)
        if solo:
            self.solo += 1
            key = key + (self.solo,)
        self.items.append((z, key, d))

    def shade(self, z, d, op=.2, only=None):
        self.add(z, SH, d, min((.1, .15, .2, .3), key=lambda v: abs(v - op)) if op > 0 else 0, only=only)

    def light(self, z, d, op=.3, only=None):
        self.add(z, HI, d, min((.25, .35, .5), key=lambda v: abs(v - op)) if op > .1 else op, only=only)

    def line(self, z, c, w, d, op=1.0, raw=False, only=None):
        if not d or not self._ok(only):
            return
        self.items.append((z, ("s", self.col(c, raw), round(op, 2), w), d))

    def lit(self, u):
        return u < LIT_SHARE[self.m]

    def win(self, z, d, u, dark="#5A6B76", op=1.0):
        """A window pane: dark glass, or LIT when the window's draw u falls under the state's lit share."""
        if self.lit(u):
            self.add(z, LIT, d, 1, raw=True)
        else:
            self.add(z, dark, d, op)

    def _grad(self, tag, name, geo, stops, raw):
        gid = self.pfx + name
        if any("id='%s'" % gid in d for d in self.defs):
            return "url(#%s)" % gid
        s = "".join("<stop offset='%s' stop-color='%s'%s/>" % (
            fo(o), c if raw else self.col(c), "" if a >= 1 else " stop-opacity='%s'" % fo(a)) for o, c, a in
            [(st + (1,))[:3] for st in stops])
        self.defs.append("<%s id='%s' gradientUnits='userSpaceOnUse' %s>%s</%s>" % (tag, gid, geo, s, tag))
        return "url(#%s)" % gid

    def lin(self, name, x1, y1, x2, y2, stops, raw=False):
        """stops: [(offset, colour) or (offset, colour, opacity)]. Returns the fill url."""
        return self._grad("linearGradient", name, "x1='%s' y1='%s' x2='%s' y2='%s'" % (f(x1), f(y1), f(x2), f(y2)), stops, raw)

    def pool(self, op):
        """A shared radial fade (objectBoundingBox units): any rect filled with it becomes a soft round pool."""
        gid = self.pfx + "o" + fo(op).replace(".", "")
        if not any("id='%s'" % gid in d for d in self.defs):
            self.defs.append("<radialGradient id='%s'><stop offset='0' stop-color='#FFD98A' stop-opacity='%s'/><stop offset='.45' stop-color='#FFD98A' stop-opacity='%s'/>"
                             "<stop offset='1' stop-color='#FFD98A' stop-opacity='0'/></radialGradient>" % (gid, fo(op), fo(op * .35)))
        return "url(#%s)" % gid

    def rad(self, name, cx, cy, r, stops, raw=False):
        return self._grad("radialGradient", name, "cx='%s' cy='%s' r='%s'" % (f(cx), f(cy), f(r)), stops, raw)

    def svg(self):
        out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">']
        if self.defs:
            out.append("<defs>" + "".join(self.defs) + "</defs>")
        by_z = {}
        for z, key, d in self.items:
            by_z.setdefault(z, {}).setdefault(key, []).append(d)
        for z in sorted(by_z):
            for key, ds in by_z[z].items():
                kind, c, op, w = key[:4]
                c = short(c)
                if kind == "f":
                    o = "" if op >= 1 else " opacity='%s'" % fo(op)
                    out.append("<path fill='%s'%s d='%s'/>" % (c, o, opt("".join(ds))))
                else:
                    o = "" if op >= 1 else " opacity='%s'" % fo(op)
                    out.append("<path fill='none' stroke='%s' stroke-width='%s'%s d='%s'/>" % (c, f(w), o, opt("".join(ds))))
        out.append("</svg>")
        return "".join(out)


def rnd(*seed):
    return random.Random("-".join(str(s) for s in seed))


# ================================================================ sky (far layer)
def sky(L, sun=(170, 70), dsun=(120, 250), moon=(470, 58), clouds=((300, 58, 1), (470, 36, .8), (70, 120, .8)),
        shafts=True, stars=30, seed="sky", horizon=300):
    """Opaque sky: gradient, sun glow, sun / moon and stars, painterly clouds, faint light shafts."""
    rng = rnd(seed)
    g = L.lin("s", 0, 0, 0, horizon, [(o, c) for o, c in SKY[L.m]], raw=True)
    L.add(0, g, rect(0, 0, 640, 360))
    if L.night:
        L.add(1, L.rad("g", moon[0], moon[1], 150, [(0, "#9FB4E8", .3), (1, "#9FB4E8", 0)], raw=True), rect(0, 0, 640, 360))
        st, big = "", ""
        for i in range(stars):
            x, y = round(rng.uniform(4, 636)), round(rng.uniform(3, horizon * .55))
            if i % 5 == 0:
                big += rect(x, y, 1.6, 1.6)
            else:
                st += rect(x, y, 1, 1)
        L.add(2, "#E8EEFF", st, .7, raw=True)
        L.add(2, "#F4F0DC", big, .9, raw=True)
        (cx, cy), R = moon, 15
        a = math.radians(62)
        p1 = (cx + R * math.cos(-a) + 3, cy + R * math.sin(-a))
        p2 = (cx + R * math.cos(a) + 3, cy + R * math.sin(a))
        L.add(3, "#F4F0DC", "M%s %sA%s %s 0 1 0 %s %sA%s %s 0 0 1 %s %sz" % (
            f(p1[0]), f(p1[1]), R, R, f(p2[0]), f(p2[1]), f(R * 1.25), f(R * 1.25), f(p1[0]), f(p1[1])), raw=True)
    else:
        sx, sy = sun if L.day else dsun
        sx = min(sx, 640 - sx)          # the light always comes from the upper left: shade sides and shadows fall right
        L.add(1, L.rad("g", sx, sy, 230 if L.day else 300, [(0, SUNGLOW[L.m], .85), (.45, SUNGLOW[L.m], .3), (1, SUNGLOW[L.m], 0)], raw=True),
              rect(0, 0, 640, 360))
        if L.day:
            L.add(2, "#FFF6D6", ell(sx, sy, 30), .55, raw=True)
            L.add(3, "#FFF9E2", ell(sx, sy, 18), raw=True)
        else:
            L.add(2, "#FFD9A0", ell(sx, sy, 38), .45, raw=True)
            L.add(3, "#FFE6B8", ell(sx, sy, 22), raw=True)
        if shafts:
            sh = ""
            for k, (a0, a1) in enumerate([(.35, .45), (.62, .7), (.9, 1.0), (1.25, 1.33)]):
                r = 640
                sh += poly([(sx, sy), (sx + math.cos(a0) * r, sy + math.sin(a0) * r), (sx + math.cos(a1) * r, sy + math.sin(a1) * r)])
            L.add(4, "#FFF6DC", sh, .07 if L.day else .09, raw=True)
    op = L.pick(.8, .7, .3)
    for cx, cy, s in clouds:
        if L.night:
            cy += 6
        R = round
        L.add(5, "#C7C2CE", ell(R(cx + 6 * s), R(cy + 2.5 * s), R(44 * s), R(5 * s)), op * .7)
        L.add(6, "#FFF7E6", ell(cx, cy, R(46 * s), R(6 * s)) + ell(R(cx - 18 * s), R(cy - 6 * s), R(20 * s), R(10 * s)) +
              ell(R(cx + 4 * s), R(cy - 11 * s), R(24 * s), R(14 * s)) + ell(R(cx + 24 * s), R(cy - 5 * s), R(18 * s), R(9 * s)), op)
        L.add(7, "#FFFFFF", ell(R(cx - 8 * s), R(cy - 14 * s), R(14 * s), R(5 * s)), op * .5)
    streaks = "".join(ell(round(rng.uniform(80, 560)), round(rng.uniform(40, 160)), round(rng.uniform(50, 90)), 3) for _ in range(2))
    L.add(5, "#FFF3DC", streaks, L.pick(.3, .25, .12))


def haze(L, z, top=110, bottom=300, op=1.0, x=0, w=640):
    """A veil of the sky's horizon colour that thickens toward the ground: atmospheric perspective."""
    g = L.lin("h", 0, top, 0, bottom, [(0, HAZE[L.m], 0), (1, HAZE[L.m], .7)], raw=True)
    L.add(z, g, rect(x, top, w, max(0, 360 - top) if bottom >= 300 else bottom - top), op)


def city_band(L, z, seed, top, var, color, wmin=24, wmax=48, x0=-10, x1=650, wins=0, tanks=True, base=360, roofs=True):
    """A hazy skyline: one stepped outline in one colour, small roof boxes, optional speck windows (lit at night)."""
    r = rnd(seed)
    d, ex, wd, lw = "M%s %s" % (f(x0), base), "", "", ""
    extra = ""
    x = x0
    while x < x1:
        w = round(r.uniform(wmin, wmax))
        h = round(top + r.uniform(-var, var))
        d += "V%sH%s" % (h, f(x + w))
        if roofs and r.random() < .22:
            extra += rect(round(x + w * .2), h - 6, round(w * .5), 6)
        if roofs and r.random() < .16:
            extra += poly([(x, h), (x + w * .5, h - 9), (x + w, h)])
        if tanks and r.random() < .3:
            ex += rect(round(x + w * .6) - 3, h - 7, 7, 7)
        for _ in range(int(w / 12 * wins)):
            wx, wy = round(x + 3 + r.random() * (w - 7)), round(h + 6 + r.random() * min(70, base - h - 12))
            if L.night and r.random() < .5 or L.dusk and r.random() < .15:
                lw += rect(wx, wy, 2, 3)
            else:
                wd += rect(wx, wy, 2, 3)
        x += w
    d += "V%s" % base
    L.add(z, color, d + extra)
    L.shade(z + .1, ex, .25)
    L.light(z + .2, wd, .35)
    L.add(z + .2, LIT, lw, .8, raw=True)


def towers_band(L, z, seed, color, spots, wins=True):
    """Far high-rises: spots = [(x, w, top)]. One colour, a sunlit left edge, a shaded right side, window specks."""
    r = rnd(seed)
    d, sd, wd, lw, ld = "", "", "", "", ""
    for x, w, top in spots:
        d += rect(x, top, w, 360 - top)
        sd += rect(x + w * .7, top, w * .3, 360 - top)
        ld += rect(x, top, 1.6, 360 - top)
        if r.random() < .5:
            d += rect(x + w * .3, top - 10, w * .4, 10)
        if wins:
            for yy in range(int(top) + 8, 300, 9):
                for xx in range(int(x) + 3, int(x + w) - 4, 6):
                    k = r.random()
                    if k < .07:
                        if L.night and r.random() < .7 or L.dusk and r.random() < .3:
                            lw += rect(xx, yy, 2.4, 3)
                        else:
                            wd += rect(xx, yy, 2.4, 3)
    L.add(z, color, d)
    L.shade(z + .1, sd, .18)
    L.light(z + .1, ld, .4)
    L.light(z + .2, wd, .4)
    L.add(z + .2, LIT, lw, .85, raw=True)


def hill_band(L, z, seed, base, amp, color, n=5, x0=-20, x1=660):
    """A smooth ridge line from x0 to x1 (amp = peak height above base), filled down to the bottom."""
    r = rnd(seed)
    xs = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
    ys = [base - r.uniform(.3, 1) * amp for _ in xs]
    d = "M%s 360L%s %s" % (f(x0), f(x0), f(ys[0]))
    for i in range(1, len(xs)):
        mx = (xs[i - 1] + xs[i]) / 2
        d += "Q%s %s %s %s" % (f(mx), f(min(ys[i - 1], ys[i]) - amp * .35), f(xs[i]), f(ys[i]))
    d += "L%s 360z" % f(x1)
    L.add(z, color, d)


def tree_line(L, z, seed, base, h, color, x0=-10, x1=650, step=(10, 22)):
    """A soft line of tree crowns along y = base."""
    r = rnd(seed)
    d = ""
    x = x0
    while x < x1:
        rr = r.uniform(*step)
        d += ell(x, base - r.uniform(.3, 1) * h, rr, rr * .8)
        x += rr * 1.3
    d += rect(x0, base - h * .4, x1 - x0, 360 - base + h * .4)
    L.add(z, color, d)


# ================================================================ ground (mid layer)
def ground(L, top="#D3CAB8", bottom="#BCB1A0", seams=True, kerb=True, seed="g", vp=320):
    """The ground band y 300..360 with a gradient, perspective seams and a lit kerb."""
    g = L.lin("p", 0, 300, 0, 360, [(0, top), (1, bottom)])
    L.add(0, g, rect(0, 300, 640, 60))
    if seams:
        d = ""
        for k in range(-4, 11):
            xb = k * 64
            xf = vp + (xb - vp) * 1.7
            d += seg(xb, 302, xf, 360)
        d += "".join(hline(0, y, 640) for y in (312, 325, 341))
        L.line(1, dm(bottom, .4), .8, d, .3)
    if kerb:
        L.add(2, lm(top, .3), rect(0, 299, 640, 2.6))
        L.add(2, dm(top, .2), rect(0, 301.6, 640, 3.4))
        L.shade(2, rect(0, 305, 640, 1.4), .18)


def floor(L, top="#C8A27E", bottom="#A88262", boards=True, vp=320):
    """An indoor floor band with perspective boards."""
    g = L.lin("p", 0, 300, 0, 360, [(0, top), (1, bottom)])
    L.add(0, g, rect(0, 300, 640, 60))
    if boards:
        d = "".join(seg(xb, 300, vp + (xb - vp) * 1.8, 360) for xb in range(-200, 860, 34))
        L.line(1, dm(bottom, .4), .8, d, .3)
    L.light(1, rect(0, 300, 640, 1.6), .35)


def cast(L, x, w, h, z=0.5, op=.15, slant=.9, y=300):
    """A long soft shadow on the ground from a shape (x, w) standing at y, falling right (light upper left)."""
    dx = h * slant
    L.shade(z, poly([(x, y), (x + w, y), (x + w + dx, min(360, y + h * .35)), (x + dx, min(360, y + h * .35))]),
            L.pick(op, op * 1.15, 0))


def shafts(L, z, spots, op=.06, y0=0):
    """Faint diagonal light shafts (day and dusk) from y0 down to the ground: spots = [(x at y 0, width)]."""
    if L.night:
        return
    k = y0 / 300 * 260
    d = "".join(poly([(x + k, y0), (x + w + k, y0), (x + w + 260, 300), (x + 260 - w * .2, 300)]) for x, w in spots)
    L.add(z, "#FFF1C6", d, op if L.day else op * 1.2, raw=True)


def glow(L, z, x, y, r, op=.55, only=("dusk", "night"), ry=None):
    """A soft radial pool of lamp light, LIT fading out (dusk weaker)."""
    if not L._ok(only) or L.day:
        return
    k = 1 if L.night else .55
    ry = r if ry is None else ry
    L.add(z, L.pool(round(op * k, 2)), rect(round(x - r), round(y - ry), round(2 * r), round(2 * ry)), solo=True)


def night_veil(L, z, op=.12):
    """At night the bottom of the scene sinks into blue shadow."""
    if L.night:
        L.add(z, "#141C34", rect(0, 300, 640, 60), op, raw=True)


# ================================================================ painted parts
FACADES = {
    "ochre": "#DDB872", "terra": "#CF8E70", "cream": "#EBDFC6", "sage": "#ADBE9C",
    "mustard": "#E0C262", "pink": "#DDB7A4", "teal": "#AEC4BE", "white": "#E8E4DA", "blue": "#A9BCCB",
    "brick": "#B9806A", "grey": "#C4C2BC",
}
SHUTTER = "#6F8F68"
OVZ = 37            # building overlays (shade / light) share this depth so they merge into few paths
GLASS = "#5A6B76"
RAIL = "#4E6657"
POT = "#C98568"
LEAF = ("#456447", "#6A8B5C", "#97B574", "#C4D48E")     # dark, mid, light, highlight


def calm(c, t=.28):
    """A facade colour for the calm centre: greyed toward the haze."""
    return mix(c, "#D4D6CE", t)


def windows(L, rng, x, w, y, h, z=30, cols=None, shutter=SHUTTER, detail=True, ww=10):
    """A row of shuttered windows across a facade (x, w) with glass top y and height h."""
    n = cols or max(1, int((w - 6) / (27 if detail else 31)))
    cw = (w - 6) / n
    sw = 5
    y, h = round(y), round(h)
    sh, sr, sills = "", "", ""
    for c in range(n):
        cx = round(x + 3 + cw * (c + .5))
        lx = cx - 10
        u = rng.random()
        L.win(z + .3, rect(cx - 5, y, ww, h), u)
        sh += rect(lx, y, 20, h)
        if detail:
            sr += rect(cx + 5, y, sw, h)
            sills += rect(lx - 2, y + h, 24, 2)
    L.add(z + .2, shutter if detail else calm(shutter, .3), sh)
    L.shade(OVZ, sr, .2)
    L.light(OVZ + .5, sills, .5)


def balcony(L, rng, x, w, yb, detail=True, z=40, plants=True, laundry=None):
    bx, bw = x + 2, w - 4
    bx, bw, yb = round(bx), round(bw), round(yb)
    L.light(z, rect(bx, yb - 4, bw, 4), .35)
    L.shade(z + .1, rect(bx, yb, bw, 3), .2)
    ry = yb - 13
    d = hline(bx, ry, bw) + ("".join(vline(bx + 1 + k * 7, ry, 9) for k in range(int(bw / 7) + 1)) if detail else hline(bx, ry + 5, bw))
    L.line(z + .4, RAIL, .8 if detail else .6, d, .8 if detail else .5)
    if detail and plants:
        for k in range(int(bw / 34) + 1):
            cx = round(bx + 6 + k * 34 + rng.uniform(-2, 2))
            if cx > bx + bw - 6:
                break
            L.add(z + .2, "#B8735A", rect(cx - 3, yb - 8, 6, 4))
            L.add(z + .3, "#5F7F55", ell(cx, yb - 11, 6, 4))
    if detail and (laundry if laundry is not None else rng.random() < .5):
        ly = ry - 4
        L.line(z + .3, "#6A6A70", .7, hline(bx + 4, ly, bw - 8), .8)
        for c, k in ((ACC["gold"], 0), (ACC["red"], 1), (ACC["blue"], 2)):
            L.add(z + .3, c, rect(round(bx + 10 + k * 11 + rng.uniform(-2, 2)), ly, round(5 + rng.random() * 3), round(8 + rng.random() * 3)))


def roof(L, rng, x, w, top, base, kind, calm_=False, z=15, zf=10):
    L.add(zf, base, rect(x - 3, top, w + 6, 4))
    L.light(OVZ + .5, rect(x - 3, top, w + 6, 4), .5)
    L.shade(OVZ, rect(x - 3, top + 4, w + 6, 2), .15)
    if kind == "tile":
        rc = "#B9765E" if not calm_ else calm("#B9765E", .3)
        L.add(z - 3, rc, poly([(x - 4, top + 1), (x + w + 4, top + 1), (x + w - 8, top - 15), (x + 8, top - 15)]))
        L.shade(z - 2, poly([(x + w * .66, top - 15), (x + w - 8, top - 15), (x + w + 4, top + 1), (x + w * .66 + 6, top + 1)]), .2)
        L.line(z - 1, HI, .8, "".join(hline(x + 4, top - 15 + k * 4, w - 8) for k in (1, 2, 3)), .3)
    elif kind == "gable":
        L.add(zf, base, poly([(x + 3, top), (x + w / 2, top - 20), (x + w - 3, top)]))
        L.shade(z - 2, poly([(x + w / 2, top - 20), (x + w - 3, top), (x + w / 2, top)]), .15)
        L.win(z - 1, ell(x + w / 2 - 1, top - 8, 4.2), rng.random())
    else:
        L.add(zf, base, rect(x - 2, top - 5, w + 4, 5))
        L.light(OVZ + .5, rect(x - 2, top - 5, w + 4, 5), .25)
        if rng.random() < .6:
            tx = round(x + w * (.28 + rng.random() * .3))
            L.add(z - 3, "#8FA5B2" if not calm_ else calm("#8FA5B2", .3), rect(tx - 6, top - 17, 12, 12) + ell(tx, top - 17, 6, 2))
            L.shade(z - 2, rect(tx + 1, top - 17, 5, 12), .2)


ACC = {"red": "#C4766A", "teal": "#7FA39A", "gold": "#D9B35E", "cream": "#EDE3CC", "green": "#8BA67A", "rose": "#B9707F", "blue": "#8FA6C0"}


def shopfront(L, rng, x, w, mode="closed", awning=None, sign=None, z=21, sy=251, goods=(ACC["red"], ACC["gold"], ACC["green"], ACC["rose"])):
    ox, ow = x + 4, w - 8
    L.add(z, "#6E5A55", rect(ox - 1.5, sy - 1.5, ow + 3, 300 - sy + 1.5))
    if mode == "open":
        L.add(z + .1, "#4D4341" if not L.night else LIT, rect(ox, sy, ow, 300 - sy), 1 if not L.night else .9, raw=L.night)
        L.shade(z + .2, rect(ox, sy, ow, 9), .3)
        for k in range(4):
            gx = ox + 3 + k * (ow - 6) / 4
            L.add(z + .5, goods[k % len(goods)], rect(round(gx), 280 + (k % 2) * 3, round((ow - 10) / 4), 14 - (k % 2) * 3))
        L.add(z + .3, "#8A6E5C", rect(ox, 294, ow, 6))
        if not L.day:
            L.add(5, LIT, poly([(ox, 300), (ox + ow, 300), (ox + ow + 16, 346), (ox - 12, 346)]), L.pick(0, .07, .12), raw=True)
    else:
        sh = mix("#8F9C93", "#D4CCBC", .3)
        L.add(z + .1, sh, rect(ox, sy, ow, 300 - sy))
        L.line(z + .2, SH, .6, "".join(hline(ox, y, ow) for y in range(sy + 5, 300, 8)), .25)
    if awning:
        c1, c2 = awning
        ay0, ay1 = sy - 3, sy + 11
        sw = (w - 2) / 6
        s1 = s2 = ""
        for k in range(6):
            xa = x + 1 + k * sw
            fl = (xa - (x + w / 2)) / (w / 2) * 2.5
            p = poly([(xa, ay0), (xa + sw, ay0), (xa + sw + fl, ay1), (xa + fl, ay1)])
            if k % 2 == 0:
                s1 += p
            else:
                s2 += p
        L.add(z + .5, c1, s1)
        L.add(z + .5, c2, s2)
        L.shade(z + .6, rect(ox, ay1 + 1, ow, 5), .2)
    if sign:
        L.add(z, sign, rect(x + 6, sy - 13, w - 12, 9))
        L.shade(z + .1, rect(x + w - 10, sy - 13, 4, 9), .2)


def tube_house(L, rng, x, w, top, color, floors=3, roofk="flat", detail=True, shop="closed", awning=None, sign=None,
               balcony_floor=1, shutter=SHUTTER, z=10, plinth=True):
    """A painted Vietnamese tube house: facade, one shaded side, weathering, windows, balcony, roof, shop."""
    base = color if detail else calm(color)
    L.add(z, base, rect(x, top, w, 300 - top))
    L.shade(OVZ, rect(x + w - 5, top, 5, 300 - top), .1)
    L.light(OVZ + .5, rect(x + 2, top + 4, 2, 300 - top - 4), .25)
    roof(L, rng, x, w, top, base, roofk, not detail, zf=z)
    if detail:
        stains = blob(rng, round(x + rng.uniform(8, w - 8)), round(top + rng.uniform(15, 120)), round(rng.uniform(6, 12)), round(rng.uniform(8, 14)), 6)
        L.shade(z + 10, stains, .1)
    fh = (248 - (top + 8)) / floors
    for k in range(floors):
        y0 = top + 8 + k * fh
        windows(L, rng, x, w, y0 + fh * .2, fh * .56, detail=detail, shutter=shutter)
        L.shade(OVZ, rect(x, round(y0 + fh - 2), w - 5, 2), .1)
        if k == balcony_floor:
            balcony(L, rng, x, w, y0 + fh - .5, detail)
    shopfront(L, rng, x, w, shop, awning, sign)
    if plinth:
        L.shade(OVZ, rect(x, 294, w, 6), .15)


def big_tree(L, rng, x=44, side="left", z=50, top=22, spread=1.0, trunk="#6F5E52", base=300):
    """The framing tree: a forked trunk and a bottom-heavy canopy of clumps in four greens, light from upper left."""
    s = 1 if side == "left" else -1
    X = lambda v: x + s * (v - 44) * spread  # noqa: E731
    L.add(z, trunk, poly([(X(30), base), (X(34), 250), (X(36), 200), (X(38), 150), (X(50), 150), (X(50), 205), (X(52), 250), (X(58), base)]) +
          poly([(X(38), 160), (X(12), 110), (X(18), 104), (X(44), 140)]) + poly([(X(48), 160), (X(82), 112), (X(90), 118), (X(54), 168)]) +
          poly([(X(44), 150), (X(60), 84), (X(68), 86), (X(52), 154)]))
    L.shade(z + .1, poly([(X(47), base), (X(46), 250), (X(44), 200), (X(45), 150), (X(50), 150), (X(50), 205), (X(52), 250), (X(58), base)]), .3)
    clumps = []
    for _ in range(14):
        cx, cy = rng.uniform(-14, 150), rng.uniform(top, top + 106)
        if ((cx - 60) / 92) ** 2 + ((cy - top - 56) / 62) ** 2 > 1.1:
            continue
        clumps.append((X(cx), cy, rng.uniform(18, 30)))
    for cx, cy, r in [(120, top + 102, 16), (-4, top + 112, 18), (92, top + 114, 14), (30, top + 118, 14), (150, top + 74, 12)]:
        clumps.append((X(cx), cy, r))
    canopy(L, z + 1, clumps, lightx=X(110) if s > 0 else X(10))
    if not L.night:
        L.shade(0.5, poly([(X(30), base), (X(58), base), (X(58) + 90, base + 28), (X(30) + 60, base + 36)]), L.pick(.15, .17, 0))
        L.shade(0.5, blob(rng, X(60) + 30, base + 18, 70, 11, 11, .2), L.pick(.12, .14, 0))


def canopy(L, z, clumps, lightx=9999, tones=LEAF):
    """Foliage clumps (x, y, r): a dark underside, the mid body, lit tops toward the light, highlights."""
    R = round
    cl = [(R(cx), R(cy), R(r)) for cx, cy, r in clumps]
    L.add(z, tones[0], "".join(ell(cx + 3, cy + 6, R(r * 1.1), R(r * .85)) for cx, cy, r in cl[::2]))
    L.add(z + .1, tones[1], "".join(ell(cx, cy, r, R(r * .78)) for cx, cy, r in cl))
    L.add(z + .2, tones[2], "".join(ell(R(cx - r * .22), R(cy - r * .3), R(r * .62), R(r * .42)) for cx, cy, r in cl if cx < lightx), .9)
    L.add(z + .3, tones[3], "".join(ell(R(cx - r * .38), R(cy - r * .42), R(r * .3), R(r * .2)) for i, (cx, cy, r) in enumerate(cl) if cx < lightx and i % 4 == 1), .75)


def round_tree(L, rng, x, base, h, r, z=50, n=9, tones=LEAF, trunk="#6F5E52", shadow=True):
    """A free-standing tree with a round crown."""
    L.add(z, trunk, poly([(x - 3, base), (x - 2, base - h), (x + 2, base - h), (x + 3.5, base)]))
    L.shade(z + .05, rect(x, base - h, 3, h), .3)
    cy = base - h - r * .5
    cl = [(x + rng.uniform(-r, r) * .8, cy + rng.uniform(-r, r) * .6, r * rng.uniform(.45, .7)) for _ in range(n)]
    canopy(L, z + .1, cl, lightx=x + r * .4, tones=tones)
    if shadow and base >= 298:
        L.shade(0.5, ell(x + r * .9, base + 6, r * 1.3, 5), L.pick(.14, .16, 0))


def palm(L, x, base, h, lean=8, z=50, s=1.0):
    tx, ty = x + lean, base - h
    L.add(z, "#8A7461", "M%s %sQ%s %s %s %sL%s %sQ%s %s %s %sz" % (
        f(x - 4 * s), f(base), f(x - 2 + lean * .3), f(base - h * .5), f(tx - 2), f(ty), f(tx + 2), f(ty), f(x + 2 + lean * .3), f(base - h * .5), f(x + 4 * s), f(base)))
    L.line(z + .05, SH, .7, "".join(hline(x - 3 + lean * (k / 10) ** 1.5, base - h * k / 10, 6) for k in range(1, 10)), .25)
    fr = ""
    for a in (-170, -140, -110, -70, -40, -10, 15, 200):
        rr = math.radians(a)
        ln = 34 * s
        ex, ey = tx + math.cos(rr) * ln, ty + math.sin(rr) * ln * .6 + 10 * s
        fr += leaf(tx, ty, ex, ey, 6 * s)
    L.add(z + .1, "#5F8255", fr)
    L.add(z + .2, "#9BBA78", "".join(leaf(tx, ty - 1, tx + math.cos(math.radians(a)) * 24 * s, ty + math.sin(math.radians(a)) * 14 * s + 4, 3 * s) for a in (-150, -120, -60)), .85)
    L.add(z + .2, "#7A6046", ell(tx - 2, ty + 3, 3) + ell(tx + 3, ty + 4, 3))


def pine(L, x, base, h, w, z=50, snow=False, col="#4F7058"):
    L.add(z, "#6F5E52", rect(x - 2.5, base - 10, 5, 10))
    d, sd, sn = "", "", ""
    for i in range(4):
        y1 = base - 8 - i * h * .22
        ww = w * (1 - i * .22)
        d += poly([(x - ww / 2, y1), (x, y1 - h * .4), (x + ww / 2, y1)])
        sd += poly([(x, y1 - h * .4), (x + ww / 2, y1), (x + ww * .1, y1)])
        if snow:
            sn += poly([(x - ww * .3, y1 - h * .14), (x, y1 - h * .4), (x + ww * .25, y1 - h * .16), (x, y1 - h * .2)])
    L.add(z + .1, col, d)
    L.shade(z + .2, sd, .2)
    if snow:
        L.add(z + .3, "#F4F6FA", sn)


def lamp_post(L, x, top=150, z=60, arm=1, col="#5E5A66"):
    """A street lamp; its head lights up and pools light on the ground at dusk and night."""
    hx_ = x - 22 * arm
    L.add(z, col, rect(x - 2, top, 4, 300 - top) + rect(x - 4, 290, 8, 10))
    L.shade(z + .1, rect(x, top, 2, 300 - top), .3)
    L.line(z, col, 2, "M%s %sQ%s %s %s %s" % (f(x), f(top + 10), f(x), f(top - 2), f(hx_ + 6 * arm), f(top)))
    L.add(z + .2, "#4A4650", poly([(hx_ - 9, top - 1), (hx_ + 9, top - 1), (hx_ + 5, top + 6), (hx_ - 5, top + 6)]))
    if L.day:
        L.add(z + .3, "#E9E2CF", ell(hx_, top + 6.5, 5, 1.8))
    else:
        L.add(z + .3, "#FFE7A8", ell(hx_, top + 6.5, 5, 1.8), raw=True)
        glow(L, z + .4, hx_, top + 10, 50, .6)
        glow(L, 1.5, hx_ + 8 * arm, 312, 60, .45, ry=18)


def wires(L, z, d, op=.75, w=.8):
    L.line(z, "#5C5964", w, d, op)


def sag(x1, y1, x2, y2, s):
    return "M%s %sQ%s %s %s %s" % (f(x1), f(y1), f((x1 + x2) / 2), f((y1 + y2) / 2 + s * 2), f(x2), f(y2))


def pole(L, px, top, z=50):
    c = "#5B565F"
    L.add(z, c, rect(px - 1.7, top, 3.4, 300 - top) + rect(px - 12, top + 3, 24, 2.4) + rect(px - 9, top + 12, 18, 2) + rect(px + 3, top + 22, 8, 12))
    L.shade(z + .1, rect(px + .3, top, 1.4, 300 - top), .3)
    L.add(z + .1, "#CFC8BC", "".join(rect(px + dx - 1, top, 2, 3.5) for dx in (-11, -6, 5, 10)))
    cast(L, px - 1.5, 3, 60, op=.12)


def potted(L, rng, x, base, s=1.0, z=20, pot=POT, kind="leafy"):
    """A pot with a plant. kind: leafy (big blades), bush (round shrub with flowers), succulent."""
    pw, ph = 20 * s, 32 * s
    L.add(z, pot, poly([(x - pw, base - ph), (x + pw, base - ph), (x + pw * .78, base), (x - pw * .78, base)]))
    L.shade(z + .1, poly([(x + pw * .2, base - ph), (x + pw, base - ph), (x + pw * .78, base), (x + pw * .15, base)]), .25)
    L.add(z + .1, lm(pot, .3), rect(x - pw - 3 * s, base - ph - 5 * s, 2 * pw + 6 * s, 6 * s))
    L.shade(z + .2, rect(x + pw * .4, base - ph - 5 * s, pw * .6 + 3 * s, 6 * s), .2)
    if not L.night:
        L.shade(1, poly([(x - pw * .78, base), (x + pw * .78, base), (x + pw * 3, base - 8 * s), (x + pw, base - 12 * s)]), L.pick(.15, .17, 0))
    ty = base - ph - 2 * s
    if kind == "leafy":
        bl = [(-38, 90, 11), (-20, 82, 12), (0, 96, 12), (16, 80, 11), (32, 66, 10), (-44, 56, 9), (22, 50, 10)]
        L.add(z + .3, LEAF[0], "".join(leaf(x, ty, x + dx * s, ty - hh * s, wd * s) for dx, hh, wd in bl))
        L.add(z + .4, LEAF[2], "".join(leaf(x - s, ty - 2, x + (dx - 1.5) * s, ty - (hh - 2) * s, wd * .5 * s) for dx, hh, wd in bl if dx < 0), .9)
        L.add(z + .4, "#38563F", "".join(leaf(x + 2, ty - 2, x + (dx + 2) * s, ty - (hh - 4) * s, wd * .45 * s) for dx, hh, wd in bl if dx >= 0), .6)
    elif kind == "bush":
        R = round
        L.add(z + .3, LEAF[0], "".join(ell(R(x + rng.uniform(-16, 16) * s), R(ty - (10 + rng.uniform(-6, 10)) * s), R(rng.uniform(7, 12) * s), R(rng.uniform(6, 9) * s)) for _ in range(7)))
        L.add(z + .4, "#83A468", "".join(ell(R(x + rng.uniform(-15, 8) * s), R(ty - (16 + rng.uniform(-6, 8)) * s), R(rng.uniform(3, 6) * s), R(rng.uniform(2, 4) * s)) for _ in range(5)), .9)
        L.add(z + .5, "#E3A29B", "".join(rect(R(x + rng.uniform(-16, 16) * s), R(ty - (14 + rng.uniform(-8, 10)) * s), 2, 2) for _ in range(6)))
    else:
        L.add(z + .3, "#6B8E67", "".join(leaf(x, ty, x + math.cos(a) * 18 * s, ty - 4 - abs(math.sin(a)) * 18 * s, 4 * s) for a in (.3, .8, 1.4, 1.9, 2.5, 3.0)))


def stool(L, cx, cy, c, rr=10, z=40):
    """A plastic stool seen from the front."""
    L.add(z, c, poly([(cx - rr, cy - 18 + rr * .2), (cx + rr, cy - 18 + rr * .2), (cx + rr + 2, cy), (cx - rr - 2, cy)]))
    L.shade(z + .1, poly([(cx + rr * .3, cy - 18 + rr * .2), (cx + rr, cy - 18 + rr * .2), (cx + rr + 2, cy), (cx + rr * .5, cy)]), .22)
    L.add(z + .2, lm(c, .3), ell(cx, cy - 18 + rr * .2, rr, 3.2))
    L.shade(z + .3, rect(cx - rr * .5, cy - 12, rr * .35, 7) + rect(cx + rr * .15, cy - 12, rr * .35, 7), .35)


def lanterns(L, pts, r=7, c="#D9584A", z=60, cord=12):
    """Silk lanterns hanging on cords; they glow at dusk and night."""
    L.line(z, "#5C4A44", .8, "".join(vline(x, y - r - cord, cord) for x, y in pts), .8)
    L.add(z + .1, c, "".join(ell(x, y, r * .85, r) for x, y in pts))
    L.shade(z + .2, "".join(ell(x + r * .3, y, r * .45, r * .9) for x, y in pts), .2)
    L.add(z + .2, "#E8B04A", "".join(rect(x - r * .6, y - r - 1, r * 1.2, 2) + rect(x - r * .6, y + r - 1, r * 1.2, 2) for x, y in pts))
    L.add(z + .3, "#E8B04A", "".join(rect(x - .8, y + r + 1, 1.6, 6) for x, y in pts))
    if not L.day:
        for x, y in pts:
            glow(L, z - .5, x, y, r * 4, .5)


def string_lights(L, z, x1, y1, x2, y2, s=14, n=12, ups=True):
    d = sag(x1, y1, x2, y2, s)
    L.line(z, "#5C5964", .7, d, .8)
    pts = ""
    for i in range(1, n):
        t = i / n
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2 + s * 2
        bx = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2
        by = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2
        pts += ell(bx, by + 2, 1.6)
    if L.day:
        L.add(z + .1, "#E9DFC4", pts)
    else:
        L.add(z + .1, LIT, pts, raw=True)


# ================================================================ rooms (indoor sets)
def window_view(L, x, y, w, h, z=10, seed="w", city=True, hills=False, frame="#F1E9DA", cols=2, rows=1, curtain=None):
    """A window in a wall: the time-of-day sky, a hazy view, mullions, a sill, optional curtains."""
    g = L.lin("v%d" % len(L.defs), 0, y, 0, y + h, [(o, c) for o, c in SKY[L.m]], raw=True)
    L.add(z, g, rect(x, y, w, h))
    r = rnd(seed)
    if L.night:
        L.add(z + .1, "#E8EEFF", "".join(rect(x + r.uniform(4, w - 4), y + r.uniform(3, h * .4), 1, 1) for _ in range(8)), .7, raw=True)
        L.add(z + .1, "#F4F0DC", ell(x + w * .72, y + h * .22, 6) , raw=True)
        L.add(z + .15, SKY["night"][1][1], ell(x + w * .72 + 3, y + h * .22 - 2, 5.5), raw=True)
    elif L.day:
        L.add(z + .1, "#FFF6D6", ell(x + w * .25, y + h * .22, 10), .7, raw=True)
    else:
        L.add(z + .1, "#FFD9A0", ell(x + w * .3, y + h * .8, 13), .8, raw=True)
    if hills:
        hd = "M%s %s" % (f(x), f(y + h))
        for i in range(5):
            hd += "Q%s %s %s %s" % (f(x + w * (i + .5) / 5), f(y + h * r.uniform(.45, .65)), f(x + w * (i + 1) / 5), f(y + h * r.uniform(.6, .75)))
        hd += "V%sz" % f(y + h)
        L.add(z + .2, "#A7B9BC", hd)
    if city:
        d, lw = "", ""
        xx = x
        while xx < x + w - 2:
            bw = min(r.uniform(8, 18), x + w - xx)
            bh = r.uniform(h * .18, h * .55)
            d += rect(xx, y + h - bh, bw, bh)
            for _ in range(2):
                if L.night and r.random() < .6:
                    lw += rect(xx + r.uniform(1, bw - 3), y + h - bh + r.uniform(3, bh - 4), 1.6, 2)
            xx += bw
        L.add(z + .3, "#B8C6CC", d)
        L.add(z + .35, LIT, lw, .9, raw=True)
    fd = rect(x - 6, y - 6, w + 12, 6) + rect(x - 6, y + h, w + 12, 5) + rect(x - 6, y, 6, h) + rect(x + w, y, 6, h)
    for c in range(1, cols):
        fd += rect(x + w * c / cols - 2, y, 4, h)
    for k in range(1, rows):
        fd += rect(x, y + h * k / rows - 2, w, 4)
    L.add(z + .5, frame, fd)
    L.shade(z + .6, rect(x - 6, y + h + 5, w + 12, 3) + rect(x + w + 3, y - 6, 3, h + 11), .18)
    L.light(z + .6, rect(x - 8, y + h, w + 16, 2.5), .5)
    L.light(z + .45, "".join(poly([(x + w * (i + .2) / cols, y), (x + w * (i + .35) / cols, y), (x + w * (i + .15) / cols, y + h), (x + w * i / cols + 2, y + h)]) for i in range(cols)), L.pick(.25, .25, 0))
    if curtain:
        cl = poly([(x - 24, y - 12), (x + 6, y - 12), (x - 2, y + h * .5), (x + 4, y + h + 30), (x - 26, y + h + 30)])
        cr = poly([(x + w - 6, y - 12), (x + w + 24, y - 12), (x + w + 26, y + h + 30), (x + w - 4, y + h + 30), (x + w + 2, y + h * .5)])
        L.add(z + .7, curtain, cl + cr)
        L.shade(z + .8, "".join(rect(xx, y - 10, 3.5, h + 38) for xx in (x - 18, x - 8, x + w + 6, x + w + 16)), .12)
        L.light(z + .8, "".join(rect(xx, y - 10, 3, h + 38) for xx in (x - 13, x + w + 11)), .25)
        L.add(z + .9, "#7A6656", rect(x - 30, y - 16, w + 60, 4))


def room(L, wall="#E7DCC6", lightx=160, skirting="#B79A7C", floor_col="#C8A27E", ceiling=True):
    """Far layer of an indoor set: the wall in soft window light, a ceiling shadow, the skirting and floor strip."""
    g = L.rad("w", lightx, 160, 560, [(0, lm(wall, .3)), (.5, wall), (1, dm(wall, .16))])
    L.add(0, g, rect(0, 0, 640, 360))
    if ceiling:
        L.add(.1, L.lin("c", 0, 0, 0, 70, [(0, SH, .28), (1, SH, 0)]), rect(0, 0, 640, 70))
    L.add(.2, skirting, rect(0, 288, 640, 12))
    L.light(.3, rect(0, 288, 640, 1.5), .5)
    L.add(.2, floor_col, rect(0, 300, 640, 60))
    if L.night:
        L.add(.4, "#141C34", rect(0, 0, 640, 360), .12, raw=True)


def room_light(L, z, x, y, w, h, spread=110, op=.16):
    """The patch of window light thrown on the floor and wall (day and dusk), falling right."""
    if L.night:
        return
    L.add(z, "#FFE3A8" if L.dusk else "#FFF1C6", poly([(x + 20, 300), (x + w + 30, 300), (x + w + spread + 40, 356), (x + spread * .7, 356)]), op * 1.3, raw=True)


def frame_pic(L, x, y, w, h, z=20, kind="hills", frame="#8A6A52", mat="#F4EEE2"):
    """A framed picture: a plain painted landscape or blocks of colour, never text."""
    L.add(z, frame, rect(x, y, w, h))
    L.add(z + .1, mat, rect(x + 3, y + 3, w - 6, h - 6))
    ix, iy, iw, ih = x + 6, y + 6, w - 12, h - 12
    if kind == "hills":
        L.add(z + .2, "#BBD0D6", rect(ix, iy, iw, ih))
        L.add(z + .3, "#8FAE8A", "M%s %sQ%s %s %s %sV%sH%sz" % (f(ix), f(iy + ih * .6), f(ix + iw * .4), f(iy + ih * .2), f(ix + iw), f(iy + ih * .55), f(iy + ih), f(ix)))
        L.add(z + .4, "#F2D489", ell(ix + iw * .75, iy + ih * .28, min(iw, ih) * .1))
    elif kind == "sea":
        L.add(z + .2, "#C9DCE0", rect(ix, iy, iw, ih * .55))
        L.add(z + .3, "#7FA6B8", rect(ix, iy + ih * .55, iw, ih * .45))
    else:
        L.add(z + .2, "#E4C9A8", rect(ix, iy, iw, ih))
        L.add(z + .3, "#C98B76", rect(ix + iw * .1, iy + ih * .15, iw * .45, ih * .5))
        L.add(z + .4, "#8BA0B5", ell(ix + iw * .68, iy + ih * .6, iw * .18))
    L.shade(z + .5, rect(x + w, y + 2, 3, h) + rect(x + 2, y + h, w, 2.5), .2)


def shelf(L, rng, x, y, w, z=22, col="#9B7A5E", books=True):
    L.add(z, col, rect(x, y, w, 4))
    L.shade(z + .1, rect(x, y + 4, w, 4), .1)
    if books:
        bx = x + 4
        cols = ["#B9707F", "#7FA39A", "#D9B35E", "#8BA0B5", "#C98B76"]
        while bx < x + w - 12:
            bw, bh = rng.uniform(3, 6), rng.uniform(12, 20)
            L.add(z + .2, rng.choice(cols), rect(bx, y - bh, bw, bh))
            bx += bw + rng.uniform(0, 1.5)
            if rng.random() < .12:
                bx += 8


def ceiling_lamp(L, x, y=60, z=40, col="#E6C98A", r=22):
    L.line(z, "#5C4A44", 1, vline(x, 0, y), .8)
    L.add(z + .1, col, poly([(x - r, y + 14), (x - 7, y), (x + 7, y), (x + r, y + 14)]))
    L.shade(z + .2, poly([(x + 2, y), (x + 7, y), (x + r, y + 14), (x + 6, y + 14)]), .2)
    if not L.day:
        L.add(z + .3, "#FFE7A8", ell(x, y + 14, r * .7, 2.5), raw=True)
        glow(L, z + .4, x, y + 30, 200 if L.night else 120, .45)


# ================================================================ path data optimizer
import re as _re

_TOK = _re.compile(r"[MLHVQCATSZmlhvqcatsz]|-?(?:\d+\.?\d*|\.\d+)")
_ARGS = {"M": 2, "L": 2, "H": 1, "V": 1, "Q": 4, "C": 6, "A": 7, "T": 2, "S": 4, "Z": 0}


def _t(v):
    """Tenths as an int (all coordinates are kept to one decimal)."""
    return int(round(float(v) * 10))


def _n(t):
    """Format tenths as the shortest number."""
    if t % 10 == 0:
        return str(t // 10)
    s = "%.1f" % (t / 10)
    return s.replace("0.", ".", 1) if s.startswith(("0.", "-0.")) else s


def _join(nums):
    out = ""
    for s in nums:
        if out and not s.startswith("-") and not (s.startswith(".") and "." in _last_num(out)):
            out += " "
        out += s
    return out


def _last_num(s):
    m = _re.search(r"-?[\d.]+$", s)
    return m.group(0) if m else ""


def opt(d):
    """Re-emit path data with the shorter of absolute / relative for every segment, no repeated letters.
    Arcs keep their flag packing. Works in tenths so relative steps never drift."""
    toks = _TOK.findall(d)
    segs, i, cmd = [], 0, None
    cx = cy = sx = sy = 0
    while i < len(toks):
        tk = toks[i]
        if tk.isalpha():
            cmd = tk
            i += 1
            if cmd in "Zz":
                segs.append(("Z", []))
                cx, cy = sx, sy
                continue
        up = cmd.upper()
        rel = cmd.islower()
        if up == "A":
            # rx ry rot flags x y: flags may be packed like "10" -> split
            vals = []
            while len(vals) < 7:
                t = toks[i]
                i += 1
                if len(vals) in (3, 4) and len(t) > 1 and t[0] in "01" and not t.startswith(("0.", "1.")):
                    vals.append(t[0])
                    rest = t[1:]
                    if len(vals) == 4 and len(rest) > 0:
                        if rest[0] in "01" and len(vals) == 4:
                            vals.append(rest[0])
                            rest = rest[1:]
                        if rest:
                            vals.append(rest)
                    elif rest:
                        vals.append(rest)
                else:
                    vals.append(t)
            ex, ey = _t(vals[5]), _t(vals[6])
            if rel:
                ex, ey = cx + ex, cy + ey
            segs.append(("A", [_t(vals[0]), _t(vals[1]), vals[2], vals[3], vals[4], ex, ey]))
            cx, cy = ex, ey
            continue
        n = _ARGS[up]
        vals = [_t(v) for v in toks[i:i + n]]
        i += n
        if up == "M":
            x, y = vals
            if rel:
                x, y = cx + x, cy + y
            segs.append(("M", [x, y]))
            cx, cy, sx, sy = x, y, x, y
            cmd = "l" if rel else "L"
        elif up == "H":
            x = vals[0] + (cx if rel else 0)
            segs.append(("L", [x, cy]))
            cx = x
        elif up == "V":
            y = vals[0] + (cy if rel else 0)
            segs.append(("L", [cx, y]))
            cy = y
        else:
            pts = []
            for k in range(0, n, 2):
                x, y = vals[k], vals[k + 1]
                if rel:
                    x, y = cx + x, cy + y
                pts += [x, y]
            segs.append((up, pts))
            cx, cy = pts[-2], pts[-1]
    out, last = "", None
    cx = cy = sx = sy = 0
    for up, v in segs:
        if up == "Z":
            out += "z"
            last = "z"
            cx, cy = sx, sy
            continue
        if up == "A":
            rx, ry, rot, fa, fs, ex, ey = v
            cands = []
            for letter, px, py in (("A", ex, ey), ("a", ex - cx, ey - cy)):
                body = _join([_n(rx), _n(ry), rot]) + " " + fa + fs + _join([_n(px), _n(py)])
                cands.append((letter, body))
            letter, body = min(cands, key=lambda c: len(c[1]))
            out += (letter if last != letter else (" " if not body.startswith("-") else "")) + body
            last = letter
            cx, cy = ex, ey
            continue
        if up == "M":
            x, y = v
            ab, rl = _join([_n(x), _n(y)]), _join([_n(x - cx), _n(y - cy)])
            if out and len(rl) < len(ab):
                out += "m" + rl
                last = "l"
            else:
                out += "M" + ab
                last = "L"
            cx, cy, sx, sy = x, y, x, y
            continue
        if up == "L":
            x, y = v
            cands = []
            if y == cy:
                cands += [("H", [_n(x)]), ("h", [_n(x - cx)])]
            if x == cx:
                cands += [("V", [_n(y)]), ("v", [_n(y - cy)])]
            cands += [("L", [_n(x), _n(y)]), ("l", [_n(x - cx), _n(y - cy)])]
        else:
            cands = [(up, [_n(t) for t in v]), (up.lower(), [_n(v[j] - (cx if j % 2 == 0 else cy)) for j in range(len(v))])]
        best = None
        for letter, nums in cands:
            body = _join(nums)
            if last == letter:
                s = ("" if body.startswith("-") or (body.startswith(".") and "." in _last_num(out)) else " ") + body
            else:
                s = letter + body
            if best is None or len(s) < len(best[1]):
                best = (letter, s)
        out += best[1]
        last = best[0]
        cx, cy = v[-2], v[-1]
    return out
