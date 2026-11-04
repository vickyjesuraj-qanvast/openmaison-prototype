'use client'

import { useState } from 'react'
import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { TextField } from '@/components/om/text-field'
import { MSG } from '@/lib/forms'
import { STAGE_NAME_MAX, cleanStageName, placesFor, stageNameRefusal, type StudioStage } from '@/lib/leads/journey'
import styles from './settings.module.css'

/** What the dialog edits: a new stage (name + where), a rename (name), a move (where). */
export type StageEdit = { kind: 'add' | 'rename' | 'move'; stage: StudioStage | null; name: string; place: string }

/* (lead stages 2026-11-04 — REG-5000) The dialog's words — *(invented copy)* */
export const STAGE_DIALOG_TITLE: Record<StageEdit['kind'], string> = { add: 'Add a stage', rename: 'Rename the stage', move: 'Move the stage' }
export const STAGE_RENAME_NOTE = 'Its leads, their logs and Activity follow. Messages already sent keep the old name.'
export const STAGE_ADD_NOTE = 'Its step asks when it happened, with notes and files if you add them.'
const PLACE_LABEL = 'Comes after'

/**
 * (lead stages 2026-11-04 — REG-5000) Settings › Lead management › Lead stages' one dialog — the house form dialog (`ListEntryDialog`'s
 * frame): **Add a stage** asks its Name and where it Comes after (New · Contacted · Met · Quote Sent and the studio's own live stages, in
 * journey order); **Rename** the name alone; **Move** where it comes after. The name's rules are checked as typed once Save was pressed
 * (`stageNameRefusal` — the server's own); a refusal the server sends back is said on its field and keeps what was typed.
 */
export function LeadStageDialog({ edit, custom, refusal, busy, onClose, onSave }: {
  edit: StageEdit | null
  custom: readonly StudioStage[]
  /** The server's refusal, said on the field it is about while it is still what is typed. */
  refusal: string | null
  busy: boolean
  onClose: () => void
  onSave: (e: StageEdit) => void
}) {
  const [draft, setDraft] = useState<StageEdit | null>(edit)
  const [seen, setSeen] = useState<StageEdit | null>(edit)
  const [tried, setTried] = useState(false)
  if (seen !== edit) { setSeen(edit); setDraft(edit); setTried(false) }   // render-phase adjust: each opening starts from the entry
  const asksName = draft?.kind !== 'move'
  const asksPlace = draft?.kind !== 'rename'
  const nameError = !draft || !asksName ? null
    : !cleanStageName(draft.name) ? MSG.required
    : stageNameRefusal(draft.name, custom, draft.stage?.id ?? null)
  const places = draft ? placesFor(custom, draft.stage?.id ?? null) : []
  const save = () => {
    if (!draft) return
    if (nameError) { setTried(true); return }
    onSave({ ...draft, name: cleanStageName(draft.name) })
  }
  const shownName = (tried && nameError) || (refusal && draft?.kind !== 'move' ? refusal : null) || undefined
  return (
    <Dialog open={!!edit} onClose={onClose} title={edit ? STAGE_DIALOG_TITLE[edit.kind] : ''} subtitle={edit?.stage?.name} size="modal" width={400}
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button onPress={save} isDisabled={busy} data-testid="lead-stage-save">{busy ? 'Saving…' : 'Save'}</Button></>}>
      {draft ? (
        <div className={styles.entryForm} data-testid="lead-stage-dialog">
          {asksName ? (
            <TextField label="Name" required value={draft.name} autoFocus maxLength={STAGE_NAME_MAX} onChange={(v) => setDraft({ ...draft, name: v })}
                       error={shownName} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save() } }}/>
          ) : null}
          {asksPlace ? (
            <TextField label={PLACE_LABEL} mode="select" options={places} value={draft.place} onChange={(v) => setDraft({ ...draft, place: v })}
                       error={draft.kind === 'move' && refusal ? refusal : undefined}/>
          ) : null}
          <p className={styles.settingHelp}>{draft.kind === 'rename' ? STAGE_RENAME_NOTE : draft.kind === 'add' ? STAGE_ADD_NOTE : null}</p>
        </div>
      ) : null}
    </Dialog>
  )
}
