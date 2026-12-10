# VizBox set pack style guide

A **set** is a wide background scene that animated characters and objects stand in front of: a street, a kitchen, a
beach. Every set in the `sets` pack (`assets/packs/sets/*.json`) is painted in one **painterly flat** style, so that
nineteen scenes read as one family at every time of day: soft gradient skies, hazy distance, warm low light from the
upper left, aged surfaces with one shade side, detail at the edges and a calm centre. Objects follow `STYLE.md`; this
file is the contract for sets. `bin/build-packs.py` checks the structural rules below.

```
ref        pack:sets/hanoi-old-quarter-street    or the alias    set:hanoi-old-quarter-street
render     await VZ.assets.toImage('set:park', { state: 'night', layer: 'far', size: 1280 })
all three  const { far, mid, near, ground } = await VZ.assets.setLayers('set:park', 'dusk')
```

## Canvas

- `viewBox="0 0 640 360"` on every layer, no `width` / `height` on the root `<svg>`. 16:9.
- **Ground line at y = 300.** Characters and objects stand on it (the item's `ground` field says so). Below it
  (y 300..360) is the floor, pavement or sand the characters may walk a little on.
- **Sky above y ~ 200.** Roofs, hills and tall buildings may reach into it; the middle band (y 180..300) is where the
  action is.
- **Scale.** A standing person is about 110 units tall (head at y ~ 190), a door about 140, a table top at y ~ 250,
  a sofa seat at y ~ 255, a motorbike about 70 long. Draw the set so a 110-unit figure at y = 300 looks right.
- Keep the **middle of the scene calm**: x 180..460, y 150..300 is where characters talk and act. Put the detail at the
  edges (the framing tree, the potted plants, the lamp post, the busy shopfronts) and keep the centre in greyed,
  low-contrast, flat shapes with few small parts.

## Layers

A set is three full `<svg>` documents with the same viewBox, drawn back to front. An engine moves them at different
speeds to fake depth (`far` slowest). The characters are drawn **after all three**: the `near` layer only holds props
at the edges and still sits behind them.

| Layer | Holds | Notes |
|---|---|---|
| `far` | sky, sun / moon / stars, clouds, hazy skyline or hills, the far wall of a room, a window | Opaque: covers the whole canvas. Moves slowest |
| `mid` | the buildings, trees, walls, furniture and **the ground band** (y 300..360, with the ground line) | Transparent where nothing is drawn. The scene's main plane |
| `near` | foreground props at the left and right edges: lamp posts, plants, counters, baskets, stools, a branch | Transparent. Keeps clear of x 120..520 below y 150 |

- Layers shift sideways when an engine pans: scale a layer by about 1.06 around the centre (or shift it by at most 16
  units) so no bare edge shows. Draw sky and ground edge to edge.
- Everything fills a layer's own rectangle; nothing is drawn outside x 0..640, y 0..360 that matters to the picture.
- No people, no text, no letters or digits, no brands, no logos, no flags, no religious or political symbols. Signs,
  banners, boards and screens are plain coloured shapes; a clock has hands and no numerals.

## Times of day: states

Every set has the default look (`layers`, **day**) and two `states`, `dusk` and `night`. **Each state provides all
three layers** and shares the geometry of the day version, so an engine can cross-fade between times of day. A state
may add or drop light effects only (lit windows, lamp pools, stars, cast shadows); the shapes stay where they are.

| State | Sky (top to horizon) | What changes |
|---|---|---|
| day (default) | `#8DB1CB` `#C2D7DC` `#F0E6CA` `#F7E8C6` | warm sun high on the left, its glow, faint light shafts, white clouds, long cast shadows |
| `dusk` | `#4F5D8E` `#A88DAA` `#EFA77C` `#F8CB8E` | low sun on the left with an orange horizon; colours warmed 20% toward `#F2A36E` and darkened 14% toward `#3E2C4E`; about a fifth of the windows lit, lamps on |
| `night` | `#0B1230` `#18264C` `#34436C` `#4A5780` | colours mixed **70% toward `#1E2A44`**; stars, a crescent moon with a soft halo; about half the windows lit `#F6D58E`; soft radial pools of light under lamps and lanterns; no cast shadows |

Indoor sets show the same sky through their window; at dusk and night the room is lit by its lamps (radial pools of
`#FFD98A`). Each window has one fixed random draw, so the windows lit at dusk stay lit at night.

## Colour

Colours are fixed hex values (`#rgb` or `#rrggbb`); the sets do not follow the page theme. Every set is painted once
with day colours and resolved to dusk and night by the rule in the table above, which is what makes one drawing three.

| Role | Day colour | Notes |
|---|---|---|
| shade | `#4B3F58` with opacity .1 / .15 / .2 / .3 | the one cool shade: the side away from the light, cast shadows, grime, weathering |
| light | `#FFF4D8` with opacity .25 / .35 / .5 | sunlit edges, sills, cornices, glass reflections |
| haze | `#F3E5C6` day, `#F4C29A` dusk, `#46557E` night | a vertical veil (transparent at the top, .7 at the ground) after each distance band |
| skyline bands | `#C9D5D7`, `#B8C6CC`, `#A6B8C0` | far to near; hills `#B5C6C8`, `#A7BBB2`; tree lines `#98AE8E` .. `#A3B59C` |
| lit window, lamp | `#F6D58E`, lamp head `#FFE7A8`, light pool `#FFD98A` | the same in every state |
| facades | ochre `#DDB872`, terra `#CF8E70`, cream `#EBDFC6`, sage `#ADBE9C`, mustard `#E0C262`, pink `#DDB7A4`, teal `#AEC4BE`, white `#E8E4DA`, blue `#A9BCCB`, brick `#B9806A`, grey `#C4C2BC` | in the calm centre mixed 28% toward `#D4D6CE` |
| foliage | `#456447` `#6A8B5C` `#97B574` `#C4D48E` | underside, body, lit top, highlight |
| details | shutters `#6F8F68`, glass `#5A6B76`, railings `#4E6657`, wires `#5C5964`, poles `#5B565F`, pots `#C98568`, tile roofs `#B9765E` | |
| accents | `#C4766A` `#7FA39A` `#D9B35E` `#EDE3CC` `#8BA67A` `#B9707F` `#8FA6C0` | awnings, tarps, goods, laundry: small and at the edges, so saturated characters stay the brightest thing on screen |

Values stay **light and greyed**: buildings and walls are mid-light, the darkest shapes (shop interiors, trunks,
poles) stay at the edges. Characters drawn on top must be the most saturated and the highest-contrast thing in the
frame.

## Light and depth

- **Light from the upper left**, always: the sun and its glow sit in the left half of the sky, every surface carries its
  one shade on the right side, and cast shadows fall to the right and down onto the ground as long soft parallelograms.
- **Atmospheric perspective**: the farther a band, the lighter, cooler and closer to the sky it is, with a haze veil
  between bands. The far layer has no small detail; the near layer has the strongest values.
- **Weathering**: a few soft shade blobs on old facades, grime gradient at the foot of walls. Sparingly, and only on the
  detailed edge buildings.

## Line and fill

- Flat fills and **gradients**: `<defs>` with `linearGradient` / `radialGradient` / `stop`, used as `fill="url(#id)"`
  in the same `<svg>`. Gradient ids carry a prefix per set, state and layer (`hoqsdf…`) so layers can share one page.
- Allowed elements: `svg g path rect circle ellipse line polyline polygon defs linearGradient radialGradient stop`.
  No filters, masks, clip paths, text, `<image>`, `<style>`, `<script>`, `href`.
- **No outlines.** Shapes are separated by value and the one shade side, never by an ink stroke.
- **Strokes only for things that are lines**: wires, cords, thin railings, ripples, seams, hands of a clock, with
  `stroke-width` at most 2. Louvers, shutters, rolled shop shutters and bars are rects or thin lines, never wide dashed
  strokes.
- `opacity`, `fill-opacity`, `stroke-opacity` and `stop-opacity` are allowed (numbers 0..1) for haze, glow and shade.

## Size

- **48 KB per set is the aim** (all layers of every state together); the build warns above it. **64 KB is the hard
  limit**, and a layer holds at most **220 elements**. The whole pack stays under 1400 KB.
- Shapes of one colour and opacity at one depth are **one `<path>`**: the generator merges them, including the shade
  and light overlays of every building.
- Path data is written short: coordinates to at most one decimal (whole numbers where the shape allows), relative
  steps when shorter, packed arc flags. Small dots are tiny rects, not circles.

## Item JSON

```json
{
  "id": "hanoi-old-quarter-street",
  "label": "Hanoi old quarter street",
  "category": "street",
  "tags": ["hanoi", "old-quarter", "tube-house", "vietnam"],
  "kind": "set",
  "layers": { "far": "<svg …>…</svg>", "mid": "<svg …>…</svg>", "near": "<svg …>…</svg>" },
  "states": {
    "dusk":  { "far": "<svg …>", "mid": "<svg …>", "near": "<svg …>" },
    "night": { "far": "<svg …>", "mid": "<svg …>", "near": "<svg …>" }
  },
  "ground": 300
}
```

- `id`, `label`, `category`, `tags`: as in `STYLE.md` (lowercase ASCII, English).
- `kind` is `"set"`; `ground` is the y of the characters' ground line (260..330, 300 for every built-in set).
- The fragments in `assets/packs/sets/*.json` are written by `assets/packs/sets/gen/gen_sets.py` from `lib.py` (the
  painting helpers: sky, haze, skylines, ground, tube houses, trees, lamps, rooms) and the scene modules `streets.py`,
  `indoors.py`, `outdoors.py`, `places.py`. Edit the generator, run it, then run `python3 bin/build-packs.py sets`.
  `gen_sets.py <id> …` rebuilds only the named sets and keeps the others as they are.

## Using a set

`VZ.assets.setLayers(ref, state)` gives three images and the ground line. Draw them back to front, then the characters;
offset `far` by `0.2 x`, `mid` by `0.6 x`, `near` by `1.0 x` of the camera pan.
`VZ.assets.toImage(ref, { state })` (no `layer`) gives the three stacked as one picture.
