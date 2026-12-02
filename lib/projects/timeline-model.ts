/**
 * (round 6 2026-11-22 — Urban Home's U-35 · U-37: "We only care about the timeline and to-dos"; the Analysis tab's screen 7, "Every project on one
 * timeline", built on Vicky's "go with your recommendations") Projects › Timeline — every project in the listing's scope on one time scale. Pure and
 * client-safe: the view draws what this says, and the probe's pure test reads the same functions.
 *
 * - **A row per project**, in the listing's order (its scope, Filters and search); its milestones as bars on their dates, packed into lanes so two
 *   that overlap sit one over the other; a project with none says "No schedule yet".
 * - **A bar's state is the Schedule's own** (lib/projects/schedule-model.ts): Done · In progress · Waiting (Blocked, or waiting on someone) ·
 *   Not started — and late (not done, its end passed) or in a clash wears the red outline.
 * - **"· {contractor}"** when a contractor is on the milestone (`project_contractors`, read through the board — Who sees contractors' rule).
 * - **Clashes** are the contractors model's (`crewClashesOf` — one rule with Workload › Contractors): studio-wide, every site counts; the line above
 *   the timeline says only the shown projects' clients by name ("another project" otherwise) and only the clashes a shown project is in.
 *
 * INVENTED COPY (REG-5920…): "No schedule yet" (the drawing's), the clash line's grammar, "Clashes with …", "Waiting on …", the legend's words.
 */
import { STATUS_LABEL, daysWord, dayLabel, dayMonth, isLate, listWords, midTitle, rangeLabel, shortTitle, type Milestone, type MilestoneStatus } from './schedule-model'
import { crewClashesOf, jobOf, runsWords, shortVendor, type CrewClash, type CrewJob, type Contractor, type CrewRow, type Site } from './contractors-model'
import { possessive } from '@/lib/format'   // (the sales demo 2026-12-01) "Interiors’", never "Interiors’s"

/** A milestone as the Timeline view reads it — the listing hands these for every project the viewer sees (one read, `fetchProjectRows`). */
export type TimelineMilestone = {
  id: string
  title: string
  /** day numbers (lib/projects/schedule-model.ts `dayOf`), both inclusive */
  start: number
  end: number
  status: MilestoneStatus
  /** who it waits on, in the Schedule row's words ("Ryan", "a supplier") — null when it waits on nobody */
  waiting: string | null
}
export const timelineMilestoneOf = (m: Pick<Milestone, 'id' | 'title' | 'start' | 'end' | 'status'>, waitingWho: string | null): TimelineMilestone =>
  ({ id: m.id, title: m.title, start: m.start, end: m.end, status: m.status, waiting: m.status !== 'done' ? waitingWho : null })

/** The four looks the legend names, the Schedule's own. */
export type BarState = 'done' | 'in_progress' | 'waiting' | 'not_started'
export const BAR_STATE_LABEL: Record<BarState, string> = { done: 'Done', in_progress: 'In progress', waiting: 'Waiting', not_started: 'Not started' }
export const LEGEND_STATES: readonly BarState[] = ['done', 'in_progress', 'waiting', 'not_started']
export const barStateOf = (m: Pick<TimelineMilestone, 'status' | 'waiting'>): BarState =>
  m.status === 'done' ? 'done' : m.status === 'blocked' || m.waiting ? 'waiting' : m.status === 'in_progress' ? 'in_progress' : 'not_started'

/** The crew on a milestone, as a bar's words: "Woodcraft Carpentry" · "Bright Spark Electrical and AquaFlow Plumbing Works" · "3 contractors". */
export function crewNames(jobs: Pick<CrewJob, 'vendorName'>[]): string | null {
  const names = [...new Set(jobs.map((j) => shortVendor(j.vendorName)))]
  if (!names.length) return null
  return names.length > 2 ? `${names.length} contractors` : names.join(' and ')
}

/** Overlapping milestones one over the other: each in the first lane whose last bar ended before it starts. */
export function lanesOf(list: Pick<TimelineMilestone, 'id' | 'start' | 'end'>[]): { lane: Map<string, number>; lanes: number } {
  const ends: number[] = []
  const lane = new Map<string, number>()
  for (const m of [...list].sort((a, b) => a.start - b.start || a.end - b.end)) {
    let i = ends.findIndex((e) => e < m.start)
    if (i < 0) { i = ends.length; ends.push(m.end) } else ends[i] = m.end
    lane.set(m.id, i)
  }
  return { lane, lanes: Math.max(1, ends.length) }
}

/** The rows the listing shows, as the view reads them. */
export type TimelineProject = { id: string; name: string; number: string; stageLabel: string; client: string }
export type TimelineBar = {
  m: TimelineMilestone
  lane: number
  state: BarState
  late: boolean
  clash: boolean
  crew: string | null
  /** inside the bar: "Carpentry · Woodcraft Carpentry" */
  label: string
  /** its tooltip: name · dates · state · crew · the clash */
  tip: string
  /** the phone row's line under its name */
  line: string
  /** the line reads in the overdue red */
  alert: boolean
  /** the Schedule, opened on this milestone (no `from` — the view adds the way back) */
  href: string
}
export type TimelineRow = { project: TimelineProject; bars: TimelineBar[]; lanes: number; /** the project's own page */ href: string }
export type Timeline = {
  rows: TimelineRow[]
  /** the days drawn: today and every shown milestone (the ruler adds its margins) */
  lo: number
  hi: number
  today: number
  /** the clashes a shown project is in, and the line that says them */
  clashes: CrewClash[]
  line: { lead: string; text: string } | null
}

/** The contractors' records the view reads — `CrewBoardData`'s client-safe half (lib/projects/contractors.ts). */
export type TimelineCrew = { contractors: Contractor[]; crew: CrewRow[]; sites: Site[] }

const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** "Ryan’s and Benjamin’s" — the shown sites' clients by name, the others counted ("another project’s"). */
function sitesWords(siteIds: string[], named: (id: string) => string | null): string {
  const names: string[] = []
  let others = 0
  for (const id of siteIds) { const n = named(id); if (n) names.push(possessive(n)); else others++ }
  if (others) names.push(others === 1 ? 'another project’s' : `${others <= 10 ? NUMBER[others] : others} other projects’`)
  return listWords(names)
}
/** The work a row stands for, in a sentence: its milestone's short name ("carpentry"), else its trade. */
const workOf = (j: CrewJob) => (j.milestone ? midTitle(j.milestone.title) : j.trade.trim().toLowerCase())
/** "A", "A, and B", "A, B, and C" — the drawing's join (each phrase may carry its own parenthesis). */
const joinPhrases = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')}, and ${xs[xs.length - 1]}`)

/**
 * The line above the timeline: "2 clashes." + "Woodcraft Carpentry runs one site at a time: Ryan’s and Benjamin’s carpentry overlap now (Ryan’s
 * runs late), and Benjamin’s and Aisha’s overlap 4 – 8 Dec." — a contractor a sentence, each clash a phrase in day order; the work named once while
 * it stays the same; "now" for a clash that takes in today.
 */
export function clashLineOf(clashes: CrewClash[], named: (siteId: string) => string | null, today: number): { lead: string; text: string } | null {
  if (!clashes.length) return null
  const byContractor = new Map<string, CrewClash[]>()
  for (const k of clashes) byContractor.set(k.contractor.id, [...(byContractor.get(k.contractor.id) ?? []), k])
  const sentences = [...byContractor.values()].map((ks) => {
    let lastWork: string | null = null
    const phrases = ks.map((k) => {
      const works = [...new Set(k.jobs.map(workOf))]
      const work = works.length === 1 ? works[0]! : null
      const say = work && work !== lastWork ? `${work} ` : ''
      lastWork = work
      const past = k.to < today
      const when = k.now ? 'now' : k.from === k.to ? `on ${dayMonth(k.from)}` : rangeLabel(k.from, k.to)
      const lateSites = [...new Set(k.jobs.filter((j) => j.late).map((j) => j.projectId))]
      const late = lateSites.length ? ` (${sitesWords(lateSites, named)} ${lateSites.length === 1 ? 'is' : 'are'} overdue)` : ''
      return `${sitesWords(k.sites, named)} ${say}${past ? 'overlapped' : 'overlap'} ${when}${late}`
    })
    const c = ks[0]!.contractor
    return `${shortVendor(c.name)} ${runsWords(c.capacity)}: ${joinPhrases(phrases)}.`
  })
  return { lead: `${clashes.length} ${clashes.length === 1 ? 'clash' : 'clashes'}.`, text: sentences.join(' ') }
}

/** A bar's state in words — the Schedule's: "In progress", "Waiting on a supplier", "Overdue (in progress)". */
function stateWords(m: TimelineMilestone, late: boolean): string {
  const base = m.status === 'done' ? 'Done' : m.waiting ? `Waiting on ${m.waiting}` : STATUS_LABEL[m.status]
  return late ? `Overdue (${base.replace(/^./, (c) => c.toLowerCase())})` : base   // (Overdue again 2026-11-25, REG-6511)
}

/**
 * The view: the shown projects' rows, their bars and lanes, the clashes a shown project is in and their line. `crew` is null for a viewer who
 * doesn't see contractors (Accounting, Marketing — `seesContractors`): no names on the bars, no clash line.
 */
export function timelineOf(projects: TimelineProject[], milestones: Record<string, TimelineMilestone[] | undefined>, crew: TimelineCrew | null, today: number): Timeline {
  const sites = new Map((crew?.sites ?? []).map((s) => [s.id, s]))
  const jobs = (crew?.crew ?? []).map((r) => jobOf(r, sites, today))
  const shown = new Set(projects.map((p) => p.id))
  const all = crew ? crewClashesOf(crew.contractors, jobs, today) : []
  const clashes = all.filter((k) => k.sites.some((id) => shown.has(id)))
  const clientOf = new Map(projects.map((p) => [p.id, p.client]))
  const named = (id: string) => (shown.has(id) && sites.get(id)?.visible !== false ? clientOf.get(id) ?? null : null)
  /* a milestone is in a clash when a row of its crew is */
  const clashOf = new Map<string, CrewClash[]>()
  for (const k of clashes) for (const j of k.jobs) if (j.milestoneId && shown.has(j.projectId)) clashOf.set(j.milestoneId, [...(clashOf.get(j.milestoneId) ?? []), k])
  let lo = today, hi = today
  const rows: TimelineRow[] = projects.map((p) => {
    const list = milestones[p.id] ?? []
    const { lane, lanes } = lanesOf(list)
    const bars = list.map((m): TimelineBar => {
      lo = Math.min(lo, m.start); hi = Math.max(hi, m.end)
      const on = jobs.filter((j) => j.milestoneId === m.id)
      const names = crewNames(on)
      const late = isLate(m, today)
      const ks = clashOf.get(m.id) ?? []
      /* "Clashes with Benjamin’s carpentry" — the other sites in its clashes, by the work they stand for */
      const others = [...new Map(ks.flatMap((k) => k.jobs).filter((j) => j.projectId !== p.id).map((j) => [j.projectId, j])).values()]
      const clashWords = others.length ? `Clashes with ${listWords(others.map((j) => { const n = named(j.projectId); return `${n ? possessive(n) : 'another project’s'} ${workOf(j)}` }))}` : null
      const state = stateWords(m, late)
      return {
        m, lane: lane.get(m.id) ?? 0, state: barStateOf(m), late, clash: ks.length > 0, crew: names,
        label: `${shortTitle(m.title)}${names ? ` · ${names}` : ''}`,
        tip: [m.title, rangeLabel(m.start, m.end), state, names, clashWords].filter(Boolean).join(' · '),
        line: [rangeLabel(m.start, m.end), names, late ? `${daysWord(today - m.end)} overdue` : m.waiting && m.status !== 'done' ? `Waiting on ${m.waiting}` : null, clashWords].filter(Boolean).join(' · '),
        alert: late || ks.length > 0,
        href: `/projects/${p.id}/schedule?open=${encodeURIComponent(m.id)}`,
      }
    })
    return { project: p, bars, lanes, href: `/projects/${p.id}` }
  })
  return { rows, lo, hi, today, clashes, line: clashLineOf(clashes, named, today) }
}

/** The words a bar `px` wide shows inside it — never a stub ("Hacki…"): the whole label where it fits; the name and the start of the contractor
    where the name fits with room to spare (the bar's ellipsis ends it); the name alone where only it fits; else nothing (the tooltip says it all).
    `widthOf` = the words' width in the label's own font (the view measures it); before it is known, the caption's (12px) average letter. The
    bar's padding and border take 12 of its width. */
export function barWords(b: Pick<TimelineBar, 'label' | 'm'>, px: number, widthOf: (t: string) => number = (t) => t.length * 6.6): string {
  const fits = (t: string) => widthOf(t) + 12 <= px
  const name = shortTitle(b.m.title)
  if (fits(b.label)) return b.label
  if (b.label !== name && widthOf(name) + 48 <= px) return b.label
  return fits(name) ? name : ''
}

/** The legend's last words: "The line marks today, Sun 22 Nov." */
export const todayWords = (today: number) => `The line marks today, ${dayLabel(today)}`
