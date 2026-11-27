#!/usr/bin/env python3
"""Canonical site image paths plus ffmpeg-backed AVIF helpers.

All images under ``public/`` use AVIF. Data references omit the ``public/``
prefix. Unreferenced source material may be archived under ``resources/``.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Iterable, Sequence

ROOT = Path(__file__).resolve().parents[1]
PUBLIC_ROOT = ROOT / "public"
RESOURCES_ROOT = ROOT / "resources"
SITE_IMAGE_SUFFIX = ".avif"
LEGACY_IMAGE_SUFFIXES = {".jpeg", ".jpg", ".png", ".webp"}
IMAGE_SUFFIXES = {SITE_IMAGE_SUFFIX, *LEGACY_IMAGE_SUFFIXES}
SUBJECTS = {
    "biochemistry",
    "humanities",
    "med",
    "pathology",
    "physiology",
    "politics",
    "surgery",
}


class ImageToolError(RuntimeError):
    """Raised when a site image cannot be generated or validated."""


def avif_name(value: str | Path) -> str:
    """Return a portable file name with the mandatory AVIF suffix."""
    path = Path(value)
    if path.name != str(value).replace("\\", "/").rsplit("/", 1)[-1]:
        path = Path(path.name)
    return f"{path.stem}.avif"


def _clean_reference(value: str | Path) -> str:
    reference = str(value).replace("\\", "/").lstrip("/")
    if reference.startswith("public/"):
        reference = reference[len("public/") :]
    return reference


def _reference(*parts: str | Path) -> str:
    return "/".join(_clean_reference(part).strip("/") for part in parts if str(part))


def lecture_reference(
    subject: str,
    filename: str | Path,
    *,
    collection: str | None = None,
) -> str:
    subject = _clean_reference(subject).strip("/")
    filename = avif_name(filename)
    if collection:
        return _reference(subject, "lecture-collections", collection, filename)
    return _reference(subject, "lecture-pages", filename)


def stage_exam_reference(subject: str, collection: str, filename: str | Path) -> str:
    return _reference("tests", "stage-exams", subject, collection, avif_name(filename))


def mock_exam_reference(collection: str, filename: str | Path) -> str:
    return _reference("tests", "mock-exams", collection, avif_name(filename))


def practitioner_reference(collection: str, filename: str | Path) -> str:
    return _reference("tests", "practitioner", collection, avif_name(filename))


def numeric_memory_reference(subject: str, filename: str | Path) -> str:
    return _reference(subject, "numeric-memory", avif_name(filename))


def politics_reference(filename: str | Path, *, collection: str | None = None) -> str:
    if collection:
        return _reference("politics", "reference-pages", collection, avif_name(filename))
    return _reference("politics", "reference-pages", avif_name(filename))


def public_path(reference: str | Path) -> Path:
    """Resolve a site-relative reference to its file under ``public/``."""
    return PUBLIC_ROOT / _clean_reference(reference)


def archive_path(*parts: str | Path) -> Path:
    """Resolve an archive path below ``resources/``."""
    relative = _reference(*parts)
    if relative.startswith("resources/"):
        relative = relative[len("resources/") :]
    return RESOURCES_ROOT / relative


def reference_for_path(path: str | Path) -> str:
    path = Path(path).resolve()
    try:
        return path.relative_to(PUBLIC_ROOT).as_posix()
    except ValueError:
        try:
            return path.relative_to(ROOT).as_posix()
        except ValueError as exc:
            raise ValueError(f"path is outside the repository: {path}") from exc


def public_reference_errors(reference: str | Path) -> list[str]:
    """Validate the target public image layout and suffix."""
    value = _clean_reference(reference)
    path = Path(value)
    errors: list[str] = []
    if path.suffix.lower() != SITE_IMAGE_SUFFIX:
        errors.append("site image is not .avif")
    parts = path.parts
    if not parts:
        return errors + ["empty path"]
    if parts[0] in SUBJECTS:
        if parts[0] == "politics" and len(parts) >= 3 and parts[1] == "reference-pages":
            return errors
        if len(parts) == 3 and parts[1] in {"lecture-pages", "numeric-memory"}:
            return errors
        if len(parts) == 4 and parts[1] == "lecture-collections":
            return errors
        if len(parts) >= 4 and parts[1] == "figures":
            return errors
        errors.append(
            "subject image must be <subject>/lecture-pages/... , "
            "<subject>/lecture-collections/<collection>/... , "
            "<subject>/figures/... , <subject>/numeric-memory/... , "
            "or politics/reference-pages/..."
        )
        return errors
    if parts[0] == "tests":
        if len(parts) >= 3 and parts[1] in {
            "easy-review-2027",
            "mock-exams",
            "practitioner",
            "stage-exams",
        }:
            return errors
        errors.append(
            "test image must be under tests/stage-exams, tests/mock-exams, "
            "tests/practitioner, or tests/easy-review-2027"
        )
        return errors
    errors.append("unknown public image root")
    return errors


def validate_public_reference(reference: str | Path) -> str:
    errors = public_reference_errors(reference)
    if errors:
        raise ValueError(f"invalid public image reference {_clean_reference(reference)!r}: {'; '.join(errors)}")
    return _clean_reference(reference)


def executable(name: str) -> str:
    resolved = shutil.which(name)
    if not resolved:
        raise ImageToolError(f"{name} is required but was not found on PATH")
    return resolved


def ffmpeg_version() -> str:
    completed = subprocess.run(
        [executable("ffmpeg"), "-version"],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    return completed.stdout.splitlines()[0] if completed.stdout else "ffmpeg"


def probe_image(path: str | Path) -> dict:
    image = Path(path)
    if not image.is_file():
        raise FileNotFoundError(image)
    completed = subprocess.run(
        [
            executable("ffprobe"),
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=codec_name,width,height,pix_fmt",
            "-of",
            "json",
            str(image),
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if completed.returncode:
        raise ImageToolError(f"ffprobe failed for {image}: {completed.stderr.strip()}")
    payload = json.loads(completed.stdout or "{}")
    streams = payload.get("streams") or []
    if not streams:
        raise ImageToolError(f"no image stream in {image}")
    stream = streams[0]
    width = int(stream.get("width") or 0)
    height = int(stream.get("height") or 0)
    if width <= 0 or height <= 0:
        raise ImageToolError(f"invalid dimensions for {image}: {width}x{height}")
    return {
        "codec": stream.get("codec_name"),
        "width": width,
        "height": height,
        "pix_fmt": stream.get("pix_fmt"),
    }


def avif_brand_present(path: str | Path) -> bool:
    image = Path(path)
    if not image.is_file():
        return False
    header = image.read_bytes()[:64]
    return len(header) >= 12 and header[4:8] == b"ftyp" and (
        b"avif" in header[8:64] or b"avis" in header[8:64]
    )


def validate_avif(path: str | Path) -> dict:
    image = Path(path)
    if image.suffix.lower() != SITE_IMAGE_SUFFIX:
        raise ImageToolError(f"site image is not AVIF: {image}")
    if not avif_brand_present(image):
        raise ImageToolError(f"missing AVIF file brand: {image}")
    probe = probe_image(image)
    if probe["codec"] != "av1":
        raise ImageToolError(f"unexpected AVIF codec {probe['codec']!r}: {image}")
    return probe


def _run_ffmpeg(arguments: Sequence[str], *, description: str) -> None:
    completed = subprocess.run(
        [executable("ffmpeg"), "-hide_banner", "-loglevel", "error", "-nostdin", "-y", *arguments],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if completed.returncode:
        raise ImageToolError(f"{description}: {completed.stderr.strip()}")


def convert_to_avif(
    source: str | Path,
    target: str | Path,
    *,
    crf: int = 30,
    preset: str = "6",
    max_width: int | None = None,
    crop: tuple[int, int, int, int] | None = None,
    overwrite: bool = True,
) -> Path:
    """Convert one image to AVIF and validate the generated file."""
    source_path = Path(source)
    target_path = Path(target)
    if target_path.suffix.lower() != SITE_IMAGE_SUFFIX:
        target_path = target_path.with_suffix(SITE_IMAGE_SUFFIX)
    if not source_path.is_file():
        raise FileNotFoundError(source_path)
    if source_path.resolve() == target_path.resolve():
        validate_avif(source_path)
        return source_path
    if target_path.exists() and not overwrite:
        validate_avif(target_path)
        return target_path
    target_path.parent.mkdir(parents=True, exist_ok=True)

    filters: list[str] = []
    if crop:
        x, y, width, height = crop
        filters.append(f"crop={width}:{height}:{x}:{y}")
    if max_width is not None:
        probe = probe_image(source_path)
        if probe["width"] > max_width:
            filters.append(f"scale={max_width}:-2:flags=lanczos")
        else:
            filters.append("scale=trunc(iw/2)*2:trunc(ih/2)*2")
    else:
        filters.append("scale=trunc(iw/2)*2:trunc(ih/2)*2")

    descriptor, temporary_name = tempfile.mkstemp(
        prefix=f".{target_path.stem}-",
        suffix=".avif",
        dir=target_path.parent,
    )
    os.close(descriptor)
    temporary = Path(temporary_name)
    try:
        arguments = ["-i", str(source_path)]
        if filters:
            arguments.extend(["-vf", ",".join(filters)])
        arguments.extend([
            "-frames:v", "1",
            "-c:v", "libsvtav1",
            "-crf", str(crf),
            "-preset", str(preset),
            "-pix_fmt", "yuv420p",
            str(temporary),
        ])
        _run_ffmpeg(arguments, description=f"AVIF conversion failed for {source_path}")
        validate_avif(temporary)
        temporary.replace(target_path)
    finally:
        temporary.unlink(missing_ok=True)
    return target_path


def stack_vertically(
    sources: Sequence[str | Path],
    target: str | Path,
    *,
    gap: int = 24,
    max_width: int | None = None,
    crf: int = 30,
    preset: str = "6",
) -> Path:
    """Stack images vertically on a white background and emit one AVIF."""
    source_paths = [Path(source) for source in sources]
    if not source_paths:
        raise ValueError("at least one source image is required")
    for source in source_paths:
        if not source.is_file():
            raise FileNotFoundError(source)
    probes = [probe_image(source) for source in source_paths]
    width = max(probe["width"] for probe in probes)
    if max_width is not None:
        width = min(width, max_width)

    target_path = Path(target)
    if target_path.suffix.lower() != SITE_IMAGE_SUFFIX:
        target_path = target_path.with_suffix(SITE_IMAGE_SUFFIX)
    target_path.parent.mkdir(parents=True, exist_ok=True)

    filters = []
    labels = []
    for index, _source in enumerate(source_paths):
        label = f"v{index}"
        labels.append(f"[{label}]")
        pad_height = "ih" if index == len(source_paths) - 1 else f"ih+{gap}"
        filters.append(
            f"[{index}:v]scale={width}:-2:flags=lanczos,"
            f"pad={width}:{pad_height}:0:0:color=white,format=rgb24[{label}]"
        )
    filters.append(f"{''.join(labels)}vstack=inputs={len(source_paths)}:shortest=1[out]")

    descriptor, temporary_name = tempfile.mkstemp(
        prefix=f".{target_path.stem}-",
        suffix=".avif",
        dir=target_path.parent,
    )
    os.close(descriptor)
    temporary = Path(temporary_name)
    try:
        arguments: list[str] = []
        for source in source_paths:
            arguments.extend(["-i", str(source)])
        arguments.extend([
            "-filter_complex", ";".join(filters),
            "-map", "[out]",
            "-frames:v", "1",
            "-c:v", "libsvtav1",
            "-crf", str(crf),
            "-preset", str(preset),
            "-pix_fmt", "yuv420p",
            str(temporary),
        ])
        _run_ffmpeg(arguments, description=f"AVIF stack failed for {target_path}")
        validate_avif(temporary)
        temporary.replace(target_path)
    finally:
        temporary.unlink(missing_ok=True)
    return target_path


def render_pdf_page_avif(
    pdf: str | Path,
    page: int,
    target: str | Path,
    *,
    pdftoppm: str = "pdftoppm",
    dpi: int = 150,
    scale_to: int | None = None,
    max_width: int | None = None,
    crop: tuple[int, int, int, int] | None = None,
    crf: int = 30,
    preset: str = "6",
) -> Path:
    """Render one PDF page to an intermediate PNG, then convert it to AVIF."""
    pdf_path = Path(pdf)
    if not pdf_path.is_file():
        raise FileNotFoundError(pdf_path)
    with tempfile.TemporaryDirectory(prefix="pdf-page-avif-") as directory:
        prefix = Path(directory) / "page"
        arguments = [executable(pdftoppm), "-f", str(page), "-l", str(page), "-singlefile"]
        if scale_to is not None:
            arguments.extend(["-scale-to", str(scale_to)])
        if dpi is not None:
            arguments.extend(["-r", str(dpi)])
        arguments.extend(["-png", str(pdf_path), str(prefix)])
        completed = subprocess.run(
            arguments,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        if completed.returncode:
            raise ImageToolError(f"pdftoppm failed for {pdf_path} page {page}: {completed.stderr.strip()}")
        return convert_to_avif(
            prefix.with_suffix(".png"),
            target,
            crf=crf,
            preset=preset,
            max_width=max_width,
            crop=crop,
        )



def transcode_to_png(source: str | Path, target: str | Path) -> Path:
    """Decode any supported image to PNG for legacy PIL-based analysis."""
    source_path = Path(source)
    target_path = Path(target)
    if target_path.suffix.lower() != ".png":
        target_path = target_path.with_suffix(".png")
    target_path.parent.mkdir(parents=True, exist_ok=True)
    _run_ffmpeg(
        ["-i", str(source_path), "-frames:v", "1", "-c:v", "png", str(target_path)],
        description=f"PNG transcode failed for {source_path}",
    )
    if not target_path.is_file() or target_path.stat().st_size == 0:
        raise ImageToolError(f"empty PNG output: {target_path}")
    return target_path

def copy_or_convert_to_avif(source: str | Path, target: str | Path) -> Path:
    source_path = Path(source)
    target_path = Path(target)
    if target_path.suffix.lower() != SITE_IMAGE_SUFFIX:
        target_path = target_path.with_suffix(SITE_IMAGE_SUFFIX)
    if source_path.suffix.lower() == SITE_IMAGE_SUFFIX:
        target_path.parent.mkdir(parents=True, exist_ok=True)
        if source_path.resolve() != target_path.resolve():
            shutil.copy2(source_path, target_path)
        validate_avif(target_path)
        return target_path
    return convert_to_avif(source_path, target_path)