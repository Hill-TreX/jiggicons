# Jiggicons

## Recommended model

We recommend **GPT-6.3 Astra Light** when using the [Jiggicons SVG Builder skill](skill/SKILL.md) to recreate icons from previews. We used it to build most of the icons added to this repository. For consistent results, compare each SVG with its original preview and aim for a 96–100% match.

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
