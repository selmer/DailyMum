"""Offline rendering of already-expanded Calendar-shaped occurrences.

No live API, semantic summarizer, firmware or account state is implied by this module.
Full words are wrapped faithfully; content that cannot fit receives an honest notice.
"""

from dataclasses import dataclass
from datetime import datetime, date, time, timedelta, timezone
from pathlib import Path
import os
from zoneinfo import ZoneInfo

from PIL import Image, ImageDraw, ImageFont, ImageChops

WEEKDAYS = ("maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag")
MONTHS = ("januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december")
RED = (176, 32, 32)
CLOCK_FORMAT = "%H:%M"  # current local time on the date line, e.g. 13:52


def load_font(size, bold=False):
    override = os.environ.get("DAILYMUM_BOLD_FONT" if bold else "DAILYMUM_FONT")
    suffix = "Bold" if bold else "Regular"
    candidates = [override, f"/usr/share/fonts/google-noto/NotoSans-{suffix}.ttf",
                  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    for candidate in candidates:
        if candidate and Path(candidate).is_file():
            return ImageFont.truetype(candidate, size)
    raise ValueError("Set DAILYMUM_FONT and DAILYMUM_BOLD_FONT to installed TrueType fonts")


def clean(text):
    return " ".join(str(text).replace("\u200b", "").split())


def fit_lines(text, font, width, limit):
    """Return full original words in measured lines, or None; never truncate meaning."""
    lines = []
    for word in clean(text).split():
        if font.getlength(word) > width:
            return None
        if lines and font.getlength(lines[-1] + " " + word) <= width:
            lines[-1] += " " + word
        else:
            lines.append(word)
        if len(lines) > limit:
            return None
    return lines


def header_layout(weekday):
    """Center a single sentence with uniform regular typography and normal spacing."""
    prefix = "Vandaag is het"
    font = load_font(42)
    prefix_width = font.getlength(prefix)
    weekday_width = font.getlength(weekday)
    gap = font.getlength(" ")
    left = (800 - prefix_width - gap - weekday_width) / 2
    return [(prefix, left, 100, 42, False),
            (weekday, left + prefix_width + gap, 100, 42, False)]


def clock_text(now, zone):
    """Current local time as zero-padded 24-hour HH:MM in the display zone."""
    return now.astimezone(zone).strftime(CLOCK_FORMAT)


def date_line(day, now):
    """Date followed by the current local time, e.g. "1 december 2026, 13:52"."""
    return f"{day.date.day} {MONTHS[day.date.month - 1]} {day.date.year}, {clock_text(now, day.zone)}"


def local_time(value, zone):
    if not value:
        raise ValueError("Missing calendar time")
    if value.get("dateTime"):
        parsed = datetime.fromisoformat(value["dateTime"].replace("Z", "+00:00"))
        if parsed.tzinfo:
            return parsed.astimezone(zone)
        # fold=0 selects the earlier repeated local time; roundtrip advances a gap.
        candidate = parsed.replace(tzinfo=zone, fold=0)
        return candidate.astimezone(timezone.utc).astimezone(zone)
    if value.get("date"):
        return datetime.combine(date.fromisoformat(value["date"]), time.min, zone)
    raise ValueError("Calendar time requires dateTime or date")


@dataclass(frozen=True)
class Entry:
    identity: str
    text: str
    start: datetime
    end: datetime
    all_day: bool


@dataclass
class DisplayDay:
    date: date
    zone: ZoneInfo
    appointments: list[Entry]
    message: Entry | None
    repaired_ends: int
    now: datetime

    def select(self, capacity):
        def priority(entry):
            if entry.all_day:
                return (0, 0, entry.text.casefold(), entry.identity)
            if entry.start <= self.now < entry.end:
                return (1, entry.start.timestamp(), "", entry.identity)
            if entry.start > self.now:
                return (2, entry.start.timestamp(), "", entry.identity)
            return (3, -entry.end.timestamp(), "", entry.identity)
        selected = sorted(self.appointments, key=priority)[:capacity]
        return sorted(selected, key=lambda e: (not e.all_day, e.start.timestamp(), e.identity))


def normalize(source, now):
    zone = ZoneInfo(source.get("timeZone", "Europe/Amsterdam"))
    if now.tzinfo is None:
        raise ValueError("--now requires an explicit timezone offset")
    now = now.astimezone(zone)
    start_day = datetime.combine(now.date(), time.min, zone)
    end_day = datetime.combine(now.date() + timedelta(days=1), time.min, zone)
    appointments, messages = [], []
    repaired = 0
    for index, value in enumerate(source.get("items", [])):
        if value.get("status") == "cancelled":
            continue
        start = local_time(value.get("start"), zone)
        try:
            end = local_time(value.get("end"), zone)
            if value.get("endTimeUnspecified") or end <= start:
                raise ValueError("Unusable end")
        except (ValueError, TypeError):
            end = datetime.combine(start.date() + timedelta(days=1), time.min, zone)
            repaired += 1
        if not (start < end_day and end > start_day):
            continue
        title = clean(value.get("summary", ""))
        message = title.casefold().startswith("bericht:")
        text = clean(title.split(":", 1)[1]) if message else title
        entry = Entry(str(value.get("id", index)), text or "Een afspraak in de agenda", start, end, "date" in value["start"])
        if message:
            if text and start <= now < end:
                messages.append(entry)
        else:
            appointments.append(entry)
    chosen = max(messages, key=lambda e: (e.start.timestamp(), e.identity), default=None)
    appointments.sort(key=lambda e: (not e.all_day, e.start.timestamp(), e.identity))
    return DisplayDay(now.date(), zone, appointments, chosen, repaired, now)


def render(day, now):
    now = now.astimezone(day.zone)
    image = Image.new("RGB", (800, 480), (255, 255, 255))
    draw = ImageDraw.Draw(image)

    def text(x, y, value, size, bold=False, align="left", color=(0, 0, 0)):
        font = load_font(size, bold)
        anchor = {"left": "ls", "center": "ms", "right": "rs"}[align]
        bounds = draw.textbbox((x, y), value, font=font, anchor=anchor)
        if bounds[0] < 0 or bounds[1] < 0 or bounds[2] > 800 or bounds[3] > 480:
            raise ValueError("Text would escape the canvas")
        draw.text((x, y), value, font=font, fill=color, anchor=anchor)

    message_lines, message_fallback = [], False
    if day.message:
        message_lines = fit_lines(day.message.text, load_font(30), 736, 2)
        if message_lines is None:
            message_fallback = True
            message_lines = ["Er staat een lang bericht in de agenda"]
    compact = len(message_lines) > 1
    capacity = 1 if compact else 2
    chosen = day.select(capacity)
    if not compact and any(fit_lines(e.text, load_font(36), 598, 1) is None for e in chosen):
        capacity = 1
        chosen = day.select(capacity)
    overflow = len(day.appointments) - len(chosen)

    for wording, x, baseline, size, bold in header_layout(WEEKDAYS[day.date.weekday()]):
        text(x, baseline, wording, size, bold)
    text(400, 159, date_line(day, now), 36, align="center")
    draw.line((28, 193, 772, 193), fill=RED, width=2)
    text(32, 240, "Vandaag", 28, True, color=RED)
    if overflow:
        text(772, 240, "Meer afspraken vandaag", 24, align="right")
    if not chosen:
        text(32, 298, "Vandaag geen afspraken", 36)
    appointment_fallbacks = 0
    for index, entry in enumerate(chosen):
        baseline = (298, 359)[index]
        label = "Hele dag" if entry.all_day else entry.start.strftime("%H:%M")
        text(32, baseline, label, 24 if entry.all_day else 36, True)
        lines = fit_lines(entry.text, load_font(36), 598, 1 if compact or capacity == 2 else 2)
        if lines is None:
            lines = ["Een afspraak past niet volledig"]
            appointment_fallbacks += 1
        for offset, line in enumerate(lines):
            text(174, baseline + offset * 40, line, 36)
    separator = 322 if compact else 393
    draw.line((28, separator, 772, separator), fill=(0, 0, 0), width=2)
    for index, line in enumerate(message_lines):
        text(400, (370 + index * 42) if compact else 440, line, 30, align="center")
    midnight = datetime.combine(day.date + timedelta(days=1), time.min, day.zone)
    valid_until = min(now + timedelta(hours=2), midnight)
    if day.message:
        valid_until = min(valid_until, day.message.end)
    footer = f"Geldig tot {valid_until.day} {MONTHS[valid_until.month - 1][:3]}. {valid_until:%H:%M}"
    text(772, 468, footer, 14, align="right")
    report = {"width": 800, "height": 480, "shown_appointments": len(chosen),
              "overflow": overflow, "repaired_end_times": day.repaired_ends,
              "message_fallback": message_fallback, "appointment_fallbacks": appointment_fallbacks,
              "valid_until": valid_until.isoformat(), "clock": clock_text(now, day.zone),
              "verification": "offline-preview-only"}
    palette = Image.new("P", image.size, 0)
    palette.putpalette([255, 255, 255, 0, 0, 0, *RED] + [0] * 759)
    ink_mask = image.convert("L").point(lambda value: 255 if value < 128 else 0)
    palette.paste(1, mask=ink_mask)
    red_channel, green_channel, _ = image.split()
    red_mask = ImageChops.subtract(red_channel, green_channel).point(lambda value: 255 if value >= 72 else 0)
    palette.paste(2, mask=red_mask)
    return palette, report
