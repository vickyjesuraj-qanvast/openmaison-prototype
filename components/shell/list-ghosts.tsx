'use client'

import { GhostSheet } from './skeleton'
import { GhostHead, type Action } from './ghost-kit'
import { ContractsTabGhost, FirstRunTabGhost, QuotesTabGhost, TasksTabGhost } from '@/components/leads/detail/tab-ghosts'
import { useFirstRunShape } from '@/lib/ghost-shape'
import { useSignedInRole } from './access-gate'
import { opensPath } from '@/lib/settings/roles'
import pageStyles from '@/app/leads/leads.module.css'
import tasksTab from '@/components/leads/tasks/lead-tasks.module.css'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
/** (Dane's review 2026-12-04) the To-dos header's "Approvals · n" button at 1440 (outlined, its 20 icon) — measured on the built page */
const APPROVALS_W = 145

/**
 * (REG-708) The studio-wide lists' ghosts — the rail's Tasks, Tools › Quotes, Tools › Contracts — each its own page: the L1 header with the
 * page's actions, then the lead tab's toolbar and table it is built from, with the columns only the studio list has (Lead · Client ·
 * Approval). They were drawing the Leads listing's ghost (its Add Lead · Insights header, its stage and member columns). The route's
 * `loading.tsx` and the page's PageReveal draw the same one.
 */
function ListGhost({ title, actions, label, frame, children }: { title: number; actions?: Action[]; label: string; /** the page's own content frame, where it is not the listing's */ frame?: React.ReactNode; children: React.ReactNode }) {
  return (
    <GhostSheet label={label} l1>
      <GhostHead title={title} actions={actions} />
      {frame ?? <div className={pageStyles.content} aria-hidden>{children}</div>}
    </GhostSheet>
  )
}

/** The rail's To-dos ghost: the L1 header, then the lead tab's frame with the "needs me" strip (one pill row — (round 19, LD-M1) it took the old approvals
    line's row, so the line's ghost is gone) above the scope row, the table under them. */
export function TasksListGhost() {
  /* the rail's Tasks page is the lead tab's own frame (lead-tasks.module.css .tab[data-studio]: p24, p16 on a phone — Dane's Tasks review change 9) */
  const first = useFirstRunShape('tasks')   // (UX audit build) no task yet: the bare bar and the empty card (REG-737)
  const sources = opensPath(useSignedInRole(), '/projects')   // (S43E W6-02) Marketing's page has no Leads · Projects
  /* (Dane's review 2026-12-04) no strip under the header now: "Approvals · n" is the header's first action (the demo's member has some waiting) */
  const body = first ? <FirstRunTabGhost tab="tasks" /> : <TasksTabGhost studio rows={12} sources={sources} />
  return <ListGhost title={58} actions={first ? ['icon'] : [{ fold: APPROVALS_W }, { fold: 119 }, 'icon']} label={`Loading ${wordsFor('todo').many}`} frame={<div className={tasksTab.tab} data-studio="" aria-hidden>{body}</div>}>{body}</ListGhost>
}

export function QuotesListGhost() {
  const first = useFirstRunShape('tools.quotes')
  /* (the calm UI build 2026-10-27, 4-03 · 1-11 — B4's request) the page header carries New quote at a desk and a tablet (none on a phone, none
     before the first quote) */
  /* (the consistency round 2026-11-25 — A4-08, REG-6343) "+ New quote": the plus widens it */
  return <ListGhost title={72} actions={first ? [] : [{ desk: 133 }]} label="Loading quotes">{first ? <FirstRunTabGhost tab="quotes" /> : <QuotesTabGhost studio rows={7} />}</ListGhost>
}

export function ContractsListGhost() {
  const first = useFirstRunShape('tools.contracts')
  /* (the consistency round 2026-11-25 — A4-08 · A4-09, REG-6344) the page header carries "+ New contract ▾" at a desk and a tablet, as Quotes' (none on
     a phone, none before the first contract) */
  return <ListGhost title={96} actions={first ? [] : [{ desk: 176 }]} label="Loading contracts">{first ? <FirstRunTabGhost tab="contracts" /> : <ContractsTabGhost studio rows={4} />}</ListGhost>
}
