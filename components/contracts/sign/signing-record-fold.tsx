'use client'

import { useState } from 'react'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { SigningRecord, type SigningRecordData } from './signing-record'
import styles from './signing-record.module.css'

/**
 * (UAT round 2026-11-01, row 620 — Urban Home: "Remove the customer-facing audit certificate page"; his call: it folds, never removed — it is
 * the client's proof) The signing record on the client's signed page at the desk: one line, **Signing record ›**, under the paper — the phone's
 * Signed card row (C3 — A-26) at the desk's width — opening the record in the house dialog. The record itself stays in the page for its print
 * — (wave A, his answer 4) Download a copy prints it compact, straight after the signatures, no page of its own; on screen it is one press away
 * instead of a card the length of the page.
 */
export function SigningRecordFold({ r }: { r: SigningRecordData }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={styles.fold} onClick={() => setOpen(true)} aria-haspopup="dialog" data-testid="signing-record-fold">
        <span className={styles.foldIcon} aria-hidden><Icon name="receipt_long" size={24} weight={300} /></span>
        <span className={styles.foldText}>Signing record</span>
        <span className={styles.foldIcon} aria-hidden><Icon name="chevron_right" size={24} /></span>
      </button>
      {/* the record as it prints — kept for Download a copy, never drawn on screen */}
      <div className={styles.printOnly}><SigningRecord r={r} /></div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Signing record" size="form" width={600} portal>
        <SigningRecord r={r} bare />
      </Dialog>
    </>
  )
}
