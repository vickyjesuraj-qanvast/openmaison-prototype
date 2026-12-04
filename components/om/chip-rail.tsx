'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { ScrollPagers } from './scroll-pagers'
import { RAIL_NARROW, bringIntoRail, useEdgeFade } from './edge-fade'
import styles from './chip-rail.module.css'
import { scrollBehavior } from '@/lib/motion'

/** What a rail's picked item says about itself — a radio chip, a tab, a toggle, the current link (the house pieces' own marks). */
const PICKED = '[aria-checked="true"], [aria-selected="true"], [aria-pressed="true"], [aria-current="page"], [aria-current="true"], [data-selected]'

/**
 * Horizontal chip rail (user rule 2026-08-28): a row with hidden scrollbar; chevron pagers at
 * whichever edge has more content (ScrollPagers), and any chip clicked while partly hidden
 * scrolls fully into view. Use for every horizontal list of chips / tabs / pills that can overflow.
 */
export function ChipRail({ children, className, label = 'Filters' }: { children: ReactNode; className?: string; label?: string }) {
  const rail = useRef<HTMLDivElement | null>(null)
  /* (the phone pass 2026-11-29 — REG-7202) on a phone or a tablet the rail fades on the edge that has more (a mask: the chips fade into whatever
     the rail sits on — the white veil drew a grey band on a grey page), and the picked chip is in view when the rail first draws or the pick
     moves, the one before it peeking (`bringIntoRail`). The desk keeps its veils and pagers. */
  useEdgeFade(rail)
  const picked = useRef<Element | null>(null)
  useEffect(() => {
    const el = rail.current
    if (!el || !window.matchMedia(RAIL_NARROW).matches) return
    const now = el.querySelector(PICKED)
    if (!now || now === picked.current) return
    picked.current = now
    bringIntoRail(el, now as HTMLElement)
  })
  return (
    <div className={className ? `${styles.wrap} ${className}` : styles.wrap}>
      <div ref={rail} className={styles.rail} role="group" aria-label={label}
           onClickCapture={(e) => { (e.target as HTMLElement).closest('button, [role="tab"], a')?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: scrollBehavior() }) }}>
        <div className={styles.track}>{children}</div>
      </div>
      <ScrollPagers scrollRef={rail} maskOnTouch />
    </div>
  )
}
