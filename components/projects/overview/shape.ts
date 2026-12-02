import type { ProjectDetail } from '@/lib/projects/queries'
import type { OverviewGhostShape } from './overview-ghost'
import { projectDocumentRows } from './documents'
import { briefFactsOf } from '../use-project-maison'
import { offeredByNeeds, projectBriefs } from '@/lib/projects/briefs'
import { headerLabel } from '@/lib/projects/needs-you'
import { dueBucketOf } from '@/lib/leads/task-groups'   // (the bug-hunt 2026-11-21, R2-8) the Open to-dos card's own groups
import { opensProjectView } from '@/lib/settings/roles'
import { viaTodoPlace } from '@/lib/menu/todo-door'   // (the to-do doors, REG-6104)
import type { TodoShape } from '@/components/leads/detail/tab-ghost-for'
import { greetName } from '@/lib/format'

/** (the calm project 2026-11-21, P5) How many buttons the brief draws — its own, less the ones a Needs your attention row already offers. */
function briefActionsOf(d: ProjectDetail): number {
  const first = greetName(d.lead.name)
  const words = d.needs.map((r) => ({ kind: r.kind, words: headerLabel(r, first) }))
  const brief = projectBriefs(briefFactsOf(d))[0]
  return brief ? brief.actions.filter((l) => !offeredByNeeds(l, words)).length : 0
}

/**
 * (simplify S-01 · REG-708 · fix-A A-22) The Overview's own shape, for the ghost that stands in for it — the frame tells the reveal and
 * remembers it for the loader (`useRememberProjectShape`): Before work starts while set up (no longer "Getting started while anything is
 * open"), Coming up when the schedule has something next, the Money card or a completed project's closing summary, one brief card.
 */
export function overviewShapeOf(d: ProjectDetail): OverviewGhostShape {
  return { setup: d.project.stage === 'setting_up', schedule: d.comingUp.length > 0, money: !!d.money, closing: !!d.closing, briefMore: false,
    documents: projectDocumentRows(d, { from: '', fileHref: () => '' }).length > 0, briefActions: briefActionsOf(d), ...openTodosOf(d) }   // (Contracts on the move, C4 — C-23) the Documents card, ≤1024
}

/** (the bug-hunt 2026-11-21, R2-8) The Open to-dos card as the Overview draws it (project-overview.tsx `myWork`): only while the work runs or a to-do
    is still open, and only where the studio's menu opens To-dos for this role; its rows by the card's due groups (the lead page's `todoShape`). */
function openTodosOf(d: ProjectDetail): { myWork: boolean; todos: TodoShape } {
  const open = d.record.lead.tasks.filter((t) => !t.done)
  const todos: TodoShape = { overdue: 0, today: 0, week: 0, later: 0 }
  for (const t of open) { const b = dueBucketOf(t, d.now); if (b !== 'done') todos[b]++ }
  return { myWork: (d.project.stage !== 'completed' || open.length > 0) && (opensProjectView(d.viewer.role, 'tasks') || viaTodoPlace(d.viewer.role, 'project')), todos }   // (the to-do doors, REG-6104) — or the To-dos place in its stead
}
