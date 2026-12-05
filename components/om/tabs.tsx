'use client'

import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { Badge } from '@/components/ds'
import { Tooltip, showTooltipFor } from './tooltip'
import { RAIL_NARROW, bringIntoRail, useEdgeFade } from './edge-fade'
import styles from './tabs.module.css'

/**
 * Tabs (858:24784) — the DS Tab Item row as routed links: the item whose `href` equals `activeHref` is selected
 * (primary + 4px ink bar), the rest enabled (secondary). Roving tabindex: Left / Right / Home / End move focus
 * between the tabs; Enter follows the link as usual.
 * Spec: design-source/context/lead-overview/01-header-tabs-quicklinks.txt.
 */
export function Tabs({
  items,
  activeHref,
  'aria-label': ariaLabel,
  className,
  onSoon,
  onSelect,
}: {
  /** (REG-645) A tab marked `soon` is a module still to come: it stays in the row and answers with `onSoon` (the house "Coming soon").
      (gaps build, package A — 12) `count`: what is still to do there, as the DS Badge's count after the label (the rail's and the Tools tiles'
      count look); none, or 0, draws the tab exactly as before. */
  items: { label: string; href: string; soon?: boolean; count?: number
    /** (the calm UI build 2026-10-27 — the audit's 2-22 · T-07, additive) the count's look: a quiet grey number by default; `late` — the DS
        Badge's red — only when what it counts is overdue and yours */
    countTone?: 'late'
    /** (the project page 2026-11-24, P9 — additive) what the count counts, said by the tab's tooltip under a pointer ("6 need your attention") and
        by a finger's tap on the count itself (the tab's own tap still opens the tab); none — the tab's name, as before */
    countLabel?: string }[]
  activeHref: string
  'aria-label'?: string
  className?: string
  onSoon?: () => void
  /** (Dane's review 2026-12-04 — additive) tabs that switch in place, inside a panel: each tab is a button whose `href` is its key, a press (or ←→)
      calls this with it, and the strip takes no page keys (no `data-kb-tabs`, no number hints: 1–9 stay the page's). Unset: routed links, as ever. */
  onSelect?: (href: string) => void
}) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'))
    if (tabs.length === 0) return
    const current = tabs.indexOf(document.activeElement as HTMLElement)
    let next: number
    if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = tabs.length - 1
    else if (e.key === 'ArrowLeft') next = current <= 0 ? tabs.length - 1 : current - 1
    else next = current >= tabs.length - 1 ? 0 : current + 1
    e.preventDefault()
    tabs[next]?.focus()
    if (onSelect) tabs[next]?.click()   // in place, the focused tab is the shown one
  }

  const hasActive = items.some((t) => t.href === activeHref)

  /* When the row scrolls (≤1024, REG-269) the active tab centres itself — otherwise a tab past the fold is
     selected invisibly. The row's OWN scrollLeft is set directly: `scrollIntoView` also scrolls ancestors,
     and on this sticky row that displaced the whole tab strip by its dock offset at desktop. No-op where the
     row does not overflow, so ≥1025 never moves. */
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = listRef.current
    if (!list || list.scrollWidth <= list.clientWidth) return
    const active = list.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!active) return
    /* (the phone pass 2026-11-29 — REG-7201) ≤1024 the active tab is brought in the calm way: a row whose tabs up to it fit stays at its start,
       else the active tab rests a little in from the start with the tab before it peeking under the fade — centred, the strip began mid-word
       ("ontracts", "&Cs & Notes") and ended mid-word. The desk keeps its centring (its rows fit; byte-identical where one doesn't). */
    if (window.matchMedia(RAIL_NARROW).matches) { bringIntoRail(list, active); return }
    const target = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2
    list.scrollLeft = Math.max(0, Math.min(target, list.scrollWidth - list.clientWidth))
  }, [activeHref])
  useEdgeFade(listRef, items.length)   // (REG-7201) `data-more-start` / `data-more-end` — the fades below, ≤1024 only

  return (
    /* (REG-713) `data-kb-tabs`: the numbers 1–9 switch these tabs (the key layer presses the tab), and each tab's tooltip names its number */
    <div ref={listRef} role="tablist" aria-label={ariaLabel} className={className ? `${styles.tabs} ${className}` : styles.tabs} onKeyDown={onKeyDown} data-kb-tabs={onSelect ? undefined : ''}>
      {/* (REG-7201) the edge that has more fades (≤1024; nothing at a desk — `display: none` there, so its row is the mock's) */}
      <span className={styles.fadeStart} aria-hidden />
      {items.map((t, i) => {
        const selected = t.href === activeHref
        if (t.soon) return <button key={t.href} type="button" role="tab" aria-selected={false} tabIndex={-1} className={styles.tab} onClick={onSoon}>{t.label}</button>
        const inner = (
          <>
            {t.count ? <span className={styles.withCount}>{t.label}{t.countLabel
              ? <CountTap label={t.countLabel}><Badge variant="count" count={t.count} aria-label={t.countLabel} className={t.countTone === 'late' ? undefined : styles.quietCount} /></CountTap>
              : <Badge variant="count" count={t.count} aria-label={`${t.count} to do`} className={t.countTone === 'late' ? undefined : styles.quietCount} />}</span> : t.label}
            {selected ? <span className={styles.ink} aria-hidden /> : null}
          </>
        )
        /* no tooltip in place: the tab says its own name, its count's words are the count's label, and a panel that focuses its tab on open
           would raise a bubble over its own list */
        if (onSelect) return (
          <button key={t.href} type="button" role="tab" aria-selected={selected} tabIndex={selected || (!hasActive && i === 0) ? 0 : -1} className={styles.tab}
                  data-tab={t.href} onClick={() => onSelect(t.href)}>{inner}</button>
        )
        return (
          /* (parity P-06) every tab names itself on hover — a tab past the ninth used to have no tooltip at all; its number shows where the key
             layer answers one (1–9, components/shell/shortcuts/shortcuts-layer.tsx) */
          <Tooltip key={t.href} label={t.count && t.countLabel ? t.countLabel : t.label} keys={i < 9 ? `#${i + 1}` : undefined}>
          <Link
            key={t.href}
            href={t.href}
            role="tab"
            aria-selected={selected}
            aria-current={selected ? 'page' : undefined}
            tabIndex={selected || (!hasActive && i === 0) ? 0 : -1}
            className={styles.tab}
            /* Every tab is fetched in full as soon as the row is on screen, so a click swaps content that is already
               in hand instead of starting a round trip and flashing the route's ghost (user 2026-08-30). The default
               prefetch only fetches the loading boundary — which is precisely the flash we are trying to remove. */
            prefetch
          >
            {inner}
          </Link>
          </Tooltip>
        )
      })}
      <span className={styles.fadeEnd} aria-hidden />
    </div>
  )
}

/** (the project page 2026-11-24, P9; round 19, F-3 — CODE-15, Vicky: "go ahead with all your recommendations") A tap anywhere on a tab opens it — the
    count included. What the count counts is said by a finger's LONG press on it (500 ms, the house hold) in the house bubble — the press that
    says it does not also open the tab; a mouse's hover says it as ever (the tab's own tooltip). */
function CountTap({ label, children }: { label: string; children: ReactNode }) {
  const timer = useRef(0)
  const said = useRef(false)
  const clear = () => window.clearTimeout(timer.current)
  return (
    <span className={styles.countTap} data-testid="tab-count"
          onPointerDown={(e: PointerEvent<HTMLSpanElement>) => {
            said.current = false
            if (e.pointerType !== 'touch') return
            const el = e.currentTarget
            timer.current = window.setTimeout(() => { said.current = true; showTooltipFor(el, label, 'bottom') }, 500)
          }}
          onPointerUp={clear} onPointerCancel={clear} onPointerLeave={clear}
          onContextMenu={(e) => { if (said.current) e.preventDefault() }}
          onClick={(e: MouseEvent<HTMLSpanElement>) => { if (!said.current) return; said.current = false; e.preventDefault(); e.stopPropagation() }}>
      {children}
    </span>
  )
}
