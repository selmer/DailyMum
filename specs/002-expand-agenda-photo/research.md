# Research: Three Appointments and an Optional Photo

## R1. Producer-only layout

**Decision**: Compose from one normalized snapshot in the existing renderer and expose an explicit programme-only variant alongside the normal PNG. Encode both with the current palette and v1 packing. Use deterministic black-and-white dithering inside the photo area only and adapt the mockup's pink message area for the panel's palette. Budget a wrapped title row while retaining three ordinary appointments.

**Rationale**: The current bundle producer finds a black horizontal divider at one of two fixed rows and clears everything beneath it. The selected design places the programme alongside the message, so that approach would erase valid appointments. The current consumer selects frames by validity and digest independently of layout. The longest sample title may need a second line at baseline text size. Prefer fit and physical readability over literal one-line reproduction.

**Alternatives considered**: A geometry-derived crop mask duplicates the renderer's layout assumptions. A new bundle version or device-side composition adds a device change without solving a requirement absent from v1.

## R2. Calendar override and Drive fallback

**Decision**: Plan one whole-day `Foto:` occurrence in the existing dedicated calendar, with one Drive attachment selected from a dedicated private photo intake. A separate fallback location under the intake holds at most one default photo. Use authenticated reads by file ID. Shortcuts, files outside the configured direct folders and ambiguous selections are ineligible.

**Rationale**: Calendar exposes Drive file IDs and its sharing permissions are separate from Drive's. Restrict photo reads to the intake folders and keep the output publisher's existing `drive.file` authorization dedicated to the output. Consider a separate NAS-only reader identity with private reader access only to the intake, no domain delegation, and read-only Google authorization, subject to the synthetic access probe and explicit authorization. The current grant's usable files cannot be inferred from ordinary Drive sharing alone. [Calendar event fields](https://developers.google.com/workspace/calendar/api/v3/reference/events), [attachment permissions](https://support.google.com/calendar/answer/6192039?hl=en-gb), [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Drive sharing](https://developers.google.com/workspace/drive/api/guides/manage-sharing), [Drive media download](https://developers.google.com/workspace/drive/api/guides/manage-downloads).

**Alternatives considered**: The default folder alone loses scheduling. Attachments alone provide no standing default. Broadening credentials on an existing personal Drive or making source files link-readable gives wider access than the workflow requires. If the private reader model cannot be proven, proceed with the layout and synthetic photo fixtures while the live intake decision is reviewed.

**Evidence still required**: With separate authorization, use disposable synthetic files to verify that a newly added intake image inherits reader access, a Calendar event exposes its ID, an outside file cannot be downloaded, source media are inaccessible anonymously, and the reader cannot write. Use Google's documented parent filter and media endpoint. [Drive folder queries](https://developers.google.com/workspace/drive/api/guides/search-files), [Drive files.get](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/get).

## R3. Separate selection from publication approval

**Decision**: Bind a private affirmative approval to the source ID, hash of downloaded bytes and output destination. Reuse an existing approval for those exact bytes. Accept JPEG and PNG initially, enforce download and decoded-pixel limits, handle orientation and transparency consistently, and give the renderer a local validated image. Publish only rasterized screen pixels through the existing output route.

**Rationale**: Files can be replaced while their Drive ID stays the same. A folder upload or calendar attachment does not express explicit consent for link-readable output. A changed payload, rejected image or failed read yields the next eligible choice. Count ambiguous candidates as ineligible and report reasons using private bounded diagnostics without photo data.

**Alternatives considered**: Folder membership alone broadens consent beyond the approved bytes. Reusing the last known photo after a failed read can retain content after a removal or permission change.

## R4. Photo lifetime fits v1

**Decision**: The photo belongs to the validated display day in both personal-content frames. Its offline lifetime ends with the existing programme deadline, which is bounded by the current two-hour source limit and local midnight. Message expiry removes only the message. Removal or replacement while connected takes effect with the next successful update and permitted panel refresh.

**Rationale**: The existing format has only two content deadlines and an unconditional safe frame. An independent intraday photo deadline would require another transition or removal of still-valid agenda content. The all-day convention gives day photos a predictable boundary without changing firmware. During an outage, clearing a remote image cannot reach a screen that is offline. The last validated pixels remain subject to the existing deadline, subject to panel power and refresh ability.

**Alternatives considered**: Removing all photos when the message expires makes the photo dependent on a separate family message. Encoding a fourth frame is unnecessary for the planned whole-day workflow.
