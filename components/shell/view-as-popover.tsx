'use client'

import { useCallback, useEffect, useRef, useState, useTransition, type KeyboardEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { anchoredSurface } from '@/lib/motion'
import type { SessionMember } from '@/lib/db/session'
import { viewAs } from '@/app/view-as-actions'
import { setDemoPlan, type DemoPlan } from '@/app/credits/actions'
import { refreshCredits, useCredits } from '@/components/credits/credits-client'
import type { CreditSummary } from '@/lib/credits/model'
import { Avatar } from '@/components/om/avatar'
import { Icon } from '@/components/om/icon'
import { useSnackbar } from '@/components/om/snackbar'
import { Sheet, useSheetLayout } from '@/components/om/sheet'
import menuStyles from '@/components/leads/menus.module.css'
import panel from '@/components/company/company-popover.module.css'
import styles from './view-as-popover.module.css'
import { useRailPopover } from '@/components/shell/rail-popover'
import { RailPanelHead, railPanel } from '@/components/shell/rail-panel'   // (Round 19 — SH-M2 · SH-M5, REG-8195)
import { homeOfRole, onLeads, opensPath } from '@/lib/settings/roles'
import { Switch } from '@/components/ds'
import { setMyAccepting } from '@/app/company/members-actions'   // (pending modules S16)
import { couldnt, refusalOf } from '@/components/leads/tasks/use-run'
import { leaveThen } from '@/components/company/leave-guard'   // (pending modules S30) unsaved edits ask before Sign out
import { signOut } from '@/app/sign-in/actions'   // (pending modules S30)
import { forgetMember, forgetStudio } from '@/lib/auth/forget'
import { openPrototypeStudio } from '@/app/studios/actions'   // (pending modules S31)
import type { StudioChrome } from '@/lib/studios/model'
import type { Place } from '@/lib/menu/model'   // (REG-7084) the places the studio keeps in this menu
import { isSettingsRow } from '@/lib/settings/door'   // (One Settings 2026-11-27, C2 · C3) the studio menu's Settings is the menu's, one page
import { useSettingsDoor } from './settings-door'
import { YourStudios } from '@/components/auth/your-studios'   // (UAT round 2026-11-02, row 648)
import { SALES_DEMO } from '@/lib/demo/sales'
import { useResetPrototype } from '@/components/maison-ai/reset-prototype'   // (the sales demo 2026-11-30, W-02) a sales build's Reset lives in the Demo fold   // (the sales demo 2026-11-30, REG-7471)

/** (REG-705, AI credits Q-41) The studio's plan, for a demo — Upgrade and the upgrade moment, a trial, a failed payment, a studio not counted yet. */
/* (the consistency round 2026-11-25 — REG-6393, A2-21 · A3-17) the lines say what the plan is, never "in the rail" (a phone has none), and fit the
   menu's 288 — "Upgrade in the rail · 30 AI credits a …" was cut */
const DEMO_PLANS: { key: DemoPlan; label: string; help: string }[] = [
  { key: 'free', label: 'Free', help: '30 AI credits a month · Upgrade' },
  { key: 'trial', label: 'Pro — Studio · trial', help: '14 days free, then monthly' },
  { key: 'pro', label: 'Pro — Studio', help: 'The base plan · your AI credits' },
  { key: 'low', label: 'Almost out', help: '15 AI credits left · the warnings' },
  { key: 'past_due', label: 'Payment failed', help: 'Pro in its 14 days of grace' },
  { key: 'not_counting', label: 'Not counted yet', help: 'AI tools free for a month’s notice' },
]
const demoPlanOf = (s: CreditSummary | null): DemoPlan | null => (!s ? null : !s.counting ? 'not_counting' : s.status === 'past_due' ? 'past_due' : s.planId === 'free' ? 'free' : s.status === 'trialing' ? 'trial' : s.planId === 'pro_studio' ? (s.poolState === 'ok' ? 'pro' : 'low') : null)

/** (parity map, FR-040) A View as that moves to another part of the app — an Accounting member to Finance — crosses a route group's layout,
    whose shell (and its snackbar host) is a new one: the sentence rides in this tab's session and the new shell's View as says it once it
    mounts; the rail's and the phone's both look, the first takes it. */
const NOTE_KEY = 'om.viewas.note'
type Note = { message: string; back: string | null }
const keepNote = (n: Note) => { try { sessionStorage.setItem(NOTE_KEY, JSON.stringify(n)) } catch { /* the sentence is a courtesy */ } }
const takeNote = (): Note | null => {
  try {
    const v = sessionStorage.getItem(NOTE_KEY)
    if (!v) return null
    sessionStorage.removeItem(NOTE_KEY)
    const n = JSON.parse(v) as Partial<Note> | null
    return n && typeof n.message === 'string' ? { message: n.message, back: typeof n.back === 'string' ? n.back : null } : null
  } catch { return null }
}

/** (the sales demo 2026-11-30, F17) Whose session this tab started as — the member who signed in. View as moves the session to whoever is picked, so the
    first pick writes who it left; "Back to {them}" then always goes to that member, never to the previous persona. Cleared on sign-out. */
const OWN_KEY = 'om.viewas.own'
const ownOf = (): string | null => { try { return sessionStorage.getItem(OWN_KEY) } catch { return null } }
const keepOwn = (id: string) => { try { if (!sessionStorage.getItem(OWN_KEY)) sessionStorage.setItem(OWN_KEY, id) } catch { /* a courtesy */ } }
const forgetOwn = () => { try { sessionStorage.removeItem(OWN_KEY) } catch { /* a courtesy */ } }

/** "Designer · reports to James" — the second line of a member's row. */
export const memberLine = (m: SessionMember): string => (m.reportsTo ? `${m.role} · reports to ${m.reportsTo}` : m.role)

/**
 * Demo Studio › View as (REG-667, user-directed 2026-09-25 for the UAT; no mock — on the Company panel's chrome, REG-484): the
 * studio's active members with their roles; picking one makes the whole prototype that member (app/view-as-actions.ts). The
 * snackbar offers the way back. ≤767 it is a bottom sheet, opened from More.
 * (pending modules S01) The studio block's menu now leads with you — your avatar and name, Your profile — before View as; on a phone the top
 * bar's avatar opens the same menu as a sheet titled You (More › View as still opens View as alone).
 * (pending modules S30) …and you end with Sign out. View as stays the demo's way to be another member (no code, as before); signing in with
 * a code is sign-in's (/sign-in).
 * (pending modules S43A) "You" here is THIS browser's member (lib/db/session.ts): a browser signed in by a code is its own member, ticked in
 * the list whatever the demo's standing session is. A pick still moves the whole prototype — the standing session's windows — and this browser.
 */
export function ViewAsPopover({ open, anchor, onClose, onBack, team, profile = false, studios = [], places = [], settingsNote = null }: { open: boolean; anchor: RefObject<HTMLElement | null> | null; onClose: () => void; /** (REG-899) the phone sheet's back to More */ onBack?: () => void; team: SessionMember[]
  /** (pending modules S01) the studio block's whole menu — you first (Your profile), then View as: the rail's block and the phone's avatar. More ›
      View as opens View as alone. */
  profile?: boolean
  /** (pending modules S31) the studios on this prototype — the demo's and the ones started here — shown only once one was started */
  studios?: StudioChrome['studios']
  /** (REG-7084) the places the studio keeps in this menu, above Settings (`studioMenuPlaces` — every studio since REG-7194): Marketplace and Reports, each a link
      to its page — (One Settings 2026-11-27, C14) never the menu's Settings, which is this menu's own Settings row */
  places?: readonly { place: Place; note?: string | null }[]
  /** (One Settings 2026-11-27, C14) what waits in Settings, on its row, where the studio keeps the menu's Settings here ("2 approvals") */
  settingsNote?: string | null }) {
  const router = useRouter()
  const pathname = usePathname()
  const snackbar = useSnackbar()
  const sheet = useSheetLayout()
  const [, startTransition] = useTransition()
  const { place } = useRailPopover({ open, anchor, onClose, sheet, align: 'panel' })   // (REG-728) the rail's popovers open one way — (Round 19, SH-M2) the studio menu is the rail panel, full height

  const current = team.find((m) => m.isYou) ?? null
  /* (One Settings 2026-11-27 — C2 · C3) Settings' door, the menu's own: the row this browser last opened, else Profile; on a phone the list */
  const settingsDoor = useSettingsDoor(current?.role ?? null, onClose)
  /* (pending modules S16 — his "build all of them" 2026-10-11; 1.0's top bar: "Open" / "Closed" to new leads, one press, for the member
     themself) your own Open to new leads, under Your profile — the record Company › Members' switch writes (REG-612). Optimistic: the switch
     moves on the press and goes back if the save is refused; the server's answer takes over once the page has refreshed.
     (the restore 2026-10-31 — R-12) back here and in the phone's You sheet, one press from any page; Your profile › New leads (the calm UI
     build's home for it, 1-39) stays a second door to the same switch */
  const serverOpen = current?.acceptingLeads ?? true
  const [openSeen, setOpenSeen] = useState(serverOpen)
  const [openToLeads, setOpenToLeads] = useState(serverOpen)
  if (serverOpen !== openSeen) { setOpenSeen(serverOpen); setOpenToLeads(serverOpen) }
  const setOpen = useCallback(function apply(next: boolean, undoable: boolean) {
    setOpenToLeads(next)
    startTransition(async () => {
      let r: Awaited<ReturnType<typeof setMyAccepting>>
      try { r = await setMyAccepting(next) } catch (e) { setOpenToLeads(!next); snackbar({ key: 'you-accepting', message: couldnt('change whether you take new leads', refusalOf(e)) }); return }
      if ('error' in r) { setOpenToLeads(!next); snackbar({ key: 'you-accepting', message: couldnt('change whether you take new leads', refusalOf(r.error)) }); return }
      router.refresh()
      snackbar({ key: 'you-accepting', message: next ? 'You’re open to new leads' : 'You’re closed to new leads',
        ...(undoable ? { actionLabel: 'Undo', onAction: () => apply(r.before, false) } : {}) })
    })
  }, [router, snackbar, startTransition])
  const flipOpen = () => setOpen(!openToLeads, true)
  const onOpenKey = (e: KeyboardEvent<HTMLDivElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipOpen() } }
  const become = useCallback(function go(m: SessionMember, back: SessionMember | null) {
    startTransition(async () => {
      const r = await viewAs(m.id)
      if (r.error) { snackbar({ message: r.error }); return }
      const message = `Viewing as ${m.name} · ${m.role}`
      /* (parity map, FR-040 — 1.0 landed a bookkeeper on Finance) someone whose role does not open this page goes to their own work; the
         sentence follows them there */
      if (!opensPath(m.role, window.location.pathname)) { keepNote({ message, back: back?.id ?? null }); router.push(homeOfRole(m.role)); return }   // (S44O — C6) the role's own front door
      router.refresh()
      snackbar({
        message,
        ...(back ? { actionLabel: `Back to ${back.name}`, onAction: () => go(back, null) } : {}),
      })
    })
  }, [router, snackbar, startTransition])
  /* (parity map, FR-040) the sentence a View as carried here from another part of the app, said once this shell is up — (pending modules S31)
     looked for once, as the shell mounts: a later re-render of the page being left (a studio switch loads the next page in full) must never
     take the sentence meant for the next one */
  const lookedForNote = useRef(false)
  useEffect(() => {
    if (lookedForNote.current) return
    lookedForNote.current = true
    const n = takeNote()
    if (!n) return
    const back = team.find((x) => x.id === n.back) ?? null
    snackbar({ message: n.message, ...(back ? { actionLabel: `Back to ${back.name}`, onAction: () => become(back, null) } : {}) })
  }, [team, snackbar, become])
  const pick = (m: SessionMember) => {
    onClose()
    if (m.isYou) return
    if (current) keepOwn(current.id)
    const own = ownOf()
    if (own === m.id) forgetOwn()   // back at their own: nothing more to go back to
    become(m, own && own !== m.id ? team.find((x) => x.id === own) ?? current : current)
  }
  /* (pending modules S30 — his "build all of them" 2026-10-11; card onboarding:studio-sign-in, S16's note: Log out's place; 1.0's profile menu
     ended with Sign out) Sign out: unsaved edits ask first (the leave guard), the session ends on the server, this browser forgets what it
     kept for you, and sign-in opens — a full load, so nothing of the studio stays in the page */
  const [leaving, setLeaving] = useState(false)
  const reset = useResetPrototype()
  const [demoOpen, setDemoOpen] = useState(false)   // (the sales demo 2026-11-30, REG-7471) the sales build's Demo fold
  /* (Round 19 — SH-M5, REG-8197) View as and the studio plan are one row each, with a panel of their own inside the menu (a back leads out) */
  const [subView, setSubView] = useState<'viewas' | 'plan' | null>(null)
  const [openSeenFor, setOpenSeenFor] = useState(open)
  if (open !== openSeenFor) { setOpenSeenFor(open); if (!open) setSubView(null) }
  const leave = () => {
    onClose()
    leaveThen(() => {
      setLeaving(true)
      void signOut().then((r) => { forgetMember(); forgetOwn(); window.location.assign(r.to) }, () => { setLeaving(false); snackbar({ message: couldnt('sign you out') }) })
    })
  }
  /* (REG-705) the studio's plan, demo only — the whole prototype follows (the rail's slot plays the upgrade moment on Free → Pro) */
  const credits = useCredits(null)
  const plan = demoPlanOf(credits)
  const pickPlan = (k: DemoPlan) => {
    onClose()
    if (k === plan) return
    startTransition(async () => {
      const r = await setDemoPlan(k)
      if ('error' in r) { snackbar({ message: r.error }); return }
      await refreshCredits()
      router.refresh()
      snackbar({ key: 'demo-plan', message: `Studio plan: ${r.label}` })
    })
  }
  const plans = (
    <>
    <div className={panel.group} role="group" aria-label="Studio plan (demo)" data-testid="demo-plan">
      {/* (the consistency round 2026-11-25 — REG-6393) the Studio and View as groups' own title: its name and the house "Demo only" tag */}
      <span className={styles.titleRow} data-testid="demo-plan-title"><span className={panel.title}>Studio plan</span><span className={panel.soon}>Demo</span></span>
      {DEMO_PLANS.map((p) => (
        <button key={p.key} type="button" role="menuitemradio" aria-checked={plan === p.key} className={panel.row} data-on={plan === p.key || undefined} onClick={() => pickPlan(p.key)}>
          <span className={panel.glyph}><Icon name="diamond" size={20} weight={300} /></span>
          <span className={panel.text}>
            <span className={panel.label}>{p.label}</span>
            <span className={styles.helpLine}>{p.help}</span>
          </span>
          {plan === p.key ? <Icon name="check" size={20} weight={300} /> : null}
        </button>
      ))}
    </div>
    </>
  )

  /* (pending modules S31 — his "build all of them" 2026-10-11; card onboarding:studio-sign-up) the studios on this prototype, demo only as View
     as is: one is open at a time; picking another opens it as its own session (lib/studios/registry.ts) — a full load, so nothing of the one
     before stays in the page; the sentence follows to the new shell */
  const [switching, setSwitching] = useState<string | null>(null)
  const pickStudio = (key: string) => {
    onClose()
    const s = studios.find((x) => x.key === key)
    if (!s || s.open || switching) return
    leaveThen(() => {
      setSwitching(key)
      /* (the studio switch 2026-11-24) the page you're on rides along: between the demo and Urban Home Design you land on it in the other */
      void openPrototypeStudio({ key, from: `${window.location.pathname}${window.location.search}` }).then((r) => {
        if ('error' in r) { setSwitching(null); snackbar({ message: couldnt('switch studios', r.error) }); return }
        forgetStudio()
        keepNote({ message: `Switched to ${r.name}`, back: null })
        window.location.assign(r.to)
      }, () => { setSwitching(null); snackbar({ message: couldnt('switch studios') }) })
    })
  }
  /* (the studio switch 2026-11-24 — lane PU, Vicky: "Demo Studio = OpenMaison's default; Urban Home Design = their settings", switched from the
     studio block's menu) the group leads the demo's tools, above View as, under its own title as View as is — the demo ("OpenMaison's standard")
     and Urban Home Design ("Their settings") always, a studio started here after them */
  const studioTitle = <span className={styles.titleRow}><span className={panel.title}>Studio</span><span className={panel.soon}>Demo</span></span>
  const studioGroup = studios.length ? (
    <>
    <div className={panel.group} role="group" aria-label="Studio (demo)" data-testid="demo-studios">
      {studioTitle}
      {studios.map((st) => (
        <button key={st.key} type="button" role="menuitemradio" aria-checked={st.open} className={panel.row} data-on={st.open || undefined} onClick={() => pickStudio(st.key)} disabled={!!switching} data-studio={st.key}>
          <span className={panel.glyph}><Icon name="storefront" size={20} weight={300} /></span>
          <span className={panel.text}>
            <span className={panel.label}>{switching === st.key ? `Opening ${st.name}…` : st.name}</span>
            <span className={styles.helpLine}>{st.line}</span>
          </span>
          {st.open ? <Icon name="check" size={20} weight={300} /> : null}
        </button>
      ))}
    </div>
    </>
  ) : null

  const list = (
    <div className={panel.group} role="group" aria-label="Members">
      {team.map((m) => (
        <button key={m.id} type="button" role="menuitemradio" aria-checked={m.isYou} className={panel.row} data-on={m.isYou || undefined} onClick={() => pick(m)}>
          <Avatar name={m.name} color={m.color} size={36} tooltip={false} />
          <span className={panel.text}>
            <span className={panel.label}>{m.name}</span>
            <span className={styles.helpLine}>{memberLine(m)}</span>
          </span>
          {m.isYou ? <Icon name="check" size={20} weight={300} /> : null}
        </button>
      ))}
    </div>
  )
  const head = (
    <>
      <p className={styles.help}>See the app as another member of the studio — the leads they see and what they may do.</p>
    </>
  )
  /* (Round 19 — SH-M5, REG-8197; Vicky 2026-12-03 "go ahead with all your recommendations") the menu by frequency: you · Open to new leads · Settings ·
     Reports · Marketplace, a rule, then the demo's own (Studio, View as, the plan, Reset), Sign out last. The places come in the order Reports, Marketplace. */
  const ordered = [...places].sort((a, b) => Number(b.place.key === 'reports') - Number(a.place.key === 'reports'))
  const planWord = DEMO_PLANS.find((x) => x.key === plan)?.label ?? null
  /* (pending modules S01 — 1.0's profile menu › Your Profile) who you are, and the way to your profile */
  const you = profile && current ? (
    <>
      <div className={panel.group} role="group" aria-label="You" data-testid="you-group">
        <Link href="/profile" role="menuitem" className={panel.row} aria-current={pathname === '/profile' ? 'page' : undefined} onClick={onClose} data-testid="open-profile">
          <Avatar name={current.name} color={current.color} size={36} tooltip={false} />
          <span className={panel.text}>
            <span className={panel.label}>{current.name}</span>
            <span className={styles.helpLine}>Your profile</span>
          </span>
          <Icon name="chevron_right" size={20} weight={300} />
        </Link>
        {/* (pending modules S16) your own Open to new leads — a checkbox row whose mark is the DS switch (the house DropdownItem's rule for a
            row that draws its own mark); the switch is the row's picture only (inert), the row takes the press, ↵ and Space */}
        {onLeads(current.role) ? (
          <div role="menuitemcheckbox" aria-checked={openToLeads} tabIndex={0} className={panel.row} onClick={flipOpen} onKeyDown={onOpenKey}
               aria-label="Open to new leads" aria-describedby="you-accepting-help" data-testid="you-accepting">
            <span className={panel.glyph}><Icon name="person_add" size={20} weight={300} /></span>
            <span className={panel.text}>
              <span className={panel.label}>Open to new leads</span>
              <span className={styles.helpLine} id="you-accepting-help">{openToLeads ? 'Suggested for new leads' : 'Not suggested for leads'}</span>
            </span>
            <span className={styles.switchMark} inert aria-hidden><Switch size="sm" isSelected={openToLeads} aria-label="Open to new leads" /></span>
          </div>
        ) : null}
        {/* (the menu, 2026-11-19 — REG-5476) the studio's rules, from the block's menu. (One Settings 2026-11-27 — C2 · C3) the same Settings as the menu's:
            its door (the row last opened, else Profile; the list on a phone), marked on every row of its list; where the studio keeps the menu's
            Settings here (C14), it says what waits there in Company's row's quiet words */}
        <Link {...settingsDoor} role="menuitem" className={panel.row} aria-current={isSettingsRow(pathname) ? 'page' : undefined} data-testid="open-settings">
          <span className={panel.glyph}><Icon name="settings" size={20} weight={300} fill={isSettingsRow(pathname)} /></span>
          <span className={panel.text}><span className={panel.label}>Settings</span></span>
          {settingsNote ? <span className={panel.await} data-testid="studio-menu-company-note">{settingsNote}</span> : null}
        </Link>
        {/* (REG-7084) Reports and Marketplace, each going to its page — (One Settings, C14) never the menu's Settings, which is the row above */}
        {ordered.map(({ place: p, note }) => {
          const here = !!p.href && (pathname === p.href || pathname.startsWith(`${p.href}/`))
          return (
            <Link key={p.key} href={p.href ?? '/'} role="menuitem" className={panel.row} aria-current={here ? 'page' : undefined} onClick={onClose} data-testid={`studio-menu-${p.key}`}>
              <span className={panel.glyph}><Icon name={p.icon} size={20} weight={300} fill={here} /></span>
              <span className={panel.text}><span className={panel.label}>{p.label}</span></span>
              {note ? <span className={panel.await} data-testid={`studio-menu-${p.key}-note`}>{note}</span> : null}
            </Link>
          )
        })}
      </div>
      <YourStudios studios={studios} onClose={onClose} />   {/* (UAT round 2026-11-02, row 648) a person in several studios switches here */}
    </>
  ) : null
  /* (pending modules S30) Sign out — the last row of the menu, whatever else is on it */
  const signOutRow = profile && current ? (
    <div className={panel.group} role="group" aria-label="Sign out">
      <button type="button" role="menuitem" className={panel.row} onClick={leave} disabled={leaving} data-testid="sign-out">
        <span className={panel.glyph}><Icon name="logout" size={20} weight={300} /></span>
        <span className={panel.text}><span className={panel.label}>{leaving ? 'Signing out…' : 'Sign out'}</span></span>
      </button>
    </div>
  ) : null
  /* (the sales demo 2026-11-30, REG-7471) a sales build folds the demo's rows under one closed "Demo" row — the calm build's fold (its test id,
     so every probe's `openDemo` opens it), for that build only; `folded` false = the rows stand open */
  const folded = SALES_DEMO && !demoOpen
  const demoFold = SALES_DEMO ? (
    <button type="button" role="menuitem" className={panel.row} aria-expanded={demoOpen} onClick={() => setDemoOpen((o) => !o)} data-testid="demo-fold">
      <Icon name={demoOpen ? 'expand_less' : 'expand_more'} size={20} weight={300} />
      <span className={panel.text}><span className={panel.label}>Demo</span></span>
    </button>
  ) : null
  /* (Round 19 — SH-M5, REG-8197) the demo's own rows, one row each: View as · {who you are now} ›, and Studio plan · {which} › — each opens its own panel in
     this menu; Reset leaves Maison AI's sheet for here (a sales build keeps its own word, "Reset demo data" — REG-7471) *(invented copy: "Reset prototype to base"
     is the sheet's own word; the row's lines are "View as · {name}" and "Studio plan · {plan}")* */
  const rowTail = <Icon name="chevron_right" size={20} weight={300} />
  const demoRows = (
    <div className={panel.group} role="group" aria-label="Demo" data-testid="demo-rows">
      <button type="button" role="menuitem" aria-haspopup="true" className={panel.row} onClick={() => setSubView('viewas')} data-testid="demo-viewas-open">
        <span className={panel.glyph}><Icon name="visibility" size={20} weight={300} /></span>
        <span className={panel.text}><span className={panel.label}>{current ? `View as · ${current.name}` : 'View as'}</span></span>
        {rowTail}
      </button>
      {planWord ? (
        <button type="button" role="menuitem" aria-haspopup="true" className={panel.row} onClick={() => setSubView('plan')} data-testid="demo-plan-open">
          <span className={panel.glyph}><Icon name="diamond" size={20} weight={300} /></span>
          <span className={panel.text}><span className={panel.label}>{`Studio plan · ${planWord}`}</span></span>
          {rowTail}
        </button>
      ) : null}
      <button type="button" role="menuitem" className={panel.row} onClick={() => { onClose(); reset.ask() }} data-testid="demo-reset">
        <span className={panel.glyph}><Icon name="restart_alt" size={20} weight={300} /></span>
        <span className={panel.text}><span className={panel.label}>{SALES_DEMO ? 'Reset demo data' : 'Reset prototype to base'}</span></span>
      </button>
    </div>
  )
  const mainBody = (
    <>
      {you}
      {you ? <div className={menuStyles.divider} role="separator" /> : null}
      {demoFold}
      {folded ? null : <>{studioGroup}{demoRows}</>}
      {signOutRow ? <><div className={menuStyles.divider} role="separator" />{signOutRow}</> : null}
    </>
  )
  const viewAsBody = <>{head}{list}</>
  const subTitle = subView === 'plan' ? 'Studio plan' : 'View as'
  const subBody = subView === 'plan' ? plans : viewAsBody
  if (typeof document === 'undefined') return null
  if (sheet) {
    return (
      <>
      <Sheet open={open} onClose={onClose} onBack={subView ? () => setSubView(null) : onBack} title={subView ? subTitle : you ? 'You' : 'View as'} label={subView ? subTitle : you ? 'You' : 'View as'} role="menu">
        {/* (pending modules S01) from the phone's avatar: you, the studio, View as, Sign out last (Round 19 — SH-M4) */}
        <div className={panel.sheetBody}>{subView ? subBody : mainBody}</div>
      </Sheet>
      {reset.dialog}
      </>
    )
  }
  return createPortal(
    <>
    <AnimatePresence>
      {open ? (
        <motion.div ref={place} className={railPanel.panel} role="menu" aria-label={subView ? subTitle : 'View as'} data-om-menu data-testid="studio-menu"
                    variants={anchoredSurface} initial="initial" animate="animate" exit="exit" style={{ position: 'fixed', zIndex: 130, ['--rail-panel-w' as string]: '320px' }}>
          <RailPanelHead title={subView ? subTitle : you ? 'You' : 'View as'} onClose={onClose} onBack={subView ? () => setSubView(null) : undefined} />
          <div className={`${railPanel.body} ${styles.panelBody}`}>{subView ? subBody : mainBody}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
    {reset.dialog}
    </>,
    document.body,
  )
}
