#!/usr/bin/env python3
"""Generate the fragments of the "sets" pack: assets/packs/sets/*.json (see assets/packs/SETS-STYLE.md).

    python3 assets/packs/sets/gen/gen_sets.py      # rewrite the fragments, then run bin/build-packs.py sets

Every set is painted once with day colours; lib.Layer resolves the same geometry to day, dusk and night.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib import MODES, Layer  # noqa: E402
from streets import SETS as STREETS  # noqa: E402
from indoors import SETS as INDOORS  # noqa: E402
from outdoors import SETS as OUTDOORS  # noqa: E402
from places import SETS as PLACES  # noqa: E402

OUT = Path(__file__).resolve().parent.parent
GROUPS = {"streets": STREETS, "indoors": INDOORS, "outdoors": OUTDOORS, "places": PLACES}


def prefix(sid, m, layer):
    """Gradient ids are unique per set, state and layer, so layers can share one page."""
    return "".join(w[0] for w in sid.split("-")) + m[0] + layer[0]


def build(spec):
    states = {}
    for m in MODES:
        states[m] = {}
        for layer in ("far", "mid", "near"):
            L = Layer(m, prefix(spec["id"], m, layer))
            spec[layer](L)
            states[m][layer] = L.svg()
    return {"id": spec["id"], "label": spec["label"], "category": spec["category"], "tags": spec["tags"], "kind": "set",
            "layers": states["day"], "states": {"dusk": states["dusk"], "night": states["night"]}, "ground": 300}


def main():
    only = set(sys.argv[1:])
    for group, specs in GROUPS.items():
        path = OUT / f"{group}.json"
        old = {it["id"]: it for it in json.loads(path.read_text())["items"]} if path.exists() else {}
        items = [build(s) if not only or s["id"] in only else old.get(s["id"]) or build(s) for s in specs]
        path.write_text(json.dumps({"group": group, "items": items}, ensure_ascii=True, indent=1) + "\n", encoding="utf-8")
        for it in items:
            kb = len(json.dumps(it, separators=(",", ":")).encode()) / 1024
            print(f"{it['id']:28s} {kb:5.1f} KB")


if __name__ == "__main__":
    main()
