'use client'

import { useState, type ReactNode } from 'react'
import { quoteStatusLabel } from '@/lib/quotes/status-words'
import { useRouter } from 'next/navigation'
import { useSnackbar } from '@/components/om/snackbar'
import { useRun } from '@/components/leads/tasks/use-run'
import { SendContractDialog } from '@/components/contracts/editor/dialogs'
import { markQuoteStatus, sendQuote, sendQuoteForConfirmation, undoQuoteStatus } from '@/app/quotes/actions'
import { orThrow } from '@/lib/company/template-rules'
import { setQuoteDue } from '@/app/leads/quotes-actions'
import { confirmKeyOf, confirmLink, confirmMessage, variationMessage } from '@/lib/quotes/confirm'
import { firstName } from '@/lib/contracts/model'
import { displayDateLong } from '@/lib/format'
import { quoteStatuses, type QuoteStatus } from '@/lib/leads/quote-filters'
import type { QuoteApproval } from '@/lib/settings/types'
import type { Readiness, ReadinessIssue } from '@/lib/templates/readiness'
import { useContractFromQuote } from './contract-from-quote'
import { ApprovalDialog } from './approval-checks'   // (UAT round 2026-11-01, item 7)
import type { ApprovalChoice, ApprovalRoute } from '@/lib/quotes/approval-route'
import type { SendCheck, SendChecks } from '@/lib/quotes/send-checks'
import { DEFAULT_FOLLOW_UP, FollowUpChip, followUpDate } from './follow-up-chip'
import type { SendKind, SendMode } from './send-button'

/** What a send changed, for the host to hold: the status, when, and the stamps its banners read. */
export type SendChange = { status: QuoteStatus; updatedAt: number; sentAt?: number | null; clientSentAt?: number | null; submittedAt?: number | null
  /** (UAT round 2026-11-01, item 7) who it went to for approval (null = the studio's approvers), the sender's note, and a self-approval alone on the lead */
  approval?: { approverId: string | null; note: string | null; alone: boolean } }

/** (item 7) What Send for approval needs to ask: who approves it, by the studio's rule and the lead's members, and the checks. */
export type ApprovalAsk = {
  route: ApprovalRoute
  /** "Dane or Hui Min" */
  studioNames: string
  /** "Harpreet Kaur’s lead" */
  where: string
  /** a variation order's members are its project's */
  place: 'lead' | 'project'
  checks: SendChecks
  /** Show lines — the Items table shows only a check's lines */
  onShowLines: (c: SendCheck) => void
}

/**
 * (UX audit Q1 · Q2 · Q11) The quote's Send — every path in one place, for the editor's header and Preview's bar alike: the readiness check
 * (a blocking issue is named with the way to it), Send for approval, Send for confirmation (the WhatsApp dialog with "Follow up in 3 days ▾"),
 * Send for signature (the contract picker) and "Sent it another way". A send that puts the quote with the client on a lead still before
 * Quote Sent offers "Move to Quote Sent" in its snackbar (the Move stage window with this quote picked, `lib/leads/move-link.ts`).
 */
export function useQuoteSend(o: {
  quote: { id: string; number: string; leadId: string; version: number; /** (pending modules S04) the confirmation link's key */ confirmToken?: string | null }
  status: QuoteStatus
  lead: { name: string; phone: string }
  studioName: string
  approval: QuoteApproval
  canApprove: boolean
  readiness: Readiness | null
  /** A blocking issue's "Show me". */
  onShowIssue?: (issue: ReadinessIssue) => void
  /** The editor's pending autosave, written before anything goes out. */
  flush?: () => Promise<void>
  onChange: (c: SendChange) => void
  /** Where the contract's close comes back to. */
  contractFrom: string
  /** (Projects round 5, F-07) A variation order: its change to the contract, for the client's message; once approved, nothing is left to send. */
  variation?: { change: string } | null
  /** (S44F — NB-02 (b)) On a revision: what changed since the last version, in the client's words — the confirmation's message carries it. */
  changes?: string | null
  /** (UAT round 2026-11-01, item 7) Send for approval opens its dialog — who approves it, the checks, a note — when given; the checks also join the
      client send's "Before it goes" while the quote goes out without an approver's OK */
  approvalAsk?: ApprovalAsk | null
  /** (the sales demo 2026-11-30, Q14) The page already offers the lead's next stage in its own banner (the editor's): the snackbar doesn't say it a second time. */
  bannerMoves?: boolean
}): { kind: SendKind; canSend: boolean; hint: string; send: (mode: SendMode) => void; openContract: () => void; dialogs: ReactNode } {
  const { quote, status } = o
  const router = useRouter()
  const snackbar = useSnackbar()
  const { run } = useRun()
  const contract = useContractFromQuote(o.contractFrom)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [followUp, setFollowUp] = useState(DEFAULT_FOLLOW_UP)
  const [askOpen, setAskOpen] = useState(false)   // (item 7) Send for approval's dialog
  const [askBusy, setAskBusy] = useState(false)

  const steps = quoteStatuses(o.approval)
  const nextStep: QuoteStatus | null = status === 'Draft' ? (steps[1] ?? null) : status === 'Approved' ? 'Sent to Client' : null
  /* (REG-587) What Send offers here: for approval while that is the next step; else the client's two ways — confirm on a link first
     (Mavid's flow) or the agreement for signature; once Confirmed, only the signature is left. (REG-624, parity Q-23) An approver's own
     quote skips the approval step: their Send offers the client's two ways at once. */
  /* (REG-1055) a variation order is named as one in every message of its send — never "quote" */
  const Noun = o.variation ? 'Variation order' : 'Quote'
  const noun = o.variation ? 'variation order' : 'quote'
  const kind: SendKind = nextStep === 'Sent for Approval' && !o.canApprove ? 'approval' : status === 'Draft' || status === 'Approved' || status === 'Sent to Client' ? 'client' : status === 'Confirmed' && !o.variation ? 'confirmed' : 'done'
  const flush = async () => { if (o.flush) await o.flush() }
  /* (Q1) The lead's next stage, or nothing. */
  const moveAction = (href: string | null | undefined) => (href && !o.bannerMoves ? { actionLabel: 'Move to Quote Sent', onAction: () => router.push(href) } : {})
  /* (Q11) The follow-up the dialog asked for: Due that day, which raises the follow-up task (REG-470). */
  const setFollowUpDue = async (): Promise<Date | null> => {
    if (!followUp) return null
    const due = followUpDate(followUp, Date.now())
    await setQuoteDue(quote.id, due)
    return due
  }

  const openContract = () => { void flush(); contract.open({ id: quote.id, leadId: quote.leadId, number: quote.number }) }
  const send = (mode: SendMode) => {
    /* (REG-626, parity §8.2 · E-106) The checks Preview lists: a blocking issue — no priced line, no client name, a schedule that does not
       add up to 100% — is named, with the way to what fixes it. */
    const block = o.readiness?.issues.find((i) => i.blocking)
    if (block) { snackbar({ message: `Before you send: ${block.label}`, ...(o.onShowIssue ? { actionLabel: 'Show me', onAction: () => o.onShowIssue?.(block) } : {}) }); return }
    if (mode === 'signature') { openContract(); return }
    if (mode === 'confirmation') { void flush(); setFollowUp(DEFAULT_FOLLOW_UP); setConfirmOpen(true); return }
    if (mode === 'other') { markSent(); return }   /* (the restore 2026-10-31, R-192) one press again — the calm UI build's 4-22 had asked first */
    if (!nextStep) return
    /* (UAT round 2026-11-01, item 7) Send for approval asks who approves it and shows the checks first */
    if (nextStep === 'Sent for Approval' && kind === 'approval' && o.approvalAsk) { void flush(); setAskOpen(true); return }
    void run(`send the ${noun}`, async () => {
      await flush()
      const r = await orThrow(sendQuote(quote.id))   // (S44Z) a refusal into run()'s own failure line
      o.onChange({ status: r.status, updatedAt: r.updatedAt, sentAt: r.sentAt, ...(r.status === 'Sent for Approval' ? { submittedAt: r.updatedAt } : {}), ...(r.status === 'Sent to Client' ? { clientSentAt: r.updatedAt } : {}) })
      snackbar(r.status === 'Sent for Approval' ? { message: `${Noun} ${quote.number} sent for approval — the approvers are told` } : { message: `${Noun} ${quote.number} marked “${quoteStatusLabel(r.status)}”`, ...moveAction(r.moveTo) })
    }, undefined, { guard: 'send' })
  }
  /* (UAT round 2026-11-01, item 7) The dialog's Send for approval: to the member named, to the studio's approvers, or — alone on the lead —
     approved by the sender, on the record as theirs and alone. The words name who it went to. */
  const sendForApproval = (choice: ApprovalChoice, note: string) => {
    const ask = o.approvalAsk
    setAskBusy(true)
    void run(`send the ${noun} for approval`, async () => {
      await flush()
      const r = await sendQuote(quote.id, { choice, note })
      if ('error' in r) return r
      setAskOpen(false)
      const approver = r.approver ?? null
      o.onChange({ status: r.status, updatedAt: r.updatedAt, sentAt: r.sentAt, submittedAt: r.updatedAt, approval: { approverId: approver?.id ?? null, note: approver?.alone ? null : note || null, alone: !!approver?.alone } })
      snackbar({ message: approver?.alone ? `${Noun} ${quote.number} approved by you, alone on the ${ask?.place ?? 'lead'} — send it to the client when you’re ready`
        : approver?.name ? `${Noun} ${quote.number} sent to ${approver.name} for approval` : `${Noun} ${quote.number} sent for approval — the approvers are told` })
    }, undefined, { guard: 'send' }).finally(() => setAskBusy(false))
  }
  /* (Q2) "Mark as sent" — the old Mark as sent, then "Sent it another way": the client has it, the record says so; nothing goes out.
     (The restore 2026-10-31, R-192 · R-193 — the calm UI build's 4-22 had asked first and kept Undo in place of the move) one press, and the
     snackbar offers the lead's next stage, "Move to Quote Sent", where the lead may move — as every other send's snackbar does; else Undo. */
  const markSent = () => {
    const box: { r?: Extract<Awaited<ReturnType<typeof markQuoteStatus>>, { undo: unknown }> } = {}
    void run(`mark the ${noun} sent`, async () => { await flush(); const r = await markQuoteStatus(quote.id, 'Sent to Client'); if ('error' in r) return r; box.r = r; o.onChange({ status: r.status, updatedAt: Date.now(), clientSentAt: r.undo.clientSentAt ?? Date.now(), sentAt: r.undo.sentAt ?? Date.now() }) }, undefined, { guard: 'send' })
      .then((ok) => {
        const r = box.r
        if (!ok || !r) return
        snackbar(r.moveTo
          ? { message: `${Noun} ${r.number} marked “${quoteStatusLabel('Sent to Client')}”`, ...moveAction(r.moveTo) }
          : { message: `${Noun} ${r.number} marked “${quoteStatusLabel('Sent to Client')}”`, actionLabel: 'Undo', onAction: () => { void run('undo the mark', async () => { const u = await undoQuoteStatus(quote.id, r.undo); if ('error' in u) return u; o.onChange({ status: u.status, updatedAt: Date.now(), clientSentAt: r.undo.clientSentAt, sentAt: r.undo.sentAt }) }, `${Noun} ${r.number} is “${quoteStatusLabel(r.undo.status)}” again`) } })
      })
  }

  /* (REG-587) Send for confirmation: WhatsApp opens on the press (a popup blocker eats one opened after the round trip, REG-534). */
  const sendForConfirmation = ({ name, phone, message }: { name: string; phone: string; message: string }) => {
    setConfirmOpen(false)
    window.open(`https://wa.me/65${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
    void run(`send the ${noun}`, async () => {
      const r = await sendQuoteForConfirmation(quote.id)
      if ('error' in r) return r   // (S44Q — row 334) the rule, said in the snackbar
      o.onChange({ status: r.status, updatedAt: r.updatedAt, sentAt: r.sentAt, clientSentAt: r.updatedAt })
      const due = await setFollowUpDue()
      snackbar({ message: `${o.variation ? `Variation order ${quote.number}` : 'Quote'} sent to ${name} for ${o.variation ? 'approval' : 'confirmation'}${due ? ` — follow-up on ${displayDateLong(due)}` : ''}`, ...moveAction(r.moveTo) })   // (Dane UAT 5.13) the follow-up's day
    }, undefined, { guard: 'send' })
  }
  /* (sweep S1 · U-06) Copying the link sends it, the contract's rule (REG-631): a link handed out opens — with the follow-up asked for. */
  const onCopy = () => {
    if (status !== 'Draft' && status !== 'Approved') return true
    return run(`send the ${noun}`, async () => {
      const r = await sendQuoteForConfirmation(quote.id)
      if ('error' in r) return r   // (S44Q — row 334)
      o.onChange({ status: r.status, updatedAt: r.updatedAt, sentAt: r.sentAt, clientSentAt: r.updatedAt })
      const due = await setFollowUpDue()
      snackbar({ message: `The ${noun} is with the client — the link opens for them now${due ? ` · follow-up on ${displayDateLong(due)}` : ''}`, ...moveAction(r.moveTo) })
    }, undefined, { guard: 'send' })
  }

  const notes = [...(o.readiness?.issues ?? []).filter((i) => !i.blocking).map((i) => i.label),
    /* (UAT round 2026-11-01, item 7 — Q-B5c "system verification") a Draft that goes to the client with no approver in between: the checks, here */
    ...(status === 'Draft' && o.approvalAsk ? o.approvalAsk.checks.checks.filter((c) => c.tone !== 'ok').map((c) => c.title) : [])]
  const dialogs = (
    <>
      {/* (REG-587) Send for confirmation: the contract's send dialog with the quote's words — name, number, the WhatsApp draft, the confirmation link. */}
      <SendContractDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} link={confirmLink(confirmKeyOf(quote))} defaults={{ name: o.lead.name, phone: o.lead.phone }}
                          title="Send for confirmation" subtitle={o.variation ? 'Your client reads the variation order in their browser and approves it. The contract value moves once they do.' : 'Your client reads the quote in their browser and confirms it. The agreement and the signature come after.'}
                          copyDone="Confirmation link copied" phoneLabel="Client phone (WhatsApp)" notes={notes.length ? notes : undefined}
                          draft={(name) => (o.variation ? variationMessage({ clientFirst: firstName(name), studio: o.studioName, number: quote.number, link: confirmLink(confirmKeyOf(quote)), change: o.variation.change }) : confirmMessage({ clientFirst: firstName(name), studio: o.studioName, number: quote.number, link: confirmLink(confirmKeyOf(quote)), version: quote.version, changes: o.changes ?? null }))}
                          extra={<FollowUpChip days={followUp} onChange={setFollowUp} noun={noun} />}
                          onSend={sendForConfirmation} onCopy={onCopy} />
      {contract.dialog}
      {o.approvalAsk ? <ApprovalDialog open={askOpen} onClose={() => setAskOpen(false)} route={o.approvalAsk.route} studioNames={o.approvalAsk.studioNames} where={o.approvalAsk.where} place={o.approvalAsk.place}
                                        checks={o.approvalAsk.checks} busy={askBusy} onShowLines={o.approvalAsk.onShowLines} onSend={sendForApproval} /> : null}
    </>
  )
  return { kind, canSend: kind !== 'done', hint: o.variation && status === 'Confirmed' ? 'Approved by the client — the contract value has moved' : `${Noun} is “${quoteStatusLabel(status)}”`, send, openContract, dialogs }
}
