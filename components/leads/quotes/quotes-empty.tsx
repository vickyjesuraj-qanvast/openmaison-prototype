'use client'

import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the place in the studio's word
import { Button } from '@/components/ds'
import styles from './quotes-empty.module.css'

/**
 * Lead Details › Quotes — empty state (frame 108, 910:36242 / card 910:36266; spec design-source/context/lead-quotes/
 * 01-listing-table.txt "Empty state"): 1244×784 card, centred illustration 180×176 (910:36268), texts 910:36279,
 * buttons 910:36282. Same copy and buttons as the Overview QUOTES card's empty state (components/leads/detail/quote-card.tsx).
 * (S46A — the findability audit's T-1 · M4, his "fix everything" 2026-10-19) The empty list — a lead's Quotes tab and Tools › Quotes — names
 * the third way in, 1.0's Quote Digitizer: *Upload a quote*, a text button after the two (REG-735's rule: one filled button, a third way as
 * text), opening Create Quote on Upload a quote. The Overview's QUOTES card keeps the mock's two — a summary card, its tab one press away.
 */
export function QuotesEmpty({ onFromScratch, onFromTemplate, onUpload, primaryLook = 'filled' }: { onFromScratch: () => void; onFromTemplate: () => void; /** (S46A) Create Quote, opened on Upload a quote */ onUpload?: () => void
  /** (the consistency round 2026-11-25 — A4-16, R7 one filled button a screen) inside a record page, whose header holds the filled button, the
      card's first way in is outlined — the house `EmptyState primaryLook`; a place's own list keeps it filled */
  primaryLook?: 'filled' | 'outlined' }) {
  return (
    <div className={styles.card} data-testid="quotes-empty">
      <div className={styles.inner}>
        {/* undraw_no-data_ig65 — the svg's viewBox is 140×137 (≈ the mock's 180×176 aspect), scaled up to the mock's size. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma-assets/empty-quotes.svg" width={180} height={176} alt="" className={styles.art} />
        <div className={styles.texts}>
          {/* (the calm UI build 2026-10-27, 2-23 · W-161) a sentence that says what to do — "share it" read as a typo */}
          <p className={styles.title}>No quote yet</p>
          <p className={styles.body}>Make one from a template or upload your own.</p>
        </div>
        <div className={styles.buttons}>
          <Button variant="secondary" appearance="outlined" onPress={onFromScratch}>From scratch</Button>
          <Button variant="primary" appearance={primaryLook} onPress={onFromTemplate} data-kb="create" data-kb-label={`New ${wordsFor('quotes').one}`}>From a template</Button>   {/* (REG-735) C, while the toolbar's Create steps back */}
          {onUpload ? <Button appearance="text" onPress={onUpload} data-testid="quotes-empty-upload">Upload a quote</Button> : null}
        </div>
      </div>
    </div>
  )
}
