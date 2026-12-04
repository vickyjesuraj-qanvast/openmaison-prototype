'use client'

import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'
import Link from 'next/link'
import { Crumbs, type CrumbItem } from '@/components/om/crumbs'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import styles from './page-header-l2.module.css'
import { HeaderPhoneMenu, type PhoneMenuItem } from './header-phone-menu'
import { usePhoneActions } from './header-phone-fit'

/**
 * Page Header / Leads - L2 (858:24783) — 72px: back arrow → `backHref`, then "{crumb} / " over the title with
 * its meta chips, actions right-aligned. Sticky with the same rounded-top plates as the L1 `PageHeader`.
 * Spec: design-source/context/lead-overview/01-header-tabs-quicklinks.txt.
 */
export function PageHeaderL2({
  scrollShadow = true,
  backHref,
  crumb,
  crumbs,
  title,
  chips,
  actions,
  titleActions,
  backLabel,
  chipsNote,
  titleDoor,
  titleDoorRef,
  phoneMenu,
  phoneTitle,
}: {
  /** (REG-331 · REG-369) This header owns its block's shadow. Off where a sticky tab strip follows it: the mock draws
   *  ONE level-1 under the header + tabs block (1186:2554), carried by whichever piece is at its bottom edge — the
   *  strip here. Desktop shows it only while the page is scrolled under the header; ≤767 it is always on. */
  scrollShadow?: boolean
  backHref: string
  /** Breadcrumb parent, rendered as "{crumb} / " (mock: "Leads / "). */
  crumb?: string
  /** (REG-536) The crumb as links — every segment with an href is clickable; `crumb` is the text fallback. */
  crumbs?: CrumbItem[]
  /** (the calm UI build 2026-10-27, 6-34 — additive) Optional: with none the header is the crumbs alone (no trailing slash, no title row) —
   *  for a page whose own first heading names it (a Market Insights article), so the title isn't said twice. Chips, if any, keep their row. */
  title?: string
  /** `MetaChip`s, 8 apart, centred on the title line. */
  chips?: ReactNode
  actions?: ReactNode
  /** (REG-355) The header's own kebab. Last in the row on the desktop — where it has always sat, at the end of the
   *  action cluster — and ≤767 pinned to the title's line, so the lead's name keeps the width the canvas gives it (2a). */
  titleActions?: ReactNode
  /** (Dane's UAT 11.09) What Back says when it returns somewhere the crumb does not name — Insights opened from a lead goes back to the
   *  lead ("Back to Kevin Ng") while its crumb stays "Leads". Default: "Back to {crumb}". */
  backLabel?: string
  /** (the consistency round 2026-11-25, A1-22 — additive) the one fact a page's chips carry that must never leave the screen with them (a project's
   *  number): read on the crumb line while the chips are off — when they step aside for the title at a desk, and at 768–1024 where REG-383 drops
   *  them — "Projects / P-2026-001". ≤767 the crumb line is off too (REG-359), as before. */
  chipsNote?: string
  /** (the standard page 2026-11-25 — REG-6480, additive) a door in the title's own words — a project's title ends with its client's name, and that
   *  name opens Client details ("HDB 5-Room — **Benjamin Han**"). `title` stays the words (measured, and named); `words` is the part that is the
   *  door, at the title's end. The title's type and ink at rest; the underline and the pointer under a pointer, the house focus ring, a 44 box under
   *  a finger (`data-door`: the heading's padding holds it inside its clip, given back as margin, so nothing moves). */
  titleDoor?: { words: string; label: string; open: boolean; onPress: () => void; testId?: string }
  /** the door's element, for a popup that hangs from it (its own prop: a ref inside an object reads as a ref read during render) */
  titleDoorRef?: RefObject<HTMLButtonElement | null>
  /** (the phone pass 2026-11-29 — REG-7205, additive) On a phone (≤767) the header's ⋮ holds these — the labelled secondaries the page marks
   *  `data-phone-fold` (they leave the header's row there). Nothing at ≥768. A header with its own ⋮ (`titleActions`) adds the rows to it instead. */
  phoneMenu?: PhoneMenuItem[]
  /** (REG-7205, additive) What the title reads on a phone, where the page's own first heading says the title right under it (a Market Insights
   *  article: the header names its place, "Market Insights", and the article's heading names the article — said once). The desk reads `title`. */
  phoneTitle?: string
}) {
  const { header: headerRef, title: titleRef, chips: chipsRef, actions: actionsRef, kebab: kebabRef } = useTitleFit(`${title ?? ''}|${!!chips}|${!!actions}|${!!titleActions}`)
  const crumbText = crumb ?? (crumbs ?? []).map((c) => c.label).join(' / ')
  const door = !!titleDoor && !!title && title.endsWith(titleDoor.words)   // a door is the title's own last words, or none
  const backText = backLabel ?? `Back to ${crumbText}`
  /* (REG-7205) a phone's header: what folded leaves the action row; icon-bearing actions show as their icons on the title's line (header-phone-fit.ts) */
  /* (round 19, F-4 — CODE-29) the header writes its stuck height — its stick line + its own height — as `--om-sticky-top`, as PageHeader does, so `html`'s
     scroll-padding keeps a focused field or a scrolled-to anchor clear of it. ≤767 the header leaves the sticky stack (it is static there): nothing to write.
     (round 19, F-1) The plate's level-1 follows the page's own scroll mark on <html> (scroll-edges.ts) — no per-header scroll state. */
  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    const root = document.documentElement
    const write = () => {
      const cs = getComputedStyle(el)
      root.style.setProperty('--om-sticky-top', cs.position === 'sticky' ? `${Math.round((parseFloat(cs.top) || 0) + el.offsetHeight)}px` : '0px')
    }
    write()
    const ro = new ResizeObserver(write)
    ro.observe(el)
    window.addEventListener('resize', write)
    return () => { ro.disconnect(); window.removeEventListener('resize', write); root.style.removeProperty('--om-sticky-top') }
  }, [headerRef])
  usePhoneActions(headerRef, actionsRef, titleRef, 'l2', `${title ?? ''}|${!!actions}|${phoneMenu?.length ?? 0}`)
  const phoneSwap = phoneTitle !== undefined && title !== undefined && !door
  return (
    <header ref={headerRef} className={styles.header} data-owns-shadow={scrollShadow || undefined}
            data-om-sticky-head="">   {/* (round 19, CODE-29) the sticky head's mark: the page's scroll-padding reads it, so focus never hides under it */}
      <Tooltip label={backText} shortcut="back">
        {/* (REG-713) Esc goes back here once nothing is open — the key layer presses this link */}
        <Link href={backHref} className={styles.back} aria-label={backText} data-kb="back">
          <Icon name="arrow_back" size={24} weight={300} />
        </Link>
      </Tooltip>
      <div className={styles.titleBlock} data-pinned={titleActions ? '' : undefined} data-crumb-only={title === undefined ? '' : undefined}>
        {chipsNote && title !== undefined
          ? <span className={styles.crumbRow}>{crumbs ? <Crumbs items={crumbs} className={styles.crumb} trailingSlash /> : <span className={styles.crumb}>{`${crumb} / `}</span>}<span className={styles.chipsNote} data-testid="header-chips-note">{chipsNote}</span></span>
          : crumbs ? <Crumbs items={crumbs} className={styles.crumb} trailingSlash={title !== undefined} /> : <span className={styles.crumb}>{title === undefined ? crumb : `${crumb} / `}</span>}
        {title !== undefined ? (
          <div className={styles.titleRow}>
            <h1 ref={titleRef} className={styles.title} data-door={door ? '' : undefined}>
              {door && titleDoor ? <>{title.slice(0, title.length - titleDoor.words.length)}<Tooltip label={titleDoor.label} disabled={titleDoor.open}>
                <button ref={titleDoorRef} type="button" className={styles.door} aria-haspopup="dialog" aria-expanded={titleDoor.open} onClick={titleDoor.onPress} data-testid={titleDoor.testId}>{titleDoor.words}</button>
              </Tooltip></> : phoneSwap ? <><span className={styles.deskTitle}>{title}</span><span className={styles.phoneTitle}>{phoneTitle}</span></> : title}
            </h1>
            {chips ? <div ref={chipsRef} className={styles.chips}>{chips}</div> : null}
          </div>
        ) : chips ? <div className={styles.titleRow}><div className={styles.chips}>{chips}</div></div> : null}
      </div>
      {actions ? <div ref={actionsRef} className={styles.actions}>{actions}</div> : null}
      {titleActions ? <div ref={kebabRef} className={styles.titleActions}>{titleActions}</div> : null}
      {phoneMenu?.length ? <span className={styles.phoneMenu}><HeaderPhoneMenu items={phoneMenu} title={title ?? crumbText} /></span> : null}
    </header>
  )
}

/**
 * (the consistency round 2026-11-25 — lane F1, A1-22 · A3-06: "Executive Condo — Ry…" at 1280, "Executive …" at 768) **The title owns its line**:
 * the header gives way before the title is cut — measured against the title's own width, so a title that fits keeps everything it has today (the
 * lead's "Vivien Lee" and its chips never move):
 *   - ≥1025 the chips step aside, the ones marked `data-chip-drop="first"` first (a project's phone — it is in Client details), then the rest
 *     (`data-chips="some" | "none"` on the header);
 *   - 768–1024 (the chips are already off there, REG-383) the action row moves under the title (`data-stack`): the header grows to its two rows and
 *     leaves the sticky pair, as on a phone held sideways (K-10), the tab strip docking at the screen's top;
 *   - ≤767 the title wraps to two lines (the stylesheet alone).
 * Every width read is a natural one (the title's scrollWidth, the buttons', the chips' as last drawn in full), so the answer never depends on the
 * state it sets — no flicker between the two. Read again on every size change of the header or its title.
 */
const FIXED = 24 * 2 + 24 + 12 + 12   // the header's side padding, Back, and the gaps Back · title block · actions
function useTitleFit(shape: string) {
  const header = useRef<HTMLElement | null>(null)
  const title = useRef<HTMLHeadingElement | null>(null)
  const chips = useRef<HTMLDivElement | null>(null)
  const actions = useRef<HTMLDivElement | null>(null)
  const kebab = useRef<HTMLDivElement | null>(null)
  const chipW = useRef<{ all: number; first: number } | null>(null)
  useLayoutEffect(() => {
    const h = header.current, t = title.current
    if (!h || !t || typeof ResizeObserver === 'undefined') return
    const set = (k: string, v: string | null) => { if (v === null) { if (h.hasAttribute(k)) h.removeAttribute(k) } else if (h.getAttribute(k) !== v) h.setAttribute(k, v) }
    const natural = (el: HTMLElement | null) => {
      if (!el) return 0
      const kids = Array.from(el.children).filter((k) => (k as HTMLElement).getClientRects().length > 0) as HTMLElement[]
      return kids.reduce((n, k) => n + k.getBoundingClientRect().width, 0) + Math.max(0, kids.length - 1) * 12
    }
    const read = () => {
      const w = window.innerWidth
      if (w < 768) { set('data-chips', null); set('data-stack', null); return }
      const need = t.scrollWidth
      const side = natural(actions.current) + (kebab.current ? kebab.current.getBoundingClientRect().width + 12 : 0)
      const room = h.getBoundingClientRect().width - FIXED - side
      if (w <= 1024) { set('data-chips', null); set('data-stack', need > room + 1 ? '' : null); return }
      set('data-stack', null)
      const c = chips.current
      if (!c) { set('data-chips', null); return }
      if (!h.hasAttribute('data-chips')) {   // the chips as drawn in full — kept for when they step aside
        const first = Array.from(c.querySelectorAll<HTMLElement>('[data-chip-drop="first"]')).reduce((n, el) => n + el.getBoundingClientRect().width + 8, 0)
        chipW.current = { all: c.getBoundingClientRect().width + 12, first }
      }
      const m = chipW.current ?? { all: 0, first: 0 }
      set('data-chips', need + m.all <= room + 1 ? null : m.first > 0 && need + m.all - m.first <= room + 1 ? 'some' : 'none')
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(h); ro.observe(t)
    return () => ro.disconnect()
  }, [shape])
  return { header, title, chips, actions, kebab }
}
