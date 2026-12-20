# Jiggicons

## Recommended model

We recommend **GPT-6.3 Astra Light** when using the [Jiggicons SVG Builder skill](skill/SKILL.md) to recreate icons from previews. We used it to build most of the icons added to this repository. For consistent results, compare each SVG with its original preview and aim for a 96–100% match.

## Find an icon by what it does

From the repository root with Node 18 or newer and a system font installed, run

```sh
npm ci --prefix skill/tools
node skill/tools/icon.cjs browse "inline mode answers"
node skill/tools/icon.cjs browse "bell,logout" glass
node skill/tools/icon.cjs browse "=mention-brackets" glass
```

Open the printed PNG paths to see numbered Glass previews. The local JSON index records each selection’s name, category path and available SVGs. Use a leading `=` for an exact name. See the [skill](skill/SKILL.md) for verification and project integration.

Example prompt for an agent

> Use the Jiggicons SVG Builder skill. Show me Glass icons for Drip Sequence. Recommend one and include the numbered grid in your reply. Wait for my selection.

Then say “Build #2 in all five styles” or “Use #2 in my sidebar in Glass.”

To compare an existing icon against its original preview, run `node skill/tools/icon.cjs verify mention-brackets`. Open the printed PNG for a labeled comparison of all five styles. Append `glass` to check only that style. Each requested SVG must exist and score at least 96%. Review the image as well.

## Included icons

Jiggicons bonus: 20 everyday icons, free to use in personal and commercial projects.
Each icon is a 24 by 24 SVG in outline, solid, duotone, glass and tonal.
Main SVG files live in `icons/<style>/<name>.svg`. The 20 bonus icons are included here.

Use with care. Side effects include hovering every icon twice and clicking just to hear the click.

The full set has 6,059 icons in all five styles, each with its own motion and sound,
plus React, Vue, Flutter, SwiftUI and Compose components, a CLI and an MCP server:
https://jiggicons.com

Download preview cards
----------------------
With Python 3.9+ and curl installed, run from the repository root

    python3 -m pip install Pillow
    python3 scripts/download_previews.py

The script discovers categories and saves 1200×630 PNGs under `preview/<category>/`.
Rerun to skip valid files and retry missing or damaged previews. Failed downloads
produce a nonzero exit status. To save one category in a different folder, run

    python3 scripts/download_previews.py --category arrows-and-navigation --output ./cards

## Motion and spatial sound

- **`animation/descriptions.json`** and **`sound/descriptions.json`** store the `How it moves` and `How it sounds` descriptions (mapped to the 20 procedural foley materials) for all 6,059 catalog icons. Refresh them with `python3 scripts/download_descriptions.py`.
- **`runtime/`** contains the MIT-licensed spring-motion and procedural spatial Web Audio engine (`runtime/LICENSE`).
- **`skill/tools/motion.mjs`** inspects the 80 free icons from the locally installed `jiggicons` dependency (`npm ci --prefix skill/tools`) as live references and validates/compiles new motion + sound specs:

```sh
node skill/tools/icon.cjs info bell
node skill/tools/motion.mjs list-refs brass
node skill/tools/motion.mjs ref bell
node skill/tools/motion.mjs validate path/to/spec.json my-icon
```

See [skill/references/motion-and-sound.md](skill/references/motion-and-sound.md) for the full authoring guide.
