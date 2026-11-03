'use client'

import { useState, type ReactNode } from 'react'
import { ConfirmDialog } from '@/components/om/confirm-dialog'
import { useSnackbar } from '@/components/om/snackbar'
import { useRun } from '@/components/leads/tasks/use-run'
import { markQuoteStatus, quoteGradeAsk, undoQuoteStatus, type StatusUndo } from '@/app/quotes/actions'
import { asksBeforeMarking } from '@/lib/quotes/policy'
import type { QuoteStatus } from '@/lib/leads/quote-filters'
import { quoteStatusLabel } from '@/lib/quotes/status-words'   // (the calm UI build 2026-10-27, T-01) the status set on screen
import { GradePickAsk, gradePickLabel } from '@/components/quotes/grades/grade-pick-dialog'   // (UAT round 2026-11-01, wave C — item 1)
import type { PickAsk } from '@/lib/quotes/grade-pick-server'
import { gradesOf, type GradeNo } from '@/lib/quotes/grades'

/** The quote a status menu marks. (the pending pass 2026-11-03, B-Q1) A list row or the editor passes its offer of two grades too (`gradesJson`,
    `kind`), so a quote that may wait for its client's grade is asked about in the one dialog; without them the server is asked. */
type Q = { id: string; number: string; status: string; gradesJson?: string | null; kind?: string | null }
/** A mark landed (`undo` = what it replaced) or was taken back (`undone`); `at` = when it landed (the editor's saved clock reads it). */
export type StatusChanged = { quoteId: string; status: QuoteStatus; undo: StatusUndo; undone: boolean; at: number }
/** The mark's own handle, as the grade dialog's primary carried it (probes and the key layer find it there still). */
const MARK = { testId: 'grade-pick-mark' } as const

/**
 * (UX audit Q3 — supersedes REG-176's one-tap menu; extends REG-590) A status picked from a status menu — the Quotes rows (the lead's tab and
 * Tools › Quotes), their phone cards, the editor's pill. Sent for Approval is the real submission (the approvers are told); the client's
 * statuses — Sent to Client · Confirmed · Signed — ask first, because nothing reaches the client from here; every mark answers with Undo,
 * which puts the status and its stamps back. The approval rule (`statusBlock`) greys the row before the press and refuses on the server.
 *
 * (the pending pass 2026-11-03, B-Q1 — wave C's recommendation: "one dialog later — the grade choice inside the first") A quote offering two
 * grades whose client hasn't chosen, marked Confirmed or Signed: the house question asks which grade the client chose in the same dialog — the
 * grade dialog's words, its two cards, its primary pressable only once a grade is picked; no second dialog. It stays open until the mark lands
 * ("Marking…", as the grade dialog did). Should the server still ask (the offer changed under the row), the same dialog shows the choice.
 */
export function useQuoteStatus(onChanged?: (c: StatusChanged) => void): { change: (q: Q, status: QuoteStatus) => void; dialog: ReactNode } {
  const snackbar = useSnackbar()
  const { run } = useRun()
  /* the question: the quote, the status, and — on a quote waiting for its client's grade — the grades to choose from */
  const [asking, setAsking] = useState<{ q: Q; status: QuoteStatus; ask: PickAsk | null } | null>(null)
  const [grade, setGrade] = useState<GradeNo | null>(null)
  const [busy, setBusy] = useState(false)
  const ask = asking?.ask ?? null
  const [seen, setSeen] = useState<PickAsk | null>(null)
  if (ask !== seen) { setSeen(ask); setGrade(null) }   // a new ask starts with no pick (render-phase adjust)

  const commit = (q: Q, status: QuoteStatus, picked?: GradeNo) => {
    const box: { r?: { status: QuoteStatus; number: string; undo: StatusUndo; told: number } } = {}
    if (picked) setBusy(true)
    void run('change the status', async () => {
      const r = await markQuoteStatus(q.id, status, picked ?? null)
      if ('error' in r && r.pick && !picked) { setAsking({ q, status, ask: r.pick }); return }   // (wave C — item 1) not a refusal: a question — (B-Q1) asked in the one dialog
      if ('error' in r) return r
      setAsking(null)
      box.r = r
      onChanged?.({ quoteId: q.id, status: r.status, undo: r.undo, undone: false, at: Date.now() })
    }).then((ok) => {
      setBusy(false)
      const r = box.r
      if (!ok || !r) return
      const undo = () => {
        void run('undo the status change', async () => {
          const u = await undoQuoteStatus(q.id, r.undo)
          if ('error' in u) return u
          onChanged?.({ quoteId: q.id, status: u.status, undo: r.undo, undone: true, at: Date.now() })
        }, `Quote ${r.number} is “${quoteStatusLabel(r.undo.status)}” again`)
      }
      const message = r.status === 'Sent for Approval'
        ? `Quote ${r.number} sent for approval — ${r.told ? `${r.told} ${r.told === 1 ? 'approver' : 'approvers'} told` : 'the approvers are told'}`
        : `Quote ${r.number} marked “${quoteStatusLabel(r.status)}”`
      snackbar({ message, actionLabel: 'Undo', onAction: undo })
    })
  }
  /* (B-Q1) A quote that may wait for its client's grade: the grades are read before the question opens, so they are in it from the start. A
     quote with one price asks as before, at once. A failed read asks as before too — the server asks again on the press, in the same dialog. */
  const mayAskGrade = (q: Q, status: QuoteStatus) => (status === 'Confirmed' || status === 'Signed') && q.kind !== 'variation'
    && (q.gradesJson === undefined || !!gradesOf({ gradesJson: q.gradesJson, kind: q.kind ?? null }))
  const change = (q: Q, status: QuoteStatus) => {
    if (status === q.status) return
    if (!asksBeforeMarking(status)) { commit(q, status); return }
    if (!mayAskGrade(q, status)) { setAsking({ q, status, ask: null }); return }
    void quoteGradeAsk(q.id).then((r) => setAsking({ q, status, ask: 'ask' in r ? r.ask : null }), () => setAsking({ q, status, ask: null }))
  }
  const label = asking ? quoteStatusLabel(asking.status) : ''
  const verb = asking?.status === 'Signed' ? 'signed' : 'confirmed'
  const dialog = (
    <ConfirmDialog open={!!asking} tone="primary" title={asking ? `Mark ${asking.q.number} “${label}”?` : ''}
                   message={asking ? `Nothing reaches the client — no link or WhatsApp goes out from here. Mark it anyway?${asking.status === 'Sent to Client' ? ' To send it, open the quote and use Send.' : ''}` : ''}
                   confirmLabel={ask ? gradePickLabel({ ask, grade, verb, busy }) : asking ? `Mark “${label}”` : 'Mark'} cancelLabel="Cancel"
                   confirmDisabled={!!ask && (!grade || busy)} confirmTestId={ask ? MARK.testId : undefined}
                   onCancel={() => { if (!busy) setAsking(null) }}
                   onConfirm={() => {
                     const a = asking; if (!a) return
                     if (a.ask) { if (grade && !busy) commit(a.q, a.status, grade); return }   // (B-Q1) the dialog stays until the mark lands
                     setAsking(null); commit(a.q, a.status)
                   }}>
      {ask ? <GradePickAsk ask={ask} value={grade} onChange={setGrade} disabled={busy} testId="grade-pick" /> : null}
    </ConfirmDialog>
  )
  return { change, dialog }
}
