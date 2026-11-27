#!/usr/bin/env python3
"""Render every physiology lecture page referenced by the question bank."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from site_image_utils import render_pdf_page_avif


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA = ROOT / "src/data/physiology-data.json"
DEFAULT_OUT = ROOT / "public/physiology/lecture-pages"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA)
    parser.add_argument("--lecture-dir", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--pdftoppm", default="pdftoppm")
    parser.add_argument("--dpi", type=int, default=120)
    parser.add_argument("--crf", type=int, default=30)
    parser.add_argument("--only-missing", action="store_true")
    args = parser.parse_args()

    payload = json.loads(args.data.read_text(encoding="utf-8"))
    lecture_files = {item["id"]: args.lecture_dir / item["file"] for item in payload["lectures"]}
    references = set()
    for group in payload["groups"]:
        for row in group.get("stems") or [group]:
            evidence = row.get("lectureEvidence") or group.get("lectureEvidence")
            if evidence:
                references.add((evidence["lectureId"], int(evidence["page"])))
    args.out.mkdir(parents=True, exist_ok=True)

    rendered = 0
    skipped = 0
    for lecture_id, page in sorted(references):
        source = lecture_files[lecture_id]
        output = args.out / f"{lecture_id}-page-{page:02d}.avif"
        if args.only_missing and output.is_file():
            skipped += 1
            continue
        render_pdf_page_avif(
            source,
            page,
            output,
            pdftoppm=args.pdftoppm,
            dpi=args.dpi,
            crf=args.crf,
        )
        rendered += 1
    print({"referenced_pages": len(references), "rendered": rendered, "skipped": skipped, "out": str(args.out)})


if __name__ == "__main__":
    main()
