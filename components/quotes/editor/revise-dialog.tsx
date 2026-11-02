'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog, DialogMessage } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { revName, versionPhrase } from '@/lib/quotes/diff'

/**
 * (REG-565 → UX audit Q10) Revise — new version: the confirm it always was (what is kept, what the quote becomes), with an optional
 * "Client's request" — what the client asked to change. It is kept with the version it answers (`quote_versions.note`, which `reviseQuote`
 * always took), and Version History and the kept version's preview print it. The house Dialog at the confirm's 400.
 * (UAT round 2026-11-01, wave A — item 5) The new version's name is the quote's (`r`: R1, R2 … where its number carries the studio's mark); and
 * where the template marks changes with revision numbers (`keyed`), the words print at the top of the quote beside that name — Urban Home's
 * Q-N7: "They want designers to explain what has changed" — so the box asks for what changed and says the client reads it.
 */
export function ReviseDialog({ open, version, number, message, onClose, onRevise, r = false, keyed = false }: { open: boolean; version: number; number: string; message: string; onClose: () => void; onRevise: (note: string) => void; r?: boolean; keyed?: boolean }) {
  const [note, setNote] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open) setNote('') }
  const next = versionPhrase(version + 1, r)
  return (
    <Dialog open={open} onClose={onClose} title={`Start ${next}?`} size="form" width={400} closeOnScrim={false}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose}>Not now</Button><Button onPress={() => onRevise(note.trim())} data-testid="revise-confirm">Start {next}</Button></>}>
      <DialogMessage>{message}</DialogMessage>
      <TextField label={keyed ? 'What changed (optional)' : 'Client’s request (optional)'} value={note} onChange={setNote} maxLength={200} autoFocus
                 helper={keyed ? `Prints at the top of the quote beside ${revName(version + 1, r)} and today’s date — your client reads it` : `What the client asked to change — kept with ${versionPhrase(version, r)} of ${number} in Version history`}   /* (item 5 — invented copy: the keyed label and helper) */
                 onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onRevise(note.trim()) } }} />
    </Dialog>
  )
}
