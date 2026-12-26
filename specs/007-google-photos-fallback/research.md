# Research — shared album fallback

Reviewed 2026-12-26. No family URL, account or live album was used.

## Access and feasibility

**Decision** — Make a read-only trial with a purpose-made, already shared synthetic album the first implementation milestone. Keep production intake disabled until every [trial condition](quickstart.md#access-trial) passes. No supported unattended shared-link interface was established.

**Rationale** — Google's [Library changes](https://developers.google.com/photos/support/updates) removed shared album operations in March 2025. [Picker](https://developers.google.com/photos/picker/guides/get-started-picker) needs a person to choose items. [Ambient](https://developers.google.com/photos/partner-program/overview) requires partner acceptance. Neither documents the required background access via an existing album link.

[Sharing guidance](https://support.google.com/photos/answer/9789702?hl=en) explains link access and invalidation on reset. Treat the URL as a secret. The [terms](https://policies.google.com/terms?hl=en) restrict automated access contrary to machine-readable instructions. The [Photos directives](https://photos.google.com/robots.txt) exclude several album and photo paths. Check the actual hosts and routes at trial time. Absence of a named path alone does not establish permission. Stop on uncertainty, restricted access, login, challenge or a need for undocumented private calls.

**Alternatives considered** — A [community downloader](https://github.com/simonmiddleton/download-google-photos) illustrates the web approach but does not guarantee complete enumeration, permitted access or timely withdrawal. Avoid copying it into the publisher. A manual export breaks the contribution workflow and cannot prove removal. If the trial fails, retain feature 004 unchanged and report the unmet condition. Do not silently substitute a different service.

## Independence and deadlines

**Decision** — Separate Drive authorization from optional album access. Evaluate candidates under one absolute deadline, with a single decision and state writer.

**Rationale** — [Photo intake](../../nas/photo-intake.ts) currently returns early without Drive approval or after a token failure. [Publisher](../../nas/publisher.ts) already limits photos to the least of 15 seconds, a quarter interval and time until Amsterdam midnight minus five seconds. [Image conversion](../../nas/agenda-layout.ts) blocks synchronously. Separate cancellable execution for competing sources prevents a slow decode from starving a ready fallback. Test under the actual container resource limits before enabling.

**Alternatives considered** — Sequential album then Drive can consume the whole budget. First response wins violates calendar priority. Reusing an old album listing after an outage can publish withdrawn content.

## Publication and recovery

**Decision** — Use the existing [private mount](../../deploy/compose.yaml), separate destination approval and a source-aware daily choice. Verify current membership on every edition that uses the album. Preserve existing Drive records.

**Rationale** — A still-working image URL does not establish membership. The state already persists the choice before a potentially ambiguous upload. A second store could disagree after a restart.

**Alternatives considered** — An album mirror, a new database or credentials on the display add private data and extra recovery paths. The current two-plane display format already carries the required crop.
