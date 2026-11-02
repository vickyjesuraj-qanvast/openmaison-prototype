'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Chips } from '@/components/om/chips'
import { Dialog, FootStart } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { Tag } from '@/components/ds'
import { GRADE_NAME_MAX, GRADE_NOUN_MAX, choseWords, gradedWords, gradesChip, twoGradesProblem, type GradeNo, type QuoteGrades } from '@/lib/quotes/grades'
import { tradeKey } from '@/lib/settings/types'
import styles from './items-section.module.css'

/**
 * (UAT round 2026-11-01, wave C — item 1, the drawing's head: "TWO GRADES · E1 / E0 · Graded: Carpentry · Change grades") What the Items card
 * says while the quote offers two grades — the chip, the graded trades, and once the client chose, who chose what.
 */
export function GradesNote({ grades, picked, pickedBy }: { grades: QuoteGrades; picked: GradeNo | null; pickedBy?: string | null }) {
  return (
    <span className={styles.gradesNote} data-testid="grades-note">
      <Tooltip label="Two grades of the same work: the graded trades carry a price per grade, every other line reads the same in both. Your client picks one before confirming.">
        <span tabIndex={0}><Tag appearance="outlined">{gradesChip(grades)}</Tag></span>
      </Tooltip>
      <span className={styles.gradesWhat}>{picked ? choseWords(pickedBy?.trim().split(/\s+/)[0] || 'The client', grades, picked) : gradedWords(grades)}</span>
    </span>
  )
}

/**
 * (wave C — item 1) *Change grades*: this quote's two names, what they grade, and its graded trades (the studio's own trades to tick) — and
 * *Stop offering two grades*, which asks first in the caller. The studio's rule is where a quote starts; a quote may name its own.
 */
export function ChangeGradesDialog({ open, grades, trades, busy, onClose, onSave, onStop }: {
  open: boolean; grades: QuoteGrades; trades: string[]; busy: boolean
  onClose: () => void; onSave: (g: QuoteGrades) => void; onStop: () => void
}) {
  const [draft, setDraft] = useState<QuoteGrades>(grades)
  const [seen, setSeen] = useState({ open, grades })
  if (seen.open !== open || seen.grades !== grades) { setSeen({ open, grades }); if (open) setDraft(grades) }   // render-phase adjust: opens on the quote's own
  const options = [...trades, ...draft.trades.filter((t) => !trades.some((x) => tradeKey(x) === tradeKey(t)))]
  const ticked = draft.trades.map((t) => options.find((o) => tradeKey(o) === tradeKey(t)) ?? t)
  const clean: QuoteGrades = { names: [draft.names[0].trim(), draft.names[1].trim()], noun: draft.noun.trim(), trades: draft.trades }
  const problem = !clean.names[0] || !clean.names[1] ? 'Give both grades a name' : twoGradesProblem({ on: true, ...clean })
  return (
    <Dialog open={open} onClose={onClose} title="Two grades" subtitle="On this quote" size="modal" width={600}
            footer={<>
              <FootStart><Button variant="secondary" appearance="text" onPress={onStop} isDisabled={busy} data-testid="grades-stop">Stop offering two grades</Button></FootStart>
              <Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button>
              <Button onPress={() => { if (!problem) onSave(clean) }} isDisabled={busy || !!problem}>{busy ? 'Saving…' : 'Save'}</Button>
            </>}>
      <div className={styles.gradesForm} data-testid="grades-dialog">
        <div className={styles.gradesNames}>
          <TextField label="First grade" required value={draft.names[0]} maxLength={GRADE_NAME_MAX} autoFocus onChange={(v) => setDraft((d) => ({ ...d, names: [v, d.names[1]] }))} />
          <TextField label="Second grade" required value={draft.names[1]} maxLength={GRADE_NAME_MAX} onChange={(v) => setDraft((d) => ({ ...d, names: [d.names[0], v] }))} />
          <TextField label="What they grade" value={draft.noun} maxLength={GRADE_NOUN_MAX} helper="Optional — “board” prints “E1 board”" onChange={(v) => setDraft((d) => ({ ...d, noun: v }))} />
        </div>
        <p className={styles.gradesHelp}>The trades priced per grade on this quote. Every other line reads the same in both.</p>
        <Chips multiple label="The trades priced per grade" options={options} value={ticked} testId="grades-trades" onChange={(v) => setDraft((d) => ({ ...d, trades: v }))} />
        {problem && draft.names[0].trim() && draft.names[1].trim() ? <p className={styles.gradesError} role="alert">{problem}</p> : null}
      </div>
    </Dialog>
  )
}
