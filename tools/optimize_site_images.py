#!/usr/bin/env python3
"""Convert legacy public site images to AVIF with ffmpeg.

The optimizer never uses PIL. It converts PNG/JPEG/WebP files under
``public/`` to a sibling ``.avif`` file, validates the generated AVIF, and can
optionally update path literals and remove the source image after success.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from site_image_utils import (
    LEGACY_IMAGE_SUFFIXES,
    PUBLIC_ROOT,
    ROOT,
    SITE_IMAGE_SUFFIX,
    convert_to_avif,
    public_reference_errors,
    validate_avif,
)


TEXT_SUFFIXES = {
    ".css",
    ".html",
    ".js",
    ".jsx",
    ".json",
    ".md",
    ".mjs",
    ".py",
    ".ts",
    ".tsx",
}
SKIP_DIRS = {
    ".git",
    ".next",
    ".wrangler",
    "dist",
    "dist-pages",
    "node_modules",
    "refactor",
    "resources",
    "tmp",
}


def iter_text_files(root: Path):
    for base in (root / "src", root / "tools", root / "tests"):
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
                continue
            relative = path.relative_to(root)
            if any(part in SKIP_DIRS for part in relative.parts):
                continue
            yield path


def update_references(root: Path, mapping: dict[str, str]) -> int:
    changed = 0
    for path in iter_text_files(root):
        try:
            original = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        updated = original
        for old, new in mapping.items():
            updated = updated.replace(old, new)
        if updated != original:
            path.write_text(updated, encoding="utf-8")
            changed += 1
    return changed


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--crf", type=int, default=30)
    parser.add_argument("--preset", default="6")
    parser.add_argument("--max-width", type=int, default=1600)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument(
        "--keep-source",
        action="store_true",
        help="Keep the legacy source image after successful AVIF validation.",
    )
    parser.add_argument(
        "--update-references",
        action="store_true",
        help="Replace legacy public path literals under src/tools/tests.",
    )
    args = parser.parse_args()

    root = args.root.resolve()
    public = root / "public"
    sources = sorted(
        path
        for path in public.rglob("*")
        if path.is_file() and path.suffix.lower() in LEGACY_IMAGE_SUFFIXES
    )
    if not sources:
        existing = sorted(
            path for path in public.rglob("*")
            if path.is_file() and path.suffix.lower() == SITE_IMAGE_SUFFIX
        )
        invalid = []
        for path in existing:
            try:
                validate_avif(path)
            except Exception as exc:
                invalid.append({"path": path.relative_to(public).as_posix(), "error": str(exc)})
        print(json.dumps({
            "converted": 0,
            "exists": len(existing),
            "invalid_existing": invalid[:100],
            "message": "no PNG/JPEG/WebP site images found",
            "dry_run": args.dry_run,
        }, ensure_ascii=False, indent=2))
        return

    mapping: dict[str, str] = {}
    converted = 0
    skipped = 0
    layout_warnings = []
    failures = []
    before_total = 0
    after_total = 0
    source_total = 0

    for source in sources:
        target = source.with_suffix(SITE_IMAGE_SUFFIX)
        old_relative = source.relative_to(public).as_posix()
        new_relative = target.relative_to(public).as_posix()
        mapping[old_relative] = new_relative
        source_total += source.stat().st_size
        errors = public_reference_errors(new_relative)
        if errors:
            layout_warnings.append({"path": new_relative, "errors": errors})
        if args.dry_run:
            continue
        try:
            if target.exists():
                validate_avif(target)
                skipped += 1
            else:
                before_total += source.stat().st_size
                convert_to_avif(
                    source,
                    target,
                    crf=args.crf,
                    preset=args.preset,
                    max_width=args.max_width,
                )
                after_total += target.stat().st_size
                converted += 1
            if not args.keep_source:
                source.unlink()
        except Exception as exc:
            failures.append({"source": old_relative, "target": new_relative, "error": str(exc)})

    reference_files_changed = 0
    if args.update_references and not args.dry_run:
        reference_files_changed = update_references(root, mapping)

    result = {
        "converted": converted,
        "exists": skipped,
        "failed": len(failures),
        "source_files": len(sources),
        "source_bytes": source_total,
        "source_mib": round(source_total / 1048576, 2),
        "before_bytes": before_total,
        "after_bytes": after_total,
        "after_mib": round(after_total / 1048576, 2),
        "crf": args.crf,
        "preset": args.preset,
        "max_width": args.max_width,
        "dry_run": args.dry_run,
        "kept_sources": args.keep_source,
        "reference_files_changed": reference_files_changed,
        "layout_warning_count": len(layout_warnings),
        "layout_warnings": layout_warnings[:100],
        "failures": failures,
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()