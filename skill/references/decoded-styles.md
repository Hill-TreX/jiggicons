# Decoded Jiggicons SVG anatomy

Decoded from all 101 icons × 5 styles in this repo (outline, solid, duotone, tonal,
glass). Every number below was counted/measured, not guessed. "Reference" files are
in `../../icons/<style>/<name>.svg`.

## 1. Canvas and geometry

| Item | Value |
|---|---|
| viewBox | `0 0 24 24`, width/height 24 |
| Live area | 2 → 22 on both axes (solid outer edges typically hit 2.0–22.0) |
| Stroke centre-line inset | 2.75 → 21.25 (= live area minus half a stroke, 0.75) |
| Outline stroke | **1.5**, round cap, round join (101/101 icons). Rare detail exceptions: `building` 1, `windmill` 2.1, `bot` 2.2 |
| Corner radii | arcs written as `A r r 0 0 1 x y`; pill/capsule ends use r = half width |
| Path commands | outline: `M L A C Z` (clean). solid/tonal/glass: `M L Q A Z` — rounded polygons where corners are `Q` curves (2 decimals) |
| Precision | ≤ 2 decimals, no transforms, no `<style>` |

Relationship **solid = outline expanded by 0.75** on every side (half the 1.5 stroke):
`checkmark` outline starts `M3.25 12.5`, solid starts `M3.78 11.97` (diagonal offset 0.75).
`people` body outline spans x 2.75–14.25, solid spans 2–15. Closed outline shapes
become filled areas; open strokes (lines, arrow shafts, check marks) become
filled capsule/polygon shapes of width 1.5 with round ends. Interior details
(lines, arrows inside a badge, eye pupils) are **knocked out** with `fill-rule="evenodd"`.

## 2. Header (all styles)

New/bonus form (20 icons, use this for new work):
```
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" role="img" aria-labelledby="jigg-NAME-STYLE-icon-title" fill="currentColor"><title id="jigg-NAME-STYLE-icon-title">Name — style</title>
```
Legacy form (the 80 free icons): `<title>Name (style)</title>` with no `aria-labelledby`
and ids like `jigg-NAME-glass-g0`. Both are valid; stay consistent inside one file.

## 3. Per-style constants

### outline
`<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">` + paths.
Small solid accents inside it (e.g. `people`'s arm) use
`fill="currentColor" stroke="none" fill-rule="evenodd"`.

### solid
Only `<path fill="currentColor" [fill-rule="evenodd"] d="…"/>`. 213/238 paths use evenodd.
No stroke attributes (only `column-arrow-right`, my own icon, has them — ghost brackets).

### duotone  (fill-opacity **0.2**)
Order: faded fills first, then the outline `<g>` identical to the outline file.
- Faded fills are the **area parts of the solid** (lens of `search`, body+lid of
  `delete`, whole `settings` gear, both bodies/heads of `people`), copied verbatim
  from the solid paths (99/101 icons: fills ⊂ solid paths).
- Thin stroke-only parts (search handle, arrow shafts, pure lines) are **not** filled.
- Attribute order: `fill="currentColor" fill-opacity="0.2" [fill-rule="evenodd"] d=…`.

### tonal  (fill-opacity **0.35** on secondary parts)
- Geometry is the solid geometry (69/101 identical path lists; the others re-split
  the shape into separate primary/secondary paths, e.g. `settings`: gear body 0.35 +
  centre ring 100%).
- Primary/emphasis part: `fill="currentColor"` (100%). Secondary/background parts:
  `fill-opacity="0.35"`. Single-part icons (checkmark, add, heart, star, bookmark,
  flash …) have **no** faded part → tonal is identical to solid.
- Which part is faded is a design choice: read it off the PNG (the lighter grey part).
- Stroke-only ghost pieces use `stroke-opacity="0.4"` (stroke 1.5, round).

### glass — exact constants (all measured)
Colours (user space, vertical gradients: `x1=0 x2=0`, `y1`=shape top, `y2`=shape bottom,
`gradientUnits="userSpaceOnUse"`, stops `offset 0` and `offset 1`):

| Role | stop 0 | stop 1 | Look |
|---|---|---|---|
| dark | `#5b5b5e` op 1 | `#161617` op 1 | black glass piece / badge / back layer |
| light (frosted glass) | `#e3e3e5` op **0.62** | `#bbbbc0` op **0.62** | translucent main body |
| bright detail | `#fbfbfc` op **0.96** | `#d9d9de` op **0.96** | small near-opaque white details (briefcase clasp, camera lens ring…) — 17 icons |
| rim highlight | `#fff` op 1 | `#fff` op **0** | white→transparent, on the ring |

- **Rim**: evenodd ring = front shape minus an inward offset copy (ring width ≈ **0.75**,
  ≈0.55 on thin shapes). Its gradient runs from the front shape's top (`y1` = top) to
  **62 %** of the shape height (`y2 = top + 0.62·height`, 107 of 108 cases).
- **Blur**: `feGaussianBlur stdDeviation="1.6"`, filter region
  `x="-50%" y="-50%" width="200%" height="200%" filterUnits="objectBoundingBox"`.
- **Masks**: `maskUnits="userSpaceOnUse" x="-12" y="-12" width="48" height="48"`.
  `outN` = white `<rect>` of that size + front shape filled `#000` (hides the back layer
  *behind* the glass). `inN` = front shape filled `#fff` (lets the blurred copy show
  only *inside* the glass).
- Gradient ids: `…-g<N>` (fills), `…-r<N>` (rim), mask `…-out<N>` / `…-in<N>`, filter `…-blur`;
  N = index of the shape in drawing order.

Layer order (bottom → top) for a glass piece that has a dark back layer (most icons,
e.g. `heart`, `checkmark`, `star`, `search`):
1. `<g mask=out>` dark back shape, fill = dark gradient
2. `<g mask=in><g filter=blur>` same dark shape again (frosted see-through)
3. light front shape, fill = light gradient
4. rim ring, fill = rim gradient
5. any overlay symbol on top (dark badge / bright detail)

Three composition variants exist:
- **A. dark back + glass front** (heart, checkmark, star, search, people…): a dark shape
  peeks out up-left of a smaller light glass shape. Per icon the two shapes are a
  *designed split of the icon*, not an automatic copy: measured examples — heart back
  16.2×14.9 @(1.9,3.3) vs front 16.2×14.2 @(4.9,6.2); checkmark back 16.3×11.9 @(2.5,5.5),
  front 16.7×12.3 @(4.8,6.3). Front is typically ~0.8–0.9 of the solid size and sits
  down-right; back sits up-left. There is no universal formula; match the PNG.
- **B. glass only + dark symbol** (clock, building, calculator, home, ghost, receipt,
  palette, emoji, warning…, ~22 icons without blur): large light glass body + rim,
  then dark symbol shapes on top (clock hands, door, buttons, eyes). No masks, no blur.
- **C. two-tone dark with glass accent** (mail, send, settings, airplane…): large dark
  piece with a light glass piece overlapping part of it.

Dark symbols/badges (e.g. the circle-arrow badge in `column-arrow-right`) are plain
dark-gradient shapes with the symbol knocked out via evenodd.

## 4. Style → style conversion cheat sheet

| From outline… | to |
|---|---|
| closed outline shape | solid: expand 0.75 outward, fill |
| open stroke | solid: capsule of width 1.5, round ends |
| solid parts | duotone fills: area parts only, 0.2; then add the outline group |
| solid parts | tonal: pick secondary parts → `fill-opacity="0.35"` |
| solid parts | glass: choose back (dark) / front (light) / symbol (dark) split, add rim + masks |

## 5. Things that are NOT in the SVG
Motion and sound (the originals animate per icon). Output static SVG only.
