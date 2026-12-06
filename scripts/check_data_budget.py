"""Fail if the committed/derived data exceeds the 2 GB budget."""

from pathlib import Path

LIMIT = 2 * 1024**3
ROOT = Path(__file__).resolve().parents[1]


def size(path: Path) -> int:
    if not path.exists():
        return 0
    return sum(item.stat().st_size for item in path.rglob("*") if item.is_file())


def main() -> None:
    paths = [ROOT / "data", ROOT / "dashboard" / "src" / "data", ROOT / "reports"]
    total = sum(size(path) for path in paths)
    print(f"data budget: {total / 1024**3:.3f} GB / {LIMIT / 1024**3:.1f} GB")
    for path in paths:
        print(f"  {path.relative_to(ROOT)}: {size(path) / 1024**2:.2f} MB")
    if total > LIMIT:
        raise SystemExit(f"data budget exceeded: {total} bytes")


if __name__ == "__main__":
    main()
