'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Dropdown, DropdownItem } from '@/components/leads/dropdown'   // (One Settings 2026-11-27 — C12) Finance's ⋮
import { leaveThen } from '@/components/company/leave-guard'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { CompanyShell } from '@/components/company/company-shell'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import { withFrom } from '@/lib/nav'
import { financeTabsFor } from '@/lib/finance/sections'
import { FinanceGhost } from './finance-ghost'

/**
 * (simplify S-10 · S-11, his "build everything" 2026-10-09) Finance's frame, once for its five tabs: Company's L1 header with the door to the
 * numbers (*Reports ›*, Owners and Admins — Reports is the one home for numbers, REG-1361, so Finance repeats none: F1 §6.3 ①), and the strip —
 * To do · Money out · Vendors · Commission · Xero (a member's: To do · Money out · Vendors · My commission) — To do carrying what waits on you
 * (S-04's count rule). The page's own ghost rides with it (REG-708).
 * (the consistency round 2026-11-25 — A4-08 · A4-27, REG-6372 · 6373) The header is every place's: a tab's "+ New ▾" (`create`) is the page's one
 * filled button, at the header's start, and the door to the numbers is the Leads and Projects listings' Reports — the outlined button with the
 * chart (its square on a phone) — where it was the text link "Reports ›". The address, its gate and `finance-reports-door` are kept.
 */
export function FinanceFrame({ tab, runs, todoCount, asks, create, children }: { tab: string; runs: boolean; todoCount: number
  /** (S43D, F2-01) Commission: whether the page opens with its asks band — the reveal's ghost draws it then */
  asks?: boolean
  /** (REG-6372) the tab's create — "+ New ▾" filled, in the header before Reports (To do's) */
  create?: ReactNode
  children: ReactNode }) {
  const router = useRouter()
  const phone = useMediaQuery(MOBILE)
  const tabs = financeTabsFor(runs).map((t) => ({ label: t.label, href: t.href, count: t.key === 'todo' && todoCount > 0 ? todoCount : undefined }))
  const openReports = () => router.push(withFrom('/company/reports/finance', `${window.location.pathname}${window.location.search}`))
  const reports = runs ? (phone
    ? <Tooltip label="Reports"><IconButton icon="bar_chart_4_bars" label="Reports" onClick={openReports} data-testid="finance-reports-door" /></Tooltip>
    : <Button variant="secondary" appearance="outlined" iconStart={<Icon name="bar_chart_4_bars" size={20} />} onPress={openReports} data-testid="finance-reports-door">Reports</Button>) : null
  /* (One Settings 2026-11-27 — Vicky's mark C12, "as recommended") Finance is a place of its own: its ⋮, after Reports, opens the rules it runs
     by — Settings' Finance rules — with the way back to this tab (`?from=`). For whoever reads them as Finance's: the Owners and Admins who change
     them, and Accounting, who read them (their Settings is that one module, read only). *(invented copy: "Finance settings")* */
  const [more, setMore] = useState(false)
  const here = () => `${window.location.pathname}${window.location.search}`
  const kebab = runs ? (
    <div style={{ position: 'relative' }}>
      <Tooltip label="More options" disabled={more}><IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={more} onClick={() => setMore((o) => !o)} data-testid="finance-kebab" /></Tooltip>
      <Dropdown open={more} onClose={() => setMore(false)} align="right" sheetTitle="Finance">
        <DropdownItem testId="finance-settings-door" onSelect={() => { setMore(false); const from = here(); leaveThen(() => router.push(withFrom('/settings?section=finance', from))) }}>Finance settings</DropdownItem>
      </Dropdown>
    </div>
  ) : null
  const actions = create || reports || kebab ? <>{create}{reports}{kebab}</> : null
  return (
    <CompanyShell title="Finance" tabs={tabs} crumb="Finance" row={null} actions={actions} skeleton={<FinanceGhost tab={tab} runs={runs} asks={asks} create={!!create} />}>
      {children}
    </CompanyShell>
  )
}
