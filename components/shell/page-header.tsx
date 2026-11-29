'use client'

import { useRef, type ReactNode } from 'react'
import styles from './page-header.module.css'
import { useWindowScrolled } from './use-window-scrolled'
import { HeaderPhoneMenu, type PhoneMenuItem } from './header-phone-menu'
import { usePhoneActions } from './header-phone-fit'

export function PageHeader({ title, actions, after, scrollShadow = true, phoneMenu }: {
  title: string
  actions?: ReactNode
  /** (the calm UI build 2026-10-27, 6-22 · W-125 — additive) what belongs beside the title rather than at the header's far end: a status
   *  (Floorplan to 3D's Beta) or an info glyph about the page (the Marketplace's, Market Insights'). On a phone it takes the next line when it
   *  doesn't fit beside the title (the title keeps its one line, K-11). */
  after?: ReactNode
  /** (REG-369) This header owns its block's shadow. Off where a sticky tab strip follows it (Qanvast Ops): the mock
   *  draws ONE level-1 under the header + tabs block, carried by whichever piece is at its bottom edge. */
  scrollShadow?: boolean
  /** (the phone pass 2026-11-29 — REG-7205, additive) On a phone (≤767) the header's ⋮ holds these — the labelled secondaries the page marks
   *  `data-phone-fold` (they leave the header's row there). Nothing at ≥768. A page whose actions already hold a ⋮ adds the rows to it instead. */
  phoneMenu?: PhoneMenuItem[]
}) {
  const scrolled = useWindowScrolled()   // (REG-331) the plate takes level-1 only while content scrolls under it
  /* (REG-7205) a phone's header keeps ONE line of actions: what folded leaves, a labelled action that can't share a 320 line with the title shows
     as its icon (header-phone-fit.ts) */
  const headerRef = useRef<HTMLElement>(null), actionsRef = useRef<HTMLDivElement>(null), titleRef = useRef<HTMLHeadingElement>(null)
  usePhoneActions(headerRef, actionsRef, titleRef, 'l1', `${title}|${!!actions}|${phoneMenu?.length ?? 0}`, phoneMenu?.length ? 44 + 12 : 0)
  return (
    /* (REG-362) `data-om-l1-header` is the marker MobileChrome reads: the ≤767 top bar belongs to the level-1
       pages only, and this component is what makes a page one (components/shell/mobile-nav.module.css). */
    <header ref={headerRef} className={styles.header} data-scrolled={(scrollShadow && scrolled) || undefined}
            data-owns-shadow={scrollShadow || undefined} data-om-l1-header>
      {after ? (
        <div className={styles.titleWith}><h1 ref={titleRef} className={styles.title}>{title}</h1><span className={styles.after}>{after}</span></div>
      ) : <h1 ref={titleRef} className={styles.title}>{title}</h1>}
      {actions ? <div ref={actionsRef} className={styles.actions}>{actions}</div> : null}
      {phoneMenu?.length ? <HeaderPhoneMenu items={phoneMenu} title={title} /> : null}
    </header>
  )
}
