'use client'

import { useState } from 'react'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { Dropdown, DropdownItem } from '@/components/leads/dropdown'
import styles from './header-phone-menu.module.css'

/** (the phone pass 2026-11-29 — REG-7205) A header action that leaves the header's row on a phone for its ⋮ — the same press as the desk's button. */
export type PhoneMenuItem = {
  label: string
  onSelect: () => void
  tone?: 'danger'
  disabled?: boolean
  /** a refusal's reason, printed in the row (REG-728) */
  help?: string
  testId?: string
}

/**
 * (the phone pass 2026-11-29 — REG-7205, the phone standard's rule 3: "header buttons never stack into two rows; secondary actions fold into the
 * header's ⋮ — moved, never removed") **A header's ⋮ on a phone.** The labelled secondaries a page marks `data-phone-fold` leave the header's
 * row at ≤767 and are offered here, as the house menu's rows (a bottom sheet titled with the page — REG-353). Nothing at ≥768: the desk keeps
 * its buttons (the stylesheet hides this trigger there). A page whose header already has its own ⋮ adds these rows to that one instead.
 */
export function HeaderPhoneMenu({ items, title }: { items: PhoneMenuItem[]; title: string }) {
  const [open, setOpen] = useState(false)
  if (items.length === 0) return null
  return (
    <span className={styles.anchor} data-header-phone-menu="">
      <Tooltip label="More actions" disabled={open}>
        <IconButton icon="more_vert" label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-testid="header-phone-menu" />
      </Tooltip>
      <Dropdown open={open} onClose={() => setOpen(false)} align="right" sheetTitle={title}>
        {items.map((it) => (
          <DropdownItem key={it.label} tone={it.tone} disabled={it.disabled} title={it.help} testId={it.testId} onSelect={() => { setOpen(false); it.onSelect() }}>{it.label}</DropdownItem>
        ))}
      </Dropdown>
    </span>
  )
}
