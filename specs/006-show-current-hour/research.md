# Research: Show the Current Hour

## Render the hour with the agenda

**Decision**. Extend the layout shared by the normal and programme-only frames in [the NAS renderer](../../nas/agenda-layout.ts). Format the existing edition instant as a full Dutch date plus a two-digit hour in `Europe/Amsterdam`. Use the 24-hour `h23` convention so local midnight is `00 uur`.

**Rationale**. [The publisher](../../nas/publisher.ts) captures the edition instant before collecting calendar data. [The bundle builder](../../nas/display-bundle.ts) passes that instant to the renderer and uses it for the display-day bounds. A single instant avoids mismatched date and hour at midnight. Repeated local hours yield the same label, while a spring clock change skips the missing hour.

**Alternatives considered**. The [linked offline-preview commit](https://github.com/Martins-AI-bieb/DailyMum/commit/c8d8bfa720c0d83befc907d67b9ee80ecef9593a) renders `HH:MM` every minute. A firmware-rendered clock would split typography and content decisions between the NAS and the panel. The requested hour-only label fits the existing frame path.

## Fit the combined label on the same row

**Decision**. Keep the existing x=35, y=187 anchor and use a fixed 34 px regular date-line size for both photo states. Reserve a 12 px gap before the photo at x=508, giving a 461 px fitting budget.

**Rationale**. A local ImageMagick label-width probe with the Kermit DejaVu Sans font screened the dates of 2026 at 40 px and then compared the widest candidates across representative hour labels. The longest sample, `10 september 2026 00 uur`, measured 540 px at 40 px, 472 px at 35 px and 459 px at 34 px, including the leading-space measurement allowance. Final acceptance must check the actual raster for all date/hour combinations in a representative year and readability on the installed panel.

**Alternatives considered**. A smaller date only on longer days would vary its appearance. Truncating or wrapping would break the one-line requirement. Using the empty photo area would change the date line whenever a photo appeared.

## Deliver hour changes through the ordinary cycle

**Decision**. Keep the existing five-minute publisher and device checks, v1 bundle and 180-second panel rest. Observe the 12-minute target in a healthy, stable-content trial.

**Rationale**. When only edition metadata advances, the selected mode and visible-frame digest can stay identical, and [the firmware](../../firmware/runtime_probe.ino) can extend the deadline without refreshing. Some existing freshness-mode switches can redraw identical pixels when the selected frame kind changes; this is outside the hour-only mechanism. The normal and programme deadlines still govern expiry. At midnight the existing safe fallback can bridge the gap to the first admissible edition with the new date.

The publisher and fetcher each sleep for 300 seconds after their work completes. Their processing time, phase, panel readiness and refresh time determine the actual latency. The panel rest usually overlaps the wait for new work. A recent unrelated refresh can still delay a new edition. Previous live publisher evidence measured roughly five minutes between publications, and the previous [ESP32 startup test](../../firmware/ISA.md) measured about 37 seconds from drawing to sleep. These observations inform the target; they do not prove the combined feature timing.

Include a normal poll that narrowly misses the first new-hour edition in the timing trial. Successful work in both loops can still push this case past 12 minutes. If the measured phase causes a miss, evaluate aligning the single existing NAS watch loop with hour boundaries and rerun acceptance. The 180-second interval is measured between refreshes during uninterrupted operation. A hard power loss resets the existing firmware's uptime clock.

**Alternatives considered**. A separate hourly publication job would add a second scheduling path. Slow polling would delay ordinary agenda and message changes. Shortening freshness deadlines to the next hour would increase stale warning transitions on temporary network loss. A partial-refresh experiment is outside the feature.
