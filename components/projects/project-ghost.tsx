'use client'

import { useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Bone, GhostSheet } from '@/components/shell/skeleton'
import { GhostTabs, Line, Slot } from '@/components/shell/ghost-kit'
import hdr from '@/components/shell/page-header-l2.module.css'
import lead from '@/components/shell/detail-skeleton.module.css'
import ic from '@/components/leads/detail/info-column.module.css'   // (Projects on the move 2026-11-02, P-08) the column's phone form, held upright
import { InfoColumnGhost, QuickLinksGhost } from '@/components/shell/detail-skeleton'   // (parity P-07) one ghost family with the lead's
import { projectStripWords } from '@/components/leads/detail/quick-links'   // (the project page 2026-11-24, P8) the strip's words
import { tabGhost } from '@/components/leads/detail/tab-ghosts'
import { useFirstRunShape, useSeedCount, useSeedFlags, useSeedWords, useViewerShape } from '@/lib/ghost-shape'
import { opensProjectView } from '@/lib/settings/roles'
import { viaTodoPlace } from '@/lib/menu/todo-door'   // (the consistency round 2026-11-25, A2-07) the strip's To-do, as the frame keeps it
import { setCountPref, setFlagPref, useCountPref, useFlagPref } from '@/lib/prefs'
import { groupOf, projectTabGroups } from '@/lib/projects/tabs'
import { projectPageOf } from '@/lib/menu/model'   // (the standard page 2026-11-25) the studio's project page, as the shell installed it
import { ProjectViewsGhost } from './project-views-ghost'   // (simplify S-03) a grouped view's title line — (the Projects polish 2026-11-26, D1) in the view's toolbar again
import { DesignsGhost } from './designs/designs-ghost'   // (simplify S-03) Design › Designs
import { UpdatesGhost } from './updates/updates-ghost'
import { ScheduleGhost, useTodosColumnShape } from './schedule/schedule-ghost'
import { ChoicesGhost } from './choices/choices-ghost'
import { MoneyGhost } from './money/money-ghost'
import { FloorPlanGhost } from './floor-plan/floor-plan-ghost'   // (gaps build G)
import { MessagesGhost, TicketsGhost } from './tickets/thread-ghosts'   // (gaps build H)
import { ComplianceGhost } from './compliance/compliance-ghost'   // (gaps build I)
import frame from './project-frame.module.css'
import { OverviewGhost } from './overview/overview-ghost'   // (simplify S-01) the Overview body's ghost — (the standard page 2026-11-25) OpenMaison's standard page
import type { TodoShape } from '@/components/leads/detail/tab-ghost-for'   // (the bug-hunt 2026-11-21, R2-8)

/** (fix-A, A-22) What the project's page draws, for its ghost: Getting started while it is set up, the Schedule and Money cards when they
    show, the Money tab for whoever sees money, the project-type chip. The reveal is told; the loader reads what this browser saw last.
    (parity P-07) …and the brief's Show more, and the info column's Custom fields. */
export type ProjectShape = { setup: boolean; schedule: boolean; money: boolean; typeChip: boolean; /** (gaps build, package A) a completed project's Closing summary */ closing?: boolean
  /** (parity P-02) the brief has more than its first card */ briefMore?: boolean; /** (parity P-01) the studio has custom fields */ customFields?: boolean
  /** (Contracts on the move, C4 — P-11 · C-23) the Overview's Documents card (≤1024) */ documents?: boolean
  /** (the calm project 2026-11-21, P5) the brief's buttons the page draws */ briefActions?: number
  /** (the bug-hunt 2026-11-21, R2-8) the Overview's Open to-dos card, and its rows by the card's due groups */ myWork?: boolean; todos?: TodoShape }
/** (parity P-01 · P-07) The project's info column sections for the lead's column ghost — Collaborators (Owner · Members), Project info (number,
    stage, project type, scope, start, target end), Property info, Other info, and Custom fields when the studio has them; widths as K-B1's.
    (the standard page 2026-11-25) OpenMaison's standard page's Overview, as before 24 Nov. */
const PROJECT_SECTIONS: { title: number; rows: [number, number | string][] }[] = [
  { title: 96, rows: [[44, 60], [64, 112]] },
  { title: 84, rows: [[56, 96], [40, 80], [84, 132], [40, '80%'], [64, 88], [72, 88]] },
  { title: 92, rows: [[36, 96], [52, 64], [64, 72], [36, 80], [104, 48], [92, 72], [108, '80%']] },
  { title: 72, rows: [[56, '70%']] },
]
/** (the standard page 2026-11-25 — REG-6496) the header's phone chip ("9123 4567" with its glyph), as the page draws it — (REG-7083) with Copy and
    WhatsApp inside it now */
const PHONE_CHIP_W = 127
const CUSTOM_SECTION = { title: 96, rows: [[72, 96], [88, 64]] as [number, number | string][] }
const SHAPE_KEYS = ['setup', 'schedule', 'money', 'typeChip', 'closing', 'briefMore', 'customFields', 'documents', 'myWork'] as const
const TODO_GROUPS = ['overdue', 'today', 'week', 'later'] as const satisfies readonly (keyof TodoShape)[]
/** A project never seen here: the old ghost's card — one overdue group, three rows. */
const COMMON_TODOS: TodoShape = { overdue: 3, today: 0, week: 0, later: 0 }
/** A project never seen here draws a running project's page — the common shape (simplify S-01: Needs you · My tasks · With {client} · Coming up |
    Progress · Money · Recent activity). */
const RUNNING: ProjectShape = { setup: false, schedule: true, money: true, typeChip: true }
const shapeKeyOf = (projectId: string, k: keyof ProjectShape | `todo-${keyof TodoShape}`) => `om.shape.project.${projectId}.${k}`
/** (the bug-hunt 2026-11-21 — FX2's question 6) the project's own layout's seed of its Open to-dos by group (`project.<id>.todo-<group>`) */
const todoSeedOf = (projectId: string, g: keyof TodoShape) => `project.${projectId || '_'}.todo-${g}`

/** The page, once it has drawn: its shape remembered for the loader's next time (per browser). */
export function useRememberProjectShape(projectId: string, s: ProjectShape) {
  const { setup, schedule, money, typeChip, closing = false, briefMore = true, customFields = false, documents = true, briefActions = 1, myWork = true } = s
  const t = s.todos
  const [overdue, today, week, later] = [t?.overdue ?? -1, t?.today ?? -1, t?.week ?? -1, t?.later ?? -1]
  useEffect(() => {
    const v: ProjectShape = { setup, schedule, money, typeChip, closing, briefMore, customFields, documents, myWork }
    for (const k of SHAPE_KEYS) setFlagPref(shapeKeyOf(projectId, k), !!v[k])
    setCountPref(shapeKeyOf(projectId, 'briefActions'), briefActions)   // (the calm project 2026-11-21, P5) a count, not a flag
  }, [projectId, setup, schedule, money, typeChip, closing, briefMore, customFields, documents, briefActions, myWork])
  /* (the bug-hunt 2026-11-21, R2-8) the Open to-dos card's rows by group — counts; a page that said nothing of them leaves what was remembered */
  useEffect(() => {
    if (overdue < 0) return
    const n = { overdue, today, week, later }
    for (const g of TODO_GROUPS) setCountPref(shapeKeyOf(projectId, `todo-${g}`), n[g])
  }, [projectId, overdue, today, week, later])
}
function useRememberedShape(projectId: string): ProjectShape {
  const [setup] = useFlagPref(shapeKeyOf(projectId || '_', 'setup'), RUNNING.setup)
  const [schedule] = useFlagPref(shapeKeyOf(projectId || '_', 'schedule'), RUNNING.schedule)
  const [money] = useFlagPref(shapeKeyOf(projectId || '_', 'money'), RUNNING.money)
  const [typeChip] = useFlagPref(shapeKeyOf(projectId || '_', 'typeChip'), RUNNING.typeChip)
  const [closing] = useFlagPref(shapeKeyOf(projectId || '_', 'closing'), false)   // (gaps build, package A)
  const [briefMore] = useFlagPref(shapeKeyOf(projectId || '_', 'briefMore'), true)   // (parity P-07)
  const [customFields] = useFlagPref(shapeKeyOf(projectId || '_', 'customFields'), false)
  const [documents] = useFlagPref(shapeKeyOf(projectId || '_', 'documents'), true)   // (Contracts on the move, C4 — C-23) a running project has its documents
  const briefActions = useCountPref(shapeKeyOf(projectId || '_', 'briefActions'), 1)   // (the calm project 2026-11-21, P5) never seen here: one — a running project's top step is its Needs row's
  /* (the bug-hunt 2026-11-21, R2-8 — FX2's question 6) never seen here: what the server knows now (the project's own layout's seed,
     lib/ghost-shapes.server.ts `fetchProjectGhostSeed` — a group it has no key for holds none), else the card with three overdue, as before */
  const seededWork = useSeedFlags()[`project.${projectId || '_'}.my-work`]   // undefined: the layout seeded nothing for this project
  const [myWork] = useFlagPref(shapeKeyOf(projectId || '_', 'myWork'), seededWork ?? true)
  const seeded: TodoShape = { overdue: useSeedCount(todoSeedOf(projectId, 'overdue'), 0), today: useSeedCount(todoSeedOf(projectId, 'today'), 0), week: useSeedCount(todoSeedOf(projectId, 'week'), 0), later: useSeedCount(todoSeedOf(projectId, 'later'), 0) }
  const known = seededWork !== undefined
  const fallbackOf = (g: keyof TodoShape) => (known ? seeded[g] : COMMON_TODOS[g])
  const todos: TodoShape = {
    overdue: useCountPref(shapeKeyOf(projectId || '_', 'todo-overdue'), fallbackOf('overdue')), today: useCountPref(shapeKeyOf(projectId || '_', 'todo-today'), fallbackOf('today')),
    week: useCountPref(shapeKeyOf(projectId || '_', 'todo-week'), fallbackOf('week')), later: useCountPref(shapeKeyOf(projectId || '_', 'todo-later'), fallbackOf('later')),
  }
  return { setup, schedule, money, typeChip, closing, briefMore, customFields, documents, briefActions, myWork, todos }
}

/**
 * (REG-708 · REG-929) A project page's ghost — its own layout: the L2 header (the crumb, the name with its chips, the one filled action and ⋮),
 * the tab strip, then the tab's own body: the Overview's two stacks of cards in their own words, or the lead tab it carries on (Tasks ·
 * Files · Activity — their ghosts, in the shape the tab opens on, REG-817). The route's `loading.tsx` reads the tab from the address; the page's
 * PageReveal is handed the same one. (fix-A, A-22) The Overview's cards and the tabs follow the project's own shape (REG-817).
 * (parity P-07 · A-12) The lead page's layout, as the page has it now: the info column on the Overview's left (its own ghost, folded to the strip
 * when this browser folded it), the Create strip on every tab's right, the brief and the lead's own cards; the header's Stage ▾ in the action
 * row, and on a phone ⋮ on the title's line with the one filled action filling the row under it (REG-359).
 */
/* (simplify Q-04) The phone's site bar, while the work runs — the frame says whether it draws (`siteBar`), the loader reads what this browser saw */
const siteBarKey = (projectId: string) => `om.shape.project.${projectId || '_'}.siteBar`
export function useRememberSiteBar(projectId: string, on: boolean) {
  useEffect(() => { setFlagPref(siteBarKey(projectId), on) }, [projectId, on])
}
/* (Projects on the move 2026-11-02, P-05) whether the header's filled action is this view's (on a phone it shows only there) — per view, as this
   browser last saw it; a view never seen here draws none on a phone (the action has one view of its own) */
const primaryKey = (projectId: string, slug: string) => `om.shape.project.${projectId || '_'}.primary.${slug || 'overview'}`
export function useRememberPrimaryHere(projectId: string, slug: string, here: boolean) {
  useEffect(() => { setFlagPref(primaryKey(projectId, slug), here) }, [projectId, slug, here])
}
/* (the consistency round 2026-11-25, A1-02) whether the header's filled step stepped back on this view (its row carries the verb here, or there was
   none) — per view, as this browser last saw it; a view never seen here draws the button, as before */
const primaryOffKey = (projectId: string, slug: string) => `om.shape.project.${projectId || '_'}.primaryOff.${slug || 'schedule'}`
export function useRememberPrimaryOff(projectId: string, slug: string, off: boolean) {
  useEffect(() => { setFlagPref(primaryOffKey(projectId, slug), off) }, [projectId, slug, off])
}
/** (P-08) The info column's phone form, held upright: the identity block (the name and its pencil, the number with Copy and WhatsApp, the email)
    and View details across — the live column's own classes with its `data-compact` mark (info-column.module.css). */
function InfoUprightGhost() {
  return (
    <div className={ic.column} data-compact="" aria-hidden>
      <div className={ic.identity}>
        <div className={ic.nameRow}><span className={ic.name}><Line w={200} lh={32} h={24} /></span><span className={ic.nameActions}><Bone w={20} h={20} r={4} /></span></div>
        <div className={ic.contact}>
          <div className={ic.contactRow}><Line w={92} lh={20} h={12} /><Bone w={16} h={16} r={4} /><Bone w={16} h={16} r={4} /></div>
          <div className={ic.contactRow}><Line w={176} lh={20} h={12} /><Bone w={16} h={16} r={4} /></div>
        </div>
      </div>
      <div className={ic.viewInfo}><Slot kind="btn" w={132} /></div>
    </div>
  )
}
/** The site bar's ghost: the dock frame's four columns — drawn ≤767 only, as the bar is (project-frame.module.css). */
function SiteBarGhost() {
  return (
    <div className={frame.siteBar} aria-hidden>
      {[40, 36, 32, 52].map((w, i) => <span key={i} className={frame.siteItem}><span className={frame.siteIcon}><Bone w={24} h={24} r={4} /></span><Line w={w} lh={16} h={10} /></span>)}
    </div>
  )
}

export function ProjectGhost({ tab, shape, siteBar, primaryHere, primaryOff }: { tab?: string; shape?: ProjectShape; /** (simplify Q-04) the phone's site bar is up */ siteBar?: boolean
  /** (Projects on the move 2026-11-02, P-05) the header's filled action is this view's — on a phone it shows only there */ primaryHere?: boolean
  /** (the consistency round 2026-11-25, A1-02) the header draws no filled step here — its row carries the verb on this view, or there is none */ primaryOff?: boolean }) {
  const path = usePathname()?.split('/') ?? []
  const search = useSearchParams()
  const asked = tab ?? path[3] ?? ''
  const projectId = path[2] ?? ''
  /* (parity map, PR-022) Accounting's project: the strip Money · Files, no Stage, no filled button, no ⋮, no Create strip; its address opens on
     Money; a view they don't open keeps the frame with nothing in it but its gate's notice (drawn bare) */
  const books = useViewerShape('role.accounting')
  /* (the consistency round 2026-11-25, A2-07) who is looking, as the project's own layout seeds it (`viewer.role`) — the tabs, the views and the
     Create links the studio's menu opens for that role, as the page draws them (an Urban Home Designer's three tabs and six links); not known
     (outside the layout), everything as before */
  const role = useSeedWords('viewer.role')
  const opens = role === null ? null : (slug: string) => opensProjectView(role, slug)
  /* (the standard page 2026-11-25 — REG-6461) the studio's page: OpenMaison's standard draws the Overview at a project's own address (Accounting's
     Payments), Notes & logs as its view and Activity's address as the role's tab with the ⋮'s popup over it; Schedule first (round 9) lands that
     address and Activity's on the Schedule (Accounting's Payments), its To-dos and Compliance on the Schedule's modal */
  const page = projectPageOf()
  const standard = page === 'standard'
  const home = books ? 'money' : standard ? '' : 'schedule'
  const slug = !asked || asked === 'activity' || (!standard && (asked === 'tasks' || asked === 'compliance')) ? home : asked
  const first = useFirstRunShape(slug && projectId ? `lead.${projectId}.${slug}` : null)
  /* (A2-07) the strip's tabs this role opens — a group whose views are all closed leaves it; Payments only for whoever sees money */
  const remembered = useRememberedShape(projectId)
  const s = shape ?? remembered
  const groups = projectTabGroups(page).filter((g) => (g.key !== 'money' || s.money) && (!opens || g.views.some((v) => opens(v.slug))))
  /* (simplify S-03) a view inside a group of more than one draws the group's view switch — (the consistency round 2026-11-25, A3-08) on its own row
     above the view, as the page does; the view's toolbar keeps its title's place empty (Compliance its grey note) — (Vicky 2026-11-25, REG-6512)
     Schedule first's Schedule (one view) draws no row: Contractors is in its toolbar, as on the standard page */
  const grouped = !books && !!slug && groupOf(slug, page).views.filter((v) => !opens || opens(v.slug)).length > 1
  /* (the Projects polish 2026-11-26, D1) the switch is the view's toolbar title again, as the page draws it — on a row of its own only where the
     page's is (Files inside a folder: the crumb takes the title's place); a group of one view keeps the body's own title (Schedule first's Notes &
     logs, Accounting's Files) */
  const folderOpen = slug === 'files' && !!search?.get('folder')
  const title = grouped && !folderOpen ? <ProjectViewsGhost slug={slug} opens={opens ?? undefined} note={slug === 'compliance'} /> : undefined
  const booksBody = books ? (slug === 'money' ? <MoneyGhost band={first} /> : opensProjectView('Accounting', slug) ? null : <span />) : null
  const body = booksBody ?? (slug === 'updates' ? <UpdatesGhost first={first} title={title} /> : slug === 'schedule' ? <ScheduleGhost first={first} /> : slug === 'money' ? <MoneyGhost band={first} /> : slug === 'choices' ? <ChoicesGhost first={first} title={title} /> : slug === 'floor-plan' ? <FloorPlanGhost first={first} title={title} /> : slug === 'messages' ? <MessagesGhost title={title} /> : slug === 'tickets' ? <TicketsGhost first={first} title={title} /> : slug === 'compliance' ? <ComplianceGhost title={title} /> : slug === 'designs' ? <DesignsGhost first={first} title={title} /> : slug ? tabGhost(slug, first, title) : null)   // (REG-951 · Projects rounds 2 · 8) the project's own Updates, Schedule and Choices
  /* (the standard page 2026-11-25 — REG-6497) on the Schedule, while its Open to-dos card is drawn (as this browser last saw it, not the Start card, not a
     completed project), the strip's To-do steps back — as the page */
  const todosCol = useTodosColumnShape()   // (the studio knobs 2026-11-27, call 15) …and only where the studio keeps the column beside the Schedule
  const todosCard = slug === 'schedule' && todosCol && !first && !s.closing
  const [rememberedBar] = useFlagPref(siteBarKey(projectId), false)
  /* (the consistency round 2026-11-25, A3-21) the server's word first — the project's own layout seeds whether the page draws the site bar now
     (`project.<id>.site-bar`); else what this browser saw last */
  const seededBar = useSeedFlags()[`project.${projectId || '_'}.site-bar`]
  /* the Schedule keeps its own dock (the frame's rule) · (parity map, PR-022) never Accounting's · (Projects on the move 2026-11-02, P-09) nor
     Messages, whose composer owns the foot — read off the view the ghost draws, so the loader agrees with the page */
  const bar = (siteBar ?? seededBar ?? rememberedBar) && slug !== 'schedule' && slug !== 'messages' && !books
  const [rememberedHere] = useFlagPref(primaryKey(projectId, slug), false)
  const here = primaryHere ?? rememberedHere
  const [rememberedOff] = useFlagPref(primaryOffKey(projectId, slug), false)
  const off = primaryOff ?? rememberedOff
  return (
    <GhostSheet label="Loading project">
      {/* the L2 header on its own classes (page-header-l2.module.css), as the lead's ghost draws it: the crumb over the name and its chips (the
          number and the project type — the stage left them for Stage ▾, P-08) · Stage ▾ · the one filled action · ⋮ — on a phone the name and ⋮
          share the first line and Stage ▾ and the action fill the second (REG-359) */}
      <div className={`${hdr.header} ${lead.head}`}>
        <span className={hdr.back}><Bone w={24} h={24} r={4} /></span>
        <div className={hdr.titleBlock}>
          {/* (the consistency round 2026-11-25, A1-22) the crumb line carries the project's number while the chips are off (768–1024), as the header's */}
          <span className={hdr.crumbRow}><span className={hdr.crumb}><Line w={56} lh={16} h={10} /></span><span className={hdr.chipsNote}><Line w={64} lh={16} h={10} /></span></span>
          <div className={hdr.titleRow}>
            <span className={hdr.title}><Line w={220} lh={24} h={20} /></span>
            <span className={hdr.chips}>{(s.typeChip ? [72, 132] : [72]).map((w, i) => <Slot key={i} kind="chip" w={w} />)}<span className={frame.headPhone}><Slot kind="chip" w={PHONE_CHIP_W} /></span></span>   {/* (the restore 2026-10-31, R-107) the header's chips, as the page — (the project page 2026-11-24, P5) and the client's number after them — (the standard page 2026-11-25, REG-6496) its chip, Copy and WhatsApp — (REG-7083) one chip, the two inside it */}
          </div>
        </div>
        {books ? null : <>
        <div className={hdr.actions}>
          <span className={frame.anchor}><Slot kind="btn" w={183} /></span>   {/* (Vicky's fixes 2026-11-26, F4) "Stage:" + the chip + ▾ — 179 · 186 (the words' 172 · 179) */}
          {off ? null : <span className={`${frame.anchor} ${frame.primary}`} data-on-overview={(standard && slug === '') || undefined} data-elsewhere={here ? undefined : ''}><Slot kind="btn" w={132} fill /></span>}   {/* (the calm UI build 2026-10-27, 3-09) as the header: no button on a phone's Overview — (the consistency round 2026-11-25) none where its row carries the verb */}
        </div>
        <div className={hdr.titleActions}><Slot kind="icon" /></div>
        </>}
      </div>
      {/* (the standard page 2026-11-25 — REG-6480 · 6490 · 6492) the house strip alone on both pages — the standard page's seven tabs, Schedule first's six
          (Payments only for whoever sees money); the popups' buttons left the row */}
      {/* (S43E, F3-03 W3-04) the open tab’s place, so the strip never jumps sideways at the hand-over (S42 A-10’s rule, here too) */}
      <GhostTabs labels={books ? ['Payments', 'Files'] : groups.map((g) => g.label)}
                 active={books ? (slug === 'files' ? 1 : 0) : Math.max(0, groups.findIndex((g) => g.key === groupOf(slug, page).key))} />
      <div className={frame.row} data-info={body ? undefined : ''} aria-hidden>
        {/* (the standard page 2026-11-25) OpenMaison's standard page's Overview: the lead's info column on its left (its phone form held upright) */}
        {body ? null : <>
          <span className={frame.infoDeskGhost}><InfoColumnGhost sections={s.customFields ? [...PROJECT_SECTIONS, CUSTOM_SECTION] : PROJECT_SECTIONS} /></span>
          <span className={frame.infoUprightGhost}><InfoUprightGhost /></span>
        </>}
        <div className={frame.centre}>
          {grouped && folderOpen ? <div className={frame.viewsRow}><ProjectViewsGhost slug={slug} opens={opens ?? undefined} /></div> : null}
          {/* (simplify S-01) the Overview's body from its own layout: the brief, then act (Needs you · My tasks · With {client} · Coming up)
              and glance (Progress · Money · Recent activity) — components/projects/overview/overview-ghost.tsx */}
          {body ?? <OverviewGhost shape={s} />}
        </div>
        {books ? null : <span className={frame.createGhost}><QuickLinksGhost words={projectStripWords(opens ? (t) => opens(t) || (t === 'tasks' && viaTodoPlace(role, 'project')) : undefined, todosCard ? ['task'] : [])} /></span>}   {/* (P-07) none under a finger up to 1024 · (P8) the strip's words · (A2-07) the role's links */}
      </div>
      {bar ? <SiteBarGhost /> : null}
    </GhostSheet>
  )
}
