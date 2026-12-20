"""Extract 'How it moves' and 'How it sounds' text for all Jiggicons icons."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import html
import json
from pathlib import Path
import re
import sys
import threading
import time

import requests
from requests.adapters import HTTPAdapter


ROOT = Path(__file__).resolve().parents[1]
BASE_URL = "https://jiggicons.com/icons/"
DT_RE_CACHE = {}

_local = threading.local()


def get_session():
    session = getattr(_local, "session", None)
    if session is None:
        session = requests.Session()
        adapter = HTTPAdapter(pool_connections=4, pool_maxsize=4)
        session.mount("https://", adapter)
        session.headers.update({"User-Agent": "Mozilla/5.0 (compatible; JiggiconsIndex/1.0)"})
        _local.session = session
    return session


def extract_dd(raw, label):
    pat = DT_RE_CACHE.get(label)
    if pat is None:
        pat = re.compile(r"<dt>" + re.escape(label) + r"</dt>\s*<dd>(.*?)</dd>", re.S)
        DT_RE_CACHE[label] = pat
    m = pat.search(raw)
    if not m:
        return None
    s = re.sub(r"<!--.*?-->", "", m.group(1), flags=re.S)
    s = re.sub(r"<[^>]+>", "", s)
    return html.unescape(re.sub(r"\s+", " ", s)).strip()


MATERIAL_MAP = {
    "a short plastic tap": "plastic",
    "a clean digital click": "blip",
    "a soft paper pat": "paper",
    "a solid metal click": "metal",
    "a dry clock tick": "tick",
    "a soft puff of air": "air",
    "a warm wooden tok": "wood",
    "a soft, muted pat": "cloth",
    "a clear glass tink": "glass",
    "a hollow, roomy thud": "cardboard",
    "a springy rubber bounce": "rubber",
    "a water droplet": "water",
    "a round bubble pop": "bubble",
    "a dense stone knock": "stone",
    "a light, leafy flick": "leaf",
    "a low heartbeat thump": "heartbeat",
    "a small desk bell": "brass",
    "a bright coin ting": "coin",
    "a camera shutter": "shutter",
    "a gentle spring doink": "spring",
}


def extract_material_phrase(sounds):
    if not sounds:
        return None
    m = re.match(r"^Like\s+(.+?),\s+placed in space", sounds)
    return m.group(1).strip() if m else None


def fetch_icon(category, slug, retries=3):
    url = BASE_URL + slug
    session = get_session()
    last_err = None
    for attempt in range(retries):
        try:
            resp = session.get(url, timeout=20)
            if resp.status_code == 429:
                wait = min(30, 2 ** (attempt + 1))
                time.sleep(wait)
                last_err = f"HTTP 429"
                continue
            if resp.status_code == 404:
                return slug, category, None, None, "HTTP 404"
            resp.raise_for_status()
            raw = resp.text
            moves = extract_dd(raw, "How it moves")
            sounds = extract_dd(raw, "How it sounds")
            return slug, category, moves, sounds, None
        except Exception as exc:
            last_err = str(exc)
            time.sleep(0.5 * (attempt + 1))
    return slug, category, None, None, last_err


def load_json(path):
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return {}


def save_atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    ordered = {k: data[k] for k in sorted(data)}
    tmp.write_text(json.dumps(ordered, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(path)


def discover_from_previews(preview_dir, only_category=None):
    items = []
    for cat_dir in sorted(p for p in preview_dir.iterdir() if p.is_dir()):
        if only_category and cat_dir.name != only_category:
            continue
        for png in sorted(cat_dir.glob("*.png")):
            items.append((cat_dir.name, png.stem))
    return items


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-dir", type=Path, default=ROOT / "preview")
    parser.add_argument("--animation-out", type=Path, default=ROOT / "animation" / "descriptions.json")
    parser.add_argument("--sound-out", type=Path, default=ROOT / "sound" / "descriptions.json")
    parser.add_argument("--category", help="Only fetch icons in this category")
    parser.add_argument("--workers", type=int, default=16)
    parser.add_argument("--limit", type=int, default=0, help="Limit icons for testing (0 = all)")
    args = parser.parse_args()

    items = discover_from_previews(args.preview_dir, args.category)
    if args.limit > 0:
        items = items[:args.limit]

    anim_data = load_json(args.animation_out)
    sound_data = load_json(args.sound_out)

    todo = [
        (cat, slug)
        for cat, slug in items
        if slug not in anim_data or slug not in sound_data or not anim_data[slug].get("moves")
    ]
    print(f"Total icons: {len(items)} | Already cached: {len(items) - len(todo)} | To fetch: {len(todo)}", flush=True)
    if not todo:
        return 0

    t0 = time.time()
    done = 0
    failed = []

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = {pool.submit(fetch_icon, cat, slug): (cat, slug) for cat, slug in todo}
        for fut in as_completed(futures):
            slug, category, moves, sounds, err = fut.result()
            done += 1
            if err:
                failed.append((slug, err))
            else:
                anim_data[slug] = {
                    "category": category,
                    "moves": moves,
                }
                sound_data[slug] = {
                    "category": category,
                    "sounds": sounds,
                    "material_phrase": (phrase := extract_material_phrase(sounds)),
                    "material": MATERIAL_MAP.get(phrase),
                }
            if done % 250 == 0 or done == len(todo):
                save_atomic(args.animation_out, anim_data)
                save_atomic(args.sound_out, sound_data)
                elapsed = time.time() - t0
                rate = done / max(elapsed, 0.001)
                print(f"Progress: {done}/{len(todo)} ({rate:.1f}/s) | failed: {len(failed)}", flush=True)

    print(f"Finished in {time.time() - t0:.1f}s | saved: {len(anim_data)} | failed: {len(failed)}", flush=True)
    if failed:
        print("Sample failures:", failed[:10], file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
