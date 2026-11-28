'use client'

import { openNotifications } from '@/components/shell/notifications-panel'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from '@/components/om/icon'
import { ToolsPopover, onToolsPage, recordHome } from './tools-popover'
import { readFrom } from '@/lib/nav'
import { BadgeMark, SOON, badgeHref, badgeLabel, badgeLook, railItemOpens } from './app-rail'   // (pending modules S46C · H2) the rail's badge rule, one for both — (the calm UI build 2026-10-27) its looks too
import { homeOfRole, isAccounting, isMarketing } from '@/lib/settings/roles'
import { Tooltip } from '@/components/om/tooltip'
import { ViewAsPopover } from './view-as-popover'
import { DEMO_CHROME, type StudioChrome } from '@/lib/studios/model'   // (pending modules S31)
import { Avatar } from '@/components/om/avatar'
import type { SessionMember } from '@/lib/db/session'
import type { CreditsChrome } from '@/lib/credits/chrome'
import { CreditsSheet, MoreCredits } from './rail-credits'
import { IconButton } from '@/components/om/icon-button'
import { useComingSoon } from '@/components/om/snackbar'
import { useDialogFocus, useEscapeLayer } from '@/components/om/surface'
import { useScrollLock } from '@/components/om/use-scroll-lock'
import { openGlobalSearch } from './global-search'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import { duration, ease } from '@/lib/motion'
import { badgeCount } from '@/lib/format'   // (pending modules S16) 99+, as 1.0's dock
import { openMaisonAi, useFabHidden, useFabMounted } from '@/lib/maison-ai'   // (Projects on the move 2026-11-02, P-01)
import { PLACES, currentMenu, dotOn, footPlaces, isPlaceKey, menuRows, phoneDock, placeOfPath, placeShows, settingsInStudioMenu, studioMenuPlaces, wordsFor, type MenuState, type Place } from '@/lib/menu/model'   // (the menu, 2026-11-19 — REG-5460…) · (the menu default, 2026-11-23) `phoneDock`
import { opensPath } from '@/lib/settings/roles'
import { StudioMarkTile } from '@/components/portal/studio-mark-tile'   // (the consistency round 2026-11-25 — REG-6397) which studio you're in
import { SETTINGS_LIST, isSettingsRow } from '@/lib/settings/door'   // (One Settings 2026-11-27, C3) on a phone Settings opens its list
import styles from './mobile-nav.module.css'

/** The dock's five (1082:24937). Only Leads is a destination; More opens the mocked sheet (REG-298 / REG-300). */
const DOCK = [
  { icon: 'dashboard', label: 'Dashboard', href: '/dashboard' },   /* (pending modules S22) live — 1.0's dock › Home */
  { icon: 'people_alt', label: 'Leads', href: '/leads' },
  { icon: 'apps', label: 'Apps' },   // (the menu default, 2026-11-23) Apps — this mock's dock is drawn again on OpenMaison's order by `phoneDock` (lib/menu/model.ts PHONE_DOCK)
  { icon: 'business_center', label: 'Projects', href: '/projects' },   /* (REG-919, Projects round 1) a destination now */
] as const
/** The More sheet's rows (1082:24995): the rail's remaining destinations, in the mock's order and groups. */
const MORE_TOP = [
  { icon: 'task_alt', get label() { return PLACES.todo.label }, href: '/tasks' },   /* (REG-466) the dock keeps the mock's five; Tasks leads the sheet · (the menu, 2026-11-19) "To-do" */
  { icon: 'handyman', label: 'Issues', href: '/tickets' },   /* (S46 — REG-2524) after Tasks, as on the rail (1.0's More › Pages had Escalations there) — (the calm UI build 2026-10-27, 1-10) "Issues" on screen */
  { icon: 'storefront', label: 'Marketplace', href: '/marketplace' },   /* (pending modules S24) live — 1.0's More › Marketplace */
  /* (REG-1360) Finance was a Company section — More › Company › Finance · (One Settings 2026-11-27 — C2 · C3 · C15) Company's row is Settings,
     opening its list; Finance and Reports are the books' own dock's */
  { icon: 'settings', label: 'Settings', href: SETTINGS_LIST, key: 'company' },
  { icon: 'account_balance', label: 'Qanvast Ops', href: '/qanvast-ops' },
] as const
type NavRow = { icon: string; label: string; href?: string; /** (the menu) the rail's badge key, when it isn't the href — (One Settings 2026-11-27) null: no dot (the studio turned it off) */ badgeKey?: string | null
  /** (the menu default, 2026-11-23) the place it is — Apps is found by its key, its name is "Apps" now */ key?: string }
/** (parity map, PR-022 · FR-040) Accounting's dock: their work — Finance (where they land), Finance's reports and their tasks — then More
    (Company, Settings, View as). The studio's own dock is the mock's five. *(invented: the dock's three for a bookkeeper)* */
const ACCOUNTING_DOCK: readonly NavRow[] = [
  { icon: 'dashboard', label: 'Dashboard', href: '/dashboard' },   /* (pending modules S22) theirs too — the books' Dashboard, first as the studio's dock has it */
  { icon: 'finance', label: 'Finance', href: '/company/finance' },
  { icon: 'analytics', label: 'Reports', href: '/company/reports/finance' },
  { icon: 'task_alt', get label() { return PLACES.todo.label }, href: '/tasks' },   // (the menu, 2026-11-19) "To-do" · (Call it…) the studio's word
]
/** (S44O — call C6) Marketing's dock: their work — the Dashboard, the Leads (where it is), the lead report and their tasks — then More (Company ›
    Integrations, Settings, View as). *(invented: the dock's four for the lead desk)* */
const MARKETING_DOCK: readonly NavRow[] = [
  { icon: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  { icon: 'people_alt', label: 'Leads', href: '/leads' },
  { icon: 'analytics', label: 'Reports', href: '/company/reports/leads' },
  { icon: 'task_alt', get label() { return PLACES.todo.label }, href: '/tasks' },   // (the menu, 2026-11-19) "To-do" · (Call it…) the studio's word
]

/**
 * Mobile chrome — the mocked mobile shell (1082:23305 "Lead Listing", REG-298; earlier system REG-269). At ≤767:
 *   · a 60px top bar (1082:23389): the lockup left; search · chat · notifications (24 Light) and the 36px avatar right.
 *     Search hands focus to the page's search box as the rail tile does; chat, notifications and the avatar are
 *     "coming soon", as their rail tiles are.
 *   · a fixed 70px bottom dock (1082:24937): Dashboard · Leads · Tools · Projects · More — 64×50 columns, the 36px
 *     icon box tinted primary/variant with the filled glyph on the active route, subtitle/xs labels.
 *   · More opens the mocked bottom sheet (1082:24995, REG-300): a 56px "More" head with its close, then the rail's
 *     remaining destinations as One Line rows — Marketplace · Company · Qanvast Ops, a rule, Settings. It slides up on
 *     the modal timing; the scrim, Esc and the close dismiss it.
 * Nothing here renders ≥768 (CSS) so tablet and desktop are untouched. The sheet keeps the dialog contract
 * (REG-286: focus in, Tab cycles, focus back on close), the scroll lock (REG-287) and the Esc layer.
 */
export function MobileChrome({ team = [], credits = null, badges, studio = DEMO_CHROME, menu = null }: { team?: SessionMember[]; credits?: CreditsChrome | null
  /** (the menu, 2026-11-19 — REG-5460…) the studio's menu: the dock is its first four places, More the rest and Tools */
  menu?: MenuState | null
  /** (UX audit V3) The rail's counts (`railBadges`): the bell's unread, the Tasks overdue, Company's waiting asks — a phone shows them too. */
  badges?: Record<string, number>
  /** (pending modules S31) the studio this prototype has open — who it is in its base state, and the Studios group of the You sheet */
  studio?: StudioChrome } = {}) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const comingSoon = useComingSoon()
  const [toolsOpen, setToolsOpen] = useState(false)   // (REG-422) Tools › the tile sheet
  const [viewAsOpen, setViewAsOpen] = useState(false)   // (REG-667) More › View as — Demo Studio's menu as a bottom sheet
  const [youOpen, setYouOpen] = useState(false)   // (pending modules S01) the top bar's avatar — you, Your profile, View as
  const [creditsOpen, setCreditsOpen] = useState(false)   // (REG-701, Q-39) More › the credits card as a sheet
  const viewer = team.find((m) => m.isYou) ?? null
  const role = viewer?.role ?? null
  const desk = isMarketing(role)   // (S44O — call C6) as Marketing's: the leads' work only
  const books = isAccounting(role) || desk   // (parity map, PR-022) Accounting's phone shows their work only
  /* (the menu, 2026-11-19 — REG-5460…) a studio role's phone follows the studio's menu: the dock is its first four places (Leads · Quotes · Projects
     · To-do by default — it was Dashboard · Leads · Tools · Projects, DOCK), More the rest in the menu's order and then Tools; Accounting and
     Marketing keep their own docks (their work), less any place the studio turned off */
  const state = menu ?? currentMenu()
  const opensPlace = (pl: Place) => railItemOpens(role, { label: pl.label, href: pl.href, door: pl.door })   // (One Settings 2026-11-27) Settings' door, as Company's panel
  /* Messages keeps the phone's top bar wherever the studio puts it on the menu — never a second door in the dock or More */
  const topShown = menuRows(state, role, opensPlace).flatMap((r) => (r.kind === 'place' ? [r.place] : []))
  const menuPlaces = topShown.filter((pl) => pl.key !== 'messages')
  const footShown = footPlaces(state, role, opensPlace)
  /* (the menu default, 2026-11-23 — REG-6121) Apps wears the approvals waiting on you while Quotes isn't on your menu — the rail's dot, on the dock
     and in More alike (the old dock's Tools wore none) */
  const quotesShown = menuPlaces.some((pl) => pl.key === 'quotes')
  /* (One Settings 2026-11-27 — C3) the menu's Settings opens its list on a phone; a dot the studio turned off draws nothing here either, as on the
     rail (a bug fix: More drew it) */
  const rowOf = (pl: Place): NavRow => ({ icon: pl.icon, label: pl.label, href: pl.door ? SETTINGS_LIST : pl.href, badgeKey: !dotOn(state, pl.key) ? null : pl.key === 'tools' ? (quotesShown ? null : 'tools') : pl.badge ?? null, key: pl.key })
  /* (the menu default, 2026-11-23 — REG-6115) on OpenMaison's order the dock is the mock's again — Dashboard · Leads · Apps · Projects, as before
     the menu round; a studio that orders its own menu gets its first four pages (`phoneDock`). Apps' tile panel still opens as its sheet. */
  const appsShown = footShown.filter((pl) => pl.key === 'tools')
  const studioDock = phoneDock(state, [...menuPlaces, ...appsShown], homeOfRole(role, state)).map(rowOf)   // (REG-6396) the role's home on the dock
  const studioMore = [...menuPlaces.filter((pl) => !studioDock.some((d) => d.key === pl.key)).map(rowOf), ...appsShown.filter((pl) => !studioDock.some((d) => d.key === pl.key)).map(rowOf)]
  const messagesShown = books ? false : desk ? true : [...topShown, ...footShown].some((pl) => pl.key === 'messages')
  void DOCK
  /* (the consistency round 2026-11-25 — REG-6396, A2-14) Marketing's and Accounting's docks keep their places — the ones the member opens — in the
     studio's menu order with their home first (Urban Home's Marketing landed on Leads under a dock that began with the Dashboard) */
  const slots = [...state.config.top, ...state.config.foot].filter(isPlaceKey)
  const slotOf = (href?: string) => { const k = href ? placeOfPath(href) ?? (href.startsWith('/company') ? 'finance' : null) : null; const i = k ? slots.indexOf(k) : -1; return i < 0 ? slots.length : i }   // (One Settings) Finance and Reports have their own places; a commission's page sits by Finance
  const fixedDock = (rows: readonly NavRow[]): NavRow[] => {
    const home = homeOfRole(role, state)
    return rows.filter((r) => !r.href || opensPath(role, r.href)).map((r, i) => ({ r, i, k: r.href === home ? -1 : slotOf(r.href) })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.r)
  }
  const dock: readonly NavRow[] = desk ? fixedDock(MARKETING_DOCK) : books ? fixedDock(ACCOUNTING_DOCK) : studioDock
  /* (REG-7084, Vicky 2026-11-27) a studio that keeps Marketplace and Company in the studio menu (`menu.studio_menu` — every studio since REG-7194): they leave More (the studio's
     roles lose them through `menuRows`, Accounting's and Marketing's fixed list here) for the You sheet — (One Settings 2026-11-27, C14) Marketplace
     above its one Settings row, which wears what waits there; the avatar wears Settings' dot while it counts (More no longer does) */
  /* (the studio menu 2026-11-28 — REG-7194) every studio keeps Marketplace, Reports and Settings in the studio menu now; a place a bookkeeper's or
     the lead desk's own dock already holds (Reports, C15) stays only on that dock — one door, not two */
  const studioPlaces = studioMenuPlaces(state, role, opensPlace).filter((p) => !(books && dock.some((d) => d.href && placeOfPath(d.href) === p.key)))
  const settingsHeld = settingsInStudioMenu(state)
  const settingsShown = settingsHeld && placeShows(state, 'company', role) && dotOn(state, 'company')
  const moreTop: readonly NavRow[] = !books ? studioMore : (MORE_TOP as readonly NavRow[]).filter((it) => railItemOpens(role, it.key === 'company' ? { ...it, door: 'settings' } : it) && !(books && dock.some((d) => d.href === it.href)) && !studioPlaces.some((p) => p.label === it.label) && !(it.key === 'company' && settingsHeld))
  const pathname = usePathname()
  /* (Projects on the move 2026-11-02, P-01 — row 628) while the member has hidden the Maison AI button for the session, More carries Maison AI
     (after Settings) — the page's own sheet, as the button's press opens it. Only where there is a button to stand in for (the Dashboard docks
     Maison AI at its foot). */
  const fabGone = useFabHidden(), fabHere = useFabMounted()
  const fabHidden = fabGone && fabHere
  /* (REG-287) The sheet only exists ≤767 — leaving mobile closes it (render-phase adjust on the house hook). */
  const mobile = useMediaQuery(MOBILE)
  if (open && !mobile) setOpen(false)

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const home = recordHome(pathname, readFrom(useSearchParams().get('from')))   // (S42 audit C-24) a meeting opened from its lead lights Leads
  /* (UX audit V3) what each row inside More counts, and whether More wears its dot */
  const unread = badges?.notifications ?? 0
  /* (the calm UI build 2026-10-27 — the audit's 1-04) the rail's looks: a row's mark is the rail item's (`BADGE_LOOK`) — (Vicky 2026-10-29: brought
     back) Tasks, Issues and Company each a red dot while it counts, the number in the row's name */
  const keyOf = (label: string) => (label === PLACES.todo.label ? '/tasks' : label === PLACES.issues.label ? '/tickets' : label === 'Contractors' ? 'contractors' : '')   // (the menu) To-do · Contractors · (Call it…, REG-5469) by the studio's word — the books' fixed rows
  const countOf = (label: string) => { const k = keyOf(label); return k ? badges?.[k] ?? 0 : 0 }
  /** (One Settings 2026-11-27) what a More row counts: the place's own badge (`rowOf`), else — the books' fixed rows — by its name */
  const rowCount = (it: NavRow): number => (it.badgeKey === null ? 0 : it.badgeKey ? badges?.[it.badgeKey] ?? 0 : countOf(it.label))
  /* (One Settings 2026-11-27 — C2) More's dot counts what More holds — its rows' own counts (Finance's and Settings' among them now); what rides
     the dock or the avatar is counted there. (REG-7084) The menu's Settings' count rides the avatar when the studio keeps it in the studio menu. */
  const settingsWaits = settingsShown ? badges?.['/company'] ?? 0 : 0
  const moreCounted = moreTop.filter((r) => rowCount(r) > 0)
  const moreHas = moreCounted.length > 0
  /** (REG-6121) Apps' name while it counts — the rail's words */
  const appsWaiting = (n: number) => `${PLACES.tools.label} (${n} ${n === 1 ? `${wordsFor('quotes').one} is` : `${wordsFor('quotes').many} are`} waiting for your approval)`
  /* the rail's own words for each count: "3 overdue" · "2 waiting" · (§2) "4 approvals" */
  const approvalWords = (n: number) => `${n} ${n === 1 ? 'approval' : 'approvals'}`
  const countWords = (it: NavRow, n: number) => (it.key === 'todo' || it.label === PLACES.todo.label ? `${n} overdue` : it.key === 'company' || it.key === 'finance' ? approvalWords(n) : `${n} waiting`)   // (REG-6395; Overdue again 2026-11-25, REG-6511) "overdue" · (One Settings) Settings' and Finance's approvals
  /** One Line row (1082:25102): glyph 20 secondary · body/m label. Destinations navigate and close; the rest are coming soon. */
  const moreItem = (it: NavRow) => {
    const n = rowCount(it)
    const inner = (
      <>
        <span className={styles.sheetIcon}><Icon name={it.icon} size={20} /></span>
        <span className={styles.sheetLabel}>{it.label}</span>
        {/* (UX audit V3) the rail's count, on the row */}
        {n > 0 ? (badgeLook(it.badgeKey ?? keyOf(it.label)) === 'count' ? <span className={styles.rowCount} data-badge="count" aria-hidden>{badgeCount(n)}</span> : <span className={`${styles.rowCount} ${styles.rowDot}`} data-badge="dot" aria-hidden />) : null}
        {/* (UX audit V6) a dead end wears the Company panel's "Soon" tag */}
        {!it.href && it.key !== 'tools' ? <span className={styles.soon} aria-hidden>Soon</span> : null}
      </>
    )
    const label = n > 0 ? (it.key === 'tools' ? appsWaiting(n) : `${it.label} (${countWords(it, n)})`) : !it.href && it.key !== 'tools' ? `${it.label}${SOON}` : undefined
    /* (One Settings 2026-11-27, C3) Settings is marked on any row of its list */
    const here = it.key === 'company' ? isSettingsRow(pathname) : !!it.href && active(it.href)
    return it.href ? (
      /* (pending modules S46C · H2) a counted row lands where the rail's item does — Tasks' overdue opens My Tasks with Overdue on (UX audit T5) */
      <Link key={it.label} href={badgeHref(it.href, n)} className={styles.sheetItem} aria-current={here ? 'page' : undefined} aria-label={label} onClick={close} data-place={it.key}>
        {inner}
      </Link>
    ) : it.key === 'tools' ? (
      /* (the menu, 2026-11-19) Tools left the dock for More — its sheet, as the dock's button opened it (REG-422) — (the menu default) Apps, on a menu
         ordered by the studio */
      <button key={it.label} type="button" className={styles.sheetItem} aria-haspopup="menu" onClick={() => { close(); setToolsOpen(true) }}>{inner}</button>
    ) : (
      <button key={it.label} type="button" className={styles.sheetItem} aria-label={label} onClick={() => { close(); comingSoon() }}>{inner}</button>
    )
  }

  return (
    <>
      <header className={styles.bar}>
        {/* (the menu, 2026-11-19 — REG-5479, Vicky: "clicking on the logo should take to the landing page") */}
        <Link href={homeOfRole(role)} className={styles.lockup} aria-label="OpenMaison — your home page" data-testid="phone-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.logo} src="/figma-assets/logo.svg" alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.wordmark} src="/figma-assets/logo-wordmark.svg" alt="" />
        </Link>
        <div className={styles.barActions}>
          <button type="button" className={styles.barIcon} aria-label="Search" onClick={openGlobalSearch}>   {/* (REG-709) the studio-wide search, as a sheet */}
            <Icon name="search" size={24} weight={300} />
          </button>
          {/* (gaps build H, H-Q11) the studio's conversations with its clients — the rail's Messages, live (one-home N-08: one word, "Messages") ·
              (parity map, PR-022) never a bookkeeper's */}
          {!messagesShown ? null : <Link href="/chat" className={styles.barIcon} aria-label={badges?.['/chat'] ? `Chat (${badges['/chat']} unread)` : 'Chat'}>
            <Icon name="chat" size={24} weight={300} />
            {badges?.['/chat'] ? <span className={`${styles.barBadge} ${styles.barDot}`} data-badge="dot" aria-hidden /> : null}   {/* (REG-5475) a dot, as the rail */}
          </Link>}
          <button type="button" className={styles.barIcon} aria-label={unread ? `Notifications (${unread} unread)` : 'Notifications'} onClick={openNotifications}>   {/* (REG-604) */}
            <Icon name="notifications" size={24} weight={300} />
            {unread ? <span className={`${styles.barBadge} ${styles.barDot}`} data-badge="dot" aria-hidden /> : null}   {/* (UX audit V3) the rail's bell count */}
          </button>
          {/* (pending modules S01 — the held "Coming soon" avatar; 1.0's profile menu) the member you are, as every avatar draws them (their own photo,
              else their tinted initial); it opens the studio block's menu as a sheet: Your profile, then View as */}
          <button type="button" className={styles.avatarBtn} aria-label={`You — ${viewer ? viewer.name : studio.owner}, in ${studio.name}${settingsWaits ? ` (Settings: ${approvalWords(settingsWaits)})` : ''}`} aria-haspopup="menu" aria-expanded={youOpen} onClick={() => setYouOpen(true)} data-testid="phone-avatar">
            {viewer ? <Avatar name={viewer.name} color={viewer.color} size={36} tooltip={false} /> : null}
            {/* (the consistency round 2026-11-25 — REG-6397, A2-16 · A3-18: nothing on a phone said which studio was open) the open studio's mark on
                the avatar's corner — the rail block's pairing, the other way round (you, in the studio) */}
            <i className={styles.studioCorner} aria-hidden data-testid="phone-studio-mark">
              {/* (Vicky's pending calls 2026-11-25, R10-18 — REG-6601) the one piece, logo or initial alike — the demo's arch, as the rail block's */}
              <StudioMarkTile name={studio.name} logo={studio.mark} size={18} className={styles.cornerTile} />
            </i>
            {settingsWaits ? <span className={styles.avatarDot} data-badge="dot" aria-hidden /> : null}   {/* (REG-7084) Company's dot, where Company lives now — (One Settings, C14) Settings' */}
          </button>
        </div>
      </header>

      <nav className={styles.dock} aria-label="Primary">
        {dock.map((it) => {
          /* (UX audit V7) Tools lights on its own pages, as it does on the rail */
          const on = home ? it.href === home : it.href ? active(it.href) : it.key === 'tools' && onToolsPage(pathname)   // (S42 audit C-24)
          const bk = it.badgeKey === null ? undefined : it.badgeKey ?? it.href   // (the menu) Quotes wears the approvals waiting on you · (One Settings) null: the studio turned the dot off
          const n = bk ? badges?.[bk] ?? 0 : 0   /* (REG-919) the rail's count on the dock — Projects' projects that need attention; (S46C · H2) Leads' new leads */
          const inner = (
            <>
              {/* (the calm UI build 2026-10-27 — the audit's 1-04) the rail's looks on the dock — (Vicky 2026-10-29: brought back) Projects', Leads' and
                  Tasks' counts each a red dot */}
              <span className={styles.dockIcon}><Icon name={it.icon} size={24} weight={300} fill={on} />{bk ? <BadgeMark look={badgeLook(bk)} n={n} className={styles.dockBadge} dotClass={styles.dockDot} /> : null}</span>
              <span className={styles.dockLabel}>{it.label}</span>
            </>
          )
          return it.href ? (
            /* (pending modules S46C · H2) the rail's own landing and words for every counted item — Leads' "2 new" lands on the Unseen scope;
               the Accounting and Marketing docks' Tasks said "need attention" and opened every task */
            <Link key={it.label} href={badgeHref(it.href, n)} className={styles.dockItem} data-active={on || undefined}
                  aria-current={on ? 'page' : undefined} aria-label={it.badgeKey === 'tools' && n ? `${it.label} (${n} waiting for your approval)` : badgeLabel(it.label, bk ?? it.href, n)}>
              {inner}
            </Link>
          ) : it.key === 'tools' ? (
            /* (REG-422) Tools opens its sheet (tools-popover.tsx) — the rail item's phone form. (the menu default) Apps, on OpenMaison's dock again */
            <button key={it.label} type="button" className={styles.dockItem} data-active={toolsOpen || on || undefined} aria-current={on ? 'page' : undefined} aria-haspopup="menu" aria-expanded={toolsOpen} aria-label={n ? appsWaiting(n) : undefined} data-place="tools" onClick={() => setToolsOpen(true)}>{inner}</button>
          ) : (
            /* (UX audit V6) the dock's dead ends say so — the tooltip, the name — and still answer "Coming soon" */
            <Tooltip key={it.label} label={`${it.label}${SOON}`} side="top">
              <button type="button" className={styles.dockItem} aria-label={`${it.label}${SOON}`} data-soon="" onClick={comingSoon}>{inner}</button>
            </Tooltip>
          )
        })}
        <ToolsPopover open={toolsOpen} anchor={null} onClose={() => setToolsOpen(false)} />
        {/* (REG-899, Dane UAT 12.04) a sheet opened from More leads back to it — (One Settings 2026-11-27) Company's sheet went: More's Settings
            opens Settings' list, whose rows replace the sheet's */}
        <ViewAsPopover open={viewAsOpen} anchor={null} onClose={() => setViewAsOpen(false)} onBack={() => { setViewAsOpen(false); setOpen(true) }} team={team} studios={studio.studios} />
        <ViewAsPopover open={youOpen} anchor={null} onClose={() => setYouOpen(false)} team={team} profile studios={studio.studios}
                       places={studioPlaces.map((p) => ({ place: p }))} settingsNote={settingsWaits ? approvalWords(settingsWaits) : null} />
        {credits && !books ? <CreditsSheet initial={credits.summary} gstLine={credits.gstLine} open={creditsOpen} onClose={() => setCreditsOpen(false)} onBack={() => { setCreditsOpen(false); setOpen(true) }} /> : null}
        <button type="button" className={styles.dockItem} data-active={open || undefined}
                aria-label={moreHas ? `More (${moreCounted.map((r) => (r.key === 'tools' ? appsWaiting(rowCount(r)) : `${r.label} ${countWords(r, rowCount(r))}`)).join(', ')})` : 'More'} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <span className={styles.dockIcon}><Icon name="more_horiz" size={24} weight={300} />{moreHas ? <span className={styles.moreDot} aria-hidden /> : null}</span>   {/* (UX audit V3) something inside counts */}
          <span className={styles.dockLabel}>More</span>
        </button>
      </nav>

      <MoreSheet open={open} onClose={close}>
        {/* (REG-701, Q-39) The rail's Upgrade slot on a phone: Upgrade on Free, the studio's AI credits once it pays. */}
        {credits && !books && placeShows(state, 'credits', role) ? (   /* (parity map, FB-114) Accounting has no AI tool — no AI credits · (the consistency round 2026-11-25 — REG-6396, A2-15) the rail's rule: only where the studio's menu shows AI credits to the role (not Designers by default) */
          <div className={styles.sheetGroup}>
            <MoreCredits initial={credits.summary} onOpen={() => { close(); setCreditsOpen(true) }} onUpgrade={close}
                         rowClass={styles.sheetItem} iconClass={styles.sheetIcon} labelClass={styles.sheetLabel} metaClass={styles.sheetMeta} />
          </div>
        ) : null}
        <div className={styles.sheetGroup}>{moreTop.map(moreItem)}</div>
        {/* (REG-5476) Settings moved to the You sheet, above Sign out — this group keeps Maison AI while its button is hidden */}
        {fabHidden ? <hr className={styles.sheetRule} /> : null}
        {fabHidden ? <div className={styles.sheetGroup}>
          {fabHidden ? (
            <button type="button" className={styles.sheetItem} onClick={() => { close(); openMaisonAi() }} data-testid="more-maison-ai">
              {/* Maison AI's mark (the AiMark's 17 in a 20 glyph box — drawn here so the shell doesn't load the writing help) */}
              <span className={styles.sheetIcon} aria-hidden><svg width={20} height={20} viewBox="-1.5 -1.5 20 20"><image href="/figma-assets/maison-ai-mark.svg" width={17} height={17} /></svg></span>
              <span className={styles.sheetLabel}>Maison AI</span>
            </button>
          ) : null}
        </div> : null}
        {/* (REG-667) Demo Studio › View as — the rail's block has no phone form, so its menu lives here. */}
        <hr className={styles.sheetRule} />
        <div className={styles.sheetGroup}>
          <button type="button" className={styles.sheetItem} aria-haspopup="menu" onClick={() => { close(); setViewAsOpen(true) }}>
            <span className={styles.sheetIcon}><Icon name="swap_horiz" size={20} /></span>
            <span className={styles.sheetLabel}>View as</span>
            {viewer ? <span className={styles.sheetMeta}>{viewer.name}</span> : null}
          </button>
        </div>
      </MoreSheet>
    </>
  )
}

/**
 * (REG-1050) The More sheet (1082:24995, REG-300) on its own, so the client portal's phone bar opens the very same one: the layer over the
 * dock, the scrim, the sheet rising on the modal timing, the 56 "More" head with its close, and the rows' list (`.sheetList`) — the dialog
 * contract (REG-286), the scroll lock (REG-287) and the Esc layer with it. The rows are the host's (`.sheetItem` · `.sheetIcon` · `.sheetLabel`).
 */
export function MoreSheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null)
  useScrollLock(open)
  useEscapeLayer(open, layer, onClose)
  useDialogFocus(open, layer)
  return (
    <AnimatePresence>
      {open ? (
        <div ref={layer} className={styles.layer} style={{ outline: 'none' }}
             role="dialog" aria-modal="true" aria-label="More" tabIndex={-1}>
          <motion.button
            type="button" className={styles.scrim} aria-label="Close More"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: duration.modal, ease: ease.standard } }}
            exit={{ opacity: 0, transition: { duration: duration.modalExit, ease: ease.standard } }}
            onClick={onClose}
          />
          <motion.div
            className={styles.sheet}
            initial={{ y: '100%' }}
            animate={{ y: 0, transition: { duration: duration.modal, ease: ease.decelerate } }}
            exit={{ y: '100%', transition: { duration: duration.modalExit, ease: ease.standard } }}
          >
            <div className={styles.sheetHead}>
              <h2 className={styles.sheetTitle}>More</h2>
              <IconButton icon="close" label="Close" variant="bare" size={24} iconSize={24} onClick={onClose} />
            </div>
            <div className={styles.sheetList}>{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
