'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/om/icon'
import { useSnackbar } from '@/components/om/snackbar'
import { ScrollPagers } from '@/components/om/scroll-pagers'
import { signOut } from '@/app/portal/actions'
import { MoreSheet } from '@/components/shell/mobile-nav'
import { MOBILE, PHONE_SIDEWAYS, useMediaQuery } from '@/lib/breakpoint'
import { PORTAL_TABS, portalBar, portalTabHref, type NeedItem } from '@/lib/portal/model'
import { NEED_SECTION } from '@/lib/portal/sections'
import type { PortalLook } from '@/lib/portal/queries'
import { StudioMark, brandStyle } from './studio-mark'
import { PortalBell } from './bell'
import { PortalFoot } from './portal-foot'
import styles from './portal.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/**
 * (Projects round 4a, boards 1 · 7) The portal's frame: the studio's bar (its mark and name — never OpenMaison's, M bottom line), the
 * sections in the bar at a desk and as the bottom bar on a phone (one list, `PORTAL_TABS` — absent until built), who is signed in and Sign
 * out. In a studio's preview a dark strip on top says so and closes it; nothing in a preview is saved as the client's.
 * (r4b) The sections prefetch only their ghost (the default for a page that reads the database): a full prefetch kept a tab's data for five
 * minutes, so a stage just confirmed or an update just posted read stale on the next press — each press now reads the page fresh.
 */
export function PortalFrame({ look, slug, tab, visitor, paused = false, needs = [], children }: {
  look: PortalLook
  slug: string
  tab: string
  visitor: { name: string; preview: boolean; memberName: string | null; /** (fix-G, G-17) the set-up page's phone frame: no studio strip */ frame?: boolean }
  paused?: boolean
  /** (REG-1050) What needs the client (`fetchPortalData`'s), so More can say a section inside it waits on them. */
  needs?: readonly Pick<NeedItem, 'kind'>[]
  children: ReactNode
}) {
  const router = useRouter()
  const snackbar = useSnackbar()
  const [leaving, setLeaving] = useState(false)
  /* (Projects round 9, Q-45) a section the studio switched off has no tab — the Money tab round 6 adds included (its key is its section's) */
  const tabs = PORTAL_TABS.filter((t) => !(look.hidden as readonly string[]).includes(t.key))
  /* (REG-1050) the phone's bar: four tabs and More, as the studio's own dock; More's rows count what needs the client there, and More wears
     the dock's dot when one does (MobileChrome's moreDot / rowCount, composed) */
  const { bar, more } = portalBar(tabs)
  /* (fix-F, F-43) no bar when Home is the only place; (F-46) board 1's phone bar is the mark, the name and the bell — Sign out lives in More,
     so More is there whenever the bar is (and Sign out stays in the header only when there is no bar) */
  const dock = bar.length + more.length > 1
  const [moreOpen, setMoreOpen] = useState(false)
  /* (Round 19, PRJ-11 · M4) a phone held sideways takes the phone's bar too — the dock and the studio's name whole, not a tablet's cut rail */
  const upright = useMediaQuery(MOBILE), sideways = useMediaQuery(PHONE_SIDEWAYS)
  const mobile = upright || sideways
  if (moreOpen && !mobile) setMoreOpen(false)   // the sheet only exists on a phone, as the studio's More (render-phase adjust)
  /* (responsive audit 2026-10-23, W3-12) at 768–1024 the sections scroll in their own row (fix-F, F-02) — the one the client is on is brought
     to its middle, instead of sitting past the edge ("Mess…" on a phone held sideways, About and Files out of sight upright); again when the
     row's width settles. A row with room (a desk) never moves. */
  const navRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const centre = () => {
      const here = nav.querySelector<HTMLElement>('[aria-current="page"]')
      if (!here || nav.scrollWidth <= nav.clientWidth + 1) return
      const c = here.getBoundingClientRect(), r = nav.getBoundingClientRect()
      nav.scrollTo({ left: nav.scrollLeft + (c.left + c.width / 2) - (r.left + r.width / 2), behavior: 'instant' })
    }
    centre()
    const ro = new ResizeObserver(centre); ro.observe(nav)
    return () => ro.disconnect()
  }, [tab])
  const waiting = (key: string) => needs.filter((n) => NEED_SECTION[n.kind] === key).length
  const moreWaiting = more.reduce((n, t) => n + waiting(t.key), 0)
  const inMore = more.some((t) => t.key === tab)
  const leave = async () => {
    setLeaving(true)
    try {
      const r = await signOut(slug)
      if (visitor.preview) { window.close(); router.replace(r.to); return }   // a preview opened in its own tab closes it; else the sign-in page
      router.replace(r.to)
    } catch {
      setLeaving(false)
      snackbar({ message: visitor.preview ? 'Couldn’t close the preview — please try again' : 'Couldn’t sign out — please try again' })
    }
  }
  return (
    <div className={styles.page} style={brandStyle(look)} data-testid="portal" data-preview={visitor.preview || undefined}>
      {visitor.preview && !visitor.frame ? (
        <div className={styles.previewBar} role="status" data-testid="portal-preview-bar">
          <Icon name="visibility" size={20} weight={300} />
          <span>{`You’re seeing ${possessive(visitor.name)} page as they see it. Nothing here is saved or recorded as theirs.`}{look.closed ? ' OpenMaison has closed the portal for now — clients see a notice instead.' : paused ? ' The portal is paused — clients see a notice instead.' : ''}</span>   {/* (parity map, CP-148) */}
          <button type="button" className={styles.textButton} onClick={leave} disabled={leaving} data-testid="portal-close-preview">Close preview</button>
        </div>
      ) : null}
      <header className={styles.top} data-dock={dock || undefined}>
        <span className={styles.brand}>
          <StudioMark look={look} />
          {/* (Projects round 9, Q-44) the studio's welcome line under its name, on the home */}
          {tab === 'home' && look.welcome ? (
            <span className={styles.brandText}><span className={styles.studio}>{look.studio}</span><span className={styles.welcome} data-testid="portal-welcome">{look.welcome}</span></span>
          ) : <span className={styles.studio}>{look.studio}</span>}
        </span>
        {/* (held calls 2026-10-24, W3-14) the row says it scrolls: the house ChipRail's edge fades (ScrollPagers) at whichever end has more —
            a row with room (a desk) shows none */}
        <span className={styles.navWrap}>
          <nav ref={navRef} className={styles.nav} aria-label="Sections" data-testid="portal-nav">
            {/* (the restore 2026-10-31, R-159) at a desk the bar keeps every section again — Choices · Designs · Floor plan · Messages · Issues ·
                About · Files beside Home · Schedule · Updates · Payments, as it did (the calm build's More ▾ menu went with them) */}
            {tabs.map((t) => {
              /* (the restore 2026-10-31) what the calm build's More ▾ counted for these sections stays: a red dot on the section's own tab
                 while something waits on the client there (REG-3413's dot), the number said to a screen reader */
              const n = more.some((m) => m.key === t.key) ? waiting(t.key) : 0
              return (
                <Link key={t.key} href={portalTabHref(slug, t)} className={styles.navLink} data-key={t.key} aria-current={t.key === tab ? 'page' : undefined}
                      aria-label={n ? `${t.label} (${n} waiting on you)` : undefined}>
                  {t.label}{n ? <span className={styles.navDot} aria-hidden data-testid="portal-nav-dot" /> : null}
                </Link>
              )
            })}
          </nav>
          <ScrollPagers scrollRef={navRef} />
        </span>
        <span className={styles.who}>
          <PortalBell slug={slug} preview={visitor.preview} studio={look.studio} brand={look.colour} />
          <span className={styles.whoName}>{visitor.name}</span>
          {visitor.preview ? null : <button type="button" className={`${styles.textButton} ${styles.signOutTop}`} onClick={leave} disabled={leaving} data-testid="portal-sign-out">Sign out</button>}
        </span>
      </header>
      <main className={styles.main} data-dock={dock || undefined}>
        {children}
        {/* (pending modules S13) the studio's Privacy · Terms · Contact — once it has linked them */}
        <PortalFoot links={look.links} studio={look.studio} />
      </main>
      {dock ? <nav className={styles.dock} aria-label="Sections" data-testid="portal-dock">
        {bar.map((t) => (
          <Link key={t.key} href={portalTabHref(slug, t)} className={styles.dockLink} data-key={t.key} data-active={t.key === tab || undefined} aria-current={t.key === tab ? 'page' : undefined}>
            <span className={styles.dockIcon}><Icon name={t.icon} size={24} weight={300} fill={t.key === tab} /></span>
            <span className={styles.dockLabel}>{t.label}</span>
          </Link>
        ))}
        {dock ? (
          <button type="button" className={styles.dockLink} data-key="more" data-testid="portal-more" data-active={moreOpen || inMore || undefined}
                  aria-label={moreWaiting ? `More (${moreWaiting} waiting on you)` : 'More'} aria-haspopup="dialog" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>
            <span className={styles.dockIcon}><Icon name="more_horiz" size={24} weight={300} />{moreWaiting ? <span className={styles.moreDot} aria-hidden data-testid="portal-more-dot" /> : null}</span>
            <span className={styles.dockLabel}>More</span>
          </button>
        ) : null}
      </nav> : null}
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)}>
        <div className={styles.moreGroup} data-testid="portal-more-sheet">
          {more.map((t) => {
            const n = waiting(t.key)
            return (
              <Link key={t.key} href={portalTabHref(slug, t)} className={styles.moreItem} data-key={t.key} aria-current={t.key === tab ? 'page' : undefined}
                    aria-label={n ? `${t.label} (${n} waiting on you)` : undefined} onClick={() => setMoreOpen(false)}>
                <span className={styles.moreIcon}><Icon name={t.icon} size={20} /></span>
                <span className={styles.moreLabel}>{t.label}</span>
                {n ? <span className={styles.moreCount} aria-hidden>{n}</span> : null}
              </Link>
            )
          })}
          {/* (fix-F, F-46) Sign out, here on a phone (the bar is board 1's: the mark, the name, the bell) */}
          {visitor.preview ? null : (
            <>
              {more.length ? <hr className={styles.moreRule} /> : null}
              <button type="button" className={styles.moreItem} onClick={() => { setMoreOpen(false); void leave() }} disabled={leaving} data-testid="portal-more-sign-out">
                <span className={styles.moreIcon}><Icon name="account_circle" size={20} /></span>
                <span className={styles.moreLabel}>Sign out</span>
                <span className={styles.moreMeta}>{visitor.name}</span>
              </button>
            </>
          )}
        </div>
      </MoreSheet>
    </div>
  )
}
