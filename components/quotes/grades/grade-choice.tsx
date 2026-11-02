'use client'

import { ChoiceCard } from '@/components/om/choice-card'
import { money2 } from '@/lib/quotes/math'
import { chooseHelp, chooseWords, gradeLabel, type GradeNo } from '@/lib/quotes/grades'
import styles from './grade-choice.module.css'

/** What a grade choice shows: the two grades, each one's grand total with GST, and (where the client view prints sums) the graded trades' own
    sum in each — the server's figures (lib/quotes/confirm-data.ts `confirmGradesOf`, lib/quotes/grade-pick-server.ts `pickAskOf`). */
export type GradeChoiceData = { names: [string, string]; noun: string; trades?: string[]; amounts: [number, number]; graded?: [number, number] | null }

/**
 * (UAT round 2026-11-01, wave C — item 1; his option B and answer a, the proposal's phone drawing) The client's pick between a quote's two grades —
 * one place for every page that asks it: the confirmation link, the signing page (and its set), the portal, and the studio's own Mark as
 * confirmed · Mark as signed when the client said yes off the link. Two house radio cards (`ChoiceCard`): the grade's name, its grand total, the
 * graded trades' sum, and "S$x more" on the dearer one. Never a default — the pick is required (his answer). `heading` draws the drawing's
 * "Choose your board grade" and its line; a dialog that titles itself passes `heading={false}`.
 */
export function GradeChoice({ grades, value, onChange, heading = true, disabled = false, testId = 'grade-choice' }: {
  grades: GradeChoiceData; value: GradeNo | null; onChange: (n: GradeNo) => void; heading?: boolean; disabled?: boolean; testId?: string
}) {
  const [a1, a2] = grades.amounts
  const trades = (grades.trades ?? []).join(', ')
  const help = (n: GradeNo) => {
    const own = grades.graded ? `${trades || 'Graded work'} ${money2(grades.graded[n - 1]!)}` : null
    const more = n === 1 ? a1 - a2 : a2 - a1
    return [own, more > 0 ? `${money2(more)} more` : null].filter(Boolean).join(' · ') || undefined   // (the drawing's words)
  }
  return (
    <div className={styles.choice} data-testid={testId}>
      {heading ? (
        <div className={styles.head}>
          <h2 className={styles.title}>{chooseWords(grades)}</h2>
          {grades.trades?.length ? <p className={styles.help}>{chooseHelp({ trades: grades.trades })}</p> : null}
        </div>
      ) : null}
      <div className={styles.cards} role="radiogroup" aria-label={chooseWords(grades)}>
        {([1, 2] as const).map((n) => (
          <ChoiceCard key={n} title={gradeLabel(grades, n)} selected={value === n} disabled={disabled} onSelect={() => onChange(n)} testId={`${testId}-${n}`}
                      badge={<span className={styles.amount} data-testid={`${testId}-${n}-amount`}>{money2(grades.amounts[n - 1]!)}</span>} help={help(n)} />
        ))}
      </div>
    </div>
  )
}
