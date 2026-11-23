// To-dos round 2 · lane B — the Kanban's pure words (components/leads/tasks/tasks-board-words.ts), checked without a server (REG-5520…):
//  the card's client line (a project's number, a lead's stage, General), a milestone's column, the column a card is in, where ⋮ › Move to… can
//  take a card (never a refused column; nothing when it can go nowhere else), "n overdue" — and the groups the board draws from
//  (lib/leads/task-groups.ts, shared): the due buckets stand empty, Done never forced, a ticked card keeps its column.
// Usage: npx tsx design-source/verify/todos-2026-11-20/td-b-pure.mts
import { cardClientOf, groupKeyOf, isMilestoneGroup, lateWords, moveChoices } from '../../../components/leads/tasks/tasks-board-words'
import { groupTasks, type TaskGroup } from '../../../lib/leads/task-groups'
import type { TaskRow } from '../../../lib/leads/tasks'

let pass = 0, fail = 0
const ok = (c: boolean, name: string, more?: unknown) => { if (c) { pass++; console.log('  ✓', name) } else { fail++; console.log('  ✗', name, more ?? '') } }

const NOW = new Date(2026, 10, 20, 9, 30).getTime()
const at = (days: number, h = 10) => new Date(2026, 10, 20 + days, h, 0, 0, 0)
let seq = 0
const task = (o: Partial<TaskRow> = {}): TaskRow => ({
  id: `t${++seq}`, leadId: null, title: `To-do ${seq}`, kind: 'General', dueAt: null, done: false, createdAt: new Date(NOW), creatorId: null, description: null, seenAt: null,
  updatedAt: null, quoteId: null, templateId: null, contractId: null, milestoneId: null, externalName: null, externalPhone: null, externalKind: null, externalSentAt: null,
  complianceItem: null, meetingId: null, lead: null, assignees: [], tags: [], creator: null, comments: [], attachments: [], ...o,
} as TaskRow)

console.log('— the card’s client line')
const proj = task({ lead: { id: 'l1', name: 'Benjamin Han', stage: 'Won', project: { id: 'p1', number: 'P-2026-002', name: 'HDB 5-Room — Benjamin Han' } } })
const lead = task({ lead: { id: 'l2', name: 'Kelvin Goh', stage: 'New', project: null } })
const general = task()
ok(cardClientOf(proj).words === 'Benjamin Han · P-2026-002' && cardClientOf(proj).icon === 'business_center', 'a project’s: "Benjamin Han · P-2026-002", business_center', cardClientOf(proj))
ok(cardClientOf(lead).words === 'Kelvin Goh · Lead · New' && cardClientOf(lead).icon === 'people_alt', 'a lead’s: "Kelvin Goh · Lead · New", people_alt', cardClientOf(lead))
ok(cardClientOf(general).words === 'General' && cardClientOf(general).icon === 'domain' && cardClientOf(general).record === null, 'no lead or project: "General", domain')

console.log('— the columns the board draws (task-groups.ts)')
const late = task({ dueAt: at(-2) }), today = task({ dueAt: at(0, 16) }), week = task({ dueAt: at(3) }), later = task({ dueAt: at(12) }), undated = task()
const due = groupTasks([late, today, week, later, undated], 'due', NOW, { allBuckets: true })
ok(due.map((g) => g.key).join(',') === 'overdue,today,week,later', 'Overdue · Today · Next 7 days · Later', due.map((g) => g.key))
ok(groupKeyOf(due, undated.id) === 'later', 'an undated to-do sits in Later')
const empty = groupTasks([later], 'due', NOW, { allBuckets: true })
ok(empty.length === 4 && empty.find((g) => g.key === 'today')?.ids.length === 0, 'an empty Today still stands (allBuckets)')
ok(!empty.some((g) => g.key === 'done'), 'Done is never forced')
ok(!due.find((g) => g.key === 'overdue')?.add && !!due.find((g) => g.key === 'today')?.add, 'Overdue takes no add; Today does')
const ticked = { ...week, done: true }
const kept = groupTasks([late, today, ticked], 'due', NOW, { allBuckets: true, keep: new Map([[week.id, 'week']]) })
ok(groupKeyOf(kept, week.id) === 'week' && !kept.some((g) => g.key === 'done'), 'a to-do ticked here keeps its column (keep)')
ok(lateWords(due.find((g) => g.key === 'overdue')!.late) === '1 overdue', '"1 overdue"')

console.log('— milestones')
const m1 = task({ milestoneId: 'm1', dueAt: at(1) }), none = task({ dueAt: at(1) })
const byM = groupTasks([m1, none], 'milestone', NOW, { allBuckets: true, milestones: [{ id: 'm1', title: 'Hacking' }, { id: 'm2', title: 'Tiling' }] })
ok(byM.map((g) => g.key).join(',') === 'm1,m2,none', 'the milestones in order, then Not in a milestone', byM.map((g) => g.key))
ok(byM.every((g) => isMilestoneGroup(g)) && !isMilestoneGroup(due[1]!), 'a milestone’s column is one (its cards don’t repeat it); a day’s isn’t')
const doneM = groupTasks([{ ...m1, done: true }], 'milestone', NOW, { milestones: [{ id: 'm1', title: 'Hacking' }] })
ok(doneM.length === 1 && doneM[0]!.key === 'done' && !isMilestoneGroup(doneM[0]!), 'Done (no add) keeps the cards’ milestone line')

console.log('— ⋮ › Move to…')
const dueDrop = (_t: TaskRow, to: Pick<TaskGroup, 'key'>) => to.key !== 'overdue' && to.key !== 'done'
const choices = moveChoices(week, due, 'week', dueDrop)
ok(choices.map((c) => `${c.group.key}${c.here ? '*' : ''}`).join(',') === 'today,week*,later', 'Today · Next 7 days (here) · Later — never Overdue', choices.map((c) => c.group.key))
ok(moveChoices(late, due, 'overdue', dueDrop).map((c) => `${c.group.key}${c.here ? '*' : ''}`).join(',') === 'overdue*,today,week,later', 'a late card: its own Overdue ticked, the days it may go to')
ok(moveChoices(week, due, 'week', () => false).length === 0, 'nowhere else to go: no Move to…')
ok(moveChoices(m1, byM, 'm1', () => true).map((c) => c.group.key).join(',') === 'm1,m2,none', 'milestones: every one, and out of them')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
