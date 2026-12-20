---
name: jiggicons-svg-builder
description: Recommend dashboard icons by purpose, browse numbered previews with motion and sound descriptions, and resolve follow-up selections. Search, add, replace, rebuild, animate, and add procedural spatial sound to Jiggicons in a project. Reuse available SVGs first, inspect preview cards and the 80 free live motion/sound references, verify SVGs visually and numerically, and validate motion/sound specs with the MIT runtime.
---

# Jiggicons SVG builder

## Start with the user’s intent

Carry forward the last feature, selection and style. Select the style in this order:

1. Use a style named or clearly requested in the current message.
2. For a follow-up on an active icon or task, keep its last selected style unless the user changes it.
3. If the user leaves style unspecified, infer their default from this conversation and any available saved user context. Prefer the style they have asked to see or use repeatedly. Five or more requests for one style is a strong preference. Do not make Glass the universal default.
4. If no repeated user preference is available, follow the target project’s established icon style. For a visual browsing request with no project context, show the catalog’s available styles together or ask only if choosing one would materially affect the result.

A direct style request always overrides a learned preference. Do not ask the user to repeat a style preference already established. Mention the inferred default briefly when it helps. Correct obvious typos and extract the feature name from prose before calling the CLI.

- **“Which icon for …?”, “show me”, “what about …?”** Browse first. Explain the best fit in one sentence based on the action. If asked to just show icons, skip the explanation. For “all”, deliver every matching page. Use the requested style. If no style is stated, follow the style-selection rule above. Use the inferred preferred style for the grid, not automatically Glass. Describe a curated feature shortlist as suggestions. Distinguish a dedicated match from alternatives. Exclude opposite actions such as Sign In for logout. Always include each recommended or requested icon’s **How it moves** and **How it sounds** (plus material) returned by `icon.cjs` from `animation/descriptions.json` and `sound/descriptions.json`, even when the icon is preview-only. When a requested icon has **no SVG yet** (`preview only`), explicitly tell the user there is no SVG yet, show the preview image along with how it moves and how it sounds, and ask whether they want you to build all five styles (`outline`, `solid`, `duotone`, `tonal`, `glass`).
- **“Do I have it?” or “which category?”** Use an exact lookup with `=slug` (or `node "$KIT/tools/icon.cjs" info <slug>`). Report the preview category, available SVG styles, **How it moves**, and **How it sounds** separately. Check the installed package too before declaring an asset unavailable. If only a preview PNG exists (no SVG yet), show the preview along with its motion and sound descriptions and ask the user if they want you to build all five styles.
- **“This one”, “use #3”, “build these”** Resolve numbers against the last grid’s JSON index, including page two and later. Preserve every selection in order. Confirm the exact slug with `=slug` before drawing. For any request to build, add, recreate or improve one icon, always produce all five catalog styles: outline, solid, duotone, tonal and glass. This applies even when the user names just one style, including Duotone or Glass. A named style chooses the preview/reference they want to see and can guide priority; it never narrows the build. Only limit styles when the user explicitly says to create only that style or the target project technically supports only a subset, and explain that limitation. A style-specific browse/show request with no build verb remains preview-only. For a project replacement, install all five generated variants when the project can use them, preserving labels, states, sizing and accessibility. Ask only if the target remains ambiguous.
- **“Make it closer”** Measure the baseline with compare. Refine the geometry and glass layers, then report before and after on the same card. Keep the better visually verified result. Never change the metric to improve a rating.

## Preview grids

When asked to show or browse icons visually, use the catalog cards and display the resulting PNGs inline. For preview-only requests stop here without building SVGs or changing the project. Set KIT to the absolute directory containing this file. Use Node 18+, a system font and a local preview/ catalog beside skill/ or under JIGGICONS_PACKAGE. Install helper dependencies once if missing.

```sh
npm ci --prefix "$KIT/tools"
# Preferred for feature names and related alternatives
node "$KIT/tools/icon.cjs" browse "drip sequence"
node "$KIT/tools/icon.cjs" browse "logout,profile" glass
node "$KIT/tools/icon.cjs" browse "=mention-brackets" glass
# Direct metadata lookup (SVGs, preview, How it moves, How it sounds)
node "$KIT/tools/icon.cjs" info mention-brackets
# Literal family grids
OUT=$(mktemp -d)
node "$KIT/tools/icon.cjs" grid home glass "$OUT/home.png"
node "$KIT/tools/icon.cjs" grid '=dashboard,=grid,=apps,=board,home' glass "$OUT/overview.png"
```

Use **browse** for discovery. It checks SVGs across all five styles, includes cards even for existing SVGs, and expands common feature names via [concepts.json](tools/concepts.json). Keys are normalized feature names. Values are space-separated exact names prefixed with = or family prefixes. Exact names keep feature searches relevant. Use a family prefix only when you intend to show its variants. Extend this dictionary with verified names. For unfamiliar tasks, infer related words from the actual workflow and browse multiple comma-separated terms. One missing term does not discard other matches. Use **grid** for strict literal families. Grid mode loads catalog cards before matching names. For a broad family like person use `browse person` instead of the profile shortlist.

Browse prints the temporary PNG and JSON paths. To choose a destination, pass the style and a fresh output.png in an existing directory. Keep the JSON local because it contains absolute paths. Its results map each number to a slug, category, preview file, SVG paths by style, `hasSvg`, `missing`, `moves` (`animation/descriptions.json`), and `sounds` / `material` (`sound/descriptions.json`). Entries without cards have no number. If needed, render their SVGs separately and label the source.

**Deliver images accessibly.** Open each PNG and inspect it. Embed the requested preview or comparison in the final reply using a supported image attachment/link. Include the matching project or repository file links. A tool view alone may not appear for the user. Keep generated grids and reports outside the repository. Do not commit grids or local indexes.

Use comma-separated family prefixes in display order. A family includes its base name and hyphenated variants. Prefix a name with = for an exact match. Translate concepts into catalog names using find or the preview filenames. For follow-ups like “show their Glass versions”, keep the previous selection and order. Choose outline, solid, duotone, tonal or glass based on the user request, then active context, then the target project convention. For unspecified style browsing, follow the user preference and project convention above. If neither is known, show all styles together or ask if a single style is necessary. For all styles run once per style with separate filenames.

Use fresh PNG paths. Each page holds up to 36 icons and additional pages use -2.png, -3.png and so on. Open and check every reported page for correct labels and crops before showing it. Identify the style in the response. Browse adds stable numbers and writes a JSON index beside the image, including across pages. To resolve a follow-up, read that JSON and map the requested number to its exact slug. Render the selection into a new numbered grid, then inspect and display it. Never guess what number referred to from a prior image. If the index is gone, regenerate the same browse query or ask which icon they mean.

## Project workflow

1. Inspect the target component, current icon import, package manifest and neighboring icons. Identify the meaning, state, direction, size and preferred style. Use the user's style or match the project. For a request to build one complete icon from a card, cover all five styles. For a specific style or project replacement, only create the variants needed. Work on one icon at a time.
2. Search the project's existing icons, aliases, asset folders and dependencies first. Run the helper from the target project with KIT set to the absolute directory containing this skill's SKILL.md. Repeat for each relevant style.

   ```sh
   node "$KIT/tools/icon.cjs" find arrowAutofitDown glass
   ```

   The helper checks icons/<style>/ in the project, catalog and installed jiggicons package. It accepts component names and kebab-case. Try related terms such as trash/delete, profile/person and close/dismiss. Inspect candidates for the intended meaning. Reuse a matching SVG unchanged. Stop searching for that variant. Never overwrite a different icon with a similar name.
3. For misses, inspect the npm package's documented exports and assets. Set JIGGICONS_PACKAGE to an absolute package directory for a custom install. Use an existing component if it supplies the requested style and behavior. The helper lists matching package JS files and searches preview/ folders including category subdirectories. The published jiggicons 0.1.3 package has JS icons but no PNGs. Use the checkout's preview/<category>/<name>.png when needed. Keep this skill alongside the catalog or point JIGGICONS_PACKAGE at its root. Avoid writing into node_modules.
4. **Open and view the selected PNG** before drawing. Confirm its title, silhouette, category and style labels. The standard card reads Outline, Solid, Duotone, Tonal, Glass from left to right. Inspect all five for geometry and layer clues. If the correct reference is missing, request it or report the missing variant. Never pass a different icon off as a match.
5. Read [decoded-styles.md](references/decoded-styles.md) before drawing. Its measured constants take priority over the recipes below. Inspect comparable SVGs such as people, heart, settings and column-arrow-right under icons/<style>/. Follow sections 1–3 for missing variants only. Stage each candidate under a temporary <style>/<name>.svg path. Use editable vector geometry without embedded raster images.
6. **Verify twice before installing or moving on.** For standard 1200×630 cards, install the private helper dependencies once with Node 18+ and npm. Use the actual candidate paths and a fresh temporary comparison filename. The catalog helper can verify by name across all styles and write a labeled side-by-side report. Run `node "$KIT/tools/icon.cjs" verify <slug> all "$OUT/<slug>-comparison.png" <icons-root>`. For a single style use `glass` instead of `all`. The final argument is the parent folder containing `outline/`, `solid/`, `duotone/`, `tonal/` and `glass/`. This command calculates scores from each card’s style-specific preview crop; labels are added afterward and do not affect the score. It fails if files are missing or a score is below 96%.

   ```sh
   npm ci --prefix "$KIT/tools"
   # Labeled report for one exact name. Defaults to all five in the catalog.
   node "$KIT/tools/icon.cjs" verify mention-brackets
   # For staged files, specify the parent of the style directories explicitly.
   node "$KIT/tools/icon.cjs" verify mention-brackets glass "$OUT/check.png" "$OUT/candidates"
   # Explicit card and file paths are also supported.
   node "$KIT/tools/icon.cjs" compare \
     "$KIT/../preview/arrows-and-navigation/arrow-autofit-down.png" \
     comparison.png icons/glass/arrow-autofit-down.svg
   ```

   - **Choose the right files.** Use verify with a fresh output path and the actual candidate directory when editing outside the catalog. It requires every requested style. For the normal five-style build, verify all five together. Verify an explicitly authorized partial build by each changed style separately. The labeled report is for visual review even when a score fails. Open the generated image, inspect native and enlarged views, and correct visible mismatches. Then run the same command again with a fresh PNG path. A passing score is a gate, not a substitute for visual review. Never substitute a passing catalog score for an unverified project copy.
   - **Numeric check.** Append more SVG paths for the same icon to check multiple styles. The helper renders each on white at the card's native scale. It divides the sum of per-channel minimum darkness by the sum of maximum darkness (darkness = 255 minus channel value). Shared white space contributes nothing. Each style must independently score **96–100%**. A failed style returns a nonzero exit status. Only call a render pixel-identical if every RGB channel matches.
   - **Visual check.** Open the generated comparison PNG. Each row follows argument order, reference left and SVG right. Compare edges, alignment, gaps, rounding, stroke, translucency and glass layers at native scale and enlarged. Reject visible defects even when the score passes. Correct failures and rerun both checks. For nonstandard uploads, measure the actual tile bounds and adapt the comparison to those bounds before scoring. Never silently use the standard crop on a different layout.
7. Save each passing variant to icons/<style>/<name>.svg in the writable project or icon repository. Respect existing project conventions when importing or copying from the catalog. Update the requested usage and any necessary exports. Preserve sizing, accessibility, theming and interaction. Check the rendered UI and run relevant project tests. Report reused and created paths, individual scores, visual findings and any unverified work. Leave unrelated files untouched.
8. For each build, deliver a comparison image identifying the reference on the left and SVG on the right, row order, actual scores per style, and direct links to the requested assets. Aim for 98–100% when possible, especially for Glass. The minimum remains 96% per style, but a score near the threshold is not a stopping point. If any style scores below 98%, inspect its row side by side at native size and enlarged scale, identify concrete shape, alignment, stroke, cutout, color or glass-layer differences, refine the SVG, and rerun comparison with a fresh report. Repeat while visible differences remain and refinement is practical. Do not claim 100% unless the rendered RGB pixels match exactly. Record each style’s final score and summarize meaningful refinements. Inspect the rim, blurred overlap, cutouts and gradient bounds before accepting. Recheck after the last edit.
9. When publishing is authorized for Hill-TreX/jiggicons, commit each new icon with its verified styles and push to the configured upstream before reporting completion. Check the remote commit and report its hash. Keep unrelated work out of the commit and never force-push. Respect the requested branch. Outside that authorization, keep changes local unless the user requests publication. Never publish someone else’s project based on a catalog preference.

## 1. Universal rules (every style)

- Root: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" role="img" aria-labelledby="jigg-NAME-STYLE-icon-title" fill="currentColor">`
- First child: `<title id="jigg-NAME-STYLE-icon-title">Name — style</title>` (e.g. `People — outline`).
- 24x24 grid, content kept ~2px inside the edge (typical extents 2–22). Keep the
  PNG's proportions, spacing, corner radii, gaps and stroke thickness exactly.
- Colour is always `currentColor` (never hard-coded) except the glass gradients.
- Use `fill-rule="evenodd"` for every filled shape that has holes/cutouts.
- Round everything: rounded joins/caps/corners, matching the picture's radii.
- Keep catalog files in `icons/<style>/<name>.svg` as static SVGs (verified against preview cards). When animating an icon for a project, rig `<g data-rig-layer>` layers and attach a validated `motion` + `sound` spec per Section 5.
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
- Open `icons/glass/people.svg` and `icons/glass/heart.svg` and copy their structure.

## 3. Workflow for an uploaded PNG

1. **Look first.** Identify the icon name, which styles are shown, and which parts
   exist (frame, bars, badge, arrow…). Note what is primary vs secondary (tonal /
   glass depend on it) and which parts are filled vs stroked.
2. **Measure.** Map the PNG to the 24 grid: tile size ÷ 24 = px per unit. Record
   bounding boxes, corner radii, gaps, stroke thickness (should come out ≈1.5),
   badge diameter, arrow geometry. Use crops/zoom of each tile if the image is small.
3. **Build outline first** (centre-line paths, 1.5 stroke). Verify it overlays the PNG.
4. **Derive** only the missing requested variants in order, solid → duotone → tonal → glass from the same geometry using the recipes.
5. **Render and compare.** Rasterise each SVG at the PNG tile size
   (`rsvg-convert -w 192 -h 192 icon.svg -o out.png` or `cairosvg`), put it next to
   the source tile (or diff them), and iterate until silhouette, proportions, stroke
   weights and tones match. Never ship unverified.
6. **Name** files `kebab-case.svg` (e.g. `column-arrow-right.svg`) and write one per
   style into `icons/<style>/`.

## 4. Checklist before answering

- [ ] 24x24 viewBox, `currentColor`, title + aria-labelledby
- [ ] outline stroke exactly 1.5, round caps/joins, no stray fills
- [ ] solid has no strokes; holes via `evenodd`
- [ ] duotone fill-opacity 0.2 under a full outline
- [ ] tonal: primary 100% / secondary 0.35
- [ ] glass: gradients, masks, blur 1.6, unique ids
- [ ] All five styles built unless the user explicitly restricted styles
- [ ] Every style scoring below 98% received another visual inspection and a documented refinement pass
- [ ] Rendered and visually matched against the reference with a score of at least 96% per generated style

## 5. Motion & spatial sound workflow

When the user asks to animate an icon, add sound, or wire an interactive icon into a project:

1. **Read the authoring reference:** Open [motion-and-sound.md](references/motion-and-sound.md) for the exact `motion-spec` schema, 6 channels (`x`, `y`, `r`, `sq`, `s`, `o`), spring presets, 20 foley materials, and SVG `data-rig-layer` rigging rules.
2. **Look up the icon’s motion and sound descriptions:**
   ```sh
   node "$KIT/tools/icon.cjs" info <slug>
   ```
   This reads `animation/descriptions.json` (`How it moves`) and `sound/descriptions.json` (`How it sounds` + canonical `material`).
3. **Inspect the 80 free icons as live references** (installed locally in `skill/tools/node_modules/jiggicons` via `npm ci --prefix "$KIT/tools"`):
   ```sh
   # Filter all 80 free icons by material, slug, or motion keyword
   node "$KIT/tools/motion.mjs" list-refs <material-or-keyword>
   # Inspect exact compiled layers, pivots, springs, and sound strikes
   node "$KIT/tools/motion.mjs" ref bell
   ```
   If the requested icon is one of the 80 free icons, study its live reference directly. Otherwise, inspect 1–3 similar free icons (same material or similar mechanical motion) to calibrate timing, anticipation, spring frequency/damping, and strike placement.
4. **Author & validate the spec:** Write a declarative JSON spec (`idea`, `ms`, `sound`, `body`, optional `parts`/`solid`/`dir`) and validate it against the real physics & audio engine in `runtime/`:
   ```sh
   node "$KIT/tools/motion.mjs" validate <spec.json> <slug>
   node "$KIT/tools/motion.mjs" compile <spec.json> <compiled.json>
   ```
   Ensure `Settle residue` is low (`<= 0.15`, ideally `< 0.05`) and stereo audio renders cleanly.
5. **Rig and wire into the target project:** Wrap each moving SVG part in `<g data-rig-layer="N" style="transform-box:view-box;transform-origin:X% Y%">` matching the spec origins, and play motion + spatial sound using the MIT-licensed runtime in `runtime/` (`index.js`, `audio.js`, `engine/*`).

## 6. Licensing

Only the 80 free Jiggicons (plus the bonus set) are in this repo. Rebuilding an
icon from a user-supplied image is fine for the user's own artwork or icons they
are licensed to reproduce; do not use this to clone the paid Jiggicons library.
