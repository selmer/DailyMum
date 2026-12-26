# Feature Specification: Shared Google Photos album as the daily default

**Feature Branch**: `008-google-photos-fallback`

**Feature Directory**: `specs/007-google-photos-fallback`

**Created**: 2026-12-26

**Status**: Implemented for complete single-response lists

**Input**: “Als er geen foto is gedefinieerd in de agenda zou ik graag een foto uit een gedeeld google photos album laten zien.”

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See a family photo without a calendar entry (Priority: P1)

A family member adds a photo to the designated shared Google Photos album. On a day without a calendar photo, the reader sees a familiar picture beside the agenda. Nobody has to copy it to Drive or create a special appointment.

**Why this priority**: The family can keep using the album they already share.

**Independent Test**: Start a fresh display day with one approved album photo, a different Drive default and no calendar photo. Compare the next two updates.

**Acceptance Scenarios**:

1. **Given** both collections contain eligible photos and no default has been chosen today, **when** the first update needs a default, **then** the reader sees a photo from the album.

2. **Given** today's album photo remains eligible, **when** an appointment changes, a relative adds a photo or DailyMum restarts, **then** the same photo stays beside the updated agenda.

3. **Given** a relative added a second eligible photo yesterday, **when** the display next needs a default after local midnight, **then** both photos are candidates without further family action. Yesterday's photo may win again.

### User Story 2 - Reserve a particular photo for a special day (Priority: P2)

A family member can still arrange a birthday photo through the existing all-day `Foto:` entry.

**Why this priority**: A deliberate choice for the occasion takes precedence over a random picture.

**Independent Test**: Add a valid calendar photo while an album photo is visible, then clear the attachment on the same day.

**Acceptance Scenarios**:

1. **Given** a valid calendar photo, **when** the agenda updates, **then** only that photo appears, even if the album is unavailable.

2. **Given** the calendar photo is cleared, **when** the next update succeeds, **then** today's earlier default returns if still eligible. If none was chosen, the first choice follows the table below.

3. **Given** only an ordinary appointment attachment or an unusable `Foto:` attachment, **when** a default is needed for the first time, **then** an eligible album photo takes priority over Drive.

### User Story 3 - Keep the agenda current when sharing changes (Priority: P3)

The family can withdraw a photo or stop sharing the album. The reader still sees today's agenda without technical warnings about missing photos.

**Why this priority**: The agenda remains useful and the family retains control over what appears on the screen link.

**Independent Test**: Compare a failed album read before the day's first choice with loss of access after an album photo appeared. Include a changed appointment in each update.

**Acceptance Scenarios**:

1. **Given** no default has been chosen and the album is unavailable or slow, **when** the agenda updates, **then** an eligible Drive default appears if ready by the normal photo deadline. Otherwise the agenda appears without a photo and the first choice remains open.

2. **Given** Drive already supplied today's default, **when** the album recovers, **then** the Drive choice stands for today. If no default was chosen, the recovered album is eligible immediately.

3. **Given** today's album photo is removed, replaced or no longer verifiable and there is no calendar photo, **when** the next fresh agenda is produced, **then** it has no photo, even if other defaults exist. Only the original choice may return that day after renewed verification.

4. **Given** an accessible album without approval for this display, **when** DailyMum selects a photo, **then** it ignores that album. Neither the screen link nor diagnostic messages reveal the album link or private details.

### Edge Cases

- A video, unreadable image or unrelated attachment cannot displace an eligible photo. An album with only one usable photo can supply it every day.

- Changing albums requires separate approval. A same-day change cannot replace a default already chosen from the old album.

- Removing a photo affects newly produced agendas. An offline screen can retain a previous image until it receives an update. A failed calendar read still follows the existing stale-agenda rules.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: DailyMum MUST allow the operator to designate one optional shared Google Photos album. The operator MUST explicitly approve its current and future eligible photos for the specific link-accessible display. Possession of a link or approval of a Drive folder grants no such permission.

- **FR-002**: Each successful agenda update MUST use the first matching row below. A photo counts as available only if verified and ready within the existing time allowed for photos. A calendar photo is eligible only under the [existing day-photo rules](../002-expand-agenda-photo/spec.md#photo-workflow).

| Situation | Photo shown |
| --- | --- |
| Eligible calendar photo | Calendar photo, preserving any earlier default choice |
| Today's default already chosen | That exact photo if still eligible, otherwise no photo |
| No choice yet and eligible album photos available | One random album photo |
| No choice yet, no eligible album photo available and an eligible Drive photo ready in time | One random eligible photo from `DailyMum Standaardfoto's` |
| Neither source can supply a photo | No photo, with the first choice still open |

- **FR-003**: Every eligible photo in the preferred collection MUST have a chance of selection. DailyMum MUST retain one default per display date across updates, restarts and calendar overrides. A new choice becomes possible at local midnight in the display timezone.

- **FR-004**: A photo added to the approved album MUST become a candidate at the next successful first choice for which it is eligible, without a separate upload, calendar entry or individual selection.

- **FR-005**: Before including an album photo in each new edition, DailyMum MUST verify the album approval, current membership and eligibility of the exact image. Removal, replacement, revoked approval or an inconclusive check MUST exclude it from that edition. Other defaults cannot replace a choice already made that day.

- **FR-006**: Missing, slow, empty or inaccessible albums MUST leave the agenda, date, messages, expiry rules and normal update schedule intact. For a first choice, if the album misses the photo deadline, DailyMum MUST use an eligible Drive photo ready by that deadline. If neither source is ready, it MUST publish the fresh agenda without a photo and retry on the next update that needs a default.

- **FR-007**: DailyMum MUST leave source files and sharing permissions unchanged. Only the displayed image may be shared through the existing screen link. Album links, original files, contributor names, captions, locations and other source details MUST stay out of the published agenda and diagnostic messages.

### Key Entities *(include if feature involves data)*

- **Approved album** pairs one shared collection with one display destination. The operator can withdraw that approval.

- **Eligible album photo** is a readable still image currently in that approved collection that meets the existing photo limits and is suitable for the screen link.

- **Daily default** identifies one exact image and its source for one local date. A calendar photo can temporarily hide it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a different recognizable photo in each source, all eight combinations of available calendar, album and Drive photos on fresh dates produce the result in FR-002, including the no-photo case.

- **SC-002**: Across ten same-day updates including a restart, a new album addition and a calendar override followed by removal, the reader sees exactly one distinct default whenever it is eligible and no calendar photo takes priority.

- **SC-003**: A relative adds one eligible image to an empty approved album. On the first day needing a new default with that image available, it appears without a Drive copy or calendar edit. A second eligible addition joins the next day's choices.

- **SC-004**: Each trial with an absent, empty, unreadable, slow or revoked album delivers the changed appointment and any current message on the normal schedule without reader intervention or photo errors. In two first-choice trials with a late album, a timely Drive photo stays selected after album recovery. A late Drive photo leaves the agenda photo-free and the recovered album supplies the first choice on the next update.

- **SC-005**: Across wrong-destination, unapproved-album, removal, replacement and revoked-access trials, zero new editions contain the excluded photo. No trial exposes source details or changes sharing permissions.

## Assumptions

- The approved release supports a complete single-response listing. An album requiring another page is unavailable for that update. This has no effect on the existing one-default rule.

- This proposal extends [daily defaults](../004-daily-default-photos/spec.md). An unusable calendar photo counts as absent. The Drive collection remains the reserve for the first choice. The display currently uses Europe/Amsterdam.

- The family dedicates an album to non-sensitive pictures suitable for anyone with the screen link. The operator understands that future contributions are included. No actual album is approved by this specification.

- Planning must establish whether unattended, read-only access and reliable withdrawal checks are possible with a shared album. If this requires broader sharing or a change to the [project's privacy or delivery rules](../../.specify/memory/constitution.md), implementation requires a separate decision first.

- The existing screen layout, delivery route, calendar handling and device remain unchanged. Multiple albums, slideshows and copying an entire library are outside scope.
