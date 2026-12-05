# Photo Workflow Evidence

On 2026-12-04 the complete local regression suites passed 12 Bun and 16 NAS preview and Calendar tests.

The synthetic publisher checks use mocked Google endpoint responses with separate Calendar, source-photo reader and output writer scopes. The path produces distinct day, default and no-photo payloads. Removing the day attachment and denying the day asset both give the default. Wrong approval destination and changed bytes are rejected. The tests also exercise DST date bounds, duplicate day items, suppression of ordinary attachments, source folder membership, absence of the source ID in output and zero uploads after a Calendar read failure.

Live Google access and installed-panel behavior are still unverified. No source permissions, credentials or live output were changed. The new layout and photo configuration are opt-in.
