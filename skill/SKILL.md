---
name: jiggicons-svg-builder
description: Rebuild an icon from a PNG/screenshot as a pixel-faithful 24x24 SVG in the Jiggicons house styles (outline, solid, duotone, tonal, glass). Use whenever the user uploads an icon image and asks for it as SVG in one or more of these styles.
---

# Jiggicons SVG builder

Goal: given a PNG of an icon (usually a card showing the 5 styles side by side),
produce SVGs that match the picture **exactly** and follow the same construction
rules as the reference icons in this repo.

References (ground truth, read them before building):
`outline/`, `solid/`, `duotone/`, `tonal/`, `glass/` — same filename = same icon
in each style. Good multi-part examples: `people.svg`, `column-arrow-right.svg`,
`heart.svg`, `settings.svg`.

## 0. Environment note (Instabox VM / REA)

REA (`rea-agents` 7.1.0) is installed on the `Instabox` VM (`ssh Instabox`,
binary `/data/home/.local/bin/rea`, source `/data/home/rea`). It needs Node 24:

```bash
ssh Instabox 'source ~/.nvm/nvm.sh && nvm use 24 && export PATH=/data/home/.local/bin:$PATH && rea --help'
```

The reference icons are plain SVG, so no reverse engineering is needed to read
their design; the rules below were extracted by reading them. Use REA only where
it helps verification, e.g. `rea capture-web-screenshot` / `rea compare-web-screenshots`
to render and diff an SVG against the source PNG. Reference skills live in
`/data/home/rea/.agents/skills/` (`reverse-engineer-anything`, ...).

> **Read [references/decoded-styles.md](references/decoded-styles.md) first.** It holds
> the measured constants decoded from all 101 icons × 5 styles (stroke 1.5, solid =
> outline expanded 0.75, duotone 0.2, tonal 0.35, glass gradients/rim 62 %/blur 1.6,
> the three glass compositions). The recipes below are the short version; if they
> disagree, the decoded reference wins. Render checks: `skill/tools/render.sh <name>`.

## 1. Universal rules (every style)

- Root: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" role="img" aria-labelledby="jigg-NAME-STYLE-icon-title" fill="currentColor">`
- First child: `<title id="jigg-NAME-STYLE-icon-title">Name — style</title>` (e.g. `People — outline`).
- 24x24 grid, content kept ~2px inside the edge (typical extents 2–22). Keep the
  PNG's proportions, spacing, corner radii, gaps and stroke thickness exactly.
- Colour is always `currentColor` (never hard-coded) except the glass gradients.
- Use `fill-rule="evenodd"` for every filled shape that has holes/cutouts.
- Round everything: rounded joins/caps/corners, matching the picture's radii.
- Static SVG only (the originals animate; do not add motion).
- Same geometry in every style: design the shape once, then derive each style.
- Minimal precision (≤2 decimals). No `<style>`, no external refs, no transforms
  unless unavoidable.

## 2. Style recipes

### outline
```
<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"> …paths… </g>
```
- Stroke width is **1.5** always. Shapes are centre-lines (not expanded outlines).
- Tiny solid accents (dots, arrow heads that are filled) are separate paths with
  `fill="currentColor" stroke="none"`.

### solid
- Only filled `<path fill="currentColor" fill-rule="evenodd">`; **no strokes**.
- Strokes from the outline are expanded into filled shapes; internal details
  (lines, arrows, symbols inside a badge) are knocked out with evenodd holes.
- One path per logical part (e.g. head / body / badge).

### duotone
- Layer 1: the *body/large-area* parts of the solid shape with
  `fill="currentColor" fill-opacity="0.2" fill-rule="evenodd"`.
- Layer 2: the full **outline** group (stroke 1.5, same as outline) on top.
- Opacity is exactly `0.2`.

### tonal
- Same filled geometry as solid, but split by importance:
  - primary part(s): `fill="currentColor"` (100%)
  - secondary/background part(s): `fill-opacity="0.35"` (for stroke-only
    secondary pieces such as ghost brackets use stroke-opacity ≈ 0.35–0.4 with
    stroke-width 1.5, round caps/joins).
- No other colours. Compare the grey levels in the PNG to decide primary vs secondary.

### glass
Layered frosted glass. Built from three things, reusing the *same* shapes:
1. **Back layer (dark)** – the secondary shape, filled with a vertical
   `linearGradient` (`gradientUnits="userSpaceOnUse"`, x1=0 x2=0, y1=top y2=bottom
   of that shape): `#5b5b5e` (offset 0, opacity 1) → `#161617` (offset 1, opacity 1).
   It is visible only *outside* the front shape: wrap it in
   `<g mask="url(#…-outN)">` where the mask = white 48x48 rect (`x=-12 y=-12 width=48 height=48`)
   plus the front shape filled `#000`.
2. **Blurred back layer** – same dark shape again inside
   `<g mask="url(#…-inN)">` (front shape filled `#fff`) with
   `filter` = `feGaussianBlur stdDeviation="1.6"` (filter region -50%/200%),
   which gives the frosted look through the glass.
3. **Front layer (light, translucent)** – front shape filled with vertical gradient
   `#e3e3e5` → `#bbbbc0`, both `stop-opacity="0.62"`; plus a **rim highlight**: the
   front shape minus an inset copy (evenodd ring, ~0.75 inset) filled with a vertical
   gradient `#fff` → `#fff` opacity 0 (over the top ~60% of the shape).
- Badges/symbols that are fully dark (e.g. the circle-arrow in the picture) use the
  dark gradient `#5b5b5e → #161617` with the symbol knocked out (evenodd).
- All ids are prefixed `jigg-NAME-glass-icon-` (`g0…`, `r1`, `out0`, `in1`, `blur`) and
  must be unique per file.
- Open `glass/people.svg` and `glass/heart.svg` and copy their structure.

## 3. Workflow for an uploaded PNG

1. **Look first.** Identify the icon name, which styles are shown, and which parts
   exist (frame, bars, badge, arrow…). Note what is primary vs secondary (tonal /
   glass depend on it) and which parts are filled vs stroked.
2. **Measure.** Map the PNG to the 24 grid: tile size ÷ 24 = px per unit. Record
   bounding boxes, corner radii, gaps, stroke thickness (should come out ≈1.5),
   badge diameter, arrow geometry. Use crops/zoom of each tile if the image is small.
3. **Build outline first** (centre-line paths, 1.5 stroke). Verify it overlays the PNG.
4. **Derive** solid → duotone → tonal → glass from the same geometry using the recipes.
5. **Render and compare.** Rasterise each SVG at the PNG tile size
   (`rsvg-convert -w 192 -h 192 icon.svg -o out.png` or `cairosvg`), put it next to
   the source tile (or diff them), and iterate until silhouette, proportions, stroke
   weights and tones match. Never ship unverified.
6. **Name** files `kebab-case.svg` (e.g. `column-arrow-right.svg`) and write one per
   style into `outline/ solid/ duotone/ tonal/ glass/`.

## 4. Checklist before answering

- [ ] 24x24 viewBox, `currentColor`, title + aria-labelledby
- [ ] outline stroke exactly 1.5, round caps/joins, no stray fills
- [ ] solid has no strokes; holes via `evenodd`
- [ ] duotone fill-opacity 0.2 under a full outline
- [ ] tonal: primary 100% / secondary 0.35
- [ ] glass: gradients, masks, blur 1.6, unique ids
- [ ] Rendered and visually matched against the uploaded PNG, all styles

## 5. Licensing

Only the 80 free Jiggicons (plus the bonus set) are in this repo. Rebuilding an
icon from a user-supplied image is fine for the user's own artwork or icons they
are licensed to reproduce; do not use this to clone the paid Jiggicons library.
