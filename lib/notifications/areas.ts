import { EVENTS, IN_APP_ONLY, type EventDef, type EventKey } from './model'
import { knobOf, wordsFor } from '@/lib/menu/model'   // (the consistency round 2026-11-25 — REG-6387) the studio's word for the to-dos' place

/**
 * (REG-4874, his call 2 on c02-pages — the pending calls build 2026-11-03) **Settings › Studio notifications folds by area.** The 105 events
 * gather under the eleven areas a studio thinks in, each with its count ("Leads · 11 events"); Message wording folds by the same areas
 * ("Projects · 46 messages, WhatsApp and email"). Every event, switch and message stays on the page, one press away — nothing moves to a
 * drawer. The first area opens, and so does an area holding a change (a channel off the house defaults, a message off the house draft).
 * An event no list names yet falls into Studio, so a new event can never leave the page. *(invented copy: the eleven area names, the counts'
 * words, "The words of these messages", "Open all" · "Close all")*
 * (Studio notifications as 1.0 has it, 2026-11-30 — REG-7443…, Vicky: "build what is required and what's there in 1.0") The areas are the
 * page's rows now, 1.0's categories: each row switches In app · Email · WhatsApp for every event in it, and its Edit wording lists them. The
 * reminders are a row of their own, first — a to-do coming due or overdue, an On hold date come round — so a studio can keep email and
 * WhatsApp for them alone (OpenMaison's standard, `DEFAULT_RULES`); they left Leads, To-dos and files and Projects.
 */
export type AreaKey = 'reminders' | 'leads' | 'quotes' | 'tasks' | 'price-book' | 'credits' | 'projects' | 'client-payments' | 'costs' | 'commission' | 'issues' | 'studio'
export type EventArea = { key: AreaKey; label: string; /** (REG-7453) what is in it, one line */ help: string; events: EventDef[] }

/* (REG-7453 · 7454, 2026-11-30) each area says what is in it — one line under its name, so a switch shows what it sends before it is pressed
   (said through `inStudioWords`: "task" is the studio's word) — and the rows follow the studio's journey: the reminders, a lead to its quote, the
   project and its money, then the ones met less often. (REG-6387, A2-23) "To-dos and files" was "Tasks and files" (Call it…). *(invented copy:
   the twelve lines)* */
const AREA_EVENTS: { key: AreaKey; label: string; help: string; events: EventKey[] }[] = [
  { key: 'reminders', label: 'Reminders', help: 'A task coming due or overdue, and an On hold date', events: ['task_due_soon', 'task_due', 'hold_due', 'project_hold_due'] },
  { key: 'leads', label: 'Leads', help: 'New and untouched leads, assignments, stage moves, a client’s answers', events: ['new_lead', 'assigned', 'untouched', 'stage_changed', 'question_answered', 'meeting_answered', 'hangout_registered', 'hangout_meeting_assigned', 'render_feedback', 'layout_viewed'] },
  { key: 'quotes', label: 'Quotes and contracts', help: 'Approvals, a client’s confirmation or change, signing', events: ['quote_approval', 'quote_approved', 'quote_changes', 'quote_confirmed', 'quote_change_asked', 'contract_sent', 'quote_signed', 'payment_change_asked', 'payment_change_answered', 'grade_chosen', 'countersign_due'] },
  { key: 'projects', label: 'Projects', help: 'Updates, milestones, a client’s choices, the schedule, handover', events: ['project_created', 'update_review', 'update_approved', 'update_sent_back', 'update_published', 'portal_opened', 'milestone_due', 'milestone_late', 'choice_made', 'choice_declined', 'stage_confirmed', 'stage_changes', 'schedule_ask', 'schedule_answer', 'schedule_shared', 'floor_plan_client', 'floor_plan_confirmed', 'handover_review', 'handover_approved', 'handover_sent_back', 'project_completed', 'project_reopened'] },
  { key: 'client-payments', label: 'Client payments', help: 'Invoices, a client’s payments, variation orders', events: ['invoice_review', 'invoice_sent_back', 'invoice_approved', 'invoice_ready', 'invoice_sent', 'invoice_reminded', 'payment_to_confirm', 'payment_confirmed', 'payment_not_received', 'payment_reversed', 'payment_overdue', 'variation_approved', 'variation_declined', 'variation_reopened', 'credit_issued'] },
  { key: 'costs', label: 'Costs', help: 'Purchase orders, supplier bills, expenses, Xero', events: ['po_review', 'po_sent_back', 'po_approved', 'po_answered', 'po_delivery_late', 'bill_review', 'bill_approved', 'bill_check', 'bill_checked', 'bill_due', 'expense_review', 'expense_answered', 'claim_paid', 'xero_failed'] },
  { key: 'tasks', get label() { return `${wordsFor('todo').place} and files` }, help: 'A task given to you, comments on tasks and files', events: ['task_assigned', 'task_comment', 'file_comment'] },
  { key: 'issues', label: 'Issues and messages', help: 'A client’s issues, chat with clients and the team', events: ['ticket_raised', 'ticket_client', 'ticket_assigned', 'ticket_escalated', 'chat_message', 'team_message', 'member_message', 'message_failed', 'send_held'] },
  { key: 'price-book', label: 'Price book', help: 'Items proposed for the Price book', events: ['price_book_proposed', 'price_book_answered'] },
  { key: 'commission', label: 'Commission', help: 'Rate asks and payouts', events: ['commission_asked', 'commission_answered', 'commission_paid'] },
  { key: 'credits', label: 'AI credits and plan', help: 'AI credits running low, the plan’s payment, receipts', events: ['credits_low', 'credits_out', 'credit_request', 'credit_request_answered', 'credit_amount_reached', 'credits_renewed', 'payment_failed', 'credit_receipt', 'upgrade_offer'] },
  { key: 'studio', label: 'Studio', get help() { return knobOf('qanvastPartner') === 'on' ? 'Someone joining the studio, your Qanvast listing' : 'Someone joining the studio' }, events: ['invite_requested', 'member_joined', 'listing_answered'] },
]

/** The areas with their events, every event once: the lists' order first, then any event no list names, in Studio. */
export const EVENT_AREAS: EventArea[] = (() => {
  const byKey = new Map(EVENTS.map((e) => [e.key, e]))
  const placed = new Set<EventKey>()
  const areas = AREA_EVENTS.map((a) => ({
    key: a.key, get label() { return a.label }, get help() { return a.help },   // (REG-6387) read when drawn — the studio's word
    events: a.events.flatMap((k) => { const e = byKey.get(k); if (!e || placed.has(k)) return []; placed.add(k); return [e] }),
  }))
  const rest = EVENTS.filter((e) => !placed.has(e.key))
  if (rest.length) areas.find((a) => a.key === 'studio')!.events.push(...rest)
  return areas.filter((a) => a.events.length > 0)
})()

/** (REG-7466) the ghost seed's key for the WhatsApp line's count (lib/ghost-shapes.server.ts → settings-ghost.tsx) */
export const NO_MOBILE_PREFIX = 'notifications.noMobile.'
export const NO_MOBILE_SHAPE = (n: number) => `${NO_MOBILE_PREFIX}${n}`

/** Each area's events that have messages to word (a notice that stays in the app has none). */
export const wordedEvents = (a: EventArea) => a.events.filter((e) => !IN_APP_ONLY.has(e.key))

/** The fold heads' words *(invented copy)*. */
export const AREA_WORDS = {
  events: (n: number) => ` · ${n} ${n === 1 ? 'event' : 'events'}`,
  messages: (n: number) => ` · ${n} ${n === 1 ? 'message' : 'messages'}, WhatsApp and email`,
  clientWords: 'The words of these messages',
  openAll: 'Open all',
  closeAll: 'Close all',
} as const
