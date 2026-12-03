# Feature Specification: Configure Display Wi-Fi

**Feature Branch**: Pending branch assignment

**Created**: 2026-12-03

**Status**: Draft

**Input**: The display works on the current home network and, as reported by the principal, falls back to the phone hotspot. Use Bluetooth from a phone to enter the network name (SSID) and Wi-Fi password for the installation location while retaining the agreed hotspot fallback.

## Ideal State

### L3

One setup visit leaves the display reliably showing the current agenda at its destination, with no network work for its reader.

### L2

An authorized installer can set the destination Wi-Fi on the existing display via Bluetooth from a phone and verify that the agenda loads there.

- The destination network becomes primary after a successful test and confirmation.
- The phone hotspot stays available as an optional fallback.
- A wrong password or interrupted setup leaves a recoverable working configuration.
- The Wi-Fi password stays private throughout setup and use.

### L1

Before or during placement, an authorized installer deliberately starts setup at the display and enters the network name and password via a protected Bluetooth session on the phone. Setup can test the candidate network and the existing agenda path before confirming it. After a successful save, unplugging and reconnecting the screen loads the current schedule without the installer or the hotspot present. If setup fails, the installer can retry and the previously working configuration remains usable. A later password change follows the same process.

## User Scenarios & Testing

### User Story 1 - Set the Primary Network (Priority: P1)

The installer selects the destination Wi-Fi and enters its password during setup. The status distinguishes joining the network from retrieving a valid agenda edition. The installer confirms the new primary after seeing the expected agenda.

**Why this priority**: The reader can plug the display in at its destination and receive updates without depending on the installer's phone.

**Independent Test**: Use two controlled networks and synthetic display content. Configure the second as primary from a phone over Bluetooth, confirm after a fresh agenda refresh, end the Bluetooth session and cycle power with fallback unavailable.

**Acceptance Scenarios**:

1. **Given** a working saved configuration, **when** the installer tests the destination network and confirms after a valid agenda edition reaches the display, **then** the device saves the destination as primary and resumes there after power is restored.
2. **Given** a wrong password, unavailable network or failed agenda retrieval, **when** the installer cancels or retries, **then** the working configuration remains available and setup reports the failing stage without disclosing the password.
3. **Given** a saved agenda destination, **when** Wi-Fi is changed, **then** setup never requires selecting or re-entering that agenda destination.

### User Story 2 - Keep Fallback and Update Credentials (Priority: P2)

The installer retains the agreed phone hotspot as an optional fallback and can update the primary later without depending on current network access.

**Why this priority**: Setup remains recoverable if the router is replaced or the saved password is invalid.

**Independent Test**: With two saved profiles, test a reboot with both networks available, then another reboot with only the hotspot available. Test an interrupted primary change followed by a retry.

**Acceptance Scenarios**:

1. **Given** both saved networks are reachable at boot, **when** the display starts, **then** it uses the primary. With only the configured fallback reachable, it uses that network and reaches the current agenda.
2. **Given** neither network can reach the source, **when** prior content becomes invalid, **then** the display follows its existing safe fallback behavior and local setup remains available.
3. **Given** a credential update is interrupted, **when** the display restarts, **then** it has a complete previous or newly confirmed configuration and can retry setup without a factory reset.

### Edge Cases

- Association without internet access or a valid agenda download is an incomplete end-to-end test. Verify the download over the candidate network itself, with no contribution from fallback, before confirming the update.
- The hotspot may be absent at the destination. It remains optional and does not determine success when the destination Wi-Fi works.
- Check the destination network's compatibility at installation and give an actionable diagnostic when setup cannot proceed, without revealing credentials in status output.
- Background switching from a working hotspot back to the primary without a restart, arbitrary lists of extra networks, and remote credential entry are outside this first setup increment.

## Requirements

### Functional Requirements

- **FR-001**: An authorized installer can enter and revise the primary SSID and password from a phone over Bluetooth, without a setup cable or usable display Wi-Fi.
- **FR-002**: Setup distinguishes connection, retrieval of a valid current edition, and successful save. Confirm a candidate only after its complete verification and explicit installer approval. An unsuccessful, cancelled, or interrupted setup preserves a complete usable saved configuration when one exists.
- **FR-003**: Persist the confirmed primary and the optional fallback across power loss. Prefer the primary at boot and try the fallback when the primary cannot reach the agenda within the configured attempt policy.
- **FR-004**: A Wi-Fi update preserves the existing agenda destination, content permissions and normal freshness behavior.
- **FR-005**: Accept credentials only in an authenticated, encrypted Bluetooth setup session opened by deliberate local activation on the display. End setup on completion, cancellation or inactivity. Passwords never appear in echoed input, command history, diagnostics, display content, repository files, or uploaded payloads. Document storage protection and obtain separate authorization before persisting real credentials using an unencrypted setup.
- **FR-006**: Setup reports success or failure in terms the installer can act on. Separated network, agenda and save outcomes make failures diagnosable without exposing secrets.

### Key Entities

- **Network profile**: Network name, private credential and role of primary or fallback.
- **Candidate configuration**: Proposed Wi-Fi change with verification and confirmation status.
- **Saved configuration**: Last committed primary and optional fallback, independent of the existing agenda destination.

## Success Criteria

### Measurable Outcomes

- **SC-001**: After a confirmed setup and one power cycle without the hotspot or setup equipment, the installed display receives and shows the current agenda on the destination Wi-Fi.
- **SC-002**: Wrong-password and failed-retrieval cases retain the previous configuration. Interrupted saves restart with a complete previous or newly confirmed configuration. All three cases support a successful retry with zero changes to the agenda destination.
- **SC-003**: On two controlled boots, the display uses primary when both networks are available and retrieves the agenda through the configured fallback when primary is unavailable. When both paths fail, the existing expiration and safe-display rules still apply.
- **SC-004**: A second, unauthorized phone cannot submit credentials. The display rejects setup attempts outside an active session. Inspection of setup output, history, diagnostics, repository changes and published data finds zero occurrences of a synthetic test password.

## Assumptions

- The installer has physical access to the display, a Bluetooth-capable phone and permission to use the destination Wi-Fi during setup. The phone's existing hotspot is an optional internet fallback, separate from the Bluetooth setup session. The planning phase selects a compatible phone client and a local setup trigger supported by the installed board.
- The checked-in integrated runtime persists one profile. A separate bench sketch exercises a temporary fallback. The principal reports a working phone fallback on the installed unit. Verify the installed build and its ability to retain both profiles before choosing a migration path.
- The deployed Google Calendar, publisher, Drive destination and ESP32 display bundle contract remain the baseline. This scope covers Wi-Fi setup and its verification, separate from the [agenda and photo feature](../002-expand-agenda-photo/spec.md).
