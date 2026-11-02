'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { gradeName, type GradeNo } from '@/lib/quotes/grades'
import { GradeChoice } from './grade-choice'
import type { PickAsk } from '@/lib/quotes/grade-pick-server'

/**
 * (UAT round 2026-11-01, wave C — item 1; his answer: "the studio can record the pick by hand when the client says yes off the link") The
 * studio's Mark as confirmed · Mark as signed on a quote offering two grades — or an agreement naming one — asks which grade the client chose
 * before it marks: the two grades with their totals (the house radio cards), required, never a default. The mark itself is the caller's
 * (`onMark`); it closes only once the mark lands (the house rule). *(invented copy: the title, the line, "Mark … with E0")*
 */
export function GradePickDialog({ ask, verb, onMark, onClose, busy = false, nested = false }: {
  ask: PickAsk | null
  /** "confirmed" · "signed" — what the mark says */
  verb: 'confirmed' | 'signed'
  onMark: (grade: GradeNo) => void
  onClose: () => void
  busy?: boolean
  nested?: boolean
}) {
  const [grade, setGrade] = useState<GradeNo | null>(null)
  const [seen, setSeen] = useState<PickAsk | null>(null)
  if (ask !== seen) { setSeen(ask); setGrade(null) }   // a new ask starts with no pick (render-phase adjust)
  const first = (ask?.client ?? '').trim().split(/\s+/)[0] || 'the client'
  return (
    <Dialog open={!!ask} onClose={() => { if (!busy) onClose() }} title={`Which grade did ${first} choose?`} size="form" width={480} nested={nested}
            subtitle="This quote offers two grades. The one they chose becomes the quote — its total, its payments and the project’s billing."
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button>
              <Button isDisabled={!grade || busy} onPress={() => { if (grade) onMark(grade) }} data-testid="grade-pick-mark">{busy ? 'Marking…' : ask && grade ? `Mark as ${verb} · ${gradeName(ask, grade)}` : `Mark as ${verb}`}</Button></>}>
      {ask ? <GradeChoice grades={{ names: ask.names, noun: ask.noun, amounts: ask.amounts }} value={grade} onChange={setGrade} heading={false} testId="grade-pick" /> : null}
    </Dialog>
  )
}
