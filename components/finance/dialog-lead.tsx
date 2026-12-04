'use client'

import { FoldText } from '@/components/om/phone-fold'
import styles from './dialog-lead.module.css'

/**
 * (round 19, ST-23 — REG-8337) A Finance form's one line of help — "For a sub-contractor or a supplier. It is saved as a Draft…" — at the top of its body, not in the
 * head: the head keeps the house 64 (the title alone), and the line scrolls away with the form. A phone folds it to its first sentence and *More*
 * (`FoldText`, the house fold) — it pinned three lines (~150 of 743) over the form. Nothing but where it stands has changed: the words are the dialog's own.
 */
export function DialogLead({ children }: { children?: string | null | false }) {
  if (!children) return null
  return <p className={styles.lead} data-testid="dialog-lead"><FoldText min={120} pressTestId="dialog-lead-more">{children}</FoldText></p>
}
