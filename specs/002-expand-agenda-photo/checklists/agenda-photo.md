# Requirements Review Checklist: Three Appointments and an Optional Photo

**Purpose**: Review the requirements for screen readability, photo selection, privacy and freshness before implementation.

**Created**: 2026-12-03

**Feature**: [Specification 002](../spec.md)

**Review Ownership**: The reviewer marks `[x]` when the written requirement satisfies the question. Implementation and acceptance evidence are tracked separately.

## Completeness and Clarity

- [X] CHK001 Are the positions, visual hierarchy and supported palette of all four screen areas defined for both the photo and photo-free layouts? [Completeness, Spec §Visual Reference, §FR-002]

- [X] CHK002 Do the requirements define what counts as an ordinary appointment or family message, including the representative title and message lengths that must fit alongside the photo? [Clarity, Gap, Spec §FR-001, §SC-004]

- [X] CHK003 Do the requirements specify the intended treatment of zero appointments, a fourth appointment, and a title requiring two lines, including where the overflow notice is allowed? [Coverage, Spec §User Story 1, §SC-004]

- [X] CHK004 Are the rules for preserving proportions, cropping and omitting unsuitable portraits and landscapes clear enough to produce the same acceptance decision across reviewers? [Clarity, Gap, Spec §Edge Cases, Contract §Renderer and wire output]

## Consistency and Scenario Coverage

- [X] CHK005 Do the specification, plan and contract agree that a valid `Foto:` item takes priority over the default, that removal restores the eligible default, and that absent candidates leave the photo area empty? [Consistency, Spec §Clarifications, §Photo Workflow, §SC-002]

- [X] CHK006 Are candidate rules explicit for multiple `Foto:` items on one day, multiple attachments to one item and multiple images in the default folder? [Coverage, Spec §Photo Workflow, Contract §Family input and selection]

- [X] CHK007 Are the eligible calendar, local day boundary and exclusion of ordinary attachments and `Foto:` control items from appointment rows defined consistently? [Consistency, Spec §Photo Workflow, Contract §Family input and selection]

- [X] CHK008 Are outcomes specified separately for an absent photo, an unreadable or inaccessible photo, and a failed agenda source, including which situations allow a fresh photo-free edition? [Exception Flow, Spec §FR-004, §FR-006, Data Model §Transitions]

- [X] CHK009 Does the specification distinguish weekday rollover and source expiry from message expiry, including how long a previously approved photo may remain visible when the display is offline? [Recovery, Spec §FR-006, Contract §Renderer and wire output, Research §R4]

## Privacy and Dependencies

- [X] CHK010 Is it clear who may select a photo and who may authorize its publication, plus what counts as explicit authorization for the exact photo and display destination? [Clarity, Gap, Spec §FR-003, §FR-005, Data Model §Photo approval]

- [X] CHK011 Do the requirements cover withdrawal of approval and replacement of bytes under the same file ID, including the expected fallback and the limits of clearing an offline display? [Recovery, Gap, Spec §FR-004, §FR-005, Research §R3–R4]

- [X] CHK012 Is the boundary explicit between private input files and link-readable output, including source metadata, diagnostics and the existing publication destination? [Privacy, Spec §FR-005, §SC-003, Contract §Family input and selection]

- [X] CHK013 Is the need for a separate, restricted source reader documented, with a clear path for the layout work if that dependency remains unverified? [Dependency, Plan §Constitution Check, Tasks §T011, §T014]

## Acceptance Quality and Traceability

- [X] CHK014 Are the physical readability criteria reproducible from the specified viewing distance, type-size baseline, orientation task and four-of-five threshold, with missing observations recorded as unavailable? [Measurability, Spec §SC-001, Tasks §T017]

- [X] CHK015 Is “next successful update cycle” defined so a reviewer can tell when a photo change reaches the panel and distinguish it from a successful upload? [Measurability, Spec §FR-004, §SC-002, Quickstart §Installed-panel validation]

- [X] CHK016 Do the requirements define the reference comparison and allowable adaptations for wrapping, palette and contrast clearly enough to judge acceptance on the real screen? [Measurability, Spec §Visual Reference, §SC-004, §SC-005]

- [X] CHK017 Are the requirements for preserving the current display format, expiration behavior and unchanged-pixel refresh policy traceable to acceptance evidence for the same installed firmware? [Traceability, Spec §FR-006, Contract §Renderer and wire output, Tasks §T018]

## Notes

- Mark an item after reviewing the cited requirement. Record unclear or missing wording next to the relevant item.

- This checklist is for a standard pre-implementation review. The [built-in specification checklist](requirements.md) and the [implementation tasks](../tasks.md) have their own markers.
