'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { TextField } from '@/components/om/text-field'
import { approvalTone } from '@/components/om/approval-mark'
import { ago } from '@/lib/templates/ago'
import styles from './review-bar.module.css'

/**
 * (REG-501) The approval bar under the top bar. Awaiting approval: who submitted it, when, and their note — an Owner or Admin
 * gets Request changes · Approve and publish; the designer sees that it waits. Changes requested: the owner's note, until
 * the designer submits again.
 */
export function ReviewBar({ submitted, reviewNote, canApprove, now, busy, onApprove, onRequestChanges, onDismissNote, foot = false }: {
  submitted: { by: { name: string; color: string } | null; at: number; note: string } | null
  reviewNote: string | null
  canApprove: boolean
  now: number
  busy: boolean
  onApprove: () => void
  onRequestChanges: () => void
  onDismissNote: () => void
  /** (round 19, ST-02 — REG-8323) a phone's read-only view: the bar is a pinned foot — the note over Request changes · Approve and publish at 48 */
  foot?: boolean
}) {
  if (submitted) {
    return (
      <div className={`${styles.bar} ${styles.await}`} data-tone="await" role="status" data-testid="review-bar" data-foot={foot || undefined} data-page-foot={foot ? '' : undefined}>
        <span className={`${styles.icon} ${approvalTone.ink}`}><Icon name="approval" size={20} weight={300} /></span>
        <span className={styles.text}><b>{submitted.by?.name ?? 'A designer'}</b> submitted this for approval {ago(submitted.at, now)}{submitted.note ? <> — <span className={styles.note}>{submitted.note}</span></> : null}</span>
        {canApprove ? (
          <span className={styles.actions}>
            <Button appearance="text" onPress={onRequestChanges} isDisabled={busy}>Request changes</Button>
            <Button onPress={onApprove} isDisabled={busy}>Approve and publish</Button>
          </span>
        ) : <span className={styles.waiting}>Awaiting an Owner or Admin</span>}
      </div>
    )
  }
  if (reviewNote) {
    return (
      <div className={styles.bar} data-tone="changes" role="status" data-testid="review-bar">
        <span className={styles.icon}><Icon name="edit" size={20} weight={300} /></span>
        <span className={styles.text}><b>Changes requested</b> — <span className={styles.note}>{reviewNote}</span></span>
        <IconButton icon="close" label="Dismiss" size={24} variant="bare" iconSize={20} onClick={onDismissNote} />
      </div>
    )
  }
  return null
}

/** One note and one button — Submit for approval, Request changes. `required` (REG-624, a quote's Request changes): the button waits for a note. */
export function NoteDialog({ open, title, label, help, action, busy, onClose, onSubmit, required = false, maxLength = 200 }: { open: boolean; title: string; label: string; help: string; action: string; busy: boolean; onClose: () => void; onSubmit: (note: string) => void; required?: boolean; maxLength?: number }) {
  const [note, setNote] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) setNote('') }
  const ready = !busy && (!required || note.trim() !== '')
  return (
    <Dialog open={open} onClose={onClose} title={title} size="form" width={400}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose} isDisabled={busy}>Cancel</Button><Button onPress={() => onSubmit(note.trim())} isDisabled={!ready}>{busy ? `${action}…` : action}</Button></>}>
      <TextField label={label} value={note} onChange={setNote} maxLength={maxLength} helper={help} required={required} autoFocus onKeyDown={(e) => { if (e.key === 'Enter' && ready) { e.preventDefault(); onSubmit(note.trim()) } }} />
    </Dialog>
  )
}
