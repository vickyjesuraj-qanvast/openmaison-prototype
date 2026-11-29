'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { PageReveal } from '@/components/shell/page-reveal'
import { PageHeader } from '@/components/shell/page-header'
import { PageHeaderL2 } from '@/components/shell/page-header-l2'
import { fromLabel, withFrom } from '@/lib/nav'
import { Tabs } from '@/components/om/tabs'
import { TEMPLATE_KINDS, SETTINGS_ROWS, companySectionOf, settingsGroupsFor, settingsRowOf, type SettingsRow } from '@/lib/company/sections'
import { settingsHref } from '@/lib/settings/modules'
import { SETTINGS_LIST, rememberSettingsRow } from '@/lib/settings/door'   // (One Settings 2026-11-27 — C3) the door's contract
import { useSignedInRole } from '@/components/shell/access-gate'
import { SettingsList, usePhoneModel } from './settings-list'
import pageStyles from '@/app/leads/leads.module.css'
import styles from './company-shell.module.css'

/**
 * A Company section page (REG-484; owner 2026-09-18: "should the side nav panel be a tab on the page? So it is consistent
 * … like leads details?" — yes): the L1 page header (there is no Company page to go back to, so no L2 arrow — the Qanvast
 * Ops frame), then the section's own **tab strip** where it has peers (Templates: Quotes · Contracts · Tasks · T&Cs & Notes · Payments — every kind live, REG-538), then the panel at
 * full width. Profile has no peers and no strip. The rail's Company panel is the way between sections.
 *
 * (One Settings 2026-11-27 — Vicky's marks C1 · C3 · C8 · C11, "as recommended"; changes REG-484 · REG-498 · REG-645) **Company and Settings are
 * one place, Settings.** On a page that is a row of Settings' list (lib/company/sections.ts `settingsRowOf` — Company's pages and Settings'
 * modules) the frame draws the list on the left — "Settings", its search, the groups, this row marked — and the row on the right: its own header
 * (the row's name), its own tabs, its content. Every address is the one it was. A phone (and a phone held sideways) keeps the list as a page of
 * its own: a row is its own screen with the L2 header and Back to the list ("Settings"), unless it was opened from somewhere (`?from=`), which
 * keeps the L2 header with Back there, as before (REG-1361) — on a desk the list still shows beside it. A page that is no row (Finance, Reports,
 * the Compliance Navigator, Your profile, a member's public card) draws as before, with no list. A member whose list is one row (Accounting's
 * Finance rules) gets no list either, as today's forced module drew no strip. Each row remembers itself as it opens, for Settings' door
 * (lib/settings/door.ts).
 */
export function CompanyShell({ title, tabs, actions, phoneActions, after, from, activeHref, crumb = 'Settings', origin: originName, backLabel, skeleton, onSoon, row: rowKey, reveal = true, children }: {
  title: string
  /** The section's peers as routed tabs; omit for a section with none (Profile). A tab marked `soon` is inert (`onSoon`). */
  tabs?: { label: string; href: string; soon?: boolean; /** (simplify S-10) what waits on you there — Finance's To do — the house Tabs' count */ count?: number }[]
  actions?: ReactNode
  /** (the phone pass 2026-11-29 — REG-7398, additive) what a phone's header holds in place of `actions`, on the title's line (← · title · these):
      a page whose labelled buttons would stack under its title gives its state and its ⋮ here. Omitted = `actions` everywhere, as before. */
  phoneActions?: ReactNode
  /** (Members calm 2026-11-22 — additive) what stands beside the title: an ⓘ about the page (PageHeader's `after`; the L2 header's title line) */
  after?: ReactNode
  /** (REG-538) Where the page was opened from — an editor's Manage Templates: the L2 header with Back, and the tabs keep it. */
  from?: string
  /** (REG-645) The selected tab when it is not the path alone — Settings' modules live in `?section=`. */
  activeHref?: string
  /** (REG-645) What the L2 crumb calls this frame — Settings (One Settings 2026-11-27: Company's pages are Settings' rows), Finance on Finance's.
      (pending modules S01) '' for a page of no frame — Your profile, Reports: the crumb is then the place it was opened from alone ("Members /
      Your profile", as a lead's "Leads / Farah Ahmad"). */
  crumb?: string
  /** (REG-1361) What the L2 crumb calls the page it was opened from when its section's word is not enough — a lead's name. */
  origin?: string
  /** (REG-1361) What Back says. Default "Back to {origin}" — the place Back goes, never the two crumbs joined ("Back to Leads / Company"). */
  backLabel?: string
  /** (REG-708) The page's own ghost — the one its route's loading.tsx draws (components/company/company-ghosts.tsx), so the hand-over is invisible. */
  skeleton: ReactNode
  /** (One Settings landing 2026-11-28, pm2-s31) false: the page wraps the frame in its own PageReveal — Settings' view, whose phone-first first
      render is the list page, keeps ONE reveal (and its held ghost) across the swap to this frame on a desk */
  reveal?: boolean
  onSoon?: () => void
  /** (One Settings) the row of Settings' list this page is, when its address alone doesn't say (Settings' modules: the one the page opens, which a
      role's forced module decides); `null` for a page that is no row. Default: the address's row (`settingsRowOf`). */
  row?: string | null
  children: ReactNode
}) {
  const pathname = usePathname()
  const role = useSignedInRole()
  const phone = usePhoneModel()
  const row: SettingsRow | null = rowKey === undefined ? settingsRowOf(pathname) : rowKey ? SETTINGS_ROWS.find((r) => r.key === rowKey) ?? null : null
  /* the list shows where this member's list holds this row and more than it (Accounting's one row draws none) */
  const mine = settingsGroupsFor(role).flatMap((g) => g.rows)
  const framed = !!row && mine.length > 1 && mine.some((r) => r.key === row.key)
  /* (C3) the row remembers itself for Settings' door — a module by its `section`, a Company row by its address (its tab included) */
  const remembered = row ? (row.module ? settingsHref(row.module) : pathname) : null
  useEffect(() => { if (remembered) rememberSettingsRow(remembered) }, [remembered])
  /* (REG-7398) a phone's header takes the page's phone line when it gives one */
  const phoneLine = phone && phoneActions !== undefined
  const items = from && tabs ? tabs.map((t) => (t.soon ? t : { ...t, href: withFrom(t.href, from) })) : tabs
  /* (REG-1361, bug fix) the tabs carry `from`, so the page's own tab is matched with it too — opened from somewhere, a tab was never marked */
  const active = from ? withFrom(activeHref ?? pathname, from) : activeHref ?? pathname
  const origin = from ? originName ?? originOf(from, crumb) : null
  const header = from ? (
    <PageHeaderL2 backHref={from} backLabel={backLabel ?? `Back to ${origin}`} crumbs={crumb ? [{ label: origin!, href: from }, { label: crumb }] : [{ label: origin!, href: from }]} title={title} chips={after} actions={phoneLine ? undefined : actions} titleActions={phoneLine ? phoneActions : undefined} scrollShadow={!tabs} />
  ) : framed && phone ? (
    /* (C3) a phone: the row is a screen of its own, Back to Settings' list */
    <PageHeaderL2 backHref={SETTINGS_LIST} backLabel="Back to Settings" crumbs={[{ label: 'Settings', href: SETTINGS_LIST }]} title={title} chips={after} actions={phoneLine ? undefined : actions} titleActions={phoneLine ? phoneActions : undefined} scrollShadow={!tabs} />
  ) : (
    <PageHeader title={title} after={after} actions={actions} scrollShadow={!tabs} />
  )
  const strip = items ? <Tabs items={items} activeHref={active} aria-label={`${title} sections`} className={styles.stickyTabs} onSoon={onSoon} /> : null
  const frame = (
    <>
      {framed && row ? (
        <div className={`${pageStyles.body} ${styles.framed}`} style={{ position: 'relative' }} data-settings-row={row.key}>
          <SettingsList current={row.key} />
          <div className={styles.main}>
            {header}
            {strip}
            <div className={pageStyles.content}>{children}</div>
          </div>
        </div>
      ) : (
        <div className={pageStyles.body} style={{ position: 'relative' }}>
          {header}
          {strip}
          <div className={pageStyles.content}>{children}</div>
        </div>
      )}
    </>
  )
  return reveal ? <PageReveal skeleton={skeleton}>{frame}</PageReveal> : frame
}

/** (REG-721, owner 2026-09-28: "why it's twice company / company?") The crumb's first word names where Back goes. Opened from
    another page of the same frame — Plan & billing's Edit in Profile — the frame's word would repeat itself, so that page is
    named instead: "Plan & AI credits / Settings", (One Settings) "Quote rules / Settings" — the row as Settings' list names it. */
function originOf(from: string, frame: string): string {
  const section = fromLabel(from)
  if (section !== frame) return section ?? 'Back'
  if (frame === 'Settings') return settingsRowOf(from)?.label ?? companySectionOf(from) ?? section
  return section
}

/** The Templates section's tabs — every kind, built or not (the unbuilt ones land on a page that says so). */
export const templateTabs = () => TEMPLATE_KINDS.map((k) => ({ label: k.label, href: k.href }))
