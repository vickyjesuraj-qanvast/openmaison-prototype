'use client'

import type { ReactNode } from 'react'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import styles from './rail-panel.module.css'

/** The frame's own classes, for a surface that keeps its own body (Search's field and list): `railPanel.panel` is the frame, `.head` the 68 head. */
export const railPanel = styles

/**
 * (Round 19 — the whole-app audit 2026-12-03, SH-M2 · SH-24; REG-8195) The rail panel's head: 68 high, the title at 20 / 24 bold, its actions as bare
 * 36 icon buttons (16 + 36 + 16 = 68), a close at the end. `back` leads a sub-panel (the studio menu's View as). The page header's own rule at y 75.
 */
export function RailPanelHead({ title, actions, onClose, onBack, backLabel = 'Back' }: {
  title: ReactNode
  actions?: ReactNode
  onClose?: () => void
  onBack?: () => void
  backLabel?: string
}) {
  return (
    <div className={styles.head} data-rail-panel-head>
      {onBack ? <span className={styles.back}><IconButton icon="arrow_back" label={backLabel} size={36} variant="bare" iconSize={24} iconWeight={300} onClick={onBack} data-testid="rail-panel-back" /></span> : null}
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.actions}>
        {actions}
        {onClose ? <Tooltip label="Close"><IconButton icon="close" label="Close" size={36} variant="bare" iconSize={24} iconWeight={300} onClick={onClose} data-testid="rail-panel-close" /></Tooltip> : null}
      </div>
    </div>
  )
}
