# Motion & Spatial Sound Authoring Reference

This reference explains how to rig any 24×24 SVG icon, author a declarative spring-physics animation and procedural spatial sound spec from `animation/descriptions.json` and `sound/descriptions.json`, validate it with `skill/tools/motion.mjs`, and play it using the MIT-licensed runtime in `runtime/`.

---

## 1. Quick Workflow for Any Icon

1. **Read the icon's description:**
   ```sh
   node "$KIT/tools/icon.cjs" info <slug>
   ```
   This prints the icon's SVG availability, preview path, **`How it moves`**, **`How it sounds`**, canonical **`material`**, and whether it is one of the 80 free live references.
2. **Study similar live references from the 80 free icons** (installed via `npm ci --prefix "$KIT/tools"`):
   ```sh
   node "$KIT/tools/motion.mjs" list-refs <material-or-keyword>
   node "$KIT/tools/motion.mjs" ref bell
   node "$KIT/tools/motion.mjs" ref rocket
   node "$KIT/tools/motion.mjs" ref heart
   ```
   Use the 80 free icons as live calibration examples for timing, pivot origins, spring frequencies/damping, anticipation, and strike placement.
3. **Author a declarative `motion-spec` JSON** (schema below).
4. **Validate & compile with the real physics + audio engine:**
   ```sh
   node "$KIT/tools/motion.mjs" validate <spec.json> <slug>
   node "$KIT/tools/motion.mjs" compile <spec.json> <compiled.json>
   ```
   Confirm `Settle residue` is low (`<= 0.15`, ideally `< 0.05`) and that the stereo audio renders cleanly without warnings.
5. **Rig the SVG layers** (`data-rig-layer` + `transform-origin`) and play with `runtime/index.js`.

---

## 2. SVG Layer Rigging (`24x24` Artboard)

Each moving layer is a `<g>` wrapped with `data-rig-layer="<index>"` and a pivot matching its `origin: [ox, oy]` in the 24×24 viewBox:

```xml
<g data-rig-layer="0" style="transform-box:view-box;transform-origin:50% 13.33%">
  <!-- Child layer nested inside parent layer 0 -->
  <g data-rig-layer="1" style="transform-box:view-box;transform-origin:50% 41.67%">
    <path d="..." />
  </g>
</g>
```

- `transform-origin` percentages: `X% = (ox / 24) * 100`, `Y% = (oy / 24) * 100`.
- Layer `0` is always `body`; `parts[0]` is layer `1`, `parts[1]` is layer `2`, and so on (up to 8 parts).
- When a part has `"parent": "body"` (or an earlier part name), nest its `<g data-rig-layer>` inside that parent's `<g>` in the SVG so transforms compose hierarchically.
- **Variant mapping:** `glass` and `tonal` use `solid`'s rig (falling back to `outline`); `duotone` uses `outline`'s rig.

---

## 3. Declarative Motion Spec Schema (`runtime/engine/motion-spec.mjs`)

```json
{
  "idea": "The bell swings from its crown; the clapper lags and strikes the rim.",
  "ms": 1100,
  "dir": [-1, 0],
  "sound": [
    { "m": "brass", "t": 0.105, "v": 1 },
    { "m": "brass", "t": 0.36, "v": 0.35, "p": 1.002 }
  ],
  "body": {
    "origin": [12, 3.2],
    "r": {
      "push": [[-22, 0, 0.13], [8, 0.17, 0.3]],
      "spring": [3.6, 0.25]
    }
  },
  "parts": [
    {
      "name": "clapper",
      "layers": ["clapper"],
      "parent": "body",
      "origin": [12, 10],
      "r": {
        "follow": "body.r",
        "spring": [3.2, 0.32],
        "relative": true
      }
    }
  ]
}
```

### Top-Level Fields
- `idea` *(required)*: Plain-English description of the physical motion (≥ 12 characters).
- `ms` *(required)*: Integer duration from **`400` to `1800`** ms (leave 500–800 ms tail for springs to settle).
- `dir` *(optional)*: Primary travel direction `[dx, dy]` with values in `-1, 0, 1`.
- `sound` *(required)*: `1` to `6` strikes `{ "m": material, "t": seconds, "v"?: 0..1, "p"?: 0.5..2 }`.
- `body` *(required if no parts move)*: Root layer `0` track (`origin` defaults to `[12, 12]`).
- `parts` *(optional)*: Up to `8` part tracks. Each needs `name` (lowercase word, not `"body"`), one selector (`layers`, `pick` polygon, or `islands`), optional `parent`, `origin`, and channels.
- `solid` *(optional)*: `{ body?, parts? }` override for `solid`, `glass`, and `tonal` variants.

### The 6 Channels (Evaluated in Strict Order)
| Channel | Meaning | Range | CSS / WAAPI Effect |
| :--- | :--- | :--- | :--- |
| `x`, `y` | Translation in 24-unit grid | `±26` | `translate(x/24*100%, y/24*100%)` |
| `r` | Rotation in degrees | `±720` | `rotate(r deg)` |
| `sq` | Squash & stretch | `±0.6` | `sx = (1 + s) * (1 + sq)`, `sy = (1 + s) * (1 - sq)` *(negative = tall stretch, positive = wide squash)* |
| `s` | Uniform scale offset | `±1.5` | `scale = 1 + s` |
| `o` | Opacity offset | `±1.0` | `opacity = clamp(1 + o, 0, 1)` |

### Drivers & Spring Physics
Each channel has **either** explicit impulses (`push` / `hold` / `turn`) **or** `follow`, plus an optional `spring`:

- **`push: [[amount, start, end], ...]`** *(1–8 entries)*: Smooth $\sin^2$ bump rising to `amount` and returning to `0`.
- **`hold: [[amount, start, end, ramp], ...]`**: Smooth $\sin^2$ ease-up over `ramp` s, constant plateau, then ease-down over `ramp` s before `end` (great for lids, doors, drawers).
- **`turn: [[amount, start, end], ...]`** *(`r` only)*: Smoothstep $u^2(3 - 2u)$ that stays rotated. Sum must equal $360^\circ$ or $360^\circ / n$ ($n \le 12$) so end pose matches rest pose.
- **`follow: "layer.channel"`** *(optional `gain` in `[-20, 20]`, `relative: true|false`)*: Tracks an earlier layer (or an earlier channel on the same layer in order `x, y, r, sq, s, o`).
  - Use **`relative: true`** on nested child parts so the child chases its parent in world space via its own spring, then subtracts the parent's motion for natural lag, whip, and overshoot.
- **`spring: [frequencyHz, dampingRatio]`**: `frequency ∈ [0.8, 16]`, `damping ∈ [0.08, 2]`. Integrated at 120 Hz (4 substeps/frame) and sampled to 60 Hz WAAPI keyframes with the final frame snapped to rest.

### Spring Feel Presets
| Feel | `[freqHz, damping]` | Typical Uses |
| :--- | :--- | :--- |
| Snappy / crisp click | `[7.0–9.0, 0.45–0.60]` | Buttons, switches, toggles, charts, badges |
| Bouncy / playful | `[5.0–6.5, 0.30–0.42]` | Pop-ins, balls, hearts, bubbles, launches |
| Swinging / pendulum | `[3.0–4.0, 0.22–0.32]` | Bells, hanging tags, wind chimes, wipers |
| Heavy / damped settle | `[3.5–5.0, 0.55–0.75]` | Folders, boxes, lids, stones, heavy landings |

---

## 4. Procedural Spatial Sound (`runtime/engine/library-sfx.mjs`, `sound-space.mjs`, `stereo-stage.mjs`)

No audio files are needed. The runtime synthesizes 44.1 kHz stereo PCM directly from `motion.sound` and tracks the icon's 60 Hz center-of-mass trajectory in 3D space (constant-power pan, 0.45 ms ITD, material-dependent stereo width, distance attenuation + air absorption, and travel-lead panning for `air`).

### All 20 Valid Materials (`m`)
| Material | Website Phrase (`sound/descriptions.json`) | Width | Character & Best Uses |
| :--- | :--- | :--- | :--- |
| `plastic` | `a short plastic tap` | `0.20` | Short, slightly hollow tap — UI controls, bars, casings |
| `blip` | `a clean digital click` | `0.25` | Clean pitched digital click (never a beep) — charts, screens, code |
| `paper` | `a soft paper pat` | `0.20` | Soft fingertip pat — documents, mail, calendars, cards |
| `metal` | `a solid metal click` | `0.30` | Solid low latch click — locks, tools, switches, clasps |
| `tick` | `a dry clock tick` | `0.10` | Tiny dry escapement "tic" — clocks, dials, gears, ratchets |
| `air` | `a soft puff of air` | `0.30` | Soft round puff *(auto travel-lead panned)* — rockets, planes, sends, arrows |
| `wood` | `a warm wooden tok` | `0.15` | Warm, round "tok" — blocks, frames, knocks, handles |
| `cloth` | `a soft, muted pat` | `0.15` | Muted soft pat — fabric, bags, cushions, soft landings |
| `glass` | `a clear glass tink` | `0.50` | Clear short "tink" — glass, crystals, sparkles, cups |
| `cardboard` | `a hollow, roomy thud` | `0.20` | Hollow roomy thud — folders, boxes, packages, lids |
| `rubber` | `a springy rubber bounce` | `0.15` | Dull springy thump — balls, tires, bouncy rebounds |
| `water` | `a water droplet` | `0.40` | Soft lifting "plip" — drops, rain, liquids |
| `bubble` | `a round bubble pop` | `0.35` | Round lifting pop — chat messages, bubbles, pop-ins |
| `stone` | `a dense stone knock` | `0.10` | Dense low ceramic/stone knock — rocks, mugs, heavy hits |
| `leaf` | `a light, leafy flick` | `0.25` | Light soft flick — leaves, wings, feathers |
| `heartbeat` | `a low heartbeat thump` | `0.00` | Low membrane thump — hearts, pulses, health |
| `brass` | `a small desk bell` | `0.55` | Soft desk bell with gentle beating — bells, alarms, chimes |
| `coin` | `a bright coin ting` | `0.45` | Soft metallic "ting" — coins, keys, medals, money |
| `shutter` | `a camera shutter` | `0.20` | Double mechanical click + blade brush — cameras, screenshots |
| `spring` | `a gentle spring doink` | `0.35` | Soft wobbling "doink" — springs, coils, whiskers, rebounds |

### Choreography & Timing Rules
1. **Anticipation first (`0..0.08–0.12 s`):** Pull slightly opposite the main motion (e.g. squat `s: -0.05` or wind back `x: -0.6`) before the primary push.
2. **Place sound at impact, not `t = 0`:** Main strike typically lands around `0.08–0.14 s` (right as the main impulse peaks or parts collide).
3. **Add a softer secondary strike when appropriate:** Rebounds, second heartbeats, or settling clicks use `v: 0.30–0.50` and a subtle pitch shift `p: 0.92–1.08`.
4. **Match `sound/descriptions.json`:** Always start from the icon's documented `material` in `sound/descriptions.json`.

---

## 5. Playing in a Project with `runtime/`

```js
import { toSvg, play, bindTrigger } from './runtime/index.js';

// icon = { id: 'my-icon', svg: { glass: { markup, mass } }, motion: compiledMotion }
container.innerHTML = toSvg(icon, { variant: 'glass', size: 24 });
const cleanup = bindTrigger(container, 'hover', () =>
  play(container, icon, { variant: 'glass', sound: true })
);
```
