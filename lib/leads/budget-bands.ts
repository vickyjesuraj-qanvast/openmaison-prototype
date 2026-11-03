/*
 * The client's budget on a lead, in 1.0's four bands (parity map, FB-077 — 1.0's comparative analytics). One rule for every place that groups
 * leads by budget: Company › Reports › Finance's "By budget range" (lib/finance/reports.ts) and the lead's AI brief's budget fit
 * (lib/leads/brief-figures.ts — the pending pass 2026-11-03, PL item 1). Pure and client-safe.
 */
export const BUDGET_BANDS: readonly { label: string; upTo: number }[] = [
  { label: 'Under S$30,000', upTo: 3_000_000 }, { label: 'S$30,000 – S$60,000', upTo: 6_000_000 }, { label: 'S$60,000 – S$100,000', upTo: 10_000_000 }, { label: 'S$100,000 and over', upTo: Number.MAX_SAFE_INTEGER },
]
export const NO_BUDGET = 'No budget'
/** The band a budget falls in — "No budget" for an unknown one (stored as 0). */
export const budgetBand = (minor: number | null | undefined): string => (!minor || minor <= 0 ? NO_BUDGET : BUDGET_BANDS.find((b) => minor < b.upTo)!.label)
