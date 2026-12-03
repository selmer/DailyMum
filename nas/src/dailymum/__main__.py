import argparse
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import signal
import sys
import threading
import time

from .preview import normalize, render

MARGIN = 0.05  # seconds past each minute boundary, so the new minute has begun
CHECK = 1.0  # longest single sleep; bounds how long a suspend or clock step goes unnoticed


def utc_now():
    return datetime.now(timezone.utc)


def render_to(output, source_path, now):
    """Render one frame from the input file and replace the PNG atomically."""
    source = json.loads(source_path.read_text(encoding="utf-8"))
    if not isinstance(source, dict) or not isinstance(source.get("items"), list):
        raise ValueError("Input must be an object with an items array")
    if not all(isinstance(item, dict) for item in source["items"]):
        raise ValueError("Every item must be an object")
    image, report = render(normalize(source, now), now)
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(f".{output.name}.{os.getpid()}.tmp")
    try:
        with open(temporary, "wb") as handle:
            image.save(handle, format="PNG")
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, output)
    except BaseException:
        temporary.unlink(missing_ok=True)
        raise
    return report


def next_minute(now):
    """Start of the minute after now."""
    return now.replace(second=0, microsecond=0) + timedelta(minutes=1)


def _stop(signum, frame):
    raise KeyboardInterrupt


def watch(once, clock, sleep):
    """Render now and again at every minute boundary until interrupted; return 0.

    Sleeps in steps of at most CHECK seconds against the wall clock, so a suspend or a
    clock step shows up within a second instead of after one long monotonic sleep.
    """
    previous = {}
    try:
        if threading.current_thread() is threading.main_thread():
            # A background start can inherit SIGINT as ignored; SIGTERM comes from timeout or docker stop.
            previous[signal.SIGINT] = signal.signal(signal.SIGINT, signal.default_int_handler)
            previous[signal.SIGTERM] = signal.signal(signal.SIGTERM, _stop)
        while True:
            now = clock()
            once(now)
            deadline = next_minute(now) + timedelta(seconds=MARGIN)
            while True:
                remaining = (deadline - clock()).total_seconds()
                if remaining <= 0 or remaining > 60 + MARGIN:  # boundary reached, or clock set back
                    break
                sleep(min(remaining, CHECK))
    except KeyboardInterrupt:
        return 0
    finally:
        for number, handler in previous.items():
            if handler is not None:
                signal.signal(number, handler)


def main(argv=None, clock=utc_now, sleep=time.sleep):
    parser = argparse.ArgumentParser(description="Render synthetic Calendar-shaped JSON to an offline DailyMum PNG")
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--now", help="ISO date/time including timezone offset; defaults to current time")
    parser.add_argument("--watch", action="store_true",
                        help="re-render with the current time at every minute boundary until interrupted")
    args = parser.parse_args(argv)
    if args.watch and args.now:
        print("Cannot generate preview: --watch uses the current time; omit --now", file=sys.stderr)
        return 2

    def once(now):
        report = render_to(args.output, args.input, now)
        print(json.dumps(report, ensure_ascii=False), flush=True)

    try:
        if args.watch:
            return watch(once, clock, sleep)
        once(datetime.fromisoformat(args.now.replace("Z", "+00:00")) if args.now else clock())
        return 0
    except (OSError, ValueError, TypeError, KeyError, AttributeError) as error:
        print(f"Cannot generate preview: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
