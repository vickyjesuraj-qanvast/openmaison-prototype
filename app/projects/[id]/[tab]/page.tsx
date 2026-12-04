import type { Metadata } from 'next'
import { projectOpenSlug } from '@/lib/menu/tabs'   // (the menu's tabs, REG-5470)
import { notFound, redirect } from 'next/navigation'
import { isDeletedProject } from '@/lib/projects/handover'
import { readFrom, withFrom, withQuery } from '@/lib/nav'
import { runsStudio } from '@/lib/settings/roles'
import { fetchProjectDetail, projectLeadId } from '@/lib/projects/queries'
import { PROJECT_MODAL_VIEWS, PROJECT_PANEL_VIEWS, PROJECT_TABS, isProjectPanel, groupOf, isProjectTab, panelViewOf, projectBase, todosModalKey } from '@/lib/projects/tabs'
import { ProjectFrame } from '@/components/projects/project-frame'
import { fetchLeadTasks } from '@/lib/leads/tasks'
import { LeadTasks } from '@/components/leads/tasks/lead-tasks'
import { fetchLeadFiles } from '@/lib/leads/files'
import { LeadFiles } from '@/components/leads/files/lead-files'
import { fetchLeadNotes } from '@/lib/leads/notes'   // (gaps build, package A — M-02) · (the standard page 2026-11-25) the standard page's Notes & logs view
import { LeadNotes } from '@/components/leads/notes/lead-notes'
import { fetchLeadQuestions } from '@/lib/leads/questions'
import { LeadQuestionnaire } from '@/components/leads/questionnaire/lead-questionnaire'
import { fetchMilestonePhotos, fetchProjectUpdates } from '@/lib/projects/updates'
import { ProjectUpdates } from '@/components/projects/updates/project-updates'
import { fetchScheduleData } from '@/lib/projects/schedule'
import { fetchCrewBoard } from '@/lib/projects/contractors'   // (S45B · H-UHD-2)
import { ProjectSchedule } from '@/components/projects/schedule/project-schedule'
import { fetchProjectChoices } from '@/lib/projects/choices'
import { ProjectChoices } from '@/components/projects/choices/project-choices'
import { fetchProjectMoney } from '@/lib/projects/money-queries'
import { draftInvoicesFor } from '@/lib/projects/invoices'
import { ProjectMoney } from '@/components/projects/money/project-money'
import { fetchProjectCosts } from '@/lib/finance/queries'   // (gaps build F1)
import { fetchProjectBooks } from '@/lib/finance/books'   // (gaps build F2)
import { fetchFloorPlanData } from '@/lib/projects/floor-plan'   // (gaps build G)
import { ProjectFloorPlan } from '@/components/projects/floor-plan/project-floor-plan'
import { fetchProjectChat } from '@/lib/projects/messages'   // (gaps build H)
import { ProjectMessages } from '@/components/projects/messages/project-messages'
import { fetchProjectTickets } from '@/lib/projects/tickets'
import { ProjectTickets } from '@/components/projects/tickets/project-tickets'
import { fetchProjectCompliance } from '@/lib/compliance/queries'   // (gaps build I)
import { ProjectCompliance } from '@/components/projects/compliance/project-compliance'
import { fetchProjectDesigns } from '@/lib/projects/designs'   // (simplify S-03) Design › Designs
import { ProjectDesigns } from '@/components/projects/designs/project-designs'
import { ProjectViews } from '@/components/projects/project-views'
import { fetchLeadMeetings } from '@/lib/meetings/queries'   // (pending modules S23)
import { LeadMeetings } from '@/components/meetings/lead-meetings'
import { canOpenLead, fetchViewer, refusesPath, refusesWorkspace } from '@/lib/leads/visibility'
import { loadMenu } from '@/lib/menu/queries'   // (the menu's tabs, REG-5470)
import { menuOpens, projectPageOf } from '@/lib/menu/model'
import { todoPlaceHref, viaTodoPlace } from '@/lib/menu/todo-door'   // (the to-do doors, REG-6102)
import { opensProjectView } from '@/lib/settings/roles'
import { AccessGate, ProjectViewGate } from '@/components/shell/access-gate'

/** A query value, once (`?open=a&open=b` reads a). */
const one = (v: string | string[] | undefined): string | null => (Array.isArray(v) ? v[0] : v) ?? null

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string; tab: string }> }): Promise<Metadata> {
  const { id, tab } = await params
  if (await refusesPath(`/projects/${id}/${tab}`)) return { title: 'Projects' }   // (S44O — C6)
  const d = await fetchProjectDetail(id)
  const label = PROJECT_TABS.find((t) => t.slug === tab)?.label ?? 'Project'
  return { title: d ? `${d.project.name} · ${label}` : label }
}

/**
 * (REG-913 · REG-931) A project's other tabs — one route serves every slug in `PROJECT_TABS` but the Overview. Round 1's are the lead's own
 * tabs carried on (Q-01): the same records, the same components, handed the lead's id and the project's base path so every link they build
 * stays on the project. A round that adds a tab (Schedule, Updates, Money, Choices) adds its branch here. The frame's loader and the tab's run
 * together (REG-286); a project the viewer may not see answers not found.
 * (simplify S-03 · Q-01 · Q-02, the owner's "build everything" 2026-10-09) Every slug keeps its address; a view inside a group of more than one
 * (Tasks · Client · Design · Files & notes, lib/projects/tabs.ts) is handed the group's view switch as its title line (`views`). Design ›
 * Designs is new: the renders and 3D layouts the client sees.
 */
export default async function ProjectTabPage({ params, searchParams }: { params: Promise<{ id: string; tab: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id, tab }, sp] = await Promise.all([params, searchParams])
  if (!isProjectTab(tab)) notFound()
  /* (the menu's tabs, REG-5470) a tab the studio's menu closes for this role never ends in a refusal: the project opens where the role's does —
     (the to-do doors, 2026-11-23 — REG-6102) but its To-dos, while the role opens the To-dos place, open there: the to-do asked for (`open`),
     else the project's to-dos (its lead's), the add row open when it was asked for (`new` · `add`) */
  {
    await loadMenu(); const viewer = await fetchViewer()
    if (!menuOpens(viewer.role, `/projects/${id}/${tab}`)) {
      if (tab === 'tasks' && viaTodoPlace(viewer.role, 'project')) {
        const lead = await projectLeadId(id)
        if (lead && await canOpenLead(viewer, lead)) redirect(todoPlaceHref({ open: one(sp.open), panel: one(sp.panel), leadId: lead, add: one(sp.new) === '1' || one(sp.add) === '1' }))
      }
      /* (the project page 2026-11-24) the role’s own tab — the Schedule, always there; (the standard page 2026-11-25) on OpenMaison's standard page
         the Overview, always there — (the consistency round 2026-11-25, A2-24) carrying what was closed (`?closed=`), so the page says why in one
         line instead of landing somewhere else in silence */
      const to = projectOpenSlug(viewer.role); redirect(withFrom(`/projects/${id}${to ? `/${to}` : ''}?closed=${encodeURIComponent(tab)}`, readFrom(sp.from) ?? ''))
    }
  }
  /* (the standard page 2026-11-25 — REG-6456 · 6470 · 6492) where a popup's address and a Schedule-first view's address land */
  const page = projectPageOf()
  /* (the Projects polish 2026-11-26, D1) a body is handed the view switch as its toolbar's title only where its group has more than one view this
     viewer opens (`viewsFor`'s rule) — a group of one (Schedule first's Notes & logs, a role the menu leaves one view) keeps the body's own title:
     the switch, drawing nothing, had left that toolbar's left half empty */
  const switchFor = (d: { viewer: { role?: string | null }; money?: unknown }, slug: string) =>
    groupOf(slug, page).views.filter((v) => (v.slug !== 'money' || !!d.money) && opensProjectView(d.viewer.role, v.slug)).length > 1 ? <ProjectViews key="views" slug={slug} /> : undefined
  /* round 9's Notes & logs popup (`?panel=notes`) is a view again on both pages (REG-6492) — Files & notes' on the standard page, its own tab on Schedule
     first — keeping `?open=` and `?new=`; Client details (`?panel=client`, the header's client name — REG-6480) and Activity (`?panel=activity`, the
     header's ⋮ — REG-6490) stay popups: the frame opens them here */
  const panel = one(sp.panel)
  if (isProjectPanel(panel) && panelViewOf(panel)) { const rest = { ...sp }; delete rest.panel; redirect(withQuery(`/projects/${id}/${panelViewOf(panel)}`, rest)) }
  if (page === 'schedule' && (PROJECT_MODAL_VIEWS as readonly string[]).includes(tab)) {
    /* Schedule first (Vicky's addition, REG-6470): no To-dos or Compliance view — their addresses open the Schedule with the full To-dos in its large
       modal (`?todos=1` · `?todos=compliance`), every other key kept (`open=` names the to-do whose panel opens inside it, `new=1` its add row) */
    redirect(withQuery(`/projects/${id}/schedule`, { ...sp, todos: todosModalKey(tab) }))
  }
  if (await refusesPath(`/projects/${id}/${tab}`)) return <AccessGate section="Projects" />   // (S44O — call C6) a project is never Marketing's — before a record is read
  /* (the project page 2026-11-24, P6 · P7 — Vicky: "go with your recommendations and build it") Notes & logs and Activity left the strip for the
     tab row's popups: their addresses (the bell, ⌘K, Activity's own links, a Won lead's tabs) open the role's tab — the Schedule — with that
     popup open (`?panel=`), every other key kept (`open=` names the note the popup opens on). A role the popup is closed to opens its tab plainly.
     (the standard page 2026-11-25 — REG-6490) Activity on both pages (the header ⋮'s popup); Notes & logs on Schedule first only — OpenMaison's
     standard page draws it as Files & notes' view (below). On the standard page the role's tab is the Overview unless the studio chose another. */
  if ((PROJECT_PANEL_VIEWS as readonly string[]).includes(tab)) {
    const viewer = await fetchViewer()
    const to = projectOpenSlug(viewer.role)
    const at = `/projects/${id}${to ? `/${to}` : ''}`
    redirect(opensProjectView(viewer.role, tab) ? withQuery(at, { ...sp, panel: tab }) : withFrom(at, readFrom(sp.from) ?? ''))
  }
  const origin = readFrom(sp.from)
  const leadId = await projectLeadId(id)
  if (!leadId) { if (await isDeletedProject(id)) redirect(`/projects?deleted=${encodeURIComponent(id)}`); notFound() }   // (Projects round 7) a deleted project's address lands on the listing — (fix-E, E-28) which says where it is
  const base = projectBase(id)
  /* (parity map, PR-022) Accounting opens a project's Money and Files; any other view keeps the frame and says so — no view's records are read */
  if (!opensProjectView('Accounting', tab) && await refusesWorkspace()) {
    const d = await fetchProjectDetail(id)
    if (!d) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectViewGate view={PROJECT_TABS.find((t) => t.slug === tab)?.label ?? 'this view'} moneyHref={`${base}/money`} />} />
  }
  if (tab === 'updates') {   // (REG-951, round 3) the project's own tab — its updates to the client
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchProjectUpdates(id)])
    if (!d || !data) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectUpdates data={data} detail={d} views={switchFor(d, 'updates')} />} />
  }
  if (tab === 'choices') {   // (Projects round 8) the client's choices
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchProjectChoices(id)])
    if (!d || !data) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectChoices data={data} detail={d} views={switchFor(d, 'choices')} />} />
  }
  if (tab === 'money') {   // (Projects round 5) where money lives; a project made before money gets its Drafts on this first read (idempotent)
    await draftInvoicesFor(id)
    const [d, data, costs, books] = await Promise.all([fetchProjectDetail(id), fetchProjectMoney(id), fetchProjectCosts(id), fetchProjectBooks(id)])   // (gaps build F1) money out beside money in · (F2) the books
    if (!d || !data) notFound()
    /* (round 19, PRJ-31) Payments a member who isn't on the project's team may not read lands on the role's own tab with the same one-line snackbar as
       Client and Design ("Payments is closed for Designers at … — opened Schedule"), never a lock card inside a tab the strip doesn't list */
    if (!data.money) { const to = projectOpenSlug((await fetchViewer()).role); redirect(withFrom(`/projects/${id}${to ? `/${to}` : ''}?closed=money`, readFrom(sp.from) ?? '')) }
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectMoney data={data} books={books} costs={costs} detail={d} />} />   // (simplify S-07) one tab: Needs you · the tiles · Billing · Costs, the Costs orchestrator inside it
  }
  if (tab === 'floor-plan') {   // (gaps build G, G-Q1) the plan marked up with the client — `?plan=` opens one, else the main plan
    const planId = typeof sp.plan === 'string' ? sp.plan : null
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchFloorPlanData(id, planId)])
    if (!d || !data) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectFloorPlan data={data} views={switchFor(d, 'floor-plan')} />} />
  }
  if (tab === 'messages') {   // (gaps build H, H-Q11) the one conversation with the client's side
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchProjectChat(id)])
    if (!d || !data) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectMessages data={data} views={switchFor(d, 'messages')} />} />
  }
  if (tab === 'tickets') {   // (gaps build H, H-Q2) the problems the client reports — `?open=` lands on one
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchProjectTickets(id)])
    if (!d || !data) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectTickets data={data} views={switchFor(d, 'tickets')} />} />
  }
  if (tab === 'meetings') {   // (pending modules S23) Client › Meetings — the lead's own meetings carried on: site meetings with the co-pilot and their briefs
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchLeadMeetings(leadId)])
    if (!d) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<LeadMeetings leadId={leadId} lead={data.lead} rows={data.meetings} team={data.team} viewer={data.viewer} mayChange={data.mayChange} now={data.now} studioName={data.studioName} base={base} views={switchFor(d, 'meetings')} />} />
  }
  if (tab === 'compliance') {   // (gaps build I, I-Q9) Singapore's checklist for the kind of home
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchProjectCompliance(id)])
    if (!d || !data) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectCompliance data={data} grouped />} />
  }
  if (tab === 'designs') {   // (simplify S-03) Design › Designs — the renders and 3D layouts the client sees, read where the portal reads them
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchProjectDesigns(id)])
    if (!d || !data) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectDesigns data={data} views={switchFor(d, 'designs')} />} />
  }
  if (tab === 'schedule') {   // (Projects round 2) the list that is also the timeline
    /* (the calm project 2026-11-21, P1 · P2) beside the timeline, the project's open to-dos as its To-dos tab reads them (`fetchLeadTasks`), and
       on each milestone's row the photos its published updates carried — read with the rest, handed on only once the record says the viewer
       may open the project (`d` · `data`), and the to-dos only while the studio's menu opens the To-dos view for the role (REG-5470) */
    /* (the standard page 2026-11-25 — REG-6473) Schedule first: its compliance checklist too — the To-dos modal's second view and the Open to-dos card's
       foot line ("Compliance · n to do"); the standard page's To-dos tab reads its own */
    const [d, data, crew, todos, photos, compliance] = await Promise.all([fetchProjectDetail(id), fetchScheduleData(id), fetchCrewBoard(), fetchLeadTasks(leadId).catch(() => null), fetchMilestonePhotos(id),
      page === 'schedule' ? fetchProjectCompliance(id).catch(() => null) : Promise.resolve(null)])   // (S45B) the project's contractors
    if (!d || !data) notFound()
    /* (the to-do doors, 2026-11-23 — REG-6103) …or while the To-dos place opens them instead (Urban Home's ask U-39: "the right third is just the
       to-do list") — each still opens and ticks in place */
    /* (the project page 2026-11-24, P2 · P3) the Timeline is the Schedule's first view: its view switch (Timeline · To-dos · Compliance) leads the
       body as the other views' title lines do — drawn by the frame above the timeline's own top */
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<ProjectSchedule data={data} crew={crew.viewer.sees ? crew : null} todos={opensProjectView(d.viewer.role, 'tasks') || viaTodoPlace(d.viewer.role, 'project') ? todos : null} photos={photos} detail={d} compliance={compliance && opensProjectView(d.viewer.role, 'compliance') ? compliance : null} />} />
  }
  if (tab === 'tasks') {
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchLeadTasks(leadId)])
    if (!d) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<LeadTasks leadId={leadId} data={data} base={base} views={switchFor(d, 'tasks')} />} />
  }
  if (tab === 'files') {
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchLeadFiles(leadId)])
    if (!d) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<LeadFiles leadId={leadId} data={data} base={base} views={(await refusesWorkspace()) ? undefined : switchFor(d, 'files')} />} />   // (parity map, PR-022) Accounting's Files is the group's one view — its own title, no switch
  }
  /* (gaps build, package A — M-02) the lead's own Notes & Logs and Questionnaire carried on — a direct project's client has no lead page;
     (the standard page 2026-11-25) Notes & logs is a view of Files & notes on OpenMaison's standard page (on Schedule first the tab row's popup —
     components/projects/record-popups.tsx — and its address redirected above) */
  if (tab === 'notes') {
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchLeadNotes(leadId)])
    if (!d) notFound()
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<LeadNotes leadId={leadId} data={data} stage="Won" base={base} noun="project" views={switchFor(d, 'notes')} />} />   // (parity P-12) "this project"
  }
  if (tab === 'questionnaire') {
    const [d, data] = await Promise.all([fetchProjectDetail(id), fetchLeadQuestions(leadId)])
    if (!d) notFound()
    /* (the calm UI build 2026-10-27 — B2's request) the empty state's way to Company › Questionnaire for whoever may set the bank up (Owners, Admins) */
    const setUpHref = runsStudio(d.viewer.role) ? withFrom('/company/questionnaire', `/projects/${id}/questionnaire`) : null
    return <ProjectFrame d={d} tab={tab} origin={origin} body={<LeadQuestionnaire data={data} noun="project" setUpHref={setUpHref} views={switchFor(d, 'questionnaire')} />} />   // (parity P-12)
  }
  /* (the project page 2026-11-24, P7 · the standard page 2026-11-25, REG-6490) Activity is the header ⋮'s popup on both pages — its address redirected above */
  notFound()
}
