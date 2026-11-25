'use client'

import type { ReactNode } from 'react'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import styles from './card.module.css'

/**
 * Overview card — the DS "Filter content" container (858:24890 …): white, 1px surface-variant, radius 8, height to content.
 * Head (48px, 20/20/12/20): caption title · optional meta · optional link · arrow_outward to the card's tab.
 * Spec: design-source/context/lead-overview/03-brief-grid.txt.
 */
export function Card({
  title, meta, metaRight, link, onOpen, openLabel, openIcon = 'arrow_outward', openTestId, headGap = 8, children, className, testId,
}: {
  title: string
  /** Text right after the title, in the head's flow ("· 13", "· Wed, 26 Aug"). */
  meta?: ReactNode
  /** Right-aligned text before the arrow ("2 days in pipeline", "2 tasks need attention"). */
  metaRight?: ReactNode
  /** Link text before the arrow ("Ask Client"). */
  link?: { label: string; onClick: () => void }
  /** The arrow_outward target; omit to hide the arrow. */
  onOpen?: () => void
  openLabel?: string
  /** (the standard page 2026-11-25 — REG-6472, additive) the head's door glyph — `open_in_full` where it opens the whole list over the page (the
      Schedule's Open to-dos), the arrow where it goes to the list's page */
  openIcon?: string
  openTestId?: string
  /** Head gap: 8 (Lead stages, My work, Activity) or 12 (Files, Quotes, Questionnaire, Lead returned). */
  headGap?: 8 | 12
  children: ReactNode
  className?: string
  testId?: string
}) {
  return (
    <section className={className ? `${styles.card} ${className}` : styles.card} data-card={testId} aria-label={title}>
      <div className={styles.head} style={{ gap: headGap }}>
        <div className={styles.headText}>
          <span className={styles.title}>{title}</span>
          {meta ? <span className={styles.meta}>{meta}</span> : null}
          {metaRight ? <span className={styles.metaRight}>{metaRight}</span> : null}
        </div>
        {link ? <button type="button" className={styles.link} onClick={link.onClick}>{link.label}</button> : null}
        {onOpen ? (
          <Tooltip label={openLabel ?? `Open ${title.toLowerCase()}`}>
            <button type="button" className={styles.open} aria-label={openLabel ?? `Open ${title.toLowerCase()}`} onClick={onOpen} data-testid={openTestId}>
              <Icon name={openIcon} size={16} />
            </button>
          </Tooltip>
        ) : null}
      </div>
      {children}
    </section>
  )
}

/**
 * Empty state inside a card (858:24171 / 858:24272 / 858:24219 / 858:24296 drew it as the house empty card: illustration, 20/600 title, a line,
 * one or two buttons). (the calm lead Overview 2026-11-21 — Vicky: "go with your recommendations and land them"; the Urban Home report's "5 · A
 * lead's Overview") ONE line on a record's Overview: the card's words ("No quote yet") and its same actions beside them, centred, the actions
 * wrapping under the words where the card is too narrow — no illustration, no second sentence. The tabs' own empty states keep the house empty
 * card (REG-735). Every Overview card that had the big empty state takes it: Open to-dos, Quotes, Questionnaire, Files (a project's Open to-dos
 * too — the lead's card, P-04).
 */
export function CardEmpty({ title, actions }: {
  /** The card's words — "No quote yet". */
  title: string
  /** Its actions, as they were (the QUESTIONNAIRE card has none for a Designer, REG-246). */
  actions?: ReactNode
}) {
  return (
    <div className={styles.empty} data-card-empty="">
      <p className={styles.emptyWords}>{title}</p>
      {actions ? <div className={styles.emptyActions}>{actions}</div> : null}
    </div>
  )
}

/** Card-internal 1px rule (Horizontal 10%), inset by the card's 20px body padding. */
export function CardRule({ inset = 20 }: { inset?: number }) {
  return <div className={styles.rule} style={{ marginLeft: inset, marginRight: inset }} />
}
