#!/usr/bin/env python3
"""Build the built-in VizBox object packs from their fragments, and validate every item against
assets/packs/STYLE.md.

    python3 bin/build-packs.py               # build every pack (assets/packs/<pack>/*.json -> assets/packs/<pack>.json + .js)
    python3 bin/build-packs.py --check       # fail if a built file is missing or out of date (CI)
    python3 bin/build-packs.py --keep-going  # write the valid items even when some items fail (still exits 1)
    python3 bin/build-packs.py everyday      # only that pack
    python3 bin/build-packs.py sets          # the "sets" pack: wide layered background scenes (assets/packs/SETS-STYLE.md)

A fragment is {"group": "...", "items": [{id, label, category, tags, scale, anchor, svg, states, rig}]}.
"rig" (optional) marks where a person uses the item, in its 64x64 coordinates (see STYLE.md "Rigs").
"sets" items are {id, label, category, tags, kind: "set", layers: {far, mid, near}, states: {dusk: {far, mid, near}, ...}, ground}
with 640x360 layers (see SETS-STYLE.md); the other rules below apply to them with that viewBox and the --vz-set-* colours.
The build merges all fragments of a pack, sorts items by category then id, and writes two files:
  assets/packs/<pack>.json   fetched by VZ.assets on first use of pack:<pack>/<id> (http, https, CDN)
  assets/packs/<pack>.js     the same data as a script, loaded instead when the page is opened from file://
Zero dependencies: Python 3.9+ standard library only.
"""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PACKS = Path(os.environ.get("VZ_PACKS_DIR") or ROOT / "assets" / "packs")  # override for tests
LICENSE = "Apache-2.0"
SOURCE = "https://github.com/tannc28/vizbox"

SVG_NS = "http://www.w3.org/2000/svg"
ALLOWED_TAGS = {"svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
                "defs", "linearGradient", "radialGradient", "stop"}   # gradients: soft light in painted sets
PALETTE = {
    "red": "#f87171", "orange": "#fb923c", "yellow": "#fcd34d", "green": "#4ade80", "teal": "#2dd4bf",
    "blue": "#60a5fa", "purple": "#a78bfa", "pink": "#f9a8d4", "brown": "#b45309", "wood": "#e7c9a0",
    "cream": "#fef3c7", "skin": "#f5c9a0", "metal": "#cbd5e1", "dark": "#334155", "glass": "#e0f2fe",
}
ALLOWED_COLORS = {f"var(--vz-pack-{k}, {v})" for k, v in PALETTE.items()} | {"var(--vz-surface)", "none", "white", "black"}
# The film house style (STYLE.md): flat fills in fixed colours (Fluent Emoji Flat hues), no ink outlines.
HEX_COLOR = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")
LOCAL_URL = re.compile(r"^url\(#[A-Za-z][\w-]*\)$")   # a gradient defined in the same svg
COLOR_ATTRS = {"fill", "stroke", "stop-color"}
FORBIDDEN_ATTRS = {"style", "class", "href", "src", "filter", "mask", "clip-path", "marker-start", "marker-mid", "marker-end"}
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
STATE_RE = re.compile(r"^[a-z][a-z0-9-]*$")
ASCII_PRINTABLE = re.compile(r"^[\x20-\x7e]*$")
SCALE_MIN, SCALE_MAX = 0.1, 2.5
ITEM_BUDGET = 12 * 1024      # bytes per item, default svg plus every state svg
PACK_BUDGET = 1400 * 1024    # bytes per built pack JSON
BUILTIN_PACKS = ["everyday", "sets"]  # always built, even before any fragment exists
SET_COLORS = {   # --vz-set-* tokens of tokens/core.css, with the exact fallbacks written in every set layer
    "sky-day": "#cfe6f3", "sky-dusk": "#f2cfae", "sky-night": "#56668f",
    "haze-day": "#b5d0e2", "haze-dusk": "#e2b79c", "haze-night": "#4a5983",
    "dusk-1": "#f1d8c4", "dusk-2": "#e1bca3", "dusk-3": "#bf9489",
    "night-1": "#7e8db3", "night-2": "#6c7ba3", "night-3": "#5a6a93",
    "ground": "#dcd3c3", "ground-dusk": "#d2b8a2", "ground-night": "#5e6c95", "ground-line": "#bdb19c",
    "leaf": "#8fc9a0", "leaf-dusk": "#a3b894", "water": "#a6d0ea", "water-dusk": "#e6b9a8", "water-night": "#62729c",
    "window-lit": "#fde68a", "snow": "#f6f8fb", "snow-dusk": "#f3e0da", "snow-night": "#b4bfdb",
}
SET_ALLOWED_COLORS = ALLOWED_COLORS | {f"var(--vz-set-{k}, {v})" for k, v in SET_COLORS.items()}
SET_VIEWBOX = "0 0 640 360"
SET_LAYERS = ("far", "mid", "near")
SET_KEYS = {"id", "label", "category", "tags", "kind", "layers", "states", "ground"}
SET_GROUND = (260, 330)
SET_ELEMENTS = 220           # elements per layer svg
SET_SOFT_BUDGET = 48 * 1024  # bytes per set (all layers of every state): above this the build reports a warning
SET_BUDGET = 64 * 1024       # hard limit
OPACITY_ATTRS = {"opacity", "fill-opacity", "stroke-opacity", "stop-opacity"}
ITEM_KEYS = {"id", "label", "category", "tags", "scale", "anchor", "svg", "states", "rig"}
RIG_POINTS = ("seat", "grip", "feet", "passenger", "touch")   # [x, y] in the item's 64x64 box
RIG_KEYS = set(RIG_POINTS) | {"pedal", "occlude", "wheels"}
RIG_NEEDS_SEAT = ("grip", "feet", "pedal", "passenger", "occlude")


def rel(path):
    try:
        return path.relative_to(ROOT)
    except ValueError:
        return path


def local(tag):
    return tag.split("}", 1)[1] if "}" in tag else tag


def check_svg(markup, where, viewbox="0 0 64 64", colors=None, max_elements=60):
    """Return a list of problems with one SVG string."""
    colors = ALLOWED_COLORS if colors is None else colors
    errs = []
    if not isinstance(markup, str) or not markup.strip():
        return [f"{where}: missing svg string"]
    low = markup.lower()
    for bad in ("<!doctype", "<!entity", "<?xml", "<![cdata["):
        if bad in low:
            errs.append(f"{where}: contains {bad.upper()} (not allowed)")
    try:
        root = ET.fromstring(markup)
    except ET.ParseError as e:
        return errs + [f"{where}: not well-formed XML ({e})"]
    if local(root.tag) != "svg":
        errs.append(f"{where}: root element must be <svg>, got <{local(root.tag)}>")
    if root.get("viewBox") != viewbox:
        errs.append(f'{where}: root viewBox must be "{viewbox}", got "{root.get("viewBox")}"')
    for a in ("width", "height"):
        if root.get(a) is not None:
            errs.append(f"{where}: root <svg> must not set {a}")
    count = 0
    for el in root.iter():
        count += 1
        tag = local(el.tag)
        ns = el.tag[1:].split("}", 1)[0] if el.tag.startswith("{") else ""
        if ns and ns != SVG_NS:
            errs.append(f"{where}: element <{tag}> is in a foreign namespace {ns}")
        if tag not in ALLOWED_TAGS:
            errs.append(f"{where}: element <{tag}> is not allowed (use {', '.join(sorted(ALLOWED_TAGS))})")
        if (el.text or "").strip() or (el.tail or "").strip():
            errs.append(f"{where}: <{tag}> carries text content (text is not allowed)")
        for raw_name, value in el.attrib.items():
            name = local(raw_name)
            lname = name.lower()
            if lname.startswith("on"):
                errs.append(f"{where}: <{tag}> has an event handler {name}")
            elif lname in FORBIDDEN_ATTRS or "href" in lname:
                errs.append(f"{where}: <{tag}> attribute {name} is not allowed")
            if re.search(r"url\s*\(|https?:|javascript:|data:", value, re.I) and not (lname in COLOR_ATTRS and LOCAL_URL.match(value.strip())):
                errs.append(f"{where}: <{tag}> {name} has an external reference: {value[:60]}")
            if lname in OPACITY_ATTRS:
                try:
                    ok = 0 <= float(value) <= 1
                except ValueError:
                    ok = False
                if not ok:
                    errs.append(f"{where}: <{tag}> {name}=\"{value}\" must be a number in 0..1")
            v = value.strip()
            if lname in COLOR_ATTRS and v not in colors and not HEX_COLOR.match(v) and not LOCAL_URL.match(v):
                errs.append(f'{where}: <{tag}> {name}="{value}" is not a pack color '
                            f"(use #rrggbb, a gradient url(#id), var(--vz-pack-<name>, <fallback>) as in STYLE.md, or none; no var(--vz-ink) outlines)")
            elif lname not in COLOR_ATTRS and "var(" in value:
                errs.append(f"{where}: <{tag}> {name} uses var() outside fill/stroke")
    if count > max_elements:
        errs.append(f"{where}: {count} elements (keep it under {max_elements})")
    return errs


def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check_rig(rig, where):
    """Return a list of problems with one item's "rig" object (STYLE.md "Rigs")."""
    if not isinstance(rig, dict) or not rig:
        return [f"{where}: rig must be a non-empty object such as {{\"seat\": [24, 31], \"grip\": [44, 23]}}"]
    errs = []
    extra = set(rig) - RIG_KEYS
    if extra:
        errs.append(f"{where}: unknown rig key(s) {', '.join(sorted(extra))} (known: {', '.join(sorted(RIG_KEYS))})")
    for k in RIG_POINTS:
        if k in rig:
            v = rig[k]
            if not (isinstance(v, list) and len(v) == 2 and all(is_num(n) and 0 <= n <= 64 for n in v)):
                errs.append(f"{where}: rig {k} must be [x, y] with numbers in 0..64, got {v!r}")
    if "pedal" in rig and rig["pedal"] is not True:
        errs.append(f"{where}: rig pedal must be true (or left out), got {rig['pedal']!r}")
    if "occlude" in rig:
        v = rig["occlude"]
        if v is not True and not (is_num(v) and 0 <= v <= 64):
            errs.append(f"{where}: rig occlude must be true or a cut height y in 0..64, got {v!r}")
    if "wheels" in rig:
        v = rig["wheels"]
        ok = isinstance(v, list) and 0 < len(v) <= 4 and all(
            isinstance(w, list) and len(w) == 3 and all(is_num(n) for n in w)
            and 0 <= w[0] <= 64 and 0 <= w[1] <= 64 and 1 <= w[2] <= 32 for w in v)
        if not ok:
            errs.append(f"{where}: rig wheels must be a list of 1..4 [x, y, r] (x, y in 0..64, r in 1..32), got {v!r}")
    if any(k in rig for k in RIG_NEEDS_SEAT) and "seat" not in rig:
        errs.append(f"{where}: rig with {', '.join(k for k in RIG_NEEDS_SEAT if k in rig)} needs a seat [x, y]")
    if rig.get("pedal") is True and "feet" not in rig:
        errs.append(f"{where}: rig pedal needs feet [x, y] (the crank centre)")
    return errs


def check_item(it, where):
    errs = []
    if not isinstance(it, dict):
        return [f"{where}: item is not an object"]
    extra = set(it) - ITEM_KEYS
    if extra:
        errs.append(f"{where}: unknown field(s) {', '.join(sorted(extra))}")
    iid = it.get("id")
    if not isinstance(iid, str) or not ID_RE.match(iid):
        errs.append(f'{where}: id "{iid}" must be lowercase ASCII words joined by "-"')
    label = it.get("label")
    if not isinstance(label, str) or not label.strip() or not ASCII_PRINTABLE.match(label):
        errs.append(f"{where}: label must be a non-empty English ASCII string")
    cat = it.get("category")
    if not isinstance(cat, str) or not ID_RE.match(cat):
        errs.append(f'{where}: category "{cat}" must be lowercase ASCII')
    tags = it.get("tags")
    if not isinstance(tags, list) or not tags:
        errs.append(f"{where}: tags must be a non-empty list of English search words")
    else:
        for t in tags:
            if not isinstance(t, str) or not t.strip() or not ASCII_PRINTABLE.match(t) or t != t.lower():
                errs.append(f'{where}: tag "{t}" must be lowercase ASCII')
    if "scale" in it:
        s = it["scale"]
        if isinstance(s, bool) or not isinstance(s, (int, float)) or not (SCALE_MIN <= s <= SCALE_MAX):
            errs.append(f"{where}: scale {s!r} must be a number in {SCALE_MIN}..{SCALE_MAX}")
    if it.get("anchor", "bottom") not in ("bottom", "center"):
        errs.append(f'{where}: anchor must be "bottom" or "center", got "{it.get("anchor")}"')
    if "rig" in it:
        errs += check_rig(it["rig"], where)
    errs += check_svg(it.get("svg"), f"{where} svg")
    states = it.get("states")
    if states is not None:
        if not isinstance(states, dict) or not states:
            errs.append(f"{where}: states must be a non-empty object {{name: svg}}")
        else:
            for name, svg in states.items():
                if not STATE_RE.match(str(name)):
                    errs.append(f'{where}: state name "{name}" must be a short lowercase word')
                errs += check_svg(svg, f"{where} state {name}")
    size = len(json.dumps(it, ensure_ascii=False).encode("utf-8"))
    if size > ITEM_BUDGET:
        errs.append(f"{where}: {size / 1024:.1f} KB is over the {ITEM_BUDGET // 1024} KB item budget (fewer shapes, shorter paths)")
    return errs


def check_set(it, where):
    """Return a list of problems with one "sets" item (SETS-STYLE.md)."""
    errs = []
    if not isinstance(it, dict):
        return [f"{where}: item is not an object"]
    extra = set(it) - SET_KEYS
    if extra:
        errs.append(f"{where}: unknown field(s) {', '.join(sorted(extra))}")
    if it.get("kind") != "set":
        errs.append(f'{where}: kind must be "set", got {it.get("kind")!r}')
    iid = it.get("id")
    if not isinstance(iid, str) or not ID_RE.match(iid):
        errs.append(f'{where}: id "{iid}" must be lowercase ASCII words joined by "-"')
    label = it.get("label")
    if not isinstance(label, str) or not label.strip() or not ASCII_PRINTABLE.match(label):
        errs.append(f"{where}: label must be a non-empty English ASCII string")
    cat = it.get("category")
    if not isinstance(cat, str) or not ID_RE.match(cat):
        errs.append(f'{where}: category "{cat}" must be lowercase ASCII')
    tags = it.get("tags")
    if not isinstance(tags, list) or not tags or any(not isinstance(t, str) or not t.strip() or not ASCII_PRINTABLE.match(t) or t != t.lower() for t in tags):
        errs.append(f"{where}: tags must be a non-empty list of lowercase ASCII search words")
    g = it.get("ground")
    if not is_num(g) or not (SET_GROUND[0] <= g <= SET_GROUND[1]):
        errs.append(f"{where}: ground {g!r} must be a number in {SET_GROUND[0]}..{SET_GROUND[1]} (the characters' ground line, y of the 640x360 canvas)")

    def layer_group(group, name):
        bad = []
        if not isinstance(group, dict):
            return [f"{where}: {name} must be an object {{far, mid, near}}"]
        miss = [k for k in SET_LAYERS if k not in group]
        more = sorted(set(group) - set(SET_LAYERS))
        if miss:
            bad.append(f"{where}: {name} is missing layer(s) {', '.join(miss)}")
        if more:
            bad.append(f"{where}: {name} has unknown layer(s) {', '.join(more)} (use far, mid, near)")
        for k in SET_LAYERS:
            if k in group:
                bad += check_svg(group[k], f"{where} {name} {k}", SET_VIEWBOX, SET_ALLOWED_COLORS, SET_ELEMENTS)
        return bad

    errs += layer_group(it.get("layers"), "layers")
    states = it.get("states")
    if not isinstance(states, dict) or not states:
        errs.append(f"{where}: states must be an object {{dusk: {{far, mid, near}}, night: {{...}}}}")
    else:
        for need in ("dusk", "night"):
            if need not in states:
                errs.append(f'{where}: states must include "{need}" (every set has day, dusk and night)')
        for name, grp in states.items():
            if not STATE_RE.match(str(name)):
                errs.append(f'{where}: state name "{name}" must be a short lowercase word')
            errs += layer_group(grp, f"state {name}")
    size = set_size(it)
    if size > SET_BUDGET:
        errs.append(f"{where}: {size / 1024:.1f} KB is over the {SET_BUDGET // 1024} KB set budget (fewer shapes, batch same-colour shapes into one path)")
    return errs


def set_size(it):
    return len(json.dumps(it, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))


def normalize_set(it):
    out = {k: it[k] for k in ("id", "label", "category", "tags", "kind") if k in it}
    out["ground"] = it["ground"]
    out["layers"] = {k: it["layers"][k] for k in SET_LAYERS}
    out["states"] = {n: {k: g[k] for k in SET_LAYERS} for n, g in it["states"].items()}
    return out


def normalize(it):
    out = {k: it[k] for k in ("id", "label", "category", "tags") if k in it}
    if "scale" in it:
        out["scale"] = it["scale"]
    out["anchor"] = it.get("anchor", "bottom")
    out["svg"] = it["svg"]
    if it.get("states"):
        out["states"] = it["states"]
    if it.get("rig"):
        out["rig"] = {k: it["rig"][k] for k in ("seat", "passenger", "grip", "feet", "pedal", "touch", "occlude", "wheels") if k in it["rig"]}
    return out


def collect(pack):
    """Read every fragment of one pack. Returns (items, errors)."""
    items, errs, seen = [], [], {}
    frag_dir = PACKS / pack
    for f in sorted(frag_dir.glob("*.json")):
        name = rel(f)
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
        except (ValueError, UnicodeDecodeError) as e:
            errs.append(f"{name}: not valid JSON ({e})")
            continue
        if not isinstance(data, dict) or not isinstance(data.get("items"), list):
            errs.append(f'{name}: a fragment must be {{"group": "...", "items": [...]}}')
            continue
        for i, it in enumerate(data["items"]):
            iid = it.get("id") if isinstance(it, dict) else None
            where = f"{name} item #{i + 1}" + (f' "{iid}"' if iid else "")
            bad = check_set(it, where) if pack == "sets" else check_item(it, where)
            if isinstance(iid, str):
                if iid in seen:
                    bad.append(f'{where}: duplicate id "{iid}" (first in {seen[iid]})')
                else:
                    seen[iid] = str(name)
            if bad:
                errs += bad
            else:
                items.append(normalize_set(it) if pack == "sets" else normalize(it))
    items.sort(key=lambda it: (it["category"], it["id"]))
    return items, errs


def render(pack, items):
    head = {"name": pack, "license": LICENSE, "source": SOURCE}
    body = ",\n".join(json.dumps(it, ensure_ascii=True, separators=(",", ":")) for it in items)
    text = json.dumps(head, ensure_ascii=True, separators=(",", ":"))[:-1]
    text += ',"items":[' + (f"\n{body}\n" if items else "") + "]}\n"
    noun = "set pack" if pack == "sets" else "object pack"
    js = (f"/* Built-in VizBox {noun} \"{pack}\" ({len(items)} items, {LICENSE}). Generated by bin/build-packs.py from "
          f"assets/packs/{pack}/*.json: do not edit.\n   Loaded by VZ.assets instead of {pack}.json when the page runs from file://. */\n"
          f"(window.VZ_PACKS = window.VZ_PACKS || {{}})[{json.dumps(pack)}] = {text.rstrip()};\n")
    return text, js


def pack_names(argv):
    names = [a for a in argv if not a.startswith("-")]
    return names or sorted(set(BUILTIN_PACKS) | {p.name for p in PACKS.iterdir() if p.is_dir()})


def main(argv):
    check = "--check" in argv
    keep = "--keep-going" in argv
    if not PACKS.is_dir():
        print(f"no {rel(PACKS)} folder")
        return 1
    failed = False
    for pack in pack_names(argv):
        if not (PACKS / pack).is_dir() and pack not in BUILTIN_PACKS:
            print(f"FAIL unknown pack {pack} (no assets/packs/{pack}/ folder)")
            failed = True
            continue
        items, errs = collect(pack)
        text, js = render(pack, items)
        size = len(text.encode("utf-8"))
        n_states = sum(len(it.get("states") or {}) for it in items)
        if pack == "sets":
            for it in items:
                kb = set_size(it)
                print(f"  {it['id']:28s} {kb / 1024:5.1f} KB" + (f"  (over the {SET_SOFT_BUDGET // 1024} KB aim)" if kb > SET_SOFT_BUDGET else ""))
        if size > PACK_BUDGET:
            errs.append(f"assets/packs/{pack}.json: {size / 1024:.1f} KB is over the {PACK_BUDGET // 1024} KB pack budget")
        for e in errs:
            print(f"FAIL {e}")
        cats = sorted({it["category"] for it in items})
        print(f"{pack}: {len(items)} items, {n_states} states, {len(cats)} categories, {size / 1024:.1f} KB"
              + (f", {len(errs)} error(s)" if errs else ""))
        if errs:
            failed = True
        out_json, out_js = PACKS / f"{pack}.json", PACKS / f"{pack}.js"
        if check:
            for path, want in ((out_json, text), (out_js, js)):
                have = path.read_text(encoding="utf-8") if path.exists() else None
                if have != want:
                    print(f"FAIL {rel(path)} is {'missing' if have is None else 'out of date'}: run python3 bin/build-packs.py")
                    failed = True
            continue
        if errs and not keep:
            print(f"  not written: fix the errors above (or pass --keep-going to write the {len(items)} valid items)")
            continue
        out_json.write_text(text, encoding="utf-8")
        out_js.write_text(js, encoding="utf-8")
        print(f"  wrote {rel(out_json)} and {rel(out_js)}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
