# Local Layout Evidence

The TypeScript renderer generated `output/agenda-photo-preview.png` from the pinned synthetic layout fixture. The 800 × 480 pixels were viewed alongside the approved composition. The red weekday dominates the upper left, the photo region is upper right, and the programme and message sit in separate lower columns. The long appointment uses two lines while preserving the other two appointments. The message area uses a red outline within the output palette. This is a local visual comparison. Physical readability remains unverified.

The alternate renderer is selected by `layout: "agenda-photo"`. The existing Python preview remains usable. The new bundle renders each personal-content frame explicitly and keeps the safe frame and wire encoding shared with the existing producer.

The NAS image also ran with a read-only root filesystem and networking disabled. It generated a 288,256-byte synthetic v1 bundle and `output/agenda-photo-container.png`. The container's DejaVu render was inspected independently of the host font render. After increasing the space between the bold time labels and appointment titles, the container preview preserved all three titles, including the wrapped one, and neither column overlapped.

On 2026-12-04, four tests in `bun test nas/tests/agenda-photo.test.ts` passed. The ESP32 accepted all three candidate frames using the shared v1 decoder. The normal frame was also rendered locally to `output/photo-panel-trial-raster.png` for comparison. See [panel evidence](panel-photo.md) for what the physical run verified.
