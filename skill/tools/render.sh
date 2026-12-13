#!/usr/bin/env bash
# Render the 5 style SVGs of an icon to PNG so they can be compared with the source image.
# Usage (from the repo root): skill/tools/render.sh <icon-name> [px=192]
set -euo pipefail
name="${1:?icon name, e.g. column-arrow-right}"
px="${2:-192}"
out="${TMPDIR:-/tmp}/jiggicons-render/$name"
mkdir -p "$out"
for style in outline solid duotone tonal glass; do
  f="icons/$style/$name.svg"
  [ -f "$f" ] || { echo "missing $f" >&2; continue; }
  rsvg-convert -w "$px" -h "$px" -b white "$f" -o "$out/$style.png"
  echo "$out/$style.png"
done
