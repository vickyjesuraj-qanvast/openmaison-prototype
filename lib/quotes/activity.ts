import { approvedAlone } from './approval-route'   // (UAT round 2026-11-01, item 7)
import type { LeadFile, Member, Quote, QuoteItem, QuotePayment, QuotePaymentChange, QuoteVersion } from '@/lib/db/schema'
import { presetLabel, presetOf } from './payments'
import { paymentChangeLines } from './payment-changes'
import { usesRNames, versionPhrase, versionTitle } from '@/lib/quotes/diff'   // (UAT round 2026-11-01, wave A — item 5)
import { choseWords, gradeLabel, gradesOf, isGradeNo } from './grades'   // (UAT round 2026-11-01, wave C — item 1)

/**
 * The editor's Activity section (1254:3755, REG-421): the quote's own trail, derived from its records the way the lead's
 * feed is (REG-191 — no event log): created, the lines written, the schedule set, files attached, sent, approved.
 * Newest first. (activity by date 2026-10-24) By day on the house timeline, each line its glyph — the mock's dots (the first one primary) are gone.
 */
export type QuoteEvent = { id: string; at: Date; text: string
  /** (activity by date 2026-10-24 — his "add type icons … to represent what type of activity it is") the line's glyph on the trail's rail
      (`QUOTE_GLYPH`): the quote's own moments wear the icon the app already gives that moment — the bell's for an approval, a change asked,
      an approval, a confirmation, a signature; the lead feed's for a view and a link; Files' folder for files attached. */
  icon: string }
/** (activity by date 2026-10-24) Each line's glyph, by its id's kind (`rev-…` = a version kept). */
export const QUOTE_GLYPH: Readonly<Record<string, string>> = {
  created: 'docs',          // the Quote quick link's mark
  items: 'list_alt',        // the lines
  payments: 'payments',     // the schedule
  files: 'folder',          // the Files kind (lib/leads/activity-glyph.ts)
  submitted: 'approval',    // the bell's quote_approval
  changes: 'edit',          // the bell's quote_changes
  approved: 'verified',     // the bell's quote_approved
  sent: 'send',
  confirmed: 'task',        // the bell's quote_confirmed
  signed: 'draw',           // the bell's quote_signed
  countersigned: 'signature',   // (UAT round 2026-11-01, wave A's landing — rows 621 · 623) the bell's countersign_due
  grade: 'layers',          // (UAT round 2026-11-01, wave C — item 1) the bell's grade_chosen
  viewed: 'visibility',     // the lead feed's view line
  'view-link': 'link',
  rev: 'history',           // a version kept
  pay: 'payments',          // (UAT round 2026-11-01, rows 554 · 642 · 414) an ask, a pick or a rule's move on the schedule
}
const glyphOf = (id: string) => QUOTE_GLYPH[id.startsWith('rev-') ? 'rev' : id.startsWith('pay-') ? 'pay' : id] ?? 'docs'
/** A brief as a line quotes it — its first 80 characters. */
const clip = (s: string) => (s.length > 80 ? `${s.slice(0, 79).trimEnd()}…` : s)

export function deriveQuoteActivity(q: Quote, items: QuoteItem[], payments: QuotePayment[], files: { createdAt: Date }[] | LeadFile[], members: Member[], versions: QuoteVersion[] = [], payChanges: QuotePaymentChange[] = []): QuoteEvent[] {
  const who = (id: string | null) => members.find((m) => m.id === id)?.name ?? 'the studio'
  const ev: Omit<QuoteEvent, 'icon'>[] = [{ id: 'created', at: q.createdAt, text: q.draftBrief ? `Quote drafted by Maison AI for ${who(q.preparedBy)}, from the brief “${clip(q.draftBrief)}”` : `Quote created by ${who(q.preparedBy)}` }]   // (pending modules S04) Draft with Maison AI
  const lines = items.filter((i) => i.kind === 'item')
  if (lines.length) ev.push({ id: 'items', at: new Date(Math.min(...lines.map((l) => l.createdAt.getTime()))), text: `${lines.length} ${lines.length === 1 ? 'item' : 'items'} added to the quote` })
  if (payments.length) ev.push({ id: 'payments', at: new Date(Math.max(...payments.map((p) => (p.updatedAt ?? p.createdAt).getTime()))), text: `Payment schedule set to ${presetLabel(presetOf(payments)).replace('Default: ', '')}` })
  if (files.length) ev.push({ id: 'files', at: new Date(Math.max(...files.map((f) => f.createdAt.getTime()))), text: `${files.length} ${files.length === 1 ? 'file' : 'files'} attached` })
  /* (REG-624, parity §8.2 · E-98) Each send reads its own stamp: the line used to say "for approval" or "to the client" by the quote's CURRENT
     status. Who sent it for approval, the approver's last note, who approved, when it went to the client, when the client confirmed. */
  /* (UAT round 2026-11-01, item 7) the member it was sent to, and a self-approval said as such ("approved by Sarah, alone on the lead") — 618's
     "Log the verifier's name"; the self-approval is its own one line */
  const alone = approvedAlone(q)
  const place = q.kind === 'variation' ? 'project' : 'lead'
  if (q.submittedAt && !alone) ev.push({ id: 'submitted', at: q.submittedAt, text: q.approverId && q.approverId !== q.submittedBy ? `Quote sent to ${who(q.approverId)} for approval by ${who(q.submittedBy)}` : `Quote sent for approval by ${who(q.submittedBy)}` })
  if (q.reviewedAt && q.reviewNote) ev.push({ id: 'changes', at: q.reviewedAt, text: `Changes asked by ${who(q.reviewedBy)} — “${q.reviewNote}”` })
  if (q.approvedAt) ev.push({ id: 'approved', at: q.approvedAt, text: alone ? `Quote approved by ${who(q.approvedBy)}, alone on the ${place}` : q.approvedBy ? `Quote approved by ${who(q.approvedBy)}` : 'Quote approved' })
  if (q.clientSentAt) ev.push({ id: 'sent', at: q.clientSentAt, text: 'Quote sent to the client' })
  else if (q.sentAt && !q.submittedAt) ev.push({ id: 'sent', at: q.sentAt, text: q.status === 'Sent for Approval' ? 'Quote sent for approval' : 'Quote sent to the client' })   // a quote from before the stamps
  if (q.confirmedAt) {
    /* (REG-626, parity Q-32) with the client's answer on the optional works */
    const asked = items.filter((i) => i.kind === 'item' && i.optional && i.clientChoice)
    const wants = asked.filter((i) => i.clientChoice === 'want').map((i) => i.name)
    ev.push({ id: 'confirmed', at: q.confirmedAt, text: q.confirmedVia === 'marked' ? `Marked as confirmed by ${who(q.confirmedMarkedBy)}`   // (S44F — NB-04) by hand, by whom
      : `Confirmed by ${q.confirmedBy ?? 'the client'} on the link${asked.length ? (wants.length ? ` — wants ${wants.length} of ${asked.length} optional works: ${wants.join(', ')}` : ` — no optional works`) : ''}` })
  }
  if (q.signedAt) ev.push({ id: 'signed', at: q.signedAt, text: 'Quote signed' })   // (REG-626, parity Q-31)
  /* (UAT round 2026-11-01, wave C — item 1) the grade the client chose — "Vivien chose E0 board", or recorded by a member */
  { const g = gradesOf(q); const n = q.gradePick
    if (g && isGradeNo(n) && q.gradePickedAt) { const first = (q.gradePickedBy ?? 'The client').trim().split(/\s+/)[0] || 'The client'
      ev.push({ id: 'grade', at: q.gradePickedAt, text: q.gradeMarkedBy ? `${first} chose ${gradeLabel(g, n)} — recorded by ${who(q.gradeMarkedBy)}` : choseWords(first, g, n) }) } }
  if (q.countersignedAt) ev.push({ id: 'countersigned', at: q.countersignedAt, text: `Countersigned by ${who(q.countersignedBy)}` })   // (UAT round 2026-11-01, rows 621 · 623)
  /* (pending modules S04 — 1.0's view count) the client opened it on their link — the last time, and how many times */
  if (q.clientLastViewedAt) ev.push({ id: 'viewed', at: q.clientLastViewedAt, text: `The client opened the quote on their link${q.clientViewCount > 1 ? ` — ${q.clientViewCount} times` : ''}` })
  if (q.viewTokenAt) ev.push({ id: 'view-link', at: q.viewTokenAt, text: `View-only link made by ${who(q.viewTokenBy)} — the client can look at the quote, live` })   // (pending modules S02)
  const rn = usesRNames(q.number, q.version)   // (UAT round 2026-11-01, wave A — item 5) R1 / version 2, as the quote's number names it
  for (const v of versions) ev.push({ id: `rev-${v.id}`, at: v.createdAt, text: `${versionTitle(v.version, rn)} kept and ${versionPhrase(v.version + 1, rn)} started by ${who(v.createdBy)}` })   // (REG-565)
  /* (UAT round 2026-11-01, rows 554 · 642 · 414) the schedule's asks and their answers, a locked member's picks, the rules' moves */
  for (const l of paymentChangeLines(payChanges.filter((c) => c.quoteId === q.id), (id) => who(id), { quote: 'the quote' })) ev.push({ id: `pay-${l.id}`, at: l.at, text: l.text })
  return ev.sort((a, b) => b.at.getTime() - a.at.getTime()).map((e) => ({ ...e, icon: glyphOf(e.id) }))
}
