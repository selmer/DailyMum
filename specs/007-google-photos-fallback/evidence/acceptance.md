# Acceptance evidence

On 26 December 2026 the full NAS suite passed 36 tests in eight files with 2,315 assertions. The [selection](selection.md), [recovery](recovery.md), [access](access.md) and [privacy](privacy.md) reports distinguish synthetic checks from direct observations.

| Target | Evidence |
| --- | --- |
| SC-001 | All eight source combinations, including blank output. |
| SC-002 | Ten editions, overrides, pinned recovery, ambiguous upload and separate reader processes. |
| SC-003 | Newly added candidate, last eligible entry, 17, 256 and 10,001 item lists. Both Amsterdam daylight transitions covered separately. |
| SC-004 | Deadline, recovery, changed agenda, message expiry, skipped periods and unchanged no-album timing. |
| SC-005 | Disposable album removal and revocation, synthetic replacement, destination mismatch and revoked approval while waiting. |

The network-disabled target container passed 26 tests across four files with 1,982 assertions on mounted synthetic fixtures. The two-late-source case uses the coordinator with injected pending jobs. The published blank-frame case uses a stalled album with Drive disabled.

This evidence excludes physical refresh and ordinary production delivery. No test creates a second display link.
