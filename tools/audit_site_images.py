#!/usr/bin/env python3
"""Audit site image formats, layout, and public references."""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
from collections import Counter
from pathlib import Path

from site_image_utils import (
    IMAGE_SUFFIXES,
    LEGACY_IMAGE_SUFFIXES,
    PUBLIC_ROOT,
    ROOT,
    SITE_IMAGE_SUFFIX,
    public_path,
    public_reference_errors,
    validate_avif,
)


REFERENCE_PATTERN = re.compile(
    r"(?<![\w./-])"
    r"((?:public/)?(?:resources|site-assets|shared|exams|tests|biochemistry|humanities|med|pathology|physiology|politics|surgery)"
    r"/[^\s\"'`<>]+?\.(?:avif|webp|jpe?g|png))",
    re.I,
)
TEXT_SUFFIXES = {".css", ".html", ".js", ".jsx", ".json", ".md", ".mjs", ".py", ".ts", ".tsx"}
SKIP_NAMES = {
    "audit_deployment_assets.py",
    "audit_site_images.py",
    "optimize_site_images.py",
    "site_image_utils.py",
}


def normalize_reference(value: str) -> str:
    reference = value.replace("\\", "/").lstrip("/")
    if reference.startswith("public/"):
        reference = reference[len("public/") :]
    return reference.rstrip(".,;:)]}")


def image_files(public: Path) -> list[Path]:
    return sorted(
        path
        for path in public.rglob("*")
        if path.is_file() and path.suffix.lower() in IMAGE_SUFFIXES
    )


def collect_references(root: Path) -> list[tuple[str, str]]:
    references: list[tuple[str, str]] = []
    for base in (root / "src", root / "tools"):
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if (
                not path.is_file()
                or path.suffix.lower() not in TEXT_SUFFIXES
                or path.name in SKIP_NAMES
            ):
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                continue
            for match in REFERENCE_PATTERN.finditer(text):
                reference = normalize_reference(match.group(1))
                if "${" in reference or "{" in reference or "}" in reference:
                    continue
                references.append((reference, path.relative_to(root).as_posix()))
    return references


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument(
        "--report-only",
        action="store_true",
        help="Return exit code 0 even when drift is found.",
    )
    parser.add_argument(
        "--skip-reference-check",
        action="store_true",
        help="Audit files only; do not scan src/tools path literals.",
    )
    parser.add_argument("--workers", type=int, default=16)
    parser.add_argument("--summary-only", action="store_true")
    args = parser.parse_args()

    root = args.root.resolve()
    public = root / "public"
    images = image_files(public)
    if not images:
        raise SystemExit(f"no site images found under {public}")

    def inspect(path: Path) -> dict:
        relative = path.relative_to(public).as_posix()
        return {
            "path": relative,
            "relative": relative,
            "suffix": path.suffix.lower(),
            "bytes": path.stat().st_size,
            "layout_errors": public_reference_errors(relative),
            "probe": validate_avif(path) if path.suffix.lower() == SITE_IMAGE_SUFFIX else None,
            "error": None,
        }

    def safe_inspect(path: Path) -> dict:
        try:
            return inspect(path)
        except Exception as exc:
            relative = path.relative_to(public).as_posix()
            return {
                "path": relative,
                "relative": relative,
                "suffix": path.suffix.lower(),
                "bytes": path.stat().st_size,
                "layout_errors": public_reference_errors(relative),
                "probe": None,
                "error": str(exc),
            }

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        rows = list(pool.map(safe_inspect, images))

    formats: Counter[str] = Counter()
    invalid_avif: list[dict[str, str]] = []
    legacy: list[str] = []
    layout_issues: list[dict[str, object]] = []
    total = 0
    avif_total = 0
    for row in rows:
        relative = row["relative"]
        total += row["bytes"]
        if row["suffix"] in LEGACY_IMAGE_SUFFIXES:
            legacy.append(relative)
        if row["layout_errors"]:
            layout_issues.append({"path": relative, "errors": row["layout_errors"]})
        if row["suffix"] != SITE_IMAGE_SUFFIX:
            formats[row["suffix"]] += 1
            continue
        if row["error"]:
            invalid_avif.append({"path": relative, "error": row["error"]})
            formats["invalid-avif"] += 1
            continue
        probe = row["probe"]
        avif_total += row["bytes"]
        formats["avif"] += 1
        if not probe or probe["width"] <= 0 or probe["height"] <= 0:
            invalid_avif.append({"path": relative, "error": "zero-sized image"})

    references: list[tuple[str, str]] = []
    missing: list[dict[str, str]] = []
    missing_resources: list[dict[str, str]] = []
    legacy_references: list[dict[str, str]] = []
    resource_references = 0
    if not args.skip_reference_check:
        references = collect_references(root)
        for reference, source in references:
            if reference.startswith("resources/"):
                resource_references += 1
                if not (root / reference).is_file():
                    missing_resources.append({"reference": reference, "source": source})
                continue
            path = public_path(reference)
            if not path.is_file():
                missing.append({"reference": reference, "source": source})
            if Path(reference).suffix.lower() != SITE_IMAGE_SUFFIX:
                legacy_references.append({"reference": reference, "source": source})

    drift = bool(
        legacy
        or invalid_avif
        or layout_issues
        or missing
        or missing_resources
        or legacy_references
    )
    result = {
        "images": len(images),
        "bytes": total,
        "mib": round(total / 1048576, 2),
        "avif_files": formats.get("avif", 0),
        "avif_bytes": avif_total,
        "avif_mib": round(avif_total / 1048576, 2),
        "formats": dict(sorted(formats.items())),
        "legacy_non_avif": len(legacy),
        "legacy_paths": [] if args.summary_only else legacy[:100],
        "invalid_avif": [] if args.summary_only else invalid_avif[:100],
        "layout_issue_count": len(layout_issues),
        "layout_issues": [] if args.summary_only else layout_issues[:100],
        "references_checked": len(references),
        "resource_references_checked": resource_references,
        "missing_references": [] if args.summary_only else missing[:100],
        "missing_reference_count": len(missing),
        "missing_resource_references": [] if args.summary_only else missing_resources[:100],
        "missing_resource_reference_count": len(missing_resources),
        "legacy_reference_count": len(legacy_references),
        "legacy_references": [] if args.summary_only else legacy_references[:100],
        "status": "drift" if drift else "ok",
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if drift and not args.report_only:
        raise SystemExit(1)


if __name__ == "__main__":
    main()