'use client'

import { InfoTip } from '@/components/om/info-tip'   // (REG-7169) what the Settings ticks open
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Reorder, useDragControls } from 'motion/react'
import { Button, Checkbox, Switch } from '@/components/ds'
import { Chips } from '@/components/om/chips'
import { ChoiceCard } from '@/components/om/choice-card'
import { Dialog } from '@/components/om/dialog'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { ReadOnlyScope } from '@/components/om/read-only'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { useComingSoon, useSnackbar } from '@/components/om/snackbar'
import { DropdownItem } from '@/components/leads/dropdown'
import { couldnt } from '@/components/leads/tasks/use-run'
import { navOf, railItemOpens } from '@/components/shell/app-rail'
import { IN_APPS_WORDS, MENU_CARDS, dashboardSwitchLine, menuModuleHelp } from '@/lib/settings/copy'
import { moduleLinks, settingsHref } from '@/lib/settings/modules'
import { opensPath } from '@/lib/settings/roles'
import {
  IN_APPS, IN_STUDIO_MENU, inStudioMenu, knobOf, settingsInStudioMenu, studioMenuKeys, MAX_LINES, inApps, MENU_ROLES, NAME_CHOICES, PLACES, projectHomeKey, projectPageOf, listsOpenOnOf, type ListsOpenOn, isNamed, withName, type NamedPlace, opensOnFor, tabShows, withOpensOn, withTab, type TabKind, ROLE_PLURAL, TICKED_ROLES, footPlaces, homeChoices, homeable, isDefaultMenu, isLineKey, isPlaceKey, lineCount, menuHome,
  menuRefusal, menuRows, movable, parseMenu, placeOn, placeShows, roleTick, withDashboardAuto, withDot, withHome, withLine, withOn, withOrder,
  withTick, withZone, withoutLine, DEFAULT_MENU, type LineKey, type MenuConfig, type MenuRole, type MenuState, type PlaceKey, type Slot, type TickedRole,
} from '@/lib/menu/model'
import { ModuleHead } from './module-head'
import { saveMenu } from './menu-actions'
import { setOwnKnob } from './knob-actions'
import { withKnob, type StudioKnobs } from '@/lib/studios/knobs'
import { MenuRoleRows } from './menu-role-rows'   // (REG-5471) the two place rows from Roles & access
import { leadTabRows, projectTabRows } from '@/lib/menu/tabs'   // (the menu's tabs, REG-5470)
import type { StudioRules } from '@/lib/settings/permissions'
import type { RoleTable } from '@/lib/settings/role-resolve'
import rolesCss from './studio-settings.module.css'   // the area captions that fold, as Roles & access draws them
import styles from './settings.module.css'
import own from './menu-settings.module.css'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

type TeamMember = { id: string; name: string; role: string; isActive?: boolean | null }

/* the roles a member can hold, in the menu's words — Accounting's home is the app's own (the books), so its row is read only */
const HOME_ROLES: readonly MenuRole[] = ['Owner', 'Admin', 'Manager', 'Designer', 'Marketing']
const homeOpens = (r: MenuRole) => (path: string) => opensPath(r, path)

/**
 * (the menu, 2026-11-19 — REG-5460…, Urban Home's feedback; Vicky's calls of 18–19 Nov: report https://claude.ai/artifact/Wa2PSFALJcUKSJ3Z7Y2XLw,
 * tab "1 · The menu" › "Settings › Menu, updated") **Settings › Menu** — the one home of which places each role sees on the menu, in what
 * order and with which lines, where each role lands, and which places wear their dot. Three parts, as drawn: Home page (with the Dashboard's
 * switch), the menu itself (drag a place or a line; a tick per place and role — Owners fixed, Marketing and Accounting the app's own; a row's ⋮),
 * and the menu as any role sees it. Every change saves at once and says who it touches, with Undo; the server checks it again (a role keeps its
 * home page and at least one page). Owners and Admins change it; everyone else reads it. *(invented copy: the page's words)*
 */
export function MenuSettings({ state, team, canManage, studio, roleTable, editsRoles = false, rules }: { state: MenuState; team: TeamMember[]; canManage: boolean; studio: string
  /** (REG-5471) the roles table and the studio's rules — the two place rows moved here from Roles & access */
  roleTable?: RoleTable; editsRoles?: boolean; rules?: StudioRules }) {
  const snackbar = useSnackbar()
  const comingSoon = useComingSoon()
  /* the page's own copy — a change shows at once and is put back if the server refuses; a newer one from the server replaces it */
  const [cfg, setCfg] = useState<MenuConfig>(state.config)
  const [seen, setSeen] = useState(state)
  if (seen !== state) { setSeen(state); setCfg(state.config) }
  const facts = state.facts
  /* (the studio knobs 2026-11-27, lane KP — REG-7004 · 7005) the studio's knobs ride with its menu: a project's page is read from them (OpenMaison
     sets it, Qanvast Ops › Studios) and the lists' choice is written to them — the page's own copy, shown at once and put back on a refusal */
  const [knobs, setKnobs] = useState<StudioKnobs>(state.knobs ?? {})
  const [seenKnobs, setSeenKnobs] = useState(state.knobs)
  if (seenKnobs !== state.knobs) { setSeenKnobs(state.knobs); setKnobs(state.knobs ?? {}) }
  const s: MenuState = { config: cfg, facts, knobs }
  const [as, setAs] = useState<MenuRole>('Designer')

  const active = team.filter((m) => m.isActive !== false)
  const count = (r: MenuRole) => active.filter((m) => m.role === r).length
  const who = (r: MenuRole) => { const n = count(r); return n ? `${n} ${n === 1 ? r : ROLE_PLURAL[r]}` : ROLE_PLURAL[r] }
  const members = (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`
  /* who a change to one place reaches: the members who see it on one side of the change and not the other */
  const seesPlace = (st: MenuState, k: PlaceKey, role: string) => placeShows(st, k, role) && (!PLACES[k].href || opensPath(role, PLACES[k].href!))
  const reached = (before: MenuConfig, after: MenuConfig, k: PlaceKey) => active.filter((m) => seesPlace({ config: before, facts }, k, m.role) !== seesPlace({ config: after, facts }, k, m.role)).length
  /* a role whose landing moved with the change — said after the change's own words */
  const landing = (before: MenuConfig, after: MenuConfig) => {
    for (const r of HOME_ROLES) {
      if (!count(r)) continue
      const a = menuHome(r, { config: before, facts }), b = menuHome(r, { config: after, facts })
      if (a !== b) { const p = Object.values(PLACES).find((x) => x.href === b); if (p) return ` — ${ROLE_PLURAL[r]} now land on ${p.label}` }
    }
    return ''
  }

  const commit = async (next: MenuConfig, words: string, sayLanding = true) => {
    if (!canManage) return
    const prev = cfg
    const no = menuRefusal(next, facts, undefined, knobs)
    if (no) { snackbar({ key: 'menu', message: no }); return }
    setCfg(next)
    try {
      const r = await saveMenu({ config: next })
      if ('error' in r) { setCfg(prev); snackbar({ key: 'menu', message: r.error }); return }
      snackbar({
        key: 'menu', message: `${words}${sayLanding ? landing(prev, next) : ''}`, actionLabel: 'Undo',
        onAction: () => {
          setCfg(prev)
          void saveMenu({ config: prev }).then((u) => { if ('error' in u) { setCfg(next); snackbar({ key: 'menu', message: u.error }) } }, () => { setCfg(next); snackbar({ key: 'menu', message: couldnt('put the menu back') }) })
        },
      })
    } catch { setCfg(prev); snackbar({ key: 'menu', message: couldnt('save the menu') }) }
  }

  /* ── the changes, each in the words that say who it reaches ── */
  const tick = (k: PlaceKey, r: TickedRole, v: boolean) => commit(withTick(cfg, k, r, v), `${PLACES[k].label} ${v ? 'shown to' : 'hidden from'} ${who(r)}`)
  const turn = (k: PlaceKey, v: boolean) => {
    const next = withOn(cfg, k, v), n = reached(cfg, next, k)
    void commit(next, IN_APPS.includes(k) ? (v ? IN_APPS_WORDS.onMenu(PLACES[k].label) : IN_APPS_WORDS.inApps(PLACES[k].label)) : `${PLACES[k].label} ${v ? 'on' : 'off'} for ${members(n)}`)
  }
  const setHome = (r: MenuRole, k: PlaceKey) => commit(withHome(cfg, r, k), `${ROLE_PLURAL[r]} land on ${PLACES[k].label}`, false)
  const homeForAll = (k: PlaceKey) => {
    let next = cfg
    const roles = HOME_ROLES.filter((r) => homeChoices(s, r, homeOpens(r)).includes(k))
    for (const r of roles) next = withHome(next, r, k)
    void commit(next, `${PLACES[k].label} is the home page for ${roles.map((r) => ROLE_PLURAL[r]).join(', ').replace(/, ([^,]*)$/, ' and $1')}`, false)
  }
  const dot = (k: PlaceKey, v: boolean) => commit(withDot(cfg, k, v), v ? `${PLACES[k].label} shows its dot again` : `${possessive(PLACES[k].label)} dot is off — the place stays`)
  const zone = (k: PlaceKey, z: 'top' | 'foot') => commit(withZone(cfg, k, z), `${PLACES[k].label} moved to the ${z === 'top' ? 'top' : 'foot'} of the menu`)
  const addLine = () => commit(withLine(cfg), 'Line added at the end — drag it into place')
  const dropLine = (key: LineKey) => commit(withoutLine(cfg, key), 'Line removed')
  const auto = (v: boolean) => commit(withDashboardAuto(cfg, v), v ? MENU_CARDS.dashboard.autoOn : MENU_CARDS.dashboard.autoOff)   // (the menu default, 2026-11-23 — REG-6120) off = from the first day
  const reset = () => commit(parseMenu(DEFAULT_MENU), `OpenMaison’s menu is back for ${members(active.length)}`)   // (the standard page 2026-11-25) its project page and lists too: the standard, the open ones
  /* (the menu's tabs, REG-5470) a tab per role, and where a record opens */
  /* (the standard page 2026-11-25) the studio's project page — the one on this page, changing with its choice before it is saved */
  const page = projectPageOf(s)
  const tabLabel = (kind: TabKind, key: string) => key ? ((kind === 'lead' ? leadTabRows() : projectTabRows(page)).find((t) => t.key === key)?.label ?? key) : kind === 'project' && page === 'schedule' ? 'Schedule' : 'Overview'
  const tickTab = (kind: TabKind, key: string, r: TickedRole, v: boolean) =>
    commit(withTab(cfg, kind, key, r, v), `${kind === 'lead' ? 'A lead’s' : 'A project’s'} ${tabLabel(kind, key)} tab ${v ? 'shown to' : 'hidden from'} ${who(r)}`, false)
  const setOpensOn = (kind: TabKind, r: MenuRole, key: string) =>   /* (the project page 2026-11-24) a project's home is its default — nothing kept (the Overview on the standard page, the Schedule on Schedule first) */
    commit(withOpensOn(cfg, kind, r, key && !(kind === 'project' && key === projectHomeKey(s)) ? key : null), `${ROLE_PLURAL[r]}’ ${kind === 'lead' ? 'leads' : 'projects'} open on ${tabLabel(kind, key)}`, false)
  const [leadTabsOpen, setLeadTabsOpen] = useState(false)
  /* (the standard page 2026-11-25 — REG-6462 · 6463) the two studio settings: where the Leads and Projects listings open, and a project's page —
     OpenMaison's standard by default, a studio's own ask behind them (REG-6453); Owners and Admins, the server checks it again, Undo as every change */
  const lists = listsOpenOnOf(s)
  /* (the studio knobs 2026-11-27 — REG-7005) the lists' choice is the Owner's knob `lists.open_on` (app/settings/knob-actions.ts — it takes only
     the knobs a studio sets itself); (REG-7004) a project's page is no longer set here: OpenMaison sets it for the studio, this page reads it */
  const writeLists = async (v: ListsOpenOn, undo: ListsOpenOn | null) => {
    if (!canManage) return
    const prev = knobs
    setKnobs(withKnob(withKnob(prev, 'lists.open_on', null), 'lists.open_on', v))
    try {
      const r = await setOwnKnob({ key: 'lists.open_on', value: v })
      if ('error' in r) { setKnobs(prev); snackbar({ key: 'menu', message: r.error }); return }
      setKnobs(r.menu.knobs ?? {})
      const words = v === 'open' ? MENU_CARDS.lists.saidOpen : MENU_CARDS.lists.saidAll
      snackbar(undo ? { key: 'menu', message: words, actionLabel: 'Undo', onAction: () => { void writeLists(undo, null) } } : { key: 'menu', message: words })
    } catch { setKnobs(prev); snackbar({ key: 'menu', message: couldnt('save where the lists open') }) }
  }
  const setLists = (v: ListsOpenOn) => { if (v !== lists) void writeLists(v, lists) }
  /* Call it…: one of OpenMaison's words for the place (REG-5469) */
  const [calling, setCalling] = useState<NamedPlace | null>(null)
  const callIt = (k: NamedPlace, key: string) => {
    const from = PLACES[k].label, to = NAME_CHOICES[k].find((n) => n.key === key)?.place ?? from
    setCalling(null)
    if (to !== from) void commit(withName(cfg, k, key), `${from} reads ${to} now, everywhere it’s named`, false)
  }

  /* the drag: the rows move under the pointer, the order saves on the drop (or on each arrow press of a handle) */
  const [draft, setDraft] = useState<{ top: Slot[]; foot: Slot[] } | null>(null)
  const top = draft?.top ?? cfg.top
  /* (REG-7084 · REG-7194) a place the studio keeps in the studio menu (Marketplace, Reports, Settings — every studio) is listed under "In the studio menu", not in the top's order; it
     keeps its place in the stored order, so a drag or a nudge of the others never moves it */
  const held = (x: Slot) => !isLineKey(x) && (inStudioMenu(s, x) || (x === 'qanvast-ops' && knobOf('qanvastPartner', s) === 'off'))   /* (the sales demo 2026-11-30, W-01) a studio that isn't a Qanvast partner never lists the place */
  const withHeld = (shown: readonly Slot[], full: readonly Slot[]): Slot[] => { const q = [...shown]; return full.map((x) => (held(x) ? x : q.shift() ?? x)) }
  const topShown = top.filter((x) => !held(x))
  const footMoving = (draft?.foot ?? cfg.foot).filter((k) => isPlaceKey(k) && !PLACES[k].fixed)
  const footFixed = cfg.foot.filter((k) => PLACES[k].fixed)
  const drop = () => {
    if (!draft) return
    const next = withOrder(withOrder(cfg, 'top', draft.top), 'foot', draft.foot)
    setDraft(null)
    if (JSON.stringify(next) !== JSON.stringify(cfg)) void commit(next, 'The new order shows for everyone')
  }
  const nudge = (z: 'top' | 'foot', slot: Slot, dir: -1 | 1) => {
    const list = z === 'top' ? cfg.top.filter((x) => !held(x)) : cfg.foot.filter((k) => !PLACES[k].fixed)
    const i = list.indexOf(slot as PlaceKey), j = i + dir
    if (i < 0 || j < 0 || j >= list.length) return
    list.splice(i, 1); list.splice(j, 0, slot as PlaceKey)
    void commit(withOrder(cfg, z, z === 'top' ? withHeld(list, cfg.top) : list), 'The new order shows for everyone')
  }

  const placeRow = (k: PlaceKey, z: 'top' | 'foot', drag: boolean) => (
    <PlaceRow key={k} k={k} s={s} drag={drag && canManage} onDrop={drop} onNudge={(d) => nudge(z, k, d)}
              tick={(r, v) => { void tick(k, r, v) }} counts={count} canManage={canManage}
              menu={!canManage ? null : <RowMenu k={k} s={s} onCallIt={() => { if (isNamed(k)) setCalling(k); else comingSoon() }} onHomeAll={() => homeForAll(k)} onDot={(v) => { void dot(k, v) }} onZone={(z2) => { void zone(k, z2) }}
                             onTurn={(v) => turn(k, v)} />} onTurnOn={() => turn(k, true)} />
  )

  return (
    <section className={styles.panel} aria-labelledby="settings-menu-title" data-testid="settings-menu">
      <ModuleHead id="settings-menu-title" title="Menu" help={menuModuleHelp(studio)} readOnly={!canManage} links={moduleLinks('menu', settingsHref('menu'))} />

      {/* ── Home page ── */}
      <div className={styles.setting} id="menu-home" data-testid="menu-home">
        <div className={styles.settingHead}>
          <span className={styles.settingTitle}>{MENU_CARDS.home.title}</span>
          <span className={styles.settingHelp}>{MENU_CARDS.home.help}</span>
        </div>
        <ReadOnlyScope readOnly={!canManage}>
          <div className={`${styles.eventTable} ${own.homes}`} role="table" aria-label={MENU_CARDS.home.title} data-card-table="">
            <div className={`${styles.eventHead} ${own.homeTrack}`} role="row">
              <span role="columnheader">Role</span>
              <span role="columnheader">Lands on</span>
              <span role="columnheader">A lead opens on</span>
              <span role="columnheader">A project opens on</span>
            </div>
            {HOME_ROLES.map((r) => {
              const choices = homeChoices(s, r, homeOpens(r))
              const now = Object.values(PLACES).find((p) => p.href === menuHome(r, s))
              return (
                <div key={r} className={`${styles.eventRow} ${own.homeTrack}`} role="row" data-testid={`menu-home-${r}`}>
                  <span role="cell" className={styles.eventName}><span><span>{ROLE_PLURAL[r]}{count(r) ? ` · ${count(r)}` : ''}</span>{r === 'Marketing' ? <span className={styles.eventHelp}>From the pages their work opens</span> : null}</span></span>
                  <span role="cell" className={own.homeCell}>
                    <TextField label={`${ROLE_PLURAL[r]} land on`} hideLabel mode="select" value={now?.label ?? ''} options={choices.map((k) => PLACES[k].label)}
                               onChange={(v) => { const k = choices.find((c) => PLACES[c].label === v); if (k && k !== now?.key) void setHome(r, k) }} />
                  </span>
                  <OpensOn kind="lead" r={r} s={s} label={tabLabel} onPick={(k) => { void setOpensOn('lead', r, k) }} />
                  <OpensOn kind="project" r={r} s={s} label={tabLabel} onPick={(k) => { void setOpensOn('project', r, k) }} />
                </div>
              )
            })}
            <div className={`${styles.eventRow} ${own.homeTrack}`} role="row" data-testid="menu-home-Accounting">
              <span role="cell" className={styles.eventName}><span><span>{ROLE_PLURAL.Accounting}{count('Accounting') ? ` · ${count('Accounting')}` : ''}</span><span className={styles.eventHelp}>Set by OpenMaison: Accounting works in the books</span></span></span>
              <span role="cell" className={own.fixedHome}>{placeShows(s, 'dashboard', 'Accounting') ? 'Dashboard' : 'Finance › Needs your attention'}</span>
              <span role="cell" className={own.fixedHome} data-label="A lead opens on">—</span>
              <span role="cell" className={own.fixedHome} data-label="A project opens on">Payments</span>
            </div>
          </div>
          <label className={`${styles.switchRow} ${own.auto}`} data-testid="menu-dashboard-auto">
            <Switch size="sm" isSelected={cfg.dashboardAuto} isDisabled={!canManage} onChange={(v: boolean) => { void auto(v) }} aria-label={MENU_CARDS.dashboard.label} />
            <span><span>{MENU_CARDS.dashboard.label}</span> <span className={styles.settingHelp}>· {dashboardSwitchLine(cfg.on.dashboard, facts.hasProject)}</span></span>
          </label>
          {/* (the standard page 2026-11-25 — REG-6463) where the Leads and Projects listings open: the open ones (OpenMaison's standard) or all of them */}
          <div className={styles.switchGroup} data-testid="menu-lists-open-on" data-value={lists}>
            <span className={styles.reasonLabel}>{MENU_CARDS.lists.label}</span>
            <Chips label={MENU_CARDS.lists.label} value={lists} onChange={(v) => setLists(v as ListsOpenOn)} disabled={!canManage}
                   options={[{ value: 'open', label: MENU_CARDS.lists.open }, { value: 'all', label: MENU_CARDS.lists.all }]} testId="menu-lists-open-on-chips" />
            <span className={styles.settingHelp}>{MENU_CARDS.lists.help}</span>
          </div>
        </ReadOnlyScope>
      </div>

      {/* ── The menu, and the menu as a role sees it ── */}
      <div className={styles.setting} id="menu-places" data-testid="menu-places">
        <div className={styles.settingHead}>
          <span className={styles.settingTitle}>{MENU_CARDS.menu.title}</span>
          <span className={styles.settingHelp}>{MENU_CARDS.menu.help}</span>
        </div>
        <div className={own.layout}>
          <div className={own.main}>
            {canManage ? (
              <div className={own.bar}>
                <Button variant="primary" appearance="text" iconStart={<Icon name="add" size={20} />} onPress={() => { void addLine() }} isDisabled={lineCount(cfg) >= MAX_LINES} data-testid="menu-add-line">Add a line</Button>
                <Button variant="primary" appearance="text" onPress={() => { void reset() }} isDisabled={isDefaultMenu(cfg)} data-testid="menu-reset">Put back OpenMaison’s menu</Button>
              </div>
            ) : null}
            <ReadOnlyScope readOnly={!canManage}>
              <div className={own.scroll}>
                <div className={`${styles.eventTable} ${own.table}`} role="table" aria-label={MENU_CARDS.menu.title} data-card-table="">
                  <div className={`${styles.eventHead} ${own.track}`} role="row">
                    <span role="columnheader">Place</span>
                    <span role="columnheader" className={styles.eventCol}>Owners{count('Owner') ? ` · ${count('Owner')}` : ''}</span>
                    {TICKED_ROLES.map((r) => <span key={r} role="columnheader" className={styles.eventCol}>{ROLE_PLURAL[r]}{count(r) ? ` · ${count(r)}` : ''}</span>)}
                    <span role="columnheader" className={own.actionsHead}><span className={styles.srOnly}>More</span></span>
                  </div>
                  <div role="rowgroup" aria-label="Top of the menu">
                    <div className={own.caption} role="row" data-card-caption=""><span role="cell">Top of the menu</span></div>
                    <Reorder.Group as="div" axis="y" values={topShown} onReorder={(v: Slot[]) => setDraft({ top: withHeld(v, top), foot: draft?.foot ?? cfg.foot })} className={own.group}>
                      {topShown.map((slot) => isLineKey(slot)
                        ? <LineRow key={slot} slot={slot} canManage={canManage} onDrop={drop} onNudge={(d) => nudge('top', slot, d)} onRemove={() => { void dropLine(slot) }} />
                        : placeRow(slot, 'top', true))}
                    </Reorder.Group>
                  </div>
                  <div role="rowgroup" aria-label="Foot of the menu">
                    <div className={own.caption} role="row" data-card-caption=""><span role="cell">Foot of the menu</span></div>
                    <Reorder.Group as="div" axis="y" values={footMoving} onReorder={(v: Slot[]) => setDraft({ top: draft?.top ?? cfg.top, foot: [...v, ...footFixed] })} className={own.group}>
                      {footMoving.map((k) => placeRow(k as PlaceKey, 'foot', true))}
                    </Reorder.Group>
                    {footFixed.filter((k) => !IN_STUDIO_MENU.includes(k)).map((k) => placeRow(k, 'foot', false))}
                  </div>
                  {/* (REG-5476) Settings sits in the studio block's menu, above Sign out — (REG-7084) with Marketplace and Company above it, where the
                      studio keeps them there. (One Settings 2026-11-27 — C14) Company is the menu's Settings: where the studio keeps it here it IS the
                      studio menu's one Settings row (its ticks and ⋮, its line saying so) — never "Settings" twice in this group */}
                  <div role="rowgroup" aria-label="In the studio menu">
                    <div className={own.caption} role="row" data-card-caption=""><span role="cell">In the studio menu</span></div>
                    {/* (r19 2026-12-03 — REG-8197's menu by frequency, said once) the rows in the studio menu's own order: its Settings, then Reports, Marketplace */}
                    {[...studioMenuKeys()].sort((a, b) => MENU_ORDER(a) - MENU_ORDER(b)).filter((k) => !(IN_STUDIO_MENU.includes(k) && settingsInStudioMenu(s))).map((k) => placeRow(k, PLACES[k].zone, false))}
                  </div>
                </div>
              </div>
            </ReadOnlyScope>
            <span className={styles.settingHelp}>{MENU_CARDS.fixedRoles}</span>
          </div>

          <aside className={own.preview} aria-label={MENU_CARDS.preview.title} data-testid="menu-preview">
            <span className={own.previewTitle}>{MENU_CARDS.preview.title}</span>
            <Chips label={MENU_CARDS.preview.title} value={as} onChange={(v) => setAs(v as MenuRole)} options={MENU_ROLES.map((r) => ({ value: r, label: r }))} className={own.previewChips} testId="menu-preview-role" />
            <Preview s={s} role={as} />
            <span className={styles.settingHelp}>{MENU_CARDS.preview.help}</span>
          </aside>
        </div>
      </div>
      {/* ── (the menu's tabs, REG-5470) a project's tabs, and folded, a lead's ── */}
      <div className={styles.setting} id="menu-tabs" data-testid="menu-tabs">
        <div className={styles.settingHead}>
          <span className={styles.settingTitle}>{MENU_CARDS.tabs.title}</span>
          <span className={styles.settingHelp}>{MENU_CARDS.tabs.help}</span>
        </div>
        <ReadOnlyScope readOnly={!canManage}>
          {/* (the standard page 2026-11-25 — REG-6462) a project's page: OpenMaison's standard (the Overview first) or Schedule first (Urban Home's ask);
              the tabs below follow it. (the studio knobs 2026-11-27, call 1 — REG-7004) READ ONLY: the page is OpenMaison's to set for a studio
              (the knob `projects.page`, Qanvast Ops › Studios) — the studio's page in words, its line, and who sets it; the two choice cards
              moved to the console. `data-read-only` is the handle. */}
          <div className={styles.reasonGroup} data-testid="menu-project-page" data-value={page} data-read-only="">
            <span className={styles.reasonLabel} id="menu-project-page-label">{MENU_CARDS.projectPage.label}</span>
            <span className={styles.eventName} data-testid={`menu-project-page-${page}`}>
              <span><span>{MENU_CARDS.projectPage[page].title}</span><span className={styles.eventHelp}>{MENU_CARDS.projectPage[page].help}</span></span>
            </span>
            <span className={styles.settingHelp} role="note" data-testid="menu-project-page-set-by">{MENU_CARDS.projectPage.setBy}</span>
          </div>
          <div className={own.scroll}>
            <div className={`${styles.eventTable} ${own.table}`} role="table" aria-label={MENU_CARDS.tabs.title} data-card-table="">
              <div className={`${styles.eventHead} ${own.tabTrack}`} role="row">
                <span role="columnheader">Tab</span>
                <span role="columnheader" className={styles.eventCol}>Owners{count('Owner') ? ` · ${count('Owner')}` : ''}</span>
                {TICKED_ROLES.map((r) => <span key={r} role="columnheader" className={styles.eventCol}>{ROLE_PLURAL[r]}{count(r) ? ` · ${count(r)}` : ''}</span>)}
              </div>
              {(['project', 'lead'] as const).map((kind) => {
                const open = kind === 'project' || leadTabsOpen
                const list = kind === 'lead' ? leadTabRows() : projectTabRows(page)
                return (
                  <div key={kind} role="rowgroup" aria-label={kind === 'lead' ? 'A lead’s tabs' : 'A project’s tabs'} data-testid={`menu-tabs-${kind}`} data-open={open || undefined}>
                    <div className={own.caption} role="row" data-card-caption="">
                      <span role="cell">
                        {kind === 'lead' ? (
                          <button type="button" className={rolesCss.fold} aria-expanded={open} onClick={() => setLeadTabsOpen((o) => !o)} data-testid="menu-tabs-lead-fold">
                            <Icon name={open ? 'expand_less' : 'expand_more'} size={20} /><span>A lead’s tabs</span><span className={rolesCss.count}>· {list.length + 1} tabs</span>
                          </button>
                        ) : 'A project’s tabs'}
                      </span>
                    </div>
                    {open ? (
                      <>
                        {/* a lead's Overview is always there — and a project's on OpenMaison's standard page; (the project page 2026-11-24, P1 · P2) Schedule
                            first has none: its Schedule is its home, always there, and its To-dos keep the To-dos tab's own tick as a row under it */}
                        {kind === 'lead' || page === 'standard' ? (
                          <div className={`${styles.eventRow} ${own.tabTrack}`} role="row" data-testid={`menu-tab-${kind}-overview`}>
                            <span role="cell" className={styles.eventName}><span><span>Overview</span><span className={styles.eventHelp}>Always there</span></span></span>
                            {['Owners', ...TICKED_ROLES.map((r) => ROLE_PLURAL[r])].map((r) => <span key={r} role="cell" className={styles.eventCol} data-label={r}><Mark yes label="Always there" /></span>)}
                          </div>
                        ) : null}
                        {list.map((t) => (
                          <div key={t.key} className={`${styles.eventRow} ${own.tabTrack}`} role="row" data-testid={`menu-tab-${kind}-${t.key}`} data-view={'view' in t && t.view ? '' : undefined}>
                            <span role="cell" className={styles.eventName}><span className={'view' in t && t.view ? own.viewName : undefined}><span>{t.label}</span>{'always' in t && t.always ? <span className={styles.eventHelp}>{t.help ? `${t.help} · always there` : 'Always there'}</span> : t.help ? <span className={styles.eventHelp}>{t.help}</span> : null}</span></span>
                            {'always' in t && t.always ? (
                              ['Owners', ...TICKED_ROLES.map((r) => ROLE_PLURAL[r])].map((r) => <span key={r} role="cell" className={styles.eventCol} data-label={r}><Mark yes label="Always there" /></span>)
                            ) : <>
                            <span role="cell" className={styles.eventCol} data-label="Owners"><Mark yes label="Owners always see it" /></span>
                            {TICKED_ROLES.map((r) => (
                              <span key={r} role="cell" className={styles.eventCol} data-label={ROLE_PLURAL[r]}>
                                <Checkbox isSelected={tabShows(s, kind, t.key, r)} isDisabled={!canManage} onChange={(x: boolean) => { void tickTab(kind, t.key, r, x) }}
                                          aria-label={`${ROLE_PLURAL[r]} see ${kind === 'lead' ? 'a lead’s' : 'a project’s'} ${t.label} ${'view' in t && t.view ? 'view' : 'tab'}`} data-testid={`menu-tab-tick-${kind}-${t.key}-${r}`} />
                              </span>
                            ))}
                            </>}
                          </div>
                        ))}
                      </>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </ReadOnlyScope>
        <span className={styles.settingHelp}>{MENU_CARDS.tabsFixed}</span>
      </div>

      {/* ── (REG-5471) the two place rows, moved here from Roles & access › What each role can do ── */}
      {rules ? (
        <div className={styles.setting} id="menu-reports" data-testid="menu-reports">
          <div className={styles.settingHead}>
            <span className={styles.settingTitle}>{MENU_CARDS.reports.title}</span>
            <span className={styles.settingHelp}>{editsRoles ? MENU_CARDS.reports.help : MENU_CARDS.reports.readHelp}</span>
          </div>
          <MenuRoleRows roleTable={roleTable} team={team} rules={rules} editsRoles={editsRoles} />
        </div>
      ) : null}
      {calling ? <CallItDialog k={calling} current={cfg.names[calling] ?? NAME_CHOICES[calling][0].key} onClose={() => setCalling(null)} onSave={(key) => callIt(calling, key)} /> : null}
    </section>
  )
}

/** A role's opening tab for a lead or a project — the tabs it sees (Marketing never opens a project; Accounting's are OpenMaison's). */
function OpensOn({ kind, r, s, label, onPick }: { kind: TabKind; r: MenuRole; s: MenuState; label: (kind: TabKind, key: string) => string; onPick: (key: string) => void }) {
  if (kind === 'project' && r === 'Marketing') return <span role="cell" className={own.fixedHome} data-label="A project opens on">—</span>
  /* (the project page 2026-11-24, P1) on Schedule first a project opens on one of its tabs — Schedule by default; its To-dos isn't a tab to open on;
     (the standard page 2026-11-25) on OpenMaison's standard page on its Overview by default, or one of its tabs */
  const page = projectPageOf(s)
  const keys = kind === 'project'
    ? [...(page === 'standard' ? [''] : []), ...projectTabRows(page).filter((t) => !t.view && tabShows(s, kind, t.key, r)).map((t) => t.key as string)]
    : ['', ...leadTabRows().map((t) => t.key).filter((k) => tabShows(s, kind, k, r) && opensPath(r, `/leads/_/${k}`))]
  const now = opensOnFor(s, kind, r)
  return (
    <span role="cell" className={own.homeCell} data-label={kind === 'lead' ? 'A lead opens on' : 'A project opens on'}>
      <TextField label={`${ROLE_PLURAL[r]}’ ${kind === 'lead' ? 'leads' : 'projects'} open on`} hideLabel mode="select" value={label(kind, now)} options={keys.map((k) => label(kind, k))}
                 onChange={(v) => { const k = keys.find((x) => label(kind, x) === v); if (k !== undefined && k !== now) onPick(k) }} />
    </span>
  )
}

/* what each word reads like where the place is named — the dialog's lines under each choice *(invented copy)* */
const SAMPLE: Record<NamedPlace, (w: (typeof NAME_CHOICES)[NamedPlace][number]) => string> = {
  quotes: (w) => `New ${w.one} · a lead’s ${w.place} tab · “${w.One} OM-10008 needs your approval”`,
  todo: (w) => `New ${w.one} · a lead’s and a project’s ${w.place} tab · “${w.A} is overdue”`,
  issues: (w) => `New ${w.one} · a project’s ${w.Many} · “A client reports ${w.a}”`,
}

/** Call it… — OpenMaison's words for a place, never free text; the choice names it everywhere (Vicky 19 Nov). */
function CallItDialog({ k, current, onClose, onSave }: { k: NamedPlace; current: string; onClose: () => void; onSave: (key: string) => void }) {
  const [pick, setPick] = useState(current)
  return (
    <Dialog open onClose={onClose} title={`What to call ${NAME_CHOICES[k][0].place}`} size="form" width={480}
            subtitle="The menu, its page, a lead’s and a project’s tab, its buttons, ⌘K and the bell. ⌘K finds it by either word."
            footer={<><Button variant="secondary" appearance="outlined" onPress={onClose}>Cancel</Button><Button onPress={() => onSave(pick)} isDisabled={pick === current} data-testid="callit-save">Save</Button></>}>
      <div className={styles.choices} role="radiogroup" aria-label={`What to call ${NAME_CHOICES[k][0].place}`} data-testid="callit">
        {NAME_CHOICES[k].map((w, i) => (
          <ChoiceCard key={w.key} title={i === 0 ? `${w.place} · OpenMaison’s word` : w.place} help={SAMPLE[k](w)} selected={pick === w.key} onSelect={() => setPick(w.key)} testId={`callit-${w.key}`} />
        ))}
      </div>
    </Dialog>
  )
}

/** (REG-7084) the line under a place the studio keeps in the studio menu *(invented copy)* — (One Settings 2026-11-27) its group's caption says
    "In the studio menu", so the line says only where in it: one line at a desk, two at most on a tablet (was "In the studio menu, above Settings") */
/* (r19 2026-12-03 — REG-8197) the studio menu draws its Settings first, then Reports and Marketplace: the line says so *(invented copy)* */
const STUDIO_MENU_NOTE = 'Below Settings'
const MENU_ORDER = (k: string): number => ['company', 'settings', 'reports', 'marketplace'].indexOf(k)
/** (One Settings 2026-11-27 — C14) …and under the menu's Settings, kept there: it is that menu's Settings row, there for everyone; its ticks are who
    opens its pages (Profile, Members, Templates and the rest — Company's, until now) *(invented copy)* */
/* (the studio menu 2026-11-28 — REG-7195, the open list: "ticks: its pages" was terse) every studio's Settings row is held there now, so it says
   what the menu's Settings row said on the rail — who its ticks open (`PLACES.company.help`, REG-7169), its ⓘ naming the pages. "Always there ·"
   went: with it the line ran to two lines at 1440 and three at 1024 (measured), and the group's caption already says where it is. */
const SETTINGS_HELD_NOTE = PLACES.company.help ?? 'Ticks: who opens its pages'
/** (One Settings landing 2026-11-28, REG-7169 — the review: "the ticks don't say what they do") what the Settings row's ticks open, named in full
    behind its ⓘ: the line under the row has room for a few words only *(invented copy)* */
/* (REG-7169) one line on a hover when it was written — (REG-7196) the house tooltip now wraps a long one at 320 under a pointer too */
const SETTINGS_TICKS_TIP = 'Its ticks open Profile, Plan & AI credits, Client portal, Integrations, Members, Questionnaire, Templates, Price book and Materials. The rules stay open to all.'

/** One place's row: its handle, glyph and name (with where it stands), a box per ticked role, the Owners' fixed mark, its ⋮. */
function PlaceRow({ k, s, drag, onDrop, onNudge, tick, counts, canManage, menu, onTurnOn }: {
  k: PlaceKey; s: MenuState; drag: boolean; onDrop: () => void; onNudge: (dir: -1 | 1) => void
  tick: (r: TickedRole, v: boolean) => void; counts: (r: MenuRole) => number; canManage: boolean; menu: ReactNode; onTurnOn: () => void
}) {
  const p = PLACES[k]
  const on = placeOn(s, k)
  const controls = useDragControls()
  const waiting = k === 'dashboard' && !on && s.config.dashboardAuto && s.config.on.dashboard === undefined
  const apps = inApps(s, k)   // (the menu default, 2026-11-23 — REG-6111) off the menu, in Apps: its page still opens for the roles ticked
  const note = p.fixed ? (IN_STUDIO_MENU.includes(k) ? p.help ?? 'Always there' : 'Always there')
    : on && inStudioMenu(s, k) ? (k === 'company' ? SETTINGS_HELD_NOTE : STUDIO_MENU_NOTE)   // (REG-7084) · (One Settings, C14)
    : apps ? IN_APPS_WORDS.note
    : !on ? (waiting ? 'Comes in with the first project' : 'Off for the studio')
    : k === 'dashboard' && s.config.on.dashboard === undefined ? 'In with the studio’s first project'
    : isNamed(k) && s.config.names[k] ? `OpenMaison’s word: ${NAME_CHOICES[k][0].place}`
    : s.config.noDot.includes(k) ? 'Its dot is off'
    : p.help ?? null
  const body = (
    <>
      <span role="cell" className={`${styles.eventName} ${own.place}`}>
        <Handle label={p.label} drag={drag} fixed={!!p.fixed} controls={controls} onNudge={onNudge} />
        <Icon name={p.icon} size={20} weight={300} className={own.glyph} />
        <span>
          <span>{p.label}{k === 'company' ? <InfoTip size={24} label="What the Settings ticks open" text={SETTINGS_TICKS_TIP} testId="menu-settings-ticks-tip" /> : null}</span>
          {note ? <span className={styles.eventHelp}>{note}{!on && !p.fixed && canManage ? <> · <button type="button" className={own.inline} onClick={onTurnOn} data-testid={`menu-turn-on-${k}`}>{apps ? IN_APPS_WORDS.turnOn : 'Turn on'}</button></> : null}</span> : null}
        </span>
      </span>
      <span role="cell" className={styles.eventCol} data-label="Owners">{on || apps ? <Mark yes label="Owners always see it" /> : <Mark label="Off" />}</span>
      {TICKED_ROLES.map((r) => {
        const v = placeShows(s, k, r)
        return (
          <span key={r} role="cell" className={styles.eventCol} data-label={ROLE_PLURAL[r]} data-col={r}>
            {p.fixed ? <Mark yes label="Always there" />
              : !on && !apps ? <Tooltip label="Off for the studio — turn it on first"><span className={own.rest}><Mark label="Off" /></span></Tooltip>
              : <Checkbox isSelected={roleTick(s, k, r)} isDisabled={!canManage} onChange={(x: boolean) => tick(r, x)} aria-label={`${ROLE_PLURAL[r]} see ${p.label}${counts(r) ? ` (${counts(r)})` : ''}`} data-testid={`menu-tick-${k}-${r}`} data-on={v || undefined} />}
          </span>
        )
      })}
      <span role="cell" className={own.actions}>{p.fixed ? null : menu}</span>
    </>
  )
  const cls = `${styles.eventRow} ${own.track} ${own.row}`
  return drag ? (
    <Reorder.Item as="div" value={k} dragListener={false} dragControls={controls} onDragEnd={onDrop} className={cls} role="row" data-testid={`menu-row-${k}`} data-off={!on || undefined}>{body}</Reorder.Item>
  ) : <div className={cls} role="row" data-testid={`menu-row-${k}`} data-off={!on || undefined}>{body}</div>
}

/** A line between groups: dragged like a place, removed from its ⋮. */
function LineRow({ slot, canManage, onDrop, onNudge, onRemove }: { slot: LineKey; canManage: boolean; onDrop: () => void; onNudge: (dir: -1 | 1) => void; onRemove: () => void }) {
  const controls = useDragControls()
  const anchor = useRef<HTMLSpanElement | null>(null)
  const [open, setOpen] = useState(false)
  return (
    <Reorder.Item as="div" value={slot} dragListener={false} dragControls={controls} onDragEnd={onDrop} className={`${styles.eventRow} ${own.track} ${own.row} ${own.lineRow}`} role="row" data-testid={`menu-row-${slot}`}>
      <span role="cell" className={`${styles.eventName} ${own.place}`}>
        <Handle label="Line" drag={canManage} fixed={false} controls={controls} onNudge={onNudge} />
        <Icon name="horizontal_rule" size={20} weight={300} className={own.glyph} />
        <span><span>Line</span><span className={styles.eventHelp}>Splits the menu into groups</span></span>
      </span>
      <span role="cell" className={own.lineFill} aria-hidden />
      <span role="cell" className={own.actions}>
        {canManage ? (
          <span ref={anchor}>
            <IconButton icon="more_vert" label="Line — more" size={36} variant="bare" iconSize={20} onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid={`menu-more-${slot}`} />
            <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="right" width={220} role="menu" sheetTitle="Line">
              <DropdownItem onSelect={() => { setOpen(false); onRemove() }} testId={`menu-remove-${slot}`}>Remove line</DropdownItem>
            </PortalMenu>
          </span>
        ) : null}
      </span>
    </Reorder.Item>
  )
}

/** The drag handle — Column settings' own (REG-454): drag it, or arrow keys move the row. */
function Handle({ label, drag, fixed, controls, onNudge }: { label: string; drag: boolean; fixed: boolean; controls: ReturnType<typeof useDragControls>; onNudge: (dir: -1 | 1) => void }) {
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); onNudge(-1) }
    if (e.key === 'ArrowDown') { e.preventDefault(); onNudge(1) }
  }
  const words = fixed ? `${label} stays at the foot` : `Drag to move ${label} (arrow keys move it)`
  return drag ? (
    <Tooltip label={fixed ? `${label} stays at the foot` : 'Drag to move'}>
      <button type="button" className={own.handle} aria-label={words} onPointerDown={(e) => controls.start(e)} onKeyDown={onKey}>
        <Icon name="drag_indicator" size={20} weight={300} />
      </button>
    </Tooltip>
  ) : <span className={own.handle} data-locked="" aria-hidden><Icon name="drag_indicator" size={20} weight={300} /></span>
}

/** A row's ⋮: Call it… · Make it the home page · its dot · the other end of the menu · on for the studio. */
function RowMenu({ k, s, onCallIt, onHomeAll, onDot, onZone, onTurn }: { k: PlaceKey; s: MenuState; onCallIt: () => void; onHomeAll: () => void; onDot: (v: boolean) => void; onZone: (z: 'top' | 'foot') => void; onTurn: (v: boolean) => void }) {
  const anchor = useRef<HTMLSpanElement | null>(null)
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const p = PLACES[k]
  const on = placeOn(s, k)
  const inTop = s.config.top.includes(k)
  const dotOff = s.config.noDot.includes(k)
  /* (One Settings 2026-11-27, C3) Settings opens the row last opened, so it is no home page *(invented copy)* */
  const why = !homeable(k) ? (k === 'contractors' ? 'A door to Projects, not a page of its own' : k === 'company' ? 'It opens the Settings row last opened' : 'Opens a panel, not a page') : !on ? 'Turn it on first' : undefined
  return (
    <span ref={anchor}>
      <IconButton icon="more_vert" label={`${p.label} — more`} size={36} variant="bare" iconSize={20} onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid={`menu-more-${k}`} />
      <PortalMenu open={open} anchor={anchor} onClose={close} align="right" width={260} role="menu" sheetTitle={p.label}>
        <DropdownItem disabled={!isNamed(k)} onSelect={() => { close(); onCallIt() }} help={isNamed(k) ? `${NAME_CHOICES[k].map((n) => n.place).join(' or ')}` : 'OpenMaison has one word for it'} testId={`menu-callit-${k}`}>Call it…</DropdownItem>
        <DropdownItem disabled={!!why} help={why} onSelect={() => { close(); onHomeAll() }} testId={`menu-home-all-${k}`}>Make it the home page</DropdownItem>
        {p.badge ? <DropdownItem onSelect={() => { close(); onDot(dotOff) }} testId={`menu-dot-${k}`}>{dotOff ? 'Show its dot' : 'Hide its dot'}</DropdownItem> : null}
        {movable(k) ? <DropdownItem onSelect={() => { close(); onZone(inTop ? 'foot' : 'top') }} testId={`menu-zone-${k}`}>{inTop ? 'Move to the foot' : 'Move to the top'}</DropdownItem> : null}
        <DropdownItem onSelect={() => { close(); onTurn(!on) }} testId={`menu-turn-${k}`}>{IN_APPS.includes(k) ? (on ? IN_APPS_WORDS.toApps : IN_APPS_WORDS.toMenu) : on ? 'Hide for everyone' : 'Turn on for the studio'}</DropdownItem>
      </PortalMenu>
    </span>
  )
}

function Mark({ yes = false, label }: { yes?: boolean; label: string }) {
  return yes
    ? <><Icon name="check" size={20} weight={400} className={styles.reachYes} /><span className={styles.srOnly}>{label}</span></>
    : <><span aria-hidden className={styles.reachNo}>—</span><span className={styles.srOnly}>{label}</span></>
}

/** The menu as a role sees it — the rail's own order and rule (`menuRows` · `footPlaces` with the rail's reach), its home page marked. */
function Preview({ s, role }: { s: MenuState; role: MenuRole }) {
  const opens = (p: (typeof PLACES)[PlaceKey]) => railItemOpens(role, navOf(p))
  const rows = menuRows(s, role, opens)
  const foot = footPlaces(s, role, opens)
  const home = menuHome(role, s)
  const item = (p: (typeof PLACES)[PlaceKey]) => (
    <li key={p.key} className={own.pItem} data-home={p.href === home || undefined}>
      <Icon name={p.icon} size={20} weight={300} />
      <span className={own.pLabel}>{p.label}</span>
      {p.href === home ? <span className={own.pHome}>Home</span> : p.panel || p.key === 'tools' ? <Icon name="chevron_right" size={16} weight={300} /> : null}
    </li>
  )
  return (
    <div className={own.rail} data-testid="menu-preview-rail">
      <ul className={own.pList}>
        {rows.map((r) => r.kind === 'line' ? <li key={r.key} className={own.pLine} role="separator" aria-hidden /> : item(r.place))}
      </ul>
      <ul className={`${own.pList} ${own.pFoot}`}>{foot.map(item)}</ul>
    </div>
  )
}
