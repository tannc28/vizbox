# VizBox object pack style guide

Every item in a VizBox object pack (for example `assets/packs/everyday/*.json`) follows these rules, so that a
hundred objects look like one family with the film characters of `vz-motion` (Fluent Emoji Flat people), in every
engine (`vz-motion` on canvas, `vz-scene` and `vz-iso` in SVG).

The house style is **Microsoft Fluent Emoji, Flat**: rounded shapes, flat fills, no outlines. Where Fluent has the
object, the item is the Fluent Flat drawing placed into the item box; where it does not, the item is drawn here in
exactly the same manner.

## Canvas

- `viewBox="0 0 64 64"`, no `width`/`height` attributes on the root `<svg>`.
- **Side view**, chunky and friendly, as Fluent draws it.
- The object **stands on the ground line at y = 60**: its lowest point touches y = 60 (feet, wheels, base).
  Floating things (cloud, lantern, sign) use `"anchor": "center"` and are centred on (32, 32).
- Keep a 2-unit margin: nothing outside x 2..62, y 2..62, states included.
- Draw the object as large as the box allows (its longest side about 44–60 units). Its size next to a person comes
  from `"scale"` (0.1–2.5): the box side is `scale` times a person's height times 64/56. Keep real-world sizes
  believable next to a film character: a plastic stool seat at about a quarter of a person, a motorbike about
  0.7–0.8 of a person long, a car door window at head height of a seated driver.

## Fill and colour

- **No outlines.** Never `stroke="var(--vz-ink)"` (the build rejects it). A stroke is allowed only when the stroke
  *is* the object: a handle, a wire, a lamp arm, a steam wisp, round caps (`stroke-linecap="round"`).
- Flat fills in fixed Fluent Flat hues (`#rrggbb`), the same in every theme. Each colour gets **at most one darker
  shade** for the underside, a band or the far side. No gradients are needed for objects (`url(#id)` exists for the
  painted sets).

| Family | Base | Darker shade | Use |
|---|---|---|---|
| Red | `#F8312F` | `#CA0B4A` | red parts, boxes, lanterns |
| Pink | `#F92F60` | `#CA0B4A` | plastic, scooters |
| Yellow | `#FCD53F` | `#FFB02E` | gold, lights, taxi |
| Orange | `#FF822D` | `#FF6723` | fruit, cones |
| Green | `#86D72F` | `#44911B` | leaves, plants (`#00D26A` for an OK light) |
| Blue | `#00A6ED` | `#0084CE` | water, plastic, screens on (`#26C9FC`, `#83CBFF` lighter) |
| Royal | `#3F5FFF` | `#1345B7` | cushions |
| Grey | `#9B9B9B` | `#636363` | steel, posts (`#D3D3D3`, `#BEBEBE` lighter) |
| White goods | `#E1D8EC` | `#B4ACBC` | fridge, washer, plastic bodies (`#F3EEF8` lightest) |
| Purple | `#635994` | `#533566` | machines, housings |
| Ink | `#433B6B` | `#321B41` | tyres, screens off, handles |
| Wood | `#A56953` | `#7D4533` | furniture |
| Straw | `#F3AD61` | `#D3883E` | baskets, hats, bread |
| Rose | `#FF8687` | `#FF5E59` | piggy bank (`#FBB8AB` snout) |

- Avoid pure black (`#1C1C1C`) on large parts: it disappears on dark themes. Use `#433B6B` instead.
- No filters, no text, no `<image>`, no `<style>`, no `<script>`, no external references. Allowed elements:
  `svg g path rect circle ellipse line polyline polygon` (plus `defs` and gradients). At most 60 elements and 12 KB
  per item, all states included.
- Recognisable at 32 px.

## Placing a Fluent Flat drawing

1. Use the **Flat** style only (never Color, 3D or High Contrast). Pin the file in `vendor/manifest.json` under the
   `fluent-emoji` entry (`objects/<file>.svg`) and fetch it with `python3 bin/vendor-fetch.py --pin`. Read it first:
   reject a file with `script`, `image`, `href` or `style`.
2. Fluent draws in a 32x32 box. Copy its `path`/`circle`/`rect` elements into one
   `<g transform="translate(tx ty) scale(s)">`: `s` is about 1.7–2.1, `tx` centres it on x = 32 and `ty` puts its
   lowest point on y = 60 (or its centre on y = 32 for `"anchor": "center"`). Measure the bounding box in a browser
   (`getBBox`), not by eye.
3. **Vehicles and seats face right** (front at the right). Mirror a drawing that faces left with `scale(-s s)` and a
   matching `tx`.
4. Remove parts that make no sense for the item (a dollar sign, a lamp beside a couch, a character on an envelope)
   and recolour a part only to make a state or a variant (a taxi from the car, a screen that is off).
5. Round path numbers to two decimals to keep the item small.

Fluent-derived items are MIT licensed (Copyright (c) Microsoft Corporation, `microsoft/fluentui-emoji`) and credited
in `THIRD_PARTY_LICENSES.md`.

## Drawing a missing item

When Fluent has no such object (plastic stool, phin coffee filter, cyclo, family altar, toll booth…), draw it in the
same manner:

- Rounded rectangles and soft curves (`rx` 1.5–6), chunky proportions, 2–3 tones: a base, its one darker shade, and
  one accent colour from the table above.
- The darker shade sits under the object (a bottom band, the far legs, the inside of a pot), never as a rim around it.
- Small details (knobs, LEDs, keys) are simple circles and rounded rectangles in the ink or light tones.
- Few shapes: roughly 5–30 elements.

## States

Items that have an obvious second look carry `"states"`: a map from a short lowercase state name to a full
alternative `<svg>` with the same viewBox. Common names: `on`, `off` (when the default is on), `open`, `ringing`,
`full`, `empty`, `moving`, `busy`, `charging`, `lit`, `raining`, `green`. The default (`svg`) is the resting look.

A state is the default drawing plus small flat **overlays**, or with one part recoloured:

- steam: short wavy round strokes in `#B4ACBC` above the object;
- light: one or two discs of `#FFF478` at opacity 0.35–0.6 behind the lamp, or a beam polygon at opacity 0.4;
- ringing / sound: short arcs as round strokes (2.4 units wide) in `#00A6ED`;
- moving: three short horizontal round strokes in `#B4ACBC` behind the vehicle (at the left);
- screens: `#321B41` when off, the Fluent screen blue when on; LEDs `#9B9B9B` off, `#00D26A` or `#F8312F` on;
- open / full: the lid or door moved aside and the contents drawn inside in the palette colours.

## Rigs

Items people use (vehicles, seats, machines) carry an optional `"rig"`: the points where a person touches the
object, in the item's own 64x64 coordinates (x right, y down, the same box as the SVG). `vz-motion` pins a rider's or
sitter's hip, hands and feet to these points (`lan mount bike`, `lan sit -> stool`, `drive bike -> 200`) and aims
gestures at `touch`. Draw the item facing **right** (front at the right); the engine mirrors the rig when it turns.

| Key | Value | Meaning |
|---|---|---|
| `seat` | `[x, y]` | Hip point of the rider or sitter: on top of the saddle or cushion, slightly behind its middle |
| `passenger` | `[x, y]` | A second seat (cyclo front seat, motorbike pillion); passengers rest their hands on their lap |
| `grip` | `[x, y]` | Where the hands hold on: handlebar end, steering wheel |
| `feet` | `[x, y]` | Footrest or floor point; with `pedal`, the crank centre |
| `pedal` | `true` | The feet circle the `feet` point as the item moves (bicycle, cyclo) |
| `occlude` | `true` or `y` | The body is drawn in front of the rider below the window: cut at `y` (the bottom of the window), or at the grip with `true` (car, taxi, bus) |
| `wheels` | `[[x, y, r], ...]` | Up to 4 wheel centres and tyre radii; their spokes spin while the item moves |
| `touch` | `[x, y]` | Where point / reach / grab / place / type aim (a keypad, a desk top) |

- Numbers are within `0..64`; unknown keys are an error. `grip`, `feet`, `pedal`, `passenger` and `occlude` need a
  `seat`; `pedal` needs `feet`. `bin/build-packs.py` checks all of this.
- A seat with `feet` is directional (a chair faces its feet); a seat alone (stool, sofa, bed) keeps the sitter's facing.
- Read the points off a grid drawn over the placed SVG, then check by rendering a ride or a sit in `vz-motion`: the
  rider's hip sits on the seat, hands on the grip, feet on the pegs or pedals; a sitter's thighs rest on the cushion.
  `scale` multiplies the box, not the person, so changing it moves every rig point relative to the body.

```json
"rig": { "seat": [31, 28], "passenger": [20, 28], "grip": [40, 20], "feet": [34, 46], "wheels": [[13, 53, 7], [51, 53, 7]] }
```

## Item JSON

```json
{
  "id": "rice-cooker",
  "label": "Rice cooker",
  "category": "kitchen",
  "tags": ["rice", "cooker", "kitchen", "vietnam", "appliance"],
  "scale": 0.41,
  "anchor": "bottom",
  "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\">…</svg>",
  "states": { "on": "<svg …>…</svg>" },
  "rig": { "touch": [32, 22] }
}
```

- `id`: lowercase ASCII English, hyphen-joined, unique across the whole pack.
- `label`: short English display name. `tags`: English search words and synonyms (include the regional
  word in ASCII when it is the common name, e.g. `"banh-mi"`, `"pho"`, `"cyclo"`).
- No brands, logos or trademarks. No religious or political symbols beyond everyday festival objects.
