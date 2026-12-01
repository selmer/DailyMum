import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sys

from .preview import normalize, render


def main():
    parser = argparse.ArgumentParser(description="Render synthetic Calendar-shaped JSON to an offline DailyMum PNG")
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--now", help="ISO date/time including timezone offset; defaults to current time")
    args = parser.parse_args()
    try:
        source = json.loads(args.input.read_text(encoding="utf-8"))
        if not isinstance(source, dict) or not isinstance(source.get("items"), list):
            raise ValueError("Input must be an object with an items array")
        now = datetime.fromisoformat(args.now.replace("Z", "+00:00")) if args.now else datetime.now(timezone.utc)
        image, report = render(normalize(source, now), now)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        image.save(args.output, format="PNG")
        print(json.dumps(report, ensure_ascii=False))
        return 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        print(f"Cannot generate preview: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
