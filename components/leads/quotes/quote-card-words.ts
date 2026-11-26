import { displayDateNear, displayDayNear, daysFromToday, daysSince } from '@/lib/format'   // (the consistency round 2026-11-25, R1) the house's day words, no this year's year
import { clientValidityPassed, isQuoteOverdue, sentToClientOf, viewedSince, waitingOnClient, type QuoteListRow } from '@/lib/leads/quote-filters'
import { isDecidedStatus } from '@/lib/quotes/confirm'
import { quoteStatusLabel, quoteStatusTone } from '@/lib/quotes/status-words'
import { awaitsCountersign } from '@/lib/contracts/countersign'   // (UAT round 2026-11-01, rows 621 · 623)

/*
 * (Quotes on the move, K4 — P-06 · A-07 · A-08, the owner's "please go ahead" 2026-10-22) The phone card's third line, pure: a READ-ONLY
 * status chip (the status changes on the quote, Q-04) and its "since" — what the card can say about where the quote stands today:
 * "opened 3 Oct · expires in 4 days", "sent 16 Sep · not opened", "approved 21 Sep · not sent", "edited yesterday", "signed 12 Sep".
 * A quote out with the client past its Valid until wears "Expired {date}" as the chip (REG-625's mark), and the line says when it went.
 * Every word comes from the record; nothing is invented about the client.
 */
export type CardChip = { label: string; color: 'default' | 'green' | 'yellow' | 'blue'; /** out with the client past its Valid until */ expired: boolean }
export type SinceWord = { text: string; tone?: 'red' }

/** "today" · "yesterday" · the date — for a stamp that looks back. */
export function whenWord(d: Date, now: number): string {
  const days = daysSince(d, now)   // (Vicky's pending calls 2026-11-25, R10-7) today / yesterday by the studio's day
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return displayDateNear(d, now)
}

/** The chip: the status, in the house tag's tones — went out = blue, done = green, waits on an approver or expired = yellow, the rest plain. */
export function cardChip(q: QuoteListRow, now: number): CardChip {
  /* (UAT round 2026-11-01, rows 514 · 515) another quote on the lead was confirmed or signed since this one went out — its link is closed */
  if (q.linkClosed && !isDecidedStatus(q.status)) return { label: 'Link closed', color: 'yellow', expired: false }
  if (clientValidityPassed(q, now) && q.validUntil) return { label: `Expired ${displayDateNear(q.validUntil, now)}`, color: 'yellow', expired: true }
  /* (the calm UI build 2026-10-27, T-01 · 4-04) the status set on screen — With client, Waiting for approval. (Vicky's pending calls 2026-11-25,
     R10-1) in the one tone map every list reads (`quoteStatusTone`): Waiting for approval amber now, as the desk's chip, a VO's and an invoice's */
  return { label: quoteStatusLabel(q.status), color: quoteStatusTone(q.status), expired: false }
}

/** The "since" beside the chip — at most three short pieces, the first the one that matters most on the move. */
export function sinceWords(q: QuoteListRow, now: number): SinceWord[] {
  const out: SinceWord[] = []
  const sent = sentToClientOf(q), seen = viewedSince(q)
  const expired = clientValidityPassed(q, now)
  /* (the calm UI build 2026-10-27, W-376) the chip already says Signed / Confirmed — the line says the day, once */
  /* (UAT round 2026-11-01, rows 621 · 623) the client said yes first — it waits for the studio's countersign: said after the day */
  const cs = awaitsCountersign(q) ? [{ text: 'to countersign' }] : []
  if (q.status === 'Signed') { out.push({ text: displayDateNear(q.signedAt ?? q.updatedAt ?? q.createdAt, now) }, ...cs); return out }
  if (q.status === 'Confirmed') { out.push({ text: displayDateNear(q.confirmedAt ?? q.updatedAt ?? q.createdAt, now) }, ...cs); return out }
  if (q.linkClosed) { out.push({ text: `${q.linkClosed.number} ${q.linkClosed.word}` }); return out }   // (rows 514 · 515) which quote closed it
  if (q.status === 'Draft') out.push({ text: `edited ${whenWord(q.updatedAt ?? q.createdAt, now)}` })
  else if (q.status === 'Sent for Approval') out.push({ text: `since ${displayDateNear(q.submittedAt ?? q.sentAt ?? q.updatedAt ?? q.createdAt, now)}` })
  else if (waitingOnClient(q) && sent) {
    if (seen) out.push({ text: `opened ${displayDateNear(seen, now)}` })
    else out.push({ text: `sent ${displayDateNear(sent, now)}` }, { text: 'not opened' })
  } else if (q.status === 'Approved') out.push({ text: `approved ${displayDateNear(q.approvedAt ?? q.updatedAt ?? q.createdAt, now)}` }, { text: 'not sent' })
  /* the price's life, while the client holds the quote and it still stands — the chip already says "Expired" otherwise */
  let validity = false
  if (!expired && q.validUntil && (q.status === 'Sent to Client' || q.status === 'Approved')) {
    const left = daysFromToday(q.validUntil, now)   // (Vicky's pending calls 2026-11-25, R10-7)
    if (left === 0) out.push({ text: 'expires today' })
    else if (left > 0 && left <= 14) out.push({ text: `expires in ${left} ${left === 1 ? 'day' : 'days'}` })
    else if (left > 14) out.push({ text: `valid until ${displayDateNear(q.validUntil, now)}` })
    validity = left >= 0
  }
  /* the follow-up's day (REG-470): when it is overdue, always; otherwise only where no validity line says the next date */
  if (q.dueAt) {
    const late = isQuoteOverdue(q, now)
    if (late) out.push({ text: `due ${displayDayNear(q.dueAt, now)}`, tone: 'red' })
    else if (!validity) out.push({ text: `due ${displayDayNear(q.dueAt, now)}` })
  }
  return out.slice(0, 3)
}

/** Whether the card's ⋮ offers a reminder: the quote is out with the client, unanswered. */
export const canRemind = (q: QuoteListRow) => waitingOnClient(q)

/** The WhatsApp nudge for a quote the client holds — a draft the designer finishes (invented copy; the confirmation draft's model, REG-587). */
export function remindMessage(o: { clientFirst: string; studio: string; number: string; link: string | null }): string {
  const where = o.link ? `: ${o.link}` : ''
  return `Hi ${o.clientFirst}, just checking in on quote ${o.number} from ${o.studio}${where}\n\nDo let me know if you have any questions, or if you’re happy to go ahead.`
}
