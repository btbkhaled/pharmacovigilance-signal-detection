"""Download and extract the four FAERS 2025 quarterly ASCII extracts."""

from __future__ import annotations

import argparse
from pathlib import Path

from pharmacovigilance.faers import QUARTERS, download_quarters


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, default=Path("data/raw"))
    parser.add_argument("--quarters", nargs="+", default=QUARTERS)
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    paths = download_quarters(args.raw_dir, args.quarters, force=args.force)
    print("prepared:")
    for path in paths:
        print(f"  {path}")


if __name__ == "__main__":
    main()
