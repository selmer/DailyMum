"""Current time on the date line and the minute-by-minute --watch mode."""

import contextlib
import inspect
import io
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
import signal
import sys
import tempfile
import unittest
from unittest import mock
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from PIL import Image, ImageChops, ImageDraw

import dailymum.__main__ as cli
import dailymum.preview as preview

ZONE = ZoneInfo("Europe/Amsterdam")
NOW = datetime.fromisoformat("2026-12-01T09:00:00+01:00")
START = datetime(2026, 12, 1, 8, 0, 20, tzinfo=timezone.utc)  # 09:00:20 in Amsterdam
SOURCE = {"timeZone": "Europe/Amsterdam", "items": [
    {"id": "coffee", "summary": "Koffie drinken",
     "start": {"dateTime": "2026-12-01T10:30:00+01:00"}, "end": {"dateTime": "2026-12-01T11:00:00+01:00"}},
    {"id": "message", "summary": "Bericht: Vanavond eten we thuis.",
     "start": {"dateTime": "2026-12-01T08:00:00+01:00"}},
]}


def utc(text):
    return datetime.fromisoformat(text).replace(tzinfo=timezone.utc)


class ClockTextTests(unittest.TestCase):
    def test_date_line_ends_with_the_current_time(self):
        day = preview.normalize(SOURCE, NOW)
        self.assertEqual(preview.date_line(day, NOW), "1 december 2026, 09:00")

    def test_hours_below_ten_are_zero_padded(self):
        self.assertEqual(preview.clock_text(datetime.fromisoformat("2026-12-01T07:05:00+01:00"), ZONE), "07:05")

    def test_clock_uses_24_hours(self):
        now = datetime.fromisoformat("2026-12-01T13:52:00+01:00")
        self.assertEqual(preview.date_line(preview.normalize(SOURCE, now), now), "1 december 2026, 13:52")

    def test_clock_follows_the_display_timezone(self):
        now = datetime(2026, 12, 1, 12, 52, tzinfo=timezone.utc)
        self.assertEqual(preview.clock_text(now, ZONE), "13:52")
        self.assertEqual(preview.date_line(preview.normalize(SOURCE, now), now), "1 december 2026, 13:52")

    def test_report_repeats_the_drawn_time(self):
        _, report = preview.render(preview.normalize(SOURCE, NOW), NOW)
        self.assertEqual(report["clock"], "09:00")


class ClockLayoutTests(unittest.TestCase):
    @staticmethod
    def bounds(line):
        draw = ImageDraw.Draw(Image.new("RGB", (800, 480)))
        return draw.textbbox((400, 159), line, font=preview.load_font(36), anchor="ms")

    def test_longest_date_line_stays_within_the_margins(self):
        for month in range(1, 13):
            now = datetime(2026, month, 28, 23, 59, tzinfo=ZONE)
            day = preview.DisplayDay(now.date(), ZONE, [], None, 0, now)
            left, _, right, _ = self.bounds(preview.date_line(day, now))
            self.assertGreaterEqual(left, 28, month)
            self.assertLessEqual(right, 772, month)

    def test_equal_digit_widths_keep_the_line_in_place(self):
        font = preview.load_font(36)
        self.assertEqual(len({font.getlength(digit) for digit in "0123456789"}), 1)
        day = preview.normalize(SOURCE, NOW)
        lefts = {self.bounds(preview.date_line(day, NOW.replace(hour=hour, minute=minute)))[0]
                 for hour, minute in ((9, 0), (11, 11), (23, 59))}
        self.assertEqual(len(lefts), 1)

    def test_only_the_date_band_changes_above_the_footer(self):
        day = preview.normalize(SOURCE, NOW)
        first, _ = preview.render(day, NOW)
        second, _ = preview.render(day, NOW + timedelta(minutes=1))
        difference = ImageChops.difference(first.convert("RGB"), second.convert("RGB"))
        changed = difference.crop((0, 0, 800, 450)).getbbox()
        self.assertIsNotNone(changed)
        self.assertGreaterEqual(changed[1], 120)
        self.assertLessEqual(changed[3], 170)

    def test_time_is_drawn_in_black(self):
        image, _ = preview.render(preview.normalize(SOURCE, NOW), NOW)
        band = image.convert("RGB").crop((28, 120, 772, 170))
        self.assertEqual({color for _, color in band.getcolors(744 * 50)}, {(255, 255, 255), (0, 0, 0)})


class FakeTime:
    """Wall clock that only moves while the watcher sleeps, with optional jumps."""

    def __init__(self, start, stop_at, jumps=None):
        self.now, self.stop_at, self.sleeps = start, stop_at, []
        self.jumps = dict(jumps or {})  # sleep call number -> extra wall-clock jump

    def clock(self):
        return self.now

    def sleep(self, seconds):
        if seconds <= 0:
            raise AssertionError(f"sleep({seconds}) must be positive")
        self.sleeps.append(seconds)
        self.now += timedelta(seconds=seconds) + self.jumps.pop(len(self.sleeps), timedelta())
        if self.now >= self.stop_at:
            raise KeyboardInterrupt


class WatchLoopTests(unittest.TestCase):
    def watch(self, fake, duration=0.0):
        renders = []

        def once(now):
            renders.append(now)
            fake.now += timedelta(seconds=duration)

        self.assertEqual(cli.watch(once, fake.clock, fake.sleep), 0)
        return renders

    def test_renders_exactly_at_each_minute_boundary(self):
        fake = FakeTime(START, stop_at=utc("2026-12-01T08:02:30"))
        self.assertEqual(self.watch(fake), [START, utc("2026-12-01T08:01:00.050"), utc("2026-12-01T08:02:00.050")])
        self.assertLessEqual(max(fake.sleeps), cli.CHECK)

    def test_render_that_crosses_the_boundary_is_followed_at_once(self):
        fake = FakeTime(utc("2026-12-01T08:00:59.900"), stop_at=utc("2026-12-01T08:01:30"))
        renders = self.watch(fake, duration=0.2)
        self.assertEqual([preview.clock_text(now, ZONE) for now in renders], ["09:00", "09:01"])
        self.assertEqual(renders[1], utc("2026-12-01T08:01:00.100"))

    def test_clock_set_back_is_followed_within_a_second(self):
        fake = FakeTime(START, stop_at=utc("2026-12-01T07:00:50"), jumps={1: -timedelta(hours=1)})
        self.assertEqual(self.watch(fake), [START, utc("2026-12-01T07:00:21")])

    def test_suspend_is_noticed_within_a_second(self):
        fake = FakeTime(START, stop_at=utc("2026-12-01T16:00:30"), jumps={5: timedelta(hours=8)})
        renders = self.watch(fake)
        self.assertEqual(renders[1], utc("2026-12-01T16:00:25"))
        self.assertLessEqual(max(fake.sleeps), cli.CHECK)

    def test_daylight_saving_switches_keep_minute_steps(self):
        cases = (("2026-03-29T00:59:30", "2026-03-29T01:00:30", ["01:59", "03:00"]),
                 ("2026-10-25T00:59:30", "2026-10-25T01:00:30", ["02:59", "02:00"]))
        for start, stop, expected in cases:
            with self.subTest(start=start):
                renders = self.watch(FakeTime(utc(start), stop_at=utc(stop)))
                self.assertEqual([preview.clock_text(now, ZONE) for now in renders], expected)
                self.assertAlmostEqual((renders[1] - renders[0]).total_seconds(), 30 + cli.MARGIN)

    def test_default_clock_is_aware_utc(self):
        self.assertIs(inspect.signature(cli.main).parameters["clock"].default, cli.utc_now)
        now = cli.utc_now()
        self.assertEqual(now.utcoffset(), timedelta(0))
        self.assertLess(abs((now - datetime.now(timezone.utc)).total_seconds()), 5)


class WatchCliTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.input = Path(folder.name) / "agenda.json"
        self.output = Path(folder.name) / "out" / "today.png"
        self.input.write_text(json.dumps(SOURCE), encoding="utf-8")

    def run_cli(self, *extra, fake=None):
        argv = ["--input", str(self.input), "--output", str(self.output), *extra]
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = cli.main(argv) if fake is None else cli.main(argv, clock=fake.clock, sleep=fake.sleep)
        return code, [json.loads(line) for line in out.getvalue().splitlines()], err.getvalue()

    def test_reports_follow_the_minutes(self):
        code, reports, _ = self.run_cli("--watch", fake=FakeTime(START, stop_at=utc("2026-12-01T08:02:30")))
        self.assertEqual(code, 0)
        self.assertEqual([report["clock"] for report in reports], ["09:00", "09:01", "09:02"])

    def test_png_is_replaced_atomically_without_leftovers(self):
        fake = FakeTime(START, stop_at=utc("2026-12-01T08:01:30"))
        with mock.patch("dailymum.__main__.os.replace", wraps=os.replace) as replace:
            code, _, _ = self.run_cli("--watch", fake=fake)
        self.assertEqual(code, 0)
        self.assertEqual(replace.call_count, 2)
        for source, target in (call.args for call in replace.call_args_list):
            self.assertEqual(Path(target), self.output)
            self.assertEqual(Path(source).parent, self.output.parent)
            self.assertIn(str(os.getpid()), Path(source).name)
        self.assertEqual([path.name for path in self.output.parent.iterdir()], ["today.png"])
        with Image.open(self.output) as image:
            self.assertEqual((image.size, image.mode), ((800, 480), "P"))

    def test_failed_save_leaves_no_temporary_file(self):
        with mock.patch("PIL.Image.Image.save", side_effect=OSError("disk full")):
            code, reports, err = self.run_cli("--now", NOW.isoformat())
        self.assertEqual((code, reports), (2, []))
        self.assertIn("disk full", err)
        self.assertEqual(list(self.output.parent.iterdir()), [])

    def test_agenda_is_read_again_every_minute(self):
        fake = FakeTime(START, stop_at=utc("2026-12-01T08:01:30"))
        advance = fake.sleep

        def edit_then_sleep(seconds):
            visit = {"id": "visit", "summary": "Bezoek", "start": {"dateTime": "2026-12-01T14:00:00+01:00"}}
            self.input.write_text(json.dumps(dict(SOURCE, items=SOURCE["items"] + [visit])), encoding="utf-8")
            advance(seconds)

        fake.sleep = edit_then_sleep
        code, reports, _ = self.run_cli("--watch", fake=fake)
        self.assertEqual(code, 0)
        self.assertEqual([report["shown_appointments"] for report in reports], [1, 2])

    def test_midnight_brings_the_new_day(self):
        fake = FakeTime(utc("2026-12-01T22:59:30"), stop_at=utc("2026-12-01T23:00:30"))
        code, reports, _ = self.run_cli("--watch", fake=fake)
        self.assertEqual(code, 0)
        self.assertEqual([report["clock"] for report in reports], ["23:59", "00:00"])
        self.assertEqual([report["shown_appointments"] for report in reports], [1, 0])
        self.assertEqual(reports[1]["valid_until"], "2026-12-02T02:00:00.050000+01:00")

    def test_watch_refuses_a_fixed_now(self):
        code, reports, err = self.run_cli("--watch", "--now", NOW.isoformat())
        self.assertEqual((code, reports), (2, []))
        self.assertIn("--watch", err)
        self.assertFalse(self.output.exists())

    def test_items_must_be_objects(self):
        self.input.write_text(json.dumps({"items": ["x"]}), encoding="utf-8")
        code, reports, err = self.run_cli("--now", NOW.isoformat())
        self.assertEqual((code, reports), (2, []))
        self.assertIn("Every item must be an object", err)

    def test_real_sigint_stops_cleanly_and_restores_the_handler(self):
        def unhandled(signum, frame):
            raise AssertionError("watch did not handle SIGINT")

        previous = signal.signal(signal.SIGINT, unhandled)
        self.addCleanup(signal.signal, signal.SIGINT, previous)
        fake = FakeTime(START, stop_at=START + timedelta(hours=1))
        fake.sleep = lambda seconds: os.kill(os.getpid(), signal.SIGINT)
        code, reports, _ = self.run_cli("--watch", fake=fake)
        self.assertEqual((code, len(reports)), (0, 1))
        self.assertIs(signal.getsignal(signal.SIGINT), unhandled)

    def test_sigterm_stops_cleanly_and_restores_the_handler(self):
        def unhandled(signum, frame):
            raise AssertionError("watch did not handle SIGTERM")

        previous = signal.signal(signal.SIGTERM, unhandled)
        self.addCleanup(signal.signal, signal.SIGTERM, previous)
        fake = FakeTime(START, stop_at=START + timedelta(hours=1))
        fake.sleep = lambda seconds: os.kill(os.getpid(), signal.SIGTERM)
        code, reports, _ = self.run_cli("--watch", fake=fake)
        self.assertEqual((code, len(reports)), (0, 1))
        self.assertIs(signal.getsignal(signal.SIGTERM), unhandled)

    def test_failure_in_the_first_cycle_stops_with_exit_2(self):
        self.input.unlink()
        code, reports, err = self.run_cli("--watch", fake=FakeTime(START, stop_at=START + timedelta(hours=1)))
        self.assertEqual((code, reports), (2, []))
        self.assertIn("Cannot generate preview", err)

    def test_failure_in_a_later_cycle_keeps_the_last_png(self):
        fake = FakeTime(START, stop_at=START + timedelta(hours=1))
        advance = fake.sleep

        def delete_then_sleep(seconds):
            self.input.unlink(missing_ok=True)
            advance(seconds)

        fake.sleep = delete_then_sleep
        code, reports, err = self.run_cli("--watch", fake=fake)
        self.assertEqual((code, [report["clock"] for report in reports]), (2, ["09:00"]))
        self.assertIn("Cannot generate preview", err)
        self.assertEqual([path.name for path in self.output.parent.iterdir()], ["today.png"])
        with Image.open(self.output) as image:
            self.assertEqual(image.size, (800, 480))


if __name__ == "__main__":
    unittest.main()
