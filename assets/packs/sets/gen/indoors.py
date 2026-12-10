"""Indoor sets: living room, kitchen, bedroom, office, classroom, hospital ward.

far: the wall in window light, the window with the time-of-day sky, framed details at the edges.
mid: the floor band and the furniture, the window light patch, lamps that light the room at night.
near: props at the left and right edges.
"""
from lib import *  # noqa: F401,F403
from streets import spec


def box(L, x, y, w, h, c, z=30, side=.15, top=None):
    """A piece of furniture as a front face with a shaded right edge and a lit top edge."""
    x, y, w, h = round(x), round(y), round(w), round(h)
    L.add(z, c, rect(x, y, w, h))
    L.shade(z + .1, rect(x + w - 4, y, 4, h), side)
    if top is not None:
        L.add(z, top, rect(x - 2, y - 4, w + 4, 4))
    else:
        L.light(z + .1, rect(x, y, w, 2), .35)


def floor_shadow(L, x, w, h=8, z=1, op=.18):
    L.shade(z, poly([(x, 300), (x + w, 300), (x + w + 24, 300 + h), (x + 10, 300 + h)]), op)


def lamp_glow(L, x, y, r=170, op=.5):
    """A warm room light: the room is lit by it at night, a little at dusk."""
    glow(L, 70, x, y, r, op)


def sofa(L, x, w, c="#8BA0B5", z=30):
    box(L, x, 214, w, 46, c, z)
    L.add(z + .2, lm(c, .15), rect(x + 14, 240, w - 28, 18))
    L.shade(z + .3, "".join(rect(x + 14 + k * (w - 28) / 3, 240, 1.5, 18) for k in (1, 2)), .2)
    box(L, x - 6, 232, 20, 42, dm(c, .1), z + .4)
    box(L, x + w - 14, 232, 20, 42, dm(c, .1), z + .4)
    L.add(z + .5, lm(c, .1), rect(x + 6, 258, w - 12, 14))
    L.add(z + .5, "#5E4A44", rect(x + 4, 274, 4, 8) + rect(x + w - 8, 274, 4, 8))
    L.add(z + .6, "#E3C277", poly([(x + 22, 236), (x + 44, 232), (x + 46, 252), (x + 24, 256)]))
    L.add(z + .6, "#C98B76", poly([(x + w - 46, 232), (x + w - 22, 236), (x + w - 24, 256), (x + w - 46, 252)]))
    floor_shadow(L, x - 6, w + 12, 12)


def plant_tall(L, rng, x, base, s=1.0, z=40):
    potted(L, rng, x, base, s, z=z, kind="leafy")


def table_lamp(L, x, y, z=45, c="#E6C98A"):
    L.add(z, "#8A6E5C", rect(x - 2, y - 22, 4, 22) + rect(x - 8, y - 3, 16, 3))
    L.add(z + .1, c, poly([(x - 12, y - 22), (x + 12, y - 22), (x + 8, y - 40), (x - 8, y - 40)]))
    L.shade(z + .2, poly([(x + 2, y - 22), (x + 12, y - 22), (x + 8, y - 40), (x + 2, y - 40)]), .15)
    if not L.day:
        L.add(z + .3, "#FFE7A8", rect(x - 11, y - 24, 22, 2), raw=True)
        glow(L, 70, x, y - 30, 150 if L.night else 90, .5)


# ---------------------------------------------------------------- living room
def living_far(L):
    rng = rnd("living-far")
    room(L, "#E9DCC4", lightx=150, floor_col="#C8A27E")
    window_view(L, 70, 70, 150, 160, 10, "living", cols=2, rows=2, curtain="#D9A48F")
    frame_pic(L, 470, 96, 60, 46, kind="hills")
    frame_pic(L, 542, 84, 44, 58, kind="blocks")
    frame_pic(L, 470, 150, 40, 32, kind="sea")
    shelf(L, rng, 520, 176, 80)
    L.add(22, "#7A6656", ell(400, 70, 15))
    L.add(22.1, "#F4EEE2", ell(400, 70, 12))
    L.line(22.2, "#5E4A44", 1.2, "M400 70v-7M400 70h5")


def living_mid(L):
    rng = rnd("living-mid")
    floor(L)
    room_light(L, 2, 70, 70, 150, 160, 120)
    L.add(3, "#C9B79A", ell(330, 318, 170, 22))
    L.add(3.1, "#B8735A", ell(330, 318, 150, 17), .35)
    L.light(3.2, ell(310, 316, 110, 11), .25)
    sofa(L, 236, 190)
    box(L, 470, 236, 130, 54, "#A07E62", 30, top="#B8977A")
    L.shade(30.2, rect(478, 246, 54, 18) + rect(540, 246, 52, 18), .2)
    L.add(31, "#3E3A44", rect(486, 168, 98, 58))
    L.add(31.1, "#5D6E7E" if not L.night else "#7C93C8", rect(490, 172, 90, 50), raw=L.night)
    L.light(31.2, poly([(500, 172), (520, 172), (500, 200)]), .25)
    L.add(31.2, "#3E3A44", rect(530, 226, 10, 10))
    floor_shadow(L, 470, 130, 10)
    potted(L, rng, 640 - 26, 300, .8, kind="bush", pot="#D2C7B0")
    # floor lamp left of the sofa
    L.add(40, "#5E4A44", rect(196, 150, 3, 150) + rect(188, 296, 20, 4))
    L.add(40.1, "#E6C98A", poly([(182, 150), (214, 150), (206, 124), (190, 124)]))
    L.shade(40.2, poly([(199, 150), (214, 150), (206, 124), (199, 124)]), .15)
    if not L.day:
        L.add(40.3, "#FFE7A8", rect(183, 148, 30, 3), raw=True)
    lamp_glow(L, 198, 170, 260 if L.night else 140, .6)
    night_veil(L, 80, .08)


def living_near(L):
    rng = rnd("living-near")
    potted(L, rng, 40, 356, 1.1, kind="leafy")
    box(L, 566, 300, 60, 56, "#8A6E5C", 30, top="#A3866E")
    table_lamp(L, 596, 296)


# ---------------------------------------------------------------- kitchen
def kitchen_far(L):
    rng = rnd("kitchen-far")
    room(L, "#E4E2D6", lightx=300, floor_col="#BFB3A0")
    # tiled splashback
    L.add(1, "#EAF0EC", rect(0, 196, 640, 50))
    L.line(1.1, "#B8C2BE", .6, "".join(hline(0, y, 640) for y in (208, 221, 234)) + "".join(vline(x, 196, 50) for x in range(16, 640, 18)), .6)
    window_view(L, 250, 70, 140, 110, 10, "kitchen", cols=2)
    # upper cabinets at both sides
    for x, w in ((20, 190), (430, 190)):
        L.add(12, "#B9C9BE", rect(x, 70, w, 92))
        L.shade(12.1, "".join(rect(x + k * w / 3 - 1, 70, 2, 92) for k in (1, 2)) + rect(x, 158, w, 4), .15)
        L.add(12.2, "#8A8E86", "".join(rect(x + k * w / 3 + w / 3 - 12, 140, 6, 2) for k in range(3)))
    L.light(12.3, rect(20, 70, 190, 3) + rect(430, 70, 190, 3), .5)
    L.line(13, "#6E625C", 1, hline(250, 192, 140), .7)
    L.add(13.1, "#B8B0A6", "".join(rect(262 + k * 26, 194, 3, 12) for k in range(5)))
    frame_pic(L, 600, 186, 30, 24, kind="blocks")


def kitchen_mid(L):
    rng = rnd("kitchen-mid")
    floor(L, "#CDC3B2", "#B3A897", boards=False)
    L.line(1, "#9F9585", .8, "".join(seg(xb, 300, 320 + (xb - 320) * 1.8, 360) for xb in range(-160, 820, 48)) + hline(0, 318, 640) + hline(0, 338, 640), .4)
    room_light(L, 2, 250, 70, 140, 110, 100)
    # counter run along the back wall
    L.add(20, "#E9E3D6", rect(0, 240, 640, 6))
    L.add(20.1, "#9FB2A8", rect(0, 246, 640, 54))
    L.shade(20.2, "".join(rect(x, 246, 2, 54) for x in range(64, 640, 64)) + rect(0, 292, 640, 8), .2)
    L.add(20.3, "#7E8A82", "".join(rect(x + 26, 252, 12, 2) for x in range(0, 640, 64)))
    L.light(20.3, rect(0, 240, 640, 2), .5)
    # sink below the window, a stove with a pot on the right
    L.add(21, "#C4CACC", rect(276, 236, 88, 6))
    L.add(21.1, "#8A9296", rect(316, 220, 4, 18) + rect(316, 220, 14, 3))
    L.add(21, "#4A4650", rect(450, 234, 96, 6))
    L.add(21.2, "#7A6656", rect(468, 214, 34, 20) + rect(512, 222, 26, 12))
    L.shade(21.3, rect(492, 214, 10, 20), .2)
    L.line(21.4, "#FFFFFF", 1.4, "M480 208q-4-8 2-14M490 206q-4-8 2-14", L.pick(.5, .4, .2), raw=True)
    # cutting board, bowls, a fruit bowl
    L.add(21, "#C9A27A", rect(120, 232, 50, 8))
    L.add(21.1, "#D9584A", ell(138, 230, 5) + ell(150, 229, 5))
    L.add(21.1, "#F2E9D8", ell(220, 234, 14, 6))
    L.add(21.2, "#E0B04A", ell(214, 229, 4) + ell(224, 229, 4))
    # fridge at the right edge
    box(L, 572, 120, 64, 180, "#E2E4E0", 30)
    L.shade(30.2, rect(572, 186, 64, 2), .3)
    L.add(30.3, "#9AA0A2", rect(580, 150, 3, 26) + rect(580, 196, 3, 40))
    floor_shadow(L, 572, 64, 10)
    ceiling_lamp(L, 320, 40)
    night_veil(L, 80, .08)


def kitchen_near(L):
    rng = rnd("kitchen-near")
    potted(L, rng, 34, 356, .7, kind="bush", pot="#C98568")
    # a wooden stool at the right edge
    L.add(30, "#A07E62", rect(560, 300, 56, 7))
    L.add(30.1, "#8A6E5C", poly([(566, 307), (572, 307), (566, 358), (560, 358)]) + poly([(604, 307), (610, 307), (616, 358), (610, 358)]) + rect(566, 330, 44, 4))
    L.light(30.2, rect(560, 300, 56, 2), .35)
    if not L.night:
        L.shade(1, poly([(560, 358), (616, 358), (640, 352), (580, 350)]), .15)


# ---------------------------------------------------------------- bedroom
def bedroom_far(L):
    rng = rnd("bedroom-far")
    room(L, "#D9DEE2", lightx=500, floor_col="#C8A27E", skirting="#A9A49C")
    window_view(L, 440, 76, 130, 150, 10, "bedroom", cols=2, rows=2, curtain="#E3C9B0")
    frame_pic(L, 70, 104, 54, 42, kind="hills")
    frame_pic(L, 136, 96, 40, 52, kind="sea")
    frame_pic(L, 188, 108, 34, 34, kind="blocks")


def bedroom_mid(L):
    rng = rnd("bedroom-mid")
    floor(L)
    room_light(L, 2, 440, 76, 130, 150, 90)
    L.add(3, "#B9A7C2", ell(300, 320, 150, 18), .5)
    # bed at the left: headboard, mattress, blanket, pillows
    L.add(30, "#9B7A5E", "M30 300V196q0-16 16-16h12q16 0 16 16v104z")
    L.light(30.1, rect(34, 186, 3, 110), .25)
    L.add(30.1, "#F1ECE2", rect(46, 236, 204, 22))
    L.add(30.2, "#9FB2C8", poly([(96, 232), (252, 232), (256, 270), (92, 270)]))
    L.shade(30.3, rect(96, 262, 160, 8) + rect(240, 232, 16, 38), .18)
    L.light(30.3, rect(98, 234, 150, 3), .5)
    L.add(30.3, "#F7F3EA", ell(72, 230, 22, 9))
    L.add(30.4, "#9B7A5E", rect(46, 270, 6, 30) + rect(244, 270, 6, 30))
    floor_shadow(L, 30, 226, 12)
    # nightstand and lamp, wardrobe at the right edge
    box(L, 262, 252, 40, 48, "#A07E62", 32, top="#B8977A")
    table_lamp(L, 282, 248)
    box(L, 552, 110, 84, 190, "#B9A088", 30)
    L.shade(30.2, rect(593, 112, 2, 186), .3)
    L.add(30.3, "#7A6656", rect(586, 190, 3, 20) + rect(598, 190, 3, 20))
    floor_shadow(L, 552, 84, 10)
    night_veil(L, 80, .08)


def bedroom_near(L):
    rng = rnd("bedroom-near")
    potted(L, rng, 610, 356, 1.0, kind="leafy")
    L.add(30, "#C9A27A", poly([(10, 318), (70, 318), (64, 356), (16, 356)]))
    L.line(30.1, "#9B7A5E", .8, "".join(hline(14, y, 54) for y in (326, 334, 342, 350)), .6)
    L.add(30.2, "#E3C9B0", ell(40, 318, 26, 6))
    if not L.night:
        L.shade(1, poly([(16, 356), (64, 356), (100, 350), (60, 346)]), .15)


# ---------------------------------------------------------------- office
def office_far(L):
    rng = rnd("office-far")
    room(L, "#DCDCD4", lightx=320, floor_col="#9EA3A6", skirting="#8E9294")
    window_view(L, 150, 60, 340, 170, 10, "office", cols=4, frame="#C9CDD0")
    shelf(L, rng, 30, 120, 90)
    shelf(L, rng, 30, 170, 90)
    frame_pic(L, 556, 96, 50, 62, kind="blocks")


def desk(L, x, w=120, z=30, flip=False):
    L.add(z, "#C9B49A", rect(x, 238, w, 6))
    L.add(z + .1, "#9A8C80", rect(x + 4, 244, 5, 56) + rect(x + w - 9, 244, 5, 56))
    L.add(z + .1, "#B3A28A", rect(x + (w - 44 if not flip else 6), 244, 38, 36))
    L.shade(z + .2, rect(x, 244, w, 3), .2)
    mx = x + (20 if not flip else w - 76)
    L.add(z + .3, "#3E3A44", rect(mx, 196, 56, 36) + rect(mx + 25, 232, 6, 6) + rect(mx + 16, 236, 24, 2))
    L.add(z + .4, "#5D6E7E" if L.day else "#8FA6D8", rect(mx + 3, 199, 50, 30), raw=not L.day)
    L.light(z + .5, poly([(mx + 8, 199), (mx + 22, 199), (mx + 8, 216)]), .25)
    if not L.day:
        glow(L, 70, mx + 28, 214, 60, .35)
    floor_shadow(L, x, w, 8)


def chair(L, x, z=40, c="#5E6A78"):
    L.add(z, c, rect(x - 18, 222, 36, 38) + rect(x - 20, 258, 40, 7))
    L.add(z + .1, "#4A4650", rect(x - 2, 265, 4, 24) + rect(x - 18, 289, 36, 4))
    L.add(z + .2, "#3E3A44", ell(x - 16, 296, 3) + ell(x + 16, 296, 3))
    L.shade(z + .2, rect(x + 10, 222, 8, 38), .2)


def office_mid(L):
    rng = rnd("office-mid")
    floor(L, "#AEB3B5", "#969B9E", boards=False)
    L.line(1, "#7F8487", .8, "".join(seg(xb, 300, 320 + (xb - 320) * 1.8, 360) for xb in range(-160, 820, 60)) + hline(0, 322, 640), .35)
    room_light(L, 2, 150, 60, 340, 170, 80, .12)
    desk(L, 10)
    chair(L, 72)
    desk(L, 500, flip=True)
    chair(L, 568)
    # water cooler
    L.add(30, "#E2E4E0", rect(196, 230, 30, 70))
    L.add(30.1, "#A9C8DE", rect(198, 196, 26, 34) + ell(211, 196, 13, 4), .85)
    L.shade(30.2, rect(218, 230, 8, 70), .2)
    floor_shadow(L, 196, 30, 6)
    potted(L, rng, 450, 300, .7, kind="leafy", pot="#D2C7B0")
    for x in (180, 320, 460):
        ceiling_lamp(L, x, 30, r=18, col="#C9CDD0")
    night_veil(L, 80, .08)


def office_near(L):
    rng = rnd("office-near")
    box(L, 0, 286, 70, 70, "#B3A28A", 30, top="#C9B49A")
    L.add(30.3, "#E2E4E0", rect(10, 266, 50, 20))
    L.add(30.4, "#5E5A66", rect(16, 276, 38, 4))
    potted(L, rng, 610, 356, 1.0, kind="leafy")


# ---------------------------------------------------------------- classroom
def classroom_far(L):
    rng = rnd("class-far")
    room(L, "#DCE3D2", lightx=80, floor_col="#C8A27E", skirting="#9EA88E")
    window_view(L, 20, 70, 100, 140, 10, "class-a", cols=2, rows=2, frame="#EDEFE6")
    # the board: plain, a muted green, with a wooden frame and a chalk ledge
    L.add(12, "#8A6E5C", rect(196, 80, 248, 136))
    L.add(12.1, "#5E7B6C", rect(202, 86, 236, 124))
    L.light(12.2, poly([(214, 86), (260, 86), (230, 210), (202, 210), (202, 150)]), .25)
    L.add(12.3, "#9C7F66", rect(196, 214, 248, 5))
    L.add(12.4, "#F4EEE2", rect(230, 210, 12, 4) + rect(256, 210, 8, 4))
    # a notice board with plain coloured cards
    L.add(12, "#C9A27A", rect(500, 96, 110, 80))
    for i, c in enumerate(("#F2D489", "#E3A29B", "#A9C8DE", "#B8D4A8", "#F4EEE2")):
        L.add(12.2, c, rect(510 + (i % 3) * 32, 104 + (i // 3) * 36, 26, 28))
    L.shade(12.3, rect(610, 98, 3, 80) + rect(502, 176, 110, 3), .2)
    L.add(13, "#7A6656", ell(320, 52, 13))
    L.add(13.1, "#F4EEE2", ell(320, 52, 10))
    L.line(13.2, "#5E4A44", 1.2, "M320 52v-6M320 52h4")


def student_desk(L, x, z=30, c="#C9A27A"):
    L.add(z, c, rect(x - 34, 254, 68, 6))
    L.add(z + .1, "#8E8A80", rect(x - 30, 260, 4, 40) + rect(x + 26, 260, 4, 40))
    L.shade(z + .2, rect(x - 34, 260, 68, 3), .2)
    L.add(z + .3, "#A9C8DE", rect(x - 18, 250, 22, 4))
    floor_shadow(L, x - 34, 68, 6, op=.12)


def classroom_mid(L):
    rng = rnd("class-mid")
    floor(L)
    room_light(L, 2, 20, 70, 100, 140, 90)
    L.add(20, "#A07E62", rect(470, 236, 110, 8))
    L.add(20.1, "#8A6E5C", rect(474, 244, 102, 56))
    L.shade(20.2, rect(554, 244, 22, 56), .2)
    L.add(20.3, "#F2E9D8", rect(490, 228, 30, 8))
    L.add(20.3, "#D9584A", ell(552, 230, 5))
    floor_shadow(L, 470, 110, 10)
    student_desk(L, 60)
    student_desk(L, 160)
    for x in (200, 440):
        ceiling_lamp(L, x, 26, r=18, col="#E9E3D6")
    night_veil(L, 80, .08)


def classroom_near(L):
    rng = rnd("class-near")
    for x in (40, 600):
        L.add(30, "#C9A27A", rect(x - 46, 296, 92, 8))
        L.add(30.1, "#8E8A80", rect(x - 40, 304, 5, 52) + rect(x + 35, 304, 5, 52))
        L.shade(30.2, rect(x - 46, 304, 92, 3), .2)
        L.add(30.3, "#E3A29B" if x < 100 else "#B8D4A8", rect(x - 20, 290, 30, 6))
    potted(L, rng, 130, 356, .6, kind="succulent", pot="#B9795B")


# ---------------------------------------------------------------- hospital ward
def ward_far(L):
    rng = rnd("ward-far")
    room(L, "#DCE8E4", lightx=320, floor_col="#C9CFCC", skirting="#A9B8B4")
    window_view(L, 250, 70, 140, 120, 10, "ward", cols=2, frame="#F1F4F2")
    L.line(10.9, "#C9D2CE", 1.2, "".join(hline(250, y, 140) for y in range(76, 120, 6)), .5)
    # a wall rail for oxygen and lights above each bed
    for x in (40, 450):
        L.add(12, "#C9D2CE", rect(x, 150, 150, 14))
        L.add(12.1, "#8FA5B2", rect(x + 20, 153, 10, 8) + rect(x + 120, 153, 10, 8))
        L.add(12.1, "#7FA39A", rect(x + 60, 153, 18, 8))
        L.light(12.2, rect(x, 150, 150, 2), .5)
    L.line(13, "#9AA0A2", 2, hline(20, 60, 200) + hline(420, 60, 200), .9)


def bed_ward(L, x, w=170, z=30):
    L.add(z, "#B9C2C4", rect(x, 200, 8, 100) + rect(x + w - 8, 226, 8, 74))
    L.add(z + .1, "#F1F4F2", rect(x + 6, 236, w - 12, 20))
    L.add(z + .2, "#A9C8DE", rect(x + 40, 232, w - 46, 30))
    L.shade(z + .3, rect(x + 40, 256, w - 46, 6), .18)
    L.light(z + .3, rect(x + 42, 233, w - 50, 3), .5)
    L.add(z + .3, "#FFFFFF", ell(x + 26, 230, 18, 8))
    L.add(z + .4, "#8E9496", rect(x + 8, 262, w - 16, 5) + rect(x + 14, 267, 4, 26) + rect(x + w - 18, 267, 4, 26))
    L.add(z + .5, "#4A4650", ell(x + 16, 296, 4) + ell(x + w - 16, 296, 4))
    floor_shadow(L, x, w, 12)


def ward_mid(L):
    rng = rnd("ward-mid")
    floor(L, "#D3D9D6", "#B9C2BF", boards=False)
    L.line(1, "#9FA8A5", .8, "".join(seg(xb, 300, 320 + (xb - 320) * 1.8, 360) for xb in range(-160, 820, 52)) + hline(0, 320, 640) + hline(0, 342, 640), .35)
    room_light(L, 2, 250, 70, 140, 120, 90)
    # curtain rails and half drawn curtains at both sides
    L.line(20, "#9AA0A2", 2, hline(0, 64, 230) + hline(410, 64, 230))
    for x0, x1 in ((0, 30), (610, 640)):
        L.add(20.1, "#A9C8C0", rect(x0, 66, x1 - x0, 210))
    L.shade(20.2, rect(10, 66, 4, 210) + rect(620, 66, 4, 210), .15)
    bed_ward(L, 34)
    bed_ward(L, 436)
    # IV stand and a bedside cabinet
    L.add(40, "#9AA0A2", rect(226, 150, 3, 150) + rect(216, 296, 23, 3) + rect(218, 150, 19, 2))
    L.add(40.1, "#E8F1F4", rect(220, 154, 10, 16), .85)
    box(L, 386, 246, 40, 54, "#E2E4E0", 32)
    L.add(32.2, "#9AA0A2", rect(392, 262, 28, 2))
    potted(L, rng, 406, 242, .3, kind="succulent", pot="#A9C8DE")
    for x in (120, 520):
        ceiling_lamp(L, x, 24, r=16, col="#E9EEEC")
    night_veil(L, 80, .08)


def ward_near(L):
    rng = rnd("ward-near")
    L.add(30, "#7FA39A", rect(560, 290, 60, 10) + rect(600, 240, 12, 52))
    L.add(30.1, "#5E6A78", rect(566, 300, 4, 56) + rect(610, 300, 4, 56))
    L.shade(30.2, rect(560, 296, 60, 4), .2)
    potted(L, rng, 36, 356, .9, kind="leafy", pot="#D2C7B0")


SETS = [
    spec("home-living-room", "Home living room", "home",
         ["living-room", "home", "sofa", "tv", "house", "indoor", "family", "interior"], living_far, living_mid, living_near),
    spec("home-kitchen", "Home kitchen", "home",
         ["kitchen", "home", "cooking", "counter", "stove", "fridge", "house", "interior"], kitchen_far, kitchen_mid, kitchen_near),
    spec("bedroom", "Bedroom", "home",
         ["bedroom", "bed", "sleep", "home", "wardrobe", "house", "interior", "night"], bedroom_far, bedroom_mid, bedroom_near),
    spec("office", "Office", "work",
         ["office", "desk", "work", "computer", "workplace", "indoor", "business", "interior"], office_far, office_mid, office_near),
    spec("classroom", "Classroom", "work",
         ["classroom", "school", "blackboard", "desk", "student", "teacher", "indoor", "education"], classroom_far, classroom_mid, classroom_near),
    spec("hospital-ward", "Hospital ward", "work",
         ["hospital", "ward", "clinic", "bed", "health", "patient", "nurse", "indoor", "medical"], ward_far, ward_mid, ward_near),
]
