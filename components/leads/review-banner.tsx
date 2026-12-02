'use client'

import { motion } from 'motion/react'
import { Tag } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { snackbarRise } from '@/lib/motion'
import styles from './review-banner.module.css'

/** The line at the listing's foot while imported leads await review (779:26186's bar, rested). The whole line is the button.
 *  (the sales demo 2026-11-30 — A1-22) it no longer floats amber over the list's foot on every visit (calm screens: quiet by default, one press away):
 *  it is a quiet line in the page's flow, after the list, with the same words, count, duplicates tag and `data-testid`; the scope pill's "To review" row
 *  stays the second way in. Nothing else lifts above it any more, so it writes no `--bottom-dock`.
 *  (Vicky 2026-10-29: brought back — reverses the calm UI build's 2-16 / C-32) in the calm build's words: "Label · n" (T-07), sentence case
 *  (T-13); `data-testid="leads-review-bar"` is its handle, beside the scope pill's `leads-review-open` row. */
export function ReviewBanner({ count, duplicates, onOpen }: { count: number; duplicates: number; onOpen: () => void }) {
  return (
    <motion.button type="button" className={styles.banner} variants={snackbarRise} initial="initial" animate="animate" exit="exit"
                   onClick={onOpen} data-testid="leads-review-bar"
                   aria-label={`Review imported leads · ${count}${duplicates > 0 ? `, ${duplicates} duplicate${duplicates === 1 ? '' : 's'}` : ''}`}>
      <span className={styles.lead}>
        <span className={styles.title}>Review imported leads · {count}</span>
        {/* (REG-729) the DS Tag, filled yellow — the look this hand-typed tag copied */}
        {duplicates > 0 ? <Tag color="yellow" className={styles.tag}>{`Duplicates · ${duplicates}`}</Tag> : null}   {/* (Vicky 2026-10-29) "Label · n", as the sheet's "Show only duplicates · n" */}
      </span>
      <span className={styles.spacer} />
      <span className={styles.open} aria-hidden>
        <Icon name="chevron_right" size={24} />
      </span>
    </motion.button>
  )
}
