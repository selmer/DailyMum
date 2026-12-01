# Requirements Readiness Checklist: Daily Agenda Display

**Purpose**: Review the completeness, clarity, consistency and measurability of reader
experience, family editing, reliability and privacy requirements before task generation.

**Created**: 2026-12-01

**Feature**: [Daily Agenda Display](../spec.md)

**Context**: [Implementation plan](../plan.md), [display contract](../contracts/display-bundle.md),
[family input contract](../contracts/family-input.md), [data model](../data-model.md).

**Scope and Depth**: Standard, compact cross-document review; focus C selected by the
project owner: usability and reliability, including consistency with the plan.

**Review Ownership**: Reviewer-owned requirements-quality artifact. Mark an item `[x]`
only after an explicit review determines that the written requirement is satisfactory.
All generated items remain unchecked; this command does not perform that review.

**Marker Semantics**: `[x]` means requirements quality has been reviewed and accepted.
It does not mean implementation or hardware acceptance is complete.

## Requirement Completeness

- [x] CHK001 Are the weekday/date hierarchy, stable information positions, Dutch wording,
  color-independent meaning and absence of reader interaction specified for normal,
  programme-only and unavailable states? [Completeness, Spec §FR-001–002, §FR-010;
  Display contract §Display Selection and Deadlines]

- [x] CHK002 Are event capacity, long-title handling and overflow indication defined
  without silently omitting relevant appointments or reducing readability? [Completeness,
  Spec §FR-005–007; Family input contract §Programme Calendar]

- [X] CHK003 Are saved calendar messages, automatic end-time repair, faithful long-text
  adaptation and neutral fallback defined without requiring a second family workflow?
  [Completeness, Spec §FR-008; Family input contract §Automatic Normalization]

- [x] CHK004 Are the permitted public content and excluded private fields specified
  separately from source/editor approval and file-sharing permissions? [Completeness,
  Spec §FR-014; Family input contract §Privacy and Maintenance]

## Requirement Clarity

- [X] CHK005 Are reference row capacity, font sizes and automatic text-fit rules distinguished
  from family-facing restrictions, so ordinary saved entries are handled without manual
  rewriting? [Clarity, Spec §FR-006, §FR-008; Screen layout §Capacity and Text Fit]

- [x] CHK006 Is the periodic update cadence documented and justified for a calendar
  prepared in advance with occasional family edits, without assuming urgent delivery
  or frequent edits? [Clarity, Spec §FR-009, §SC-002; Plan §Technical Context]

- [x] CHK007 Are source validation time, publication time, download time, printed
  validity and physical completion consistently distinguished? [Clarity, Spec §FR-010,
  §FR-016; Data model §Source Snapshot, §Maintenance Evidence]

- [X] CHK008 Are valid supplied end times, missing/unusable ends, date-only starts and DST
  ambiguities covered by deterministic automatic rules? [Clarity, Spec §FR-008;
  Family input contract §Automatic Normalization]

## Requirement Consistency

- [x] CHK009 Are periodic content updates distinguished from mandatory message-expiry
  and day-boundary invalidation, so scheduled retrieval never extends an expired item's
  validity? [Consistency, Spec §User Story 1 scenario 2, §User Story 3 scenarios 2/5,
  §FR-008–010, §SC-002–003]

- [x] CHK010 Are unchanged-content refresh requirements consistent with necessary
  changes to the printed validity footer and manufacturer-required maintenance refresh?
  [Consistency, Spec §FR-013; Plan §Phase 1: Design and Contracts;
  Display contract §Stable Pixels and Source Freshness]

- [x] CHK011 Do all documents preserve finished appointments when capacity permits,
  prioritize ongoing/upcoming items during overflow and distinguish selection priority
  from final chronological order? [Consistency, Spec §Clarifications, §FR-005–006;
  Data model §Display Appointment]

- [x] CHK012 Is early omission of a short-lived message or early transition to the safe
  state explicitly compatible with the promised message visibility and update timing?
  [Consistency, Conflict, Spec §User Story 3 scenario 1, §FR-008–009;
  Display contract §Display Selection and Deadlines]

## Acceptance Criteria Quality

- [x] CHK013 Does physical readability acceptance define viewing distance, lighting,
  permitted prompting, observable success and the outcome when reader observation is
  unavailable? [Measurability, Spec §SC-001; Plan §Technical Context]

- [x] CHK014 Do timing criteria define completion deadlines, allowed clock uncertainty
  and required refresh lead time without assuming instantaneous panel clearing?
  [Measurability, Spec §SC-002–004; Display contract §Display Selection and Deadlines]

- [x] CHK015 Are publication, retrieval and actual display evidence separately defined,
  including when their status must remain unknown? [Measurability, Spec §FR-016,
  §SC-007; Data model §Maintenance Evidence]

## Scenario Coverage

- [x] CHK016 Are normal, empty, unavailable and invalid-source states distinguished
  for both calendar and message content, including which unaffected information may
  remain visible? [Coverage, Spec §FR-007–010; Data model §Family Message,
  §Source Snapshot; Family input contract §Shared Calendar]

- [x] CHK017 Are requirements for interrupted updates, expired cached editions, cold
  offline boot and restored connectivity defined without treating download success as
  renewed source validity? [Coverage, Spec §User Story 4, §Edge Cases;
  Display contract §Validation and Activation, §HTTPS and Cache Contract]

- [x] CHK018 Are requirements for unavailable or lost power distinguished from the
  guarantees that apply while powered, including the limits of a visible validity label?
  [Coverage, Spec §Edge Cases, §FR-017; Display contract §Display Selection and Deadlines]

## Edge Case Coverage

- [x] CHK019 Are recurring cancellations, exclusive all-day ends, overlapping days,
  timezone changes and equal-time appointment ordering covered consistently?
  [Coverage, Spec §Edge Cases, §FR-003–006; Data model §Display Day,
  §Display Appointment]

- [x] CHK020 Are outcomes defined for message expiry near midnight or another refresh
  transition, and for an expiry too close to permit safe display and removal?
  [Coverage, Spec §FR-008–010; Display contract §Display Selection and Deadlines]

- [ ] CHK021 Does one saved calendar revision supply both text and time fields, without a
  separate confirmation step, editable table or monitoring requirement for family?
  [Consistency, Spec §FR-008; Family input contract §Shared Calendar]

## Non-Functional Requirements

- [x] CHK022 Are endpoint trust, redirect restrictions, invalid content rejection and
  rejection of interactive download requirements stated without allowing security
  relaxation to achieve connectivity? [Completeness, Spec §FR-012;
  Display contract §HTTPS and Cache Contract]

- [x] CHK023 Are privacy requirements explicit about who can approve public text,
  which resources stay private and what diagnostics must exclude? [Completeness,
  Spec §FR-014; Family input contract §Privacy and Maintenance;
  Data model §Maintenance Evidence]

- [x] CHK024 Are editor authorization, authorization loss and unattended credential
  lifecycle requirements defined separately from device transport access?
  [Completeness, Spec §FR-004, §FR-008, §Assumptions;
  Research §R5. Account Authorization Stays on the NAS Side; Gap]

## Dependencies and Assumptions

- [x] CHK025 Are exact panel compatibility, memory/flash capacity, anonymous transport
  and propagation assumptions explicitly identified as unproven execution prerequisites
  rather than completed design validation? [Assumption, Plan §Technical Context,
  §Delivery Milestones and Evidence Gates; Research §Research Closure]

- [x] CHK026 Are the scope and stop conditions of each feasibility gate defined, including
  what dependent work must wait and who decides if a failed gate requires a changed
  architecture? [Completeness, Plan §Delivery Milestones and Evidence Gates;
  Constitution §Governance]

## Ambiguities and Conflicts

- [x] CHK027 Is the fixed-day readability goal reconciled with within-day reordering or
  replacement of visible rows during overflow, with the permitted change in presentation
  clearly stated? [Ambiguity, Spec §FR-002, §FR-006;
  Data model §Display Appointment]

- [x] CHK028 Are prototype completion, physical placement readiness, content approval
  and deployment authorization separately defined so that document review cannot be
  mistaken for product acceptance or permission to publish? [Consistency, Spec §FR-017,
  §Assumptions; Plan §Delivery Milestones and Evidence Gates;
  Constitution §Governance]

## Notes

- All 28 items are pending review. Wording that names a conflict or gap identifies a
  review question, not a completed finding or an instruction to change the design.

- References beginning Spec, Plan, Research, Data model and the two contract names
  refer to the current feature documents. Constitution refers to
  [the project constitution](../../../.specify/memory/constitution.md).
  [Research](../research.md) provides the documented dependency decisions.

- Mark an item `[x]` only after a reviewer has accepted its requirements quality.
  Keep unresolved items unchecked and record the precise ambiguity or needed decision.
  Agent evaluation requires an explicit reviewer request.

- `$speckit-implement` reads custom checklist state as a gate and must not change its
  markers. The built-in `requirements.md` checklist has its separate specify/clarify lifecycle.

- This checklist assesses written requirements, not code execution, API responses,
  hardware behavior or actual reader suitability. Tasks are not yet generated.

## Revised Plan Review — 2026-12-01

**Focus**: Combined usability/reliability and cross-document consistency, as previously
selected (C). Standard depth; reviewer review before task generation. The questions
below supplement the original review and remain unchecked. Earlier text and markers
are preserved as recorded, without asserting a new review of those items.

- [X] CHK029 Is the two-row reference layout consistently identified as the current
  candidate, with the earlier four-row example in CHK005 clearly distinguished from
  the capacity now proposed for physical validation? [Consistency, Conflict,
  Plan §Technical Context; Screen layout §Canvas and Regions; earlier CHK005]

- [X] CHK030 Is the space and priority for the overflow indication defined clearly
  enough to preserve two readable appointment rows, fixed columns and the separate
  message area without collisions or smaller text? [Completeness, Ambiguity,
  Spec §FR-002, §FR-006; Screen layout §Capacity and Text Fit]

- [X] CHK031 Are long titles/messages adapted automatically with names, numbers, times and
  negations preserved, and is honest fallback defined when faithful fit is impossible?
  [Clarity, Spec §FR-008; Screen layout §Capacity and Text Fit]

- [X] CHK032 Do revised acceptance criteria consistently assess periodic change pickup
  and automatic recovery without reintroducing a short response-time promise through
  an example polling interval or an assumed frequency of family edits? [Consistency,
  Spec §FR-009, §FR-011, §SC-002, §SC-004; Plan §Update Cadence;
  Quickstart §3. Family Editing and Healthy End-to-End Updates]

- [X] CHK033 Are the conditions for changing a candidate font size or row capacity
  documented so that a faithful preview comparison and physical readability acceptance
  cannot be mistaken for the same approval? [Measurability, Spec §SC-001;
  Screen layout §Acceptance Basis; Plan §Technical Context]

- [X] CHK034 Are the fixed-region requirements explicit for no-message, programme-only
  and unavailable states, including which date/validity claims disappear in the safe
  state and which ordinary content positions remain stable? [Coverage, Spec §FR-002,
  §FR-010; Screen layout §Normal and Degraded States]

The earlier "all 28 items pending" note describes the generated baseline, not a fresh
evaluation of subsequently changed reviewer markers. This addition contains six pending
questions and does not change any previous review state.

## Automatic Input Handling Review — 2026-12-01

- [X] CHK035 Do acceptance criteria include saved calendar entries with missing end times
  and long text that are handled without family repair or status monitoring, rather than
  counting technical rejection as successful processing? [Coverage, Spec §SC-002;
  Tasks T034–T039; Family input contract §Text That Fits Without Family Repair]

Changed questions CHK003/005/008/021/031 are reopened because their earlier wording assumed
an input-repair burden the project owner rejected. Other reviewer marks are preserved.
