# Feature Specification: Wider Agenda Column

**Feature Directory**: `specs/005-widen-agenda-column`

**Created**: 2026-12-05

**Status**: Draft

**Input**: Give the left agenda column more room for titles. Set appointment titles at the same size as the `Vandaag:` heading and use the proposed layout from the UX discussion.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read More of Each Appointment (Priority: P1)

The reader scans the day's three appointments and sees longer titles in full without asking the family to shorten ordinary calendar entries.

**Why this priority**: An appointment's purpose matters as much as its time. The wider column makes ordinary titles easier to display in full.

**Independent Test**: Render an agenda with `Samen koffie drinken`, `Je dochter komt op bezoek` and `Avondeten` as three consecutive appointments. Compare the result with the [800 × 480 reference](reference.png).

**Acceptance Scenarios**:

1. **Given** those three appointments, **when** the agenda appears, **then** the first title stays on one line, the second uses two, and the third is shown in full.
2. **Given** a different ordinary title needs two lines and the other titles fit one line each, **when** all three are shown, **then** each title stays next to its own time and the next appointment remains distinct.
3. **Given** the three available rows already use the shared extra line, **when** another title cannot fit in one line, **then** the existing Dutch fallback `Titel te lang` occupies that row and the time and other appointments remain visible.

### User Story 2 - Keep the Whole Screen Familiar (Priority: P2)

The reader can still locate the weekday, date, photo and message at a glance. Bold, aligned times make it easy to scan the agenda from top to bottom.

**Why this priority**: Extra title space should support the main purpose of the screen and preserve the family's message area.

**Independent Test**: Render the reference agenda and its example message with and without a photo, then compare the four regions. Assess the changed typography on the installed panel at the usual reading distance.

**Acceptance Scenarios**:

1. **Given** the reference agenda and `Papa is boodschappen doen.`, **when** the revised edition appears, **then** all appointment times and the entire message are visible in their own columns and the message uses at most three lines.
2. **Given** an optional photo is added or cleared, **when** the corresponding edition appears, **then** the title and message columns retain the same positions and available width.

### Edge Cases

- Titles wrap at word boundaries. A single word wider than the title column uses the existing Dutch fallback. The family workflow accepts ordinary calendar titles without a fixed character cap.

- When more than three appointments qualify, the existing priority and chronological display order apply. The overflow notice remains visible alongside three rows and a wrapped title.

- The first title in display order that needs two lines and fits the available space uses the shared extra line. A second long title can still appear in full if it fits a single line.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The 800 × 480 edition MUST give appointment titles at least 330 px of usable width with 32 px text, matching the size of the `Vandaag:` heading. The proposed reference moves the title start from x=142 to x=132 and the divider from x=445 to x=475.

- **FR-002**: The agenda MUST retain three ordinary appointment slots and one shared extra title line. Wrap at word boundaries and use the existing Dutch fallback when a title cannot fit its available lines. All-day and timed labels MUST stay readable and separated from the title text.

- **FR-003**: The weekday and full date MUST retain their established hierarchy, the optional photo MUST retain its position, and the agenda and message columns MUST keep stable positions when the photo is added or cleared. Use the existing black, white and red display palette.

- **FR-004**: The revised message column MUST accommodate the reference message in at most three lines at its current readable size. Existing appointment ordering, overflow and expiry behavior and the supported display edition remain applicable.

- **FR-005**: Acceptance MUST distinguish verification of the rendered design from readability on the installed panel at the reader's usual viewing distance.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The rendered edition measures 800 × 480, with an appointment title area of at least 330 px, a fixed left-aligned start, and both titles and `Vandaag:` at 32 px. Each bold time or all-day label clears the title area.

- **SC-002**: The exact three example titles in Story 1 render with line counts of 1, 2 and 1, with no clipping, rewrites, overlaps or title fallback. In a separate fixture, `Samen koffie drinken bij Anne in de tuin` fits in two lines when it has the shared line.

- **SC-003**: Separate fixtures for a second long title, a single overwide word and a fourth eligible appointment show the expected Dutch fallback or overflow notice. With an overflow notice and one wrapped title, all three selected times still fit.

- **SC-004**: In reference cases with and without a photo, the weekday, date and photo slot retain their placement. The message fits in at most three lines, remains entirely within its column, and the output uses only the supported three colors.

- **SC-005**: From the usual seat, the reader identifies the weekday and the next displayed timed appointment in at least four of five calm observations, without touching the device. Run the observations with the revised typography and include a wrapped title in the fixture. Record panel readability as unverified until this probe is available.

## Assumptions

- [The generated screenshot](reference.png) is the proposed visual reference. The layout leaves the upper area intact and keeps a fixed division between agenda and message.

- Measured sample titles suggest around 20 characters on one line and 35–40 over two lines. Letter widths and word breaks determine fit. These counts are planning guidance.

- Existing Calendar entry, photo selection, publication, hardware and freshness behavior are outside the layout change.
