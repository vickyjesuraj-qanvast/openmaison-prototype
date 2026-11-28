# Parity round 1 (REG-607, 2026-09-24)

_Moved verbatim from CLAUDE.md › Map on 2026-11-26 (entry 4 of the round records, in the old order)._

**Parity round 1 (REG-607, 2026-09-24)** — Settings › Leads › **Reasons** (`settings.lead_reasons`, `LeadReasons` in `lib/settings/types.ts`, read by the On Hold / Lost dialogs — `LostDialog` takes a competitor / expected restart and hints at logged contacts), `leads.area` (District) · `ic_number` · `customer_id` (migration 0033; the form, the info column, the import, `createQuote` pre-fill), the vocabulary in `lib/leads/enums.ts` (key collection = 1.0's five, style + three, channels + In person, outcomes + Not interested), Undo after Lost / On Hold (`moveStage` returns `{ logId }`), `countLiveSigningLinks` on Delete, Owner / Admin gates (`assertCanDelete`, Settings `canManage`), repair R41; probe `verify-parity-r1.cjs` (40).
