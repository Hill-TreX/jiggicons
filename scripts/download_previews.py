"""Download Jiggicons preview cards by category. Requires Pillow and curl."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import re
import subprocess
import sys
from tempfile import NamedTemporaryFile

from PIL import Image


def fetch(route):
    return subprocess.check_output([
        "curl", "-fsSL", "--max-time", "25", "--retry", "2",
        "https://jiggicons.com/" + route,
    ])


def links(route, prefix):
    html = fetch(route).decode()
    names = set(re.findall(r'href="/icons/' + prefix + r'([a-zA-Z0-9_-]+)"', html))
    if not names:
        raise SystemExit(f"No matching links at /{route}. Check the catalog layout.")
    return sorted(names)


def valid(data):
    try:
        with Image.open(BytesIO(data), formats=["PNG"]) as image:
            if image.size != (1200, 630):
                return False
            image.verify()
        return True
    except (OSError, SyntaxError, ValueError):
        return False


def save(path):
    try:
        if path.exists() and valid(path.read_bytes()):
            return "skipped"
        data = fetch("icon-preview/" + path.stem)
        if not valid(data):
            raise ValueError("Invalid preview PNG")
        with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
            pending = Path(temp.name)
            try:
                temp.write(data)
                temp.close()
                pending.replace(path)
            finally:
                pending.unlink(missing_ok=True)
        return "saved"
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"{path}: {error}", file=sys.stderr)
        return "failed"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "preview")
    parser.add_argument("--category", help="Only download this category slug")
    args = parser.parse_args()
    categories = links("icons", "category/")
    if args.category:
        if args.category not in categories:
            parser.error("Choose from " + ", ".join(categories))
        categories = [args.category]

    total = Counter()
    with ThreadPoolExecutor(max_workers=8) as pool:
        for category in categories:
            names = links("icons/category/" + category, "")
            folder = args.output / category
            folder.mkdir(parents=True, exist_ok=True)
            counts = Counter(pool.map(save, (folder / (n + ".png") for n in names)))
            total.update(counts)
            print(category, dict(counts), flush=True)
    print("Total", dict(total))
    return int(bool(total["failed"]))


if __name__ == "__main__":
    sys.exit(main())
