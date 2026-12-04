'use client'

import { scrollBehavior } from '@/lib/motion'
import { tickRefusal } from '@/lib/settings/role-resolve'   // (ro2) installed in the browser by the shell
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { MetaChip } from '@/components/om/meta-chip'
import { Tabs } from '@/components/om/tabs'
import { Tooltip } from '@/components/om/tooltip'
import { PortalMenu } from '@/components/om/portal-menu'
import { useSnackbar } from '@/components/om/snackbar'
import { AssignPopover } from '@/components/leads/assign-popover'
import { couldnt, useRun } from '@/components/leads/tasks/use-run'
/* (parity P-03 · P-08 · P-09, package K-A2) the lead's Create strip, the lead's Stage button and stage menu, the lead's form */
import { QuickLinkItems, QuickLinks } from '@/components/leads/detail/quick-links'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { LeadFormModal, type LeadFormData, type LeadFormField, type LeadFormOpen, type ProjectFormField, type ProjectFormValues } from '@/components/leads/lead-form'
import { CREATE_EVENTS } from '@/components/leads/tasks/use-create-intent'
import { useSheetLayout } from '@/components/om/sheet'
import { useShortcut } from '@/lib/keys/store'
import { CHANGE_RULE } from '@/lib/projects/policy'
import type { CustomValues } from '@/lib/leads/custom-fields-model'
import { createVariationOrder } from '@/app/projects/money-actions'
import { ProjectStageButton, ProjectStageMenu, TEAM_RULE, stageChipTone, stageWord, type ProjectStageFacts, type ProjectStageMove } from './stage-menu'
import { PageHeaderL2 } from '@/components/shell/page-header-l2'
import { GHOST_MIN_MS, PageReveal } from '@/components/shell/page-reveal'
import { assignMembers, updateLead } from '@/app/leads/actions'
import { openLeadDesign } from '@/app/visualizer/actions'
import { renameProject, setProjectDates, setProjectValue, startProject, undoProjectValue,
  contractFolderFor, editProjectDetails, linkProjectContract, putProjectOnHold, readProjectContracts, resumeProject, undoHoldChange, type HoldUndo } from '@/app/projects/actions'   // (gaps build, package A) + hold · details · contract
import { uploadPicked } from '@/components/leads/files/upload-picture'
import { holdSummary } from '@/lib/projects/hold'
import { HoldProjectDialog, ProjectContractDialog } from './project-record-dialogs'
import { backLabel as backLabelFor, fromLabel, withFrom } from '@/lib/nav'
import { copyText } from '@/lib/clipboard'
import { useMaisonAi } from '@/lib/maison-ai'
import { useProjectMaison } from './use-project-maison'   // (gaps build I)
import { overviewShapeOf } from './overview/shape'   // (simplify S-01) the page's shape for its ghost — the money tab and the type chip — K-N's
import { projectInfoDocuments } from './overview/documents'   // (simplify S-01) Key documents → the info column's Project info rows — K-N's · (the standard page 2026-11-25) the Overview's column
import { MOBILE, PHONE_SIDEWAYS, TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { primaryTabOf } from './overview/upright'   // (Projects on the move 2026-11-02, P-05) the view the header's action works on
import { ActivityPopup, ClientDetailsPopup, closeGuarded } from './record-popups'   // (the project page 2026-11-24, P5 · P7) — (the standard page 2026-11-25) Client details and Activity, on both pages
import { STAGE_LABEL, defaultProjectName } from '@/lib/projects/model'
import { PROJECT_TABS, UNCOUNTED_VIEWS, countWords, groupOf, isProjectPanel, projectBase, projectHref, projectTabGroups, type ProjectPanel, type ProjectTabGroup } from '@/lib/projects/tabs'
import { primaryDrawnOn, primaryDrawnOnStandard, scheduleHoldsTodos, standardViewCountsOf, viewCountsOf } from '@/lib/projects/needs-you'   // (the consistency round 2026-11-25) one count set · one door a screen — (the standard page 2026-11-25) on both pages
import { ProjectViews, ViewsEndProvider, ViewsWatchProvider, createViewsWatch, useViewsDrawn } from './project-views'   // (the consistency round 2026-11-25, A3-08) — (the Projects polish 2026-11-26, D1) the switch in the view's toolbar again
import { ROLE_PLURAL, knobOf, menuRoleOf, projectPageOf } from '@/lib/menu/model'   // (the consistency round 2026-11-25, A2-24) a closed tab says why — (the standard page 2026-11-25) the studio's page
import { useSeedStudio } from '@/lib/ghost-shape'
import type { ProjectDetail } from '@/lib/projects/queries'
import { tellClientText, waLink } from '@/lib/projects/tell-client'   // (simplify P2 §6.8, contract D) Resume's "Tell {client}"
import { unsentWords } from '@/lib/notifications/held'   // (simplify round 2, R2-C) Resume's Undo takes the held email back
import { readClientTell } from '@/app/projects/tell-actions'
import { stashSitePhotos } from './updates/site-photos'   // (simplify S-23 · contract C) the site bar's Photos hands its picks to the composer
import { ProjectContextProvider, type ProjectAction, type ProjectContextValue } from './project-context'
import type { SetupAction } from '@/lib/projects/getting-started'
import { ProjectMenuItems, PROJECT_MENU_WIDTH, type ProjectMenuAction } from './project-menu'
import { ProjectLayoutsDialog } from '@/components/planner/project-layouts-dialog'
import { ProjectOverview, type ProjectStep } from './project-overview'   // (the standard page 2026-11-25) OpenMaison's standard page draws the Overview again
import { ContactPhone, InfoColumn } from '@/components/leads/detail/info-column'   // (parity P-01) the lead's column — (the project page 2026-11-24, P5) in Client details; its phone row in the header
import { suggestMember } from '@/lib/leads/suggest'   // (parity P-17) REG-612's suggestion when nobody is on it
import { phoneDigits, phoneDisplay, titleCaseName, greetName } from '@/lib/format'
import { scopeWords } from '@/lib/projects/model'   // (the project page 2026-11-24, P5) the scope, in Client details › Other info
import type { StatusItem } from '@/lib/projects/queries'
import { ProjectDatesDialog, ProjectValueDialog, StartProjectDialog } from './project-dialogs'
import { ProjectGhost, useRememberPrimaryHere, useRememberPrimaryOff, useRememberProjectShape, useRememberSiteBar, type ProjectShape } from './project-ghost'
import { ClientAccessPanel } from '@/components/portal/client-access-panel'
import { useProjectEnding } from './ending/use-project-ending'   // (Projects round 7)
import { HandoverBar } from './ending/handover-bar'
import { isAccounting, opensPath, opensProjectView, projectsHome } from '@/lib/settings/roles'   // (parity map, PR-022) · (pending modules S07) where its crumb and Back lead
import { todoPlaceHref, viaTodoPlace } from '@/lib/menu/todo-door'   // (the to-do doors, REG-6109)
import styles from './project-frame.module.css'
import { MEMBERS_SAVED } from '@/lib/leads/assign-policy'   // (UAT round 2026-11-01, row 367) one wording for the assign snackbar
import { leaveThen } from '@/components/company/leave-guard'   // (the project page 2026-11-24) a popup's draft asks before it is lost

/** (simplify S-03) A group's tab opens its first view this viewer may open — Money only for whoever sees money (F-17), and on its own address
    over its refusal (fix-G, G-37). */
const firstView = (g: ProjectTabGroup, open: (slug: string) => boolean) => g.views.find((v) => open(v.slug))?.slug ?? null

/** The Assign popover's place under the control that opened it, kept inside the viewport (its 400 × 456). */
const assignAt = (el: HTMLElement) => {
  const r = el.getBoundingClientRect()
  return { el, top: Math.max(16, Math.min(r.bottom + 4, window.innerHeight - 472)), left: Math.max(16, Math.min(r.left, window.innerWidth - 416)) }
}

/**
 * (REG-931) A project's page — the lead page's frame (REG-91…: the L2 header whose Back returns where you came from, REG-465; the house
 * tab strip; the cards) carrying the project: its name, number and stage in the header; ONE filled action that follows the stage
 * (`primaryAction`, lib/projects/next-step.ts — round 1: Start the project); everything else in one kebab (the project's menu, the listing's
 * row menu's items). Tabs from lib/projects/tabs.ts: Overview here, Tasks · Files · Activity the lead's own components carried on (`body`).
 * (parity P-03 · P-08 · P-09 · P-11, 2026-10-08) The lead page's pieces: the "Stage: X ▾" button and stage menu (components/projects/stage-menu),
 * the Create strip with the project's set, ONE Edit details (the lead's form, the project's section after it), the ⋮ in the lead's voice.
 */
export function ProjectFrame({ d, tab, body, origin, views }: { d: ProjectDetail; tab: string; body?: ReactNode; origin?: string
  /** (the project page 2026-11-24, P2 · P3) a view switch the frame draws above the body — the Schedule's Timeline (its own top has no title line) */
  views?: ReactNode }) {
  const { project: p, lead } = d
  /* (parity map, PR-022 · FR-040) Accounting opens a project for its Money and Files: no stage, no Create strip, no ⋮, no Maison AI
     suggestions and no filled button of the team's — the strip holds Money · Files */
  const books = isAccounting(d.viewer.role)
  /* (the standard page 2026-11-25 — REG-6456, Vicky: "our default should have default what we had earlier" — his pick "Demo back to earlier") the
     studio's project page, a setting the shell installs with the menu: **OpenMaison's standard** (the default studio's and every new studio's — the
     Overview first, seven tabs, Notes & logs a view) or **Schedule first** (Urban Home's option, round 9 and today's additions: no Overview, six
     tabs, the Schedule's To-dos modal, each tab's top). One frame draws both; what differs reads `standard`. */
  const standard = projectPageOf() === 'standard'
  const router = useRouter()
  const snackbar = useSnackbar()
  const { run } = useRun()
  /** Every tab's and every in-page link keeps where the project was opened from (REG-465). */
  const href = (slug: string, query?: string) => {
    const parts = [query, origin ? `from=${encodeURIComponent(origin)}` : undefined].filter(Boolean)
    const base = projectHref(p.id, slug)
    return parts.length ? `${base}?${parts.join('&')}` : base
  }
  const here = () => `${window.location.pathname}${window.location.search}`
  const [kebab, setKebab] = useState(false)
  const [viewsEnd, setViewsEnd] = useState<HTMLElement | null>(null)   // (Vicky's Schedule layout 2026-11-25) the views row's right end, for a view's doors
  const [viewsWatch] = useState(createViewsWatch)   // (the Projects polish 2026-11-26, D1) the switches the body draws in its toolbar
  const kebabRef = useRef<HTMLSpanElement>(null)
  /* (parity P-08) the header's Stage ▾ — the lead's button and its stage menu */
  const [stageOpen, setStageOpen] = useState(false)
  const stageRef = useRef<HTMLSpanElement>(null)
  const [starting, setStarting] = useState(false)
  const [dates, setDates] = useState<false | 'start' | 'end'>(false)   // (fix-A, A-28) which field the row named
  const [valueOpen, setValueOpen] = useState(false)
  const [assign, setAssign] = useState<{ el: HTMLElement; top: number; left: number } | null>(null)
  const [access, setAccess] = useState(false)   // (Projects r4a) the Client access panel (board 8)
  /* (gaps build, package A) On hold · the Contract step — (parity P-09) Edit details is the lead's form on the project's lead */
  const [holdOpen, setHoldOpen] = useState(false)
  const [editForm, setEditForm] = useState<LeadFormOpen | null>(null)
  const [contractOpen, setContractOpen] = useState(false)
  const [plannerOpen, setPlannerOpen] = useState(false)   // (gaps build J, J-Q3) the project's layouts in the 3D Space Planner
  const today = useMemo(() => new Date(d.now), [d.now])
  /* (Projects round 7) the ending's dialogs — the header's Complete handover / Review the handover, the bar, the kebab; a delete leaves
     for where the project was opened from (the listing when that was the project itself) */
  const ending = useProjectEnding({ origin, onDeleted: () => router.push(origin && !origin.startsWith(projectHref(p.id)) ? origin : '/projects') })
  const target = { id: p.id, name: p.name }
  /* (fix-A, A-22) the Overview's own shape, for the ghost that stands in for it: told to the reveal, remembered for the loader */
  /* (simplify S-01) K-N's Overview shape (Before work starts while set up, Coming up, Money / Closing, one brief) — the header's type chip and the
     column's Custom fields are the frame's */
  const shape: ProjectShape = { ...overviewShapeOf(d), typeChip: !!p.projectType, customFields: d.record.customFields.length > 0,
    ...(standard ? {} : { myWork: false }) }   // (the project page 2026-11-24) Schedule first draws no Overview's Open to-dos card — its loader remembers none; the standard page's Overview does
  useRememberProjectShape(p.id, shape)

  /* (parity P-11) the ⋮ in the lead's voice: Edit details · the record links · Invite to Portal · Copy Link · Delete — on a phone also the Create
     strip's AI Visualizer and 3D Space Planner; the stage rows went to the Stage ▾ (P-08) */
  const onMenu = (a: ProjectMenuAction) => {
    setKebab(false)
    if (a === 'edit') editDetails()
    else if (a === 'lead') router.push(withFrom(`/leads/${lead.id}`, here()))
    else if (a === 'quote' && d.quote) router.push(withFrom(`/quotes/${d.quote.id}`, here()))
    else if (a === 'contract' && d.contract) router.push(withFrom(`/contracts/${d.contract.id}`, here()))
    else if (a === 'copy') void copyText(`${window.location.origin}/projects/${p.id}`).then(() => snackbar({ message: 'Link copied' }), () => snackbar({ message: 'Couldn’t copy — please try again' }))
    else if (a === 'access') setAccess(true)
    /* (S46B, M7) the Invite to Portal panel's See it as {client}: the real portal as the client, read-only, in a new tab — on the press */
    else if (a === 'preview' && d.withClient.portal.home) window.open(`${d.withClient.portal.home}/preview?client=${encodeURIComponent(lead.id)}`, '_blank')
    /* (S46B, M6) the Stage menu's Completed row from ⋮: Complete handover — Review the handover while one waits for this Owner or Admin */
    else if (a === 'complete') ending.open(d.ending.request && d.ending.runs ? 'review' : 'complete', target)
    else if (a === 'delete') ending.open('delete', target)   // (Projects round 7) "{name} deleted" with Undo (P-14)
    else if (a === 'visualizer') openVisualizer()   // (fix-A) 1.0's Photo Renders
    else if (a === 'planner') setPlannerOpen(true)   // (gaps build J, J-Q3)
  }
  /* (parity P-08 · Q-24) Every stage row runs its own flow, each dialog with its own title: Start the project · Complete handover (Review the
     handover, while one waits for this viewer) · Reopen · Put on hold (Change the hold, from the current On hold row) · Resume. The Overview's
     Project stages rows run the same flows (`openStep`). */
  /* (S46B, M7) See it as {client} in ⋮ — the panel's own rule: whoever works on the client (its team, their Managers, Owners, Admins), and not
     once their access is withdrawn (the panel offers it then neither); the row says why in its second line (REG-728) */
  const portal = d.withClient.portal
  /** (the consistency round 2026-11-25) what the tabs' tops are drawn with — the stage, the hold, the Schedule's Start card (no milestones yet) */
  const topFacts = { stage: p.stage, hold: p.hold ?? null, startCard: !d.schedule }
  const clientFirst = greetName(titleCaseName(lead.name))
  const seeAs = portal.home ? { first: clientFirst, why: !portal.mayAct ? TEAM_RULE : portal.state === 'withdrawn' ? `${clientFirst} can no longer open the portal` : null } : undefined
  /* (the project page 2026-11-24, P5) the client's number — the header's and Client details' — copied and opened in WhatsApp as the info column
     does (REG-287's one copy format; the house wa.me link) */
  const touchNow = useMediaQuery(TOUCH_TABLET)
  const copyPhone = () => { void copyText(phoneDisplay(lead.phone)).then(() => snackbar({ message: 'Copied to clipboard' }), () => snackbar({ message: 'Couldn’t copy — please try again' })) }
  const openWhatsApp = () => { window.open(`https://wa.me/65${phoneDigits(lead.phone)}`, '_blank', 'noopener') }
  /* (the standard page 2026-11-25 — REG-6480, Vicky: "since there is a client name in the header we can make it clickable so that it opens the client
     details in the modal window") the client's name at the title's end ("HDB 5-Room — Benjamin Han", the name a project takes by default — Q-05) is
     the door to Client details, on both pages and every tab; a project named by hand without it carries the name as a door on the chips' line
     instead, and the ⋮ keeps a Client details row (the chips step aside under 1025). Never Accounting's (their frame is the books'). */
  const clientWords = books ? null : [lead.name, titleCaseName(lead.name)].find((w) => !!w && (p.name === w || p.name.endsWith(` — ${w}`))) ?? null
  /* (round 15 2026-11-27 — Vicky: "go ahead with as you recommend", call 11) …but on OpenMaison's standard page the Overview tab's info column IS that
     record on screen, so there the name is the title's plain words (no underline, no press — one door, not two, REG-6502); every other tab, and
     Schedule first's every tab, keep the door. The ⋮'s Client details row stands where the title is no door (the rule for a title without the name),
     its popup under the ⋮. */
  const nameDoor = !!clientWords && !(standard && tab === '')
  const stageFacts: ProjectStageFacts = { stage: p.stage, held: !!p.hold, startedAt: p.startedAt ? p.startedAt.getTime() : null, mayChange: d.mayChange, mayHold: d.may['project-hold'], changeWhy: tickRefusal(d.viewer, 'project-change'), holdWhy: tickRefusal(d.viewer, 'project-hold'),   // (ro2) the tick's words when the tick refused
    mayHandover: d.ending.mayHandover, runs: d.ending.runs, requested: !!d.ending.request }
  const runStage = (m: ProjectStageMove) => {
    if (m === 'start') setStarting(true)
    else if (m === 'complete' || m === 'review') ending.open(m, target)
    else if (m === 'reopen') ending.open('reopen', target)
    else if (m === 'hold' || m === 'changeHold') setHoldOpen(true)
    else if (m === 'resume') resume()
  }
  /* (parity P-09 · D-08 · Q-04, the owner's pick 2026-10-08) ONE Edit details: the lead's form on the project's lead — the client's details as
     the lead page edits them (a Won project's client IS its lead's: edited in place, Q-04), NRIC / FIN, Customer ID, Area size and its unit and
     the studio's custom fields included — then the project's own section (its name, type and rooms). The ⋮'s first row, E, the info column's
     pencil (the column's rows stay inert, as the lead's do) and a `?edit=1` landing open it; whoever may not change the project is told why. */
  const editDetails = useCallback((focus?: LeadFormField | ProjectFormField) => {
    if (!d.mayChange && !(d.record.lead.direct && d.may['project-client'])) { snackbar({ message: couldnt('edit the details', CHANGE_RULE) }); return }   // (ro2) a direct project's client is its own row
    setEditForm({ mode: 'edit', lead: d.record.lead, ...(focus ? { focus } : {}) })
  }, [d.mayChange, d.may, d.record.lead, snackbar])
  const saveDetails = async (data: LeadFormData, extras?: { customValues?: CustomValues; project?: ProjectFormValues }): Promise<boolean> => {
    const next = extras?.project
    if (!next) return false
    const was = d.record.lead
    const typed = next.name !== p.name
    const ok = await run('save the details', async () => {
      /* a name typed by hand first — a name another project holds refuses before anything else is written */
      if (typed) { const r = await renameProject(p.id, next.name); if ('error' in r) return r }
      /* the client's details as the lead page saves them — its checks, the changed fields in Activity, the portal sign-in moving with the phone */
      await updateLead(lead.id, { ...data, customValues: extras?.customValues })
      const r = await editProjectDetails(p.id, { projectType: next.projectType, scope: next.scope }); if ('error' in r) return r
      /* (Q-05) a default name follows the client and the property type — never a name someone typed (editProjectDetails' own rule) */
      if (!typed) {
        const before = defaultProjectName(was.propertyType, titleCaseName(was.name)), after = defaultProjectName(data.propertyType || 'Others', titleCaseName(data.name))
        if (p.name === before && after !== before) await renameProject(p.id, after)   // a name another project holds: the name stays as it was
      }
    }, 'Details saved', { refresh: true })   // (parity P-14) the one sentence for an edit, on both records
    if (ok) setEditForm(null)
    return ok
  }
  /* (REG-713 · parity P-09 · D-15) E edits the project and A opens Assign on every tab — Assign hangs from the info column's Collaborators link
     when it is on screen, else from the Stage button, the header's nearest control (the lead page's `assignByKey`) */
  useShortcut('edit', editDetails, !books, 'Edit the project')
  /* (parity P-11) a menu elsewhere (the listing's row ⋮) asks for Edit details with `?edit=1`: the form opens once the page has revealed, and the
     address keeps nothing (the `?new=` landings' way, components/leads/tasks/use-create-intent.ts) */
  const params = useSearchParams()
  const [landEdit] = useState(() => params.get('edit') === '1')
  const editLatest = useRef(editDetails)   // the address change re-reads the page — the landing opens with the latest record
  useEffect(() => { editLatest.current = editDetails })
  useEffect(() => {
    if (!landEdit) return
    const q = new URLSearchParams(window.location.search); q.delete('edit')
    router.replace(`${window.location.pathname}${q.size ? `?${q}` : ''}`, { scroll: false })
    const t = window.setTimeout(() => editLatest.current(), GHOST_MIN_MS)
    return () => window.clearTimeout(t)
  }, [landEdit, router])
  /* (simplify Q-16) Won opens the new project: the lead's page (another layout, so another snackbar host) hands its sentence over with
     `?created=1` — "Project P-… created" is said here, once, and the address keeps nothing */
  const [landCreated] = useState(() => params.get('created') === '1')
  useEffect(() => {
    if (!landCreated) return
    const q = new URLSearchParams(window.location.search); q.delete('created')
    router.replace(`${window.location.pathname}${q.size ? `?${q}` : ''}`, { scroll: false })
    snackbar({ message: `Project ${p.number} created` })
  }, [landCreated, router, snackbar, p.number])
  /* (the consistency round 2026-11-25 — A2-24) a tab the studio's menu closes for this role redirects here with `?closed=<tab>`: the page says why in
     one line — "Client is closed for Designers at Urban Home Design — opened Schedule" *(invented copy)* — and the address keeps nothing */
  const studioName = useSeedStudio()
  const [landClosed] = useState(() => params.get('closed'))
  const closedLine = useMemo(() => {
    if (!landClosed) return null
    const g = groupOf(landClosed)
    if (landClosed === 'money' && opensProjectView(d.viewer.role, 'money')) return `Payments are the project team’s — opened ${groupOf(tab).label}`   // (round 19, PRJ-31) the menu opens it; the team doesn't (the lock card's words)
    const whole = g.views.every((v) => !opensProjectView(d.viewer.role, v.slug))
    const what = whole ? g.label : PROJECT_TABS.find((t) => t.slug === landClosed)?.label ?? g.label
    const who = (ROLE_PLURAL as Record<string, string>)[menuRoleOf(d.viewer.role)] ?? 'this role'
    return `${what} is closed for ${who} at ${studioName} — opened ${groupOf(tab).label}`
  }, [landClosed, d.viewer.role, studioName, tab])
  useEffect(() => {
    if (!closedLine) return
    const q = new URLSearchParams(window.location.search); q.delete('closed')
    router.replace(`${window.location.pathname}${q.size ? `?${q}` : ''}`, { scroll: false })
    snackbar({ key: 'project-closed-tab', message: closedLine })
  }, [closedLine, router, snackbar])
  /* (the project page 2026-11-24, P5 · P6 · P7 — Vicky: "go with your recommendations and build it") The tab row's three popups — Client details ·
     Notes & logs · Activity —, one at a time. `?panel=client|notes|activity` opens one on arrival (the old Notes & logs and Activity addresses
     redirect here with it, the bell, ⌘K and Activity's own links use it), `?open=` naming the note it opens on; the address then keeps neither
     (the `?edit=1` landing's way). Notes & logs and Activity follow the role's Files tick (Settings › Menu); Client details is everyone's on the
     project but Accounting's (their frame is the books'). */
  /* (the standard page 2026-11-25 — REG-6480 · 6490 · 6492) two popups, on both pages: Client details (the header's client name) and Activity (the
     header's ⋮). Notes & logs is a view again everywhere — Files & notes' on the standard page, its own tab on Schedule first — never a popup */
  const panelOpens = (k: ProjectPanel) => !books && (k === 'client' || (k === 'activity' && opensProjectView(d.viewer.role, k)))
  const [panel, setPanel] = useState<{ kind: ProjectPanel } | null>(null)
  const arrivedPanel = params.get('panel')
  const [panelSeen, setPanelSeen] = useState<string | null>(null)
  const panelArrival = `${arrivedPanel ?? ''}|${params.get('open') ?? ''}`
  if (isProjectPanel(arrivedPanel) && panelArrival !== panelSeen) {   // render-phase adjust — also when the page is already open (a door from the popup itself)
    setPanelSeen(panelArrival)
    if (panelOpens(arrivedPanel)) setPanel({ kind: arrivedPanel })
  } else if (!isProjectPanel(arrivedPanel) && panelSeen !== null) setPanelSeen(null)   // the address let it go — the same door may open it again
  useEffect(() => {
    if (!isProjectPanel(arrivedPanel)) return
    const q = new URLSearchParams(window.location.search); q.delete('panel')
    router.replace(`${window.location.pathname}${q.size ? `?${q}` : ''}`, { scroll: false })
  }, [arrivedPanel, router])
  const closePanel = useCallback(() => setPanel(null), [])
  const guardedClose = useMemo(() => closeGuarded(closePanel), [closePanel])
  const togglePanel = (k: ProjectPanel) => { if (panel?.kind === k) guardedClose(); else leaveThen(() => setPanel({ kind: k })) }
  const openPanel = (k: ProjectPanel, o?: { openId?: string | null }) => {
    /* (the standard page 2026-11-25 — REG-6492) Notes & logs is a view on both pages — a door to it opens the view, the note named */
    if (k === 'notes') { if (opensProjectView(d.viewer.role, 'notes')) router.push(href('notes', o?.openId ? `open=${encodeURIComponent(o.openId)}` : undefined)); return }
    if (panelOpens(k)) leaveThen(() => setPanel({ kind: k }))
  }
  const pathname = usePathname()
  const [panelPath, setPanelPath] = useState(pathname)
  if (panelPath !== pathname) { setPanelPath(pathname); if (panel && !isProjectPanel(arrivedPanel)) setPanel(null) }   // a new view closes it
  const clientRef = useRef<HTMLButtonElement>(null)   // (the standard page 2026-11-25 — REG-6480) the header's client name, the popup's anchor

  /* (gaps build, package A — M-01) a hold and a resume answer with one sentence and an Undo that puts the project back as it was */
  const holdUndo = (u: HoldUndo, back: string) => () => { void run('put it back', async () => { const x = await undoHoldChange(u); if (!('error' in x)) snackbar({ message: `${back}${unsentWords(x.unsent)}` }); return x }, undefined, { refresh: true }) }   // (simplify round 2) the Undo says when it kept the client's message from going
  /* (simplify P2 §6.8 · Q-12, contract D) …and a resume offers to tell the client: under its Undo, "Tell {client}" opens the WhatsApp draft
     (K-T's words, lib/projects/tell-client.ts) on the press itself, as every WhatsApp door does (REG-534). Nothing goes without that press. */
  const resume = () => {
    void run('resume the project', async () => {
      const r = await resumeProject(p.id); if ('error' in r) return r
      /* (simplify round 2, R2-C) the client's "running again" email waits out this Undo — the Undo takes it back and says so; its sentence
         replaces the Tell {client} offer below (same key), so nothing is left to tell */
      const u = r.undo
      snackbar({ message: `${p.name} is running again`, actionLabel: 'Undo', onAction: () => {
        void run('put it back', async () => {
          const x = await undoHoldChange(u)
          if (!('error' in x)) snackbar({ key: 'tell-client', message: `${p.name} is on hold again${unsentWords(x.unsent)}` })
          return x
        }, undefined, { refresh: true })
      } })
      const t = await readClientTell(p.id).catch(() => null)   // the words are drafted now, so the press opens WhatsApp at once
      if (t && !('error' in t)) {
        const first = greetName(t.client)
        const text = tellClientText('resume', { client: t.client, studio: t.studio, url: t.path ? `${window.location.origin}${t.path}` : null })
        snackbar({ key: 'tell-client', message: `Let ${first} know on WhatsApp`, actionLabel: `Tell ${first}`, onAction: () => { window.open(waLink(t.phone, text), '_blank', 'noopener') } })
      }
    }, undefined, { refresh: true })
  }
  const readContracts = useCallback(() => readProjectContracts(p.id), [p.id])
  const openAssign = (el: HTMLElement) => {
    setAssign((cur) => (cur?.el === el ? null : assignAt(el)))
  }
  const assignByKey = useCallback(() => {
    const at = Array.from(document.querySelectorAll<HTMLElement>('[data-kb="assign"]')).find((el) => el.getClientRects().length > 0) ?? stageRef.current
    if (at) setAssign(assignAt(at))
  }, [])
  useShortcut('assign', assignByKey, !books, 'Assign')
  /* (fix-A, the 1.0 parity gap: 1.0's project header had Photo Renders) the project's lead's design in the AI Visualizer — found, or made on
     first open, as the lead page's quick link does (`openLeadDesign`); Back returns here. Nothing metered (Q-30). */
  const [openingDesign, startOpeningDesign] = useTransition()
  const openVisualizer = () => {
    if (openingDesign) return
    const back = here()
    startOpeningDesign(async () => {
      const r = await openLeadDesign(lead.id).catch(() => ({ error: 'Couldn’t open the design — please try again' }))
      if ('error' in r) { snackbar({ message: r.error }); return }
      startOpeningDesign(() => router.push(withFrom(`/visualizer/${r.id}`, back)))
    })
  }
  const onSetup = (s: SetupAction, el?: HTMLElement) => {
    if (s === 'dates:start' || s === 'dates:end') setDates(s === 'dates:end' ? 'end' : 'start')
    else if (s === 'value') setValueOpen(true)
    else if (s === 'quote' && d.quote) router.push(withFrom(`/quotes/${d.quote.id}`, here()))
    else if (s === 'invite') setAccess(true)   // (Projects r4a) Getting started › Invite the client
    else if (s === 'schedule') router.push(href('schedule'))   // (Projects round 2)
    else if (s === 'contract') setContractOpen(true)   // (gaps build, package A — 6)
    /* (fix-A, A-11) the popover anchors to the row that was pressed; (parity P-01) else the info column's Collaborators link, as A finds it */
    else if (s === 'assign') { const at = el ?? Array.from(document.querySelectorAll<HTMLElement>('[data-kb="assign"]')).find((x) => x.getClientRects().length > 0) ?? null; if (at && d.assignable.length) openAssign(at) }
  }
  /* (parity P-02) a Project stages row with no address — and the FAB's "What needs attention?" row — opens one of the page's own dialogs */
  const runItem = (r: NonNullable<StatusItem['run']>) => {
    if (r === 'invite' || r === 'dates:end') onSetup(r)
    else if (r === 'visualizer') openVisualizer()
    else if (r === 'hold') setHoldOpen(true)
    else if (r === 'setup') document.querySelector('[data-card="needs"]')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })   // (simplify S-01) Getting started's leftovers are Needs you rows ("Before work starts")
  }
  /* (parity P-01 · P-09 · Q-04) the info column's pencil — the frame's Edit details (`editDetails`, package K-A2): the lead's form in place, a
     Won project's client being its lead's, with the project's own section after it */
  const editRecord = () => editDetails()
  /* (parity P-05 · A-07) the step a Project stages row presses into — the flows the kebab and the primary already run */
  const openStep = (step: ProjectStep) => {
    if (step === 'start') setStarting(true)
    else if (step === 'handover') ending.open(d.ending.request && d.ending.runs ? 'review' : 'complete', target)
    else if (step === 'reopen') ending.open('reopen', target)
    else if (step === 'resume') resume()
  }
  /* (simplify S-02, the build's contract B) ONE door for an action — the header's filled button (now always the top Needs you row's action) and
     every Needs you row (through the page's context): a `run` opens the page's own flow — every run of `PrimaryRun` —, an `href` navigates,
     keeping where the project was opened from (REG-465). `el` hangs Assign from the control that was pressed. */
  const keepFrom = (to: string) => (origin && to.startsWith(projectBase(p.id)) && !/[?&]from=/.test(to) ? `${to}${to.includes('?') ? '&' : '?'}from=${encodeURIComponent(origin)}` : to)
  const runAction = (a: ProjectAction, el?: HTMLElement | null) => {
    const r = a.run
    if (r === 'start') setStarting(true)
    else if (r === 'update') router.push(href('updates', 'compose=1'))   // (REG-957) the Updates tab, its composer open
    else if (r === 'schedule') router.push(href('schedule'))   // (Projects round 2) the Start card
    else if (r === 'share') router.push(href('schedule', 'share=1'))   // (Projects round 2) Share changes opens on the Schedule
    else if (r === 'handover') ending.open('complete', target)   // (Projects round 7) Complete handover
    else if (r === 'review') ending.open('review', target)
    else if (r === 'resume') resume()   // (gaps build, package A — M-01)
    else if (r === 'invoice') router.push(href('money', `open=${encodeURIComponent(a.target ?? '')}&send=1`))   // (gaps build B, item 5) Money, the invoice's send open
    /* (simplify S-02) Getting started's leftovers are Needs you rows now ("Before work starts") — the same dialogs Getting started opened */
    else if (r === 'invite' || r === 'assign' || r === 'contract' || r === 'value' || r === 'dates:start' || r === 'dates:end') onSetup(r, el ?? undefined)
    else if (a.href) router.push(keepFrom(a.href))
  }
  const primaryRef = useRef<HTMLSpanElement>(null)
  const pressPrimary = () => { if (d.primary) runAction(d.primary, primaryRef.current) }
  /* (pending modules S22) the Dashboard's Needs you row lands on the step it named (`?run=<its run>`): the page's own flow opens once the page has
     revealed — only a step this viewer's Needs you offers right now, so the address can never open a refused one — and the address keeps
     nothing (the `?edit=1` landing's way). Start opens its sheet, Resume resumes with its Undo, Complete handover its sheet, Invite the panel. */
  const [landRun] = useState(() => params.get('run'))
  const runLatest = useRef<() => void>(() => {})
  useEffect(() => { runLatest.current = () => { const a = landRun ? d.needs.find((r) => r.action.run === landRun)?.action : undefined; if (a) runAction(a, primaryRef.current) } })
  useEffect(() => {
    if (!landRun) return
    const q = new URLSearchParams(window.location.search); q.delete('run')
    router.replace(`${window.location.pathname}${q.size ? `?${q}` : ''}`, { scroll: false })
    const t = window.setTimeout(() => runLatest.current(), GHOST_MIN_MS)
    return () => window.clearTimeout(t)
  }, [landRun, router])

  /* (parity P-03 · A-03 · D-02 · Q-21) The lead's Create strip with the project's set, on every tab: Task · Note · Contact Log open on their own
     tab as the lead's do (in place there, else the tab with its `?new=`), Update opens the Updates composer, Variation order starts one as
     Money's New ▾ does, AI Visualizer and 3D Space Planner as the ⋮ used to. ≤767 the strip is hidden — (simplify S-14 · Q-04) the ⋮ sheet
     opens with the strip's whole Create group, these same handlers. */
  const phoneSheet = useSheetLayout()
  /* (Projects on the move 2026-11-02, P-07 — PM-07) …and under a finger up to 1024 (a phone held sideways included) the project's strip is not
     drawn either: its nine glyphs were 28 wide with their names in tooltips a finger never sees. Its ⋮ opens with the same Create group — the
     phone's rows, the strip's own handlers. The lead page keeps its strip (REG-2734: components/leads/detail/quick-links.tsx is untouched). */
  const touchTablet = useMediaQuery(TOUCH_TABLET)
  const sideways = useMediaQuery(PHONE_SIDEWAYS)
  const createInMenu = phoneSheet || touchTablet || sideways
  const [startingVo, startVo] = useTransition()
  const newVariation = () => {
    if (startingVo) return
    const back = here()
    startVo(async () => {
      await run('start the variation order', async () => {
        const r = await createVariationOrder(p.id); if ('error' in r) return r
        startVo(() => router.push(withFrom(`/quotes/${r.id}`, back)))
      })
    })
  }
  const onCreate = (label: string) => {
    if (label === 'Meeting') { if (tab === 'meetings') window.dispatchEvent(new CustomEvent(CREATE_EVENTS.meetings)); else router.push(href('meetings', 'new=1')) }   // (pending modules S23) a site meeting
    else if (label === 'Update') router.push(href('updates', 'compose=1'))   // (REG-957) pressed again while there, it opens at once
    else if (label === 'Variation order') newVariation()
    else if (label === 'AI Visualizer') openVisualizer()
    else if (label === '3D Space Planner') setPlannerOpen(true)   // (gaps build J, J-Q3) the project's layouts
  }
  /* (the to-do doors, 2026-11-23 — REG-6109) the Create strip's and ⋮ › Create's To-do go through the to-do's door: while the studio's menu closes
     the project's To-dos tab for this role and keeps the To-dos place, it opens the place's add row on this project (lib/menu/todo-door.ts) */
  const todosVia = viaTodoPlace(d.viewer.role, 'project')
  const linkOpen = (t: string) => opensProjectView(d.viewer.role, t) || (t === 'tasks' && todosVia)
  const onNewTask = () => { if (todosVia) router.push(todoPlaceHref({ leadId: d.record.lead.id, add: true })); else if (tab === 'tasks') window.dispatchEvent(new CustomEvent(CREATE_EVENTS.tasks)); else router.push(href('tasks', 'new=1')) }
  /* Note and Log open on the Notes & logs view, in place there, else the view with its `?new=` — (the standard page 2026-11-25, REG-6492) on both pages
     again (round 9 had opened the popup with the draft started) */
  const onNewNote = (kind: 'note' | 'contact') => { if (tab === 'notes') window.dispatchEvent(new CustomEvent(CREATE_EVENTS.notes, { detail: { kind } })); else router.push(href('notes', `new=${kind}`)) }

  /* (REG-507) Maison AI, scripted from this project's own records — (REG-1061) raised over the Schedule's phone dock (Add milestone), as the
     listing raises it over its review banner, so it never covers the button */
  const phone = useMediaQuery(MOBILE)
  /* (gaps build I, I-Q16 · I-Q17) the suggestions do things now — through the project's own actions and rules (components/projects/use-project-maison.ts) */
  /* (parity P-02 · Q-02) …and the Overview's brief runs through them: its two buttons are the FAB's own */
  const maison = useProjectMaison({ projectId: p.id, name: p.name, client: greetName(lead.name), tab, stage: p.stage, mayChange: d.mayChange, hasSchedule: !!d.schedule,
    d, doors: { onSetup, onRunItem: runItem, onNeed: (r) => runAction(r.action) } })   // (simplify S-01) a row with no address runs the frame's own flow
  useMaisonAi(books ? [] : maison.suggestions, tab === 'schedule' && phone && d.mayChange && p.stage !== 'completed')

  /* (simplify S-03 · S-04 · Q-01) The strip's seven tabs — Overview · Tasks · Schedule · Client · Design · Money · Files & notes —, each opening
     its group's first view; the view on screen lights its group's tab. A tab's count is the sum of its views' (S-04's one rule: what waits on
     YOU there — K-N's `tabCounts`), Compliance's never (S-06: its view says "n to do this phase"). (Projects round 5, F-17) Money is the team's,
     Owners' and Admins' — (fix-G, G-37) on its own address it stays, selected, over its refusal. Keys 1–7 reach the seven (REG-713). */
  const viewOpen = (slug: string) => opensProjectView(d.viewer.role, slug) && (slug !== 'money' || !!d.money || tab === 'money')   // (parity map, PR-022) Accounting: Money · Files
  /* (the consistency round 2026-11-25 — lane F1, A1-01 · A3-29 · A3-47 · A2-05) ONE count set: every view counts exactly the Needs rows its top lists
     (the card head's "· n" — `topNeedsCount`), plus its own counted items (the to-dos overdue or due today, the meetings waiting) — Before work starts
     counts on the Schedule, a share only once the client can see the schedule, the week's update on Client, and the Schedule's to-dos column's due
     to-dos while the To-dos view is closed (lib/projects/needs-you.ts `viewCountsOf`). The server's `tabCounts` hands the views' own items. */
  const todosColumn = opensProjectView(d.viewer.role, 'tasks') || viaTodoPlace(d.viewer.role, 'project')
  /* (REG-6497) the Schedule's Open to-dos card is drawn with its "+ New to-do" — the strip's To-do steps back there */
  /* (the studio knobs 2026-11-27, call 15) …which only a studio whose `projects.schedule_todos` is `beside` draws: on the standard the strip keeps its To-do */
  const todosCardHere = tab === 'schedule' && todosColumn && !!d.schedule && p.stage !== 'completed' && knobOf('projects.schedule_todos') === 'beside'
  const clientSees = (portal.state === 'invited' || portal.state === 'opened') && !portal.paused
  /* (the standard page 2026-11-25) OpenMaison's standard page has no tabs' tops: its strip counts what waits in each view (S-04, as before 24 Nov) — the
     Overview's Needs card counts the rest itself */
  const counts = standard ? standardViewCountsOf({ own: d.tabCounts ?? {}, opens: viewOpen, todosColumn })
    : scheduleHoldsTodos(viewCountsOf({ ...topFacts, rows: d.needs, clientSees, own: d.tabCounts ?? {}, opens: viewOpen, todosColumn }))
  /* (the project page 2026-11-24, P1 · P2 · P4 · P9) the FIVE tabs, one order for everyone — Schedule · Client · Design · Payments · Files —; a count
     is what waits on you in its views (Schedule = Timeline + To-dos; Compliance counts nothing on the strip, S-06), and the tab says so on a
     pointer and on a tap of its count ("6 need your attention"). Keys 1–5 reach them (the house Tabs, REG-713). */
  const viewCounted = (v: { slug: string }) => !UNCOUNTED_VIEWS.includes(v.slug) && viewOpen(v.slug)
  /* (the consistency round 2026-11-25, A1-04) one number said once: in the OPEN group its view switch carries the split ("Timeline · 2 · To-dos · 1"),
     so the strip's badge steps back there; a closed group keeps its sum. A group of one view (Payments, Files) keeps its badge — no switch says it.
     (A2-05) The Schedule's own count is the Timeline's, which may hold the to-dos column's while the To-dos view is closed. */
  const openGroup = groupOf(tab)
  const switchHere = openGroup.views.filter((v) => viewOpen(v.slug)).length >= 2
  /* (the standard page 2026-11-25 — REG-6470) Schedule first's Schedule is one view now — (Vicky 2026-11-25, REG-6512) so it draws no row above the
     timeline: Contractors sits in the chart card's toolbar, as on OpenMaison's standard page.
     (the Projects polish 2026-11-26, D1) The switch is the view's toolbar's title again (the bodies' `ProjectViews`); the frame's row stands only
     while the body draws none — Files inside a folder, whose crumb takes the title's place. Before the body's first paint is counted (the server's
     render, hydration) it is read off the address: a folder open on Files. */
  const viewsDrawn = useViewsDrawn(viewsWatch)
  const rowHere = switchHere && (viewsDrawn === -1 ? tab === 'files' && !!params?.get('folder') : viewsDrawn === 0)
  const tabItems = projectTabGroups().flatMap((g) => {
    const v = firstView(g, viewOpen); if (v === null) return []
    const sum = g.views.reduce((n, x) => n + (viewCounted(x) ? counts[x.slug] ?? 0 : 0), 0)
    const count = g.key === openGroup.key && switchHere ? 0 : sum
    return [{ label: g.label, href: href(v), count, countLabel: count ? countWords(count) : undefined }]
  })
  const activeTab = href(firstView(groupOf(tab), viewOpen) ?? tab)
  /* (simplify contract B) what every tab's body may read: the Needs you rows (K-N's), the counts, the viewer, and the page's own doors */
  const context: ProjectContextValue = { projectId: p.id, origin, needs: d.needs, counts, viewer: d.viewer, money: !!d.money, href, run: runAction, openVisualizer, openPlanner: () => setPlannerOpen(true),
    /* (the project page 2026-11-24) the Overview's record and its doors, for the tabs' tops that took its pieces in (lane PC) */
    detail: d, flows: { setup: onSetup, step: openStep, resume, hold: () => setHoldOpen(true), runItem }, maison, openPanel }
  /* (simplify Q-04 · P2 §6.4) The phone's site bar, while the work runs and this viewer may post and change it: Photos · Done · Note · Message —
     the four on-site jobs one press away, on the house dock frame. Done marks the running milestone done (K-T's Mark done sheet, Schedule
     `?done=`); with several running it asks which first; with none it says why. */
  const siteBarOn = p.stage === 'in_progress' && !p.hold && d.mayChange
  useRememberSiteBar(p.id, siteBarOn)   // the loader's ghost draws it next time
  /* not on the Schedule: its own dock (Add milestone) holds the foot, and every row carries its Done — two bars would take a sixth of the phone.
     (Projects on the move 2026-11-02, P-09 — PM-10) …nor on Messages: the conversation's own composer owns the foot there (its Message would
     open what is already open, and the bar sat over the composer's Send). */
  const siteBar = siteBarOn && tab !== 'schedule' && tab !== 'messages'
  const running = d.schedule?.running ?? []   // (K-N) every milestone in progress, in the schedule's order
  const doneRef = useRef<HTMLButtonElement>(null)
  /* Photos: a browser opens its picker only on a press (iOS refuses one after a navigation), so the bar's own press opens the camera and leaves
     the photos for the composer it then opens — Updates `?compose=1&camera=1` (K-C's composer takes them; nothing picked, nothing opens) */
  const photosInput = useRef<HTMLInputElement>(null)
  const [donePick, setDonePick] = useState(false)
  const markDone = () => {
    if (running.length === 1) router.push(href('schedule', `done=${encodeURIComponent(running[0]!.id)}`))
    else if (running.length > 1) setDonePick((o) => !o)
    else snackbar({ message: d.schedule ? 'No milestone is running — start one on the Schedule first' : 'There’s no schedule yet — set it up first', actionLabel: 'Open Schedule', onAction: () => router.push(href('schedule')) })
  }
  /* (pending modules S07 — the steps' note after S06) the crumb and Back lead where this viewer may go: Accounting opens no Projects listing
     (it is the house gate for them), so their project starts at Finance — or at the Finance page they came from (`?from=`) */
  const home = projectsHome(d.viewer.role)
  const from = origin && opensPath(d.viewer.role, origin) ? origin : undefined
  const crumbs = books
    ? [from && fromLabel(from) && !from.startsWith('/projects') ? { label: fromLabel(from)!, href: from } : home]
    : [...(origin && fromLabel(origin) && !origin.startsWith('/projects') ? [{ label: fromLabel(origin)!, href: origin }] : []), { label: 'Projects', href: '/projects' }]
  /* (Projects on the move 2026-11-02, P-05 — PM-05 · PM-17) On a phone (and one held sideways) the header's filled action shows only on the view
     where its work is done — its Needs you row's `tab`; "Review the ask for more time" belongs to the Schedule, not to Tasks, Payments or Files.
     Elsewhere it is one tap away on the Overview's Needs your attention card. Tablets and the desk keep it on every tab. */
  const primaryHere = (standard ? primaryTabOf(d) : primaryTabOf(d) || 'schedule') === tab   // (the project page 2026-11-24) Schedule first: a step that was the Overview's is the Schedule's — (the standard page 2026-11-25) the Overview's on the standard page
  useRememberPrimaryHere(p.id, tab, primaryHere)   // the loader's ghost draws it where it showed last
  /* (the consistency round 2026-11-25 — lane F1, A1-02 · A3-02 · A4-03 · A4-04) ONE door a screen, Marcus's Schedule the rule: on the view whose top,
     feed or list draws the header's step's own row with its verb — Ryan's Schedule (Approve in the row), Benjamin's Updates (the review card's
     Approve), a Designer's Payments (Record a payment in the list) — the header's filled button steps back and the row carries it; every other view
     keeps it (S-02). A row folded under "Show n more" is not on screen — the header keeps it there. */
  /* (the standard page 2026-11-25 — REG-6458) the same rule on OpenMaison's standard page, where the Overview's Needs card lists the rows (six at rest
     at a desk, four on a phone) and the feeds and lists keep theirs */
  const primaryOff = (standard ? primaryDrawnOnStandard(d.needs, d.primary?.key, { ...topFacts, shown: phone ? 4 : 6 })
    : primaryDrawnOn(d.needs, d.primary?.key, { ...topFacts, shown: phone ? 2 : 3 })).includes(tab)
  useRememberPrimaryOff(p.id, tab, primaryOff)

  return (
    <PageReveal skeleton={<ProjectGhost tab={tab} shape={shape} siteBar={siteBar} primaryHere={primaryHere} primaryOff={primaryOff || !d.primary} />}>
      <div className={`${styles.body} ${styles.projectPage}`} data-testid="project-page">   {/* (held calls 2026-10-24, K-10) the header steps out of the sticky pair on a phone held sideways */}
        <PageHeaderL2
          scrollShadow={false}
          backHref={from ?? home.href}
          backLabel={backLabelFor(from, { leadName: lead.name, fallback: `Back to ${home.label}` })}
          crumbs={crumbs}
          title={p.name}
          titleDoor={nameDoor && clientWords ? { words: clientWords, label: 'Client details', open: panel?.kind === 'client', onPress: () => togglePanel('client'), testId: 'project-client-door' } : undefined}
          titleDoorRef={clientRef}
          chipsNote={p.number}   /* (the consistency round 2026-11-25, A1-22) the number never leaves with the chips: "Projects / P-2026-001" while they're off */
          chips={
            <>
              {/* (parity P-08 · A-04) the stage and its On hold mark left the chips: the Stage button names them, as the lead's does —
                  (the restore 2026-10-31, R-107) the number · project type · property type beside the title on every tab again (the calm
                  build had left them to the Overview's info column, so the number showed on no other tab); facts, so sentence case (T-06) */}
              <MetaChip kind="fact">{p.number}</MetaChip>
              {p.projectType ? <MetaChip kind="fact" icon="business_center">{p.projectType}</MetaChip> : null}
              {/* (fix-A, A-34) the property type rides in the name it defaults to (Q-05) — said once, the name keeps its line */}
              {p.name.includes(lead.propertyType) ? null : <MetaChip kind="fact" icon="home">{lead.propertyType}</MetaChip>}
              {/* (the project page 2026-11-24, P5) the client's number after the chips, on every tab — the info column's own phone row (Copy ·
                  WhatsApp; a call on a touch screen). The header's chips show from 1025 (REG-383 · REG-359 drop them on a tablet and a phone),
                  so there the number is in Client details — on a phone the ⋮'s Client details sheet, whose number calls on a tap. */}
              {/* (the consistency round 2026-11-25, A1-22) the first chip to step aside where the title would be cut — the number is in Client details */}
              {/* (the standard page 2026-11-25 — REG-6480) a title without the client's name: the name rides here as the door to Client details */}
              {!books && !clientWords ? <span className={styles.headPhone} data-chip-drop="first"><button ref={clientRef} type="button" className={styles.clientDoor} aria-haspopup="dialog" aria-expanded={panel?.kind === 'client'} onClick={() => togglePanel('client')} data-testid="project-client-door">{titleCaseName(lead.name)}</button></span> : null}
              {/* (Round 19, PRJ-13 · M3) the Overview's info column carries the number (Copy · WhatsApp) under the client's name: the header's chip steps aside there — one copy of the number, said where it is the door */}
              {lead.phone && !(standard && tab === '') ? <span className={styles.headPhone} data-chip-drop="first"><ContactPhone chip phone={lead.phone} touch={touchNow} onCopy={copyPhone} onWhatsApp={openWhatsApp} testId="project-head-phone" /></span> : null}
            </>
          }
          actions={
            <>
              {/* (parity P-08 · A-04 · D-01, the owner's pick 2026-10-08) the lead's "Stage: X ▾" at every width (it replaces fix-A A-25's chip in
                  the ≤1024 action row): the stage menu, key M; the one filled primary stays beside it */}
              {books ? null : <ProjectStageButton word={stageWord(stageFacts)} tone={stageChipTone(stageFacts)} open={stageOpen} anchor={stageRef} onPress={() => setStageOpen((o) => !o)} />}
              {d.primary && !books && !(tab === 'schedule' && !d.schedule) && !primaryOff ? (   /* (parity map, PR-022) Accounting's next steps are the Money tab's own rows */   /* (fix-B, B-16) on the Schedule's Start card (no milestones), Create schedule is the page's one filled button — (simplify S-02) whatever the top row's run */
                /* (the calm UI build 2026-10-27, 3-09) on a phone's Overview the brief leads with this step (lib/projects/briefs.ts — its first button), so
                   the header draws no button there; on the other tabs its words wrap rather than being cut */
                <span ref={primaryRef} className={`${styles.anchor} ${styles.primary}`} data-testid="project-primary" data-on-overview={(standard && tab === '') || undefined} data-elsewhere={primaryHere ? undefined : ''}>
                  <Button variant="primary" onPress={pressPrimary}><span className={styles.primaryLabel}>{d.primary.label}</span></Button>
                </span>
              ) : null}
            </>
          }
          titleActions={books ? undefined :   /* (parity map, PR-022) the project's ⋮ is its team's record — Accounting works from Money */
            <span ref={kebabRef} className={styles.anchor}>
              <Tooltip label="More options" disabled={kebab}>
                <IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={kebab} onClick={() => setKebab((o) => !o)} />
              </Tooltip>
              <PortalMenu open={kebab} anchor={kebabRef} onClose={() => setKebab(false)} align="right" width={PROJECT_MENU_WIDTH} role="menu" sheetTitle={p.name}>
                {/* (simplify S-14 · Q-04) ≤767, where the Create strip is hidden, the sheet opens with its Create group — the strip's own seven, the
                    strip's own handlers — then the record rows (the two it used to carry, AI Visualizer and 3D Space Planner, are in the group) */}
                {createInMenu ? <QuickLinkItems tabOpen={linkOpen} set="project" busy={openingDesign ? 'AI Visualizer' : startingVo ? 'Variation order' : null} onPicked={() => setKebab(false)}
                                              onTask={onNewTask} onNote={() => onNewNote('note')} onCallLog={() => onNewNote('contact')} onOther={onCreate} /> : null}
                {/* (the project page 2026-11-24, P12) the ⋮ in captioned groups — Project · Client · Money · then Complete handover · Delete — (the consistency
                    round 2026-11-25, A3-39) ≤767, where the tab row has no room for its buttons, the three popups head the Client group, each a bottom
                    sheet; Notes & logs counts nothing here either (its sheet's title says the total) */}
                <ProjectMenuItems project={{ direct: lead.direct, quoteId: d.quote?.id ?? null, contractId: d.contract?.id ?? null, stage: p.stage, hold: p.hold ? holdSummary(p.hold, d.now) : null }} canRename={d.mayChange} onPick={onMenu}
                                  edit grouped documents={standard} ends={{ mayHandover: d.ending.mayHandover, runs: d.ending.runs, requested: !!d.ending.request, requestedBy: d.ending.request?.by.name ?? null, requestedAt: d.ending.request?.at ?? null }}
                                  seeAs={seeAs}
                                  /* (the standard page 2026-11-25 — REG-6490, Vicky: "activity is the least thing anyone will check — only if they need to — this can be
                                     under the contextual menu in the three dots in the header") Activity, the Project group's last row on both pages — its popup
                                     anchored to the ⋮ (a sheet on a phone) */
                                  recordRows={panelOpens('activity') ? <DropdownItem onSelect={() => { setKebab(false); openPanel('activity') }} testId="menu-panel-activity">Activity</DropdownItem> : undefined}
                                  clientRows={phoneSheet || !nameDoor ? (
                                    <>
                                      {/* (the consistency round 2026-11-25, A3-39) ≤767 the record's popups head the Client group, each a bottom sheet — (the standard page
                                          2026-11-25) Client details beside the header's client name (and wherever the title doesn't carry it); Activity is the Project
                                          group's row above */}
                                      <DropdownItem onSelect={() => { setKebab(false); openPanel('client') }} testId="menu-panel-client">Client details</DropdownItem>
                                    </>
                                  ) : undefined} />
              </PortalMenu>
            </span>
          }
        />
        {/* (the project page 2026-11-24, P2 · P5 · P6 · P7) the tab row held three popups' buttons on Schedule first — (the standard page 2026-11-25) they all
            left it: Client details is the header's client name (REG-6480), Activity the ⋮'s row (REG-6490), Notes & logs a tab again (REG-6492). The
            house strip alone on both pages: the standard page's seven tabs, Schedule first's six */}
        <Tabs items={tabItems} activeHref={activeTab} aria-label="Project sections" className={styles.stickyTabs} />
        {/* (Projects round 7) the ending under the tabs, on every tab: a handover waiting for review, sent back, or the project completed */}
        <HandoverBar e={d.ending} now={d.now} onReview={() => ending.open('review', target)} onSendBack={() => ending.open('sendBack', target)}
                     onWithdraw={() => ending.open('withdraw', target)} onReopen={() => ending.open('reopen', target)} onComplete={() => ending.open('complete', target)} />
        <div className={styles.row} data-info={(standard && tab === '') || undefined}>   {/* (Projects on the move 2026-11-02, P-08) the Overview's row: its info column stacks above the cards held upright */}
          {/* (parity P-01 · A-01, the owner's pick 2026-10-08) the lead's info column on the Overview's left, as on the lead's own Overview (its
              other tabs are wide): the client's identity block, Collaborators, Project info, Property info, Other info, Custom fields; the strip
              fold (REG-304); on a phone the identity block and View Client Info (REG-366) — (the standard page 2026-11-25) OpenMaison's standard page */}
          {standard && tab === '' ? (
            <InfoColumn
              compactAt="upright"   /* (Projects on the move 2026-11-02, P-08 — PM-08 · PM-09) held upright, or a phone held sideways: the phone's form (identity + View details) */
              lead={{ ...d.record.lead, name: lead.name }} team={d.studio} portal={d.record.portal}
              teamChatHref={opensProjectView(d.viewer.role, 'messages') ? href('messages', 'channel=team') : null}   /* (pending modules S26) the Team conversation's door, the lead's twin — (the consistency round 2026-11-25, A3-15) where the role opens Messages */
              customFields={d.record.customFields} customValues={d.record.customValues}
              home={d.record.home ?? null}   /* (UAT round 2026-11-01, wave B — item 2) the home's rooms, read-only — the same key, for the site team */
              project={{ number: p.number, stage: `${STAGE_LABEL[p.stage]}${p.hold ? ' · On hold' : ''}`, projectType: p.projectType, scope: p.scope?.length ? scopeWords(p.scope) : null, start: p.startDate, end: p.targetEndDate, now: d.now,   /* (the calm project 2026-11-21, P7) */
                         documents: projectInfoDocuments(d, { from: href(''), fileHref: (id) => href(`files/${id}`) }) }}   /* (simplify S-01) the signed quote, the contract and a direct project's other documents — Key documents' rows, now Project info's */
              onEdit={editRecord}
              onEditField={(focus) => editDetails(focus)}   /* (the calm UI build 2026-10-27, 2-03 — B2's request) a section's "Add project type, scope…" opens Edit details on that field, as the lead's */
              onAssign={openAssign} onAssigneeMenu={(anchor) => openAssign(anchor)}
              memberMenuOpen={!!assign}   /* (the calm lead Overview 2026-11-21) a member's ⋮ stays in view while the menu it opened is */
              onCopy={async (what, value) => {   // (REG-287) one copy format — the lead page's
                try { await copyText(what === 'phone' ? phoneDisplay(value) : value); snackbar({ message: 'Copied to clipboard' }) }
                catch { snackbar({ message: 'Couldn’t copy — please try again' }) }
              }}
              onWhatsApp={openWhatsApp}
              onDirections={() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(lead.leadAddress ?? '')}`, '_blank', 'noopener')}
              now={d.now}
            />
          ) : null}
          <div className={styles.centre} data-tab={tab || 'overview'}>
            {/* (simplify contract B) every tab's body reads the page's Needs you rows, counts and doors from here — (the project page 2026-11-24) and
                the Overview's record and flows, for the tops that took its pieces in */}
            <ProjectContextProvider value={context}>
              {/* (the consistency round 2026-11-25, A3-08) the view switch drew on its own row above EVERY view of a grouped tab — (the Projects polish
                  2026-11-26, D1) it is the view's toolbar title again; this row stands only while the body's toolbar holds no title place (Files inside a
                  folder, `rowHere`) */}
              {/* (Vicky's Schedule layout 2026-11-25) …and its right end holds the view's doors out of the tab (the Schedule's See every project · Contractors) */}
              {rowHere ? <div className={styles.viewsRow}>{switchHere ? views ?? <ProjectViews key="views" slug={tab} /> : null}<span ref={setViewsEnd} className={styles.viewsEnd} data-testid="project-views-end" /></div> : null}
              {/* (the standard page 2026-11-25) OpenMaison's standard page's Overview — its cards, the brief, Needs your attention, as before 24 Nov */}
              {standard && tab === '' ? <ProjectOverview d={d} href={href} onSetup={onSetup} onOpenTab={(slug) => (slug === 'activity' ? openPanel('activity') : router.push(href(slug)))} onVisualizer={openVisualizer}
                                                         onHold={() => setHoldOpen(true)} onResume={resume} onStep={openStep} onRunItem={runItem} maison={maison} />
                : <ViewsEndProvider value={{ present: rowHere, el: rowHere ? viewsEnd : null }}><ViewsWatchProvider value={viewsWatch}>{body}</ViewsWatchProvider></ViewsEndProvider>}
            </ProjectContextProvider>
          </div>
          {/* (parity P-03 · D-02) the Create strip on the row's right, on every tab, as on a lead — the project's set (Q-21); (Projects on the move
              2026-11-02, P-07) not under a finger up to 1024 — Create is the ⋮'s first group there (project-frame.module.css hides it from the
              first paint, before the width is read) */}
          {/* (the standard page 2026-11-25 — REG-6497, Vicky's yes to "one way to create a to-do on the Schedule") on the Schedule, while its Open to-dos
              card is drawn with its "+ New to-do" (a schedule, the role opens the to-dos, the project not completed), the strip's To-do steps back */}
          {books || createInMenu ? null : <QuickLinks tabOpen={linkOpen} set="project" busy={openingDesign ? 'AI Visualizer' : startingVo ? 'Variation order' : null} omit={todosCardHere ? ['task'] : undefined}
                      onTask={onNewTask} onNote={() => onNewNote('note')} onCallLog={() => onNewNote('contact')} onOther={onCreate} />}
        </div>
        {/* (simplify Q-04 · P2 §6.4) the phone's site bar — drawn ≤767 only (the dock frame's own rule); Maison AI and the snackbar ride above it */}
        {siteBar ? (
          <nav className={styles.siteBar} aria-label="On site" data-testid="project-site-bar" data-page-foot="">   {/* (the phone pass 2026-11-29 — REG-7333) declared to the shell's foot rule (lane A) */}
            <button type="button" className={styles.siteItem} onClick={() => photosInput.current?.click()} data-testid="site-photos">
              <span className={styles.siteIcon}><Icon name="photo_camera" size={24} weight={300} /></span><span className={styles.siteLabel}>Photos</span>
            </button>
            <input ref={photosInput} type="file" accept="image/*" capture="environment" multiple hidden data-testid="site-photos-input"
                   onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; if (!files.length) return; stashSitePhotos(files); router.push(href('updates', 'compose=1&camera=1')) }} />
            <button ref={doneRef} type="button" className={styles.siteItem} onClick={markDone} aria-haspopup={running.length > 1 ? 'menu' : undefined} aria-expanded={running.length > 1 ? donePick : undefined} data-testid="site-done">
              <span className={styles.siteIcon}><Icon name="check_circle" size={24} weight={300} /></span><span className={styles.siteLabel}>Done</span>
            </button>
            <button type="button" className={styles.siteItem} onClick={() => onNewNote('note')} data-testid="site-note">
              <span className={styles.siteIcon}><Icon name="sticky_note_2" size={24} weight={300} /></span><span className={styles.siteLabel}>Note</span>
            </button>
            <button type="button" className={styles.siteItem} onClick={() => router.push(href('messages', 'compose=1'))} data-testid="site-message">
              <span className={styles.siteIcon}><Icon name="chat" size={24} weight={300} /></span><span className={styles.siteLabel}>Message</span>
            </button>
          </nav>
        ) : null}
        {/* several milestones running: which one is done — the house menu, a bottom sheet on a phone */}
        <PortalMenu open={donePick && running.length > 1} anchor={doneRef} onClose={() => setDonePick(false)} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle="Which one is done?">
          {running.map((m) => (
            <DropdownItem key={m.id} onSelect={() => { setDonePick(false); router.push(href('schedule', `done=${encodeURIComponent(m.id)}`)) }}>{`Mark ${m.title} done`}</DropdownItem>
          ))}
        </PortalMenu>
      </div>
      <ProjectStageMenu open={stageOpen} anchor={stageRef} onClose={() => setStageOpen(false)} facts={stageFacts} onPick={runStage} now={d.now} />

      <ProjectLayoutsDialog project={plannerOpen ? { id: p.id, name: p.name } : null} onClose={() => setPlannerOpen(false)} />
      <StartProjectDialog open={starting} name={p.name} start={p.startDate} end={p.targetEndDate} today={today} projectId={p.id} onClose={() => setStarting(false)}
                          onStart={(startDate) => run('start the project', () => startProject(p.id, { startDate }), `${p.name} is in progress`, { refresh: true })} />
      <ProjectDatesDialog open={!!dates} focus={dates || 'start'} start={p.startDate} end={p.targetEndDate} today={today} onClose={() => setDates(false)}
                          onSave={(v) => run('save the dates', () => setProjectDates(p.id, v), 'Dates saved', { refresh: true })} />
      <ProjectValueDialog open={valueOpen} value={d.money?.valueMinor ?? null} onClose={() => setValueOpen(false)}
                          onSave={(value) => run('save the value', async () => {   /* (fix-D, A-03) the unsent invoices follow in the same press — one sentence, with Undo */
                            const r = await setProjectValue(p.id, { value }); if ('error' in r) return r
                            snackbar({ message: r.sentence, actionLabel: 'Undo', onAction: () => { void run('put the value back', () => undoProjectValue(r.undo), 'The value and the invoices are as they were', { refresh: true }) } })
                          }, undefined, { refresh: true })} />
      {/* (parity P-17 · Q-05) the project's people are its Members (REG-290), as on the lead: REG-612's suggestion while nobody is on it, and
          the lead's sentence */}
      <AssignPopover open={!!assign} team={d.studio} value={d.team.map((m) => m.id)} anchor={assign?.el} position={assign}
                     assignable={d.assignable} hint={d.assignHint} requireOne onClose={() => setAssign(null)}
                     suggestion={d.team.length ? null : suggestMember({ propertyType: d.record.lead.propertyType, budgetMinor: d.record.lead.budgetMinor, style: d.record.lead.style, area: d.record.lead.area }, d.studio, d.record.memberStats)}
                     onApply={(ids) => { setAssign(null); void run('update the members', () => assignMembers(lead.id, ids), MEMBERS_SAVED, { refresh: true }) }} />
      <ClientAccessPanel open={access} leadId={lead.id} project onClose={() => setAccess(false)} />
      {/* (gaps build, package A) On hold (M-01) · the client and the property, the project type and the scope · the Contract step */}
      <HoldProjectDialog open={holdOpen} name={p.name} client={lead.name} hold={p.hold ?? null} today={today} projectId={p.id} onClose={() => setHoldOpen(false)}
                         onSave={(v) => run('put the project on hold', async () => {
                           const r = await putProjectOnHold(p.id, v); if ('error' in r) return r
                           snackbar({ message: p.hold ? 'Hold changed' : `${p.name} is on hold`, actionLabel: 'Undo', onAction: holdUndo(r.undo, p.hold ? 'The hold is as it was' : `${p.name} is running again`) })
                         }, undefined, { refresh: true })} />
      {/* (parity P-09 · Q-04) Edit details: the lead's form in place on the project's lead, the project's section after it */}
      <LeadFormModal form={editForm} team={d.studio} now={d.now} sources={d.record.sources} assignable={d.assignHint ? [d.viewer.id] : d.assignable}
                     customFields={d.record.customFields} customValues={d.record.customValues}
                     project={{ name: p.name, projectType: p.projectType, scope: p.scope ?? [] }}
                     onClose={() => setEditForm(null)} onSubmit={(_mode, data, _leadId, extras) => saveDetails(data, extras)} />
      <ProjectContractDialog open={contractOpen} name={p.name} read={readContracts} onClose={() => setContractOpen(false)}
                             onLink={(id) => run('link the contract', () => linkProjectContract(p.id, id), 'Contract linked', { refresh: true })}
                             onUpload={(file) => run('upload the contract', async () => {
                               const f = await contractFolderFor(p.id); if ('error' in f) return f
                               const up = await uploadPicked(f.leadId, file, f.folderId)
                               if (!up) return { error: 'The upload didn’t land' }
                               if ('error' in up) return up
                               snackbar({ message: `${up.name} is filed in Files › ${f.folderName}`, actionLabel: 'Open', onAction: () => router.push(href(`files/${up.id}`)) })
                             }, undefined, { refresh: true })}
                             onOpenFile={(id) => { setContractOpen(false); router.push(href(`files/${id}`)) }} />
      {ending.node}
      {/* (the project page 2026-11-24, P5 · P6 · P7) the tab row's popups, one at a time — ≤767 each a bottom sheet from the ⋮ */}
      <ClientDetailsPopup open={panel?.kind === 'client'} anchor={clientWords && !nameDoor ? kebabRef : clientRef} onClose={guardedClose}   /* (round 15, call 11) under the ⋮ where the title's name is words */
                          onEdit={d.mayChange || (d.record.lead.direct && d.may['project-client']) ? () => { closePanel(); editDetails() } : null}>
        <InfoColumn
          variant="popup"
          lead={{ ...d.record.lead, name: lead.name }} team={d.studio} portal={d.record.portal}
          teamChatHref={opensProjectView(d.viewer.role, 'messages') ? href('messages', 'channel=team') : null}   /* (pending modules S26) the Team conversation's door, the lead's twin — (the consistency round 2026-11-25, A3-15) left out where this role's menu closes Messages */
          customFields={d.record.customFields} customValues={d.record.customValues}
          home={d.record.home ?? null}   /* (UAT round 2026-11-01, wave B — item 2) the home's rooms, read-only — the same key, for the site team */
          project={{ number: p.number, stage: '', projectType: p.projectType, scope: p.scope?.length ? scopeWords(p.scope) : null, start: p.startDate, end: p.targetEndDate, now: d.now }}   /* the popup reads the scope alone (Other info) */
          onEdit={editRecord}
          onEditField={(focus) => editDetails(focus)}
          onAssign={openAssign} onAssigneeMenu={(anchor) => openAssign(anchor)}
          memberMenuOpen={!!assign}   /* (the calm lead Overview 2026-11-21) a member's ⋮ stays in view while the menu it opened is */
          onCopy={async (what, value) => {   // (REG-287) one copy format — the lead page's
            try { await copyText(what === 'phone' ? phoneDisplay(value) : value); snackbar({ message: 'Copied to clipboard' }) }
            catch { snackbar({ message: 'Couldn’t copy — please try again' }) }
          }}
          onWhatsApp={openWhatsApp}
          onDirections={() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(lead.leadAddress ?? '')}`, '_blank', 'noopener')}
          now={d.now}
        />
      </ClientDetailsPopup>
      {panelOpens('activity') ? <ActivityPopup open={panel?.kind === 'activity'} anchor={kebabRef} projectId={p.id} money={!!d.money} onClose={guardedClose} /> : null}   {/* (the standard page 2026-11-25 — REG-6490) under the header's ⋮ */}
    </PageReveal>
  )
}
