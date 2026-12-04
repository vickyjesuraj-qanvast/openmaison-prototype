'use client'

import { opensProjectView } from '@/lib/settings/roles'   // (the consistency round 2026-11-25, A3-12)
import { projectPageOf } from '@/lib/menu/model'   // (the standard page 2026-11-25) the tops are Schedule first's
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Link } from '@/components/ds'
import { useComingSoon } from '@/components/om/snackbar'
import { AiBriefLine, AiBriefLineGhost, pressBrief } from '@/components/leads/detail/ai-brief'
import { MaisonAnswerPanel, type MaisonView } from '@/components/shell/maison-answer'
import { useProjectContext } from '@/components/projects/project-context'
import { useProjectMaison, briefFactsOf } from '@/components/projects/use-project-maison'
import { Line, Words } from '@/components/shell/ghost-kit'
import { Bone } from '@/components/shell/skeleton'
import { useCountPref, setCountPref } from '@/lib/prefs'
import { offeredByNeeds, projectLine, type ProjectLine } from '@/lib/projects/briefs'
import { headerLabel, holdSplit, type NeedRow } from '@/lib/projects/needs-you'
import type { ProjectDetail } from '@/lib/projects/queries'
import type { PrimaryRun } from '@/lib/projects/next-step'
import { withFrom } from '@/lib/nav'
import { NeedsCard, NeedRowView, type NeedHandlers } from './needs-card'
import { useNeedActions } from './use-need-actions'
import { NeedAnswerDialogs } from './answer-dialogs'
import styles from '../project-overview.module.css'
import card from '@/components/leads/detail/card.module.css'
import todoStyles from '@/components/projects/schedule/schedule-todos.module.css'   // (Vicky's Schedule layout 2026-11-25) the offer's place in the card
import { greetName } from '@/lib/format'

/**
 * (the project page 2026-11-24 — Vicky's "go with your recommendations and build it", P1 · P10 · P11 · P13 · P14 · P15) A project has no
 * Overview: what it said lives at the top of the tab where it is fixed — Maison AI's one line and Needs your attention on Schedule (Before work
 * starts while the project is set up), With {client} on Client, the Design rows on Design, the contract's line on Payments. These are the
 * Overview's own pieces (the Needs card, its rows, the With {client} card, the answer dialogs, the brief) — reused, never re-drawn — and their
 * actions work in place as they did on the Overview: an approval in the row, Send back / Decline in the tab's own dialog, every other step
 * through the page's one door (the frame's `run`, the header's own handler).
 */

/** How many Needs rows a tab's top shows before "Show n more" — Payments' own list's (three at a desk, two on a phone). */
export const TOP_SHOWN = [3, 2] as const

/** The client's first name, as the page says it. */
export const firstOf = (name: string) => greetName(name)

/**
 * The Overview's Needs handlers for a tab's top (`slug` — the view it sits on, so a record opened from it comes back here). Every run goes
 * through the page's one door (`useProjectContext().run` — the header's filled button's handler); the hold's Change is the Stage ▾'s, so a
 * top never draws it (`withoutHoldChange`).
 */
export function useTopNeeds(d: ProjectDetail, slug: string): { h: NeedHandlers; dialogs: ReactNode } {
  const ctx = useProjectContext()
  const run = (r: PrimaryRun | undefined, el?: HTMLElement) => { if (r) ctx.run({ run: r }, el ?? null) }
  const need = useNeedActions({
    d, href: (s, q) => ctx.href(s === '' ? slug : s, q),
    onSetup: (r, el) => run(r === 'quote' ? 'value' : r, el),
    /* a review of the handover waits for this viewer when its row is shown — the frame's Review the handover */
    onStep: (s) => run(s === 'handover' ? (d.ending.request && d.ending.runs ? 'review' : 'handover') : s === 'reopen' ? undefined : s),
    onResume: () => run('resume'),
  })
  const here = ctx.href(slug)
  const h: NeedHandlers = { act: need.act, approve: (r) => { void need.approve(r) }, sendBack: need.sendBack, busy: need.busy, link: (to) => (to.includes('from=') ? to : withFrom(to, here)) }
  return { h, dialogs: <NeedAnswerDialogs row={need.answering} clientFirst={firstOf(d.lead.name)} onClose={need.closeAnswer} /> }
}

/** A tab's top draws the hold's row without its Change (Stage ▾ › Change the hold is its door; a top has no hold dialog of its own). */
export const withoutHoldChange = (rows: NeedRow[]): NeedRow[] => rows.map((r) => (r.kind === 'hold' ? { ...r, secondary: undefined } : r))

/** The rows' count a tab's top last drew for this project, per browser — the tab's ghost draws as many (none when none). */
const topKey = (projectId: string, top: string) => `om.shape.project.${projectId || '_'}.top.${top}`
export function useRememberTop(projectId: string, top: string, n: number) {
  useEffect(() => { setCountPref(topKey(projectId, top), n) }, [projectId, top, n])
}
export const useRememberedTop = (projectId: string, top: string, fallback = 0) => useCountPref(topKey(projectId, top), fallback)

/**
 * **Needs your attention** on a tab's top — the Overview's card (`NeedsCard`: the approvals' group, red on the one worst late row, "Paused while
 * on hold · n", Before work starts while set up) folded after three, as Payments' list; nothing waits → nothing drawn.
 */
export function TopNeeds({ d, rows, slug, metaRight, remember }: { d: ProjectDetail; rows: NeedRow[]; slug: string; metaRight?: ReactNode
  /** the key the tab's ghost reads its rows' count by (`TopGhost needs`) */ remember?: string }) {
  const { h, dialogs } = useTopNeeds(d, slug)
  /* on hold, what the hold pauses rests in the card under "Paused while on hold · n" — a card with nothing else in it says nothing: the summary
     says the hold and that nothing counts as overdue, and the rows below say each milestone's day */
  const kept = holdSplit(rows, d.project.hold ?? null).kept
  useRememberTop(d.project.id, remember ?? '_none', kept.length ? rows.length : 0)
  if (!kept.length) return <>{dialogs}</>
  return (
    <>
      <NeedsCard rows={withoutHoldChange(rows)} hold={d.project.hold ?? null} settingUp={d.project.stage === 'setting_up'} setupDays={null} h={h} shown={TOP_SHOWN} metaRight={metaRight} />
      {dialogs}
    </>
  )
}

/** The Needs rows drawn as rows inside another card (With {client}) — the same row, the same handlers, the same dialogs. */
export function useTopNeedRows(d: ProjectDetail, rows: NeedRow[], slug: string, o: { /** (the consistency round 2026-11-25) a row whose verb rests (the page's own door is beside it) */ rest?: (r: NeedRow) => boolean } = {}): { nodes: ReactNode[]; dialogs: ReactNode } {
  const { h, dialogs } = useTopNeeds(d, slug)
  const red = rows.find((r) => r.tone === 'late')?.key ?? null
  return { nodes: rows.map((r) => <NeedRowView key={r.key} r={r} h={h} red={r.key === red} noVerb={o.rest?.(r) ?? false} />), dialogs }
}

/** (P11 · P15) The project's one line of Maison AI, or null — `projectLine` over the page's record, a step offered elsewhere on the page left out. */
export function useProjectLine(d: ProjectDetail | null): ProjectLine | null {
  return useMemo(() => {
    if (!d) return null
    const first = firstOf(d.lead.name)
    const words = d.needs.map((r) => ({ kind: r.kind, words: headerLabel(r, first) }))
    /* (the consistency round 2026-11-25, A3-12 · A1-09) only what the viewer's views open, and no draft over an update waiting for review */
    return projectLine(briefFactsOf(d), (label) => offeredByNeeds(label, words), { opens: (slug) => opensProjectView(d.viewer.role, slug), updateWaits: (d.updates?.waiting ?? 0) > 0 })
  }, [d])
}

/**
 * (P11 · P15) **Maison AI, one line** on the Schedule — the Overview's brief as an offer (`projectLine`): only when Maison AI can do what the page
 * doesn't already offer (a Needs row anywhere on the project, the header's button), never a fact a row says. Its press is the brief's: the page's
 * own Maison AI suggestions (`useProjectMaison` — the FAB's), an answer or a proposal opening under the line.
 */
export function ProjectMaisonLine({ d, slug, line }: { d: ProjectDetail; slug: string; line: ProjectLine | null }) {
  const ctx = useProjectContext()
  const comingSoon = useComingSoon()
  const maison = useProjectMaison({
    projectId: d.project.id, name: d.project.name, client: firstOf(d.lead.name), tab: slug, stage: d.project.stage, mayChange: d.mayChange, hasSchedule: !!d.schedule, d,
    doors: { onSetup: (r) => ctx.run({ run: r === 'quote' ? 'value' : r }), onNeed: (r) => ctx.run(r.action) },
  })
  useRememberTop(d.project.id, 'line', line ? (line.more.length ? 2 : 1) : 0)
  if (!line) return null
  return <AiBriefLine text={line.text} action={line.action} more={line.more} resolve={(does) => maison.resolve(does)} onAction={() => comingSoon()} />
}

/**
 * (Vicky's Schedule layout 2026-11-25 — "this is part of the to-dos which is on the right side … keep this within the respective card") Maison AI's
 * offer of a to-do for the next step, inside the Open to-dos card beside "+ New to-do": the line's own press (`pressBrief` — the same suggestion the
 * line pressed), its proposal or answer opening under the add row (`MaisonAnswerPanel`, the line's). The sentence goes; the spark and the verb say it.
 */
export function ProjectMaisonSuggest({ d, slug, line }: { d: ProjectDetail; slug: string; line: ProjectLine }) {
  const ctx = useProjectContext()
  const comingSoon = useComingSoon()
  const router = useRouter()
  const maison = useProjectMaison({
    projectId: d.project.id, name: d.project.name, client: firstOf(d.lead.name), tab: slug, stage: d.project.stage, mayChange: d.mayChange, hasSchedule: !!d.schedule, d,
    doors: { onSetup: (r) => ctx.run({ run: r === 'quote' ? 'value' : r }), onNeed: (r) => ctx.run(r.action) },
  })
  const [view, setView] = useState<MaisonView | null>(null)
  const a = line.action
  const press = () => pressBrief(maison.resolve(a.does), a.label, {
    show: setView,
    landed: (v) => setView((cur) => (cur?.kind === 'loading' && cur.label === a.label ? v : cur)),
    fallback: () => comingSoon(),
  })
  return (
    <>
      <span className={todoStyles.suggest}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link variant="primary" iconStart={<img src="/figma-assets/brief-sparkle.svg" width={17} height={17} alt="" />} onPress={press} data-testid="schedule-todos-suggest">{a.label}</Link>
      </span>
      {view ? (
        <div className={todoStyles.suggestAnswer} data-testid="brief-answer">
          <MaisonAnswerPanel view={view} onBack={() => setView(null)} onDone={() => setView(null)}
                             onRow={(r) => { setView(null); if (r.run) r.run(); else if (r.href) router.push(r.href) }} />
        </div>
      ) : null}
    </>
  )
}

/** The tab top's ghost: Maison AI's line (when the project drew one last), then Needs your attention's head and its rows (as many as it drew). */
export function TopGhost({ projectId, line = false, needs = 'needs', className }: { projectId: string; line?: boolean; needs?: string | null; className?: string }) {
  const lineShape = useRememberedTop(projectId, 'line', 0)
  const rows = useRememberedTop(projectId, needs ?? '_none', 0)
  if (projectPageOf() !== 'schedule') return null   // (the standard page 2026-11-25) the tabs' tops are Schedule first's alone
  if (!(line && lineShape) && !(needs && rows)) return null
  return (
    <div className={className ? `${styles.tabTop} ${className}` : styles.tabTop} aria-hidden>
      {line && lineShape ? <AiBriefLineGhost more={lineShape > 1} /> : null}
      {needs && rows ? <NeedsGhost rows={rows} title="Needs your attention" /> : null}
    </div>
  )
}

/** The Needs card's ghost on its own classes: the head in its words and count, then the rows (the glyph, the title over its caption, the verb). */
export function NeedsGhost({ rows, title, more, all = false }: { rows: number; /** the card's words, or null for a name the ghost doesn't know (With {client}) */ title: string | null; more?: boolean
  /** every row (With {client} folds none) */ all?: boolean }) {
  const shown = all ? rows : Math.min(rows, TOP_SHOWN[0])
  return (
    <section className={card.card}>
      <div className={card.head}><div className={card.headText}>{title ? <Words className={card.title}>{title}</Words> : <Line w={112} lh={20} h={12} />}{title ? <Line w={20} lh={20} h={10} /> : null}</div></div>
      <div className={styles.body}>
        <div className={styles.group}>
          {/** (Round 19, PRJ-09 · M5) the page's row shape: on a phone the verb takes a line of its own under the words (the row's own marks — `data-testid`,
                the verb inside `.rowActions` — are what the phone's rules read), so the card is as tall as the page's and nothing below it jumps */}
          {Array.from({ length: shown }, (_, i) => (
            <div key={i} className={styles.row} data-two="" data-static="" data-testid="need-ghost-row">
              <Bone w={20} h={20} r={4} />
              <span className={styles.label}><span className={styles.two}><Line w={[220, 260, 180][i % 3]!} lh={20} h={12} /><Line w={[160, 200, 140][i % 3]!} lh={16} h={10} /></span></span>
              <span className={styles.rowActions}><Line w={64} lh={36} h={12} /></span>
            </div>
          ))}
          {more ?? (!all && rows > shown) ? <div className={styles.row} data-static=""><Bone w={20} h={20} r={4} /><Line w={92} lh={20} h={12} /></div> : null}
        </div>
      </div>
    </section>
  )
}

/** (P1 · P10) Client's top as a ghost: the With {client} card with as many rows as it drew last for this project (none → nothing). */
export function ClientTopGhost({ projectId }: { projectId: string }) {
  const rows = useRememberedTop(projectId, 'client-card', 0)
  if (!rows || projectPageOf() !== 'schedule') return null   // (the standard page 2026-11-25) the tabs' tops are Schedule first's alone
  return <div className={styles.tabTop} aria-hidden><NeedsGhost rows={rows} title={null} all /></div>
}
