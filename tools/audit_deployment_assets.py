#!/usr/bin/env python3
"""Read-only audit for public/resources images and the Pages build output."""

from __future__ import annotations

import argparse
import concurrent.futures
import gzip
import hashlib
import json
import os
import re
import shutil
import subprocess
import tarfile
import tempfile
from collections import Counter, defaultdict
from pathlib import Path

from site_image_utils import (
    IMAGE_SUFFIXES,
    LEGACY_IMAGE_SUFFIXES,
    ROOT,
    SITE_IMAGE_SUFFIX,
    executable,
    probe_image,
    public_reference_errors,
    validate_avif,
)


TEXT_SUFFIXES = {".js", ".jsx", ".json", ".mjs", ".py", ".ts", ".tsx"}
IMAGE_REFERENCE = re.compile(
    r"(?<![\w.-])((?:public/)?(?:site-assets|shared|exams|tests|biochemistry|humanities|med|pathology|physiology|politics|surgery)"
    r"/[^\s\"'`<>]+?\.(?:avif|png|jpe?g|webp))",
    re.I,
)
SKIP_REFERENCE_FILES = {
    "audit_deployment_assets.py",
    "audit_site_images.py",
    "optimize_site_images.py",
    "site_image_utils.py",
}


def mib(value: int) -> float:
    return round(value / 1048576, 3)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def normalize_reference(value: str) -> str:
    normalized = value.replace("\\", "/").lstrip("/")
    if normalized.startswith("public/"):
        normalized = normalized[len("public/") :]
    return normalized.rstrip(".,;:)]}")


def image_reference(value: str) -> str | None:
    normalized = normalize_reference(value)
    if Path(normalized).suffix.lower() in IMAGE_SUFFIXES and "/" in normalized:
        return normalized
    return None


def walk_values(value, references: list[str]) -> None:
    if isinstance(value, str):
        reference = image_reference(value)
        if reference:
            references.append(reference)
    elif isinstance(value, dict):
        for nested in value.values():
            walk_values(nested, references)
    elif isinstance(value, list):
        for nested in value:
            walk_values(nested, references)


def load_runtime_js_references(root: Path) -> list[str]:
    node = shutil.which("node")
    if not node:
        raise RuntimeError("node is required to evaluate JavaScript data modules")
    data_dir = root / "src" / "data"
    modules = sorted(path for path in data_dir.iterdir() if path.suffix in {".js", ".mjs"})
    if not modules:
        return []
    module_urls = [path.resolve().as_uri() for path in modules]
    program = """
const urls = JSON.parse(process.argv[1]);
const refs = [];
const seen = new WeakSet();
function walk(value) {
  if (typeof value === 'string') {
    if (/^[^/]+(?:\\/[^/]+)+\\.(?:avif|png|jpe?g|webp)$/i.test(value)) refs.push(value.replace(/^\\/+/, ''));
    return;
  }
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  for (const nested of Object.values(value)) walk(nested);
}
for (const url of urls) walk(await import(url));
process.stdout.write(JSON.stringify(refs));
"""
    completed = subprocess.run(
        [node, "--input-type=module", "-e", program, json.dumps(module_urls)],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        cwd=root,
    )
    return json.loads(completed.stdout)


def collect_references(root: Path) -> tuple[list[str], list[str]]:
    runtime: list[str] = []
    data_dir = root / "src" / "data"
    for path in sorted(data_dir.glob("*.json")):
        walk_values(json.loads(path.read_text(encoding="utf-8")), runtime)
    runtime.extend(load_runtime_js_references(root))

    lexical: list[str] = []
    for base in (root / "src", root / "tools"):
        if not base.exists():
            continue
        for path in base.rglob("*"):
            if (
                not path.is_file()
                or path.suffix.lower() not in TEXT_SUFFIXES
                or path.name in SKIP_REFERENCE_FILES
            ):
                continue
            try:
                text = path.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                continue
            lexical.extend(
                normalize_reference(match.group(1))
                for match in IMAGE_REFERENCE.finditer(text)
                if "${" not in match.group(1) and "{" not in match.group(1)
            )
    return runtime, lexical


def decoded_pixel_digest(path: Path, probe: dict) -> str:
    command = [
        executable("ffmpeg"),
        "-hide_banner",
        "-loglevel",
        "error",
        "-nostdin",
        "-i",
        str(path),
        "-frames:v",
        "1",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgba",
        "pipe:1",
    ]
    process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    digest = hashlib.sha256()
    digest.update(f"{probe['width']}x{probe['height']}:RGBA:".encode())
    assert process.stdout is not None
    for chunk in iter(lambda: process.stdout.read(1024 * 1024), b""):
        digest.update(chunk)
    stderr = process.stderr.read().decode("utf-8", "replace") if process.stderr else ""
    if process.wait():
        raise RuntimeError(f"ffmpeg decode failed for {path}: {stderr.strip()}")
    return digest.hexdigest()


def directory_stats(base: Path) -> list[dict]:
    if not base.exists():
        return []
    stats = []
    directories = [base, *sorted(path for path in base.rglob("*") if path.is_dir())]
    for directory in directories:
        files = [path for path in directory.rglob("*") if path.is_file()]
        relative = "." if directory == base else directory.relative_to(base).as_posix()
        size = sum(path.stat().st_size for path in files)
        stats.append({
            "directory": relative,
            "files": len(files),
            "bytes": size,
            "mib": mib(size),
        })
    return stats


def compressed_subtree_size(base: Path, directory: Path) -> int:
    # NamedTemporaryFile remains open on Windows, which prevents tarfile from
    # reopening it. Use a TemporaryDirectory-owned path instead.
    with tempfile.TemporaryDirectory(prefix="asset-audit-") as temporary:
        archive_path = Path(temporary) / "subtree.tar.gz"
        with tarfile.open(archive_path, "w:gz", compresslevel=6) as archive:
            archive.add(directory, arcname=directory.relative_to(base.parent).as_posix())
        return archive_path.stat().st_size


def artifact_directory_stats(dist: Path) -> list[dict]:
    stats = directory_stats(dist)
    if not stats:
        return []
    by_name = {item["directory"]: item for item in stats}
    selected = [dist]
    selected.extend(path for path in dist.iterdir() if path.is_dir())
    for root_name in ("client", "server"):
        area = dist / root_name
        if area.exists():
            selected.extend(path for path in area.iterdir() if path.is_dir())
    for directory in selected:
        key = "." if directory == dist else directory.relative_to(dist).as_posix()
        by_name[key]["standalone_archive_bytes"] = compressed_subtree_size(dist, directory)
        by_name[key]["standalone_archive_mib"] = mib(by_name[key]["standalone_archive_bytes"])
    return stats


def js_stats(dist: Path) -> dict:
    result = {}
    areas = {
        "client": dist / "client",
        "server": dist / "server",
        "server_ssr": dist / "server" / "ssr",
    }
    for label, area in areas.items():
        files = sorted(area.rglob("*.js")) if area.exists() else []
        raw = sum(path.stat().st_size for path in files)
        compressed = sum(len(gzip.compress(path.read_bytes(), compresslevel=6)) for path in files)
        result[label] = {
            "files": len(files),
            "bytes": raw,
            "mib": mib(raw),
            "individual_gzip_bytes": compressed,
            "individual_gzip_mib": mib(compressed),
            "largest": [
                {"path": path.relative_to(dist).as_posix(), "bytes": path.stat().st_size}
                for path in sorted(files, key=lambda item: item.stat().st_size, reverse=True)[:15]
            ],
        }
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--skip-visual-duplicates", action="store_true")
    parser.add_argument("--strict-avif", action="store_true")
    parser.add_argument("--workers", type=int, default=16)
    args = parser.parse_args()

    root = args.root.resolve()
    public = root / "public"
    resources = root / "resources"
    dist = root / "dist"
    images = sorted(
        path for path in public.rglob("*")
        if path.is_file() and path.suffix.lower() in IMAGE_SUFFIXES
    )

    runtime_references, lexical_references = collect_references(root)
    runtime_unique = sorted(set(runtime_references))
    lexical_unique = sorted(set(lexical_references))
    all_references = sorted(set(runtime_unique) | set(lexical_unique))
    public_names = {path.relative_to(public).as_posix() for path in images}

    def inspect(path: Path) -> dict:
        relative = path.relative_to(public).as_posix()
        size = path.stat().st_size
        row = {
            "path": relative,
            "bytes": size,
            "sha256": sha256_file(path),
            "layout_errors": public_reference_errors(relative),
            "suffix": path.suffix.lower(),
            "error": None,
            "pixel_digest": None,
        }
        try:
            probe = probe_image(path)
            row["probe"] = probe
            if path.suffix.lower() == SITE_IMAGE_SUFFIX:
                validate_avif(path)
            if not args.skip_visual_duplicates:
                row["pixel_digest"] = decoded_pixel_digest(path, probe)
        except Exception as exc:
            row["error"] = str(exc)
        return row

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        rows = list(pool.map(inspect, images))

    byte_groups: dict[str, list[str]] = defaultdict(list)
    pixel_groups: dict[str, list[str]] = defaultdict(list)
    dimension_counts: Counter[str] = Counter()
    formats: Counter[str] = Counter()
    legacy_paths: list[str] = []
    invalid_avif: list[dict[str, str]] = []
    layout_issues: list[dict[str, object]] = []
    image_rows = []
    for row in rows:
        relative = row["path"]
        byte_groups[row["sha256"]].append(relative)
        if row["suffix"] in LEGACY_IMAGE_SUFFIXES:
            legacy_paths.append(relative)
        if row["layout_errors"]:
            layout_issues.append({"path": relative, "errors": row["layout_errors"]})
        if row["error"]:
            invalid_avif.append({"path": relative, "error": row["error"]})
            continue
        probe = row["probe"]
        formats[str(probe["codec"] or row["suffix"])] += 1
        dimensions = f"{probe['width']}x{probe['height']}"
        dimension_counts[dimensions] += 1
        if row["pixel_digest"]:
            pixel_groups[row["pixel_digest"]].append(relative)
        image_rows.append({"path": relative, "bytes": row["bytes"], "dimensions": dimensions, "codec": probe["codec"]})

    exact_duplicates = [paths for paths in byte_groups.values() if len(paths) > 1]
    visual_duplicates = [paths for paths in pixel_groups.values() if len(paths) > 1]
    resource_references = sorted(
        reference for reference in all_references if reference.startswith("resources/")
    )
    site_references = sorted(
        reference for reference in all_references if not reference.startswith("resources/")
    )
    missing_references = sorted(set(site_references) - public_names)
    missing_resource_references = sorted(
        reference for reference in resource_references if not (root / reference).is_file()
    )
    legacy_references = sorted(
        reference for reference in site_references
        if Path(reference).suffix.lower() != SITE_IMAGE_SUFFIX
    )

    archive = args.archive.resolve() if args.archive else None
    archive_stats = None
    if archive:
        with tarfile.open(archive, "r:gz") as handle:
            members = [
                member for member in handle.getmembers()
                if not any(part.startswith("._") for part in Path(member.name).parts)
            ]
        archive_stats = {
            "path": str(archive),
            "bytes": archive.stat().st_size,
            "mib": mib(archive.stat().st_size),
            "entries": len(members),
            "files": sum(member.isfile() for member in members),
            "logical_bytes": sum(member.size for member in members if member.isfile()),
            "logical_mib": mib(sum(member.size for member in members if member.isfile())),
        }

    report = {
        "archive": archive_stats,
        "public_directories": directory_stats(public),
        "resources_directories": directory_stats(resources),
        "artifact_directories": artifact_directory_stats(dist) if dist.exists() else [],
        "images": {
            "files": len(images),
            "bytes": sum(path.stat().st_size for path in images),
            "mib": mib(sum(path.stat().st_size for path in images)),
            "formats": dict(sorted(formats.items())),
            "avif_files": len(images) - len(legacy_paths),
            "legacy_non_avif_files": len(legacy_paths),
            "legacy_non_avif": legacy_paths,
            "invalid_avif": invalid_avif,
            "layout_issue_count": len(layout_issues),
            "layout_issues": layout_issues,
            "runtime_reference_occurrences": len(runtime_references),
            "runtime_referenced_unique": len(runtime_unique),
            "lexical_referenced_unique": len(lexical_unique),
            "referenced_existing_unique": len(set(site_references) & public_names),
            "unreferenced_unique": len(public_names - set(site_references)),
            "unreferenced": sorted(public_names - set(site_references)),
            "missing_references": missing_references,
            "resource_reference_count": len(resource_references),
            "missing_resource_references": missing_resource_references,
            "legacy_reference_count": len(legacy_references),
            "legacy_references": legacy_references,
            "exact_duplicate_groups": exact_duplicates,
            "visual_duplicate_groups": visual_duplicates,
            "dimensions": dict(dimension_counts.most_common()),
            "over_500_kib": [row for row in sorted(image_rows, key=lambda item: item["bytes"], reverse=True) if row["bytes"] > 500 * 1024],
            "over_1_mib": [row for row in sorted(image_rows, key=lambda item: item["bytes"], reverse=True) if row["bytes"] > 1024 * 1024],
        },
        "javascript": js_stats(dist) if dist.exists() else {},
        "largest_artifact_files": [
            {"path": path.relative_to(dist).as_posix(), "bytes": path.stat().st_size}
            for path in sorted((path for path in dist.rglob("*") if path.is_file()), key=lambda item: item.stat().st_size, reverse=True)[:50]
        ] if dist.exists() else [],
    }

    rendered = json.dumps(report, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(rendered + os.linesep, encoding="utf-8")
    else:
        print(rendered)

    if args.strict_avif and (
        legacy_paths
        or invalid_avif
        or layout_issues
        or legacy_references
        or missing_resource_references
    ):
        raise SystemExit(1)


if __name__ == "__main__":
    main()