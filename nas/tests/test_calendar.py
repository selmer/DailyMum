import base64
from datetime import datetime
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from dailymum.calendar import read_day, shared_calendar_id
from dailymum.preview import normalize, render

CALENDAR = "synthetic@group.calendar.google.com"
NOW = datetime.fromisoformat("2026-03-29T10:00:00+02:00")


def response(page=None, status=200):
    return Mock(status_code=status, **{"json.return_value": page})


class SharedCalendarTests(unittest.TestCase):
    def test_decodes_only_explicit_shared_calendar(self):
        cid = base64.urlsafe_b64encode(CALENDAR.encode()).decode().rstrip("=")
        self.assertEqual(shared_calendar_id(f"https://calendar.google.com/calendar/u/0?cid={cid}"), CALENDAR)
        for value in ("primary", f"https://other.example/calendar/u/0?cid={cid}"):
            with self.assertRaises(ValueError):
                shared_calendar_id(value)

    def test_pages_and_filters_feed_the_existing_renderer_on_dst_day(self):
        request = Mock()
        calls = []

        def get(url, *, params, **kwargs):
            calls.append((url, dict(params), kwargs))
            if "pageToken" not in params:
                return response({"accessRole": "reader", "nextPageToken": "next", "items": [
                    {"summary": "Privé", "visibility": "private"},
                    {"id": "coffee", "summary": "Koffie", "start": {"dateTime": "2026-03-29T10:30:00+02:00"},
                     "description": "Never forward this"},
                ]})
            return response({"accessRole": "reader", "items": [
                {"id": "note", "summary": "Bericht: Vanavond eten we thuis.", "start": {"date": "2026-03-29"}},
            ]})

        request.get.side_effect = get
        data = read_day(request, CALENDAR, NOW)
        self.assertEqual(len(calls), 2)
        url, first, options = calls[0]
        self.assertIn("synthetic%40group.calendar.google.com/events", url)
        self.assertEqual(first["timeMin"], "2026-03-29T00:00:00+01:00")
        self.assertEqual(first["timeMax"], "2026-03-30T00:00:00+02:00")
        self.assertEqual(first["singleEvents"], "true")
        self.assertFalse(options["allow_redirects"])
        self.assertEqual(calls[1][1]["pageToken"], "next")
        self.assertNotIn("description", data["items"][0])
        day = normalize(data, NOW)
        self.assertEqual(day.message.text, "Vanavond eten we thuis.")
        image, report = render(day, NOW)
        self.assertEqual(image.size, (800, 480))
        self.assertEqual(report["shown_appointments"], 1)

    def test_failed_second_page_never_returns_a_partial_agenda(self):
        request = Mock()
        request.get.side_effect = [
            response({"accessRole": "reader", "nextPageToken": "next", "items": []}),
            response(status=403),
        ]
        with self.assertRaisesRegex(ValueError, "HTTP 403"):
            read_day(request, CALENDAR, NOW)
        request.get.side_effect = None
        request.get.return_value = response({"accessRole": "reader"})
        self.assertEqual(read_day(request, CALENDAR, NOW)["items"], [])
        request.get.return_value = response({"accessRole": "freeBusyReader"})
        with self.assertRaisesRegex(ValueError, "event details"):
            read_day(request, CALENDAR, NOW)
