# Implementation Plan: Shared Google Photos fallback

**Branch**: `008-google-photos-fallback` | **Date**: 2026-12-26 | **Spec**: [Daily album photo](spec.md)

**Input**: [Feature 007](spec.md). Spec Kit numbers directories independently of Git branches.

## Summary

Keep the existing calendar override. On the first daily draw, prefer the approved album, then Drive. Preserve one choice through restart and withdrawal. The reader always gets the fresh agenda when only photos fail.

**Decision** — The [approved scope](evidence/access.md#approved-scope-for-release) accepts only a complete list in one response. Reject partial data before candidate selection. Defer subsequent pages and use Drive for a first choice when the album cannot qualify. [Research](research.md) documents the dependency on an unofficial page format.

## Technical Context

| Area | Design |
| --- | --- |
| Language and platform | TypeScript on Bun 1.3.10 in the existing Debian NAS container |
| Dependencies | Bun fetch, existing ImageMagick conversion, publisher lock, Calendar and Drive clients. No new service or client software. |
| Storage | One private read-only sidecar and the existing owner-only worker state. No album cache. |
| Testing | Bun tests with injected time, network and random draws, followed by isolated source and display acceptance |
| Scope | One display, one optionally approved collection, one default per Amsterdam date |
| Limits | Shared photo budget in milliseconds equals the minimum of 15000, intervalSeconds × 250 and milliseconds to local midnight minus 5000. Skip intake at zero or below. Existing 32 MiB media cap and 274 × 184 crop. |

## Constitution Check

[DailyMum principles](../../.specify/memory/constitution.md) apply before research and after design.

| Principle | Before research | After design |
| --- | --- | --- |
| I. Calm orientation | Preserve the photo area | Same layout and no error text. Compare agenda pixels and check physical output separately. |
| II. Architecture and privacy | Keep the existing delivery path and permissions | Conditional. A new read-only input requires evidence and owner approval before integration. No public NAS endpoint or automatic sharing. |
| III. Minimal client | NAS selects media | Existing v1 bundle and firmware remain unchanged. |
| IV. Freshness | Photo failure cannot block the agenda | Single deadline, independent reads, no stale album reuse. Verify cadence against the baseline. |
| V. Incremental delivery | Evaluate access first | Stop on a failed trial. No speculative mirror, service or rollout. |

Planning and offline validation fit the constitution. Live intake remains unapproved. No exception is assumed.

## Project Structure

### Documentation (this feature)

[Research](research.md) records access constraints. [Data model](data-model.md) defines selection and recovery. [Album contract](contracts/album.md) specifies private configuration and input validation. [Quickstart](quickstart.md) defines the acceptance evidence.

### Source Code (repository root)

| Proposed change | Responsibility |
| --- | --- |
| `nas/album-probe.ts`, `nas/album-source.ts` | Isolate the synthetic trial from publication. Only retain a proven read-only adapter. |
| `nas/photo-intake.ts` | Separate Drive authentication from selection. Keep Drive checks intact and coordinate source results. |
| `nas/publisher.ts` | Validate optional album configuration independently of the Drive photo reader. Keep calendar approval, destination, lock and sequence checks. |
| `nas/Dockerfile` | Include required runtime modules in the explicit copy list. Exclude the standalone probe and private files. |
| `nas/tests/`, `nas/README.md`, `README.md` | Cover selection, withdrawal and failures. Document setup, contribution scope and removal only after proof. Review public privacy copy before release. |

### Implementation sequence after planning

1. **Access trial** — Verify the [research decision](research.md) with synthetic content and no publication capability. Stop if any required property is missing. Require explicit owner approval for the new source before integrating it.

2. **Private input** — Apply FR-001, FR-005 and FR-007 through the [contract](contracts/album.md). Keep the existing no-album path. A missing Drive reader grant must not suppress a separately approved album. Keep the output writer grant separate.

3. **Selection** — Apply FR-002 to FR-004 and FR-006 through the [state transitions](data-model.md). Start potential reads concurrently under the same deadline. For a pinned day only attempt the override and pinned source. Keep blocking image decoding off the coordinator through cancellable workers with bounded subprocess lifetimes. Prefer the highest ready candidate once higher priorities have failed or time expires. Cancel losing work and prevent late state writes. Wait for readiness only within the original budget.

4. **Cadence** — The existing watch loop sleeps after work. With album intake configured, measure successful cycles from their monotonic start and sleep only to the next future interval boundary relative to that start. Skip missed starts without overlap or catch-up. Preserve failure backoff and unchanged timing for installations without album configuration.

5. **Verification** — Compare actual published fixture frames, private state and timing with feature 004. ISC-49 covers SC-001 through SC-003. ISC-50 covers SC-004 and SC-005. A successful preview alone cannot close either criterion. Do not deploy as part of this plan.
