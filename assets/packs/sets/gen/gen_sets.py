#!/usr/bin/env python3
"""Generate the fragments of the "sets" pack: assets/packs/sets/*.json (see assets/packs/SETS-STYLE.md).

    python3 assets/packs/sets/gen/gen_sets.py      # rewrite the fragments, then run bin/build-packs.py

Every set is drawn once with colour roles; the same geometry is resolved to day, dusk and night (lib.py).
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib import *  # noqa: E402,F401,F403
from scenes_a import SETS_A  # noqa: E402
from scenes_b import SETS_B  # noqa: E402

OUT = Path(__file__).resolve().parent.parent
GROUPS = {
    "streets": ["hanoi-old-quarter-street", "saigon-street", "wet-market", "street-food-corner", "tet-decorated-street"],
    "indoors": ["home-living-room", "home-kitchen", "bedroom", "office", "classroom", "hospital-ward"],
    "outdoors": ["park", "countryside-rice-fields", "beach", "snowy-street"],
    "places": ["airport-terminal", "train-station", "temple-courtyard-generic", "city-skyline-world"],
}


def build(spec):
    layers = {}
    for m in MODES:
        layers[m] = {k: spec[k](m).svg() for k in ("far", "mid", "near")}
    item = {"id": spec["id"], "label": spec["label"], "category": spec["category"], "tags": spec["tags"], "kind": "set",
            "layers": layers["day"], "states": {"dusk": layers["dusk"], "night": layers["night"]}, "ground": 300}
    return item


def main():
    allspecs = {s["id"]: s for s in SETS_A + SETS_B}
    for group, ids in GROUPS.items():
        items = [build(allspecs[i]) for i in ids if i in allspecs]
        (OUT / f"{group}.json").write_text(json.dumps({"group": group, "items": items}, ensure_ascii=True, indent=1) + "\n", encoding="utf-8")
        for it in items:
            kb = len(json.dumps(it, separators=(",", ":")).encode()) / 1024
            print(f"{it['id']:28s} {kb:5.1f} KB")
    missing = [i for ids in GROUPS.values() for i in ids if i not in allspecs]
    if missing:
        print("not written yet:", ", ".join(missing))


if __name__ == "__main__":
    main()
