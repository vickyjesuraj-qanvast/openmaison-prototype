'use client'

import { useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import pageStyles from '@/app/leads/leads.module.css'
import leadsStyles from '@/components/qanvast/qanvast-leads.module.css'
import { DemoNote } from '@/components/om/demo-note'
import { EmptyState } from '@/components/om/empty-state'
import { PortalMenu } from '@/components/om/portal-menu'
import { ScopePill } from '@/components/om/scope-pill'
import { useSheetLayout } from '@/components/om/sheet'
import { Tabs } from '@/components/om/tabs'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { PageHeader } from '@/components/shell/page-header'
import { PageReveal } from '@/components/shell/page-reveal'
import { QANVAST_CREDITS_HREF, QANVAST_LEADS_HREF, QANVAST_REVIEWS_HREF, QANVAST_TAB_ITEMS } from '@/components/qanvast/qanvast-tabs'
import { GATE_WORDS } from '@/lib/qanvast-account/policy'
import { SIGN_IN_NOTICE } from '@/lib/auth/model'
import { signInHref } from '@/lib/auth/paths'
import { SIMULATED_WORDS } from '@/lib/services/registry'
import styles from './account.module.css'

/**
 * (pending modules S41b-5 — 1.0's `deployment/qanvast` Qanvast Ops › Credits and Reviews & Rankings, the S41b sweep's M-04) The frame both tabs
 * share: Qanvast Ops' own header and tab strip (the Leads, Studios and Hangouts pages'), then the tab's views as the house Chips in the title's
 * place — each view its own address (1.0's: …/credits/transactions · …/credits/contracts · …/reviews/feedback; Ranking was a tab inside
 * Reviews) — and the view's tools at the right. Who may not see the studio's Qanvast account (1.0: the Owner only) meets the tab's gate in the
 * body, the strip still there; a Qanvast that doesn't answer is said, with Try again; the stand-in says it is one under the view.
 * (the calm UI build 2026-10-27, 2-10 · T-10) the views are the house Tabs at the second level (a Hangout's page's), chips only filter.
 * (the restore 2026-10-31, R-87) the stand-in's line is back under the view, in words — the calm build had made it a Demo chip's tooltip, which
 * a finger never opened. (REG-4868, his call 2 on c02-r73 — the pending calls build 2026-11-03) the foot sentence is the house Demo chip in the
 * view's bar again, word for word: the house tooltip answers a tap since the restore's touch fix (RS1). A connected Qanvast drops the chip.
 */
/** (the phone pass 2026-11-29 — B11, REG-7273) On a phone a tab's three views (Overview · Transactions · Contracts, Reviews · Ranking · Feedback)
    are the house "View: X ▾" pill — the standing rule for three or more views held upright (a project's views' words: "View: Reviews · 2 more") —
    rather than a second tab strip under Qanvast Ops' own; each row goes to its view's address, as the tab did. */
function ViewPill({ views, view, label }: { views: readonly { value: string; label: string; href: string }[]; view: string; label: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const current = views.find((v) => v.value === view) ?? views[0]
  const others = views.length - 1
  if (!current) return null
  return (
    <span ref={anchor} className={styles.viewPill} data-testid="qanvast-account-view-pill">
      {/* (the phone pass's call q19, Vicky 2026-12-01 — REG-7817) a phone's pill says the view alone, "Reviews · 2 more" (it shows on a phone only) */}
      <ScopePill label={others ? `${current.label} · ${others} more` : current.label} open={open} onClick={() => setOpen((o) => !o)} />
      <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="left" width={MENU_WIDTH.standard} role="menu" sheetTitle={label}>
        {views.map((v) => (
          <DropdownItem key={v.value} role="menuitemradio" checked={v.value === current.value} testId={`qanvast-account-view-${v.value}`}
                        onSelect={() => { setOpen(false); if (v.value !== current.value) router.push(v.href) }}>{v.label}</DropdownItem>
        ))}
      </PortalMenu>
    </span>
  )
}

export function AccountFrame({ tab, views, view, tools, actions, ghost, state, children, testId }: {
  tab: 'credits' | 'reviews'
  views: readonly { value: string; label: string; href: string }[]
  view: string
  /** the view's own tools, at the bar's right */
  tools?: ReactNode
  /** the header's actions (Reviews' Request reviews) */
  actions?: ReactNode
  ghost: ReactNode
  state: { gate: true } | { gate: false; error?: string; standIn: boolean; /** Qanvast answered 401 (1.0: sign in again) */ expired?: boolean }
  children?: ReactNode
  testId: string
}) {
  const router = useRouter()
  const path = usePathname()
  const phone = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the View pill is a ≤767 layout; held sideways the views' strip has the width
  const pillViews = phone && views.length >= 3   // (REG-7273) three or more views on a phone: the View pill
  const viewHref = views.find((v) => v.value === view)?.href ?? views[0]?.href ?? ''
  const standIn = !state.gate && state.standIn
  const tabHref = tab === 'credits' ? QANVAST_CREDITS_HREF : QANVAST_REVIEWS_HREF   // (the sales demo 2026-12-01, A1-12) by address — the strip may not carry Studios
  const gate = state.gate ? GATE_WORDS[tab] : null
  const error = !state.gate ? state.error ?? null : null
  const expired = !state.gate && !!state.expired
  return (
    <PageReveal skeleton={ghost}>
      <div className={pageStyles.body} style={{ position: 'relative' }} data-testid={testId} data-view={view}>
        <PageHeader title="Qanvast Ops" scrollShadow={false} actions={gate || error ? undefined : actions} />
        <div className={leadsStyles.tabsHost}>
          <Tabs items={QANVAST_TAB_ITEMS} activeHref={tabHref} aria-label="Qanvast Ops sections" className={leadsStyles.stickyTabs} />
        </div>
        <div className={pageStyles.content}>
          {gate ? (
            <EmptyState icon="lock" tone="plain" testId="qanvast-account-gate" title={gate.title} help={gate.help} kb={false}
                        primary={{ label: 'Open Qanvast leads', onPress: () => router.push(QANVAST_LEADS_HREF), testId: 'qanvast-account-gate-leads' }} />
          ) : expired ? (
            /* 1.0's 401 → its login page with "Your Qanvast session expired"; here the one press, S30's sign-in with the reason and the way back */
            <EmptyState icon="lock" tone="plain" testId="qanvast-account-expired" title={SIGN_IN_NOTICE.qanvast.title} help={SIGN_IN_NOTICE.qanvast.line ?? ''} kb={false}
                        primary={{ label: 'Sign in again', onPress: () => router.push(signInHref({ reason: 'qanvast', next: path })), testId: 'qanvast-account-sign-in' }} />
          ) : error ? (
            <EmptyState icon="error" tone="plain" testId="qanvast-account-error" title={error} kb={false}
                        help="The studio’s credits and reviews are Qanvast’s — this page reads them from Qanvast each time it opens."
                        primary={{ label: 'Try again', onPress: () => router.refresh(), testId: 'qanvast-account-retry' }} />
          ) : (
            <>
              {/* (the phone pass 2026-11-29 — B11, REG-7273; standard rule 1) ≥768 the row is `display: contents` — the views' strip and the bar stand
                  as they did. On a phone ONE row: the View pill, then the view's tools and the Demo chip at its end (the chip stood alone on a row) */}
              <div className={styles.viewRow}>
              {pillViews ? <ViewPill views={views} view={view} label={tab === 'credits' ? 'Lead credits' : 'Reviews'} /> : (
              <div className={styles.viewTabsWrap} data-testid="qanvast-account-views">
                <Tabs items={views.map((v) => ({ label: v.label, href: v.href }))} activeHref={viewHref} aria-label={`${tab === 'credits' ? 'Lead credits' : 'Reviews'} views`} className={styles.viewTabs} />
              </div>
              )}
              {tools || standIn ? (
                <div className={styles.bar} data-testid="qanvast-account-bar">
                  <div className={styles.views} />
                  <div className={styles.tools}>
                    {tools}
                    {standIn ? <DemoNote text={SIMULATED_WORDS.qanvastAccount} testId="qanvast-account-sample" /> : null}   {/* (REG-4868) the house Demo chip, as Integrations' */}
                  </div>
                </div>
              ) : null}
              </div>
              {children}
            </>
          )}
        </div>
      </div>
    </PageReveal>
  )
}
