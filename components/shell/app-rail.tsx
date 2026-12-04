'use client'

import { useEffect, useRef, useState } from 'react'
import { useFlagPref } from '@/lib/prefs'
import { TABLET_DOWN, useMediaQuery } from '@/lib/breakpoint'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { useComingSoon } from '@/components/om/snackbar'
import { openGlobalSearch } from './global-search'
import { ToolsPopover, onToolsPage, recordHome } from './tools-popover'
import { readFrom } from '@/lib/nav'
import { openNotifications } from '@/components/shell/notifications-panel'
import { ViewAsPopover } from './view-as-popover'
import { Avatar } from '@/components/om/avatar'
import type { SessionMember } from '@/lib/db/session'
import type { CreditsChrome } from '@/lib/credits/chrome'
import { RailCredits } from './rail-credits'
import { StudioMarkTile } from '@/components/portal/studio-mark-tile'   // (the consistency round 2026-11-25 — REG-6388)
import { usePlatform } from '@/components/om/keys'
import { keysPlain } from '@/lib/keys/spec'
import { closesReports, homeOfRole, opensPath, opensWorkspace } from '@/lib/settings/roles'
import { isSettingsRow } from '@/lib/settings/door'   // (One Settings 2026-11-27, C3) Settings lights on every row of its list
import { useSettingsDoor } from './settings-door'
import { badgeCount } from '@/lib/format'
import { approvalTone } from '@/components/om/approval-mark'
import { useBellBadges } from '@/components/shell/bell-count'
import { useApprovalsWaiting } from '@/components/shell/approvals-count'   // (pending modules S16) 99+, as 1.0's rail
import { DEMO_CHROME, type StudioChrome } from '@/lib/studios/model'   // (pending modules S31)
import { DEFAULT_STATE, PLACES, currentMenu, dotOn, footPlaces, menuRows, placeShows, settingsInStudioMenu, studioMenuPlaces, wordsFor, type MenuState, type Place } from '@/lib/menu/model'   // (the menu, 2026-11-19 — REG-5460…)
import styles from './app-rail.module.css'
import { useScrollEdgesRef } from '@/components/om/scroll-edges'   // (round 19, F-1) the one edges hook

/**
 * Side navigation — collapsed rail (52, item tooltips; the logo tile becomes
 * the expand icon on hover — 795:22541) · expanded (216, in the layout —
 * 779:19690). Glyph↔label mapping from screen 01. Only Leads is a real
 * destination in phase 1.
 */
/* (the menu, 2026-11-19 — REG-5460…) The rail draws the studio's menu (lib/menu/model.ts): the work first (Leads · Quotes · Projects · To-do), a line,
   keeping an eye on it (Dashboard · Contractors · Issues — those on and seen), a line, running the studio (Company › · Marketplace · Qanvast Ops),
   and the foot (AI credits · Tools › · Messages · Notifications · Settings). It replaced the fixed lists — Dashboard · Tasks · Issues · Projects ·
   Leads · Marketplace · Company · Qanvast Ops over Tools · Messages · Notifications · Settings (REG-466 · REG-2524 · REG-919 · S22 · S24 · REG-484).
   (the menu default, 2026-11-23 — REG-6110…) those fixed lists are OpenMaison's own menu again, from the model, Tools named Apps; B2's order is a
   studio's own (the demo's). */
export type NavDef = { key?: string; icon: string; label: string; href?: string; panel?: string
  /** (One Settings 2026-11-27, C3) Settings: its address is its door's, decided at the press (`useSettingsDoor`) */
  door?: string }
/* (One Settings 2026-11-27) Company's panel went: the menu's Settings is a door (`door`), Apps keeps its panel by its key */
export const navOf = (p: Place): NavDef => ({ key: p.key, icon: p.icon, label: p.label, href: p.href, door: p.door })
/** `badges`: a count drawn on an item's glyph — today the Tasks item's overdue tasks (REG-466), keyed by href.
 *  `team`: the studio's members for Demo Studio › View as (REG-667).
 *  `credits`: the studio's plan and AI credits for the Upgrade slot (REG-701) — Upgrade on Free, the balance on a paid plan. */
/** (REG-715) The rail's places the G then … keys go to (`lib/keys/registry.ts` GO). */
const GO_BY_HREF: Record<string, string> = { '/dashboard': 'go.dashboard', '/tasks': 'go.tasks', '/projects': 'go.projects', '/leads': 'go.leads', '/chat': 'go.messages', '/tickets': 'go.tickets', '/settings': 'go.settings',
  '/company/finance': 'go.finance', '/company/reports': 'go.reports' }   // (One Settings 2026-11-27, C13) Finance and Reports are rail places now: G F · G R in their tooltips   // (pending modules S16) Messages takes G M (1.0's G I)   // (REG-1360) G F still goes to Finance, now in Company — no rail item to light
/** (UX audit V6) The rail's dead ends say so where they are pointed at — the tooltip, the name a screen reader reads — as the Company panel's
    "Soon" does; the press still answers "Coming soon in OpenMaison 2.0". */
export const SOON = ' · coming soon'
/* (UX audit 2026-09-30, T5 · REG-919 · S46C H2) An item wearing its count used to land on the set it counted — To-dos on My to-dos · overdue, Projects on
   Needs attention, Leads on Not opened yet. (the consistency round 2026-11-25 — REG-6395, A4-01: "a menu place opens the same way every time", as
   Issues and Chat do; round 9 made the lists open on All — this reverses REG-919's and S46C's landing) The menu opens the place's own default now;
   the counted set is one press away as the place's scope pill row (with its count), and the item's tooltip names it ("Leads · 2 not opened yet"). */
/** (REG-919) What an item's count says — its tooltip and its name for a screen reader: the To-dos item's overdue to-dos, the Projects item's projects
    that need attention, (S46C · H2) the Leads item's leads nobody has opened yet ("Leads (2 not opened yet)"). (REG-6395, then Overdue again 2026-11-25 — REG-6511) "overdue";
    the leads' set in its scope row's own words, "not opened yet" (was "new"). */
const BADGE_WORDS: Record<string, string> = { '/tasks': 'overdue', '/tickets': 'waiting', '/projects': 'need attention', '/chat': 'unread', '/leads': 'not opened yet', contractors: 'waiting on you',
  /* (One Settings 2026-11-27) Settings' and Finance's dots count approvals, in the Company panel's words */ '/company': 'approvals', 'company:finance': 'approvals' }   // (gaps build H) · (the menu) Contractors
/** (parity map, PR-022 · FR-040) The rail's items this member opens: every one for the studio's roles; for Accounting the places their
    work is — Tasks, Company (its panel lists Finance and Reports), the bell and Settings — never a dead end, never the workspace. */
/* (One Settings 2026-11-27, C15) the menu's Settings opens for every role, as Company's panel did — its door lands each on a row they open */
/* (One Settings landing 2026-11-28, REG-7165) …and Reports, a place now, shows only to a role that reads one of its tabs — the studio's roles skip
   `opensPath`, so the rail asks Reports' own rule (a Designer's rail had kept a Reports whose address answered with the gate) */
export const railItemOpens = (role: string | null | undefined, it: { label: string; href?: string; panel?: string; door?: string }) =>
  (opensWorkspace(role) && !(it.href && closesReports(role, it.href))) || it.label === 'Notifications' || !!it.panel || !!it.door || (!!it.href && opensPath(role, it.href))
/** (fix-A, A-38) "1 needs attention", "2 need attention". */
const badgeWords = (href: string, n: number) => (href === '/projects' && n === 1 ? 'needs attention' : href === 'tools' ? 'waiting for your approval' : (href === '/company' || href === 'company:finance') && n === 1 ? 'approval' : BADGE_WORDS[href] ?? 'waiting')   // (REG-6395) Quotes' dot is the approvals waiting on you; never "overdue" (R2)
/**
 * (Vicky 2026-10-29: "bring back most of it and only change is for count badge just show the red dot instead of numbers which looked too much")
 * What each item's count looks like on the rail and the phone's dock and More sheet: **count** — the red number, for the two inboxes only (the
 * bell's unread, Messages' unread); **dot** — every other navigation count, a red dot of 8 where the number sat: Tasks' overdue, Issues' waiting,
 * Projects' needing attention, Leads' not opened, Company's and Tools' approvals. The number stays in the item's name for a screen reader
 * ("Leads (3 new)"), and a counted item lands where its count is (`BADGE_LANDING`). The calm UI build (2026-10-27, the audit's 1-04 · T-07) had
 * dropped the marks on Projects, Leads, Company and Tools and drawn Issues' grey; his word brings them back, as dots.
 */
export type BadgeLook = 'count' | 'dot'
/* (the menu, 2026-11-19 — REG-5475, Vicky: "let's have dots only") the bell and Messages wear the red dot too — no number anywhere on the menu;
   the count stays in the item's name for a screen reader ("Notifications (17 unread)") */
export const BADGE_LOOK: Record<string, BadgeLook> = { notifications: 'dot', '/chat': 'dot', '/tasks': 'dot', '/tickets': 'dot', '/projects': 'dot', '/leads': 'dot', '/company': 'dot', 'company:finance': 'dot', tools: 'dot', contractors: 'dot' }
export const badgeLook = (key: string): BadgeLook => BADGE_LOOK[key] ?? 'dot'
/** (pending modules S46C · H2) The rail's badge rule, shared with the phone's dock and More sheet so one count reads and lands alike everywhere:
    where an item goes while it wears its count, and the name it says ("Leads (2 new)", "Tasks (3 overdue)"). */
export const badgeHref = (href: string, _n: number): string => href   // (REG-6395) the place's own default, counted or not
export const badgeLabel = (label: string, href: string, n: number): string | undefined => (n > 0 ? `${label} (${n} ${badgeWords(href, n)})` : undefined)
/** (REG-6395) The tooltip of a counted item: its name, then what its dot counts — "Leads · 2 not opened yet". */
export const badgeTip = (label: string, href: string, n: number): string => (n > 0 ? `${label} · ${n} ${badgeWords(href, n)}` : label)
/** An item's mark as drawn: the red number (an inbox) or the red dot (every other count); nothing at 0. */
function BadgeMark({ look, n, className, dotClass, testId }: { look: BadgeLook; n: number; className?: string; dotClass?: string; /** (One Settings 2026-11-27) a handle that moved onto the dot */ testId?: string }) {
  if (n <= 0) return null
  if (look === 'dot') return <span className={dotClass ? `${className ?? ''} ${dotClass}`.trim() : className} data-badge="dot" data-testid={testId} aria-hidden />
  return <span className={className} data-badge="count" data-testid={testId} aria-hidden>{badgeCount(n)}</span>
}
export { BadgeMark }
/**
 * (Round 19 — the whole-app audit 2026-12-03, ASK-C · SH-03; REG-8200) **The approvals waiting on you, as a count** — the approval tone's disc
 * (components/om/approval-mark.tsx) as a small badge with its number, on the bell, the Dashboard's rail item and the phone dock's Dashboard slot. The
 * other navigation counts stay red dots (REG-5475): this one is a number because it is a decision, and yellow because it waits on the reader.
 */
export function ApprovalsBadge({ n, className }: { n: number; className?: string }) {
  if (n <= 0) return null
  return <span className={`${approvalTone.disc} ${className ?? styles.approvalBadge}`} data-badge="approvals" data-testid="approvals-badge" aria-hidden>{badgeCount(n)}</span>
}
const approvalsWord = (n: number) => `${n} waiting for your approval`

export function AppRail({ badges: railBadgeCounts, team = [], credits = null, studio = DEMO_CHROME, menu = null }: { badges?: Record<string, number>; team?: SessionMember[]; credits?: CreditsChrome | null
  /** (pending modules S31) the studio this prototype has open — the block's name, its second line, its picture, the Studios group */
  studio?: StudioChrome
  /** (the menu, 2026-11-19 — REG-5460…) the studio's menu (the shell reads it; the installed copy otherwise) */
  menu?: MenuState | null } = {}) {
  const comingSoon = useComingSoon()
  const badges = useBellBadges(railBadgeCounts)   // (Round 19, SH-11) no keyboard on touch: the shortcuts note is no count
  const pathname = usePathname()
  const sp = useSearchParams()
  const home = recordHome(pathname, readFrom(sp.get('from')))   // (S42 audit C-24) a meeting opened from its lead lights Leads
  const platform = usePlatform()
  /* Pinned open stays pinned open. AppShell is mounted by each route group's layout, so crossing from Leads to
     Settings or Qanvast Ops remounted the rail and dropped the choice (user 2026-08-31). `animate` keeps the width
     transition for the viewer's own toggle and suppresses it on load, so a remembered rail never plays an entrance. */
  const [pinned, setExpanded, animate] = useFlagPref('om.rail.expanded', false)
  /* (REG-330) Tablet-and-down the rail is collapsed whatever the preference remembers: it neither expands nor collapses
     there, and the saved choice simply resumes at ≥1025. */
  const tabletDown = useMediaQuery(TABLET_DOWN)
  const expanded = pinned && !tabletDown
  const [railHover, setRailHover] = useState(false)     // logo tile → expand icon (795:22541)
  const [toolsOpen, setToolsOpen] = useState(false)     // Tools › the tile grid beside the rail (REG-422)
  const toolsRef = useRef<HTMLButtonElement>(null)
  const [viewAsOpen, setViewAsOpen] = useState(false)   // (REG-667) Demo Studio › View as, beside the rail
  const studioRef = useRef<HTMLButtonElement>(null)
  const viewer = team.find((m) => m.isYou) ?? null
  /* Dane is who the studio is in the base state (a new studio: its Owner); anyone else is "Viewing as" — (the consistency round 2026-11-25 —
     REG-6390, A2-13) only on the demo's standing session (View as): a browser that signed in by itself is its member ("Germaine · Designer") */
  const viewingOther = !!viewer && !studio.ownSession && viewer.id !== studio.baseId
  const role = viewer?.role ?? null   // (parity map, PR-022) the rail shows what this member opens
  /* (One Settings 2026-11-27 — C2 · C3) Settings' door: the row this browser last opened, else Profile — read at the press */
  const settingsDoor = useSettingsDoor(role)
  /* (the menu) what this member's menu holds — the studio's menu, then the app's own reach for Marketing and Accounting (`railItemOpens`) */
  const state = menu ?? currentMenu() ?? DEFAULT_STATE
  const opens = (pl: Place) => railItemOpens(role, navOf(pl))
  const rows = menuRows(state, role, opens)
  const foot = footPlaces(state, role, opens)
  const quotesShown = rows.some((r) => r.kind === 'place' && r.place.key === 'quotes')
  const contractorsShown = rows.some((r) => r.kind === 'place' && r.place.key === 'contractors')
  /* (the menu) Contractors lights on its view, and Projects doesn't there */
  const onContractors = pathname === '/projects' && sp.get('view') === 'workload' && sp.get('of') === 'contractors'
  /** A place's dot: its count, unless the studio turned that dot off. Quotes wears the approvals waiting on this member (Tools did, before Quotes
      was on the menu — and does again when a role doesn't see Quotes). */
  const approvals = useApprovalsWaiting()   // (Round 19, ASK-C) the Dashboard's own count — on the bell and the Dashboard's item
  const countOf = (key: string | undefined, badgeKey: string | undefined): number => {
    if (!badgeKey) return 0
    if (key && PLACES[key as keyof typeof PLACES] && !dotOn(state, key as keyof typeof PLACES)) return 0
    if (key === 'tools' && quotesShown) return 0
    return badges?.[badgeKey] ?? 0
  }
  /* (REG-7084, Vicky 2026-11-27) a studio that keeps Marketplace and Company in the studio menu (`menu.studio_menu` — every studio since REG-7194, Reports too): Marketplace's row there,
     above Settings — (One Settings 2026-11-27, C14) and the menu's Settings is that menu's one Settings row: it wears what waits there, and the
     studio block its dot (nothing hidden without a count), as Company's row did — only for a member the menu shows Settings to */
  const studioPlaces = studioMenuPlaces(state, role, opens)
  const settingsHeld = settingsInStudioMenu(state) && placeShows(state, 'company', role) && opens(PLACES.company)
  const settingsWaits = settingsHeld ? countOf('company', '/company') : 0
  const approvalsWords = (n: number) => `${n} ${n === 1 ? 'approval' : 'approvals'}`
  const edgesRef = useScrollEdgesRef()   // (REG-329 · round 19 F-1) the rail body has scrolled under the logo → the head takes a shadow: the body writes its edges, the stylesheet reads them

  const onEnter = () => setRailHover(true)
  const onLeave = () => setRailHover(false)
  const togglePin = () => { if (tabletDown) return; setExpanded(!pinned); setRailHover(false) }   // collapse lands on the logo; the expand icon waits for a fresh hover
  // Fixed overlays (review banner strip, snackbar host) follow the rail width through this variable.
  useEffect(() => {
    document.documentElement.style.setProperty('--rail-w', expanded ? '216px' : '52px')
    return () => { document.documentElement.style.removeProperty('--rail-w') }
  }, [expanded])

  // Collapsed rail: every control gets the shared tooltip (789:83369) to its right.
  // Items with an href are real destinations (Leads, Settings) and light up for their route; the rest answer "coming soon".
  /* (the menu default, 2026-11-23 — REG-6116) Apps wears the approvals waiting on you while Quotes isn't on your menu — its dot, as the rail's Tools
     did before the menu round (the count already rode its name and its panel's Quotes tile; the dot had been left out) */
  const badgeKeyOf = (it: NavDef): string | undefined => it.key === 'tools' ? 'tools' : it.key ? PLACES[it.key as keyof typeof PLACES]?.badge : it.href ?? it.panel
  const navItem = (it: NavDef, extra?: string) => {
    /* (REG-715) G then … — the key shows in the item's tooltip, collapsed or wide, and the ? panel lights it */
    const shortcut = it.door ? 'go.settings' : it.href ? GO_BY_HREF[it.href] : it.label === 'Notifications' ? 'go.notifications' : undefined   // (One Settings, C13) G S follows Settings' door
    /* (UX audit V7) Tools lights on its pages — Quotes, Quote X-Ray, Contracts, the AI Visualizer and what opens from them — as Company does on /company */
    const hrefPath = it.href?.split('?')[0]
    /* (One Settings 2026-11-27, C3) Settings lights on any row of its list — Company's pages and Settings' modules — never on Finance or Reports */
    const active = it.key === 'contractors' ? onContractors
      : it.key === 'projects' && onContractors && contractorsShown ? false
      : home ? it.href === home : it.door ? isSettingsRow(pathname) : (!!hrefPath && (pathname === hrefPath || pathname.startsWith(`${hrefPath}/`))) || (it.key === 'tools' && onToolsPage(pathname) && !(quotesShown && (pathname === '/quotes')))
    /* (UX audit V6) a coming-soon item says so in its tooltip and its name */
    const soon = !it.href && !it.panel && !it.door && it.key !== 'tools' && it.label !== 'Notifications' && it.icon !== 'diamond'   // (the menu default, 2026-11-23) Apps by its key — its name is "Apps" now
    const className = extra ? `${styles.item} ${extra}` : styles.item
    const inner = (
      <>
        {it.icon === 'diamond' ? (
          /* The turn lives on a wrapper: a transformed element loses its background-clip: text in WebKit, which showed the gradient box turning (user 2026-08-29: "only the icon should spin") */
          <span className={styles.gemTurn}><Icon name="diamond" size={24} weight={300} fill className={styles.upgradeGlyph} /></span>
        ) : (
          /* Filled marks the route you are ON; every other item stays outlined (user 2026-08-30). Leads used to
             carry `fill: true` outright, so it read as selected from the Qanvast Ops and Settings pages too. */
          <Icon name={it.icon} size={24} weight={300} fill={active} />
        )}
        {/* (Vicky 2026-10-29: brought back) each count in its look (`BADGE_LOOK`): the bell's and Messages' red number; every other item's
            count a red dot — Tasks, Issues, Projects, Leads, Company, Tools */}
        {/* (Vicky 2026-10-29) each count in its look (`BADGE_LOOK`) · (the menu, 2026-11-19) read through the menu: a place's dot the studio
            turned off draws nothing; Quotes wears the approvals waiting on you (Tools did); Contractors what waits on you there */}
        {it.label === 'Notifications' || it.href === '/dashboard' ? <ApprovalsBadge n={approvals} /> : null}
        {badgeKeyOf(it) ? <BadgeMark look={badgeLook(badgeKeyOf(it)!)} n={it.label === 'Notifications' && approvals > 0 ? 0 : countOf(it.key, badgeKeyOf(it))} className={styles.badge} dotClass={styles.badgeDot} {...(it.key === 'finance' ? { testId: 'company-finance-badge' } : {})} /> : null}   {/* (One Settings 2026-11-27) the Company panel's Finance count's handle, on Finance's own dot */}
        <span className={styles.label}>{it.label}</span>
        {it.key === 'tools' || it.panel ? <Icon name="chevron_right" size={20} weight={300} className={styles.chev} /> : null}
      </>
    )
    /* (One Settings 2026-11-27 — C1 · C2 · C3) Company's item is Settings: a link to its door, no panel (the list's rows replace the panel's) —
       its dot and its name ("Settings (2 approvals)") are Company's approvals but the money's, Finance's own now; G S in its tooltip */
    if (it.door) {
      const n = countOf(it.key, '/company')
      return (
        <Tooltip key={it.label} label={badgeTip(it.label, '/company', n)} side="right" shortcut={shortcut}>
          <Link {...settingsDoor} className={className} data-kb={shortcut} data-place={it.key} data-active={active || undefined}
                aria-label={badgeLabel(it.label, '/company', n) ?? it.label} aria-current={active ? 'page' : undefined}>
            {inner}
          </Link>
        </Tooltip>
      )
    }
    if (it.key === 'tools') {
      return (
        <Tooltip key={it.label} label={it.label} side="right" disabled={expanded || toolsOpen}>
          <button ref={toolsRef} type="button" className={className} data-place="tools" aria-label={countOf('tools', 'tools') ? `${it.label} (${countOf('tools', 'tools')} ${countOf('tools', 'tools') === 1 ? `${wordsFor('quotes').one} is` : `${wordsFor('quotes').many} are`} waiting for your approval)` : it.label} data-active={toolsOpen || active || undefined}
                  aria-haspopup="menu" aria-expanded={toolsOpen} aria-current={active ? 'page' : undefined} onClick={() => setToolsOpen((o) => !o)}>
            {inner}
          </button>
        </Tooltip>
      )
    }
    return (
      <Tooltip key={it.label} label={soon ? `${it.label}${SOON}` : it.href ? badgeTip(it.label, badgeKeyOf(it) ?? it.href, countOf(it.key, badgeKeyOf(it))) : it.label} side="right" disabled={expanded && !shortcut && !soon && !countOf(it.key, badgeKeyOf(it))} shortcut={shortcut}>
        {it.href ? (
          <Link href={badgeHref(it.href, countOf(it.key, badgeKeyOf(it)))} className={className} data-kb={shortcut} data-place={it.key} data-active={active || undefined}
                aria-label={it.href === '/dashboard' && approvals > 0 ? `${it.label} (${approvalsWord(approvals)})` : it.key === 'quotes' && countOf('quotes', 'tools') ? `${it.label} (${countOf('quotes', 'tools')} waiting for your approval)` /* (the menu, 2026-11-19 — a bug fix) the place's own word: Quotations too */ : badgeLabel(it.label, badgeKeyOf(it) ?? it.href, countOf(it.key, badgeKeyOf(it))) ?? it.label}
                aria-current={active ? 'page' : undefined}>
            {inner}
          </Link>
        ) : (
          <button type="button" className={className} data-kb={shortcut} data-notifications-tile={it.label === 'Notifications' || undefined} aria-label={it.label === 'Notifications' && (badges?.notifications || approvals) ? `Notifications (${[approvals ? approvalsWord(approvals) : '', badges?.notifications ? `${badges.notifications} unread` : ''].filter(Boolean).join(', ')})` : soon ? `${it.label}${SOON}` : it.label} onClick={it.label === 'Notifications' ? openNotifications : comingSoon}>   {/* (REG-604) the bell opens the feed */}
            {inner}
          </button>
        )}
      </Tooltip>
    )
  }

  return (
    <div className={styles.wrap} data-pinned={expanded || undefined} data-animate={animate || undefined}>
      <nav className={styles.panel} data-expanded={expanded || undefined} data-pinned={expanded || undefined}
           data-animate={animate || undefined}
           aria-label="Workspace" onMouseEnter={onEnter} onMouseLeave={onLeave}>
        {/* The logo row stays put; everything below it scrolls in .scroller when the viewport is short (REG-329). */}
        <div className={styles.head}>
          <div className={styles.logoRow} data-expanded={expanded || undefined}>
            {/* Both headers stay mounted and crossfade with the width change — no pop when collapsing / expanding. */}
            <div className={styles.headerExpanded} aria-hidden={!expanded} inert={!expanded}>
              {/* (the menu, 2026-11-19 — REG-5479, Vicky: "clicking on the logo should take to the landing page") the logo opens the member's home page — the one Settings › Menu sets for their role */}
              <Link href={homeOfRole(role)} className={styles.lockup} aria-label="OpenMaison — your home page" data-testid="rail-logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.logo} src="/figma-assets/logo.svg" alt="" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.wordmark} src="/figma-assets/logo-wordmark.svg" alt="" />
              </Link>
              <Tooltip label="Collapse navigation" side="bottom" disabled={!expanded}>
                <button type="button" className={styles.pinBtn} onClick={togglePin} aria-label="Collapse navigation" tabIndex={expanded ? 0 : -1}>
                  <Icon name="left_panel_close" size={20} weight={300} />
                </button>
              </Tooltip>
            </div>
            <div className={styles.headerCollapsed} aria-hidden={expanded} inert={expanded}>
              <Tooltip label="Expand navigation" side="right" disabled={expanded || tabletDown}>
                <button type="button" className={styles.logoTile} data-icon={(railHover && !expanded && !tabletDown) || undefined} onClick={togglePin}
                        aria-label="Expand navigation" tabIndex={expanded ? -1 : 0}>
                  {/* Both layers stay mounted so the swap is a crossfade, not a pop. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.logo} src="/figma-assets/logo.svg" alt="" />
                  <span className={styles.expandGlyph} aria-hidden>
                    <Icon name="left_panel_open" size={24} weight={300} />
                  </span>
                </button>
              </Tooltip>
            </div>
          </div>
        </div>
        <div ref={edgesRef} className={styles.scroller}>
        <div className={styles.top}>
          <div className={styles.searchBlock}>
            <Tooltip label="Search" side="right" disabled={expanded} shortcut="search">
              <button type="button" className={styles.searchTile} aria-label="Search" aria-keyshortcuts="Meta+K Control+K" data-search-tile data-kb="search" onClick={openGlobalSearch}>   {/* (REG-709) the studio-wide search; "/" still finds on the page */}
                <Icon name="search" size={expanded ? 20 : 24} weight={300} family={expanded ? 'outlined' : undefined} />
                <span className={styles.searchLabel}>Search</span>
              </button>
            </Tooltip>
            <span className={styles.kbd} aria-hidden>{keysPlain('mod+k', platform)}</span>   {/* (REG-717) Ctrl+K on Windows */}
          </div>
          <div className={styles.items}>{rows.map((r) => r.kind === 'line' ? <div key={r.key} className={styles.line} role="separator" aria-hidden /> : navItem(navOf(r.place)))}</div>
        </div>
        <div className={styles.bottom}>
          {/* (REG-701) One slot, two states: Upgrade on Free (as drawn, 779:19690), the studio's AI credits once it pays. */}
          {foot.map((pl) => pl.key !== 'credits' ? navItem(navOf(pl))
            /* (REG-701) One slot, two states: Upgrade on Free (as drawn, 779:19690), the studio's AI credits once it pays — (the menu) where the
               studio's menu shows it to this role (Designers: not by default) */
            : !opensWorkspace(role) ? null : credits ? (   /* (parity map, FB-114) Accounting has no AI tool — no AI credits to show */
              <RailCredits key="credits" initial={credits.summary} gstLine={credits.gstLine} expanded={expanded} tabletDown={tabletDown}
                           itemClass={styles.item} upgradeClass={styles.upgrade} labelClass={styles.label} gemTurnClass={styles.gemTurn} gemClass={styles.upgradeGlyph} />
            ) : <span key="credits">{navItem({ icon: 'diamond', label: 'Upgrade' }, styles.upgrade)}</span>)}
        </div>
        {/* (REG-667) The Demo Studio block opens View as — the member the prototype is being seen as. Anyone but Dane
            puts their avatar on the studio's corner and "Viewing as …" on the second line, so nobody forgets. */}
        <Tooltip label={viewingOther ? `${studio.name} · Viewing as ${viewer.name}` : studio.name} side="right" disabled={expanded || viewAsOpen}>
          <button ref={studioRef} type="button" className={styles.avatarRow} aria-haspopup="menu" aria-expanded={viewAsOpen}
                  aria-label={`${viewingOther ? `${studio.name}, viewing as ${viewer.name}. View as` : `${studio.name}. View as`}${settingsWaits ? ` (Settings: ${approvalsWords(settingsWaits)})` : ''}`} onClick={() => setViewAsOpen((o) => !o)} data-testid="studio-block">
            <span className={styles.avatarWrap}>
              {/* (pending modules S31) the demo's avatar; a new studio's logo, else its initial on the house tint */}
              {/* (the consistency round 2026-11-25 — REG-6388) the studio's mark, one piece (components/portal/studio-mark.tsx) — (Vicky's pending calls
                  2026-11-25, R10-18 — REG-6601, "the arch everywhere") the demo too: its brand kit's logo, as its papers and its portal wear it (the
                  mocked cube went), drawn by the one piece, logo or initial alike */}
              <StudioMarkTile name={studio.name} logo={studio.mark} className={studio.mark ? styles.avatar : `${styles.avatar} ${styles.studioInitial}`} testId="studio-mark" />
              {viewingOther ? <span className={styles.viewerMark}><Avatar name={viewer.name} color={viewer.color} size={20} tooltip={false} /></span> : null}
              {/* (REG-7084) Company's dot, on the block that holds it now — (One Settings, C14) Settings' — the rail's own red dot, at the mark's corner */}
              <BadgeMark look="dot" n={settingsWaits} className={`${styles.badge} ${styles.studioDot}`} dotClass={styles.badgeDot} />
            </span>
            <span className={styles.studio}>
              <span className={styles.studioName} data-testid="studio-name">{studio.name}</span>
              {/* (the calm UI build 2026-10-27 — the audit's 1-38, W-025) the second line is the member signed in, as everywhere else ("Dane · Owner",
                  was the demo's hard-coded "Dane Bruce Lee") */}
              <span className={styles.studioOwner} data-viewing={viewingOther || undefined}>{viewingOther ? `Viewing as ${viewer.name}` : viewer ? `${viewer.name} · ${viewer.role}` : studio.owner}</span>
            </span>
          </button>
        </Tooltip>
        </div>
      </nav>
      <ToolsPopover open={toolsOpen} anchor={toolsRef} onClose={() => setToolsOpen(false)} counts={badges?.tools ? { quotes: badges.tools } : undefined} />
      <ViewAsPopover open={viewAsOpen} anchor={studioRef} onClose={() => setViewAsOpen(false)} team={team} profile studios={studio.studios}
                     places={studioPlaces.map((p) => ({ place: p }))} settingsNote={settingsWaits ? approvalsWords(settingsWaits) : null} />   {/* (pending modules S01) you first — Your profile · (One Settings, C14) its Settings row says what waits there */}
    </div>
  )
}
