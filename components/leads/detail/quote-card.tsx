'use client'

import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the place in the studio's word
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button } from '@/components/ds'
import type { Quote } from '@/lib/db/schema'
import { displayDate as displayDateHouse, displayDateNear, moneyCard } from '@/lib/format'
import { quoteStatuses, quoteStepIndex, quoteVisibilityLabel, sentToClientOf } from '@/lib/leads/quote-filters'
import { quoteStatusLabel } from '@/lib/quotes/status-words'   // (the calm UI build 2026-10-27 — B4's request) the one status map every quote screen reads
import type { QuoteApproval } from '@/lib/settings/types'
import { Card, CardEmpty } from './card'
import styles from './quote-card.module.css'
import { gradeFigures } from '@/lib/quotes/grade-figures'   // (UAT round 2026-11-01, wave C — item 1)

/**
 * QUOTES card (858:25057 · empty 858:24272): amount row, the quote's state in one sentence, over the quote's progress track.
 * Spec: design-source/context/lead-overview/05-*.txt.
 *
 * The track is the STUDIO'S OWN quote lifecycle, not a fixed three (user 2026-08-30): `quoteStatuses(approval)` — the same list the Quotes
 * tab's row menu and Filters modal read — one segment a step, the steps the quote has reached filled.
 *
 * (the calm UI build 2026-10-27 — audit 2-25 · T-04) The state is a sentence about this client ("Approved — not sent to Vivien yet"), where it
 * used to be a CAPS tag. (the restore 2026-10-31 — R-54) the step names are back under the track, in the display words, measured as before. The visibility
 * reads as who can see the quote ("Only your studio can see it" — `quoteVisibilityLabel`), the status as its display word
 * (`quoteStatusLabel`, lib/quotes/status-words.ts — the one map every quote screen reads); the stored values are unchanged.
 */

/** The quote's state as a sentence about the client — every word from the quote's own record. (the calm lead Overview 2026-11-21) `now`: its days
    say this year's without its year ("since 16 Nov"); none given, the house date. */
export function quoteStateLine(q: Pick<Quote, 'status' | 'sentAt' | 'clientSentAt' | 'confirmedAt' | 'signedAt'>, clientFirst: string | null, now?: number): string {
  const who = clientFirst || 'the client'
  const displayDate = (d: Date) => (now !== undefined ? displayDateNear(d, now) : displayDateHouse(d))
  const sent = sentToClientOf(q)
  switch (q.status) {
    case 'Approved': return sent ? `Approved — with ${who} since ${displayDate(sent)}` : `Approved — not sent to ${who} yet`
    case 'Sent to Client': return sent ? `With ${who} since ${displayDate(sent)}` : `With ${who}`
    case 'Confirmed': return q.confirmedAt ? `Confirmed by ${who} on ${displayDate(q.confirmedAt)}` : `Confirmed by ${who}`
    case 'Signed': return q.signedAt ? `Signed on ${displayDate(q.signedAt)}` : 'Signed'
    case 'Draft': return 'Draft — not sent yet'
    default: return quoteStatusLabel(q.status)
  }
}

export function QuoteCard({ quote, approval, client = null, markedBy = null, onOpenTab, onFromScratch, onFromTemplate, now }: {
  /** (the calm lead Overview 2026-11-21) the page's clock — the state line's day without this year's year */
  now?: number
  quote: Quote | null
  /** Settings › Leads › Quote approval — decides which statuses the lifecycle has. */
  approval: QuoteApproval
  /** (the calm UI build) The client's first name — the state line and the visibility speak of them. */
  client?: string | null
  /** (Round 19, DOC-32 — REG-8089) the member who marked it Confirmed or Signed by hand, by name — a quote marked that way never went to the client, so the card says who marked it, never "{client} can see it" */
  markedBy?: string | null
  onOpenTab: () => void
  /** (the restore 2026-10-31 — R-55) the empty card's two: a blank quote at once, and the Create Quote window (a template · Upload a quote) —
   *  the calm build's one "Create a quote" went (it was From template's press) */
  onFromScratch: () => void
  onFromTemplate: () => void
}) {
  const steps = quoteStatuses(approval)
  const stepIdx = quote ? quoteStepIndex(quote.status, approval) : 0
  const line = quote ? quoteStateLine(quote, client, now) : ''
  const hasQuote = !!quote

  /*
   * The track is ONE unbroken bar the full width of the card; the stage marks and the fill line up with where the
   * labels actually sit, which only the browser knows — the labels are their own text's width and spread across the
   * row. So the label row is measured and the fractions handed to the bar (user 2026-08-30). Before the first
   * measurement the fill falls back to even steps, which is what the mock's three-step track drew anyway.
   */
  const labelRow = useRef<HTMLDivElement>(null)
  const [marks, setMarks] = useState<number[]>([])
  /* (held calls 2026-10-24, B-06 — his "fix all of it"; the call as decided) ≤1024 a word never breaks: on a card too narrow for the six names
     whole on one line ("Dra/ft", "Approv/ed" at 390 and 768) they give way to the current step's name alone, whole, under its own mark — the
     bar and every mark stay, and the marks keep measuring the same left edges (the other names keep their slots, drawn 0 tall). A name that
     would run past the card's right edge steps left by what it needs (`shift`). Never at ≥1025, whose markup stays the mock's. */
  const [compact, setCompact] = useState<{ shift: number } | null>(null)
  useEffect(() => {
    const el = labelRow.current
    if (!el || typeof ResizeObserver === 'undefined') return
    // Measured in the observer callback, never in render; it fires once on observe and again on every resize.
    const ro = new ResizeObserver(() => {
      const box = el.getBoundingClientRect()
      if (!box.width) return
      const labels = [...el.children] as HTMLElement[]
      setMarks(labels.map((c) => (c.getBoundingClientRect().left - box.left) / box.width))
      if (!window.matchMedia('(max-width: 1024px)').matches) { setCompact(null); return }
      /* each name's own width on one line, read off a hidden twin in the row's type (the names themselves may be wrapped or drawn 0 tall) */
      const twin = document.createElement('span')
      twin.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0;pointer-events:none'
      el.appendChild(twin)
      const natural = labels.map((c) => { twin.textContent = c.textContent; return twin.getBoundingClientRect().width })
      twin.remove()
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0
      const whole = natural.reduce((s, w) => s + w, 0) + gap * Math.max(0, labels.length - 1)
      if (whole <= box.width + 0.5) { setCompact(null); return }
      const at = labels[stepIdx]
      const left = at ? at.getBoundingClientRect().left - box.left : 0
      const shift = Math.max(0, Math.ceil(left + (natural[stepIdx] ?? 0) - box.width))
      setCompact((c) => (c && c.shift === shift ? c : { shift }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [steps.length, stepIdx, hasQuote])   // (B-06) a quote made while the card is open mounts the row: measured then too

  // The fill reaches the next stage's mark — i.e. it covers the stage the quote is in — and fills the bar at the last.
  const fill = marks.length === steps.length
    ? (stepIdx + 1 >= steps.length ? 1 : (marks[stepIdx + 1] ?? 1))
    : (stepIdx + 1) / steps.length

  return (
    <Card title={wordsFor('quotes').place} headGap={12} onOpen={onOpenTab} openLabel={`Open ${wordsFor('quotes').many}`} testId="quotes">
      {quote ? (
        <div className={styles.body}>
          <div className={styles.group}>
            <div className={styles.amountRow}>
              <div className={styles.amountText}>
                {/* "S$ 70,500" — the house money on a card (moneyCard) */}
                {/* (UAT round 2026-11-01, wave C — item 1) offering two grades, before the client picks: each grade's total by its name */}
                {gradeFigures(quote)?.map((f) => <span key={f.name} className={styles.gradeFigure} data-testid="quote-card-grade"><span className={styles.gradeName}>{f.label}</span><span className={styles.amount}>{moneyCard(f.minor)}</span></span>)
                  ?? <span className={styles.amount}>{moneyCard(quote.amountMinor)}</span>}
                {/* number · visibility wrap as ONE unit — as four siblings the row could break after the "·", ending a line on a lone separator. */}
                <span className={styles.meta}>
                  <span className={styles.sub}>{quote.number}</span>
                  <span className={styles.sub}>·</span>
                  <span className={styles.sub} data-testid="quote-card-visibility">{quote.confirmedVia === 'marked' && !quote.clientSentAt && (quote.status === 'Signed' || quote.status === 'Confirmed') ? `Marked ${quote.status === 'Signed' ? 'signed' : 'confirmed'} by ${markedBy ?? 'the studio'}` : quoteVisibilityLabel(quote.visibility, client)}</span>
                </span>
              </div>
            </div>
            <p className={styles.state} data-testid="quote-card-state" data-status={quote.status}>{line}</p>
            {/* One unbroken track the full width of the card; the marks sit where the stage names start below. */}
            <div className={styles.track}>
              <div className={styles.bar} style={{ width: `${fill * 100}%` }} />
              {marks.slice(1).map((m, i) => (
                <span key={steps[i + 1]} className={styles.mark} style={{ left: `${m * 100}%` }} aria-hidden />
              ))}
            </div>
            {/* (the restore 2026-10-31 — R-54) the step names under the track, in the display words (`quoteStatusLabel`) */}
            <div className={styles.labels} ref={labelRow} data-compact={compact ? '' : undefined} data-testid="quote-card-steps"
                 style={compact ? ({ '--shift': `${compact.shift}px` } as CSSProperties) : undefined}>
              {steps.map((s, i) => (
                <span key={s} className={styles.stepLabel} data-current={i === stepIdx || undefined}>{quoteStatusLabel(s)}</span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* (the calm lead Overview 2026-11-21) one line — the words and the two buttons (the art and "Make one from a template or upload your own."
           went; the Quotes tab's empty card keeps them) */
        <CardEmpty
          title="No quote yet"
          actions={(
            <>
              <Button variant="secondary" appearance="outlined" onPress={onFromScratch}>From scratch</Button>
              {/* (the pending calls build 2026-11-03 — card c02-r41, REG-4890) the outlined primary look, as Maison AI's buttons on the same page: on a
                  record page the header's next step is the page's one filled button (REG-735 kept for first-run pages; the calm build's T-03 here) */}
              <Button variant="primary" appearance="outlined" onPress={onFromTemplate}>From a template</Button>
            </>
          )}
        />
      )}
    </Card>
  )
}
