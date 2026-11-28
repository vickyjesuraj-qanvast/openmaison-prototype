'use client'

import { type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { usePathname, useRouter } from 'next/navigation'
import { anchoredSurface } from '@/lib/motion'
import { COMPANY_GROUPS, type CompanyGroup, type CompanySection } from '@/lib/company/sections'
import { Icon } from '@/components/om/icon'
import { useComingSoon } from '@/components/om/snackbar'
import { Sheet, useSheetLayout } from '@/components/om/sheet'
import menuStyles from '@/components/leads/menus.module.css'
import styles from './company-popover.module.css'
import { useRailPopover, type RailAlign } from '@/components/shell/rail-popover'
import { leaveThen } from './leave-guard'

/** (the calm UI build 2026-10-27 — §2: Approvals) what waits for an Owner's or an Admin's OK in a section, in one word */
const approvals = (n: number) => `${n} ${n === 1 ? 'approval' : 'approvals'}`

/**
 * Company (REG-484; owner 2026-09-17: "the navigation is in the sidebar only"): the rail's item opens the Tools panel's
 * shell (REG-422) with the company's sections in two groups; Profile and Templates are pages, the rest answer coming
 * soon. The section you are on is marked. ≤767 (REG-353) it is a bottom sheet titled Company.
 */
export function CompanyPopover({ open, anchor, onClose, onBack, awaiting = 0, proposed = 0, asks = 0, money = 0, groups = COMPANY_GROUPS, align = 'top' }: { open: boolean; anchor: RefObject<HTMLElement | null> | null; onClose: () => void; /** (REG-899) the phone sheet's back to More */ onBack?: () => void; /** (REG-501) templates awaiting approval — on the Templates row */ awaiting?: number; /** (REG-652) proposed items for an Owner or an Admin — on the Price book row */ proposed?: number; /** (REG-703) members waiting for AI credits, for the Owner — on the Plan & AI credits row */ asks?: number
  /** (simplify S-16) money waiting for an Owner's or an Admin's OK — Finance › To do's To approve, on the Finance row */ money?: number
  /** (parity map, PR-022) the sections this member opens (`companyGroupsFor`) — every one when not given */ groups?: CompanyGroup[]
  /** (REG-7084) `bottom` when it opens from the studio block (a studio that keeps Company in the studio menu) — the rail's foot, as View as opens */
  align?: RailAlign }) {
  const router = useRouter()
  const pathname = usePathname()
  const comingSoon = useComingSoon()
  const sheet = useSheetLayout()
  const { place } = useRailPopover({ open, anchor, onClose, sheet, align })   // (REG-728) the rail's popovers open one way

  const isOn = (s: CompanySection) => !!s.href && (s.key === 'templates' ? pathname.startsWith('/company/templates') : pathname === s.href || pathname.startsWith(`${s.href}/`))
  const pick = (s: CompanySection) => { onClose(); const href = s.href; if (href) leaveThen(() => router.push(href)); else comingSoon() }   // (UX audit S2) unsaved edits on the page ask first
  const list = (
    <div className={styles.groups}>
      {groups.map((g) => (
        <div key={g.title} className={styles.group} role="group" aria-label={g.title}>
          <span className={styles.eyebrow} data-menu-label="" role="presentation">{g.title}</span>   {/* (REG-728) the house group title */}
          {g.items.map((s) => (
            /* (the restore 2026-10-31, R-240) the section's help line under its name again, at every width — the calm build had made it the row's
               tooltip, which never opened under a finger; (1-02 · W-073 · W-074 · W-078 · W-088) what waits there is one quiet word — "n approvals" */
            <button key={s.key} type="button" role="menuitem" className={styles.row} data-on={isOn(s) || undefined} aria-current={isOn(s) ? 'page' : undefined} onClick={() => pick(s)}>
              <span className={styles.glyph}><Icon name={s.icon} size={20} weight={300} fill={isOn(s)} /></span>
              <span className={styles.text}>
                <span className={styles.label}>{s.label}</span>
                <span className={styles.help}>{s.help}</span>
              </span>
              {s.key === 'templates' && awaiting > 0 ? <span className={styles.await}>{approvals(awaiting)}</span> : null}
              {s.key === 'price-book' && proposed > 0 ? <span className={styles.await}>{approvals(proposed)}</span> : null}
              {s.key === 'plan' && asks > 0 ? <span className={styles.await}>{asks} {asks === 1 ? 'ask' : 'asks'}</span> : null}
              {s.key === 'finance' && money > 0 ? <span className={styles.await} data-testid="company-finance-badge">{approvals(money)}</span> : null}
              {s.href ? null : <span className={styles.soon}>Soon</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
  if (typeof document === 'undefined') return null
  if (sheet) {
    return (
      <Sheet open={open} onClose={onClose} onBack={onBack} title="Company" label="Company" role="menu">
        <div className={styles.sheetBody}>{list}</div>
      </Sheet>
    )
  }
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div ref={place} className={`${menuStyles.menu} ${styles.popover}`} role="menu" aria-label="Company" data-om-menu
                    variants={anchoredSurface} initial="initial" animate="animate" exit="exit" style={{ position: 'fixed', zIndex: 130 }}>
          <span className={styles.title}>Company</span>   {/* (W-147) one heading, in sentence case — the groups below wear the house group title */}
          {list}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
