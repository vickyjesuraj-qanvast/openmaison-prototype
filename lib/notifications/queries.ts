import 'server-only'
import { and, desc, eq, inArray, isNotNull, isNull, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leadAssignees, leadTasks, leads, members, notifications, settings, projects, stageLogs, taskAssignees } from '@/lib/db/schema'
import { sessionMemberId } from '@/lib/db/session'   // (pending modules S43A) this browser's member, never the standing flag
import { DEFAULT_RULES, DEFAULT_TEMPLATES, NOTIFICATION_RULES_KEY, parseRules, parseTemplates, type Channel, type FeedAct, type FeedRow, type MessageTemplate, type NotificationRules } from '@/lib/notifications/model'
import { runsStudio } from '@/lib/leads/assign-policy'
import { fetchContactedLeadIds } from '@/lib/leads/queries'
import { isUntouchedLead } from '@/lib/leads/filters'
import { runsLeads, runsMoney } from '@/lib/settings/roles'
import { displayDateNear, isOverdue, relativeTime, startOfDay, titleCaseName, daysFromToday, studioDayNumber, stampOn } from '@/lib/format'

/* (REG-604) Notifications: the rules and messages (settings), the feed (stored rows + the follow-ups derived now). */

export const RULES_KEY = NOTIFICATION_RULES_KEY   // (round 6 2026-11-22) one name with a new studio's first records (lib/studios/create.ts)
export const TEMPLATES_KEY = 'message_templates'

export async function fetchNotificationRules(): Promise<NotificationRules> {
  const [row] = await db.select().from(settings).where(eq(settings.key, RULES_KEY)).limit(1)
  if (!row) return DEFAULT_RULES
  try { return parseRules(JSON.parse(row.value)) } catch { return DEFAULT_RULES }
}
export async function fetchMessageTemplates(): Promise<MessageTemplate[]> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TEMPLATES_KEY)).limit(1)
  if (!row) return DEFAULT_TEMPLATES
  try { return parseTemplates(JSON.parse(row.value)) } catch { return DEFAULT_TEMPLATES }
}

const CLOSED = new Set(['Won', 'Lost', 'On Hold'])
const SOON_MS = 30 * 60_000   // (REG-608) "due in 30 minutes"

/**
 * The follow-ups due right now for `memberId`, derived — never stored, so they leave the feed the moment the work is done:
 * a New lead untouched past the delay (theirs, or unassigned when they run the studio), a task past its due date (theirs).
 */
export async function derivedDue(memberId: string, role: string, rules: NotificationRules, now = Date.now()): Promise<FeedRow[]> {
  const out: FeedRow[] = []
  if (rules.channels.untouched.in_app) {
    const [rows, links] = await Promise.all([
      db.select({ id: leads.id, name: leads.name, stage: leads.stage, createdAt: leads.createdAt }).from(leads).where(and(isNull(leads.deletedAt), eq(leads.stage, 'New'))),
      db.select({ leadId: leadAssignees.leadId, memberId: leadAssignees.memberId }).from(leadAssignees),
    ])
    /* (pending modules S27) "has had contact" is the listing's own rule (`lastContactOf`: a contact log, a Contacted entry, a meeting held — a
       Hangout chat at the studio's table) — so the bell never calls a lead untouched while Last contact names a contact */
    const contacted = await fetchContactedLeadIds(rows.map((l) => l.id))
    for (const l of rows) {
      if (!isUntouchedLead({ stage: l.stage, createdAt: l.createdAt, contacted: contacted.has(l.id) }, now, rules.untouchedMinutes)) continue   // (the Dashboard redesigned, P-13) the one rule, shared with the Dashboard
      if (rules.stopWhenClosed && CLOSED.has(l.stage)) continue
      const mine = links.filter((x) => x.leadId === l.id).map((x) => x.memberId)
      if (!(mine.includes(memberId) || (mine.length === 0 && runsLeads(role)))) continue   // (S44O — C6) an unassigned lead's: the lead desk's too
      out.push({ id: `untouched-${l.id}`, kind: 'untouched', title: `${l.name} has had no contact yet`, body: `Came in ${relativeTime(l.createdAt, new Date(now))} — nothing logged`, href: `/leads/${l.id}`, at: l.createdAt.getTime() + rules.untouchedMinutes * 60_000, readAt: null, channels: channelsOf(rules, 'untouched'), derived: true })
    }
  }
  /* (REG-608, parity Q-23) Two rows from one pass over the open tasks: overdue (past due) and due soon (within 30 minutes) — the
     latter is 1.0's T−30 reminder for follow-ups and tasks alike, now that a follow-up is a task. */
  const soonOn = rules.channels.task_due_soon.in_app, dueOn = rules.channels.task_due.in_app
  /* (gaps build, package C — 15) Settings › Projects › Schedule › Alerts lead time: how many days ahead a project's task and a milestone's last day ring */
  const alertDays = (await (await import('@/lib/projects/schedule')).fetchScheduleRules()).alertDays
  if (soonOn || dueOn) {
    const [tasks, ta, leadRows, live] = await Promise.all([
      db.select({ id: leadTasks.id, title: leadTasks.title, kind: leadTasks.kind, leadId: leadTasks.leadId, dueAt: leadTasks.dueAt }).from(leadTasks).where(eq(leadTasks.done, false)),
      db.select({ taskId: taskAssignees.taskId, memberId: taskAssignees.memberId }).from(taskAssignees),
      db.select({ id: leads.id, name: leads.name, stage: leads.stage }).from(leads).where(isNull(leads.deletedAt)),
      db.select({ id: projects.id, leadId: projects.leadId }).from(projects).where(and(isNull(projects.deletedAt), ne(projects.stage, 'completed'))),
    ])
    const leadById = new Map(leadRows.map((l) => [l.id, l]))
    /* (REG-920, Projects Q-29) A Won lead's tasks carry on as its project's: reminders keep coming while the project runs, and open there. */
    const projectOf = new Map(live.map((p) => [p.leadId, p.id]))
    for (const t of tasks) {
      if (!t.dueAt) continue
      const lead = t.leadId ? leadById.get(t.leadId) : null
      if (t.leadId && !lead) continue
      const pid = lead ? projectOf.get(lead.id) : undefined
      if (lead && rules.stopWhenClosed && CLOSED.has(lead.stage) && !pid) continue
      const mine = ta.filter((x) => x.taskId === t.id).map((x) => x.memberId)
      if (!(mine.includes(memberId) || (mine.length === 0 && runsStudio(role)))) continue
      const due = t.dueAt.getTime()
      const href = pid ? `/projects/${pid}/tasks?open=${t.id}` : lead ? `/leads/${lead.id}/tasks?open=${t.id}` : `/tasks?open=${t.id}`
      /* (the calm UI build 2026-10-27 — the audit's 1-20 · W-073: one date a row, in its time line) the task's own words, then whose — the due
         day is the row's meta (`dueLine`), never a second time in its title (was "Due today: … / On Cheryl Lim / Due today") */
      const where = lead ? lead.name : 'A general task'
      /* (the Dashboard redesigned, 2026-10-26 — P-13 "one overdue clock", his Build mark) Overdue is the task lists' own rule, `isOverdue`: due
         on a day before today — never the moment its time passed (a date-only task read "Overdue" from the midnight of its own day while My
         tasks said Due today). Stamped at its due day's local midnight, so the line's "n days overdue" counts calendar days as the lists do. A task
         due today whose time has gone (or that has none) is "Due today": the due-soon row's words and glyph, riding the channels the overdue
         notice rode at that moment — so nothing new is sent. */
      /* (the to-do consistency round 2026-11-20, K1) `due`: the to-do's own hour, so its line says it as the To-dos list does ("Due Sun 15 Nov ·
         10:00 AM · overdue") — `at` stays its day's midnight (the feed's order, the late clock) */
      if (isOverdue(t.dueAt, now)) { if (dueOn) out.push({ id: `task-${t.id}`, kind: 'task_due', title: t.title, body: where, href, at: startOfDay(t.dueAt), due, readAt: null, channels: channelsOf(rules, 'task_due'), derived: true, fields: { '{task}': t.title } }) }
      else if (due <= now) { if (dueOn) out.push({ id: `task-soon-${t.id}`, kind: 'task_due_soon', title: t.title, body: where, href, at: due, due, readAt: null, channels: channelsOf(rules, 'task_due'), derived: true, fields: { '{task}': t.title, '{when}': 'today' } }) }
      else if (soonOn && due - now <= SOON_MS) { const m = Math.max(1, Math.round((due - now) / 60_000)); out.push({ id: `task-soon-${t.id}`, kind: 'task_due_soon', title: t.title, body: where, href, at: due - SOON_MS, due, readAt: null, channels: channelsOf(rules, 'task_due_soon'), derived: true, fields: { '{task}': t.title, '{when}': `in ${m} ${m === 1 ? 'minute' : 'minutes'}` } }) }
      /* (gaps build, package C — 15) a running project's task, the lead time before its due day — "Due tomorrow" · "Due in 3 days" (the day count is by local midnights, as the row's own) */
      else if (soonOn && pid) {
        const days = daysFromToday(t.dueAt, now)   // (Vicky's pending calls 2026-11-25, R10-7) from the studio's today
        if (days >= 0 && days <= alertDays) out.push({ id: `task-soon-${t.id}`, kind: 'task_due_soon', title: t.title, body: where, href, at: Math.max(due - alertDays * 86_400_000, now - 60_000), due, readAt: null, channels: channelsOf(rules, 'task_due_soon'), derived: true, fields: { '{task}': t.title, '{when}': days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days` } })   // (pending modules S18) `due`: the bell's due line read "Due in 29 min" on a task due days ahead
      }
    }
  }
  /* (Projects round 2) Reminders from the schedule's dates, never from someone opening a page (1.0 raised its at-risk tasks only while the
     Gantt was open, E-285): an unfinished milestone of a running project, three days before its last day and once it has passed — for the
     project's team (its lead's members), or the studio's runners when it has none. Each opens the milestone on the Schedule. */
  const dueOn2 = rules.channels.milestone_due.in_app, lateOn = rules.channels.milestone_late.in_app
  if (dueOn2 || lateOn) {
    const { projectMilestones } = await import('@/lib/db/schema')
    const { dayOf } = await import('@/lib/projects/schedule-model')
    const [ms, live, links] = await Promise.all([
      db.select({ id: projectMilestones.id, projectId: projectMilestones.projectId, title: projectMilestones.title, endDate: projectMilestones.endDate, status: projectMilestones.status })
        .from(projectMilestones).where(and(isNull(projectMilestones.deletedAt), ne(projectMilestones.status, 'done'))),
      db.select({ id: projects.id, leadId: projects.leadId, name: projects.name }).from(projects).where(and(isNull(projects.deletedAt), eq(projects.stage, 'in_progress'), isNull(projects.onHoldAt))),   // (gaps build, package A — M-01) a project on hold has no milestone reminders
      db.select({ leadId: leadAssignees.leadId, memberId: leadAssignees.memberId }).from(leadAssignees),
    ])
    const byProject = new Map(live.map((p) => [p.id, p]))
    const today = studioDayNumber(now)
    for (const m of ms) {
      const p = byProject.get(m.projectId)
      if (!p) continue
      const team = links.filter((x) => x.leadId === p.leadId).map((x) => x.memberId)
      if (!(team.includes(memberId) || (team.length === 0 && runsStudio(role)))) continue
      const end = dayOf(m.endDate), left = end - today
      /* (REG-1072) One day count for the bell and the row (`lateBy`: today − its last day, by local midnights, the way a task due on a day
         counts): a late row comes due at its last day's local midnight, so "Due Sat 3 Oct · 3 days overdue" reads what the row's "3 days
         overdue" does at any hour (17:00 made it a day short until 5 pm); a row still running is due to the end of its last day, so "Ends
         today" is never "late" before midnight. */
      const lastDay = new Date(m.endDate.getFullYear(), m.endDate.getMonth(), m.endDate.getDate())
      const at = left < 0 ? lastDay.getTime() : stampOn(lastDay, 23, 59).getTime()   // (Vicky's fixes 2026-11-26 — one clock) 11:59 PM in Singapore
      const href = `/projects/${p.id}/schedule?open=${m.id}`
      if (left < 0 && lateOn) out.push({ id: `ms-late-${m.id}`, kind: 'milestone_late', title: `Overdue: ${m.title}`, body: p.name, href, at, readAt: null, channels: channelsOf(rules, 'milestone_late'), derived: true, fields: { '{milestone}': m.title } })
      else if (left >= 0 && left <= alertDays && dueOn2) out.push({ id: `ms-due-${m.id}`, kind: 'milestone_due', title: left === 0 ? `Ends today: ${m.title}` : `Ends in ${left} ${left === 1 ? 'day' : 'days'}: ${m.title}`, body: p.name, href, at, readAt: null, channels: channelsOf(rules, 'milestone_due'), derived: true, fields: { '{milestone}': m.title } })
    }
  }
  /* (REG-608, parity Q-06) An On Hold lead whose follow-up date has come round — 1.0's 09:00 revisit ping, derived here. */
  if (rules.channels.hold_due.in_app) {
    const [held, logs, links] = await Promise.all([
      db.select({ id: leads.id, name: leads.name }).from(leads).where(and(isNull(leads.deletedAt), eq(leads.stage, 'On Hold'))),
      db.select({ leadId: stageLogs.leadId, payload: stageLogs.payload, createdAt: stageLogs.createdAt }).from(stageLogs).where(eq(stageLogs.toStage, 'On Hold')),
      db.select({ leadId: leadAssignees.leadId, memberId: leadAssignees.memberId }).from(leadAssignees),
    ])
    for (const l of held) {
      const log = logs.filter((g) => g.leadId === l.id).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
      const p = (log?.payload && typeof log.payload === 'object' ? log.payload : {}) as { followUpAt?: string; reason?: string }
      const at = p.followUpAt ? new Date(p.followUpAt).getTime() : NaN
      if (!Number.isFinite(at) || at > now) continue
      const mine = links.filter((x) => x.leadId === l.id).map((x) => x.memberId)
      if (!(mine.includes(memberId) || (mine.length === 0 && runsLeads(role)))) continue   // (S44O — C6)
      out.push({ id: `hold-${l.id}`, kind: 'hold_due', title: `Hold ended — revisit ${l.name}`, body: `${p.reason ? `${p.reason} · ` : ''}the follow-up was due ${displayDateNear(new Date(at), now)}`,   /* (round 6 2026-11-22) no year while it's this one, as its Due line */ href: `/leads/${l.id}`, at, readAt: null, channels: channelsOf(rules, 'hold_due'), derived: true })
    }
  }
  /* (gaps build, package A — M-01) A project on hold whose resume day has come round — the lead's hold_due, for a project: for its team (its
     lead's members), else the studio's runners; it leaves the feed the moment the project resumes or takes a new date. */
  if (rules.channels.project_hold_due?.in_app) {
    const [held, links] = await Promise.all([
      db.select({ id: projects.id, leadId: projects.leadId, name: projects.name, until: projects.onHoldUntil, reason: projects.onHoldReason }).from(projects)
        .where(and(isNull(projects.deletedAt), ne(projects.stage, 'completed'), sql`${projects.onHoldAt} IS NOT NULL AND ${projects.onHoldUntil} IS NOT NULL`)),
      db.select({ leadId: leadAssignees.leadId, memberId: leadAssignees.memberId }).from(leadAssignees),
    ])
    for (const p of held) {
      const until = p.until ?? Infinity
      if (!Number.isFinite(until) || daysFromToday(until, now) > 0) continue   // (Vicky's fixes 2026-11-26 — one clock) its day hasn't come on the studio's calendar
      const team = links.filter((x) => x.leadId === p.leadId).map((x) => x.memberId)
      if (!(team.includes(memberId) || (team.length === 0 && runsStudio(role)))) continue
      out.push({ id: `project-hold-${p.id}`, kind: 'project_hold_due', title: `Time to resume ${p.name}`, body: `${p.reason ? `${p.reason} · ` : ''}it was to resume ${displayDateNear(new Date(until), now)}`,   /* (round 6 2026-11-22) as its Due line */ href: `/projects/${p.id}`, at: until, readAt: null, channels: channelsOf(rules, 'project_hold_due'), derived: true })
    }
  }
  /* (Projects round 6, F-14) An invoice past its due day and not paid — for the project's team, gone the moment it is paid (or a client's
     proof waits for the confirmer). Derived from the date like a task's, never stored. */
  if (rules.channels.payment_overdue.in_app) {
    const { derivedPaymentRows } = await import('@/lib/projects/payments')
    out.push(...await derivedPaymentRows(memberId, role, rules, now))
  }
  /* (gaps build B, item 5) A stage's invoice ready to send — its milestone done — for the project's team, gone once it is sent or submitted. */
  if (rules.channels.invoice_ready?.in_app) {
    const { derivedReadyRows } = await import('@/lib/projects/payments')
    out.push(...await derivedReadyRows(memberId, role, rules, now))
  }
  /* (gaps build F1 — F1-Q15) A supplier bill three days from its due day, or past it, and not paid — for the studio's Owners and Admins (who pay);
     gone the moment it is paid. Derived from the date, never stored. */
  if (rules.channels.bill_due?.in_app && runsMoney(role)) {   // (parity map, MO-098) and Accounting, who pays them
    const { derivedBillRows } = await import('@/lib/finance/bell')
    out.push(...await derivedBillRows(rules, now))
  }
  /* (parity map, MO-094 · PR-089) A PO's delivery late — for whoever made it and the project's members; gone once it is marked delivered. */
  if (rules.channels.po_delivery_late?.in_app) {
    const { derivedPoLateRows } = await import('@/lib/finance/bell')
    out.push(...await derivedPoLateRows(memberId, role, rules, now))
  }
  /* (gaps build F2 — F2-Q13 · Q15) A push to Xero that failed and waits for Retry — for Owners and Admins; gone once it goes through. */
  if (rules.channels.xero_failed?.in_app && runsMoney(role)) {   // (parity map, FB-114) and Accounting, who runs Xero
    const { derivedXeroRows } = await import('@/lib/finance/xero-server')
    out.push(...await derivedXeroRows(rules))
  }
  return out
}

export const channelsOf = (rules: NotificationRules, kind: keyof NotificationRules['channels']): Channel[] => (Object.entries(rules.channels[kind]) as [Channel, boolean][]).filter(([, on]) => on).map(([c]) => c)

/** The feed for one member: stored rows newest first, the derived follow-ups woven in by time.
    (pending modules S18) A reminder of a kind the member muted for themselves is left out of their feed — and so of its email and WhatsApp
    (`deliverDerived` reads this feed) and of their daily summary; the rows they were sent before muting stay, as what happened. */
export async function fetchFeed(memberId: string, role: string): Promise<{ rows: FeedRow[]; unread: number }> {
  const rules = await fetchNotificationRules()
  const { noticePrefsOf } = await import('@/lib/notifications/prefs-server')
  const [stored, due, prefs] = await Promise.all([
    db.select().from(notifications).where(eq(notifications.memberId, memberId)).orderBy(desc(notifications.createdAt)).limit(60),
    derivedDue(memberId, role, rules),
    noticePrefsOf([memberId]),
  ])
  const muted = prefs.get(memberId)?.muted
  /* (pending modules S18) a row whose email waits for the member's daily summary says so — stored that way when it was raised; a reminder
     derived now follows how their emails come now (its email goes in the summary's Due part, never on its own) */
  const { waitsForSummary } = await import('@/lib/notifications/personal')
  const mode = prefs.get(memberId)?.email ?? 'each'
  const derivedRow = (r: FeedRow): FeedRow => (r.channels.includes('email') && waitsForSummary(mode, r.kind) ? { ...r, channels: r.channels.filter((c) => c !== 'email'), summary: true } : r)
  const storedRow = (n: (typeof stored)[number]): FeedRow => {
    const list = n.channels.split(',').filter(Boolean)
    return { id: n.id, kind: n.kind as FeedRow['kind'], title: n.title, body: n.body, href: n.href, at: n.createdAt.getTime(), readAt: n.readAt?.getTime() ?? null, channels: list.filter((c) => c !== 'summary') as Channel[], derived: false, ...(list.includes('summary') ? { summary: true } : {}) }
  }
  const rows: FeedRow[] = [
    ...stored.map(storedRow),
    ...(muted?.size ? due.filter((r) => !muted.has(r.kind)) : due).map(derivedRow),
  ].sort((a, b) => b.at - a.at)
  await approvalActs(rows, memberId, role)   // (simplify round 2 · P2 §6.7)
  await moreApprovalActs(rows, memberId, role).catch((e: unknown) => { console.error('[bell] the other approvals could not be read —', e instanceof Error ? e.message : e) })   // (Round 19 — ASK-A, SH-04)
  /* (the consistency round 2026-11-25 — REG-6382, A2-02) an approval's words open the Dashboard's Review pane — only where the member's menu opens
     the Dashboard; else its own record, where that opens (`closeMenuDoors` reads it like any row) */
  if (rows.some((r) => r.act)) {
    const { loadMenu } = await import('@/lib/menu/queries')
    const { menuOpens } = await import('@/lib/menu/model')
    await loadMenu()
    if (!menuOpens(role, '/dashboard')) for (const r of rows) if (r.act) r.act = { ...r.act, pane: false }
  }
  await closeUnreachable(rows, new Map(stored.map((n) => [n.id, n.leadId])), memberId).catch((e: unknown) => { console.error('[bell] what a row opens could not be read —', e instanceof Error ? e.message : e) })   // (Cut 9 2026-11-07 — G1) a row never opens a 404; a read that fails leaves the feed as it was
  /* (pending modules S41b-4) an upgrade offer shows only while it is the Owner's live one (on Free, unanswered) — its one way on rides the row;
     a row its record no longer stands behind never shows */
  if (rows.some((r) => r.kind === 'upgrade_offer')) {
    const { liveOffer } = await import('@/lib/credits/nudges')
    const live = await liveOffer(memberId).catch(() => null)
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i]!
      if (r.kind !== 'upgrade_offer') continue
      if (live && r.id === live.id) r.offer = { trigger: live.trigger, primary: live.primary, label: live.label }
      else rows.splice(i, 1)
    }
  }
  /* (UX audit V8) unread = the notices nobody has opened; a follow-up that is due is work, listed apart, and never in the count
     (the consistency round 2026-11-25 — REG-6386) nor a notice about a place the studio's menu keeps from the member — it opens nothing, folded */
  return { rows, unread: rows.filter((r) => r.readAt === null && !r.derived && r.closed !== 'menu').length }
}

/* ── (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`) A bell row never opens a 404 ─────────────────────────────────────────────────────────────
   A member's rows stay as what happened, but what they opened can go out of reach: Who sees leads moved, the member left the lead's team, the record was deleted, or the quote that
   waited on their answer stopped waiting. Such a row says so and opens nothing. A quote still waiting on them keeps its link (it opens to read, lib/quotes/review-reach.ts); a row
   with its answer in it keeps its words (they open the Dashboard's pane); a client's payment waiting on the member Settings names opens that pane too, as their project's Money isn't theirs. */
const RECORD_HREF = /^\/(quotes|contracts|leads|projects|meetings|visualizer|planner)\/([^/?#]+)/
const NOT_A_RECORD = new Set(['insights', 'new'])
const recordOf = (href: string) => { const m = RECORD_HREF.exec(href); return m && m[2] && !NOT_A_RECORD.has(m[2]) ? { kind: m[1]!, id: m[2] } : null }
async function closeUnreachable(rows: FeedRow[], leadOf: Map<string, string | null>, memberId: string): Promise<void> {
  await closeDeletedProjectDoors(rows, leadOf)   // (REG-5453)
  const moved = await closeMenuDoors(rows, memberId)   // (the menu's tabs, REG-5470)
  await closeRecordDoors(rows, leadOf, memberId)
  /* (the to-do doors, 2026-11-23 — REG-6101) a to-do whose To-dos tab the menu closes opens on the To-dos place — once its record is known to be
     theirs to open (the checks above read the record's own address) */
  for (const [r, to] of moved) if (r.href && !r.closed) r.href = to
}
/** (r19 regression 2026-12-03, a bug fix) the acts `moreApprovalActs` gives without asking who reaches the record — a door (`review`) and a bill asked of
    a member (`bill_check`, taken off the team since): their rows are checked like any row, and a closed one loses its act */
const RECHECKED = new Set(['review', 'bill_check'])
async function closeRecordDoors(rows: FeedRow[], leadOf: Map<string, string | null>, memberId: string): Promise<void> {
  /* (r19 regression 2026-12-03, a bug fix) a `review` act (a countersign, a held send …) is only a door to the row's own address — it is checked like any
     row, so a record out of reach closes it instead of opening a 404 (the approval rows' rule, REG-656: an approval bell row never 404s) */
  const aimed = rows.flatMap((r) => { const m = (!r.act || RECHECKED.has(r.act.kind)) && !r.closed && r.href ? recordOf(r.href) : null; return m ? [{ r, ...m }] : [] })
  if (!aimed.length) return
  const { quotes, contracts } = await import('@/lib/db/schema')
  const { viewerOfMember, visibleLeadIds } = await import('@/lib/leads/visibility')
  const { waitsForAnswer } = await import('@/lib/quotes/approval-route')
  const { approvalViewerOf } = await import('@/lib/quotes/approval-route-server')
  const ids = (kind: string) => [...new Set(aimed.filter((a) => a.kind === kind).map((a) => a.id))]
  const none = ['-']
  const [qs, cs, ls, ps] = await Promise.all([
    db.select({ id: quotes.id, leadId: quotes.leadId, status: quotes.status, approverId: quotes.approverId, archivedAt: quotes.archivedAt, deletedAt: quotes.deletedAt }).from(quotes).where(inArray(quotes.id, ids('quotes').length ? ids('quotes') : none)),
    db.select({ id: contracts.id, leadId: contracts.leadId, deletedAt: contracts.deletedAt }).from(contracts).where(inArray(contracts.id, ids('contracts').length ? ids('contracts') : none)),
    db.select({ id: leads.id, deletedAt: leads.deletedAt }).from(leads).where(inArray(leads.id, ids('leads').length ? ids('leads') : none)),
    db.select({ id: projects.id, leadId: projects.leadId, deletedAt: projects.deletedAt }).from(projects).where(inArray(projects.id, ids('projects').length ? ids('projects') : none)),
  ])
  const viewer = await viewerOfMember(memberId)
  const seen = await visibleLeadIds(viewer)
  const sees = (leadId: string | null | undefined) => !seen || !leadId || seen.has(leadId)
  const av = await approvalViewerOf(viewer)
  const { fetchPaymentRules } = await import('@/lib/projects/payments')
  const payRules = await fetchPaymentRules()
  const named = payRules.confirmer === 'member' && payRules.memberId === memberId
  const { seesMoney } = await import('@/lib/projects/policy')
  const dashboardOpens = (await import('@/lib/menu/model')).menuOpens(viewer.role, '/dashboard')   // the menu is in place (`closeMenuDoors` ran first)
  for (const { r, kind, id } of aimed) {
    let closed: FeedRow['closed'] = undefined
    if (kind === 'quotes') { const q = qs.find((x) => x.id === id); closed = !q || q.deletedAt ? 'gone' : sees(q.leadId) || waitsForAnswer(av, q) ? undefined : 'reach' }
    else if (kind === 'contracts') { const c = cs.find((x) => x.id === id); closed = !c || c.deletedAt ? 'gone' : sees(c.leadId) ? undefined : 'reach' }
    else if (kind === 'leads') { const l = ls.find((x) => x.id === id); closed = !l || l.deletedAt ? 'gone' : sees(l.id) ? undefined : 'reach' }
    else if (kind === 'projects') {
      const p = ps.find((x) => x.id === id)
      closed = !p || p.deletedAt ? 'gone' : sees(p.leadId) ? undefined : 'reach'
      if (p && !p.deletedAt && named && r.kind === 'payment_to_confirm') {
        const team = (await db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, p.leadId))).map((x) => x.memberId)
        const open = addressOf(r.href!)?.open
        /* (the consistency round 2026-11-25 — REG-6382) the Dashboard's pane only where the member's menu opens the Dashboard */
        if (open && (closed || !seesMoney(viewer, team)) && dashboardOpens) { r.href = `/dashboard?review=${encodeURIComponent(open)}`; closed = undefined }
      }
    } else closed = sees(leadOf.get(r.id)) ? undefined : 'reach'   // a meeting, a design, a layout: their pages ask the record's lead
    if (closed) { r.closed = closed; r.href = null; if (r.act && RECHECKED.has(r.act.kind)) r.act = undefined }
  }
}

/* (the menu, REG-5462 · its tabs, REG-5470 — Vicky 19 Nov: "a link sent to someone never ends in a refusal") A row whose page the studio's menu
   closes for this member — a place hidden from their role, a lead's or a project's tab — opens nothing and says so, as a row out of reach does.
   (the to-do doors, 2026-11-23 — REG-6101, Vicky: "yes go ahead and build it") …but a to-do's row stays open while the member reaches the to-do
   another way: its record's To-dos tab, else the To-dos place, which opens the same to-do (lib/menu/todo-door-server.ts `doorsOf`) — the rows
   it moves there, returned, take their new address once the record checks have passed. */
async function closeMenuDoors(rows: FeedRow[], memberId: string): Promise<Map<FeedRow, string>> {
  const moved = new Map<FeedRow, string>()
  const open = rows.filter((r) => r.href && !r.closed && (!r.act || r.act.pane === false || RECHECKED.has(r.act.kind)))   // (REG-6382) an approval whose pane is closed opens its record — if that opens
  if (!open.length) return moved
  const { viewerOfMember } = await import('@/lib/leads/visibility')
  const [viewer] = await Promise.all([viewerOfMember(memberId), (await import('@/lib/menu/queries')).loadMenu()])
  const { doorsOf } = await import('@/lib/menu/todo-door-server')
  const doors = await doorsOf(viewer.role, open.map((r) => r.href!))
  /* (the consistency round 2026-11-25 — REG-6386, A2-09) a place the studio's MENU keeps from the role: folded at the bell's foot, in the menu's
     words — "n notices about places Urban Home Design keeps from Designers" — never half the list saying "it's not yours to open now" */
  let note: FeedRow['menuNote'] | null = null
  const noteOf = async (): Promise<NonNullable<FeedRow['menuNote']>> => {
    if (note) return note
    const { menuRoleOf, ROLE_PLURAL } = await import('@/lib/menu/model')
    const { parseStudio, shortStudioName } = await import('@/lib/settings/types')
    const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, 'studio')).limit(1)
    let stored: unknown = null
    try { stored = row ? JSON.parse(row.value) : null } catch { stored = null }
    const r = menuRoleOf(viewer.role)
    note = { studio: shortStudioName(parseStudio(stored).name), who: r === 'Owner' ? 'everyone' : ROLE_PLURAL[r] }
    return note
  }
  for (const r of open) {
    const to = doors.get(r.href!) ?? null
    if (to === null) { r.closed = 'menu'; r.href = null; r.menuNote = await noteOf(); if (r.act && RECHECKED.has(r.act.kind)) r.act = undefined }
    else if (to !== r.href) moved.set(r, to)
  }
  return moved
}

/* (REG-5453, 2026-11-13 — Yash's rule, Vicky's "as per Yash") A row about a project in Deleted projects whose door is not one of the records above
   — Finance's Needs your attention, its Commission or Money out (`/company/finance/…`), the Dashboard — would open a page that lists nothing of a
   project in the trash: it reads deleted ("it was deleted"), as a row on the project's own pages does. A direct project's client record went into
   the trash with it, so any other door of its rows reads deleted too; a Won lead's own places (its tasks, its conversation) still open and keep
   their rule. The row's lead is the one it was stored with (`notifications.lead_id`). */
const ELSEWHERE_DOORS = /^\/(company\/finance|dashboard)(?=[/?#]|$)/
async function closeDeletedProjectDoors(rows: FeedRow[], leadOf: Map<string, string | null>): Promise<void> {
  const doors = rows.filter((r) => !r.act && !r.closed && r.href && !recordOf(r.href) && leadOf.get(r.id))
  if (!doors.length) return
  const leadIds = [...new Set(doors.map((r) => leadOf.get(r.id)!))]
  const trashed = await db.select({ leadId: projects.leadId, leadGone: leads.deletedAt }).from(projects).innerJoin(leads, eq(leads.id, projects.leadId))
    .where(and(inArray(projects.leadId, leadIds), isNotNull(projects.deletedAt)))
  const withLead = new Map(trashed.map((t) => [t.leadId, !!t.leadGone]))
  for (const r of doors) {
    const leadGone = withLead.get(leadOf.get(r.id)!)
    if (leadGone === undefined || !(leadGone || ELSEWHERE_DOORS.test(r.href!))) continue
    r.closed = 'gone'; r.href = null
  }
}

/* ── (simplify round 2 · P2 §6.7) The bell's approval rows act in the row ─────────────────────────────────────────────────────────── */

/** The approvals the bell answers in place, by the address each was stored with (the actions' own `href`s). */
const ASK_KINDS = new Set<string>(['update_review', 'po_review', 'expense_review', 'invoice_review', 'schedule_ask', 'handover_review'])
const addressOf = (href: string) => { try { const u = new URL(href, 'http://bell'); return { path: u.pathname.split('/').filter(Boolean), open: u.searchParams.get('open'), share: u.searchParams.get('share') === '1' } } catch { return null } }
const moneyDoor = (projectId: string, id: string) => `/projects/${projectId}/money?open=${encodeURIComponent(id)}&do=approve`

/**
 * Each stored approval row this member may answer, whose record STILL waits, gets its `act` (lib/notifications/model.ts `FeedAct`): the record's
 * id and the words its Send back dialog names. Who may answer is the record's own rule — Owners and Admins for every kind; an update also its
 * named reviewers (Settings › Projects) — and the action checks it again when pressed. A row answered elsewhere, or one this member may not
 * answer, gets none and stays a link to the record. One read per kind, whatever the feed's length.
 */
async function approvalActs(rows: FeedRow[], memberId: string, role: string): Promise<void> {
  const asks = rows.map((r) => ({ r, a: !r.derived && ASK_KINDS.has(r.kind) && r.href ? addressOf(r.href) : null })).filter((x): x is { r: FeedRow; a: NonNullable<ReturnType<typeof addressOf>> } => !!x.a)
  if (!asks.length) return
  const runs = runsStudio(role)
  const { fetchUpdateReviewers } = await import('@/lib/projects/updates')
  const reviews = runs || (await fetchUpdateReviewers()).includes(memberId)
  if (!runs && !reviews) return
  const { expenses, projectInvoices, projectMilestoneExtensions, projectMilestones, projectShareRequests, projectUpdates, purchaseOrders } = await import('@/lib/db/schema')
  const { parsePending, pendingWaits } = await import('@/lib/projects/updates-model')
  const { dayOf } = await import('@/lib/projects/schedule-model')
  const ids = (kind: string, test?: (a: (typeof asks)[number]['a']) => boolean) => [...new Set(asks.filter((x) => x.r.kind === kind && (!test || test(x.a))).map((x) => x.a.open).filter((v): v is string => !!v))]
  const pidOf = (a: (typeof asks)[number]['a']) => (a.path[0] === 'projects' ? a.path[1] ?? null : null)
  const none = ['-']
  const [ups, invs, pos, exps, mss, shareProjects] = [ids('update_review'), ids('invoice_review'), ids('po_review'), ids('expense_review'), ids('schedule_ask'), [...new Set(asks.filter((x) => x.r.kind === 'schedule_ask' && x.a.share).map((x) => pidOf(x.a)).filter((v): v is string => !!v))]]
  const [updateRows, invoiceRows, poRows, expenseRows, milestoneRows, extensionRows, shareRows] = await Promise.all([
    reviews ? db.select({ id: projectUpdates.id, projectId: projectUpdates.projectId, title: projectUpdates.title, status: projectUpdates.status, pending: projectUpdates.pending, submittedBy: projectUpdates.submittedBy, authorId: projectUpdates.authorId, deletedAt: projectUpdates.deletedAt }).from(projectUpdates).where(inArray(projectUpdates.id, ups.length ? ups : none)) : [],
    runs ? db.select({ id: projectInvoices.id, projectId: projectInvoices.projectId, stageName: projectInvoices.stageName, status: projectInvoices.status, submittedAt: projectInvoices.submittedAt, submittedBy: projectInvoices.submittedBy }).from(projectInvoices).where(inArray(projectInvoices.id, invs.length ? invs : none)) : [],
    runs ? db.select({ id: purchaseOrders.id, projectId: purchaseOrders.projectId, number: purchaseOrders.number, status: purchaseOrders.status, submittedAt: purchaseOrders.submittedAt, submittedBy: purchaseOrders.submittedBy, createdBy: purchaseOrders.createdBy, deletedAt: purchaseOrders.deletedAt }).from(purchaseOrders).where(inArray(purchaseOrders.id, pos.length ? pos : none)) : [],
    runs ? db.select({ id: expenses.id, projectId: expenses.projectId, description: expenses.description, status: expenses.status, createdBy: expenses.createdBy, deletedAt: expenses.deletedAt }).from(expenses).where(inArray(expenses.id, exps.length ? exps : none)) : [],
    runs ? db.select({ id: projectMilestones.id, projectId: projectMilestones.projectId, title: projectMilestones.title, status: projectMilestones.status, endDate: projectMilestones.endDate, doneAskedAt: projectMilestones.doneAskedAt, doneAskedBy: projectMilestones.doneAskedBy, deletedAt: projectMilestones.deletedAt }).from(projectMilestones).where(inArray(projectMilestones.id, mss.length ? mss : none)) : [],
    runs ? db.select({ id: projectMilestoneExtensions.id, milestoneId: projectMilestoneExtensions.milestoneId, requestedBy: projectMilestoneExtensions.requestedBy }).from(projectMilestoneExtensions).where(and(inArray(projectMilestoneExtensions.milestoneId, mss.length ? mss : none), eq(projectMilestoneExtensions.status, 'pending'))) : [],
    runs ? db.select({ id: projectShareRequests.id, projectId: projectShareRequests.projectId, milestoneIds: projectShareRequests.milestoneIds, note: projectShareRequests.note, requestedBy: projectShareRequests.requestedBy }).from(projectShareRequests).where(and(inArray(projectShareRequests.projectId, shareProjects.length ? shareProjects : none), eq(projectShareRequests.status, 'pending'))) : [],
  ])
  /* the projects behind them (a live one only — a completed or deleted project answers nothing) and their clients' first names */
  const pids = [...new Set([...asks.map((x) => pidOf(x.a)), ...updateRows.map((u) => u.projectId), ...invoiceRows.map((i) => i.projectId), ...poRows.map((p) => p.projectId), ...expenseRows.map((e) => e.projectId), ...milestoneRows.map((m) => m.projectId)].filter((v): v is string => !!v))]
  const projectRows = pids.length ? await db.select({ id: projects.id, name: projects.name, stage: projects.stage, deletedAt: projects.deletedAt, handoverRequestedAt: projects.handoverRequestedAt, handoverRequestedBy: projects.handoverRequestedBy, client: leads.name })
    .from(projects).innerJoin(leads, eq(leads.id, projects.leadId)).where(inArray(projects.id, pids)) : []
  const project = new Map(projectRows.filter((p) => !p.deletedAt).map((p) => [p.id, p]))
  const live = (id: string | null) => { const p = id ? project.get(id) : undefined; return p && p.stage !== 'completed' ? p : null }
  const client = (id: string | null) => { const p = id ? project.get(id) : undefined; return p ? (titleCaseName(p.client).split(/\s+/)[0] ?? null) : null }
  const team = await db.select({ id: members.id, name: members.name }).from(members)
  const nameOf = (id: string | null | undefined) => (id ? team.find((m) => m.id === id)?.name ?? null : null)

  for (const { r, a } of asks) {
    let act: FeedAct | null = null
    if (r.kind === 'update_review' && a.open) {
      const u = updateRows.find((x) => x.id === a.open)
      const held = u ? parsePending(u.pending) : null
      if (u && !u.deletedAt && live(u.projectId) && (u.status === 'in_review' || (u.status === 'published' && pendingWaits(held)))) {
        act = { kind: 'update', id: u.id, projectId: u.projectId, title: held && u.status === 'published' ? held.title : u.title, by: nameOf(held && u.status === 'published' ? held.by : u.submittedBy ?? u.authorId), client: client(u.projectId) }
      }
    } else if (r.kind === 'invoice_review' && a.open) {
      const i = invoiceRows.find((x) => x.id === a.open)
      if (i && i.status === 'draft' && i.submittedAt && live(i.projectId)) act = { kind: 'invoice', id: i.id, projectId: i.projectId, door: moneyDoor(i.projectId, i.id), title: i.stageName, by: nameOf(i.submittedBy), client: client(i.projectId) }
    } else if (r.kind === 'po_review' && a.open) {
      const o = poRows.find((x) => x.id === a.open)
      if (o && !o.deletedAt && o.status === 'draft' && o.submittedAt && live(o.projectId)) act = { kind: 'po', id: o.id, projectId: o.projectId, door: moneyDoor(o.projectId, o.id), title: o.number, by: nameOf(o.submittedBy ?? o.createdBy), client: client(o.projectId) }
    } else if (r.kind === 'expense_review' && a.open) {
      const e = expenseRows.find((x) => x.id === a.open)
      if (e && !e.deletedAt && e.status === 'pending' && (e.projectId === null || live(e.projectId))) act = { kind: 'expense', id: e.id, projectId: e.projectId, title: e.description, by: nameOf(e.createdBy), client: client(e.projectId) }
    } else if (r.kind === 'schedule_ask' && a.share) {
      const pid = pidOf(a)
      const w = shareRows.find((x) => x.projectId === pid)
      if (w && pid && live(pid)) act = { kind: 'share', id: w.id, projectId: pid, title: live(pid)!.name, by: nameOf(w.requestedBy), client: client(pid), only: Array.isArray(w.milestoneIds) ? (w.milestoneIds as unknown[]).filter((x): x is string => typeof x === 'string') : [], note: w.note }
    } else if (r.kind === 'schedule_ask' && a.open) {
      const m = milestoneRows.find((x) => x.id === a.open)
      if (m && !m.deletedAt && live(m.projectId)) {
        const more = extensionRows.find((x) => x.milestoneId === m.id)
        /* the row's own words tell its ask apart (schedule-actions' `tellRunners`): "… done — approve it?" or "… more on …" */
        const doneAsk = / done — approve it\?$/.test(r.title)
        if (doneAsk && m.doneAskedAt && m.status !== 'done') act = { kind: 'done', id: m.id, projectId: m.projectId, title: m.title, by: nameOf(m.doneAskedBy), client: client(m.projectId) }
        else if (!doneAsk && more) act = { kind: 'more_time', id: more.id, projectId: m.projectId, title: m.title, by: nameOf(more.requestedBy), client: client(m.projectId), end: dayOf(m.endDate) }
      }
    } else if (r.kind === 'handover_review') {
      const pid = pidOf(a)
      const p = live(pid)
      if (pid && p && a.path.length === 2 && p.stage === 'in_progress' && p.handoverRequestedAt) act = { kind: 'handover', id: pid, projectId: pid, title: p.name, by: nameOf(p.handoverRequestedBy), client: client(pid) }
    }
    if (act) r.act = act
  }
}

/**
 * (Round 19 — the whole-app audit 2026-12-03, ASK-A · SH-04; REG-8191) **The other approvals answer in their row too.** The Dashboard answered a quote
 * waiting on its approver, a supplier bill, a Price book proposal, a payment-schedule ask and a client's payment to confirm; the bell only linked them
 * (and a commission ask, a bill someone asked this member to check). Each stored row of those kinds whose record STILL waits on this member gets its
 * `act` — the record's id and the words its Send back names; an approval whose answer is a screen of its own (a countersign, an AI credits ask, a held
 * send, a request to add a member) gets a `review` act whose verb is its door. One read per kind; who may answer is the record's own rule, asked
 * again by the action when pressed.
 */
const MORE_KINDS = new Set<string>(['quote_approval', 'bill_review', 'price_book_proposed', 'commission_asked', 'payment_change_asked', 'payment_to_confirm', 'bill_check', 'credit_request', 'countersign_due', 'send_held', 'invite_requested'])
const DOOR_LABEL: Record<string, string> = { countersign_due: 'Countersign', credit_request: 'Review', send_held: 'Review', invite_requested: 'Review' }
async function moreApprovalActs(rows: FeedRow[], memberId: string, role: string): Promise<void> {
  const mine = rows.filter((r) => !r.derived && !r.act && !r.offer && r.href && MORE_KINDS.has(r.kind))
  if (!mine.length) return
  const runs = runsStudio(role)
  const none = ['-']
  const parsed = new Map(mine.map((r) => [r.id, addressOf(r.href!)]))
  const idsOf = (kind: string, pick: (a: NonNullable<ReturnType<typeof addressOf>>) => string | null | undefined) => [...new Set(mine.filter((r) => r.kind === kind).map((r) => { const a = parsed.get(r.id); return a ? pick(a) ?? null : null }).filter((v): v is string => !!v))]
  const open = (a: NonNullable<ReturnType<typeof addressOf>>) => a.open
  const quoteOf = (a: NonNullable<ReturnType<typeof addressOf>>) => (a.path[0] === 'quotes' ? a.path[1] : null)
  const { supplierBills, priceBookItems, commissionRequests, quotePaymentChanges, projectPayments, quotes } = await import('@/lib/db/schema')
  const team = await db.select({ id: members.id, name: members.name }).from(members)
  const nameOf = (id: string | null | undefined) => (id ? team.find((m) => m.id === id)?.name ?? null : null)
  const [{ fetchViewer }, { fetchQuoteApproval }, { waitingOn, approvalViewerOf }] = await Promise.all([
    import('@/lib/leads/visibility'), import('@/lib/settings/queries'), import('@/lib/quotes/approval-route-server'),
  ])
  const viewer = await fetchViewer()
  const waitsOn = (await fetchQuoteApproval()) === 'required' ? waitingOn(await approvalViewerOf(viewer)) : null
  const quoteIds = idsOf('quote_approval', quoteOf), askQuoteIds = idsOf('payment_change_asked', quoteOf)
  const [quoteRows, billRows, itemRows, askRows, payRows, checkRows, commissionRows] = await Promise.all([
    waitsOn && quoteIds.length ? db.select({ id: quotes.id, number: quotes.number, submittedBy: quotes.submittedBy, leadName: leads.name }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId))
      .where(and(waitsOn, eq(quotes.kind, 'quote'), isNull(quotes.archivedAt), isNull(quotes.deletedAt), isNull(leads.deletedAt), inArray(quotes.id, quoteIds))) : [],
    runs ? db.select({ id: supplierBills.id, reference: supplierBills.reference, createdBy: supplierBills.createdBy, why: supplierBills.approvalWhy, approvedAt: supplierBills.approvedAt, deletedAt: supplierBills.deletedAt }).from(supplierBills).where(inArray(supplierBills.id, idsOf('bill_review', open).length ? idsOf('bill_review', open) : none)) : [],
    runs ? db.select({ id: priceBookItems.id, name: priceBookItems.name, createdBy: priceBookItems.createdBy, status: priceBookItems.status, deletedAt: priceBookItems.deletedAt }).from(priceBookItems).where(inArray(priceBookItems.id, idsOf('price_book_proposed', open).length ? idsOf('price_book_proposed', open) : none)) : [],
    runs && askQuoteIds.length ? db.select({ id: quotePaymentChanges.id, quoteId: quotePaymentChanges.quoteId, byId: quotePaymentChanges.byId, number: quotes.number }).from(quotePaymentChanges).innerJoin(quotes, eq(quotes.id, quotePaymentChanges.quoteId))
      .where(and(inArray(quotePaymentChanges.quoteId, askQuoteIds), eq(quotePaymentChanges.kind, 'ask'), eq(quotePaymentChanges.status, 'pending'))) : [],
    runs ? db.select({ id: projectPayments.id, projectId: projectPayments.projectId, status: projectPayments.status, amountMinor: projectPayments.amountMinor }).from(projectPayments).where(inArray(projectPayments.id, idsOf('payment_to_confirm', open).length ? idsOf('payment_to_confirm', open) : none)) : [],
    db.select({ id: supplierBills.id, reference: supplierBills.reference, checkState: supplierBills.checkState, checkOf: supplierBills.checkOf, askedBy: supplierBills.checkAskedBy, deletedAt: supplierBills.deletedAt }).from(supplierBills).where(inArray(supplierBills.id, idsOf('bill_check', open).length ? idsOf('bill_check', open) : none)),
    runs ? db.select({ id: commissionRequests.id, projectId: commissionRequests.projectId, memberId: commissionRequests.memberId, status: commissionRequests.status }).from(commissionRequests).where(inArray(commissionRequests.id, idsOf('commission_asked', open).length ? idsOf('commission_asked', open) : none)) : [],
  ])
  let runsBook = false
  if (itemRows.length) runsBook = (await import('@/lib/company/price-book-rules')).runsBook(viewer)
  for (const r of mine) {
    const a = parsed.get(r.id)
    if (!a) continue
    let act: FeedAct | null = null
    if (r.kind === 'quote_approval') {
      const q = quoteRows.find((x) => x.id === quoteOf(a))
      if (q) act = { kind: 'quote', id: q.id, projectId: null, title: q.number, by: nameOf(q.submittedBy), client: q.leadName ? (titleCaseName(q.leadName).split(/\s+/)[0] ?? null) : null }
    } else if (r.kind === 'bill_review') {
      const b = billRows.find((x) => x.id === a.open)
      if (b && !b.deletedAt && b.why && !b.approvedAt) act = { kind: 'bill', id: b.id, projectId: null, title: b.reference, by: nameOf(b.createdBy), client: null }
    } else if (r.kind === 'price_book_proposed') {
      const i = itemRows.find((x) => x.id === a.open)
      if (i && runsBook && !i.deletedAt && i.status === 'proposed') act = { kind: 'price_book', id: i.id, projectId: null, title: i.name, by: nameOf(i.createdBy), client: null }
    } else if (r.kind === 'payment_change_asked') {
      const c = askRows.find((x) => x.quoteId === quoteOf(a))
      if (c) act = { kind: 'payment_ask', id: c.id, projectId: null, title: c.number, by: nameOf(c.byId), client: null }
    } else if (r.kind === 'payment_to_confirm') {
      const p = payRows.find((x) => x.id === a.open)
      if (p && p.status === 'to_confirm') act = { kind: 'payment', id: p.id, projectId: p.projectId, title: r.title, by: null, client: null }
    } else if (r.kind === 'bill_check') {
      const b = checkRows.find((x) => x.id === a.open)
      if (b && !b.deletedAt && b.checkState === 'asked' && b.checkOf === memberId) act = { kind: 'bill_check', id: b.id, projectId: null, title: b.reference, by: nameOf(b.askedBy), client: null }
    } else if (r.kind === 'commission_asked') {
      const c = commissionRows.find((x) => x.id === a.open)
      if (c && c.status === 'open') act = { kind: 'commission', id: c.id, projectId: c.projectId, title: r.title, by: nameOf(c.memberId), client: null }
    } else if (DOOR_LABEL[r.kind] && r.readAt === null && !r.closed) {
      act = { kind: 'review', id: r.id, projectId: null, door: r.href!, doorLabel: DOOR_LABEL[r.kind]!, title: r.title, by: null, client: null }
    }
    if (act) r.act = act
  }
}

/** The rail's badge (UX audit V8): the signed-in member's unread notices — not the follow-ups due, which the bell lists apart (and the Tasks
    item already counts), so Mark all as read clears it. One count, no derivation. */
export async function unreadCount(): Promise<number> {
  const [me] = await db.select({ id: members.id }).from(members).where(eq(members.id, await sessionMemberId())).limit(1)
  if (!me) return 0
  const [row] = await db.select({ n: sql<number>`count(*)` }).from(notifications).where(and(eq(notifications.memberId, me.id), isNull(notifications.readAt)))
  return Number(row?.n ?? 0)
}

/** Members of a lead (its assignees), for the events addressed to "the lead's members". */
export async function leadMemberIds(leadId: string): Promise<string[]> {
  const rows = await db.select({ memberId: leadAssignees.memberId }).from(leadAssignees).where(eq(leadAssignees.leadId, leadId))
  return rows.map((r) => r.memberId)
}
/** (D2, verify round 1) Who hears a client's answer on shared renders (render_feedback) and gets their call back: the lead's members and
    whoever shared the link — the page names the sharer ("Dane will call you back"), so the sharer hears it too; once each. A link with no
    lead and a sharer who has left falls back to the studio's Owners and Admins. */
export async function renderFeedbackIds(link: { leadId: string | null; createdBy: string | null }): Promise<string[]> {
  const leadIds = link.leadId ? await leadMemberIds(link.leadId) : []
  const sharer = link.createdBy ? (await db.select({ id: members.id }).from(members).where(and(eq(members.id, link.createdBy), eq(members.isActive, true))))[0]?.id ?? null : null
  const to = [...new Set([...leadIds, ...(sharer ? [sharer] : [])])]
  return to.length ? to : studioRunnerIds()
}
export async function studioRunnerIds(): Promise<string[]> {
  const rows = await db.select({ id: members.id }).from(members).where(and(inArray(members.role, ['Owner', 'Admin']), eq(members.isActive, true)))   // (REG-646)
  return rows.map((r) => r.id)
}
/** (S44O — call C6) Who hears a lead come in — the members who hand leads out: Owners, Admins and Marketing (lib/settings/roles.ts `runsLeads`). */
export async function leadDeskIds(): Promise<string[]> {
  const rows = await db.select({ id: members.id }).from(members).where(and(inArray(members.role, ['Owner', 'Admin', 'Marketing']), eq(members.isActive, true)))
  return rows.map((r) => r.id)
}
/** (parity map, MI-007 · FB-114) Who runs the studio's money — Owners, Admins and Accounting: told that an invoice went out, that one is still
    unpaid after its third reminder. Approvals stay `studioRunnerIds` (Accounting approves nothing). */
export async function moneyRunnerIds(): Promise<string[]> {
  const rows = await db.select({ id: members.id }).from(members).where(and(inArray(members.role, ['Owner', 'Admin', 'Accounting']), eq(members.isActive, true)))
  return rows.map((r) => r.id)
}
/** (parity map, MI-007 · FR-040 — 1.0's verify) The studio's Accounting members: told of every client payment to confirm, beside its confirmers. */
export async function bookkeeperIds(): Promise<string[]> {
  const rows = await db.select({ id: members.id }).from(members).where(and(eq(members.role, 'Accounting'), eq(members.isActive, true)))
  return rows.map((r) => r.id)
}
