import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sys

from .preview import normalize, render
from .calendar import read_authorized_day


def main():
    parser = argparse.ArgumentParser(description="Render a local DailyMum PNG from a fixture or shared Google Calendar")
    source_args = parser.add_mutually_exclusive_group(required=True)
    source_args.add_argument("--input", type=Path)
    source_args.add_argument("--google-calendar", help="Shared calendar link or calendar ID")
    parser.add_argument("--calendar-token-file", type=Path, help="Local Google authorized-user token file")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--now", help="ISO date/time including timezone offset; defaults to current time")
    args = parser.parse_args()
    try:
        now = datetime.fromisoformat(args.now.replace("Z", "+00:00")) if args.now else datetime.now(timezone.utc)
        if args.google_calendar:
            if not args.calendar_token_file:
                raise ValueError("--google-calendar requires --calendar-token-file")
            source = read_authorized_day(args.google_calendar, now, args.calendar_token_file)
        else:
            if args.calendar_token_file:
                raise ValueError("--calendar-token-file requires --google-calendar")
            source = json.loads(args.input.read_text(encoding="utf-8"))
        if not isinstance(source, dict) or not isinstance(source.get("items"), list):
            raise ValueError("Input must be an object with an items array")
        image, report = render(normalize(source, now), now)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        image.save(args.output, format="PNG")
        if args.google_calendar:
            report["verification"] = "local-google-calendar-preview"
        print(json.dumps(report, ensure_ascii=False))
        return 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        print(f"Cannot generate preview: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
