# Feature Specification: Three Appointments and an Optional Photo

**Feature Branch**: Pending branch assignment

**Created**: 2026-12-03

**Status**: Draft. The visual reference and photo submission workflow are agreed.

**Input**: Revise the DailyMum screen to show up to three appointments and optionally one photo, using the supplied design and the family photo workflow below.

## Clarifications

### Session 2026-12-03

- Q: Should family be able to hide both photos for one day while keeping the default in Drive? → A: Option A. Clearing the day photo restores the approved default. With no eligible day photo and an empty default folder, the agenda appears without a photo.

## Ideal State

### L3

At a glance, the reader sees what today holds and can enjoy one familiar photo without losing the calm, readable agenda.

### L2

The existing screen comfortably shows three appointments, with room for an optional family photo.

- The weekday, date and programme remain easy to find from the usual seat.
- The layout accommodates a photo and an ordinary family message alongside the programme.
- Family can deliberately show, replace or remove a photo remotely.
- A missing or unsuitable photo leaves a complete, readable agenda.

### L1

The same DailyMum panel continues to show today's Dutch date, appointments and family messages without requiring interaction. The large weekday anchors the upper left and an optional photo occupies the upper right. The lower half places the agenda and family message side by side. A third appointment fits at a readable size, including when a photo is present. More appointments follow the existing selection and overflow rules. A photo problem leaves the programme and its existing freshness rules intact.

## Visual Reference

Use the 1619 × 972 `image.png` design attached on 2026-12-03 as the layout reference for the 800 × 480 panel. The sample text and portrait illustrate the layout only.

| Area | Design to preserve |
|---|---|
| Upper left | Small Dutch introductory line, prominent uppercase weekday in red, full date beneath it. |
| Upper right | One optional landscape photo area with softened corners. Without a photo, leave the header calm and preserve the positions of the other content. |
| Lower left | `Vandaag` with a calendar cue, then three rows of left-aligned bold times and appointment titles. |
| Lower right | `Bericht` with a speech cue and its own message area, visually separate from the agenda. |
| Across the screen | Strong contrast and thin red separators. Adapt the mockup's continuous gray photo tones and pale pink message fill to the panel's black, white and red palette. Keep ordinary messages calm and understandable without color. |

## User Scenarios & Testing

### User Story 1 - Read Three Appointments at a Glance (Priority: P1)

The reader sees three ordinary appointments with their times and titles on the same screen. The weekday, date and family message remain easy to locate.

**Why this priority**: Seeing a third appointment helps the reader understand more of the day without operating the display.

**Independent Test**: Display days with zero, two, three and four eligible appointments on the installed panel and observe the programme from the usual seat.

**Acceptance Scenarios**:

1. **Given** three ordinary appointments, **when** today's edition appears, **then** all three are shown together, with the established ordering and clear times and titles.
2. **Given** four eligible appointments, **when** today's edition appears, **then** the existing priority rules select which appointments fit and the screen shows the established Dutch overflow notice.
3. **Given** an ordinary family message alongside three ordinary appointments, **when** today's edition appears, **then** the programme and message are both visible without reducing the established readable type size.

### User Story 2 - Show or Remove a Family Photo (Priority: P2)

An authorized family member can choose a photo to show, replace or clear it remotely. The reader sees the result on the normal screen without taking action.

**Why this priority**: A familiar image can make the screen feel more personal while the agenda remains immediately useful.

**Independent Test**: Add a publication-approved test image, replace it, then clear it. Observe three successive successful updates on the installed display.

**Acceptance Scenarios**:

1. **Given** an approved photo and three ordinary appointments, **when** the next successful update completes, **then** one photo and all three appointments are visible together.
2. **Given** a day photo is showing, **when** an authorized family member removes its calendar item or attachment and the next successful update completes, **then** the eligible default appears. If there is no eligible default, the agenda appears without a photo.
3. **Given** there is no eligible day photo, **when** an authorized family member replaces or clears the default and the next successful update completes, **then** the eligible replacement appears or the agenda appears without a photo.
4. **Given** a new photo is unavailable, unreadable or ineligible for publication, **when** a fresh agenda is available, **then** the display updates the agenda using the next eligible photo choice.

### Edge Cases

- A long title or message uses the existing faithful fit and overflow behavior. A photo must not force fewer than three ordinary appointments or smaller agenda type.
- Portrait and landscape photos preserve their proportions. An image that cannot be presented acceptably leaves the agenda usable without a photo.
- The display can show one active photo. Attachments to ordinary appointments, automatic rotation and showing multiple photos remain outside this iteration.
- Publication or device outages continue to follow the baseline freshness and fallback rules, including removal of stale display content.

## Requirements

### Functional Requirements

- **FR-001**: Show up to three ordinary eligible appointments simultaneously with legible times and titles, both with and without a photo.
- **FR-002**: Use the selected visual hierarchy and locations for the Dutch weekday and date, photo, programme and message. Preserve the baseline appointment ordering, overflow indication and family-message behavior.
- **FR-003**: Let an authorized family member add, replace or remove a day photo through the dedicated calendar item and manage the default photo through the shared Drive folder.
- **FR-004**: Apply photo changes through the normal update cycle. Render the agenda when there is no eligible photo.
- **FR-005**: Publish only photos approved for the exact link-accessible display. Approval can cover the exact source bytes or the direct contents of one explicitly authorized intake folder. Keep the source image, its metadata and other source files outside the shared display output.
- **FR-006**: Preserve the existing screens and rules for stale, expired or unavailable agenda content. The photo must not delay those transitions.

### Key Entities

- **Day programme**: Today's eligible appointments, existing selection priorities and optional family message.
- **Display photo**: One explicitly selected image with publication eligibility and an active or cleared state.
- **Display edition**: One agenda screen with either the active eligible photo or the photo-free layout.

## Success Criteria

### Measurable Outcomes

- **SC-001**: On the installed screen, all three ordinary appointments are visible at the agreed readable type size in both photo states. From the usual seat, the reader meets the baseline orientation target in at least four of five calm observations for the changed layout.
- **SC-002**: By the next successful update cycle, a valid day photo overrides the default, clearing the day photo restores the eligible default, and clearing the default with no eligible day photo produces the photo-free agenda. All transitions require zero reader actions.
- **SC-003**: In separate absent, unreadable and unapproved photo cases, the valid agenda appears with zero ineligible images. The shared output exposes zero photo source files or source metadata.
- **SC-004**: A four-appointment fixture preserves the established selection order and shows the overflow notice. A fixture with three ordinary appointments, an ordinary message and a photo shows all three together with the message.
- **SC-005**: An 800 × 480 candidate compared with the reference retains all four content areas in their specified locations, with the weekday as the dominant text and no overlaps. On the panel, the photo and message remain distinguishable from the agenda using only the supported palette.

## Assumptions

- Three appointments is the proposed ordinary capacity. The visual reference and physical test establish what fits with the longest ordinary text on the existing panel.
- The shared calendar remains the entry point for appointments and messages. The baseline [display specification](../001-daily-agenda-display/spec.md) governs behavior outside this change.
- The reference establishes the composition. Exact text sizes and photo crop are set against the installed panel and its readability acceptance.
- The agreed publication boundary treats anything visible in the link-accessible display edition as public. If a desired photo needs to stay private, the photo feature needs a separately approved delivery decision before that photo can be used.
## Photo Workflow

Use the two sources together with one visible photo at a time. A photo-free day follows from having no eligible photo in either source.

| Priority | Family action | Display result |
|---|---|---|
| 1. Photo for today | Save an all-day `Foto:` item on the shared display calendar with one approved Google Drive image attached. | That photo takes priority for the item's display day. The `Foto:` item occupies no appointment row. Removing the item or its attachment restores the normal fallback on the next successful update. |
| 2. Default photo | Keep one approved default photo in a dedicated private shared Drive folder. | It appears when there is no eligible photo for today. An empty folder leaves the agenda photo-free. |

Only the designated inputs are candidates. Ordinary appointment attachments stay outside photo selection. Explicit publication approval continues to apply to either route. Calendar attachments reference Drive files, so the publisher needs separate read access to any eligible source file. Verify that contract with a synthetic image before planning implementation. [Google Calendar attachment permissions](https://support.google.com/calendar/answer/6192039?hl=en-gb)
