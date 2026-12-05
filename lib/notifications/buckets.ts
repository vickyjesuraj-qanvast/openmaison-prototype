import type { EventKey, FeedRow } from './model'
import { EVENT_AREAS, type AreaKey } from './areas'

/**
 * (Round 19 — the whole-app audit 2026-12-03, ASK-A · SH-02; REG-8190…) **The bell's chips.** One rail of buckets under the panel's head:
 * All · Waiting on you · Due · Mentions & messages · Leads · Projects · Money. Each row sits in at most ONE specific bucket (and always in All):
 * what waits on the reader first, then what is due, then a person's words, then its area — so a chip's count is what its list shows and no row
 * is counted twice. Pure and client-safe; the panel (components/shell/notifications-panel.tsx) draws them, the probe reads them.
 *
 * *(invented copy: the chips' names — the audit's SH-proposal move 1 — and the empty lines below)*
 */
export type BellChip = 'all' | 'waiting' | 'due' | 'mentions' | 'leads' | 'projects' | 'money'
export const BELL_CHIPS: readonly { key: BellChip; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'waiting', label: 'Waiting on you' },
  { key: 'due', label: 'Due' },
  { key: 'mentions', label: 'Mentions & messages' },
  { key: 'leads', label: 'Leads' },
  { key: 'projects', label: 'Projects' },
  { key: 'money', label: 'Money' },
]

/** Every notice that asks the reader to decide — answered in its row where the record allows it, else through its one door. */
export const WAITING_KINDS: ReadonlySet<EventKey> = new Set<EventKey>([
  'quote_approval', 'update_review', 'po_review', 'expense_review', 'bill_review', 'invoice_review', 'schedule_ask', 'handover_review',
  'payment_change_asked', 'price_book_proposed', 'commission_asked', 'credit_request', 'countersign_due', 'send_held', 'bill_check',
  'payment_to_confirm', 'invite_requested',
])
/** The approvals whose answer is a screen of their own (a countersign, an AI credits ask, a held send, a request to add a member): in Waiting on
    you while unread, their verb the door. */
export const DOOR_WAITING: ReadonlySet<EventKey> = new Set<EventKey>(['countersign_due', 'credit_request', 'send_held', 'invite_requested'])
/** The reminders derived from a date — a task, a hold, a milestone, a bill, a payment, a delivery, a lead nobody touched. */
export const DUE_KINDS: ReadonlySet<EventKey> = new Set<EventKey>([
  'task_due_soon', 'task_due', 'hold_due', 'project_hold_due', 'untouched', 'milestone_due', 'milestone_late', 'bill_due', 'payment_overdue', 'po_delivery_late',
])
/** A person's own words to the member. */
export const MENTION_KINDS: ReadonlySet<EventKey> = new Set<EventKey>(['task_comment', 'file_comment', 'team_message', 'member_message', 'chat_message', 'ticket_client'])

const AREA_CHIP: Partial<Record<AreaKey, BellChip>> = {
  leads: 'leads', quotes: 'leads',
  projects: 'projects', issues: 'projects',
  'client-payments': 'money', costs: 'money', commission: 'money', credits: 'money',
}
const chipOfArea = (() => {
  const m = new Map<EventKey, BellChip>()
  for (const a of EVENT_AREAS) { const c = AREA_CHIP[a.key]; if (c) for (const e of a.events) m.set(e.key, c) }
  return m
})()

/** A row waits on the reader when it carries its answer (`act`), or is one of the door-only asks they haven't opened. */
export const waitsOnYou = (r: Pick<FeedRow, 'kind' | 'act' | 'readAt' | 'derived' | 'closed'>): boolean =>
  !r.derived && !r.closed && (!!r.act || (DOOR_WAITING.has(r.kind) && r.readAt === null))

/** The one specific bucket a row belongs to (it is in All as well), or null. */
export function chipOf(r: Pick<FeedRow, 'kind' | 'act' | 'readAt' | 'derived' | 'closed'>): Exclude<BellChip, 'all'> | null {
  if (waitsOnYou(r)) return 'waiting'
  if (r.derived || DUE_KINDS.has(r.kind)) return 'due'
  if (MENTION_KINDS.has(r.kind)) return 'mentions'
  const c = chipOfArea.get(r.kind)
  return c && c !== 'all' ? (c as Exclude<BellChip, 'all'>) : null
}

/**
 * (Dane's review 2026-12-04 — the bell in two tabs, for Vicky's approval) **Needs attention · Updates.** The bell's list is two tabs, no All: what asks
 * the reader for something, and what only tells them. Needs attention holds, under three heads: what waits on them (`waitsOnYou`, the approvals —
 * until answered), what is due (a derived reminder until done; a stored due notice while unread), and **your move** — the notices below while unread:
 * something given to the reader, a client or teammate waiting for an answer, a client's no or ask for a change, work sent back, money to chase, a
 * send or a sync that broke. Opened, a your-move notice is told, and joins Updates. Updates heads its rows by the old chips' areas: Messages · Leads ·
 * Projects · Money · Other. Every row sits in exactly one place. *(invented copy: the tabs', heads' and empty lines' words)*
 */
export const MOVE_KINDS: ReadonlySet<EventKey> = new Set<EventKey>([
  'new_lead', 'assigned', 'task_assigned', 'hangout_meeting_assigned', 'ticket_assigned',
  'ticket_raised', 'ticket_client', 'ticket_escalated', 'chat_message', 'member_message',
  'quote_changes', 'quote_change_asked', 'stage_changes', 'choice_declined', 'variation_declined',
  'update_sent_back', 'handover_sent_back', 'invoice_sent_back', 'po_sent_back',
  'invoice_ready', 'payment_not_received', 'invoice_reminded',
  'message_failed', 'xero_failed', 'payment_failed', 'credits_out',
])
export type BellTab = 'attention' | 'updates'
export type AttentionGroup = 'waiting' | 'due' | 'move'
export type UpdateGroup = 'mentions' | 'leads' | 'projects' | 'money' | 'other'
export const BELL_TABS: readonly { key: BellTab; label: string }[] = [
  { key: 'attention', label: 'Needs attention' },
  { key: 'updates', label: 'Updates' },
]
export const ATTENTION_GROUPS: readonly { key: AttentionGroup; label: string }[] = [
  { key: 'waiting', label: 'Approvals' },
  { key: 'due', label: 'Due' },
  { key: 'move', label: 'Your move' },
]
export const UPDATE_GROUPS: readonly { key: UpdateGroup; label: string }[] = [
  { key: 'mentions', label: 'Messages' },
  { key: 'leads', label: 'Leads' },
  { key: 'projects', label: 'Projects' },
  { key: 'money', label: 'Money' },
  { key: 'other', label: 'Other' },
]
/** Where a row sits in Needs attention, or null when it is an update. */
export function attentionOf(r: Pick<FeedRow, 'kind' | 'act' | 'readAt' | 'derived' | 'closed'>): AttentionGroup | null {
  if (waitsOnYou(r)) return 'waiting'
  if (r.derived) return 'due'
  if (r.readAt !== null || r.closed) return null
  if (DUE_KINDS.has(r.kind)) return 'due'
  if (MOVE_KINDS.has(r.kind)) return 'move'
  return null
}
/** An update's head: a person's words, else its area's. */
export const updateGroupOf = (kind: EventKey): UpdateGroup => {
  if (MENTION_KINDS.has(kind)) return 'mentions'
  const c = chipOfArea.get(kind)
  return c === 'leads' || c === 'projects' || c === 'money' ? c : 'other'
}
/** An empty tab says one line and what lands there *(invented copy)*. */
export const EMPTY_TAB: Record<BellTab, string> = {
  attention: 'Nothing needs you — approvals, what’s due and work for you land here',
  updates: 'Nothing new — what happens on your leads, projects and money lands here',
}

/**
 * **One order everywhere** (ASK-C): what holds up a client first (quotes, variation orders, payment asks and a client's payment, countersigns, a site
 * update), then money going out (purchase orders, bills, expenses, a commission ask), then the studio's own house (templates, the Price book, a time
 * ask, a handover, the plan). The bell's Waiting-on-you band and the Dashboard's Approvals read the same bands; inside one, the oldest first.
 */
export const APPROVAL_BAND: Record<string, 1 | 2 | 3> = {
  quote_approval: 1, payment_change_asked: 1, countersign_due: 1, invoice_review: 1, update_review: 1, payment_to_confirm: 1,
  po_review: 2, bill_review: 2, bill_check: 2, expense_review: 2, commission_asked: 2,
  price_book_proposed: 3, schedule_ask: 3, handover_review: 3, credit_request: 3, send_held: 3, invite_requested: 3,
}
export const bandOfKind = (kind: string): 1 | 2 | 3 => APPROVAL_BAND[kind] ?? 3

/** The Waiting-on-you rows in the one order. */
export function inApprovalOrder<T extends Pick<FeedRow, 'kind' | 'at'>>(rows: T[]): T[] {
  return rows.map((r, i) => ({ r, i })).sort((a, b) => bandOfKind(a.r.kind) - bandOfKind(b.r.kind) || a.r.at - b.r.at || a.i - b.i).map(({ r }) => r)
}

/** An empty chip says one line and where things come from *(invented copy)*. */
export const EMPTY_CHIP: Record<Exclude<BellChip, 'all'>, string> = {
  waiting: 'Nothing waits on you — approvals and asks land here',
  due: 'Nothing due — reminders for your to-dos and holds land here',
  mentions: 'No new mentions — comments and messages land here',
  leads: 'Nothing new on leads and quotes',
  projects: 'Nothing new on projects and issues',
  money: 'Nothing new on money',
}
