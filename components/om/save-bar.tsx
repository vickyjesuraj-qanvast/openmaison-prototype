'use client'

import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '@/components/ds'
import { bottomSheet } from '@/lib/motion'
import { useSheetLayout } from './sheet'
import styles from './save-bar.module.css'

/**
 * (the phone pass 2026-11-29 — REG-7204, Vicky: "fix all the pages … purely from the mobile experience pov"; the phone standard's rule 4: "forms
 * save from a foot, not the header") **The phone's save bar.** A form page's Discard · Save changes live in its header at a desk (disabled at rest);
 * on a phone (≤767) they leave the header and come up as a bar pinned to the screen's foot — above the dock and the home indicator — only while
 * there is something to save: Discard a text button, Save changes the filled one, both 48 tall. At rest nothing shows. The bar is a declared page
 * foot (`data-page-foot`, components/om/page-foot.ts): the Maison AI button rides above it, the snackbar rests above it, and the page's end
 * clears it. It steps away while the on-screen keys are up on a resized page — the keyboard watcher marks it `data-om-keys-away`, as every foot
 * (components/shell/keyboard-room.tsx); never in its markup, where that mark hid it for good (the regression 2026-11-29). The unsaved-edits guard
 * (`LeaveGuard`) is the page's, unchanged: the bar presses the same `onSave` / `onDiscard`. Nothing renders at ≥768.
 */
export function SaveBar({ dirty, busy = false, onSave, onDiscard, saveLabel = 'Save changes', discardLabel = 'Discard', saveTestId, discardTestId }: {
  /** Something to save — the bar shows (with `busy` it stays while the save lands). */
  dirty: boolean
  /** A save on its way: Save reads "Saving…" and both wait. */
  busy?: boolean
  onSave: () => void
  onDiscard: () => void
  saveLabel?: string
  discardLabel?: string
  saveTestId?: string
  discardTestId?: string
}) {
  const phone = useSheetLayout()
  if (!phone || typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {dirty || busy ? (
        <motion.div key="save-bar" className={styles.bar} variants={bottomSheet} initial="initial" animate="animate" exit="exit"
                    role="group" aria-label="Unsaved changes" data-page-foot="" data-testid="save-bar">
          <Button variant="primary" appearance="text" size="lg" className={styles.discard} onPress={onDiscard} isDisabled={busy} data-testid={discardTestId}>{discardLabel}</Button>
          <Button size="lg" className={styles.save} onPress={onSave} isDisabled={busy} data-testid={saveTestId}>{busy ? 'Saving…' : saveLabel}</Button>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}

/**
 * (REG-7204) **The header's Discard · Save changes pair, with the phone's bar.** Put it where the header's two buttons were: at ≥768 it draws exactly
 * those two DS Buttons (outlined Discard, filled Save changes, both disabled at rest — the desk is unchanged); on a phone it hides them from the
 * header and shows `SaveBar` while there is something to save. A `saveTestId` names the Save the member can press — the header's at a desk, the
 * bar's on a phone — so a probe finds one.
 */
export function SavePair({ dirty, busy = false, onSave, onDiscard, saveLabel = 'Save changes', discardLabel = 'Discard', saveTestId, discardTestId }: {
  dirty: boolean
  busy?: boolean
  onSave: () => void
  onDiscard: () => void
  saveLabel?: string
  discardLabel?: string
  saveTestId?: string
  discardTestId?: string
}) {
  const phone = useSheetLayout()
  return (
    <>
      {/* `display: contents` at ≥768 — the header's row sees the two buttons as before; ≤767 the pair steps out of the header (`data-phone-fold`) */}
      <span className={styles.deskPair} data-phone-fold="">
        <Button variant="secondary" appearance="outlined" onPress={onDiscard} isDisabled={!dirty || busy} data-testid={phone ? undefined : discardTestId}>{discardLabel}</Button>
        <Button onPress={onSave} isDisabled={!dirty || busy} data-testid={phone ? undefined : saveTestId}>{busy ? 'Saving…' : saveLabel}</Button>
      </span>
      <SaveBar dirty={dirty} busy={busy} onSave={onSave} onDiscard={onDiscard} saveLabel={saveLabel} discardLabel={discardLabel} saveTestId={saveTestId} discardTestId={discardTestId} />
    </>
  )
}
