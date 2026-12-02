import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from dailymum.preview import normalize, fit_lines, render, load_font, header_layout, WEEKDAYS, RED
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
NOW = datetime.fromisoformat("2026-12-01T09:00:00+01:00")


def item(title, start="2026-12-01T10:30:00+01:00", end=None, **extra):
    value = {"id": title, "summary": title, "start": {"dateTime": start}, **extra}
    if end is not None:
        value["end"] = {"dateTime": end}
    return value


class PreviewTests(unittest.TestCase):
    def test_header_shares_one_baseline_and_fits_every_weekday(self):
        for weekday in WEEKDAYS:
            self.assertEqual(weekday, weekday.lower())
            runs = header_layout(weekday)
            self.assertEqual(len({run[2] for run in runs}), 1)
            self.assertEqual(runs[0][0], "Vandaag is het")
            self.assertEqual(runs[1][0], weekday)
            left = runs[0][1]
            right = runs[1][1] + load_font(runs[1][3], runs[1][4]).getlength(weekday)
            self.assertGreaterEqual(left, 28)
            self.assertLessEqual(right, 772)
            self.assertAlmostEqual((left + right) / 2, 400)
            self.assertEqual(runs[1][3:], runs[0][3:])
            self.assertFalse(runs[1][4])
            self.assertAlmostEqual(runs[1][1] - left - load_font(runs[0][3]).getlength(runs[0][0]), load_font(runs[0][3]).getlength(" "))

    def test_missing_and_invalid_end_are_repaired(self):
        for end in (None, "2026-12-01T08:00:00+01:00", "broken"):
            day = normalize({"items": [item("Bericht: Niet thuis", start=NOW.isoformat(), end=end)]}, NOW)
            self.assertEqual(day.message.end.isoformat(), "2026-12-02T00:00:00+01:00")
            self.assertEqual(day.repaired_ends, 1)

    def test_explicit_end_is_honored_and_expired_message_removed(self):
        source = {"items": [item("Bericht: Niet thuis", start=NOW.isoformat(), end="2026-12-01T09:30:00+01:00")]}
        self.assertEqual(normalize(source, NOW).message.end.hour, 9)
        self.assertIsNone(normalize(source, NOW.replace(hour=10)).message)

    def test_local_day_cancelled_and_finished_selection(self):
        data = {"items": [item("Gisteren", "2026-11-30T10:00:00+01:00"), item("Vervallen", status="cancelled"), item("Voorbij", "2026-12-01T07:00:00+01:00", "2026-12-01T08:00:00+01:00"), item("Straks")]}
        day = normalize(data, NOW)
        self.assertEqual([x.text for x in day.appointments], ["Voorbij", "Straks"])

    def test_overflow_prioritizes_upcoming_but_displays_chronologically(self):
        day = normalize({"items": [item("Voorbij", "2026-12-01T07:00:00+01:00", "2026-12-01T08:00:00+01:00"), item("Later", "2026-12-01T14:00:00+01:00"), item("Straks")]}, NOW)
        self.assertEqual([x.text for x in day.select(2)], ["Straks", "Later"])

    def test_calendar_all_day_and_dst_boundary(self):
        now = datetime(2026, 3, 29, 9, tzinfo=ZoneInfo("Europe/Amsterdam"))
        day = normalize({"items": [{"id": "all", "summary": "Thuis", "start": {"date": "2026-03-29"}, "end": {"date": "2026-03-30"}}]}, now)
        self.assertTrue(day.appointments[0].all_day)
        self.assertEqual(day.appointments[0].end.utcoffset().total_seconds(), 7200)
        self.assertEqual(normalize({"items": []}, now).date.isoformat(), "2026-03-29")

    def test_long_text_keeps_words_and_negation_or_reports_no_fit(self):
        font = load_font(30)
        text = "Vandaag komt Anna niet om 14:00 maar morgen om 15:00."
        lines = fit_lines(text, font, 736, 2)
        self.assertIsNotNone(lines)
        self.assertEqual(" ".join(lines), text)
        self.assertIsNone(fit_lines("Niet " + "afspraak " * 100, font, 736, 2))

    def test_now_is_interpreted_in_the_display_timezone(self):
        now = datetime.fromisoformat("2026-12-01T23:30:00+00:00")
        day = normalize({"items": [item("Gisteren")]}, now)
        self.assertEqual(day.date.isoformat(), "2026-12-02")
        self.assertEqual(day.appointments, [])

    def test_message_uses_two_lines_and_retains_negation(self):
        wording = "Papa is niet boodschappen doen. Hij is thuis en krijgt om 14:00 bezoek."
        day = normalize({"items": [item("Koffie"), item("Bericht: " + wording, start=NOW.isoformat())]}, NOW)
        lines = fit_lines(day.message.text, load_font(36), 736, 2)
        self.assertEqual(len(lines), 2)
        self.assertEqual(" ".join(lines), wording)
        image, report = render(day, NOW)
        self.assertFalse(report["message_fallback"])
        self.assertEqual(image.size, (800, 480))

    def test_png_and_truthful_long_message_fallback(self):
        day = normalize({"items": [item("Bericht: " + "Niet thuis " * 100, start=NOW.isoformat())]}, NOW)
        image, report = render(day, NOW)
        self.assertEqual(image.size, (800, 480))
        self.assertEqual(image.mode, "P")
        self.assertTrue(report["message_fallback"])
        self.assertEqual(report["repaired_end_times"], 1)
        self.assertFalse(image.getbbox() is None)

    def test_real_cli_writes_png_and_metadata(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "today.png"
            env = {**os.environ, "PYTHONPATH": str(ROOT / "nas/src")}
            result = subprocess.run([sys.executable, "-m", "dailymum", "--input", str(ROOT / "tests/fixtures/example-calendar.json"), "--now", NOW.isoformat(), "--output", str(target)], env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            with Image.open(target) as image:
                self.assertEqual(image.size, (800, 480))
                self.assertEqual(image.mode, "P")
            self.assertEqual(json.loads(result.stdout)["shown_appointments"], 2)

    def test_exact_three_color_palette_and_restrained_accent_regions(self):
        image, _ = render(normalize({"items": [item("Koffie")]}, NOW), NOW)
        rgb = image.convert("RGB")
        self.assertEqual({color for _, color in rgb.getcolors(800 * 480)}, {(255, 255, 255), (0, 0, 0), RED})
        pixels = rgb.load()
        red_pixels = [(x, y) for y in range(480) for x in range(800) if pixels[x, y] == RED]
        self.assertLess(len(red_pixels), 800 * 480 * 0.02)
        self.assertTrue(all((28 <= x <= 772 and 192 <= y <= 195) or
                            (32 <= x <= 210 and 200 <= y <= 251) for x, y in red_pixels))

    def test_expiry_metadata_changes_without_a_visible_footer(self):
        later = NOW.replace(minute=5)
        before, first = render(normalize({"items": []}, NOW), NOW)
        after, second = render(normalize({"items": []}, later), later)
        self.assertNotEqual(first["valid_until"], second["valid_until"])
        self.assertEqual(before.tobytes(), after.tobytes())


if __name__ == "__main__":
    unittest.main()
