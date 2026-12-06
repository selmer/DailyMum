# Feature Specification: Show the Current Hour

**Feature Directory**: `specs/006-show-current-hour`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Show the current hour as `HH uur` after the date. Update it hourly so the e-paper panel can stay quiet between updates. The [referenced GitHub commit](https://github.com/Martins-AI-bieb/DailyMum/commit/c8d8bfa720c0d83befc907d67b9ee80ecef9593a#diff-6c0f681f30011ae4cee965b90e4c1294966d0d7df6cecbb0579795849698c82f) demonstrates a time display in the offline preview.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read the hour at a glance (Priority: P1)

The reader sees the approximate time next to today's date without operating the screen. For example, at 14:32 the line reads `5 december 2026, 14 uur`.

**Why this priority**: The hour gives orientation without the visual interruption of a minute clock.

**Independent Test**: Display a short date and a long date with and without a photo and a family message. Read the date and hour together on the installed panel at the usual viewing distance.

**Acceptance Scenarios**:

1. **Given** a fresh agenda at 09:47 Amsterdam time, **When** it appears, **Then** the full Dutch date is followed by `09 uur` on the same line.
2. **Given** the longest rendered Dutch date and a photo, **When** the agenda appears, **Then** the complete date and hour remain readable and clear of the photo and headings. The same line stays in place without the photo.

---

### User Story 2 - See the new hour without extra flicker (Priority: P2)

The reader sees each new hour through the ordinary display cycle. Agenda and message changes can still update the screen during the hour.

**Why this priority**: A full e-paper refresh takes long enough to interrupt reading. One hour change is useful and fits the existing panel limits.

**Independent Test**: With fixed calendar content and working connectivity, observe at least two ordinary hour boundaries. Separately change a family message during an hour.

**Acceptance Scenarios**:

1. **Given** unchanged agenda content at 14:58, **When** the display next refreshes for the hour change, **Then** it shows `15 uur` within 12 minutes of 15:00 under normal operation. Subsequent minutes in that hour cause no time-only refresh.
2. **Given** an eligible family message change at 15:20, **When** the ordinary screen update displays it, **Then** the date line still shows `15 uur` and the panel's minimum rest interval is respected.
3. **Given** that the previous edition has expired during an outage, **When** the hour passes and no valid agenda can be shown, **Then** the display uses its existing stale-data fallback. On recovery, the next eligible edition shows the current hour.

### Edge Cases

- At midnight the next dated edition advances both the date and the hour together, starting with `00 uur`.
- When summer time starts, the hour follows local time and skips the missing hour. When winter time starts, the repeated hour has the same label and causes no time-only refresh by itself.
- Following a missed hour boundary or restart, a fresh edition shows the actual hour of that edition. Missed hours do not replay.
- The longest date and widest rendered hour must fit together both with and without the photo. The weekday keeps its visual prominence.
- During a connectivity interruption, an otherwise valid retained edition can still show its original hour. The existing expiry limits and warnings remain in force.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The normal agenda and the agenda without a message MUST show the full Dutch date followed on the same line by a comma, a space and the current local hour in two-digit, 24-hour `HH uur` form, with values `00 uur` through `23 uur`.
- **FR-002**: The hour MUST follow the display timezone, `Europe/Amsterdam`, and the date and hour on each edition MUST describe the same local time. Their display MUST fit on one line across both photo states without clipping, overlap, or displacement of other content.
- **FR-003**: The hour label MUST change only when the displayed local hour changes. If pixels and freshness state remain unchanged, another edition in the same hour MUST cause no physical refresh solely for timekeeping.
- **FR-004**: A visible hour change MUST reach the screen via the ordinary publication and display cycle. The screen MUST wait at least 180 seconds from the completion of a refresh to the start of the next. Agenda and message updates MUST remain eligible at their normal cadence.
- **FR-005**: The hour MUST use the same freshness rules as the agenda it is printed on. The expiration warning, message expiry, midnight handling and recovery MUST continue to operate through the existing display route.

### Key Entities

- **Display edition** is one readable agenda state for the configured local date and hour, with an optional photo and message.
- **Hour label** is the two-digit local hour plus the Dutch word `uur`. It belongs to the date line in both regular agenda states.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across all 24 hour labels and Dutch date strings for a representative year, the line contains the complete date and hour in both photo states without clipping or overlap. On the installed screen, an observer reads the full long-date example correctly at the usual seat.
- **SC-002**: With working connectivity, ordinary update intervals and unchanged agenda content, two successive distinct hours are visible within 12 minutes of their boundaries. Each causes at most one time-only physical refresh and successive refreshes respect the 180-second rest interval.
- **SC-003**: One controlled midnight, one forward clock change and one repeated local hour produce the expected Dutch date and hour labels, without time-only refreshes for a skipped or repeated label.
- **SC-004**: One successful mid-hour message change and one expired-data recovery follow the existing display behavior. The recovered edition shows the current local hour, and the stale-data warning contains no current-hour claim.

## Assumptions

- The 12-minute target allows for the existing publication and retrieval schedules and the full panel refresh. It assumes ordinary connectivity and successful publication.
- The requested scope is the installed DailyMum agenda via its existing NAS-to-Drive route. The offline preview commit is a design reference; minute watching and partial refresh are outside this feature.
- The current date remains fully spelled out. Typography must preserve the weekday hierarchy and be verified on the existing panel at the usual viewing distance.
