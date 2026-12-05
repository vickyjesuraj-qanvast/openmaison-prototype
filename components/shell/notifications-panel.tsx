'use client'
import { inStudioWords } from '@/lib/menu/words'   // (Call it…, REG-5469)
import { inRowWords, withoutOverdueLead } from '@/lib/notifications/row-words'   // (the sales demo 2026-11-30, D-23)

import { Suspense, lazy, useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { anchoredSurface } from '@/lib/motion'
import { openShortcuts } from '@/lib/keys/store'
import { usePathname, useRouter } from 'next/navigation'
import { withFrom } from '@/lib/nav'
import { Button } from '@/components/ds'
import { Drawer } from '@/components/om/drawer'
import { EmptyState } from '@/components/om/empty-state'
import { Tabs } from '@/components/om/tabs'
import { Chips } from '@/components/om/chips'
import { ChipRail } from '@/components/om/chip-rail'
import { ApprovalMark, approvalTone } from '@/components/om/approval-mark'
import { RailPanelHead, railPanel } from '@/components/shell/rail-panel'
import { placeRailPanel } from '@/components/shell/rail-popover'
import { approvalsChanged, useApprovalsWaiting } from '@/components/shell/approvals-count'
import { ATTENTION_GROUPS, BELL_TABS, EMPTY_TAB, UPDATE_GROUPS, attentionOf, inApprovalOrder, updateGroupOf, waitsOnYou, type AttentionGroup, type BellTab, type UpdateGroup } from '@/lib/notifications/buckets'
import { useSheetLayout } from '@/components/om/sheet'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { dueIsLate, dueLine } from '@/lib/notifications/due-line'
import { eventDef, type FeedAct, type FeedRow } from '@/lib/notifications/model'
import { fetchFeedAction, markAllNotificationsRead, markNotificationRead } from '@/app/notifications/actions'
/* (simplify round 2 · P2 §6.7) the approvals' own server actions and note dialog — the bell answers with what the record answers with — (the
   calm UI build 2026-10-27 moved them to the Dashboard's Review pane; Vicky 2026-10-29: brought back in the row, the row's words still open the pane) */
import { NoteDialog } from '@/components/templates/editor/review-bar'
import { couldnt, refusalOf, useRun } from '@/components/leads/tasks/use-run'
import { dayLabel } from '@/lib/projects/schedule-model'
import { approveProjectUpdate, sendBackProjectUpdate } from '@/app/projects/updates-actions'
import { sendBackInvoice } from '@/app/projects/money-actions'
import { sendBackPo } from '@/app/finance/po-actions'
import { answerExpense, undoExpenseAnswer } from '@/app/finance/cost-actions'
import { answerMoreTime, approveMilestoneDone, reopenShareAsk, sendBackMilestoneDone, sendBackShareAsk, shareSchedule, undoMarkDone, undoMilestoneStatus, undoMoreTimeAnswer } from '@/app/projects/schedule-actions'
import { approveHandover, sendBackHandover, undoCompleteHandover } from '@/app/projects/ending-actions'
import { displayDate, displayDateNear, relativeTime } from '@/lib/format'
/** (the consistency round 2026-11-25 — REG-6386, R1) a notice's time: "3 days ago" … then its day — this year's without the year ("24 Oct") */
const ago = (at: number, now: number): string => { const d = new Date(at); const r = relativeTime(d, new Date(now)); return r === displayDate(d) ? displayDateNear(d, now) : r }
import { DASHBOARD } from '@/lib/dashboard/model'
import { reviewKeyOf } from '@/lib/dashboard/inbox'
import styles from './notifications-panel.module.css'
import { approveQuote, requestQuoteChanges, undoApproveQuote } from '@/app/quotes/actions'   // (Round 19, ASK-A — SH-04) the records' own answers, imported — never copied
import { approvePaymentAsk, sendBackPaymentAsk, undoPaymentAskApproval } from '@/app/quotes/payment-change-actions'
import { approvePriceBookItem, sendBackPriceBookItem, undoPriceBookApproval } from '@/app/company/price-book-actions'
import { answerCommissionAsk } from '@/app/finance/books-actions'
import { approveBill, undoBillApproval } from '@/app/finance/cost-actions'
import { answerBillCheck, undoBillCheck } from '@/app/finance/bill-check-actions'
import { confirmPayment, markNotReceived, undoConfirmPayment, undoNotReceived } from '@/app/projects/payment-actions'
import { answerUpgradeOffer, undoPutAway } from '@/app/credits/nudge-actions'   // (pending modules S41b-4) the Free plan's upgrade offer, answered in its row
import { openPlans, openTopUp } from '@/components/credits/credits-client'
import { leaveThen } from '@/components/company/leave-guard'   // (UX audit S2) unsaved Company / Settings edits ask before the move

/** The rail's bell and the phone bar's bell both raise this; the panel lives once in the shell. */
export const OPEN_NOTIFICATIONS = 'om:notifications:open'
export const openNotifications = () => window.dispatchEvent(new CustomEvent(OPEN_NOTIFICATIONS))

const CHANNEL_WORD: Record<string, string> = { email: 'email', whatsapp: 'WhatsApp' }
const BELL = '[data-notifications-tile]'
/** (Round 19 — ASK-A, REG-8190) Due turns red while anything in it is overdue: the chip at its place in the rail (the chips' labels are words, so the colour is set by position, one static class each) */
const lateAt = (i: number): string => (i < 0 ? '' : (styles as Record<string, string>)[`late${i + 1}`] ?? '')

/* (simplify round 2) A Done's send-back and a more-time decline open the Schedule panel's own ask dialog — loaded only once the bell holds one */
const AskDialog = lazy(() => import('@/components/projects/schedule/milestone-panel').then((m) => ({ default: m.AskDialog })))
const first = (name: string | null | undefined, fallback: string) => (name ? name.trim().split(/\s+/)[0] ?? name : fallback)
const changes = (n: number) => `${n} ${n === 1 ? 'change' : 'changes'}`
/** The Send back a row's record uses, in its words (each record's NoteDialog / AskDialog props, as the record passes them). */
function noteWords(a: FeedAct): { title: string; label: string; help: string; action: string; required: boolean } {
  const client = a.client ?? 'the client'
  switch (a.kind) {
    case 'update': return { title: 'Send back', label: 'Why does it go back?', help: `${a.by ?? 'Whoever wrote it'} reads this on the update; ${client} never sees it.`, action: 'Send back', required: true }
    case 'invoice': return { title: 'Send back', label: 'What should change?', help: `${a.by ?? 'Whoever submitted it'} reads this on the Money tab; ${client} never sees it.`, action: 'Send back', required: true }
    case 'handover': return { title: 'Send back', label: 'What does the handover still need?', help: 'Whoever asked reads this on the project; the client never sees it.', action: 'Send back', required: true }
    case 'share': return { title: 'Send back', label: 'Why it isn’t shared yet', help: `${first(a.by, 'Whoever asked')} reads this; ${client} sees nothing.`, action: 'Send back', required: true }
    /* (Round 19, ASK-A — SH-04) the Dashboard's own words for these (components/dashboard/inbox/inbox-back.tsx) */
    case 'quote': return { title: 'Request changes', label: 'What should change?', help: `Goes back to ${a.by ?? 'whoever sent it'} at the top of the quote; the quote returns to Draft.`, action: 'Send back', required: true }
    case 'price_book': return { title: 'Send back', label: 'What should change?', help: `Goes to ${a.by ?? 'whoever proposed it'} in the bell. The item leaves the Price book; lines already on their quotes keep their figures.`, action: 'Send back', required: true }
    case 'payment': return { title: 'Not received', label: 'Why not?', help: 'The client reads your reason on their page.', action: 'Mark not received', required: true }
    case 'bill_check': return { title: 'Not right', label: 'What isn’t right?', help: `${a.by ?? 'Whoever asked'} reads this on the bill.`, action: 'Send back', required: true }   // invented copy
    case 'commission': return { title: 'Decline', label: 'Why not?', help: `${a.by ?? 'They'} read your note.`, action: 'Decline', required: true }
    default: return { title: 'Send back', label: 'What should change?', help: 'Whoever made it reads it.', action: 'Send back', required: true }   // a PO, an expense (money out's own words)
  }
}

/** (Round 19, ASK-A) A row's two verbs, in the record's own words: Approve · Send back, or Confirm · Not received (a client's payment), Checked · Not right
    (a bill someone asked for a check), Approve · Decline (more time, a commission ask). A bill has no send-back of its own yet: its second verb opens it.
    An approval whose answer is a screen of its own has one verb, its door. */
function actWords(a: FeedAct): { approve: string; back: string | null } {
  switch (a.kind) {
    case 'more_time': case 'commission': return { approve: 'Approve', back: 'Decline' }
    case 'payment': return { approve: 'Confirm', back: 'Not received' }
    case 'bill_check': return { approve: 'Checked', back: 'Not right' }
    case 'bill': return { approve: 'Approve', back: 'Open' }
    case 'review': return { approve: a.doorLabel ?? 'Review', back: null }
    default: return { approve: a.door ? 'Approve and send' : 'Approve', back: 'Send back' }
  }
}

/* (pending modules S18) the due line is pure now — the daily summary writes the same words the bell draws (lib/notifications/due-line.ts) */
export { dueLine }

/**
 * (REG-604) The bell's feed: a drawer from the right (a bottom sheet on a phone, the Drawer's own rule) listing what happened —
 * stored rows (a lead arrived, one was assigned, a quote needs approval, a client confirmed or signed) and the follow-ups due
 * now (a New lead untouched past the delay, an overdue task), newest first. A row opens its record and is marked read; "also by
 * WhatsApp" says which channels the rules sent it on. Mark all as read clears the badge.
 * (REG-731, owner 2026-09-29) Beside the rail, level with the bell, as Search and Company open — never across the screen; a phone
 * keeps the Drawer's bottom sheet. Closed by a press outside it, Esc, a new page or a change of width.
 */
export function NotificationsPanel() {
  const router = useRouter()
  const pathname = usePathname()   // (REG-645) Settings' Back returns to the page the bell was opened on
  const snackbar = useSnackbar()
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<FeedRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(0)
  const [noting, setNoting] = useState<FeedRow | null>(null)   // (simplify round 2) the approval row whose Send back dialog is open
  /* (Dane's review 2026-12-04) the open tab — null: Needs attention while anything needs the reader, else Updates (picked afresh at each open) */
  const [tab, setTab] = useState<BellTab | null>(null)
  /* (Dane's review 2026-12-04) each tab's filter chips — All, or one of its heads; back to All on a new tab and at each open */
  const [only, setOnly] = useState<'all' | AttentionGroup | UpdateGroup>('all')
  const pickTab = (k: BellTab) => { setTab(k); setOnly('all') }
  const approvals = useApprovalsWaiting()   // (ASK-C) the Dashboard's own count of what waits on this member
  /* (sweep S4 #10) a failed first load says so with a retry — never "Loading…" for ever; a failed refresh keeps what was shown and says so */
  const load = useCallback(async () => {
    setFailed(false)
    try {
      const r = await fetchFeedAction()
      /* (Round 19 — SH-11, REG-8198) a device with no mouse has no keyboard to press ? on: the shortcuts notice folds away and is read, so it is never an unread dot or a count there */
      const noKeys = !window.matchMedia('(hover: hover) and (pointer: fine)').matches
      const keys = noKeys ? r.rows.filter((x) => (x.kind as string) === 'shortcuts_ready') : []
      for (const k of keys) if (k.readAt === null) void markNotificationRead(k.id).catch(() => undefined)
      setRows(keys.length ? r.rows.filter((x) => !keys.includes(x)) : r.rows); setNow(Date.now())
    }
    catch { setFailed(true); snackbar({ message: 'Couldn’t load the notifications — please try again' }) }
  }, [snackbar])
  useEffect(() => {
    const onOpen = () => { if (open) setOpen(false); else { setOpen(true); setTab(null); setOnly('all'); void load() } }   // (REG-731) the bell toggles, as the Search tile does
    window.addEventListener(OPEN_NOTIFICATIONS, onOpen)
    return () => window.removeEventListener(OPEN_NOTIFICATIONS, onOpen)
  }, [load, open])
  const sheet = useSheetLayout()
  const panel = useRef<HTMLDivElement | null>(null)
  const close = useCallback(() => setOpen(false), [])
  const [shownFor, setShownFor] = useState(pathname)
  if (shownFor !== pathname) { setShownFor(pathname); if (open) setOpen(false) }
  /* (Round 19, SH-M2 — REG-8195) the rail panel: full height beside the rail, 8 from the window's top and foot (components/shell/rail-popover.ts) */
  const place = useCallback((el: HTMLDivElement | null) => {
    panel.current = el
    if (el) placeRailPanel(el, document.querySelector<HTMLElement>(BELL))
  }, [])
  useEffect(() => {
    if (!open || sheet) return
    const onDown = (e: MouseEvent) => { const t = e.target as Node; if (panel.current?.contains(t) || (t instanceof Element && t.closest('[data-notifications-tile], [data-om-snackbar], [role="dialog"]'))) return; close() }
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !noting) { e.stopPropagation(); close(); document.querySelector<HTMLElement>(BELL)?.focus() } }   // (Round 19, SH-09) Esc returns to the bell   // (simplify round 2) a send-back dialog's Esc is its own
    let lastW = window.innerWidth
    const onResize = () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; close() } }
    const t = setTimeout(() => document.addEventListener('pointerdown', onDown), 0)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => { clearTimeout(t); document.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize) }
  }, [open, sheet, close, noting])
  /* (Round 19, SH-09) focus goes to the chips on open (the picked one) — once the feed is in — so ←→ walk them with no Tab — (Dane's review 2026-12-04) the tabs now */
  const loaded = rows !== null
  useEffect(() => {
    if (!open || sheet || !loaded) return
    const id = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus())
    return () => cancelAnimationFrame(id)
  }, [open, sheet, loaded])
  /* (UX audit V8) what counts as unread is a notice nobody has opened — a follow-up that is due is work, listed apart ("Due") and never in the count */
  const unread = rows?.filter((r) => r.readAt === null && !r.derived && r.closed !== 'menu').length ?? 0   // (REG-6386) a folded notice is never "unread"
  const due = rows?.filter((r) => r.derived) ?? []
  /* (the consistency round 2026-11-25 — REG-6386, A2-09: a Urban Home Designer's bell was half "it's not yours to open now") a notice about a place
     the studio's MENU keeps from this member's role opens nothing: they fold into one quiet line at the foot of the notices — "n notices about places
     {studio} keeps from {Designers}" — and a tap opens them (nothing lost); a row Who sees leads keeps from them, or a deleted record's, stays in
     the list saying so. An approval answered in its row never folds. */
  const folded = rows?.filter((r) => !r.derived && r.closed === 'menu' && !r.act) ?? []
  const [foldOpen, setFoldOpen] = useState(false)
  /* (Dane UAT 11.06) Work that is late leads: while any Due row is overdue — its red "overdue" part showing (`late` below) — Due comes first; otherwise
     the Updates the badge counts. The two groups and the badge stay REG-810's. */
  /* (round 6 2026-11-22) late = what the row's words say: "· overdue" from the day after it was due (the to-dos' one overdue clock) — a bill, an invoice
     or a hold due today reads "Due today", never red (it went red a minute after midnight, beside its own title's "is due 22 Nov") */
  const late = (r: FeedRow) => dueIsLate(r, now || r.at)
  /* (pending modules S18 — card held:notifications, one-home N-14: the bell's "Updates" shared its word with a project's Updates tab — the
     client's site updates; as recommended, his "build all of them" 2026-10-11) the notices are headed Notices — the word every line of this
     file already uses for them; Due stays */
  /* (the restore 2026-10-31 — R-09 · R-11) the two groups as they were: each under its head with its count ("Notifications 12" · "Due 14"),
     Due leading while any of it is late — the calm UI build had folded Due under one line at the list's end (1-20); the notices' word is the
     build's ("Notifications", 1-41) */
  /* (Round 19 — the whole-app audit, ASK-A; REG-8190) The chips replace the reversal: Due leads nowhere — it turns RED while anything in it is overdue, and
     what waits on you is pinned in a band on top of All. Each row sits in one bucket (lib/notifications/buckets.ts `chipOf`), so a chip's count is
     what its list shows. Waiting counts what waits (the Dashboard's own count where it knows more — those rows are one press away there); Due what is
     open; the others what is unread. A chip at 0 hides, except All and Waiting on you. */
  const waitRows = inApprovalOrder((rows ?? []).filter(waitsOnYou))
  const waitCount = Math.max(approvals, waitRows.length)
  /* (Dane's review 2026-12-04, for Vicky's approval) **Two tabs, no All**: Needs attention (Approvals · Due · Your move — lib/notifications/buckets.ts
     `attentionOf`) and Updates, headed by the old chips' areas (`updateGroupOf`). Every row sits in one place; the old chips are the heads. Due's head
     and the tab's count turn red while anything due is overdue, as the Due chip did. */
  const placed = (rows ?? []).filter((r) => !folded.includes(r))
  const attnRows = (g: AttentionGroup): FeedRow[] => g === 'waiting' ? waitRows
    : g === 'due' ? [...due, ...placed.filter((r) => !r.derived && attentionOf(r) === 'due')]
    : placed.filter((r) => attentionOf(r) === g)
  const updateRows = (g: UpdateGroup): FeedRow[] => placed.filter((r) => attentionOf(r) === null && updateGroupOf(r.kind) === g)
  const attnCount = waitCount + attnRows('due').length + attnRows('move').length
  const updatesAll = placed.filter((r) => attentionOf(r) === null)
  const updatesUnread = updatesAll.filter((r) => r.readAt === null).length
  const tabNow: BellTab = tab ?? (attnCount > 0 ? 'attention' : 'updates')
  /* picked once the feed is in, then held: answering the last approval never swaps the tab under the pointer */
  const [pickedFor, setPickedFor] = useState(0)   // the load (its `now`) the tab was picked on — a reopen waits for its own fresh feed, never the last one's
  if (tab === null && rows !== null && open && now !== pickedFor) { setPickedFor(now); setTab(tabNow) }
  const anyLate = due.some(late)
  /* ── (simplify round 2 · P2 §6.7) An approval waiting on this member answers in its row: Approve runs the record's own action — the same
     sentence and Undo the record gives, its refusal said — and Send back opens the record's own note dialog. An approval that sends something
     through a dialog the approver must see (a PO to its vendor, an invoice to the client) is "Approve and send", opening that send on Money
     (`&do=approve`), where WhatsApp opens on the press (REG-534). The row then reads again: answered, it is a plain link.
     (the calm UI build 2026-10-27, the audit's 1-03 · 1-20) The row's words open the Dashboard's Review pane on its record — (Vicky 2026-10-29:
     brought back) and its two buttons act in place again, as before. ── */
  const { run } = useRun()
  const [acting, setActing] = useState<string | null>(null)
  const reread = (r: FeedRow) => {
    const marked = r.readAt === null ? markNotificationRead(r.id).catch(() => undefined) : Promise.resolve()
    void marked.then(() => { void load(); router.refresh(); approvalsChanged() })   // (Round 19, ASK-C) the badges read the count again
  }
  const undoThen = (what: string, fn: () => Promise<unknown>, done: string) => () => { void run(what, fn, done, { refresh: true }).then(() => { void load() }) }
  const refused = (what: string, e: unknown, r: FeedRow) => snackbar({ message: couldnt(what, refusalOf(e)), ...(r.href ? { actionLabel: 'Open it', onAction: () => { setOpen(false); const href = r.href!; leaveThen(() => router.push(withFrom(href, pathname))) } } : {}) })
  const approve = async (r: FeedRow) => {
    const a = r.act
    if (!a || acting) return
    if (a.door) {
      const door = a.door
      setOpen(false)
      if (r.readAt === null) void markNotificationRead(r.id).catch(() => undefined)
      leaveThen(() => router.push(withFrom(door, pathname)))
      return
    }
    setActing(r.id)
    try {
      if (a.kind === 'update') {
        const x = await approveProjectUpdate(a.id)
        if ('error' in x) { refused('approve the update', x.error, r); return }
        snackbar({ message: `“${a.title}” approved` })
      } else if (a.kind === 'expense') {
        const x = await answerExpense(a.id, { approve: true })
        if ('error' in x) { refused('approve the expense', x.error, r); return }
        snackbar({ message: `“${a.title}” approved`, actionLabel: 'Undo', onAction: undoThen('undo it', () => undoExpenseAnswer(x.undo), 'It waits for approval again') })
      } else if (a.kind === 'done') {
        const x = await approveMilestoneDone(a.id)
        if ('error' in x) { refused(`approve ${a.title}`, x.error, r); return }
        snackbar({ key: 'schedule-status', message: x.sentence, actionLabel: 'Undo', onAction: undoThen('undo the approval', () => undoMarkDone(x.undo), 'The approval is undone') })
      } else if (a.kind === 'more_time') {
        /* the panel's own default: a draft update for the client with the new day (P2 §6.7) */
        const x = await answerMoreTime(a.id, { approve: true, note: '', draftUpdate: true })
        if ('error' in x) { refused('approve more time', x.error, r); return }
        snackbar({ key: 'schedule-move', message: x.sentence, actionLabel: 'Undo', onAction: undoThen('undo the answer', () => undoMoreTimeAnswer(x.undo), 'The ask waits again') })
      } else if (a.kind === 'share' && a.projectId) {
        /* exactly what was asked, with its note — an Owner's or an Admin's share answers the ask (as Share in the dialog does); it reaches the client, so no Undo */
        const x = await shareSchedule(a.projectId, { note: a.note ?? '', only: a.only?.length ? a.only : null })
        if ('error' in x) { refused('share the schedule', x.error, r); return }
        const client = a.client ?? 'the client'
        snackbar({ message: x.live ? `Shared ${changes(x.n)} with ${client}` : `Schedule kept for ${client} — they see it once you invite them` })
      } else if (a.kind === 'handover') {
        const x = await approveHandover(a.id, {})
        if ('error' in x) { refused('approve the handover', x.error, r); return }   // items still open with no reason: "Open it" goes to the review
        const undo = x.undo
        snackbar({ key: 'project-completed', message: `${a.title} is completed`, ...(undo ? { actionLabel: 'Undo', onAction: undoThen('undo the handover', () => undoCompleteHandover(undo), `${a.title} is in progress again`) } : {}) })
      } else if (a.kind === 'quote') {
        /* (Round 19, ASK-A — SH-04) the quote editor's own one press, with its Undo: back to Waiting for approval as it was */
        const x = await approveQuote(a.id)
        if ('error' in x) { refused('approve the quote', x.error, r); return }
        snackbar({ message: 'Quote approved', actionLabel: 'Undo', onAction: undoThen('undo the approval', () => undoApproveQuote(a.id, x.undo), 'It waits for approval again') })
      } else if (a.kind === 'bill') {
        const x = await approveBill(a.id)
        if ('error' in x) { refused('approve the bill', x.error, r); return }
        snackbar({ message: `${a.title} approved — it can be paid`, actionLabel: 'Undo', onAction: undoThen('undo the approval', () => undoBillApproval(x.undo), `Bill ${x.reference} waits for approval again`) })
      } else if (a.kind === 'price_book') {
        const x = await approvePriceBookItem(a.id)
        if (x && 'error' in x) { refused('approve the item', x.error, r); return }
        snackbar({ message: `${a.title} approved — it’s in the Price book for the studio`, actionLabel: 'Undo', onAction: undoThen('undo the approval', () => undoPriceBookApproval(a.id), 'It waits for approval again') })   // (Round 19, SH-14)
      } else if (a.kind === 'payment_ask') {
        const x = await approvePaymentAsk(a.id)
        if ('error' in x) { refused('approve the change', x.error, r); return }
        snackbar({ message: `${a.title}’s payment schedule is changed`, actionLabel: 'Undo', onAction: undoThen('undo the approval', () => undoPaymentAskApproval(a.id), 'The ask waits again') })
      } else if (a.kind === 'commission') {
        const x = await answerCommissionAsk(a.id, { approve: true, note: null })
        if ('error' in x) { refused('approve the ask', x.error, r); return }
        snackbar({ message: x.sentence })
      } else if (a.kind === 'payment') {
        const x = await confirmPayment(a.id)
        if ('error' in x) { refused('confirm the payment', x.error, r); return }
        snackbar({ message: `Payment confirmed${x.receipt ? `, receipt ${x.receipt}` : ''}`, actionLabel: 'Undo', onAction: undoThen('take the confirmation back', () => undoConfirmPayment(a.id), 'Back to To confirm') })
      } else if (a.kind === 'bill_check') {
        const x = await answerBillCheck(a.id, { answer: 'checked' })
        if ('error' in x) { refused('mark it checked', x.error, r); return }
        snackbar({ message: x.sentence, actionLabel: 'Undo', onAction: undoThen('undo the check', () => undoBillCheck(x.undo), 'It waits for your check again') })
      } else return
      reread(r)
    } catch (e) { refused('approve it', e, r) } finally { setActing(null) }
  }
  /** Send back (a more-time ask: Decline), from the record's own dialog; true once it lands, so the dialog closes. */
  const sendBack = async (r: FeedRow, note: string): Promise<boolean> => {
    const a = r.act
    if (!a) return false
    try {
      let done: Parameters<typeof snackbar>[0] | null = null
      if (a.kind === 'update') { const x = await sendBackProjectUpdate(a.id, { note }); if ('error' in x) { refused('send the update back', x.error, r); return false } done = { message: `Sent back to ${a.by ?? 'its author'}` } }
      else if (a.kind === 'invoice') { const x = await sendBackInvoice(a.id, { note }); if ('error' in x) { refused('send the invoice back', x.error, r); return false } done = { message: `Sent back to ${a.by ?? 'whoever submitted it'}` } }
      else if (a.kind === 'po') { const x = await sendBackPo(a.id, { note }); if ('error' in x) { refused('send it back', x.error, r); return false } done = { message: `${a.title} sent back with your note` } }
      else if (a.kind === 'expense') {
        const x = await answerExpense(a.id, { approve: false, note }); if ('error' in x) { refused('send it back', x.error, r); return false }
        done = { message: `“${a.title}” sent back with your note`, actionLabel: 'Undo', onAction: undoThen('undo it', () => undoExpenseAnswer(x.undo), 'It waits for approval again') }
      } else if (a.kind === 'handover') { const x = await sendBackHandover(a.id, { note }); if ('error' in x) { refused('send the handover back', x.error, r); return false } done = { message: 'Handover sent back' } }
      else if (a.kind === 'share') {
        const x = await sendBackShareAsk(a.id, { note }); if ('error' in x) { refused('send the changes back', x.error, r); return false }
        done = { message: `Sent back to ${first(a.by, 'whoever asked')} with your note`, actionLabel: 'Undo', onAction: undoThen('undo', () => reopenShareAsk(x.undo), 'The ask waits again') }
      } else if (a.kind === 'done') {
        const x = await sendBackMilestoneDone(a.id, { note }); if ('error' in x) { refused(`send ${a.title} back`, x.error, r); return false }
        done = { message: x.sentence, actionLabel: 'Undo', onAction: undoThen('undo the send-back', () => undoMilestoneStatus(x.undo), 'It waits for approval again') }
      } else if (a.kind === 'more_time') {
        const x = await answerMoreTime(a.id, { approve: false, note, draftUpdate: false }); if ('error' in x) { refused('decline more time', x.error, r); return false }
        done = { key: 'schedule-move', message: x.sentence, actionLabel: 'Undo', onAction: undoThen('undo the answer', () => undoMoreTimeAnswer(x.undo), 'The ask waits again') }
      }
      else if (a.kind === 'quote') { const x = await requestQuoteChanges(a.id, note); if ('error' in x) { refused('send the quote back', x.error, r); return false } done = { message: `Sent back to ${a.by ?? 'the sender'} with your note` } }
      else if (a.kind === 'price_book') { const x = await sendBackPriceBookItem(a.id, note); if (x && 'error' in x) { refused('send the item back', x.error, r); return false } done = { message: `${a.title} sent back to ${a.by ?? 'its proposer'}` } }
      else if (a.kind === 'payment_ask') { const x = await sendBackPaymentAsk(a.id, { note }); if ('error' in x) { refused('send the ask back', x.error, r); return false } done = { message: `Sent back to ${a.by ?? 'whoever asked'} with your note` } }
      else if (a.kind === 'commission') { const x = await answerCommissionAsk(a.id, { approve: false, note }); if ('error' in x) { refused('decline the ask', x.error, r); return false } done = { message: x.sentence } }
      else if (a.kind === 'payment') {
        const x = await markNotReceived(a.id, { reason: note }); if ('error' in x) { refused('mark it not received', x.error, r); return false }
        done = { message: 'Marked not received', actionLabel: 'Undo', onAction: undoThen('undo it', () => undoNotReceived(a.id), 'It waits for your answer again') }
      } else if (a.kind === 'bill_check') {
        const x = await answerBillCheck(a.id, { answer: 'not_right', remark: note }); if ('error' in x) { refused('send the check back', x.error, r); return false }
        done = { message: x.sentence, actionLabel: 'Undo', onAction: undoThen('undo the answer', () => undoBillCheck(x.undo), 'It waits for your check again') }
      }
      if (done) snackbar(done)
      reread(r)
      return true
    } catch (e) { refused('send it back', e, r); return false }
  }
  /** Send back opens the record's own note dialog; a bill (which has none yet) opens the bill. */
  const sendBackPress = (r: FeedRow) => {
    const a = r.act
    if (!a) return
    if (a.kind === 'bill') {
      setOpen(false)
      if (r.readAt === null) void markNotificationRead(r.id).catch(() => undefined)
      const href = r.href
      if (href) leaveThen(() => router.push(withFrom(href, pathname)))
      return
    }
    setNoting(r)
  }
  const [noteBusy, setNoteBusy] = useState(false)
  const submitNote = (note: string) => {
    const r = noting
    if (!r || noteBusy) return
    setNoteBusy(true)
    void sendBack(r, note).then((ok) => { if (ok) setNoting(null) }).finally(() => setNoteBusy(false))
  }
  const asksSchedule = rows?.some((r) => r.act?.kind === 'done' || r.act?.kind === 'more_time') ?? false
  /* (the calm UI build 2026-10-27 — the audit's 1-03) the row's words open the Dashboard's Review pane on its record (`/dashboard?review=<record>`) */
  const toReview = (r: FeedRow, a: FeedAct) => {
    setOpen(false)
    if (r.readAt === null) {
      setRows((rs) => rs?.map((x) => (x.id === r.id ? { ...x, readAt: Date.now() } : x)) ?? rs)
      void markNotificationRead(r.id).catch(() => undefined)
    }
    const href = withFrom(`${DASHBOARD}?${new URLSearchParams({ review: reviewKeyOf(a) })}`, pathname)
    leaveThen(() => router.push(href))
  }
  /* (pending modules S41b-4 — 1.0's plg nudge dialog, in the bell) The Owner's upgrade offer answers in its row: its one way on (See plans, or
     Buy AI credits for "Only n left") opens at once over the page and the offer leaves the bell; Not now puts it away — one sentence, Undo —
     and it never comes back for that moment. A refused answer puts the row back and says what failed. */
  const answerOffer = (r: FeedRow, answer: 'plans' | 'topup' | 'not_now') => {
    const prev = rows
    setRows((rs) => rs?.filter((x) => x.id !== r.id) ?? rs)
    if (answer !== 'not_now') { setOpen(false); if (answer === 'topup') openTopUp(); else openPlans() }
    void answerUpgradeOffer({ id: r.id, answer }).then((x) => {
      if ('error' in x) { setRows(prev); snackbar({ message: couldnt(answer === 'not_now' ? 'put the offer away' : 'answer the offer', refusalOf(x.error)) }); return }
      router.refresh()
      if (x.sentence) snackbar({ key: 'upgrade-offer', message: x.sentence, actionLabel: 'Undo', onAction: () => {
        void undoPutAway({ id: r.id, read: r.readAt !== null }).then((u) => {
          if ('error' in u) { snackbar({ message: couldnt('bring the offer back', refusalOf(u.error)) }); return }
          void load(); router.refresh()
        }, (e) => snackbar({ message: couldnt('bring the offer back', refusalOf(e)) }))
      } })
    }, (e) => { setRows(prev); snackbar({ message: couldnt('answer the offer', refusalOf(e)) }) })
  }
  const openRow = (r: FeedRow) => {
    if (r.offer) { answerOffer(r, r.offer.primary); return }   // (pending modules S41b-4) the offer's words press its one way on
    if (r.act && r.act.pane !== false) { toReview(r, r.act); return }   // (the calm UI build 2026-10-27, 1-03) an approval's words open the Dashboard's Review pane — (REG-6382) where the member's menu opens the Dashboard; else its record, below
    /* (Cut 9 2026-11-07 — G1) what it opened is out of reach or gone: the row says so, reads as read, and stays where it is — never a 404 */
    if (r.closed) {
      if (r.readAt === null) { setRows((rs) => rs?.map((x) => (x.id === r.id ? { ...x, readAt: Date.now() } : x)) ?? rs); void markNotificationRead(r.id).then(() => router.refresh(), () => setRows((rs) => rs?.map((x) => (x.id === r.id ? { ...x, readAt: null } : x)) ?? rs))}
      return
    }
    setOpen(false)
    if (!r.derived && r.readAt === null) {
      setRows((rs) => rs?.map((x) => (x.id === r.id ? { ...x, readAt: Date.now() } : x)) ?? rs)
      void markNotificationRead(r.id).then(() => router.refresh(), () => setRows((rs) => rs?.map((x) => (x.id === r.id ? { ...x, readAt: null } : x)) ?? rs))   // (sweep S4 #10) a refused mark stays unread
    }
    if (r.href === '#shortcuts') { setOpen(false); openShortcuts(); return }   // (REG-715) the keyboard's arrival note opens the ? panel here
    const href = r.href; if (href) leaveThen(() => router.push(href))
  }
  /* (sweep S4 #8) Mark all as read reads the notices; a follow-up that is due is work, not a notice — it stays until the work is done, and the
     snackbar says so instead of "All caught up" beside it. A due row wears "Due", never the unread dot it could not lose. */
  const readAll = () => {
    const prev = rows
    const due = rows?.filter((x) => x.derived).length ?? 0
    setRows((rs) => rs?.map((x) => (x.derived ? x : { ...x, readAt: x.readAt ?? Date.now() })) ?? rs)
    void markAllNotificationsRead().then(
      () => { router.refresh(); snackbar({ message: due ? `All read — ${due} ${due === 1 ? 'follow-up is' : 'follow-ups are'} due and ${due === 1 ? 'stays' : 'stay'} until done` : 'All caught up' }) },
      () => { setRows(prev); snackbar({ message: 'Couldn’t mark the notifications as read — please try again' }) })
  }
  /* (pending modules S18) Notification settings opens what the member can change for themselves — Your profile › Your notifications (mute a
     notice, a daily summary); its line links on to the studio's rules in Settings › Notifications */
  /* (Round 19, ASK-A — SH-12) Notification settings is a gear in the head beside Mark all as read — frequency decides place — and the panel has no foot */
  const openSettings = () => { setOpen(false); leaveThen(() => router.push(`${withFrom('/profile', pathname)}#notifications`)) }
  const actions = (
    <>
      {unread > 0 ? <Tooltip label="Mark all as read"><IconButton icon="check_circle" label="Mark all as read" size={36} variant="bare" iconSize={24} iconWeight={300} onClick={readAll} /></Tooltip> : null}
      <Tooltip label="Notification settings"><IconButton icon="settings" label="Notification settings" size={36} variant="bare" iconSize={24} iconWeight={300} onClick={openSettings} data-testid="notifications-settings-link" /></Tooltip>
    </>
  )
  const alsoBy = [...new Set((rows ?? []).flatMap((r) => r.channels.filter((c) => c !== 'in_app').map((c) => CHANNEL_WORD[c] ?? c)))]
  /** One row of the feed — (REG-6386) shared by the lists and the folded line's rows */
  const rowOf = (r: FeedRow) => {
                    const def = eventDef(r.kind)
                    const waits = waitsOnYou(r)   // (Round 19, ASK-C) it waits on the reader: the tone's disc, the mark, the verbs
                    const when = r.derived ? <span className={styles.due} data-late={late(r) || undefined}>{dueLine(r, now || r.at)}</span> : ago(r.at, now || r.at)
                    const shown = (t: string) => inRowWords(inStudioWords(r.derived ? withoutOverdueLead(t) : t))   // (SH-05) money as the Dashboard prints it, "overdue" once
                    const icon = def?.icon ?? ((r.kind as string) === 'shortcuts_ready' ? 'keyboard' : 'notifications')
                    return (
                      <li key={r.id} className={styles.row} data-unread={(r.readAt === null && !r.derived) || undefined} data-derived={r.derived || undefined} data-closed={r.closed} data-waiting={waits || undefined} data-testid="notification-row">
                        <button type="button" className={styles.rowBtn} onClick={() => openRow(r)} data-bell-row>
                          {waits
                            ? <span className={`${approvalTone.disc} ${styles.glyphWait}`} data-kind={r.kind}><Icon name={icon} size={20} weight={300} /></span>
                            : <span className={styles.glyph} data-kind={r.kind}><Icon name={icon} size={20} weight={300} /></span>}
                          <span className={styles.text}>
                            {/* (Call it…, REG-5469) the row in the studio's words — a derived reminder's title is its record's own name */}
                            <span className={styles.title}>{shown(r.title)}</span>
                            {r.body ? <span className={styles.sub}>{shown(r.body)}</span> : null}
                            {/* (the restore 2026-10-31 — R-10) the row's own words — (Round 19, SH-06) "also by email and WhatsApp" is said once, at the list's end; a row says
                                only where it differs from the member's usual reach: its email waits for their daily summary (pending modules S18) */}
                            <span className={styles.meta}>{when}{r.summary ? ' · in your daily summary' : ''}{r.closed === 'gone' ? ' · it was deleted' : r.closed === 'menu' ? ` · ${r.menuNote?.studio ?? 'the studio'} keeps it off your menu` : r.closed ? ' · it’s not yours to open now' : ''}</span>
                          </span>
                          {r.readAt === null && !r.derived ? <span className={styles.dot} aria-label="Unread" /> : null}
                        </button>
                        {/* (simplify round 2 · P2 §6.7) an approval waiting on you: answered here, phone and desk alike; the words above open the Dashboard's
                            Review pane (the calm UI build) — (Vicky 2026-10-29: brought back). (Round 19, ASK-A · ASK-C) every approval kind answers here, under the mark */}
                        {r.act ? (
                          <div className={styles.acts} data-testid="notification-acts" data-act={r.act.kind}>
                            <ApprovalMark who="you" />
                            {/* (Dane's review 2026-12-04) the two verbs keep together: where the row is too narrow for the mark and both, they go under the mark as a pair */}
                            <span className={styles.verbs}>
                            <Button appearance="text" onPress={() => { void approve(r) }} isDisabled={acting === r.id} data-testid="notification-approve">{actWords(r.act).approve}</Button>
                            {actWords(r.act).back ? <Button appearance="text" variant="secondary" onPress={() => sendBackPress(r)} isDisabled={acting === r.id} data-testid="notification-send-back">{actWords(r.act).back}</Button> : null}
                            </span>
                          </div>
                        ) : null}
                        {/* (pending modules S41b-4) the Free plan's upgrade offer: its one way on, and Not now */}
                        {r.offer ? (
                          <div className={styles.acts} data-testid="notification-offer" data-trigger={r.offer.trigger}>
                            <Button appearance="text" onPress={() => answerOffer(r, r.offer!.primary)} data-testid="offer-go">{r.offer.label}</Button>
                            <Button appearance="text" variant="secondary" onPress={() => answerOffer(r, 'not_now')} data-testid="offer-not-now">Not now</Button>
                          </div>
                        ) : null}
                      </li>
                    )
                  }
  const list = (rs: FeedRow[]) => <ul className={styles.list}>{rs.map(rowOf)}</ul>
  const head = (label: string, n: number, extra?: { tone?: 'approval' | 'late' }) => (
    <h3 className={`${styles.groupHead} ${extra?.tone === 'approval' ? approvalTone.ink : ''}`} data-menu-label="" data-tone={extra?.tone}>{`${label} · ${n}`}</h3>
  )
  const foldLine = folded.length ? (
    <>
      <button type="button" className={styles.foldLine} aria-expanded={foldOpen} onClick={() => setFoldOpen((o) => !o)} data-testid="notifications-menu-fold">
        <span>{`${folded.length} ${folded.length === 1 ? 'notice' : 'notices'} about places ${folded[0]!.menuNote?.studio ?? 'the studio'} keeps from ${folded[0]!.menuNote?.who ?? 'your role'}`}</span>
        <Icon name={foldOpen ? 'expand_less' : 'expand_more'} size={20} weight={300} />
      </button>
      {foldOpen ? <ul className={styles.list} data-testid="notifications-menu-folded">{folded.map(rowOf)}</ul> : null}
    </>
  ) : null
  const moreOnDashboard = approvals > waitRows.length ? (
    <p className={styles.endLine} data-testid="notifications-waiting-more">{`${approvals - waitRows.length} more ${approvals - waitRows.length === 1 ? 'waits' : 'wait'} on the Dashboard`}</p>   /* invented copy */
  ) : null
  const empty = (k: BellTab) => <div className={styles.emptyChip} data-testid="notifications-chip-empty"><EmptyState tone="plain" icon={k === 'attention' ? 'approval' : 'notifications'} title={EMPTY_TAB[k]} testId="notifications-empty" /></div>
  const alsoLine = alsoBy.length ? <p className={styles.endLine} data-testid="notifications-also">{`Also by ${alsoBy.join(' and ')}, as your settings say`}</p> : null   /* invented copy — SH-06 */
  /* (Dane's review 2026-12-04) the sections keep their test ids: Approvals is `notifications-waiting`, Due `notifications-due`, Updates `notifications-notices` */
  const attnGroups = ATTENTION_GROUPS.map((g) => ({ ...g, rs: attnRows(g.key) })).filter((g) => g.rs.length > 0)
  const updGroups = UPDATE_GROUPS.map((g) => ({ ...g, rs: updateRows(g.key) })).filter((g) => g.rs.length > 0)
  /* (Dane's review 2026-12-04) `unread`: the head holds a notice nobody has opened — the row's own purple dot, carried to its chip (and to All) */
  const isUnread = (r: FeedRow) => r.readAt === null && !r.derived
  const shownGroups: { key: AttentionGroup | UpdateGroup; label: string; n: number; unread: boolean }[] = tabNow === 'attention'
    ? attnGroups.map((g) => ({ key: g.key, label: g.label, n: g.key === 'waiting' ? waitCount : g.rs.length, unread: g.rs.some(isUnread) }))
    : updGroups.map((g) => ({ key: g.key, label: g.label, n: g.rs.length, unread: g.rs.some(isUnread) }))
  const onlyNow = shownGroups.some((g) => g.key === only) ? only : 'all'   // a chip whose rows have all gone (answered, done) falls back to All
  const ATTN_TEST: Record<AttentionGroup, string> = { waiting: 'notifications-waiting', due: 'notifications-due', move: 'notifications-move' }
  const body = () => {
    /* All: every head with its rows; a chip: that head's rows alone, its head said by the chip */
    if (tabNow === 'attention') {
      const groups = attnGroups.filter((g) => onlyNow === 'all' || g.key === onlyNow)
      if (!groups.length) return <>{empty('attention')}{moreOnDashboard}</>
      return groups.map((g) => (
        <section key={g.key} className={styles.group} aria-label={g.label} data-testid={ATTN_TEST[g.key]}>
          {onlyNow === 'all' ? head(g.label, g.key === 'waiting' ? waitCount : g.rs.length, g.key === 'waiting' ? { tone: 'approval' } : g.key === 'due' && anyLate ? { tone: 'late' } : undefined) : null}
          {list(g.rs)}{g.key === 'waiting' ? moreOnDashboard : null}
        </section>
      ))
    }
    const groups = updGroups.filter((g) => onlyNow === 'all' || g.key === onlyNow)
    if (!groups.length && !folded.length) return empty('updates')
    return (
      <div data-testid="notifications-notices">
        {groups.map((g) => (
          <section key={g.key} className={styles.group} aria-label={g.label} data-testid={`notifications-updates-${g.key}`}>
            {onlyNow === 'all' ? head(g.label, g.rs.length) : null}{list(g.rs)}
          </section>
        ))}
        {onlyNow === 'all' ? foldLine : null}
      </div>
    )
  }
  /* (Dane's review 2026-12-04, for Vicky's approval) the two tabs under the head, in place of the chips (Round 19, ASK-A): the house tab strip, switching in
     place. Needs attention counts what asks the reader (the Approvals count is the Dashboard's own, as the chip's was), red while anything due is overdue;
     Updates counts what is unread. */
  const tabsEl = rows !== null && rows.length > 0 ? (
    <div className={styles.chips} data-testid="notifications-tabs">
      <Tabs aria-label="Notifications" className={styles.tabs} activeHref={tabNow} onSelect={(k) => pickTab(k as BellTab)}
            items={BELL_TABS.map((t) => t.key === 'attention'
              ? { href: t.key, label: t.label, count: attnCount, countTone: anyLate ? 'late' as const : undefined, countLabel: `${attnCount} ${attnCount === 1 ? 'needs' : 'need'} your attention` }
              : { href: t.key, label: t.label, count: updatesUnread, countLabel: `${updatesUnread} unread` })} />
    </div>
  ) : null
  /* (Dane's review 2026-12-04, for Vicky's approval) each tab's filter chips under it — All, then its heads that hold rows ("Approvals · 8"); a chip at 0
     hides (round 19's rule). Due turns red while anything in it is overdue, as round 19's Due chip did. The rail scrolls sideways with its arrows. */
  const chipsEl = tabsEl && shownGroups.length ? (
    <div className={`${styles.chips} ${styles.filters}`}>
      <ChipRail label="Show" className={tabNow === 'attention' && anyLate ? lateAt(1 + shownGroups.findIndex((g) => g.key === 'due')) : undefined}>
        <Chips label="Show" testId="notifications-chips" value={onlyNow} onChange={(v) => setOnly(v as typeof only)}
               options={[{ value: 'all', label: 'All', mark: shownGroups.some((g) => g.unread) ? 'unread' : null },
                         ...shownGroups.map((g) => ({ value: g.key, label: `${g.label} · ${g.n}`, mark: g.unread ? 'unread' : null }))]} />
      </ChipRail>
    </div>
  ) : null
  const content = (
    <div className={styles.body} data-testid="notifications-panel" data-tab={tabNow} data-late={anyLate || undefined}>
        {rows === null ? (
          failed ? <p className={styles.empty} role="status">Couldn’t load the notifications — <button type="button" className={styles.retry} onClick={() => { void load() }}>try again</button></p>
            : <p className={styles.empty}>Loading…</p>
        ) : rows.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyGlyph}><Icon name="notifications" size={40} weight={300} /></span>
            <span className={styles.emptyTitle}>Nothing to catch up on</span>
            <span className={styles.emptyHelp}>{inStudioWords('New leads, assignments, stage changes, tasks, approvals, confirmations, signatures and the follow-ups due land here.')}</span>
          </div>
        ) : (
          <>
            {body()}
            {alsoLine}
          </>
        )}
      </div>
  )

  /* (simplify round 2) the records' own Send back dialogs, over the bell (its popover steps under their scrim while one is open) */
  const noteAct = noting?.act ?? null
  const words = noteAct && noteAct.kind !== 'done' && noteAct.kind !== 'more_time' ? noteWords(noteAct) : null
  const dialogs = (
    <>
      <NoteDialog open={!!words} title={words?.title ?? 'Send back'} label={words?.label ?? ''} help={words?.help ?? ''} action={words?.action ?? 'Send back'} required maxLength={300} busy={noteBusy}
                  onClose={() => setNoting(null)} onSubmit={submitNote} />
      {asksSchedule ? (
        <Suspense fallback={null}>
          <AskDialog open={noteAct?.kind === 'done'} title={`Send ${noteAct?.title ?? 'it'} back?`} action="Send back" testId="send-back-dialog" onClose={() => setNoting(null)}
                     lede="It stays as it is, not done. Whoever marked it done reads your note." note={{ label: 'What is still to do', required: true, max: 300 }}
                     onSubmit={async (v) => (noting ? sendBack(noting, v.note) : false)} />
          <AskDialog open={noteAct?.kind === 'more_time'} title={`Decline more time on ${noteAct?.title ?? 'it'}?`} action="Decline" testId="decline-more-dialog" onClose={() => setNoting(null)}
                     lede={noteAct?.kind === 'more_time' ? `It keeps ending ${noteAct.end !== undefined ? dayLabel(noteAct.end) : 'as it is'}. ${first(noteAct.by, 'Whoever asked')} reads your note.` : ''}
                     note={{ label: 'A note (optional)', required: false, max: 300 }}
                     onSubmit={async (v) => (noting ? sendBack(noting, v.note) : false)} />
        </Suspense>
      ) : null}
    </>
  )
  /* (Round 19, ASK-A) a phone: the house sheet, the chips as one row under its head; a sideways phone takes it too (`useSheetLayout`) */
  if (sheet) {
    return (
      <>
        <Drawer open={open} onClose={close} title="Notifications" label="Notifications" actions={actions}>
          {tabsEl ? <div className={styles.sheetChips}>{tabsEl}{chipsEl}</div> : null}
          {content}
        </Drawer>
        {dialogs}
      </>
    )
  }
  if (typeof document === 'undefined') return null
  /* focus lands on the chips (←→ walk them), ↓ enters the rows and ↑↓ walk those, ↑ from the first returns to the chips; Esc returns to the bell */
  const onKeys = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const t = e.target as HTMLElement
    const rowsBtn = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-bell-row]'))
    const chip = e.currentTarget.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
    const tabEl = e.currentTarget.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
    /* (Dane's review 2026-12-04) the tabs, then the chips, then the rows: ↓ steps down, ↑ back up */
    if (t.closest('[role="tablist"]')) {
      const to = e.key === 'ArrowDown' ? (chip ?? rowsBtn[0]) : null
      if (to) { e.preventDefault(); e.stopPropagation(); to.focus() }
      return
    }
    if (t.closest('[role="radiogroup"]')) {
      const to = e.key === 'ArrowDown' ? rowsBtn[0] : tabEl
      if (to) { e.preventDefault(); e.stopPropagation(); to.focus() }
      return
    }
    const at = rowsBtn.indexOf(t)
    if (at < 0) return
    e.preventDefault(); e.stopPropagation()
    if (e.key === 'ArrowDown') rowsBtn[at + 1]?.focus()
    else (at > 0 ? rowsBtn[at - 1] : chip ?? tabEl)?.focus()
  }
  return (
    <>
      {createPortal(
        <AnimatePresence>
          {open ? (
            <motion.div ref={place} className={railPanel.panel} role="dialog" aria-label="Notifications" data-om-menu data-rail-panel="notifications" onKeyDownCapture={onKeys}
                        variants={anchoredSurface} initial="initial" animate="animate" exit="exit" style={{ position: 'fixed', zIndex: noting ? 105 : 130, transformOrigin: 'left center', ['--rail-panel-w' as string]: '480px' }}>   {/* (Dane's review 2026-12-04) 480, the drawer scale's next step: a row's mark and both verbs stand on one line */}
              <RailPanelHead title="Notifications" actions={actions} onClose={close} />
              {tabsEl}{chipsEl}
              <div className={railPanel.body}>{content}</div>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
      {dialogs}
    </>
  )
}
