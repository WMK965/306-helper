#!/usr/bin/env python3
"""Render the reviewed physiology collection pages, including annotations.

Usage: python tools/render_physiology_collection_pages.py /path/to/collection.pdf
The checked manifest fixes the mapping from split-lecture pages to the collection.
Poppler renders annotations by default; ffmpeg then emits validated AVIF files.
"""

import argparse
import hashlib
import json
import re
from pathlib import Path

from site_image_utils import public_path, render_pdf_page_avif


ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "tools/assets/collection-lecture-pages.json"



def target_reference(item: dict) -> str:
    """Normalize old per-lecture collection paths to the collection layout."""
    reference = item["image"].replace("\\", "/")
    match = re.fullmatch(
        r"physiology/lecture-pages/collection-([0-9a-f]+)-page-(\d+)\.(?:avif|webp)",
        reference,
    )
    if match:
        return f"physiology/lecture-collections/collection-{match.group(1)}/page-{match.group(2)}.avif"
    return str(Path(reference).with_suffix(".avif"))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    parser.add_argument("--manifest", type=Path, default=MANIFEST)
    parser.add_argument("--only-missing", action="store_true")
    parser.add_argument("--pdftoppm", default="pdftoppm")
    parser.add_argument("--crf", type=int, default=30)
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    if hashlib.sha256(args.pdf.read_bytes()).hexdigest() != manifest["sourceSha256"]:
        raise SystemExit("Source PDF differs from the reviewed collection; recheck the page mapping.")

    pages = manifest["pages"].values() if isinstance(manifest["pages"], dict) else manifest["pages"]
    for item in pages:
        target = public_path(target_reference(item))
        if args.only_missing and target.exists():
            continue
        render_pdf_page_avif(
            args.pdf,
            item["collectionPage"],
            target,
            pdftoppm=args.pdftoppm,
            dpi=manifest["renderDpi"],
            crf=args.crf,
        )
        print(f"{item['collectionPage']}: {target.name}", flush=True)


if __name__ == "__main__":
    main()