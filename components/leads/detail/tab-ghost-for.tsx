'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useFirstRunShape, useSeedCount, useSeedFlag, useViewerShape } from '@/lib/ghost-shape'
import { setCountPref, setFlagPref, useCountPref, useFlagPref } from '@/lib/prefs'
import { FIRST_RUN_TABS, tabGhost } from './tab-ghosts'

/** (UX audit build) The lead-tab page's key for its remembered shape (lib/ghost-shape.tsx) — per lead, per tab. */
export const leadTabShape = (leadId: string, tab: string) => `lead.${leadId}.${tab}`

/** A lead tab's ghost body in the shape the tab opens on — its first run (REG-737's bare bar and empty card) or its list — read from the
    address (`/leads/<id>/<tab>`) and the shape this browser saw last on that lead's tab. */
export function TabGhostFor({ tab }: { tab: string | undefined }) {
  const leadId = usePathname()?.split('/')[2] ?? ''
  const first = useFirstRunShape(tab && leadId && FIRST_RUN_TABS.includes(tab) ? leadTabShape(leadId, tab) : null)
  return tabGhost(tab, first)
}

/**
 * (REG-708 · one-home N-10 · parity P-07) What the lead page draws, for its ghost — the project ghost's own rule (`om.shape.project.<id>.*`):
 *   · `onProject` — the lead is on its live project: the short strip (Overview · Quotes · Contracts), the Overview without MY TASKS, FILES and
 *     QUESTIONNAIRE (P-04), and the header's pair (the Stage pill and Open project);
 *   · `locked` — Convert to Project sits outlined with its lock between the pill and the primary (≥1025, UX audit L6), as most leads show.
 * The page's reveal is told; a loader, before the lead is read, draws what this browser saw last on this lead — a first visit, the common shape.
 */
export type LeadGhostShape = { onProject: boolean
  /** Convert to Project refused (Won out of reach) — (the calm lead Overview 2026-11-21) it waits in the page ⋮ now, so the header's ghost draws no
      slot for it either way; kept remembered for the shape's other readers */
  locked: boolean
  /** (S44O — call C6) no filled primary in the header — Marketing's lead past Met, the designer's to move on */ noPrimary?: boolean
  /** (the calm lead Overview 2026-11-21) the Overview's cards that are empty — each one line (its words, its actions) — Open to-dos · Quotes ·
      Questionnaire · Files; none given: every card full, as before */
  empty?: EmptyCards
  /** (the calm lists 2026-11-21 — F2's question 8) the brief has more than its first card (its Show more); none given: it has, as before */
  briefMore?: boolean
  /** (the calm lists 2026-11-21 — F2's question 8) the Open to-dos card's rows by its due groups; none given: three overdue, as before */
  todos?: TodoShape }
/** (the calm lists 2026-11-21) The Open to-dos card's rows by its due groups (components/leads/detail/my-work-card.tsx — the To-dos list's own
    groups, `dueBucketOf`): how many each holds. Later folds by the card's own remembered choice. */
export type TodoShape = { overdue: number; today: number; week: number; later: number }
const TODO_GROUPS = ['overdue', 'today', 'week', 'later'] as const satisfies readonly (keyof TodoShape)[]
/** A lead never seen here and unknown to the server: the old ghost's card — one overdue group, three rows. */
const COMMON_TODOS: TodoShape = { overdue: 3, today: 0, week: 0, later: 0 }
/** The seed's and the browser's keys: `lead.<id>.todo-<group>` (lib/ghost-shapes.server.ts `fetchLeadGhostSeed`, the lead's layout) · `lead.<id>.brief-more`. */
const todoSeed = (leadId: string, g: keyof TodoShape) => `lead.${leadId || '_'}.todo-${g}`
const briefSeed = (leadId: string) => `lead.${leadId || '_'}.brief-more`
/** (the calm lead Overview 2026-11-21) The Overview's cards drawn as their one empty line. */
export type EmptyCards = { myWork: boolean; quotes: boolean; questionnaire: boolean; files: boolean }
const EMPTY_KEYS = { myWork: 'my-work', quotes: 'quotes', questionnaire: 'questionnaire', files: 'files' } as const satisfies Record<keyof EmptyCards, string>
/** The seed's and the browser's key for an empty card: `lead.<id>.empty-<card>` (lib/ghost-shapes.server.ts writes the seed). */
export const emptyCardSeed = (leadId: string, card: keyof EmptyCards) => `lead.${leadId || '_'}.empty-${EMPTY_KEYS[card]}`
const COMMON: LeadGhostShape = { onProject: false, locked: true }   // (the restore 2026-10-31, R-41) a lead before Won draws the locked Convert again, so a first visit's ghost does too
const shapeKey = (leadId: string, k: Exclude<keyof LeadGhostShape, 'empty'>) => `om.shape.lead.${leadId || '_'}.${k === 'onProject' ? 'project' : k === 'noPrimary' ? 'noprimary' : k}`

/** The lead page, once it has drawn: its shape remembered for the loaders' next time (per browser). */
export function useRememberLeadShape(leadId: string, s: LeadGhostShape) {
  const { onProject, locked } = s, noPrimary = !!s.noPrimary
  const e = s.empty
  const [myWork, quotes, questionnaire, files] = [!!e?.myWork, !!e?.quotes, !!e?.questionnaire, !!e?.files]
  useEffect(() => { setFlagPref(shapeKey(leadId, 'onProject'), onProject); setFlagPref(shapeKey(leadId, 'locked'), locked); setFlagPref(shapeKey(leadId, 'noPrimary'), noPrimary) }, [leadId, onProject, locked, noPrimary])
  /* (the calm lead Overview 2026-11-21) which cards were their one empty line */
  useEffect(() => {
    setFlagPref(`om.shape.${emptyCardSeed(leadId, 'myWork')}`, myWork); setFlagPref(`om.shape.${emptyCardSeed(leadId, 'quotes')}`, quotes)
    setFlagPref(`om.shape.${emptyCardSeed(leadId, 'questionnaire')}`, questionnaire); setFlagPref(`om.shape.${emptyCardSeed(leadId, 'files')}`, files)
  }, [leadId, myWork, quotes, questionnaire, files])
  /* (the calm lists 2026-11-21 — F2's question 8) the brief's Show more, and the Open to-dos card's rows by group */
  const briefMore = s.briefMore ?? true
  const t = s.todos
  const [overdue, today, week, later] = [t?.overdue ?? -1, t?.today ?? -1, t?.week ?? -1, t?.later ?? -1]
  useEffect(() => {
    setFlagPref(`om.shape.${briefSeed(leadId)}`, briefMore)
    if (overdue < 0) return   // the page said nothing of its to-dos: what was remembered stands
    setCountPref(`om.shape.${todoSeed(leadId, 'overdue')}`, overdue); setCountPref(`om.shape.${todoSeed(leadId, 'today')}`, today)
    setCountPref(`om.shape.${todoSeed(leadId, 'week')}`, week); setCountPref(`om.shape.${todoSeed(leadId, 'later')}`, later)
  }, [leadId, briefMore, overdue, today, week, later])
}

/** (the calm lists 2026-11-21) The Open to-dos card's rows for a loader: what this browser saw last on the lead, else what the server knows now (a
    group the server has no key for holds none), else the common shape. */
function useTodoShape(leadId: string): TodoShape {
  const seeded: TodoShape = { overdue: useSeedCount(todoSeed(leadId, 'overdue'), -1), today: useSeedCount(todoSeed(leadId, 'today'), -1), week: useSeedCount(todoSeed(leadId, 'week'), -1), later: useSeedCount(todoSeed(leadId, 'later'), -1) }
  const known = TODO_GROUPS.some((g) => seeded[g] >= 0)
  const fallbackOf = (g: keyof TodoShape) => (known ? Math.max(0, seeded[g]) : COMMON_TODOS[g])
  return {
    overdue: useCountPref(`om.shape.${todoSeed(leadId, 'overdue')}`, fallbackOf('overdue')),
    today: useCountPref(`om.shape.${todoSeed(leadId, 'today')}`, fallbackOf('today')),
    week: useCountPref(`om.shape.${todoSeed(leadId, 'week')}`, fallbackOf('week')),
    later: useCountPref(`om.shape.${todoSeed(leadId, 'later')}`, fallbackOf('later')),
  }
}

/** (the calm lead Overview 2026-11-21) A card's emptiness for a loader: what this browser saw last on the lead, else what the server knows now. */
function useEmptyCard(leadId: string, card: keyof EmptyCards): boolean {
  const key = emptyCardSeed(leadId, card)
  const seeded = useSeedFlag(key, false)
  const [v] = useFlagPref(`om.shape.${key}`, seeded)
  return v
}

/** The shape a ghost draws: the one it is handed (the page's reveal), else the one this browser saw last on the lead in the address. */
export function useLeadShape(given?: LeadGhostShape): LeadGhostShape {
  const leadId = usePathname()?.split('/')[2] ?? ''
  /* (S44Z — S44O's ghost note) a lead this browser hasn't seen: what the server knows now (the app shell's seed, lib/ghost-shapes.server.ts) —
     on its project or not, and Marketing's header without a filled button past Met — the stored flags' fallback, as every first-run ghost */
  const seededProject = useSeedFlag(`lead.${leadId || '_'}.project`, COMMON.onProject)
  const seededNoPrimary = useSeedFlag(`lead.${leadId || '_'}.noprimary`, false)
  const [onProject] = useFlagPref(shapeKey(leadId, 'onProject'), seededProject)
  const [locked] = useFlagPref(shapeKey(leadId, 'locked'), COMMON.locked)
  const [noPrimary] = useFlagPref(shapeKey(leadId, 'noPrimary'), seededNoPrimary)
  const desk = useViewerShape('role.marketing')   // (S44O — call C6) Marketing's header never carries the locked Convert
  const empty: EmptyCards = { myWork: useEmptyCard(leadId, 'myWork'), quotes: useEmptyCard(leadId, 'quotes'), questionnaire: useEmptyCard(leadId, 'questionnaire'), files: useEmptyCard(leadId, 'files') }
  /* (the calm lists 2026-11-21 — F2's question 8) the brief's Show more and the to-do rows, remembered per lead, else the server's seed */
  const seededMore = useSeedFlag(briefSeed(leadId), true)
  const [briefMore] = useFlagPref(`om.shape.${briefSeed(leadId)}`, seededMore)
  const todos = useTodoShape(leadId)
  return given ?? { onProject, locked: locked && !desk, noPrimary, empty, briefMore, todos }
}
