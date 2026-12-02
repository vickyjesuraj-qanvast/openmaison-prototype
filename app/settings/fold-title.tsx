'use client'

import { useEffect, useRef } from 'react'
import { Icon } from '@/components/om/icon'
import styles from './settings.module.css'

/**
 * (the sales demo 2026-11-30, lane S — audit F10; Vicky: "build all the pending items as recommended") **A Settings card that folds.** Quote rules, Meetings
 * and Finance rules were five or six screens long; each card there is now a head with its count — *Quote approval · 4* — closed except the first, one press
 * opens it (the calm-screens standard: nothing hidden without a count). The card's own `<div className={styles.setting} data-fold-card="">` carries the
 * state as an attribute (`data-open` on it = open; the first card has it from the server), so the page's own re-renders never close what you opened and the
 * server's first paint is already the right shape. Nothing is removed: a closed card's controls are still in the page, only not drawn; an address that
 * lands on one of them (`#numbering`, `#trades`…) opens its card. The count is the card's own controls — switches, fields and choice groups — read once
 * the page is up and again whenever the card opens.
 *
 * INVENTED COPY: none — the count is "· n".
 */
const CONTROLS = 'input:not([type="hidden"]):not([type="radio"]), select, textarea, [role="radiogroup"], [role="switch"]'
const countOf = (card: Element): number => card.querySelectorAll(CONTROLS).length

export function FoldTitle({ children, open = false }: { children: React.ReactNode; /** drawn open (the module's first card) */ open?: boolean }) {
  const button = useRef<HTMLButtonElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const chevron = useRef<HTMLSpanElement>(null)
  const sync = () => {
    const b = button.current, card = b?.closest('[data-fold-card]') as HTMLElement | null
    if (!b || !card) return
    const isOpen = card.hasAttribute('data-open')
    b.setAttribute('aria-expanded', String(isOpen))
    if (chevron.current) chevron.current.dataset.open = isOpen ? 'true' : 'false'
    const n = countOf(card)
    if (count.current) count.current.textContent = n ? ` · ${n}` : ''
  }
  useEffect(() => {
    const card = button.current?.closest('[data-fold-card]') as HTMLElement | null
    if (!card) return
    sync()
    /* an address that lands inside a closed card opens it (a door's `#numbering`, a HelpLink's `#trades`) */
    const land = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      const target = id ? document.getElementById(id) : null
      if (target && card.contains(target) && !card.hasAttribute('data-open')) { card.setAttribute('data-open', ''); sync() }
    }
    land()
    window.addEventListener('hashchange', land)
    return () => window.removeEventListener('hashchange', land)
  }, [])
  const toggle = () => {
    const card = button.current?.closest('[data-fold-card]') as HTMLElement | null
    if (!card) return
    if (card.hasAttribute('data-open')) card.removeAttribute('data-open'); else card.setAttribute('data-open', '')
    sync()
  }
  return (
    <span className={styles.settingTitle}>
      <button ref={button} type="button" className={styles.foldTitle} aria-expanded={open} onClick={toggle} data-testid="fold-title">
        <span ref={chevron} className={styles.foldChevron} data-open={open ? 'true' : 'false'} aria-hidden><Icon name="expand_more" size={20} /></span>
        <span>{children}</span><span ref={count} className={styles.foldCount} />
      </button>
    </span>
  )
}
