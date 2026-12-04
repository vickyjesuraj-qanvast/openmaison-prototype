'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import { Dropdown, MENU_WIDTH } from '@/components/leads/dropdown'
import type { HeaderTitleEdit } from '@/components/contracts/editor/title-input'
import styles from '@/components/templates/editor/editor-topbar.module.css'
import own from './library-header.module.css'

type Crumb = { label: string; href?: string }

/**
 * (round 19, ST-27 — REG-8340) The library editors' header — Tasks · T&Cs & Notes · Payments · Schedules — in the quote template editor's frame
 * (`editor-topbar.module.css`, one frame for the whole Templates family): ← back to the gallery · the name typed in place · the tags ·
 * Saved · the ⋮ · Done. Done is the only exit (it autosaves, so it only closes): no ✕ beside it, no crumbs above the name (the ← names
 * where it goes, the gallery's last crumb). It was the contract editor's header (crumbs · title with its pencil · ✕); `data-testid="contract-header"`,
 * the "More options" button and the primary's name stay for the probes that reach them.
 */
export function LibraryHeader({ crumbs, title, titleEdit, chips, savedLabel, primary, menu, onClose }: {
  crumbs: Crumb[]
  title: string
  titleEdit?: HeaderTitleEdit
  chips?: ReactNode
  savedLabel: string
  primary?: { label: string; onPress: () => void; disabled?: boolean; hint?: string }
  /** kept for the editors' call (a library editor's primary only closes) */
  primaryCloses?: boolean
  menu: ReactNode
  onClose: () => void
}) {
  const [more, setMore] = useState(false)
  const phone = useMediaQuery(MOBILE)
  const nameRef = useRef<HTMLInputElement>(null)
  const place = crumbs[crumbs.length - 1]?.label
  const back = place ? `Back to ${place}` : 'Back'
  return (
    <header className={styles.bar} data-testid="contract-header" data-library-header="">
      <Tooltip label={back}><IconButton icon="arrow_back" label={back} size={36} variant="bare" iconSize={24} iconWeight={300} onClick={onClose} data-testid="library-back" /></Tooltip>
      <div className={styles.titleBlock}>
        {titleEdit ? (
          <input ref={nameRef} className={`${styles.name} ${own.libName}`} value={titleEdit.value} aria-label={titleEdit.label} placeholder={titleEdit.placeholder} maxLength={titleEdit.maxLength} readOnly={titleEdit.disabled}
                 data-testid="library-name" onChange={(e) => titleEdit.onChange(e.target.value)} onBlur={() => titleEdit.onDone?.()}
                 onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} />
        ) : <h1 className={`${styles.name} ${own.plainName}`}>{title}</h1>}
        {chips ? <span className={styles.chips}>{chips}</span> : null}
        <span className={styles.saved} role="status"><Icon name="check_circle" size={16} weight={300} className={styles.savedIcon} /> {savedLabel}</span>
      </div>
      <div className={styles.actions}>
        <span className={styles.anchor}>
          {/* (r19 regression 2026-12-04, needs-a-call 2 built as recommended) on a phone the header ⋮ is the lead header's (the phone
              standard, REG-7200…): outlined; at a desk it keeps the quote template editor's bare ⋮ (REG-8364) */}
          <Tooltip label="More options" disabled={more}><IconButton icon="more_vert" label="More options" size={36} variant={phone ? 'secondary' : 'bare'} iconSize={phone ? undefined : 20} iconWeight={phone ? undefined : 300} aria-haspopup="menu" aria-expanded={more} onClick={() => setMore((o) => !o)} /></Tooltip>
          <Dropdown open={more} onClose={() => setMore(false)} align="right" width={MENU_WIDTH.wide} sheetTitle={title}>
            <span onClick={(e) => { const item = (e.target as HTMLElement).closest('[role^="menuitem"]'); if (item && item.getAttribute('aria-disabled') !== 'true' && !item.hasAttribute('aria-haspopup')) setMore(false) }} className={own.contents}>{menu}</span>
          </Dropdown>
        </span>
        {primary ? (primary.disabled ? (
          <Tooltip label={primary.hint ?? ''} disabled={!primary.hint}><span><Button variant="primary" isDisabled>{primary.label}</Button></span></Tooltip>
        ) : <Button variant="primary" onPress={primary.onPress}>{primary.label}</Button>) : null}
      </div>
    </header>
  )
}
