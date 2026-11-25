import { EVENTS, IN_APP_ONLY, type EventDef, type EventKey } from './model'
import { wordsFor } from '@/lib/menu/model'   // (the consistency round 2026-11-25 — REG-6387) the studio's word for the to-dos' place

/**
 * (REG-4874, his call 2 on c02-pages — the pending calls build 2026-11-03) **Settings › Studio notifications folds by area.** The 105 events
 * gather under the eleven areas a studio thinks in, each with its count ("Leads · 11 events"); Message wording folds by the same areas
 * ("Projects · 46 messages, WhatsApp and email"). Every event, switch and message stays on the page, one press away — nothing moves to a
 * drawer. The first area opens, and so does an area holding a change (a channel off the house defaults, a message off the house draft).
 * An event no list names yet falls into Studio, so a new event can never leave the page. *(invented copy: the eleven area names, the counts'
 * words, "The words of these messages", "Open all" · "Close all")*
 */
export type AreaKey = 'leads' | 'quotes' | 'tasks' | 'price-book' | 'credits' | 'projects' | 'client-payments' | 'costs' | 'commission' | 'issues' | 'studio'
export type EventArea = { key: AreaKey; label: string; events: EventDef[] }

const AREA_EVENTS: { key: AreaKey; label: string; events: EventKey[] }[] = [
  { key: 'leads', label: 'Leads', events: ['new_lead', 'assigned', 'untouched', 'stage_changed', 'hold_due', 'question_answered', 'meeting_answered', 'hangout_registered', 'hangout_meeting_assigned', 'render_feedback', 'layout_viewed'] },
  { key: 'quotes', label: 'Quotes and contracts', events: ['quote_approval', 'quote_approved', 'quote_changes', 'quote_confirmed', 'quote_change_asked', 'contract_sent', 'quote_signed', 'payment_change_asked', 'payment_change_answered', 'grade_chosen', 'countersign_due'] },
  /* (REG-6387, A2-23) was "Tasks and files" — the place is To-dos (Call it…) */
  { key: 'tasks', get label() { return `${wordsFor('todo').place} and files` }, events: ['task_due', 'task_assigned', 'task_due_soon', 'task_comment', 'file_comment'] },
  { key: 'price-book', label: 'Price book', events: ['price_book_proposed', 'price_book_answered'] },
  { key: 'credits', label: 'AI credits and plan', events: ['credits_low', 'credits_out', 'credit_request', 'credit_request_answered', 'credit_amount_reached', 'credits_renewed', 'payment_failed', 'credit_receipt', 'upgrade_offer'] },
  { key: 'projects', label: 'Projects', events: ['project_created', 'update_review', 'update_approved', 'update_sent_back', 'update_published', 'portal_opened', 'milestone_due', 'milestone_late', 'choice_made', 'choice_declined', 'stage_confirmed', 'stage_changes', 'schedule_ask', 'schedule_answer', 'schedule_shared', 'floor_plan_client', 'floor_plan_confirmed', 'handover_review', 'handover_approved', 'handover_sent_back', 'project_completed', 'project_reopened', 'project_hold_due'] },
  { key: 'client-payments', label: 'Client payments', events: ['invoice_review', 'invoice_sent_back', 'invoice_approved', 'invoice_ready', 'invoice_sent', 'invoice_reminded', 'payment_to_confirm', 'payment_confirmed', 'payment_not_received', 'payment_reversed', 'payment_overdue', 'variation_approved', 'variation_declined', 'variation_reopened', 'credit_issued'] },
  { key: 'costs', label: 'Costs', events: ['po_review', 'po_sent_back', 'po_approved', 'po_answered', 'po_delivery_late', 'bill_review', 'bill_approved', 'bill_check', 'bill_checked', 'bill_due', 'expense_review', 'expense_answered', 'claim_paid', 'xero_failed'] },
  { key: 'commission', label: 'Commission', events: ['commission_asked', 'commission_answered', 'commission_paid'] },
  { key: 'issues', label: 'Issues and messages', events: ['ticket_raised', 'ticket_client', 'ticket_assigned', 'ticket_escalated', 'chat_message', 'team_message', 'member_message', 'message_failed', 'send_held'] },
  { key: 'studio', label: 'Studio', events: ['invite_requested', 'member_joined', 'listing_answered'] },
]

/** The areas with their events, every event once: the lists' order first, then any event no list names, in Studio. */
export const EVENT_AREAS: EventArea[] = (() => {
  const byKey = new Map(EVENTS.map((e) => [e.key, e]))
  const placed = new Set<EventKey>()
  const areas = AREA_EVENTS.map((a) => ({
    key: a.key, get label() { return a.label },   // (REG-6387) read when drawn — the studio's word
    events: a.events.flatMap((k) => { const e = byKey.get(k); if (!e || placed.has(k)) return []; placed.add(k); return [e] }),
  }))
  const rest = EVENTS.filter((e) => !placed.has(e.key))
  if (rest.length) areas.find((a) => a.key === 'studio')!.events.push(...rest)
  return areas.filter((a) => a.events.length > 0)
})()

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
