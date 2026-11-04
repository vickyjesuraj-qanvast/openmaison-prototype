'use client'

import { useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { TextField } from '@/components/om/text-field'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem } from '@/components/leads/dropdown'
import { SUB_NAME_MAX, cleanSubName, spellingIn } from '@/lib/company/subcategory-suggest'

/**
 * (sub-categories 2026-11-04 — 1.0's sub-category box: the category's names as options, "New subcategory — will be added to this category")
 * An item's sub-category, picked from its trade's names or typed new: the house text field with the names under it as you type — the trade's
 * list (Settings › Quotes & pricing › Trades) and the ones already on its items (`knownSubs`), every name while the box is empty or holds a
 * picked one — on the Vendor field's pattern beside it (components/finance/vendor-name-field.tsx). A name the list holds in another case is
 * taken in the list's spelling as it is picked; a new one says it joins the trade's list (`joins`: on the save, at the item's approval, or —
 * null — never: a personal item's). With no trade there is no list: the field is free, as before. ↓ steps into the list, Esc closes it.
 */
export function SubCategoryField({ label = 'Sub-category', value, onChange, trade, options, list, joins = 'save', helper, size, testId = 'sub-category-field', disabled = false, hideLabel }: {
  label?: string
  value: string
  onChange: (v: string) => void
  /** the item's trade — '' for none (a free field) */ trade: string
  /** the names its trade uses: its list first, then its items' */ options: readonly string[]
  /** the trade's own list (Settings) — a name not on it joins it */ list: readonly string[]
  /** when a new name joins the trade's list: on the save, at the item's approval, or never (null) */ joins?: 'save' | 'apply' | 'approval' | null
  /** the field's own line while nothing new is typed */ helper?: string
  size?: 'm' | 's'
  testId?: string
  disabled?: boolean
  hideLabel?: boolean | 'wide'
}) {
  const listId = useId()
  const anchor = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const typed = cleanSubName(value)
  const listed = typed ? spellingIn(options, typed) : null
  /* a picked name shows every name again (its row marked); anything else narrows them */
  const q = listed === typed ? '' : typed.toLowerCase()
  const shown = trade.trim() ? options.filter((o) => !q || o.toLowerCase().includes(q)) : []
  const showing = open && !disabled && shown.length > 0
  /* (invented copy) what a name not on the trade's list does — said under the field, the house way for what a save will do */
  const fresh = !!trade.trim() && !!typed && !spellingIn(list, typed)
  const line = fresh && joins ? `Not on ${trade}’s list yet — it joins the list ${joins === 'save' ? 'when you save' : joins === 'apply' ? 'when you apply' : 'once the item is approved'}` : helper
  const pick = (o: string) => { onChange(o); setOpen(false); inputRef.current?.focus() }
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape' && showing) { e.preventDefault(); e.stopPropagation(); setOpen(false); return }
    if (e.key !== 'ArrowDown') return
    e.preventDefault()
    setOpen(true)
    requestAnimationFrame(() => document.getElementById(listId)?.querySelector<HTMLElement>('[role="menuitemradio"]')?.focus())
  }
  /* focus leaving the field closes the list — unless it went into the list (a row taken by the keyboard); a case variant of a listed name
     takes the list's spelling as the field is left */
  const onBlur = (e: FocusEvent<HTMLInputElement>) => {
    const t = e.relatedTarget
    if (t instanceof Element && t.closest('[data-om-menu]')) return
    setOpen(false)
    if (listed && listed !== value) onChange(listed)
  }
  return (
    <div data-testid={testId}>
      <TextField label={label} value={value} onChange={(v) => { onChange(v); setOpen(true) }} maxLength={SUB_NAME_MAX} helper={line} boxRef={anchor} inputRef={inputRef} onKeyDown={onKey} disabled={disabled} size={size} hideLabel={hideLabel}
                 inputProps={{ role: 'combobox', 'aria-expanded': showing, 'aria-controls': showing ? listId : undefined, 'aria-autocomplete': 'list', autoComplete: 'off', onFocus: () => setOpen(true), onClick: () => setOpen(true), onBlur }} />
      <PortalMenu open={showing} anchor={anchor} onClose={() => setOpen(false)} role="menu" id={listId}>
        {/* a press keeps the caret in the field (a row's click still lands) */}
        <div onMouseDown={(e) => e.preventDefault()} data-testid={`${testId}-list`}>
          {shown.map((o) => (
            <DropdownItem key={o} role="menuitemradio" checked={listed === o} onSelect={() => pick(o)}>{o}</DropdownItem>
          ))}
        </div>
      </PortalMenu>
    </div>
  )
}
