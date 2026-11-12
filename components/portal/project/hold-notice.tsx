import { Icon } from '@/components/om/icon'
import { holdLine } from '@/lib/portal/schedule-model'
import { closedLine } from '@/lib/portal/sections'
import styles from './project.module.css'

/**
 * (gaps build D, item 4 — M-01; 1.0 I-254 "Paused — {reason} · Resuming around {date}") A project on hold, told honestly on the client's Home
 * and Schedule: one line in the portal's card, the reason the studio wrote for the client and the day it should resume. `place` names the
 * home when the client has more than one.
 */
export function HoldNotice({ hold, now, place }: { hold: { reason: string; until: number | null }; now: number; place?: string | null }) {
  return (
    <section className={styles.hold} role="status" aria-label="Work is paused" data-testid="portal-hold">
      <span className={styles.holdGlyph}><Icon name="timelapse" size={20} weight={300} /></span>
      <span className={styles.holdText}>
        {place ? <span className={styles.eyebrow}>{place}</span> : null}
        <span className={styles.holdLine}>{holdLine(hold, now)}</span>
      </span>
    </section>
  )
}

/**
 * (REG-5443, 2026-11-12 — Yash's rule, Vicky's go; reuse, no new screen) A project the studio deleted, on the client's Home: the hold notice's own
 * card with one line — "{Studio} closed this project. Your invoices, payments and documents stay here." — its glyph in the quiet colour (it asks
 * nothing of them). `place` names the home when the client has more than one.
 */
export function ClosedNotice({ studio, place }: { studio: string; place?: string | null }) {
  return (
    <section className={styles.hold} role="status" aria-label="Project closed" data-testid="portal-closed" data-slot="closed">
      <span className={styles.holdGlyph} data-tone="quiet"><Icon name="info" size={20} weight={300} /></span>
      <span className={styles.holdText}>
        {place ? <span className={styles.eyebrow}>{place}</span> : null}
        <span className={styles.holdLine}>{closedLine(studio)}</span>
      </span>
    </section>
  )
}
