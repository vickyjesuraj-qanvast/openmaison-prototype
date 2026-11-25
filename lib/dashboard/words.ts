/*
 * (the consistency round 2026-11-25 — Vicky: "I noticed a lot of UI inconsistency and repeats again — can you please fix all of them without any
 * issues"; R1 · R2 · R3, A4-12 · A4-13) **The Dashboard's words over what the modules write**, pure and client-safe. Every Needs your attention
 * row, Your day line, project line and key number is its module's own sentence; the page says it in the house's words:
 *
 *   · **this year's year goes, a weekday takes no comma** — "On hold since 12 Nov ’26" → "On hold since 12 Nov" (`nearText`, lib/format.ts);
 *     another year's stays;
 *   · **"late" is the one word for past its day** — "15 days overdue" → "15 days late", "is overdue" → "is late", "6 leads have an overdue
 *     follow-up" → "a late follow-up", as the To-dos, the bell and the Leads listing say it;
 *   · **a row's sum keeps no cents** — "Refund S$1,090.00 to Benjamin" → "Refund S$ 1,090 to Benjamin", as every row's amount (`moneyCard`).
 *     The Review pane reads the record in full: its money keeps its cents, its days and words follow the first two rules.
 *
 * Words in quotation marks — a client's message, an update's or a file's own title — are someone's own and stay exactly as written. (The reverted
 * Dashboard C round of 2026-11-22 had the same rules, REG-6000s; this is them again on round 6's page, REG-6091.)
 */
import { moneyCard, nearText } from '@/lib/format'

/** "overdue" said "late" — the house's one word for past its day. A capitalised "Overdue" (a name) is left as written: its source was renamed. */
export function lateWords(text: string): string {
  return text
    .replace(/\b(\d+|a|A|one|One) (days?|weeks?|months?) overdue\b/g, '$1 $2 late')
    .replace(/\b(is|are|was|were) overdue\b/g, '$1 late')
    .replace(/ — overdue\b/g, ' — late')
    .replace(/\ban overdue\b/g, 'a late')
    .replace(/\bnothing overdue\b/g, 'nothing late')
    .replace(/(\S) overdue\b/g, '$1 late')
}

/** A sum with cents, as every row's amount writes it — "S$1,090.00" → "S$ 1,090" (`moneyCard`, whole dollars). */
export function wholeDollars(text: string): string {
  return text.replace(/(−|-)?S\$\s?(\d{1,3}(?:,\d{3})+|\d+)\.(\d{2})(?!\d)/g, (_m, neg: string | undefined, whole: string, cents: string) =>
    `${neg ? '−' : ''}${moneyCard(Number(whole.replace(/,/g, '')) * 100 + Number(cents))}`)
}

const outsideQuotes = (text: string, f: (part: string) => string): string =>
  text.split(/(“[^”]*”?)/).map((part) => (part.startsWith('“') ? part : f(part))).join('')

/** A row's title or caption, a key number's caption: the days, "late" and whole dollars. */
export const dashWords = (text: string, now: number): string => nearText(outsideQuotes(text, (p) => wholeDollars(lateWords(p))), now)
/** The Review pane's words: the days and "late" — its money keeps its cents (the pane reads the record in full). */
export const paneWords = (text: string, now: number): string => nearText(outsideQuotes(text, lateWords), now)
