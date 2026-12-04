/**
 * (the sales demo 2026-11-30 — reviewer 5's D-23) A bell row's stored words, read in the row standard: money as "S$ 6,104" (a space, whole dollars —
 * cents only when there are some, "S$ 38.50"), and "on no PO" as "with no PO". Stored text is never rewritten; this runs at read time, beside
 * `inStudioWords`, in the bell only (a paper or an email keeps its own cents).
 * (Round 19 — the audit's SH-05, REG-8192) …and the bell's money is the Dashboard's: `moneyCard`, whole dollars ("S$ 5,530" for the record the Dashboard prints so).
 */
import { moneyCard } from '@/lib/format'
export function inRowWords(text: string): string {
  if (!text) return text
  return text
    .replace(/S\$\s?(\d[\d,]*)(?:\.(\d{2}))?/g, (_m, whole: string, cents: string | undefined) => moneyCard(Math.round(Number(`${whole.replace(/,/g, '')}.${cents ?? '00'}`) * 100)))   // (Round 19 — SH-05, REG-8192) through `moneyCard`, as the Dashboard prints the same record: whole dollars
    .replace(/\bon no PO\b/g, 'with no PO')
}
/** (Round 19 — SH-05) A derived reminder's title without its "Overdue: " lead — its red meta says "overdue" once. */
export const withoutOverdueLead = (title: string): string => title.replace(/^Overdue:\s*/i, '')
