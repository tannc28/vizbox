"""Drawing helpers for the VizBox "sets" pack (see assets/packs/SETS-STYLE.md).

A layer is a list of flat shapes. Shapes are written once with colour *roles* (sky, haze, L, M, D, leaf, ...), and the
same drawing is resolved to the day, dusk or night tokens, so the three times of day always share their geometry.
Neighbouring shapes with the same style are merged into one <path> inside one <g>, which keeps a set small.
"""
import random

PACK = {
    "red": "#f87171", "orange": "#fb923c", "yellow": "#fcd34d", "green": "#4ade80", "teal": "#2dd4bf",
    "blue": "#60a5fa", "purple": "#a78bfa", "pink": "#f9a8d4", "brown": "#b45309", "wood": "#e7c9a0",
    "cream": "#fef3c7", "skin": "#f5c9a0", "metal": "#cbd5e1", "dark": "#334155", "glass": "#e0f2fe",
}
SETC = {
    "sky-day": "#cfe6f3", "sky-dusk": "#f2cfae", "sky-night": "#56668f",
    "haze-day": "#b5d0e2", "haze-dusk": "#e2b79c", "haze-night": "#4a5983",
    "dusk-1": "#f1d8c4", "dusk-2": "#e1bca3", "dusk-3": "#bf9489",
    "night-1": "#7e8db3", "night-2": "#6c7ba3", "night-3": "#5a6a93",
    "ground": "#dcd3c3", "ground-dusk": "#d2b8a2", "ground-night": "#5e6c95", "ground-line": "#bdb19c",
    "leaf": "#8fc9a0", "leaf-dusk": "#a3b894", "water": "#a6d0ea", "water-dusk": "#e6b9a8", "water-night": "#62729c",
    "window-lit": "#fde68a",
    "snow": "#f6f8fb", "snow-dusk": "#f3e0da", "snow-night": "#b4bfdb",
}


def P(n):
    return f"var(--vz-pack-{n}, {PACK[n]})"


def S(n):
    return f"var(--vz-set-{n}, {SETC[n]})"


INK = "var(--vz-ink)"
ROLES = {
    "sky": (S("sky-day"), S("sky-dusk"), S("sky-night")),
    "haze": (S("haze-day"), S("haze-dusk"), S("haze-night")),
    "ground": (S("ground"), S("ground-dusk"), S("ground-night")),
    "gline": (S("ground-line"), S("dusk-3"), S("night-3")),
    "L": (P("cream"), S("dusk-1"), S("night-1")),
    "M": (P("wood"), S("dusk-2"), S("night-2")),
    "D": (P("metal"), S("dusk-3"), S("night-3")),
    "K": (P("brown"), S("dusk-3"), S("night-3")),
    "leaf": (S("leaf"), S("leaf-dusk"), S("night-3")),
    "water": (S("water"), S("water-dusk"), S("water-night")),
    "glass": (P("glass"), S("dusk-1"), S("night-3")),
    "lit": (P("glass"), S("window-lit"), S("window-lit")),
    "white": (S("snow"), S("snow-dusk"), S("snow-night")),
    "dark": (P("dark"), S("dusk-3"), S("night-3")),
    "moon": (P("cream"), P("cream"), P("cream")),
    "sunc": (P("yellow"), P("orange"), P("cream")),
}
for _c in ("red", "orange", "yellow", "pink", "green", "teal", "blue", "purple"):
    ROLES[_c] = (P(_c),) * 3
MODES = ("day", "dusk", "night")
LIT_AT = {"day": 0.0, "dusk": 0.3, "night": 0.55}      # share of windows that are lit


def col(role, m):
    if role.startswith("var("):
        return role
    return ROLES[role][MODES.index(m)]


def f(n):
    n = round(n, 1)
    if n == int(n):
        return str(int(n))
    t = str(n)
    return t[1:] if t.startswith("0.") else t.replace("-0.", "-.")


def fo(n):
    t = f"{round(n, 2):g}"
    return t[1:] if t.startswith("0.") else t


def rnd(seed):
    return random.Random(seed)


OUTLINE = f'stroke="{INK}" stroke-opacity=".28" stroke-width="1" stroke-linejoin="round"'


class Lay:
    def __init__(self, m):
        self.m = m
        self.p = []          # (style, kind, data); kind "d" merges into one path, "e" is a ready element with {A}

    def _add(self, style, kind, data):
        self.p.append((style, kind, data))

    def _fill(self, fill, o, op):
        return ("f", col(fill, self.m), o, op)

    def R(self, x, y, w, h, fill, o=False, op=None, rx=None):
        if rx:
            self._add(self._fill(fill, o, op), "e", f'<rect{{A}} x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(rx)}"/>')
        else:
            self._add(self._fill(fill, o, op), "d", f"M{f(x)} {f(y)}h{f(w)}v{f(h)}h{f(-w)}z")

    def P(self, pts, fill, o=False, op=None):
        s = " ".join(f(v) for v in pts)
        self._add(self._fill(fill, o, op), "d", f"M{s}z")

    def D(self, d, fill, o=False, op=None):
        self._add(self._fill(fill, o, op), "d", d)

    def C(self, cx, cy, r, fill, o=False, op=None):
        self._add(self._fill(fill, o, op), "d", f"M{f(cx - r)} {f(cy)}a{f(r)} {f(r)} 0 1 0 {f(2 * r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2 * r)} 0z")

    def E(self, cx, cy, rx, ry, fill, o=False, op=None):
        self._add(self._fill(fill, o, op), "d", f"M{f(cx - rx)} {f(cy)}a{f(rx)} {f(ry)} 0 1 0 {f(2 * rx)} 0a{f(rx)} {f(ry)} 0 1 0 {f(-2 * rx)} 0z")

    def S(self, d, color, w=1.5, op=None):
        self._add(("s", col(color, self.m), w, op), "d", d)

    def L(self, x1, y1, x2, y2, color, w=1.5, op=None):
        self.S(f"M{f(x1)} {f(y1)}L{f(x2)} {f(y2)}", color, w, op)

    def svg(self):
        out, run, cur = [], [], None
        fills = [st for st, k, d in self.p if st[0] == "f"]
        deflt = sum(1 for st in fills if st[2]) * 2 > len(fills)     # most shapes are outlined: say so once on the root

        def flush():
            if not run:
                return
            kind, a, b, c = cur
            if kind == "f":
                if deflt:
                    attrs = f'fill="{a}"' + ("" if b else ' stroke="none"')
                else:
                    attrs = f'fill="{a}"' + (f" {OUTLINE}" if b else "")
                attrs += f' fill-opacity="{fo(c)}"' if c is not None else ""
            else:
                attrs = (f'fill="none" stroke="{a}" stroke-width="{f(b)}" stroke-linecap="round" stroke-linejoin="round"'
                         + (f' stroke-opacity="{fo(c)}"' if c is not None else ""))
            kids, ds = [], []
            for k, d in run:
                if k == "d":
                    ds.append(d)
                else:
                    if ds:
                        kids.append('<path{A} d="' + "".join(ds) + '"/>')
                        ds = []
                    kids.append(d)
            if ds:
                kids.append('<path{A} d="' + "".join(ds) + '"/>')
            if len(kids) == 1:
                out.append(kids[0].replace("{A}", " " + attrs))
            else:
                out.append(f"<g {attrs}>" + "".join(k.replace("{A}", "") for k in kids) + "</g>")
            run.clear()

        for style, kind, data in self.p:
            if style != cur:
                flush()
                cur = style
            run.append((kind, data))
        flush()
        root = f" {OUTLINE}" if deflt else ""
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"{root}>' + "".join(out) + "</svg>"


# ---------- shared pieces ----------
def cloud(l, cx, cy, op=.85, s=1.0):
    l.E(cx, cy, 34 * s, 10 * s, "white", op=op)
    l.E(cx - 16 * s, cy - 6 * s, 16 * s, 9 * s, "white", op=op)
    l.E(cx + 14 * s, cy - 8 * s, 18 * s, 11 * s, "white", op=op)


def stars(l, seed, n=16, ymax=190):
    r = rnd(seed + "stars")
    l.D("".join(f"M{r.randint(8, 632)} {r.randint(8, ymax)}h2v2h-2z" for _ in range(n)), "moon", op=.85)


def sky(l, m, r, seed, ground="ground", sun=(520, 64), dsun=(130, 236), clouds=2, moon=(500, 60), horizon=True):
    l.R(0, 0, 640, 300, "sky")
    l.R(0, 300, 640, 60, ground)
    cr = rnd(seed + "clouds")
    pos = [(cr.randint(40, 600), cr.randint(36, 110), cr.choice([.8, 1, 1.2])) for _ in range(clouds)]
    if m == "day":
        l.C(sun[0], sun[1], 20, "sunc", op=.8)
        for cx, cy, s in pos:
            cloud(l, cx, cy, .85, s)
    elif m == "dusk":
        if horizon:
            l.R(0, 150, 640, 150, "orange", op=.16)
            l.R(0, 215, 640, 85, "pink", op=.18)
        l.C(dsun[0], dsun[1], 26, "sunc", op=.85)
        for cx, cy, s in pos:
            cloud(l, cx, cy + 20, .6, s)
    else:
        stars(l, seed)
        l.C(moon[0], moon[1], 17, "moon")
        l.C(moon[0] + 7, moon[1] - 4, 15, "sky")
        for cx, cy, s in pos[:1]:
            cloud(l, cx, cy + 30, .35, s)


def skyline(l, r, role, base=300, tmin=160, tmax=230, wmin=28, wmax=48, peaks=False, x0=0, x1=640):
    x = x0
    while x < x1:
        w = r.randint(wmin, wmax)
        top = r.randint(tmin, tmax)
        l.R(x, top, w, base - top, role)
        if peaks and r.random() < .4:
            l.P([x, top, x + w / 2, top - 12, x + w, top], role)
        x += w


def hills(l, role, base, peaks):
    """Rounded hills: peaks is a list of (centre x, half width, height)."""
    l.D("".join(f"M{f(cx - hw)} {base}Q{f(cx)} {f(base - 2 * h)} {f(cx + hw)} {base}z" for cx, hw, h in peaks), role)


def ground(l, role="ground", curb=True):
    l.R(0, 300, 640, 60, role)
    l.R(0, 299, 640, 3, "gline")
    if curb:
        l.R(0, 331, 640, 2, "gline", op=.5)


class Wins:
    def __init__(self):
        self.items = []

    def add(self, x, y, w, h, u):
        self.items.append((x, y, w, h, u))

    def emit(self, l, o=True, threshold=None):
        m = l.m
        thr = LIT_AT[m] if threshold is None else threshold
        for x, y, w, h, u in self.items:
            if u >= thr:
                l.R(x, y, w, h, "glass", o=o)
        for x, y, w, h, u in self.items:
            if u < thr:
                l.R(x, y, w, h, "lit", o=o)


def terrace(l, r, x0=0, x1=640, base=300, ws=(38, 54), hs=(118, 172), roles=("L", "M", "M", "D"), fl=32, shop=True,
            signs=("red", "yellow", "blue", "orange", "green", "teal"), roof="flat", bal=.4, pitched=.45, wins=True):
    hl, x = [], x0
    while x < x1:
        w = r.randint(*ws)
        hl.append(dict(x=x, w=w, h=r.randint(*hs), role=r.choice(roles), sg=r.choice(signs), b=r.random() < bal, u=[r.random() for _ in range(8)], p=r.random() < pitched))
        x += w
    for rl in ("L", "M", "D"):
        for H in hl:
            if H["role"] == rl:
                l.R(H["x"], base - H["h"], H["w"], H["h"], rl, o=True)
    for H in hl:
        top = base - H["h"]
        x, w = H["x"], H["w"]
        if roof == "flat" or not H["p"]:
            l.R(x - 1, top - 4, w + 2, 5, "D", o=True)
        elif roof == "tile":
            l.P([x - 2, top, x + w / 2, top - 15, x + w + 2, top], "K", o=True)
        else:
            l.P([x - 3, top, x + w / 2, top - 16, x + w + 3, top], "white", o=True)
    wn = Wins()
    for H in hl:
        top, x, w = base - H["h"], H["x"], H["w"]
        n = max(0, (H["h"] - 46) // fl)
        for k in range(n):
            y = top + 10 + k * fl
            if w >= 44:
                wn.add(x + 6, y, 9, 15, H["u"][k % 8])
                wn.add(x + w - 15, y, 9, 15, H["u"][(k + 3) % 8])
            else:
                wn.add(x + (w - 9) / 2, y, 9, 15, H["u"][k % 8])
    if wins:
        wn.emit(l)
    for H in hl:
        top = base - H["h"]
        if H["b"] and (H["h"] - 46) // fl >= 2:
            y = top + 10 + fl + 18
            l.R(H["x"] + 2, y, H["w"] - 4, 3, "D", o=True)
    if shop:
        for H in hl:
            l.R(H["x"] + 3, base - 36, H["w"] - 6, 36, "D", o=True)
        for H in hl:
            l.R(H["x"] + 2, base - 48, H["w"] - 4, 9, H["sg"], o=True, op=.85)
    return hl


def lamp(l, x, top=170, role="D", glow=True, arm=1):
    m = l.m
    hx = x + 14 * arm
    if glow and m != "day":
        halo(l, hx, top + 4, 36)
    l.R(x - 2, top, 4, 300 - top, role, o=True)
    l.S(f"M{x} {top + 4}Q{x} {top - 6} {hx} {top - 4}", role, 3)
    l.R(hx - 8, top - 6, 16, 6, "lit" if m != "day" else role, o=True, rx=3)


def tree(l, x, base, h, r, trunk="K", leaf="leaf", w=6):
    l.R(x - w / 2, base - h, w, h, trunk, o=True)
    l.C(x, base - h - r * .6, r, leaf, o=True)
    l.C(x - r * .6, base - h - r * .2, r * .7, leaf, o=True)
    l.C(x + r * .6, base - h - r * .25, r * .7, leaf, o=True)


def pine(l, x, base, h, w, snow=False):
    l.R(x - 3, base - 10, 6, 10, "K", o=True)
    for i in range(3):
        y1 = base - 8 - i * h * .27
        ww = w * (1 - i * .27)
        l.P([x - ww / 2, y1, x, y1 - h * .45, x + ww / 2, y1], "leaf", o=True)
        if snow:
            l.P([x - ww * .22, y1 - h * .26, x, y1 - h * .45, x + ww * .22, y1 - h * .26], "white")


def bush(l, x, base, r, leaf="leaf"):
    l.C(x, base - r * .7, r, leaf, o=True)
    l.C(x + r * 1.1, base - r * .5, r * .75, leaf, o=True)


def plant(l, x, base, s=1.0, pot="orange"):
    l.P([x - 9 * s, base - 16 * s, x + 9 * s, base - 16 * s, x + 6 * s, base, x - 6 * s, base], pot, o=True)
    l.E(x - 8 * s, base - 28 * s, 6 * s, 14 * s, "leaf", o=True)
    l.E(x + 8 * s, base - 28 * s, 6 * s, 14 * s, "leaf", o=True)
    l.E(x, base - 34 * s, 6 * s, 17 * s, "leaf", o=True)


def lantern(l, x, y, r=7, color="red", cord=0):
    if cord:
        l.L(x, y - cord, x, y - r, "K", 1)
    l.E(x, y, r * .85, r, color, o=True)
    l.R(x - 2, y + r, 4, 6, "yellow")


def wires(l, ys, color="D", span=(0, 640), sag=18):
    for y in ys:
        l.S(f"M{span[0]} {y}Q{f((span[0] + span[1]) / 2)} {y + sag} {span[1]} {y - 4}", color, 1, .8)


def glow(l, x, y, r=40):
    if l.m == "day":
        return
    halo(l, x, y, r)


def flakes(l, seed, n=26, ymin=10, ymax=290):
    r = rnd(seed)
    l.D("".join(f"M{r.randint(4, 636)} {r.randint(ymin, ymax)}h3v3h-3z" for _ in range(n)), "white", op=.9)


def lanterns(l, pts, r=7, color="red", cord=0):
    """Batch: cords, bodies, tassels each in one run. pts = [(x, y), ...]."""
    if cord:
        l.S("".join(f"M{f(x)} {f(y - cord)}V{f(y - r)}" for x, y in pts), "K", 1)
    for x, y in pts:
        l.E(x, y, r * .85, r, color, o=True)
    l.D("".join(f"M{f(x - 2)} {f(y + r)}h4v6h-4z" for x, y in pts), "yellow")


def glows(l, pts, r=22):
    if l.m == "day":
        return
    if l.m == "day":
        return
    k = 1.0 if l.m == "night" else .7
    for scale, op in ((1, .05), (.7, .06), (.4, .09)):
        for x, y in pts:
            l.C(x, y, r * k * scale, "lit", op=op)


def trees(l, specs):
    """Batch of tree(): specs = [(x, base, h, r)]; trunks first, then every canopy."""
    for x, base, h, r in specs:
        l.R(x - 3, base - h, 6, h, "K", o=True)
    for x, base, h, r in specs:
        l.C(x, base - h - r * .6, r, "leaf", o=True)
        l.C(x - r * .6, base - h - r * .2, r * .7, "leaf", o=True)
        l.C(x + r * .6, base - h - r * .25, r * .7, "leaf", o=True)


def pines(l, specs, snow=False, tiers=3):
    """Batch of pine(): specs = [(x, base, h, w)]."""
    for x, base, h, w in specs:
        l.R(x - 3, base - 10, 6, 10, "K", o=True)
    for x, base, h, w in specs:
        for i in range(tiers):
            y1 = base - 8 - i * h * .27
            ww = w * (1 - i * .27)
            l.P([x - ww / 2, y1, x, y1 - h * .45, x + ww / 2, y1], "leaf", o=True)
    if snow:
        for x, base, h, w in specs:
            for i in range(3):
                y1 = base - 8 - i * h * .27
                ww = w * (1 - i * .27)
                l.P([x - ww * .22, y1 - h * .26, x, y1 - h * .45, x + ww * .22, y1 - h * .26], "white")


def blade(l, x, y, ang, ln, role="leaf"):
    """A leaf blade pointing from (x, y) at angle ang (degrees, 0 = right, 90 = down)."""
    import math
    a = math.radians(ang)
    tx, ty = x + ln * math.cos(a), y + ln * math.sin(a)
    nx, ny = -math.sin(a) * ln * .16, math.cos(a) * ln * .16
    mx, my = x + (tx - x) * .45, y + (ty - y) * .45
    l.P([x, y, mx + nx, my + ny, tx, ty, mx - nx, my - ny], role, o=True)


def halo(l, x, y, r):
    """A soft glow: three nested discs of different opacity (each its own element, so they add up)."""
    if l.m == "day":
        return
    k = 1.0 if l.m == "night" else .7
    l.C(x, y, r * k, "lit", op=.05)
    l.C(x, y, r * k * .7, "lit", op=.06)
    l.C(x, y, r * k * .4, "lit", op=.09)
