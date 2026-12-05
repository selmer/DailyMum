# Feature Specification: Daily Default Photos

**Feature Directory**: `specs/004-daily-default-photos`

**Created**: 2026-12-05

**Status**: Draft

**Input**: “In plaats van 1 dagfoto zou ik van de standaardfoto map een standaardfotos map willen maken. Als er geen dagfoto is geuploaded dan random één foto pakken uit die map. Per dag 1 foto gebruiken.”

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enjoy One Default Photo for the Day (Priority: P1)

On days without a day photo, the reader sees one familiar photo from the family's collection throughout the day without having to touch the display.

**Why this priority**: The collection provides variety without anyone having to prepare a photo every day.

**Independent Test**: Provide three approved defaults and no day photo, then observe successive agenda updates, a restart and the first update of the next display day.

**Acceptance Scenarios**:

1. **Given** multiple eligible defaults and no eligible day photo, **when** the first successful update with an eligible default occurs, **then** the display shows one randomly selected eligible default.
2. **Given** a default has been chosen and remains eligible, **when** the agenda updates, DailyMum restarts, or the family adds another photo that day, **then** the same default is shown whenever there is no eligible day photo.
3. **Given** the display date advances and there is no eligible day photo, **when** the next successful update has one or more eligible defaults, **then** the new date gets its own random choice. The same image may be chosen again.

### User Story 2 - Choose Today's Photo Explicitly (Priority: P2)

A family member can still deliberately show a photo through the existing day-photo workflow. Clearing the day photo restores the day's default if one is available.

**Why this priority**: A photo chosen for a specific occasion takes precedence over the automatic choice.

**Independent Test**: Start with a visible default, add an approved day photo, and remove it before the end of the display day.

**Acceptance Scenarios**:

1. **Given** a default is visible or the date has no chosen default yet, **when** a valid day photo is available at a successful update, **then** the day photo is the only photo shown.
2. **Given** the day photo takes priority, **when** it is cleared and the next update succeeds on the same display day, **then** the previously chosen default returns if it is still eligible. If no default has been chosen that day and eligible defaults are available, the app chooses one then.

### User Story 3 - Maintain the Default Photo Collection (Priority: P3)

An authorized family member can add approved photos to the existing shared folder and remove photos from it as needed.

**Why this priority**: The family can build a collection while continuing to use its existing folder and approved photo.

**Independent Test**: Begin with one existing approved default, verify it remains available after the rename, and add another approved photo to the same folder.

**Acceptance Scenarios**:

1. **Given** the family can use the existing private default folder and it contains an approved photo, **when** the folder becomes `DailyMum Standaardfoto's`, **then** existing access and the photo's eligibility are preserved and the folder supports multiple candidates.
2. **Given** today's selected default is removed or becomes ineligible and no eligible day photo exists, **when** a fresh agenda is successfully produced, **then** the agenda appears without a photo. Other defaults can be chosen from the next display day.

### Edge Cases

- An empty folder or a folder with only unreadable or unapproved photos produces an agenda without a photo whenever there is no eligible day photo. If an eligible default becomes available later that day, it can be chosen if no default was previously chosen.

- A single eligible default is used every display day that needs a default. Ineligible day photos, ordinary appointment attachments and subfolder contents do not enter the default pool.

- A failed read cannot establish publication eligibility. If an already selected default becomes temporarily unreadable, a fresh agenda can appear without it. It may return on the same day once the same approved photo is readable again.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: DailyMum MUST use the existing private default folder under the name `DailyMum Standaardfoto's`. Authorized family members MUST be able to keep multiple default candidates together without losing existing access or approval of the current photo when the folder is renamed.

- **FR-002**: An eligible day photo MUST take priority over the default. When a day photo is cleared, DailyMum MUST restore that date's existing eligible default on the next successful update, or make its first default selection for the date if eligible candidates are available.

- **FR-003**: On the first successful update of a display day that needs a default and has eligible candidates, DailyMum MUST randomly choose exactly one eligible photo from the default folder. Every eligible candidate MUST have a chance of selection. The chosen default MUST be retained for that date across refreshes, restarts and changes to other candidates. The selection window MUST follow the display timezone, starting at local midnight. The same photo MAY be selected on consecutive dates.

- **FR-004**: With no eligible day photo, DailyMum MUST show a fresh photo-free agenda when there is no eligible default to choose or the chosen default is no longer eligible. It MUST NOT draw a replacement default for the same date after a choice has been made.

- **FR-005**: An eligible photo MUST be readable, suitable for display and approved for the exact link-accessible destination. Approval may cover the exact file revision or direct membership of an explicitly approved intake folder. Source photos and their metadata MUST remain private.

- **FR-006**: The family instructions MUST explain the folder name, multiple-photo workflow, approval requirement, daily selection and day-photo priority.

### Key Entities

- **Default photo collection**: The family's shared private folder containing possible fallback photos.

- **Daily default selection**: The one randomly chosen default associated with a local display date, if a choice has been made.

- **Day photo**: An eligible photo intentionally assigned to a specific date using the existing workflow.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across three consecutive refreshes, one restart and the addition of another eligible candidate on the same date, the displayed default has exactly one identity whenever no day photo is active.

- **SC-002**: In a two-date test across midnight in the configured display timezone, the first successful update requiring a default on each date makes one random choice. With three eligible candidates, a controlled draw for each candidate can select that candidate. An ineligible fourth candidate is never selectable.

- **SC-003**: A sequence of default, eligible day photo and day-photo removal shows the day photo by the next successful update and returns to the original default by the next successful update after removal, with at most one photo visible in each edition.

- **SC-004**: Separate empty, unapproved, unreadable and previously selected-but-removed scenarios produce zero ineligible images, zero same-day replacements after a choice, and a fresh readable agenda when no eligible day photo can take priority.

- **SC-005**: In a rename-and-add trial, the original approved photo and a newly approved addition can both be selected. The family instructions cover all five items in FR-006 and the display's source-sharing permissions are unchanged.

## Assumptions

- “One photo per day” applies to automatic default selection. A family member can still intentionally add or clear a day photo during the day.

- DailyMum uses the configured display timezone for this feature, currently `Europe/Amsterdam`. An operator can approve the designated folder once for the specific display destination.

- This specification extends the [photo workflow from feature 002](../002-expand-agenda-photo/spec.md#photo-workflow). The agenda, message, display layout, freshness and delivery behaviour are outside this feature's scope.
