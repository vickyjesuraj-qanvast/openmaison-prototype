'use client'

import { displayDate, displayDateNear } from '@/lib/format'
import styles from './summary-card.module.css'

/**
 * Lead Details › Questionnaire — summary card (931:47025, 480×136): the head, then the 8px track with the primary fill (answered / total).
 * Spec: design-source/context/lead-questionnaire/01-listing-empty-dialog.txt "Summary card".
 * The head is the house card head, bold sentence case ("Summary"), no capitals (the calm UI build 2026-10-27, T-06).
 * (the restore 2026-10-31 — R-60) the body is the overview QUESTIONNAIRE card's again: "Total questions answered" · "n / total", the track,
 * the legend "Client answered: n" · "Studio answered: n" (the calm build's one line in their place went).
 */
export function SummaryCard({ total, clientAnswered, studioAnswered, askedAt = null, requiredOpen = 0, client = '', now }: { /** (the Projects polish 2026-11-26 — R1) the page's clock: the asked day without this year's year */ now?: number; total: number; clientAnswered: number; studioAnswered: number; /** (REG-609) the last Ask the client › Send */ askedAt?: Date | null; /** (REG-647) required questions still unanswered */ requiredOpen?: number
  /** the client's first name ("none by Olivia yet") */ client?: string }) {
  const answered = clientAnswered + studioAnswered
  const pct = total > 0 ? Math.min(100, (answered / total) * 100) : 0
  const who = client.trim() || 'the client'
  return (
    <div className={styles.card} data-testid="questionnaire-summary">
      <div className={styles.head}>
        <span className={styles.title}>Summary</span>
      </div>
      <div className={styles.body}>
        <div className={styles.group}>
          <div className={styles.row}>
            <span className={styles.label}>Total questions answered</span>
            <span className={styles.count}>{`${answered} / ${total}`}</span>
          </div>
          <div className={styles.track}>
            <div className={styles.bar} style={{ width: `${pct}%` }} />
          </div>
          <div className={styles.legend}>
            <span>{`Client answered: ${clientAnswered}`}</span>
            <span>{`Studio answered: ${studioAnswered}`}</span>
            {requiredOpen ? <span data-testid="required-open">{`Required still open: ${requiredOpen}`}</span> : null}
          </div>
          {askedAt ? <span className={styles.asked} data-testid="asked-on">{`${who === 'the client' ? 'The client was' : `${who} was`} asked on ${now !== undefined ? displayDateNear(askedAt, now) : displayDate(askedAt)}`}</span> : null}   {/* (REG-609) */}
        </div>
      </div>
    </div>
  )
}
