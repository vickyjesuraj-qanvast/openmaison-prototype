'use client'

import { gradeName, type GradeNo } from '@/lib/quotes/grades'
import { GradeChoice } from './grade-choice'
import type { PickAsk } from '@/lib/quotes/grade-pick-server'
import styles from './grade-choice.module.css'

/**
 * (UAT round 2026-11-01, wave C — item 1; his answer: "the studio can record the pick by hand when the client says yes off the link") The
 * studio's Mark as confirmed · Mark as signed on a quote offering two grades asks which grade the client chose before it marks: the two grades
 * with their totals (the house radio cards), required, never a default. *(invented copy: the question, the line, "Mark … with E0")*
 *
 * (the pending pass 2026-11-03, B-Q1 — wave C's own recommendation: "one dialog later — the grade choice inside the first") It was a second
 * dialog after the house "Mark … Confirmed?"; now the question, its line and the cards sit inside that first dialog (the house ConfirmDialog,
 * components/leads/quotes/use-quote-status.tsx), in the grade dialog's own words, and the dialog's primary is pressable only once a grade is
 * picked (`gradePickLabel` names it as the grade dialog's did). The mark itself is the caller's; it closes only once the mark lands.
 */
export function GradePickAsk({ ask, value, onChange, disabled = false, testId = 'grade-pick' }: { ask: PickAsk; value: GradeNo | null; onChange: (n: GradeNo) => void; disabled?: boolean
  /** the cards' handle — the quote's mark keeps `grade-pick`, the contract's Mark as signed `mark-signed-grade` */ testId?: string }) {
  const first = /^the client$/i.test(ask.client.trim()) ? 'the client' : ask.client.trim().split(/\s+/)[0] || 'the client'   // (B-Q1) nobody named: "Which grade did the client choose?", never "did The choose?"
  return (
    <div className={styles.choice} data-testid={`${testId}-ask`}>
      <div className={styles.head}>
        <h3 className={styles.title}>{`Which grade did ${first} choose?`}</h3>
        <p className={styles.help}>This quote offers two grades. The one they chose becomes the quote — its total, its payments and the project’s billing.</p>
      </div>
      <GradeChoice grades={{ names: ask.names, noun: ask.noun, amounts: ask.amounts }} value={value} onChange={onChange} heading={false} disabled={disabled} testId={testId} />
    </div>
  )
}

/** The mark's words, as the grade dialog's primary said them: "Mark as confirmed" until a grade is picked, then "Mark as confirmed · E0";
    "Marking…" while it lands. */
export const gradePickLabel = ({ ask, grade, verb, busy }: { ask: PickAsk; grade: GradeNo | null; verb: 'confirmed' | 'signed'; busy: boolean }) =>
  busy ? 'Marking…' : grade ? `Mark as ${verb} · ${gradeName(ask, grade)}` : `Mark as ${verb}`
