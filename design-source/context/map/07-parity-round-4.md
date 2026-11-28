# Parity round 4 (REG-610, 2026-09-24)

_Moved verbatim from CLAUDE.md › Map on 2026-11-26 (entry 7 of the round records, in the old order)._

**Parity round 4 (REG-610, 2026-09-24)** — the listing's row selection is on (`LeadsTable selectable`, `workspace.tsx` `selected` / `liveSelected`) with the `BulkBar` (Assign anchors the Assign popover under the sentinel id `BULK` → `addLeadMembers` in `app/leads/actions.ts`, adds only; Delete → the existing dialog), the "C" shortcut (`workspace.tsx` keydown effect), `DatePreset` + `'month'` (`lib/leads/filters.ts`, the modal's chip), the export statement (`components/leads/export-dialog.tsx` with `all` / `shown` / `listingColumns`; `lib/leads/export.ts` `EXPORT_COLUMNS` (25, keyed) · `LISTING_EXPORT` · `columnsFor`; `downloadLeads(rows, format, now, keys)`); probe `verify-parity-r4.cjs` (25).
