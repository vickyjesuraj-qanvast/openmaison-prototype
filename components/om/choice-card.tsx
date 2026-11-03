'use client'

import type { ReactNode } from 'react'
import { Icon } from '@/components/om/icon'
import styles from './choice-card.module.css'

/**
 * Generic radio-as-card (821:24010). Used by the import wizard's Lead routing
 * dialog and Settings › Leads. Wrap a group in `role="radiogroup"`.
 */
export function ChoiceCard({
  title, help, selected, onSelect, disabled = false, badge, picture, pictureAt = 'top', testId,
}: {
  title: string
  help?: ReactNode
  selected: boolean
  onSelect: () => void
  disabled?: boolean
  /** Optional trailing element inside the title row (a Tag, for instance). */
  badge?: ReactNode
  /** (REG-2802) A picture over the title row — a choice that is a look (Floorplan to 3D Isometric's Dollhouse · Top-down). */
  picture?: string
  /** (V1, Vicky 2026-11-02) Where the picture sits: over the title row (REG-2802's look), or at the row's start as a small drawing beside
      the words — choices stacked in a narrow pane (the quote template editor's Optional items), where three looks side by side leave the
      words no room. */
  pictureAt?: 'top' | 'start'
  testId?: string
}) {
  const row = (
    <>
      <span className={styles.text}>
        <span className={styles.title}>{title}{badge}</span>
        {help ? <span className={styles.help}>{help}</span> : null}
      </span>
      <Icon name={selected ? 'radio_button_checked' : 'radio_button_unchecked'} size={20} weight={300} className={styles.radio} />
    </>
  )
  if (picture && pictureAt === 'start') {
    return (
      <button type="button" role="radio" aria-checked={selected} className={styles.card} data-picture-start=""
              data-selected={selected || undefined} disabled={disabled} onClick={onSelect} data-testid={testId}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed drawing */}
        <img className={styles.pictureStart} src={picture} alt="" />
        {row}
      </button>
    )
  }
  if (picture) {
    return (
      <button type="button" role="radio" aria-checked={selected} className={styles.card} data-picture=""
              data-selected={selected || undefined} disabled={disabled} onClick={onSelect} data-testid={testId}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed example picture */}
        <img className={styles.picture} src={picture} alt="" />
        <span className={styles.row}>{row}</span>
      </button>
    )
  }
  return (
    <button type="button" role="radio" aria-checked={selected} className={styles.card}
            data-selected={selected || undefined} disabled={disabled} onClick={onSelect} data-testid={testId}>
      {row}
    </button>
  )
}
