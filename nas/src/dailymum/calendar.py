"""Read a display-day snapshot from one explicitly selected shared calendar."""

import base64
import binascii
from datetime import datetime, time, timedelta
import re
from urllib.parse import parse_qs, quote, urlsplit
from zoneinfo import ZoneInfo

READ_SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly"
DISPLAY_ZONE = "Europe/Amsterdam"
EVENT_FIELDS = ("id", "summary", "status", "visibility", "start", "end", "endTimeUnspecified")


def shared_calendar_id(value):
    value = value.strip()
    if "://" in value:
        url = urlsplit(value)
        if url.netloc != "calendar.google.com" or url.scheme != "https" or not url.path.startswith("/calendar/"):
            raise ValueError("Use a Google Calendar sharing link")
        encoded = parse_qs(url.query).get("cid", [])
        if len(encoded) != 1:
            raise ValueError("The sharing link must contain one calendar ID")
        try:
            token = encoded[0]
            value = base64.b64decode(token + "=" * (-len(token) % 4), altchars=b"-_", validate=True).decode("ascii")
        except (binascii.Error, UnicodeError):
            raise ValueError("Invalid calendar sharing link") from None
    if not re.fullmatch(r"[a-zA-Z0-9._-]+@group\.calendar\.google\.com", value):
        raise ValueError("Specify a shared secondary calendar")
    return value


def read_day(session, calendar, now, zone_name=DISPLAY_ZONE):
    zone = ZoneInfo(zone_name)
    if now.tzinfo is None:
        raise ValueError("--now requires an explicit timezone offset")
    day = now.astimezone(zone).date()
    start = datetime.combine(day, time.min, zone)
    end = datetime.combine(day + timedelta(days=1), time.min, zone)
    url = "https://www.googleapis.com/calendar/v3/calendars/" + quote(shared_calendar_id(calendar), safe="") + "/events"
    params = {
        "timeMin": start.isoformat(),
        "timeMax": end.isoformat(),
        "timeZone": zone_name,
        "singleEvents": "true",
        "showDeleted": "false",
        "fields": f"nextPageToken,accessRole,items({','.join(EVENT_FIELDS)})",
    }
    items, seen = [], set()
    while True:
        response = session.get(url, params=params, timeout=15, allow_redirects=False)
        if response.status_code != 200:
            raise ValueError(f"Google Calendar could not be read (HTTP {response.status_code})")
        page = response.json()
        if not isinstance(page, dict) or page.get("accessRole") not in {"reader", "writerWithoutPrivateAccess", "writer", "owner"}:
            raise ValueError("Google Calendar did not grant access to event details")
        events = page.get("items", [])
        if not isinstance(events, list) or any(not isinstance(event, dict) for event in events):
            raise ValueError("Invalid Google Calendar event response")
        items.extend(
            {key: event[key] for key in EVENT_FIELDS if key in event and key != "visibility"}
            for event in events if event.get("visibility") != "private"
        )
        token = page.get("nextPageToken")
        if token is None:
            return {"timeZone": zone_name, "items": items}
        if not isinstance(token, str) or not token or token in seen:
            raise ValueError("Invalid Google Calendar paging response")
        seen.add(token)
        params["pageToken"] = token


def read_authorized_day(calendar, now, token_path):
    calendar = shared_calendar_id(calendar)
    if not token_path.is_file():
        raise ValueError("A local authorized Google Calendar token file is required")
    try:
        from google.auth.exceptions import GoogleAuthError
        from google.auth.transport.requests import AuthorizedSession
        from google.oauth2.credentials import Credentials
        from requests.exceptions import RequestException
    except ImportError:
        raise ValueError("Install the DailyMum google-calendar extra before using Google Calendar") from None
    try:
        credentials = Credentials.from_authorized_user_file(str(token_path), scopes=[READ_SCOPE])
    except (OSError, ValueError):
        raise ValueError("The Google Calendar token file could not be loaded") from None
    with AuthorizedSession(credentials) as session:
        try:
            return read_day(session, calendar, now)
        except (GoogleAuthError, RequestException):
            raise ValueError("Google Calendar authorization or connection failed") from None
