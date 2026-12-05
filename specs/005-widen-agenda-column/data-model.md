# Data Model: Wider Agenda Column

| Entity | Existing input and rendering attributes | Constraints |
|---|---|---|
| Appointment row | Selected occurrence, time or all-day label, original title and fitted display lines | At most three appointments. Titles are left-aligned at 32 px in a 330 px box. Each row has one line, with one additional line shared across the three rows. Preserve the existing priority and chronological display order. |
| Title line allowance | One default line per selected occurrence, one shared additional line, and the existing Dutch fallback | The first successfully wrapped title consumes the shared line. A title too wide to fit within the available lines uses `Titel te lang`. Keep the time visible. |
| Agenda-photo layout | Weekday/date/photo above fixed agenda and message groups, optional message, and overflow notice | Draw on the existing 800 × 480 canvas. The photo affects only the existing photo rectangle. Title and message widths stay fixed across photo states. |
| Display edition | Existing normal, programme-only and safe frames, three frame hashes and deadlines | The normal frame includes any current message. Programme-only retains the agenda and photo pixels and clears the message region. The safe frame retains its existing unavailable screen. The v1 payload and deadline semantics carry through unchanged. |

These are rendering attributes of existing inputs. There is no storage, configuration or authoring schema change.
