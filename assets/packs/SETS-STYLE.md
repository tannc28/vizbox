# VizBox set pack style guide

A **set** is a wide background scene that animated characters and objects stand in front of: a street, a kitchen, a
beach. Every set in the `sets` pack (`assets/packs/sets/*.json`) follows these rules, so that nineteen scenes drawn
on different days read as one family, in every theme, at every time of day. Objects follow `STYLE.md`; this file is
the contract for sets. `bin/build-packs.py` checks everything below.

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
  edges and keep the centre in low-contrast, flat shapes.

## Layers

A set is three full `<svg>` documents with the same viewBox, drawn back to front. An engine moves them at different
speeds to fake depth (`far` slowest). The characters are drawn **after all three**: the `near` layer only holds props
at the edges and still sits behind them.

| Layer | Holds | Notes |
|---|---|---|
| `far` | sky, sun / moon / stars, clouds, skyline, hills, the far wall of a room, a window | Opaque: covers the whole canvas. Moves slowest |
| `mid` | the buildings, trees, walls, furniture and **the ground band** (y 300..360, with the ground line) | Transparent where nothing is drawn. The scene's main plane |
| `near` | foreground props at the left and right edges: lamp posts, plants, counters, baskets, stools, a tree trunk | Transparent. Keeps clear of x 120..520 below y 150 |

- Layers shift sideways when an engine pans: scale a layer by about 1.06 around the centre (or shift it by at most 16
  units) so no bare edge shows. Draw sky and ground edge to edge.
- Everything fills a layer's own rectangle; nothing is drawn outside x 0..640, y 0..360.
- No people, no text, no letters or digits, no brands, no logos, no religious or political symbols. Signs, banners and
  boards are plain coloured shapes.

## Times of day: states

Every set has the default look (`layers`, **day**) and two `states`, `dusk` and `night`. **Each state provides all
three layers** and shares the geometry of the day version, so an engine can cross-fade between times of day.

| State | Sky | What changes |
|---|---|---|
| day (default) | `--vz-set-sky-day` | sun, white clouds |
| `dusk` | `--vz-set-sky-dusk`, an orange band at the horizon | low sun, warm tones, some windows and lamps lit |
| `night` | `--vz-set-sky-night` | stars, a crescent moon, lit windows (`--vz-set-window-lit`), street lamps and lanterns with a faint glow |

Indoor sets show the same sky through their window; at night the room is lit by its lamp.

## Colour

- Fills and strokes come only from the **pack palette** of `STYLE.md` (`var(--vz-pack-*, fallback)`, `var(--vz-ink)`) and
  the **`--vz-set-*`** variables below, always written with the exact fallback.
- Calm and low contrast: characters and objects must stay readable in front of a set. Use the soft body tones for
  buildings, keep saturated palette colours (red, blue, yellow, orange) for small accents such as signs, banners,
  lanterns and fruit.

| Variable | Fallback | Use |
|---|---|---|
| `var(--vz-set-sky-day, #cfe6f3)` | | day sky |
| `var(--vz-set-sky-dusk, #f2cfae)` | | dusk sky |
| `var(--vz-set-sky-night, #56668f)` | | night sky |
| `var(--vz-set-haze-day, #b5d0e2)` | | far silhouettes: day, `-dusk` `#e2b79c`, `-night` `#4a5983` |
| `var(--vz-set-dusk-1, #f1d8c4)` | | light / mid / dark body tone at dusk (`-2` `#e1bca3`, `-3` `#bf9489`) |
| `var(--vz-set-night-1, #7e8db3)` | | light / mid / dark body tone at night (`-2` `#6c7ba3`, `-3` `#5a6a93`) |
| `var(--vz-set-ground, #dcd3c3)` | | ground in daylight; `-dusk` `#d2b8a2`, `-night` `#5e6c95` |
| `var(--vz-set-ground-line, #bdb19c)` | | the line at y = 300 and the kerb |
| `var(--vz-set-leaf, #8fc9a0)` | | foliage, grass, paddy; `-dusk` `#a3b894` (at night use `night-3`) |
| `var(--vz-set-water, #a6d0ea)` | | lake and sea; `-dusk` `#e6b9a8`, `-night` `#62729c` |
| `var(--vz-set-window-lit, #fde68a)` | | lit windows, lamps, lantern glow |
| `var(--vz-set-snow, #f6f8fb)` | | snow, clouds, white linen; `-dusk` `#f3e0da`, `-night` `#b4bfdb` |

(The full list with every fallback is `SET_COLORS` in `bin/build-packs.py` and the `--vz-set-*` block of
`tokens/core.css`, which retunes them for the dark and blueprint themes.)

In daylight, buildings use the pack palette's `cream`, `wood` and `metal` (light, mid, dark body tones); at dusk and
night the same shapes switch to `dusk-1..3` and `night-1..3`. That is how one drawing becomes three.

## Line and fill

- Flat fills. No gradients, filters, masks, clip paths, shadows, text, `<image>`, `<style>`, `<script>`, `href`.
- Allowed elements: `svg g path rect circle ellipse line polyline polygon`.
- **Outline** (mid and near layers): `stroke="var(--vz-ink)" stroke-opacity=".28" stroke-width="1"` so shapes keep an edge
  without competing with the characters' own 2.5-unit outline. The far layer has no outline.
- `opacity`, `fill-opacity` and `stroke-opacity` are allowed (numbers 0..1) for haze, glow and curtains.
- Fills may sit on a `<g>` so children inherit them; the root `<svg>` may carry the outline attributes.
- **Merge shapes of one colour into one `<path>`** (`M x y h w v h h-w z` for a rectangle). This keeps a set small:
  a set is nine drawings (three layers x day, dusk, night).

## Size

- Aim for **under about 12 KB per set**, all layers of every state together. The build prints each set's size and flags
  those above 12 KB; **40 KB is the hard limit**. A layer holds at most 160 elements.
- Windows in a grid, stars, ticks and tiles are one path each.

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
- The fragments in `assets/packs/sets/*.json` are written by `assets/packs/sets/gen/gen_sets.py`: each set is drawn
  once with colour roles and resolved to day, dusk and night, so the three share their geometry. Edit the generator,
  run it, then run `python3 bin/build-packs.py`.

## Using a set

`VZ.assets.setLayers(ref, state)` gives three images and the ground line. Draw them back to front, then the characters;
offset `far` by `0.2 x`, `mid` by `0.6 x`, `near` by `1.0 x` of the camera pan.
`VZ.assets.toImage(ref, { state })` (no `layer`) gives the three stacked as one picture.
