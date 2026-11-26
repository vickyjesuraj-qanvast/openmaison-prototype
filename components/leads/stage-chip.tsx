import type { ReactNode } from 'react'
import { Tag } from '@/components/ds'
import { stageLabel, stageTone, type StageTone } from '@/lib/leads/enums'
import styles from './stage-chip.module.css'

/**
 * (Vicky's fixes 2026-11-26, F3 · F4 — round 12's "your call" 4 and 7, his "fix these") The stage as a chip — the outlined DS Tag every list draws a
 * state with (REG-6540), in the stage's tone and its display words — ONE piece for every place a lead's (or a project's) stage is shown as a chip:
 * the Leads listing's Stage cell, a phone's lead card, the Kanban's column heads and its touch card, the lead's and the project's header Stage
 * button. Its words are never cut: where the place gives it the room it reads on one line; `wrap` (a card's foot, a column head, a header) lets a
 * studio's own long stage take a second line inside the chip — a two-line tag, never "…".
 */
export function StageChip({ stage, tone, wrap = false, className, children }: {
  /** A lead's stage (its tone and words from lib/leads/enums) — or give `tone` and the words as children (a project's stage). */
  stage?: string
  tone?: StageTone
  wrap?: boolean
  className?: string
  /** The words, when they are not the stage's own (a search's marks, a project's stage) */
  children?: ReactNode
}) {
  const color = tone ?? stageTone(stage)
  const cls = `${wrap ? styles.wrap : styles.chip}${className ? ` ${className}` : ''}`
  return (
    <Tag appearance="outlined" color={color} className={cls}>
      <span className={styles.text}>{children ?? stageLabel(stage ?? '')}</span>
    </Tag>
  )
}
