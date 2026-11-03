'use client'

import { Button } from '@/components/ds'
import { Dialog } from '@/components/om/dialog'
import { ChoiceCard } from '@/components/om/choice-card'
import { Icon } from '@/components/om/icon'
import { uploadWhoWords, type UploadWho } from '@/lib/leads/file-model'
import styles from './upload-who-dialog.module.css'

/**
 * (UAT round 2026-11-02, row 639 — Urban Home: "the visibility of each file is obvious when it's uploaded"; his pick "choose at upload") Who sees
 * an upload, asked as it goes up — the files picked (or dropped, or the photo just taken), where they land, and the house radio cards: Only the
 * studio (the default) · Also {client}. The last choice is remembered on this browser. Inside a folder shown to the client there is nothing to
 * choose: the dialog says the client sees what lands there. The house Dialog (a bottom sheet on a phone); Upload is its one filled button.
 * *(invented copy: the title, the folder line)*
 */
export function UploadWhoDialog({ open, names, where, client, shownFolder, who, onWho, onCancel, onUpload }: {
  open: boolean
  /** the picked files' names */
  names: string[]
  /** where they land — the open folder's name, else All files */
  where: string
  /** the client's first name */
  client: string
  /** the folder shown to the client that the files land in (or inside), else null */
  shownFolder: string | null
  who: UploadWho
  onWho: (w: UploadWho) => void
  onCancel: () => void
  onUpload: () => void
}) {
  const n = names.length
  const words = uploadWhoWords(client)
  const title = n === 1 ? 'Upload 1 file' : `Upload ${n} files`
  const shown = names.slice(0, 3)
  return (
    <Dialog open={open} onClose={onCancel} title={title} subtitle={`To ${where}`} width={400} size="form"
            footer={<>
              <Button variant="secondary" appearance="outlined" onPress={onCancel}>Cancel</Button>
              <Button onPress={onUpload} data-testid="upload-who-go">Upload</Button>
            </>}>
      <ul className={styles.names} aria-label="Files to upload" data-testid="upload-who-names">
        {shown.map((name, i) => <li key={`${i}-${name}`} className={styles.name}><Icon name="draft" size={18} weight={300} />{name}</li>)}
        {n > shown.length ? <li className={styles.more}>{`and ${n - shown.length} more`}</li> : null}
      </ul>
      {shownFolder ? (
        <p className={styles.note} data-testid="upload-who-folder"><Icon name="visibility" size={20} weight={300} />{`“${shownFolder}” is shown to ${client} — ${client} sees what you add here.`}</p>
      ) : (
        <div className={styles.group}>
          <span className={styles.label} id="upload-who-label">Who sees it</span>
          <div className={styles.choices} role="radiogroup" aria-labelledby="upload-who-label" data-testid="upload-who">
            {(['studio', 'client'] as const).map((k) => (
              <ChoiceCard key={k} title={words[k].title} help={words[k].help} selected={who === k} onSelect={() => onWho(k)} testId={`upload-who-${k}`} />
            ))}
          </div>
        </div>
      )}
    </Dialog>
  )
}
