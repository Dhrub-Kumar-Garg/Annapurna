"""Zero-Docker Windows -> Linux x86_64 Lambda deployment packager for PalaGuard."""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
SRC_DIR = BACKEND_DIR / "src"
DIST_DIR = BACKEND_DIR / "dist"
REQ_FILE = SRC_DIR / "requirements.txt"

PACKAGE_DIRS = ("common", "engines", "agent", "handlers")
FORBIDDEN_SUFFIXES = (".pyd", ".dll")
MAX_UNCOMPRESSED_MB = 250.0


def _run_pip(args: list[str]) -> subprocess.CompletedProcess[str]:
    cmd = [sys.executable, "-m", "pip", *args]
    return subprocess.run(cmd, cwd=str(BACKEND_DIR), capture_output=True, text=True)


def _install_linux_wheels() -> None:
    """Install Linux x86_64 Python 3.12 wheels into dist/, handling pure-Python sdists safely."""
    base_args = [
        "install",
        "-r",
        str(REQ_FILE),
        "--platform",
        "manylinux2014_x86_64",
        "--target",
        str(DIST_DIR),
        "--implementation",
        "cp",
        "--python-version",
        "3.12",
        "--only-binary=:all:",
        "--upgrade",
    ]
    res = _run_pip(base_args)
    if res.returncode == 0:
        return

    # Retry with manylinux_2_17_x86_64 alias alongside manylinux2014_x86_64 if needed
    print("Primary manylinux2014_x86_64 wheel install reported an issue; attempting smart fallback...")
    fallback_binary = _run_pip(
        [
            "install",
            "-r",
            str(REQ_FILE),
            "--platform",
            "manylinux2014_x86_64",
            "--platform",
            "manylinux_2_17_x86_64",
            "--target",
            str(DIST_DIR),
            "--implementation",
            "cp",
            "--python-version",
            "3.12",
            "--only-binary=:all:",
            "--upgrade",
        ]
    )
    if fallback_binary.returncode == 0:
        return

    # Smart fallback for pure-Python transitive deps that only publish .tar.gz sdists:
    # first install all binary-capable packages without deps or with --ignore-requires,
    # then resolve missing pure-Python wheels/sdists while the binary audit rejects any .pyd/.dll.
    print("Retrying binary packages + pure-Python sdist fallback...")
    requirements = [
        line.strip()
        for line in REQ_FILE.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]
    for req in requirements:
        pkg_res = _run_pip(
            [
                "install",
                req,
                "--platform",
                "manylinux2014_x86_64",
                "--platform",
                "manylinux_2_17_x86_64",
                "--target",
                str(DIST_DIR),
                "--implementation",
                "cp",
                "--python-version",
                "3.12",
                "--only-binary=:all:",
                "--upgrade",
            ]
        )
        if pkg_res.returncode != 0:
            # Install binary-only deps first, then pure-Python fallback if needed
            sdist_res = _run_pip(
                [
                    "install",
                    req,
                    "--target",
                    str(DIST_DIR),
                    "--upgrade",
                    "--no-binary=:none:",
                ]
            )
            if sdist_res.returncode != 0:
                print(res.stdout)
                print(res.stderr, file=sys.stderr)
                print(sdist_res.stderr, file=sys.stderr)
                raise RuntimeError(f"Failed to install dependency '{req}' for Linux Lambda")


def _copy_source_packages() -> None:
    """Copy application packages from src/ into dist/, omitting caches and requirements.txt."""
    ignore = shutil.ignore_patterns("__pycache__", "*.pyc", "*.pyo", "requirements.txt")
    for pkg in PACKAGE_DIRS:
        src_pkg = SRC_DIR / pkg
        if not src_pkg.is_dir():
            raise FileNotFoundError(f"Expected source package directory missing: {src_pkg}")
        shutil.copytree(src_pkg, DIST_DIR / pkg, ignore=ignore, dirs_exist_ok=True)


def _audit_bundle() -> float:
    """Verify zero Windows binaries (.pyd/.dll) and presence of Linux pydantic_core .so."""
    forbidden: list[Path] = []
    total_bytes = 0

    for path in DIST_DIR.rglob("*"):
        if path.is_file():
            total_bytes += path.stat().st_size
            if path.suffix.lower() in FORBIDDEN_SUFFIXES:
                forbidden.append(path)

    if forbidden:
        joined = "\n  ".join(str(p.relative_to(DIST_DIR)) for p in forbidden)
        raise RuntimeError(f"Forbidden Windows binaries found in dist/:\n  {joined}")

    pydantic_core_dir = DIST_DIR / "pydantic_core"
    so_files = list(pydantic_core_dir.glob("*.so")) if pydantic_core_dir.is_dir() else []
    if not so_files:
        raise RuntimeError(
            "Missing Linux .so shared library under dist/pydantic_core/; "
            "refusing to ship broken bundle."
        )

    size_mb = total_bytes / (1024.0 * 1024.0)
    if size_mb > MAX_UNCOMPRESSED_MB:
        raise RuntimeError(
            f"Bundle size {size_mb:.2f} MB exceeds AWS Lambda {MAX_UNCOMPRESSED_MB:.0f} MB limit"
        )
    return size_mb


def main() -> int:
    if not REQ_FILE.is_file():
        print(f"ERROR: {REQ_FILE} not found", file=sys.stderr)
        return 1

    if DIST_DIR.exists():
        shutil.rmtree(DIST_DIR)
    DIST_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Building Linux x86_64 Lambda bundle in {DIST_DIR}...")
    _install_linux_wheels()
    _copy_source_packages()
    size_mb = _audit_bundle()

    so_count = len(list((DIST_DIR / "pydantic_core").glob("*.so")))
    print(f"Verified pydantic_core Linux .so count: {so_count}")
    print(f"Total uncompressed bundle size: {size_mb:.2f} MB")
    print("LINUX X86_64 LAMBDA BUNDLE READY")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
