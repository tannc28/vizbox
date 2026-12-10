# VizBox object pack style guide

Every item in a VizBox object pack (for example `assets/packs/everyday/*.json`) follows these rules,
so that a hundred objects drawn by different hands look like one set, in all six themes, in every engine
(`vz-motion` on canvas, `vz-scene` and `vz-iso` in SVG).

## Canvas

- `viewBox="0 0 64 64"`, no `width`/`height` attributes on the root `<svg>`.
- **Side view**, slightly friendly proportions (a little chunky), as in a children's picture book.
- The object **stands on the ground line at y = 60**: its lowest point touches y = 60 (feet, wheels, base).
  Floating things (cloud, lantern, sign) use `"anchor": "center"` instead.
- Keep a 2-unit margin: nothing outside x 2..62, y 2..62.
- Big objects (car, bus, house) fill the width; small objects (phone, cup) are drawn smaller and keep a
  believable size relative to a person about 56 units tall. Add `"scale"` (0.1–2.5) to the item for the
  size an engine should use next to a stick figure of height 1.0.

## Line and fill

- Outline: `stroke="var(--vz-ink)"`, `stroke-width="2.5"`, `stroke-linecap="round"`, `stroke-linejoin="round"`.
  Inner details: stroke-width 1.5–2.
- Fills only from the pack palette (always with the fallback, exactly as written):

| Variable | Fallback | Use |
|---|---|---|
| `var(--vz-pack-red, #f87171)` | | red parts, alerts |
| `var(--vz-pack-orange, #fb923c)` | | |
| `var(--vz-pack-yellow, #fcd34d)` | | lights, butter, gold |
| `var(--vz-pack-green, #4ade80)` | | plants, OK lights |
| `var(--vz-pack-teal, #2dd4bf)` | | |
| `var(--vz-pack-blue, #60a5fa)` | | screens, water |
| `var(--vz-pack-purple, #a78bfa)` | | |
| `var(--vz-pack-pink, #f9a8d4)` | | |
| `var(--vz-pack-brown, #b45309)` | | dark wood, coffee |
| `var(--vz-pack-wood, #e7c9a0)` | | furniture |
| `var(--vz-pack-cream, #fef3c7)` | | paper, rice, light surfaces |
| `var(--vz-pack-skin, #f5c9a0)` | | hands, faces (avoid drawing people; objects only) |
| `var(--vz-pack-metal, #cbd5e1)` | | steel, appliances |
| `var(--vz-pack-dark, #334155)` | | tyres, screens off, handles |
| `var(--vz-pack-glass, #e0f2fe)` | | glass, windows |
| `var(--vz-surface)` | | white plastic / generic light body |

- Flat fills, no gradients, no filters, no shadows, no text, no `<image>`, no `<style>`, no `<script>`,
  no external references. Allowed elements: `svg g path rect circle ellipse line polyline polygon`.
- Prefer few, clean shapes (roughly 3–20 elements). Recognisable at 32 px.

## States

Items that have an obvious second look carry `"states"`: a map from a short lowercase state name to a full
alternative `<svg>` with the same viewBox. Common names: `on`, `off` (when the default is on), `open`,
`ringing`, `full`, `empty`, `moving`, `broken`, `lit`. The default (`svg`) is the resting look.

## Item JSON

```json
{
  "id": "rice-cooker",
  "label": "Rice cooker",
  "category": "kitchen",
  "tags": ["rice", "cooker", "kitchen", "vietnam", "appliance"],
  "scale": 0.45,
  "anchor": "bottom",
  "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\">…</svg>",
  "states": { "on": "<svg …>…</svg>" }
}
```

- `id`: lowercase ASCII English, hyphen-joined, unique across the whole pack.
- `label`: short English display name. `tags`: English search words and synonyms (include the regional
  word in ASCII when it is the common name, e.g. `"banh-mi"`, `"pho"`, `"cyclo"`).
- No brands, logos or trademarks. No religious or political symbols beyond everyday festival objects.
